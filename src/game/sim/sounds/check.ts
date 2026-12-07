// What makes a patch playable, checked when it is registered: definePatch checks a patch in code at compile time, and
// this checks the rest that only a value can show (a knob out of range, a wire Web Audio can't make, a cycle), and any
// patch the compiler never saw, built in the studio or read from a link. Pure.
import {
  CURVE,
  FILTER,
  KIND,
  type Kind,
  type KindSpec,
  KNOB,
  MODULE_KINDS,
  type NumberKnobSpec,
  OUTPUT,
  SHELF_Q_MAX,
} from './kinds';
import { BUS, OUT, type Patch, type Wire } from './patch';

const BUSES: readonly string[] = Object.values(BUS);
// kebab-case, as a tunable key's segment: a module's name is typed in `sound set` and is part of `sound.<id>.<module>.<knob>`
const MODULE_NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const PRIORITY_MIN = 1,
  PRIORITY_MAX = 9;
const GAIN_DB_MIN = -60,
  GAIN_DB_MAX = 12;
const VARIATION_MAX = 0.5; // ±50 %: more and the sound stops being itself

type Fields = Record<string, unknown> & { kind: string };
const kindOf = (kind: string): KindSpec | undefined => MODULE_KINDS[kind as Kind];
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
// a knob's value as the module gives it, or its kind's default
const valuesIn = (modules: Record<string, Fields>) => (name: string, knob: NumberKnobSpec) => {
  const v = modules[name][knob.field];
  return isNumber(v) ? v : knob.default;
};
const isAllEcho = (mod: Fields) => {
  if (mod.kind !== KIND.DELAY) return false;
  const mix = MODULE_KINDS[KIND.DELAY].knobs[KNOB.MIX] as NumberKnobSpec;
  return (isNumber(mod.mix) ? mod.mix : mix.default) >= mix.max;
};

