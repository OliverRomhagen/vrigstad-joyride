// What one play of a patch works out before any Web Audio node is made (#580): each knob's value, the rolls of its
// variation, how long a one-shot lasts, what a game input becomes, the shaper's curve. Pure, so it is tested in Node;
// the audio player (src/game/audio/) builds the nodes from it.
import { CURVE, KIND, KNOB, type Knob, MODULE_KINDS } from './kinds';
import type { InputModule, Module, Patch } from './patch';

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

/** How long a one-shot lasts, in seconds: its longest envelope, from the start of its delay to the end of its release. */
export function oneShotLengthS(modules: Record<string, Module>): number {
  let longest = 0;
  for (const mod of Object.values(modules))
    if (mod.kind === KIND.ENVELOPE)
      longest = Math.max(
        longest,
        knobValue(mod, KNOB.DELAY_S) +
          knobValue(mod, KNOB.ATTACK_S) +
          knobValue(mod, KNOB.HOLD_S) +
          knobValue(mod, KNOB.RELEASE_S),
      );
  return longest;
}

/** What a game input's share (0 to 1, held inside it) becomes in the unit of the knob the input is wired to. */
export function mapInput(mod: InputModule, share: number): number {
  const s = Math.min(1, Math.max(0, share));
  const lo = knobValue(mod, KNOB.TO_MIN);
  const hi = knobValue(mod, KNOB.TO_MAX);
  // checkPatch refuses an exponential curve with an end at 0 or below; a patch that got past it maps in a line
  return mod.curve === CURVE.EXPONENTIAL && lo > 0 && hi > 0 ? lo * (hi / lo) ** s : lo + (hi - lo) * s;
}

/** The fuzz at drive 1: the k in the shaper's tanh(k·x) / tanh(k). */
const SHAPER_K_MAX = 50;

/** What the shaper makes of a sample x in −1..1 (kinds.ts): a straight line at drive 0, rounder as drive rises. */
export function shaperAt(drive: number, x: number): number {
  const k = SHAPER_K_MAX * drive;
  return k > 0 ? Math.tanh(k * x) / Math.tanh(k) : x;
}
