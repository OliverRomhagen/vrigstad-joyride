// The studio's rules as pure functions of a patch: what feeds what, the order the rack reads in, each knob's slider,
// what a wire does in words, the signal map, the rules for a cable and the patch as code. No DOM and no state, so the
// game's studio (#581) can take them as they are.
import {
  BUS,
  CURVE,
  FILTER,
  GAME_INPUT,
  isOfTheKnob,
  isShelfQ,
  KIND,
  KNOB,
  knobValue,
  MODULE_KINDS,
  NOISE,
  OUT,
  OUTPUT,
  PRIORITY,
  SHELF_Q_MAX,
  targetOf,
  WAVE,
} from './kinds.js';

export const kindOf = (patch, name) => MODULE_KINDS[patch.modules[name].kind];
const isSignal = (patch, name) => kindOf(patch, name).output === OUTPUT.SIGNAL;

/** the modules in signal order, sources first, so a list read top to bottom follows the signal */
export function ordered(patch) {
  const names = Object.keys(patch.modules);
  const incoming = new Map(names.map(n => [n, 0]));
  for (const w of patch.wires) if (w.to !== OUT && incoming.has(w.to)) incoming.set(w.to, incoming.get(w.to) + 1);
  const out = [];
  const ready = names.filter(n => incoming.get(n) === 0);
  while (ready.length) {
    const n = ready.shift();
    out.push(n);
    for (const w of patch.wires)
      if (w.from === n && w.to !== OUT && incoming.has(w.to)) {
        incoming.set(w.to, incoming.get(w.to) - 1);
        if (incoming.get(w.to) === 0) ready.push(w.to);
      }
    ready.sort((a, b) => names.indexOf(a) - names.indexOf(b));
  }
  return out;
}

/** what a module feeds, directly or further on */
function downstream(patch, name) {
  const seen = new Set();
  const next = [name];
  while (next.length) {
    const n = next.pop();
    for (const w of patch.wires)
      if (w.from === n && w.to !== OUT && !seen.has(w.to)) {
        seen.add(w.to);
        next.push(w.to);
      }
  }
  return seen;
}
/** wiring `from` into `to` would close a loop without a delay, which Web Audio refuses */
export const wouldLoop = (patch, from, to) => from === to || downstream(patch, to).has(from);
export const wireInto = (patch, name, knob) => patch.wires.find(w => w.to === name && w.knob === knob);
/** a game input decides this knob, so its own value and slider don't count */
export const isReplaced = (patch, name, knob) => {
  const w = wireInto(patch, name, knob);
  return !!w && patch.modules[w.from]?.kind === KIND.INPUT;
};

/** why `from` can't plug into `socket` (`in`, or a knob) of `to`, or null when it can: one rule for the rack and the board */
export function wireRefusal(patch, from, to, socket) {
  if (from === to) return 'A module can’t feed itself.';
  if (socket === 'in') {
    if (!isSignal(patch, from)) return `${from} moves knobs: plug it into a knob.`;
    if (patch.wires.some(w => w.from === from && w.to === to && !w.knob)) return 'Already wired.';
    if (to !== OUT && wouldLoop(patch, from, to)) return 'That would make a loop, which needs a delay.';
    return null;
  }
  if (isShelfQ(patch.modules[to], socket)) return 'A low- or high-pass’s q takes no wire.';
  if (wouldLoop(patch, from, to)) return 'That would make a loop, which needs a delay.';
  return null;
}

// ---------- sliders: a knob's range and how its slider is spread over it ----------
export const TAPER = { LINEAR: 'linear', LOG: 'log', CUBE: 'cube', SIGNED: 'signed' };
/** a slider's steps: fine enough for a pitch on a log taper */
export const SLIDER_STEPS = 1000;

export function taperFor(spec) {
  if (spec.unit === 'Hz' && spec.min > 0) return { min: spec.min, max: spec.max, taper: TAPER.LOG, unit: 'Hz' };
  if (spec.unit === 's') return { min: spec.min, max: spec.max, taper: TAPER.CUBE, unit: 's' };
  if (spec.signed) return { min: spec.min, max: spec.max, taper: TAPER.SIGNED, unit: spec.unit };
  return { min: spec.min, max: spec.max, taper: TAPER.LINEAR, unit: spec.unit };
}

/** a knob's slider; a depth or a mapping takes the unit and range of the knob it drives */
export function scaleOf(patch, name, knob) {
  const spec = kindOf(patch, name).knobs[knob];
  // the format's check refuses more resonance on a low- or high-pass, so the slider stops there
  if (isShelfQ(patch.modules[name], knob)) return taperFor({ ...spec, max: SHELF_Q_MAX });
  if (!isOfTheKnob(spec)) return taperFor(spec);
  const target = targetOf(patch, name)?.spec;
  if (knob === KNOB.TO_MIN || knob === KNOB.TO_MAX) return taperFor(target ?? { min: 0, max: 1, unit: '' });
  if (!target) return { min: -1, max: 1, taper: TAPER.SIGNED, unit: '' };
  const reach = target.unit === 'Hz' ? 5000 : target.max - target.min;
  return { min: -reach, max: reach, taper: TAPER.SIGNED, unit: target.unit };
}

