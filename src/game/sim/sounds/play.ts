// What one play of a patch works out before any Web Audio node is made (#580): each knob's value, the rolls of its
// variation, how long a one-shot lasts, what a game input becomes, the shaper's curve. Pure, so it is tested in Node;
// the audio player (src/game/audio/) builds the nodes from it.
import { CURVE, type GameInput, isExponential, KIND, KNOB, type Knob, MODULE_KINDS } from './kinds';
import type { InputModule, Module, Patch, Wire } from './patch';

/** A knob's value as the module gives it, or its kind's default when the module leaves it out. */
export function knobValue(mod: Module, knob: Knob): number {
  const spec = MODULE_KINDS[mod.kind].knobs[knob];
  if (!spec) throw new Error(`${mod.kind}: no knob "${knob}"`);
  const value = (mod as unknown as Record<string, unknown>)[spec.field];
  return typeof value === 'number' ? value : spec.default;
}

/**
 * The patch's modules as one play has them: each variation rolled once, with `rnd` giving numbers in [0, 1), and the
 * rolled value kept inside its knob's range. Entries with the same group share one roll. The patch itself isn't changed.
 */
export function rollTake(patch: Patch, rnd: () => number): Record<string, Module> {
  const modules: Record<string, Module> = {};
  for (const [name, mod] of Object.entries(patch.modules)) modules[name] = { ...mod };
  const rollByGroup = new Map<string, number>();
  for (const v of patch.variation ?? []) {
    const mod = modules[v.module];
    const spec = mod && MODULE_KINDS[mod.kind].knobs[v.knob];
    let roll = v.group === undefined ? undefined : rollByGroup.get(v.group);
    if (roll === undefined) {
      roll = rnd();
      if (v.group !== undefined) rollByGroup.set(v.group, roll);
    }
    if (!spec) continue; // checkPatch reports it; the roll is still taken, so the entries after it keep theirs
    const rolled = knobValue(mod, v.knob) * (1 + v.share * (roll * 2 - 1));
    (mod as unknown as Record<string, number>)[spec.field] = Math.min(spec.max, Math.max(spec.min, rolled));
  }
  return modules;
}

/**
 * A one-shot's game values are given once, as it starts, and never move: each input is written into the knobs it is
 * wired to, as the value it would give them, and left out with its wires, so a play builds no node for a value that
 * stands still. A crash has six. A loop's are followed every frame and stay. `modules` is the play's own (rollTake),
 * changed in place; the patch itself isn't changed, and what comes back is its wires without the inputs'.
 */
export function settleInputs(
  patch: Patch,
  modules: Record<string, Module>,
  shares: Partial<Record<GameInput, number>>,
): Wire[] {
  if (patch.isLoop) return patch.wires;
  const settled = new Set<string>();
  // an input with a wire it can't settle (none should have one) keeps them all, so it still plays as before; the
  // knobs it did write are then given their value by it again as the voice starts
  const kept = new Set<string>();
  for (const wire of patch.wires) {
    const from = modules[wire.from];
    if (from?.kind !== KIND.INPUT) continue;
    const to = Object.hasOwn(modules, wire.to) ? modules[wire.to] : undefined;
    const spec = to && wire.knob ? MODULE_KINDS[to.kind].knobs[wire.knob] : undefined;
    if (!to || !spec) {
      kept.add(wire.from);
      continue;
    }
    (to as unknown as Record<string, number>)[spec.field] = mapInput(from, shares[from.input] ?? 0);
    settled.add(wire.from);
  }
  for (const name of kept) settled.delete(name);
  for (const name of settled) delete modules[name];
  return patch.wires.filter(wire => !settled.has(wire.from));
}

/** an echo has died away once its repeats are this much of the sound that went in: about −40 dB */
const ECHO_GONE = 0.01;
/** and rings this long at most (s): at the knobs' ends (2 s apart, feedback 0.95) it would hold its voice for minutes */
const ECHO_MAX_S = 3;

/**
 * How long a one-shot lasts, in seconds: its longest envelope, from the start of its delay to the end of its release,
 * and then its longest echo, until the repeats have died away (ECHO_GONE). Without the echo, the voice stopped while
 * it still rang and cut it off: the Älgstudsare's, 0.17 s apart, lost every repeat.
 */
export function oneShotLengthS(modules: Record<string, Module>): number {
  let longest = 0,
    ring = 0;
  for (const mod of Object.values(modules))
    if (mod.kind === KIND.ENVELOPE)
      longest = Math.max(
        longest,
        knobValue(mod, KNOB.DELAY_S) +
          knobValue(mod, KNOB.ATTACK_S) +
          knobValue(mod, KNOB.HOLD_S) +
          knobValue(mod, KNOB.RELEASE_S),
      );
    else if (mod.kind === KIND.DELAY) ring = Math.max(ring, echoRingS(mod));
  return longest > 0 ? longest + ring : 0;
}

// the first repeat, then one for each time the feedback brings it back above ECHO_GONE
function echoRingS(mod: Module): number {
  const feedback = knobValue(mod, KNOB.FEEDBACK),
    repeats = feedback > 0 ? 1 + Math.ceil(Math.log(ECHO_GONE) / Math.log(feedback)) : 1;
  return Math.min(ECHO_MAX_S, knobValue(mod, KNOB.TIME_S) * repeats);
}

/**
 * What a game input's share becomes in the unit of the knob the input is wired to. The share is held inside 0 to 1,
 * but an `exponential-below` curve carries on under its low end down to −1, by the same ratio, never reaching 0: a
 * pitch the revs take under idle as the starter turns an engine (kinds.ts).
 */
export function mapInput(mod: InputModule, share: number): number {
  const lo = knobValue(mod, KNOB.TO_MIN);
  const hi = knobValue(mod, KNOB.TO_MAX);
  const s = Math.min(1, Math.max(mod.curve === CURVE.EXPONENTIAL_BELOW ? -1 : 0, share));
  // checkPatch refuses an exponential curve with an end at 0 or below; a patch that got past it maps in a line
  return isExponential(mod.curve) && lo > 0 && hi > 0 ? lo * (hi / lo) ** s : lo + (hi - lo) * Math.max(0, s);
}

/** The fuzz at drive 1: the k in the shaper's tanh(k·x) / tanh(k). */
const SHAPER_K_MAX = 50;

/** What the shaper makes of a sample x in −1..1 (kinds.ts): a straight line at drive 0, rounder as drive rises. */
export function shaperAt(drive: number, x: number): number {
  const k = SHAPER_K_MAX * drive;
  return k > 0 ? Math.tanh(k * x) / Math.tanh(k) : x;
}