/** Every reason the patch can't be played, one line each; none when it can. */
export function checkPatch(patch: Patch): string[] {
  const problems: string[] = [];
  const modules = patch.modules as Record<string, Fields>;
  const names = Object.keys(modules);
  const label = (name: string) => `${name} (${modules[name].kind})`;
  const knobValue = valuesIn(modules);

  for (const name of names) {
    const mod = modules[name];
    if (name === OUT || !MODULE_NAME.test(name))
      problems.push(`${name}: a module's name is kebab-case and isn't "${OUT}"`);
    const spec = kindOf(mod.kind);
    if (!spec) {
      problems.push(`${name}: no module kind "${mod.kind}"`);
      continue;
    }
    const known = new Set(['kind']);
    for (const knob of Object.values(spec.knobs)) {
      known.add(knob.field);
      const value = mod[knob.field];
      if (value === undefined) continue; // the kind's default
      if (!isNumber(value) || !(knob.min <= value && value <= knob.max))
        problems.push(
          `${label(name)}: ${knob.field} ${String(value)} is outside ${knob.min}..${knob.max} ${knob.unit}`.trimEnd(),
        );
    }
    for (const c of Object.values(spec.choices)) {
      known.add(c.field);
      const value = mod[c.field];
      if (value !== undefined && !c.options.includes(value as string))
        problems.push(`${label(name)}: ${c.field} "${String(value)}" isn't one of ${c.options.join(', ')}`);
    }
    for (const field of Object.keys(mod)) if (!known.has(field)) problems.push(`${label(name)} has no "${field}"`);
    if (mod.kind === KIND.FILTER && mod.type !== FILTER.BANDPASS && isNumber(mod.q) && mod.q > SHELF_Q_MAX)
      problems.push(`${label(name)}: a ${String(mod.type)}'s q above ${SHELF_Q_MAX} rings too loud`);
    if (mod.kind === KIND.INPUT && mod.curve === CURVE.EXPONENTIAL && !(Number(mod.toMin) > 0 && Number(mod.toMax) > 0))
      problems.push(`${label(name)}: an exponential curve needs toMin and toMax above 0`);
  }

  const next = new Map<string, string[]>(names.map(n => [n, []]));
  const intoKnobs: Wire[] = []; // the wires that can be made into a knob, checked for range below
  let toOut = false;
  for (const [i, w] of patch.wires.entries()) {
    const at = `wire ${i + 1} (${w.from} → ${w.to}${w.knob ? '.' + w.knob : ''})`;
    if (!modules[w.from]) {
      problems.push(`${at}: no module "${w.from}"`);
      continue;
    }
    const from = kindOf(modules[w.from].kind);
    if (w.to === OUT) {
      if (w.knob) problems.push(`${at}: ${OUT} has no knobs`);
      else if (from?.output === OUTPUT.CONTROL) problems.push(`${at}: ${label(w.from)} moves a knob, it isn't a sound`);
      toOut = true;
      continue;
    }
    if (!modules[w.to]) {
      problems.push(`${at}: no module "${w.to}"`);
      continue;
    }
    const to = kindOf(modules[w.to].kind);
    if (!from || !to) continue; // its kind is reported above
    let wrong = '';
    if (w.knob) {
      const knob = to.knobs[w.knob];
      if (!knob) wrong = `${label(w.to)} has no knob "${w.knob}"`;
      else if (!knob.wireable)
        wrong = `${label(w.to)}'s ${w.knob} is set when the sound starts, so nothing can move it`;
    } else if (from.output === OUTPUT.CONTROL) wrong = `${label(w.from)} goes into a knob`;
    else if (!to.signalIn) wrong = `${label(w.to)} takes no sound in`;
    if (wrong) problems.push(`${at}: ${wrong}`);
    else {
      // only a wire that can be made can close a cycle, and one out of a delay that is all echo can't: Web Audio
      // closes a loop through its delay, but a delay mixed with its dry sound passes that straight through as well
      if (!isAllEcho(modules[w.from])) next.get(w.from)?.push(w.to);
      if (w.knob) intoKnobs.push(w);
    }
  }
  if (!toOut) problems.push(`nothing goes ${OUT}: the patch is silent`);
  problems.push(...checkRanges(intoKnobs, modules, label, knobValue));
  const cycle = findCycle(names, next);
  if (cycle) problems.push(`a cycle: ${cycle.join(' → ')}. Feedback needs a delay in it, at mix 1`);

  if (!patch.isLoop && !names.some(n => modules[n].kind === KIND.ENVELOPE))
    problems.push('a one-shot ends when its envelopes have, so it needs one');

  for (const v of patch.variation ?? []) {
    const spec = modules[v.module] && kindOf(modules[v.module].kind);
    if (!spec?.knobs[v.knob]) problems.push(`variation: ${v.module} has no knob "${v.knob}"`);
    if (!(isNumber(v.share) && v.share > 0 && v.share <= VARIATION_MAX))
      problems.push(`variation on ${v.module}.${v.knob}: a share is above 0 and at most ${VARIATION_MAX}`);
    if (v.group !== undefined && !isText(v.group))
      problems.push(`variation on ${v.module}.${v.knob}: a group is a name, not empty`);
  }
  problems.push(...checkControls(patch, modules, intoKnobs, label));

  const { mix } = patch;
  if (!BUSES.includes(mix.bus)) problems.push(`mix: no bus "${mix.bus}"`);
  if (!(isNumber(mix.gainDb) && GAIN_DB_MIN <= mix.gainDb && mix.gainDb <= GAIN_DB_MAX))
    problems.push(`mix: gainDb is ${GAIN_DB_MIN} to ${GAIN_DB_MAX}`);
  if (!(Number.isInteger(mix.maxVoices) && mix.maxVoices >= 1))
    problems.push('mix: maxVoices is a whole number, 1 or more');
  if (!(Number.isInteger(mix.priority) && PRIORITY_MIN <= mix.priority && mix.priority <= PRIORITY_MAX))
    problems.push(`mix: priority is a whole number from ${PRIORITY_MIN} to ${PRIORITY_MAX}`);
  if (mix.cooldownS !== undefined && !(isNumber(mix.cooldownS) && mix.cooldownS >= 0))
    problems.push('mix: cooldownS is 0 or more');
  if (
    mix.positional &&
    !(isNumber(mix.referenceM) && mix.referenceM > 0 && isNumber(mix.maxM) && mix.maxM >= mix.referenceM)
  )
    problems.push('mix: a positional patch has referenceM above 0 and maxM at least as far');
  return problems;
}

// Where each knob a control is wired into can go, against the knob's own range: an input replaces the knob's value with
// its mapping, and LFOs and envelopes add to it (kinds.ts). One input per knob: two would each claim to be its value.
function checkRanges(
  wires: Wire[],
  modules: Record<string, Fields>,
  label: (name: string) => string,
  knobValue: (name: string, knob: NumberKnobSpec) => number,
): string[] {
  const problems: string[] = [];
  const byKnob = new Map<string, Wire[]>();
  for (const w of wires) {
    const key = `${w.to}.${w.knob}`;
    byKnob.set(key, [...(byKnob.get(key) ?? []), w]);
  }
  for (const [key, into] of byKnob) {
    const { to, knob: knobName } = into[0];
    const target = kindOf(modules[to].kind)?.knobs[knobName as keyof KindSpec['knobs']];
    if (!target) continue;
    const spec = (kind: Kind) => MODULE_KINDS[kind].knobs;
    const inputs = into.filter(w => modules[w.from].kind === KIND.INPUT);
    if (inputs.length > 1) problems.push(`${key}: ${inputs.length} inputs drive it, and each would replace it`);
    // with inputs, the knob's own value is replaced: it can be anywhere any of them maps to
    const ends = inputs.flatMap(w =>
      [KNOB.TO_MIN, KNOB.TO_MAX].map(k => knobValue(w.from, spec(KIND.INPUT)[k] as NumberKnobSpec)),
    );
    if (!ends.length) ends.push(knobValue(to, target));
    let lo = Math.min(...ends),
      hi = Math.max(...ends);
    for (const w of into) {
      const kind = modules[w.from].kind;
      if (kind === KIND.INPUT) continue;
      const depthKnob = spec(kind as Kind)[KNOB.DEPTH] as NumberKnobSpec | undefined;
      if (!depthKnob || wires.some(o => o.to === w.from && o.knob === KNOB.DEPTH)) continue; // a wired depth moves while it plays
      const d = knobValue(w.from, depthKnob);
      if (kind === KIND.LFO) {
        lo -= Math.abs(d);
        hi += Math.abs(d);
      } else {
        lo += Math.min(0, d);
        hi += Math.max(0, d);
      }
    }
    if (lo < target.min || hi > target.max)
      problems.push(
        `${label(to)}: its ${knobName} reaches ${round(lo)}..${round(hi)}, outside ${target.min}..${target.max} ${target.unit}`.trimEnd(),
      );
  }
  return problems;
}