/** a value's place on its slider, 0 to 1 */
export function toShare(v, sc) {
  const clamped = Math.min(sc.max, Math.max(sc.min, v));
  if (sc.taper === TAPER.LOG) return Math.log(clamped / sc.min) / Math.log(sc.max / sc.min);
  if (sc.taper === TAPER.CUBE) return Math.cbrt((clamped - sc.min) / (sc.max - sc.min));
  if (sc.taper === TAPER.SIGNED) {
    const reach = Math.max(Math.abs(sc.min), sc.max);
    return (Math.sign(clamped) * Math.sqrt(Math.abs(clamped) / reach) + 1) / 2;
  }
  return (clamped - sc.min) / (sc.max - sc.min);
}
export function fromShare(p, sc) {
  let v;
  if (sc.taper === TAPER.LOG) v = sc.min * (sc.max / sc.min) ** p;
  else if (sc.taper === TAPER.CUBE) v = sc.min + p ** 3 * (sc.max - sc.min);
  else if (sc.taper === TAPER.SIGNED) {
    const s = p * 2 - 1;
    v = Math.sign(s) * s * s * Math.max(Math.abs(sc.min), sc.max);
  } else v = sc.min + p * (sc.max - sc.min);
  return tidy(Math.min(sc.max, Math.max(sc.min, v)));
}
/** three significant figures, so a copied patch reads as numbers someone chose */
const tidy = v => (Math.abs(v) < 1e-4 ? 0 : Number(v.toPrecision(3)));

export function fmt(v, unit) {
  if (unit === 's') return v < 1 ? `${Math.round(v * 1000)} ms` : `${v.toFixed(2)} s`;
  if (unit === '%') return `${Math.round(v * 100)} %`;
  const n = Math.abs(v) >= 100 ? Math.round(v) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2);
  return `${v > 0 && unit === 'ct' ? '+' : ''}${n}${unit ? ` ${unit}` : ''}`;
}

/**
 * what a wire into a knob does, in words: an input sets the knob, an LFO or an envelope adds to it. Parts, so the
 * names can be drawn apart: `{ text }` plain, `{ name }` a module.
 */
export function wireParts(patch, name, knob, wire) {
  const from = patch.modules[wire.from];
  const unit = scaleOf(patch, name, knob).unit;
  const depthWire = isReplaced(patch, wire.from, KNOB.DEPTH) ? wireInto(patch, wire.from, KNOB.DEPTH) : null;
  const by = { name: wire.from };
  if (from.kind === KIND.INPUT)
    return [
      { text: 'set by ' },
      by,
      {
        text: `${wire.from === from.input ? '' : ` (${from.input})`}: ${fmt(knobValue(from, KNOB.TO_MIN), unit)} to ${fmt(knobValue(from, KNOB.TO_MAX), unit)}`,
      },
    ];
  if (from.kind === KIND.LFO) {
    const rate = fmt(knobValue(from, KNOB.RATE_HZ), 'Hz');
    return depthWire
      ? [{ text: '+ ' }, by, { text: ` swings it ${rate}, as far as ` }, { name: depthWire.from }, { text: ' says' }]
      : [{ text: '+ ' }, by, { text: ` swings it ±${fmt(Math.abs(knobValue(from, KNOB.DEPTH)), unit)}, ${rate}` }];
  }
  if (from.kind === KIND.ENVELOPE) {
    const base = knobValue(patch.modules[name], knob);
    return depthWire
      ? [{ text: '+ ' }, by, { text: ' each play, as far as ' }, { name: depthWire.from }, { text: ' says' }]
      : [
          { text: '+ ' },
          by,
          { text: ` each play: ${fmt(base, unit)} up to ${fmt(base + knobValue(from, KNOB.DEPTH), unit)} and back` },
        ];
  }
  return [{ text: '+ the sound of ' }, by, { text: ', added to it' }];
}

// ---------- the patch as code, to paste into a PR ----------
const CONSTS = {
  kind: ['KIND', KIND],
  wave: ['WAVE', WAVE],
  colour: ['NOISE', NOISE],
  type: ['FILTER', FILTER],
  curve: ['CURVE', CURVE],
  input: ['GAME_INPUT', GAME_INPUT],
  bus: ['BUS', BUS],
  priority: ['PRIORITY', PRIORITY],
  knob: ['KNOB', KNOB],
};
const constRef = (field, value) => {
  const [mapName, map] = CONSTS[field];
  const key = Object.keys(map).find(k => map[k] === value);
  return key ? `${mapName}.${key}` : `'${value}'`;
};
const keyOf = name => (/^[a-z][a-zA-Z0-9]*$/.test(name) ? name : `'${name}'`);
// a list of numbers (an oscillator's firing `pattern`) keeps its brackets
const literal = (field, value) =>
  CONSTS[field]
    ? constRef(field, value)
    : typeof value === 'string'
      ? `'${value}'`
      : Array.isArray(value)
        ? `[${value.join(', ')}]`
        : String(value);
