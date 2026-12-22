// What makes a patch playable, checked when it is registered: definePatch checks a patch in code at compile time, and
// this checks the rest that only a value can show (a knob out of range, a wire Web Audio can't make, a cycle), and any
// patch the compiler never saw, built in the studio or read from a link. Pure.
import {
  FILTER,
  isExponential,
  KIND,
  type Kind,
  type KindSpec,
  KNOB,
  type Knob,
  MODULE_KINDS,
  type NumberKnobSpec,
  OUTPUT,
  SHELF_Q_MAX,
} from './kinds';
import { BUS, OUT, type Patch, PRIORITY, type Wire } from './patch';
import { patternProblem } from './pattern';

const BUSES: readonly string[] = Object.values(BUS);
const PRIORITIES: readonly string[] = Object.values(PRIORITY);
// kebab-case, as a tunable key's segment: a module's name is typed in `sound set` and is part of `sound.<id>.<module>.<knob>`
const MODULE_NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const GAIN_DB_MIN = -60,
  GAIN_DB_MAX = 12;
const VARIATION_MAX = 0.5; // ±50 %: more and the sound stops being itself

type Fields = Record<string, unknown>; // a module as it comes: its kind and knobs can be anything
type Modules = Record<string, Fields>;
// A patch from a link names its kinds, modules and knobs itself, and a plain object answers to names it only inherits
// (`constructor`, `toString`): every lookup by such a name asks for the object's own.
const kindOf = (kind: unknown): KindSpec | undefined =>
  typeof kind === 'string' && Object.hasOwn(MODULE_KINDS, kind) ? MODULE_KINDS[kind as Kind] : undefined;
const knobOf = (spec: KindSpec | undefined, knob: unknown): NumberKnobSpec | undefined =>
  spec && typeof knob === 'string' && Object.hasOwn(spec.knobs, knob) ? spec.knobs[knob as Knob] : undefined;
// the modules by name with nothing inherited, so `modules[name]` is a module of the patch or undefined
const ownOnly = (modules: Modules): Modules => Object.assign(Object.create(null), modules);
// a module by the name a wire, a variation or a control gives, which is only a name when it is a string: `['echo']`
// would find `echo` and then match nothing that compares names
const moduleIn = (modules: Modules, name: unknown): Fields | undefined =>
  typeof name === 'string' ? modules[name] : undefined;
const isFields = (v: unknown): v is Fields => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
// a knob's value as the module gives it, or its kind's default
const valuesIn = (modules: Modules) => (name: string, knob: NumberKnobSpec) => {
  const v = modules[name][knob.field];
  return isNumber(v) ? v : knob.default;
};
const MIX_MAX = (MODULE_KINDS[KIND.DELAY].knobs[KNOB.MIX] as NumberKnobSpec).max;
const isAllEcho = (mod: Fields) => {
  if (mod.kind !== KIND.DELAY) return false;
  const mix = MODULE_KINDS[KIND.DELAY].knobs[KNOB.MIX] as NumberKnobSpec;
  return (isNumber(mod.mix) ? mod.mix : mix.default) >= MIX_MAX;
};
const filterType = (mod: Fields) => mod.type ?? MODULE_KINDS[KIND.FILTER].choices.type.default;
// below 1 its dry sound passes beside the delay, closes the loop without one, and Web Audio mutes it
const needsAllEcho = (name: string) => `${name}.${KNOB.MIX}: a loop goes through ${name}, which needs its mix at 1`;
const cycleProblem = (cycle: string[]) => `a cycle: ${cycle.join(' → ')}. Feedback needs a delay in it, at mix 1`;