const round = (v: number) => Math.round(v * 1000) / 1000;

// A control moves knobs the patch has, each between two values inside the knob's range, and none that a game input
// replaces, where it would do nothing; one label each, as the studio lists them by it, and a help or group that is a
// name when it is given. At each end, with the rest of the patch as it is, what the wiring adds to its knobs stays in
// their ranges too: a pitch control at its lowest under a wide LFO would swing below 1 Hz.
function checkControls(
  patch: Patch,
  modules: Record<string, Fields>,
  intoKnobs: Wire[],
  label: (name: string) => string,
): string[] {
  const problems: string[] = [];
  const labels = new Set<string>();
  const replaced = new Set(intoKnobs.filter(w => modules[w.from].kind === KIND.INPUT).map(w => `${w.to}.${w.knob}`));
  const asItIs = new Set(checkRanges(intoKnobs, modules, label, valuesIn(modules)));
  for (const [i, c] of (patch.controls ?? []).entries()) {
    const at = `control ${i + 1}${isText(c.label) ? ` (${c.label})` : ''}`;
    if (!isText(c.label)) problems.push(`${at}: a control has a label`);
    else if (labels.has(c.label)) problems.push(`${at}: another control has this label`);
    else labels.add(c.label);
    if (c.help !== undefined && !isText(c.help)) problems.push(`${at}: its help is a line of text, not empty`);
    if (c.group !== undefined && !isText(c.group)) problems.push(`${at}: its group is a name, not empty`);
    if (!c.targets?.length) problems.push(`${at}: it moves no knob`);
    let fits = true;
    for (const t of c.targets ?? []) {
      const knob = modules[t.module] && kindOf(modules[t.module].kind)?.knobs[t.knob];
      if (!knob) {
        problems.push(`${at}: ${t.module} has no knob "${t.knob}"`);
        fits = false;
        continue;
      }
      if (replaced.has(`${t.module}.${t.knob}`))
        problems.push(`${at}: a game input replaces ${t.module}.${t.knob}, so the control can't move it`);
      for (const end of [t.from, t.to])
        if (!(isNumber(end) && knob.min <= end && end <= knob.max)) {
          problems.push(
            `${at}: ${t.module}.${t.knob} ${String(end)} is outside ${knob.min}..${knob.max} ${knob.unit}`.trimEnd(),
          );
          fits = false;
        }
    }
    if (!fits) continue;
    for (const [end, pick] of [
      ['0', 'from'],
      ['1', 'to'],
    ] as const) {
      const moved = { ...modules };
      for (const t of c.targets) {
        // every target was found above, or the control was skipped
        const field = (MODULE_KINDS[modules[t.module].kind as Kind].knobs[t.knob] as NumberKnobSpec).field;
        moved[t.module] = { ...moved[t.module], [field]: t[pick] };
      }
      for (const p of checkRanges(intoKnobs, moved, label, valuesIn(moved)))
        if (!asItIs.has(p)) problems.push(`${at} at ${end}: ${p}`);
    }
  }
  return problems;
}

// the first cycle in the wiring, as the names along it, or null: Web Audio closes one only with a delay in it
function findCycle(names: string[], next: Map<string, string[]>): string[] | null {
  const DONE = 1,
    ON_PATH = 2;
  const state = new Map<string, number>();
  const path: string[] = [];
  const visit = (n: string): string[] | null => {
    if (state.get(n) === ON_PATH) return [...path.slice(path.indexOf(n)), n];
    if (state.get(n) === DONE) return null;
    state.set(n, ON_PATH);
    path.push(n);
    for (const m of next.get(n) ?? []) {
      const found = visit(m);
      if (found) return found;
    }
    path.pop();
    state.set(n, DONE);
    return null;
  };
  for (const n of names) {
    const found = visit(n);
    if (found) return found;
  }
  return null;
}