const objectCode = obj =>
  `{ ${Object.entries(obj)
    .map(([k, v]) => `${k}: ${literal(k, v)}`)
    .join(', ')} }`;

/**
 * a string as a single-quoted JS literal, as the rest of the code is, safe whatever it holds: JSON escapes the
 * backslashes and line breaks, then its double quotes go back to plain and single ones are escaped. A help line is
 * free text.
 */
const quote = text => `'${JSON.stringify(String(text)).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'`;

export function patchCode(patch, id) {
  // a name someone typed ("My zap 2") becomes an identifier: myZap2
  const words = id
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const joined = words.map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join('') || 'sound';
  const camel = /^[0-9]/.test(joined) ? `sound${joined}` : joined;
  const lines = [`export const ${camel} = definePatch({`, '  modules: {'];
  for (const name of ordered(patch)) lines.push(`    ${keyOf(name)}: ${objectCode(patch.modules[name])},`);
  lines.push('  },', '  wires: [');
  for (const w of patch.wires)
    lines.push(
      `    { from: '${w.from}', to: ${w.to === OUT ? 'OUT' : `'${w.to}'`}${w.knob ? `, knob: ${constRef('knob', w.knob)}` : ''} },`,
    );
  lines.push('  ],', `  isLoop: ${patch.isLoop},`);
  if (patch.variation?.length) {
    lines.push('  variation: [');
    for (const v of patch.variation)
      lines.push(
        `    { module: '${v.module}', knob: ${constRef('knob', v.knob)}, share: ${v.share}${v.group ? `, group: '${v.group}'` : ''} },`,
      );
    lines.push('  ],');
  }
  if (patch.controls?.length) {
    lines.push('  controls: [');
    for (const c of patch.controls) {
      const head = [`label: ${quote(c.label)}`];
      if (c.help) head.push(`help: ${quote(c.help)}`);
      if (c.group) head.push(`group: ${quote(c.group)}`);
      lines.push(`    {`, `      ${head.join(', ')},`, '      targets: [');
      for (const t of c.targets)
        lines.push(
          `        { module: '${t.module}', knob: ${constRef('knob', t.knob)}, from: ${t.from}, to: ${t.to} },`,
        );
      lines.push('      ],', '    },');
    }
    lines.push('  ],');
  }
  lines.push(`  mix: ${objectCode(patch.mix)},`, '});');
  return lines.join('\n');
}

/** a module of `kind` with every knob and choice at its default, so the rack shows them all */
export function newModule(kind) {
  const spec = MODULE_KINDS[kind];
  const m = { kind };
  for (const [field, c] of Object.entries(spec.choices)) m[field] = c.default;
  for (const k of Object.values(spec.knobs)) m[k.field] = k.default;
  return m;
}

// ---------- Simple controls for any sound: the patch's own controls, or each module's main knob ----------
// A patch's `controls` are part of the sound, as its variation is: each a plain-language slider with a label, an
// optional help line and group, and the knobs it moves together, each between two values, as Logic's Smart Controls do.
// The player ignores them; the studio shows them in Simple, and the game's studio will too.

/** every knob a control moves is in the patch, and it moves at least one */
export const controlFits = (patch, control) =>
  control.targets.length > 0 &&
  control.targets.every(t => patch.modules[t.module] && MODULE_KINDS[patch.modules[t.module].kind].knobs[t.knob]);

/** where a control sits, 0 to 1, read back from its first knob: Simple and the board always agree */
export function controlShare(patch, control) {
  const t = control.targets[0];
  const sc = scaleOf(patch, t.module, t.knob);
  const a = toShare(t.from, sc);
  const b = toShare(t.to, sc);
  const v = toShare(knobValue(patch.modules[t.module], t.knob), sc);
  return a === b ? 0 : Math.min(1, Math.max(0, (v - a) / (b - a)));
}

/** each knob's value for a control at `share`, along that knob's own slider, so a pitch moves on a log scale */
export const controlValues = (patch, control, share) =>
  control.targets.map(t => {
    const sc = scaleOf(patch, t.module, t.knob);
    const a = toShare(t.from, sc);
    return { module: t.module, knob: t.knob, value: fromShare(a + (toShare(t.to, sc) - a) * share, sc) };
  });

/** for a sound with no controls: each module's first knob that is its own, in signal order (game inputs left out) */
export const mainKnobs = patch =>
  ordered(patch).flatMap(name => {
    const m = patch.modules[name];
    if (m.kind === KIND.INPUT) return [];
    const knob = Object.keys(MODULE_KINDS[m.kind].knobs).find(k => !isReplaced(patch, name, k));
    return knob ? [{ name, knob }] : [];
  });

/**
 * how loud a positional sound is at a distance (a share of its level): full within its reference distance, then
 * falling as Web Audio's inverse model does (rolloff 1: half as loud at twice the reference), and silent past its
 * max, where the game stops it. The curve is the studio's stand-in until the format and the game's player settle one.
 */
export function falloffGain(distanceM, referenceM, maxM) {
  if (distanceM >= maxM) return 0;
  return referenceM / Math.max(referenceM, distanceM);
}