/** Every reason the patch can't be played, one line each; none when it can. */
export function checkPatch(patch: Patch): string[] {
  const problems: string[] = [];
  const modules = ownOnly({});
  for (const [name, mod] of Object.entries(patch.modules as Record<string, unknown>))
    if (isFields(mod)) modules[name] = mod;
    else problems.push(`${name}: a module is a kind and its knobs`);
  const names = Object.keys(modules);
  const label = (name: string) => `${name} (${String(modules[name].kind)})`;
  const knobValue = valuesIn(modules);

  for (const name of names) {
    const mod = modules[name];
    if (name === OUT || !MODULE_NAME.test(name))
      problems.push(`${name}: a module's name is kebab-case and isn't "${OUT}"`);
    const spec = kindOf(mod.kind);
    if (!spec) {
      problems.push(`${name}: no module kind "${String(mod.kind)}"`);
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
    if (mod.kind === KIND.OSCILLATOR) known.add('pattern');
    for (const field of Object.keys(mod)) if (!known.has(field)) problems.push(`${label(name)} has no "${field}"`);
    problems.push(...moduleRules(name, modules, label));
  }

  const made: Wire[] = []; // the wires that can be made, which are the ones that can close a cycle
  const intoKnobs: Wire[] = []; // those of them into a knob, checked for range below
  let goesOut = false;
  for (const [i, w] of patch.wires.entries()) {
    const at = `wire ${i + 1} (${w.from} → ${w.to}${w.knob ? '.' + w.knob : ''})`;
    const first = patch.wires.findIndex(o => o.from === w.from && o.to === w.to && o.knob === w.knob);
    if (first < i) {
      problems.push(`${at}: the same as wire ${first + 1}, which would count twice`);
      continue;
    }
    if (!moduleIn(modules, w.from)) {
      problems.push(`${at}: no module "${w.from}"`);
      continue;
    }
    const from = kindOf(modules[w.from].kind);
    if (w.to === OUT) {
      if (w.knob) problems.push(`${at}: ${OUT} has no knobs`);
      else if (from?.output === OUTPUT.CONTROL) problems.push(`${at}: ${label(w.from)} moves a knob, it isn't a sound`);
      goesOut = true;
      continue;
    }
    if (!moduleIn(modules, w.to)) {
      problems.push(`${at}: no module "${w.to}"`);
      continue;
    }
    const to = kindOf(modules[w.to].kind);
    if (!from || !to) continue; // its kind is reported above
    let wrong = '';
    if (w.knob) {
      const knob = knobOf(to, w.knob);
      if (!knob) wrong = `${label(w.to)} has no knob "${w.knob}"`;
      else if (!knob.wireable)
        wrong = `${label(w.to)}'s ${w.knob} is set when the sound starts, so nothing can move it`;
      // what is wired in is added as it is, and Web Audio reads a low- or high-pass's Q in dB (kinds.ts)
      else if (modules[w.to].kind === KIND.FILTER && w.knob === KNOB.Q && filterType(modules[w.to]) !== FILTER.BANDPASS)
        wrong = `only a ${FILTER.BANDPASS}'s q can be wired: Web Audio reads a low- or high-pass's in dB`;
    } else if (from.output === OUTPUT.CONTROL) wrong = `${label(w.from)} goes into a knob`;
    else if (!to.signalIn) wrong = `${label(w.to)} takes no sound in`;
    if (wrong) problems.push(`${at}: ${wrong}`);
    else {
      made.push(w);
      if (w.knob) intoKnobs.push(w);
    }
  }
  if (!goesOut) problems.push(`nothing goes ${OUT}: the patch is silent`);
  problems.push(...checkRanges(intoKnobs, modules, label, knobValue));
  const cycle = cycleIn(made, modules);
  if (cycle) problems.push(cycleProblem(cycle));

  if (!patch.isLoop && !names.some(n => modules[n].kind === KIND.ENVELOPE))
    problems.push('a one-shot ends when its envelopes have, so it needs one');

  // the delays that are all echo now, but whose mix a roll or a control can take below 1; any of them can be there
  // at once, so a loop has to hold with all of them mixed, unless the patch has a cycle as it is, reported above
  const loosened = new Set<string>();
  const loosens = (module: unknown, knob: unknown): module is string => {
    const mod = moduleIn(modules, module);
    return knob === KNOB.MIX && !!mod && isAllEcho(mod);
  };
  for (const v of patch.variation ?? []) if (loosens(v.module, v.knob)) loosened.add(v.module);
  for (const c of patch.controls ?? [])
    for (const t of Array.isArray(c.targets) ? c.targets : [])
      if (loosens(t.module, t.knob) && !(t.from >= MIX_MAX && t.to >= MIX_MAX)) loosened.add(t.module);
  // those of them a loop goes through once they all count as mixed: each one that its own sound comes back round to.
  // Asking whether a loop holds without one of them would miss two loops apart, where the other loop is still there.
  const opened = new Set<string>();
  if (!cycle && loosened.size) {
    const nextByModule = wiresOnward(made, modules, loosened);
    for (const name of loosened) if (comesBackTo(name, nextByModule)) opened.add(name);
  }

  for (const v of patch.variation ?? []) {
    const mod = moduleIn(modules, v.module);
    if (!knobOf(kindOf(mod?.kind), v.knob)) problems.push(`variation: ${v.module} has no knob "${v.knob}"`);
    else if (v.knob === KNOB.MIX && opened.has(v.module)) problems.push(`variation on ${needsAllEcho(v.module)}`);
    if (!(isNumber(v.share) && v.share > 0 && v.share <= VARIATION_MAX))
      problems.push(`variation on ${v.module}.${v.knob}: a share is above 0 and at most ${VARIATION_MAX}`);
    if (v.group !== undefined && !isText(v.group))
      problems.push(`variation on ${v.module}.${v.knob}: a group is a name, not empty`);
  }
  problems.push(...checkControls(patch, modules, made, opened, label));

  const { mix } = patch;
  if (!BUSES.includes(mix.bus)) problems.push(`mix: no bus "${mix.bus}"`);
  if (!(isNumber(mix.gainDb) && GAIN_DB_MIN <= mix.gainDb && mix.gainDb <= GAIN_DB_MAX))
    problems.push(`mix: gainDb is ${GAIN_DB_MIN} to ${GAIN_DB_MAX}`);
  if (!(Number.isInteger(mix.maxVoices) && mix.maxVoices >= 1))
    problems.push('mix: maxVoices is a whole number, 1 or more');
  if (!PRIORITIES.includes(mix.priority))
    problems.push(`mix: priority is a tier (${PRIORITIES.join(', ')}), not "${mix.priority}"`);
  if (mix.cooldownS !== undefined && !(isNumber(mix.cooldownS) && mix.cooldownS >= 0))
    problems.push('mix: cooldownS is 0 or more');
  if (
    mix.positional &&
    !(isNumber(mix.referenceM) && mix.referenceM > 0 && isNumber(mix.maxM) && mix.maxM >= mix.referenceM)
  )
    problems.push('mix: a positional patch has referenceM above 0 and maxM at least as far');
  return problems;
}

// What a module's knobs must keep to together, beyond each one's own range. A control's ends are held to it as well.
function moduleRules(name: string, modules: Modules, label: (name: string) => string): string[] {
  const mod = modules[name];
  const spec = kindOf(mod.kind);
  if (!spec) return [];
  const value = (knob: Knob) => valuesIn(modules)(name, spec.knobs[knob] as NumberKnobSpec);
  const problems: string[] = [];
  if (mod.kind === KIND.FILTER && filterType(mod) !== FILTER.BANDPASS && value(KNOB.Q) > SHELF_Q_MAX)
    problems.push(`${label(name)}: a ${String(filterType(mod))}'s q above ${SHELF_Q_MAX} rings too loud`);
  if (mod.kind === KIND.INPUT && isExponential(mod.curve) && !(value(KNOB.TO_MIN) > 0 && value(KNOB.TO_MAX) > 0))
    problems.push(`${label(name)}: an exponential curve needs toMin and toMax above 0`);
  const pattern = mod.kind === KIND.OSCILLATOR && mod.pattern !== undefined ? patternProblem(mod.pattern) : null;
  if (pattern) problems.push(`${label(name)}: ${pattern}`);
  return problems;
}

// The first cycle in the wires that can be made, as the names along it, or null. A wire out of a delay that is all
// echo can't close one: Web Audio closes a loop through its delay, but a delay mixed with its dry sound passes that
// straight through as well.
function cycleIn(made: Wire[], modules: Modules): string[] | null {
  return findCycle(Object.keys(modules), wiresOnward(made, modules));
}

// The modules each one's wires go to, leaving out the wires from a delay that is all echo, unless `mixed` names it.
function wiresOnward(made: Wire[], modules: Modules, mixed?: ReadonlySet<string>): Map<string, string[]> {
  const nextByModule = new Map<string, string[]>(Object.keys(modules).map(n => [n, []]));
  for (const w of made) if (mixed?.has(w.from) || !isAllEcho(modules[w.from])) nextByModule.get(w.from)?.push(w.to);
  return nextByModule;
}

// whether following the wires on from `name` leads back to it
function comesBackTo(name: string, nextByModule: Map<string, string[]>): boolean {
  const seen = new Set<string>();
  const ahead = [...(nextByModule.get(name) ?? [])];
  for (let n = ahead.pop(); n !== undefined; n = ahead.pop()) {
    if (n === name) return true;
    if (seen.has(n)) continue;
    seen.add(n);
    ahead.push(...(nextByModule.get(n) ?? []));
  }
  return false;
}

// Where each knob a control is wired into can go, against the knob's own range: an input replaces the knob's value with
// its mapping, and LFOs and envelopes add to it (kinds.ts). One input per knob: two would each claim to be its value.
function checkRanges(
  wires: Wire[],
  modules: Modules,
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
    const target = knobOf(kindOf(modules[to].kind), knobName);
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
// name when it is given. At each end, with the rest of the patch as it is, the patch still plays: what the wiring adds
// to its knobs stays in their ranges (a pitch control at its lowest under a wide LFO would swing below 1 Hz) and its
// modules keep their own rules. `opened` names the delays a loop goes through, whose mix nothing may lower.
function checkControls(
  patch: Patch,
  modules: Modules,
  made: Wire[],
  opened: ReadonlySet<string>,
  label: (name: string) => string,
): string[] {
  const problems: string[] = [];
  const labels = new Set<string>();
  const intoKnobs = made.filter(w => w.knob);
  const replaced = new Set(intoKnobs.filter(w => modules[w.from].kind === KIND.INPUT).map(w => `${w.to}.${w.knob}`));
  // what depends on the knobs' values, so a control can break it
  const problemsWith = (mods: Modules) => [
    ...Object.keys(mods).flatMap(name => moduleRules(name, mods, label)),
    ...checkRanges(intoKnobs, mods, label, valuesIn(mods)),
  ];
  const asItIs = new Set(problemsWith(modules));
  for (const [i, c] of (patch.controls ?? []).entries()) {
    const at = `control ${i + 1}${isText(c.label) ? ` (${c.label})` : ''}`;
    if (!isText(c.label)) problems.push(`${at}: a control has a label`);
    else if (labels.has(c.label)) problems.push(`${at}: another control has this label`);
    else labels.add(c.label);
    if (c.help !== undefined && !isText(c.help)) problems.push(`${at}: its help is a line of text, not empty`);
    if (c.group !== undefined && !isText(c.group)) problems.push(`${at}: its group is a name, not empty`);
    if (!c.targets?.length) problems.push(`${at}: it moves no knob`);
    let fits = true;
    const moves = new Set<string>();
    for (const t of c.targets ?? []) {
      const knob = knobOf(kindOf(moduleIn(modules, t.module)?.kind), t.knob);
      if (!knob) {
        problems.push(`${at}: ${t.module} has no knob "${t.knob}"`);
        fits = false;
        continue;
      }
      // twice, and only the last would be checked at each end
      if (moves.has(`${t.module}.${t.knob}`)) problems.push(`${at}: it moves ${t.module}.${t.knob} twice`);
      moves.add(`${t.module}.${t.knob}`);
      if (t.knob === KNOB.MIX && opened.has(t.module) && !(t.from >= MIX_MAX && t.to >= MIX_MAX))
        problems.push(`${at}: ${needsAllEcho(t.module)}`);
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
      const moved = ownOnly(modules);
      for (const t of c.targets) {
        // every target was found above, or the control was skipped
        const { field } = knobOf(kindOf(modules[t.module].kind), t.knob) as NumberKnobSpec;
        moved[t.module] = { ...moved[t.module], [field]: t[pick] };
      }
      for (const p of problemsWith(moved)) if (!asItIs.has(p)) problems.push(`${at} at ${end}: ${p}`);
    }
  }
  return problems;
}

// the first cycle along `nextByModule`, which lists the modules each one's wires go to, or null
function findCycle(names: string[], nextByModule: Map<string, string[]>): string[] | null {
  const DONE = 1,
    ON_PATH = 2;
  const state = new Map<string, number>();
  const path: string[] = [];
  const visit = (n: string): string[] | null => {
    if (state.get(n) === ON_PATH) return [...path.slice(path.indexOf(n)), n];
    if (state.get(n) === DONE) return null;
    state.set(n, ON_PATH);
    path.push(n);
    for (const m of nextByModule.get(n) ?? []) {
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
