// The sound studio's rack as a working prototype (#581): pick a board, play it, turn its knobs, wire modules, mutate
// and copy the patch as code. It draws every module from its kind's declaration (kinds.js), so a kind added there
// shows up here with no change. Not the game's code: the studio in the game is a Svelte panel behind ?lab=sound-studio.
import { mountBoard } from './board.js';
import { BOARDS } from './boards.js';
import { help } from './help.js';
import {
  BUS,
  CURVE,
  FILTER,
  GAME_INPUT,
  isShelfQ,
  KIND,
  KNOB,
  knobValue,
  MODULE_KINDS,
  NOISE,
  OUT,
  OUTPUT,
  SHELF_Q_MAX,
  targetOf,
  WAVE,
} from './kinds.js';
import { Player, patchLength } from './player.js';
import { buildSimplePatch, SIMPLE_BOARDS, SIMPLE_SECTIONS } from './simple.js';

/** where Mutate's amount starts: each unlocked knob moves at most this share of its slider, a gentle nudge */
const MUTATE_START = 0.06;
/** a repeated one-shot waits this long after its end before it plays again (s) */
const REPEAT_GAP_S = 0.35;
const SLIDER_STEPS = 1000;
/** the five priorities, named by what they keep when the voices run out */
const PRIORITIES = [
  [9, 'warnings, the siren'],
  [7, 'rewards'],
  [5, 'your own actions'],
  [3, 'other things happening'],
  [1, 'hovers, ambience'],
];
/** where each game input starts when you open a board: an engine ticking over, a little throttle */
const START_INPUTS = {
  [GAME_INPUT.REVS]: 0.2,
  [GAME_INPUT.THROTTLE]: 0.15,
  [GAME_INPUT.SPEED]: 0,
  [GAME_INPUT.DAMAGE]: 0,
};
/** the pretend car of Drive mode: how fast it gains and loses speed (share of top speed per second) */
const DRIVE = { ACCEL: 0.16, COAST: 0.05, BRAKE_KEY: 's', GAS_KEY: 'w', GEARS: 3, TOP_KMH: 160 };

/** the two ways to build a sound: a fixed synth with sliders only, or the full rack of modules and wires */
const MODE = { SIMPLE: 'simple', FULL: 'full', BOARD: 'board' };

const $ = id => document.getElementById(id);
const clone = v => structuredClone(v);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** the loop that is playing now, if any: a finished one-shot's voice doesn't count */
const loopPlaying = () => !!voice?.isLoop && !voice.stopping;

const S = {
  mode: MODE.SIMPLE,
  /** where each module was dragged on the board, kept while the patch's shape stays */
  boardPos: {},
  /** the Simple synth's settings; its patch is built from them after every change */
  simple: clone(SIMPLE_BOARDS[0].params),
  /** the Simple board the synth started from, kept while Full and Board pick their own */
  simpleId: SIMPLE_BOARDS[0].id,
  boardId: 'engine',
  patch: clone(BOARDS[0].patch),
  /** `module.knob` Mutate leaves alone */
  locks: new Set(),
  /** `module.knob` the last Mutate moved */
  changed: new Set(),
  undo: null,
  open: new Set(),
  /** `module.knob` whose "from" menu is open though nothing is wired yet */
  wiring: new Set(),
  mapOpen: true,
  inputs: { ...START_INPUTS },
  driving: false,
  gas: false,
  brake: false,
  repeat: false,
  status: '',
  blocked: false,
  copied: false,
};
let player = null;
let voice = null; // the loop that is playing, or the last one-shot
let repeatTimer = 0;

// ---------- the patch: order, what feeds what ----------
const kindOf = name => MODULE_KINDS[S.patch.modules[name].kind];
const isSignal = name => kindOf(name).output === OUTPUT.SIGNAL;

/** the modules in signal order, sources first, so the rack reads top to bottom as the signal flows */
function ordered() {
  const names = Object.keys(S.patch.modules);
  const incoming = new Map(names.map(n => [n, 0]));
  for (const w of S.patch.wires) if (w.to !== OUT && incoming.has(w.to)) incoming.set(w.to, incoming.get(w.to) + 1);
  const out = [];
  const ready = names.filter(n => incoming.get(n) === 0);
  while (ready.length) {
    const n = ready.shift();
    out.push(n);
    for (const w of S.patch.wires)
      if (w.from === n && w.to !== OUT && incoming.has(w.to)) {
        incoming.set(w.to, incoming.get(w.to) - 1);
        if (incoming.get(w.to) === 0) ready.push(w.to);
      }
    ready.sort((a, b) => names.indexOf(a) - names.indexOf(b));
  }
  return out;
}

/** what a module feeds, directly or further on: wiring any of those back into it would close a loop without a delay */
function downstream(name) {
  const seen = new Set();
  const next = [name];
  while (next.length) {
    const n = next.pop();
    for (const w of S.patch.wires)
      if (w.from === n && w.to !== OUT && !seen.has(w.to)) {
        seen.add(w.to);
        next.push(w.to);
      }
  }
  return seen;
}
const wouldLoop = (from, to) => from === to || downstream(to).has(from);
const wireInto = (name, knob) => S.patch.wires.find(w => w.to === name && w.knob === knob);
const isReplaced = (name, knob) => {
  const w = wireInto(name, knob);
  return !!w && S.patch.modules[w.from]?.kind === KIND.INPUT;
};

// ---------- sliders: each knob's range and how its slider is spread over it ----------
const TAPER = { LINEAR: 'linear', LOG: 'log', CUBE: 'cube', SIGNED: 'signed' };

/** a knob's slider: its range, its taper and its unit; a depth or a mapping takes the unit of the knob it drives */
function scaleOf(name, knob) {
  const spec = kindOf(name).knobs[knob];
  // the format's check refuses more resonance on a low- or high-pass, so the slider stops there
  if (isShelfQ(S.patch.modules[name], knob)) return taperFor({ ...spec, max: SHELF_Q_MAX });
  if (!spec.ofTheKnob) return taperFor(spec);
  const target = targetOf(S.patch, name)?.spec;
  if (knob === KNOB.TO_MIN || knob === KNOB.TO_MAX) return taperFor(target ?? { min: 0, max: 1, unit: '' });
  if (!target) return { min: -1, max: 1, taper: TAPER.SIGNED, unit: '' };
  const reach = target.unit === 'Hz' ? 5000 : target.max - target.min;
  return { min: -reach, max: reach, taper: TAPER.SIGNED, unit: target.unit };
}
function taperFor(spec) {
  if (spec.unit === 'Hz' && spec.min > 0) return { min: spec.min, max: spec.max, taper: TAPER.LOG, unit: 'Hz' };
  if (spec.unit === 's') return { min: spec.min, max: spec.max, taper: TAPER.CUBE, unit: 's' };
  return { min: spec.min, max: spec.max, taper: TAPER.LINEAR, unit: spec.unit };
}
/** a value's place on its slider, 0 to 1 */
function toShare(v, sc) {
  const clamped = Math.min(sc.max, Math.max(sc.min, v));
  if (sc.taper === TAPER.LOG) return Math.log(clamped / sc.min) / Math.log(sc.max / sc.min);
  if (sc.taper === TAPER.CUBE) return Math.cbrt((clamped - sc.min) / (sc.max - sc.min));
  if (sc.taper === TAPER.SIGNED) return (Math.sign(clamped) * Math.sqrt(Math.abs(clamped) / sc.max) + 1) / 2;
  return (clamped - sc.min) / (sc.max - sc.min);
}
function fromShare(p, sc) {
  let v;
  if (sc.taper === TAPER.LOG) v = sc.min * (sc.max / sc.min) ** p;
  else if (sc.taper === TAPER.CUBE) v = sc.min + p ** 3 * (sc.max - sc.min);
  else if (sc.taper === TAPER.SIGNED) {
    const s = p * 2 - 1;
    v = Math.sign(s) * s * s * sc.max;
  } else v = sc.min + p * (sc.max - sc.min);
  return tidy(v);
}
/** three significant figures, so a copied patch reads as numbers someone chose */
const tidy = v => (Math.abs(v) < 1e-4 ? 0 : Number(v.toPrecision(3)));

function fmt(v, unit) {
  if (unit === 's') return v < 1 ? `${Math.round(v * 1000)} ms` : `${v.toFixed(2)} s`;
  const n = Math.abs(v) >= 100 ? Math.round(v) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2);
  return `${v > 0 && unit === 'ct' ? '+' : ''}${n}${unit ? ` ${unit}` : ''}`;
}

// ---------- the rack ----------
/** a modulator's icon, so what moves a knob reads apart from what makes sound */
const CONTROL_ICONS = { [KIND.INPUT]: 'gauge', [KIND.LFO]: 'audio-waveform', [KIND.ENVELOPE]: 'trending-up' };

/** what a wire into a knob does, in words: an input sets the knob, an LFO or an envelope adds to it */
function wireText(name, knob, wire) {
  const from = S.patch.modules[wire.from];
  const unit = scaleOf(name, knob).unit;
  const by = esc(wire.from);
  const depthBy = isReplaced(wire.from, KNOB.DEPTH) ? wireInto(wire.from, KNOB.DEPTH).from : null;
  if (from.kind === KIND.INPUT)
    return `set by <b>${by}</b>${wire.from === from.input ? '' : ` (${from.input})`}:${fmt(knobValue(from, KNOB.TO_MIN), unit)} to ${fmt(knobValue(from, KNOB.TO_MAX), unit)}`;
  if (from.kind === KIND.LFO) {
    const rate = fmt(knobValue(from, KNOB.RATE_HZ), 'Hz');
    return depthBy
      ? `+ <b>${by}</b> swings it ${rate}, as far as <b>${esc(depthBy)}</b> says`
      : `+ <b>${by}</b> swings it ±${fmt(Math.abs(knobValue(from, KNOB.DEPTH)), unit)}, ${rate}`;
  }
  if (from.kind === KIND.ENVELOPE) {
    const base = knobValue(S.patch.modules[name], knob);
    return depthBy
      ? `+ <b>${by}</b> each play, as far as <b>${esc(depthBy)}</b> says`
      : `+ <b>${by}</b> each play: ${fmt(base, unit)} up to ${fmt(base + knobValue(from, KNOB.DEPTH), unit)} and back`;
  }
  return `+ the sound of <b>${by}</b>, added to it`;
}

function knobRow(name, knob) {
  const spec = kindOf(name).knobs[knob];
  const m = S.patch.modules[name];
  const id = `k-${name}-${knob}`;
  const key = `${name}.${knob}`;
  const sc = scaleOf(name, knob);
  const value = knobValue(m, knob);
  const wire = wireInto(name, knob);
  const replaced = isReplaced(name, knob);
  const locked = S.locks.has(key);
  const lock = `<button class="icon lock" type="button" aria-pressed="${locked}" aria-label="Lock ${knob}" title="Mutate leaves a locked knob alone" data-act="lock" data-key="${key}"><i data-lucide="${locked ? 'lock' : 'lock-open'}"></i></button>`;
  let from = '<span></span>';
  if (spec.wireable && !isShelfQ(m, knob)) {
    if (wire || S.wiring.has(key)) {
      const options = Object.keys(S.patch.modules)
        .filter(n => n !== name)
        .map(n => {
          const loops = wouldLoop(n, name);
          return `<option value="${esc(n)}"${wire?.from === n ? ' selected' : ''}${loops ? ' disabled' : ''}>${esc(n)}${loops ? ' (a loop needs a delay)' : ''}</option>`;
        })
        .join('');
      from = `<select class="from${wire ? ' wired' : ''}" aria-label="${knob} comes from" data-act="from" data-mod="${esc(name)}" data-knob="${knob}"><option value="">${wire ? 'unwire' : 'wire from…'}</option>${options}</select>`;
    } else
      from = `<button class="icon plug" type="button" aria-label="Wire something into ${knob}" title="Wire a module into ${knob}" data-act="plug" data-key="${key}"><i data-lucide="plug"></i></button>`;
  }
  const shown = replaced ? 'by input' : fmt(value, sc.unit);
  const line = wire ? `<p class="wired-line">${wireText(name, knob, wire)}</p>` : '';
  return `<div class="knob" title="${esc(spec.help)}"><label for="${id}">${knob}</label><input id="${id}" type="range" min="0" max="${SLIDER_STEPS}" step="1" value="${Math.round(toShare(value, sc) * SLIDER_STEPS)}" aria-valuetext="${shown}" data-mod="${esc(name)}" data-knob="${knob}"${replaced ? ' disabled' : ''}><output class="${S.changed.has(key) ? 'changed' : ''}" for="${id}">${shown}${S.changed.has(key) ? '<span class="sr"> (changed)</span>' : ''}</output>${from}${lock}${line}</div>`;
}

/**
 * a small drawing of each wave and filter shape, as synth plugins show them: one glance says what the choice does.
 * Two periods in a 24 × 12 box, stroked in the text's colour.
 */
const SHAPES = {
  [WAVE.SINE]: 'M0 6Q3 -2 6 6T12 6T18 6T24 6',
  [WAVE.TRIANGLE]: 'M0 6L3 1L9 11L15 1L21 11L24 6',
  [WAVE.SAW]: 'M0 11L8 1V11L16 1V11L24 1',
  [WAVE.SQUARE]: 'M0 11V1H6V11H12V1H18V11H24V1',
  [FILTER.LOWPASS]: 'M0 3H11Q16 3 19 11',
  [FILTER.HIGHPASS]: 'M5 11Q8 3 13 3H24',
  [FILTER.BANDPASS]: 'M2 11Q9 11 12 2Q15 11 22 11',
};
const shapeSvg = value => `<svg viewBox="-1 -1 26 14" aria-hidden="true"><path d="${SHAPES[value]}"/></svg>`;

function choiceRow(name, field, spec) {
  const m = S.patch.modules[name];
  const value = m[field] ?? spec.default;
  const id = `c-${name}-${field}`;
  if (spec.options.every(o => SHAPES[o]))
    return `<div class="knob" title="${esc(spec.help)}"><span class="label" id="${id}">${field}</span><span class="shapes" role="group" aria-labelledby="${id}">${spec.options.map(o => `<button type="button" aria-pressed="${o === value}" aria-label="${o}" title="${o}" data-act="shape" data-mod="${esc(name)}" data-field="${field}" data-value="${o}">${shapeSvg(o)}</button>`).join('')}</span><span></span><span></span></div>`;
  return `<div class="knob" title="${esc(spec.help)}"><label for="${id}">${field}</label><select class="choice" id="${id}" data-act="choice" data-mod="${esc(name)}" data-field="${field}">${spec.options.map(o => `<option${o === value ? ' selected' : ''}>${o}</option>`).join('')}</select><span></span><span></span></div>`;
}

function insRow(to) {
  const ins = S.patch.wires.filter(w => w.to === to && !w.knob);
  const candidates = Object.keys(S.patch.modules).filter(
    n => isSignal(n) && !ins.some(w => w.from === n) && (to === OUT || !wouldLoop(n, to)),
  );
  return `<div class="ins">In: ${ins.map(w => `<span class="chip">${esc(w.from)}<button type="button" aria-label="Unwire ${esc(w.from)}" data-act="unwire" data-from="${esc(w.from)}" data-to="${esc(to)}"><i data-lucide="x"></i></button></span>`).join('') || '<span>nothing yet</span>'}${candidates.length ? `<select aria-label="Add an input to ${esc(to)}" data-act="add-in" data-to="${esc(to)}"><option value="">Add input</option>${candidates.map(n => `<option>${esc(n)}</option>`).join('')}</select>` : ''}</div>`;
}

function flowOf(name) {
  const ins = S.patch.wires.filter(w => w.to === name && !w.knob).map(w => w.from);
  const to = S.patch.wires.filter(w => w.from === name).map(w => (w.knob ? `${w.to} · ${w.knob}` : w.to));
  const list = (xs, many) => (xs.length > 2 ? `${xs.length} ${many}` : xs.map(esc).join(', '));
  if (!isSignal(name))
    return to.length ? `<span>moves ${list(to, 'knobs')}</span>` : '<span class="loose">moves nothing</span>';
  return `${ins.length ? `<span><i data-lucide="arrow-left"></i>${list(ins, 'inputs')}</span>` : ''}${to.length ? `<span><i data-lucide="arrow-right"></i>${list(to, 'places')}</span>` : '<span class="loose">feeds nothing</span>'}`;
}

/**
 * The patch at a glance: each chain of sound on one line, sources first, and under each module what moves its knobs.
 * A chain that joins one already drawn ends with that module's name, dimmed.
 */
function renderMap() {
  const names = ordered();
  const signals = names.filter(isSignal);
  if (!signals.length) return '';
  const soundOut = n => S.patch.wires.filter(w => w.from === n && !w.knob && (w.to === OUT || isSignal(w.to)));
  const placed = new Set();
  const lines = [];
  for (const first of signals) {
    if (placed.has(first)) continue;
    const line = { nodes: [], end: null, also: [] };
    let cur = first;
    for (;;) {
      line.nodes.push(cur);
      placed.add(cur);
      const [next, ...rest] = soundOut(cur).map(w => w.to);
      line.also.push(...rest);
      if (!next) break;
      if (next === OUT || placed.has(next)) {
        line.end = next;
        break;
      }
      cur = next;
    }
    // single sources that join the same module go on one line: "saw-b · sub" into body
    const last = lines.at(-1);
    if (last && line.nodes.length === 1 && last.alts && last.end === line.end) last.alts.push(line.nodes[0]);
    else
      lines.push(line.nodes.length === 1 && line.end && line.end !== OUT ? { ...line, alts: [line.nodes[0]] } : line);
  }
  const goto = n => `<button type="button" data-act="goto" data-mod="${esc(n)}">${esc(n)}</button>`;
  const movers = n =>
    S.patch.wires
      .filter(w => w.to === n && w.knob)
      .map(w => {
        const upstream = S.patch.wires.filter(x => x.to === w.from && x.knob).map(x => esc(x.from));
        return `<span class="map-mod">${goto(w.from)}<span>${w.knob}</span>${upstream.length ? `<span>by ${upstream.join(', ')}</span>` : ''}</span>`;
      })
      .join('');
  const node = n => `<span class="map-node">${goto(n)}${movers(n)}</span>`;
  const arrow = '<i class="map-arrow" data-lucide="arrow-right"></i>';
  const rows = lines.map(line => {
    const body = line.alts
      ? `<span class="map-node">${line.alts.map(goto).join('<span class="dot">·</span>')}${[...new Set(line.alts.map(movers))].join('')}</span>`
      : line.nodes.map(node).join(arrow);
    const end =
      line.end === OUT
        ? `${arrow}<span class="ref out">out</span>`
        : line.end
          ? `${arrow}<span class="ref">${esc(line.end)}</span>`
          : '<span class="loose">goes nowhere</span>';
    const also = line.also.length ? `<span class="ref">also into ${line.also.map(esc).join(', ')}</span>` : '';
    return `<div class="map-line">${body}${end}${also}</div>`;
  });
  const loose = names.filter(n => !isSignal(n) && !S.patch.wires.some(w => w.from === n));
  if (loose.length)
    rows.push(`<div class="map-line"><span class="loose">not wired:</span>${loose.map(goto).join('')}</div>`);
  return `<details class="map"${S.mapOpen ? ' open' : ''}><summary>Signal map</summary>${rows.join('')}<p class="map-key">Sound flows left to right. Under a module: what moves its knobs. ${help('map')}</p></details>`;
}

const addModuleSelect = () =>
  `<select aria-label="Add module" data-act="add-mod"><option value="">Add module</option>${Object.entries(MODULE_KINDS)
    .map(([k, spec]) => `<option value="${k}">${k}: ${esc(spec.help)}</option>`)
    .join('')}</select>`;

/** what the board may do to the patch: the same rules as the rack's menus, and the same undo */
const boardEdits = () => ({
  addModuleHtml: addModuleSelect(),
  canWire(from, to, socket) {
    if (from === to) return 'A module can’t feed itself.';
    if (socket === 'in') {
      if (!isSignal(from)) return `${from} moves knobs: plug it into a knob.`;
      if (S.patch.wires.some(w => w.from === from && w.to === to && !w.knob)) return 'Already wired.';
      if (to !== OUT && wouldLoop(from, to)) return 'That would make a loop, which needs a delay.';
      return null;
    }
    if (isShelfQ(S.patch.modules[to], socket)) return 'A low- or high-pass’s q takes no wire.';
    if (wouldLoop(from, to)) return 'That would make a loop, which needs a delay.';
    return null;
  },
  connect(from, to, socket, moved) {
    remember();
    S.patch.wires = S.patch.wires.filter(w => w !== moved && !(socket !== 'in' && w.to === to && w.knob === socket));
    S.patch.wires.push(socket === 'in' ? { from, to } : { from, to, knob: socket });
    changed(
      socket === 'in'
        ? `Wired <b>${esc(from)}</b> into <b>${esc(to)}</b>.`
        : `<b>${esc(from)}</b> now moves <b>${esc(socket)}</b> of ${esc(to)}.`,
    );
  },
  disconnect(wire) {
    remember();
    S.patch.wires = S.patch.wires.filter(w => w !== wire);
    changed(
      `Unplugged <b>${esc(wire.from)}</b> from <b>${esc(wire.to)}</b>${wire.knob ? ` · ${esc(wire.knob)}` : ''}. Undo plugs it back.`,
    );
  },
});

function renderRack() {
  const names = ordered();
  const mods = names.map(name => {
    const m = S.patch.modules[name];
    const kind = MODULE_KINDS[m.kind];
    const open = S.open.has(name);
    const body = [
      kind.signalIn ? insRow(name) : '',
      ...Object.entries(kind.choices).map(([field, spec]) => choiceRow(name, field, spec)),
      ...Object.keys(kind.knobs).map(knob => knobRow(name, knob)),
      `<div class="mod-foot"><span>${esc(kind.help)}</span><button class="btn" type="button" data-act="remove" data-mod="${esc(name)}"><i data-lucide="trash-2"></i>Remove</button></div>`,
    ].join('');
    const icon = CONTROL_ICONS[m.kind] ? `<i class="kind-icon" data-lucide="${CONTROL_ICONS[m.kind]}"></i>` : '';
    return `<div class="mod${open ? ' open' : ''}${icon ? ' control' : ''}" data-mod="${esc(name)}"><button class="head" type="button" aria-expanded="${open}" data-act="fold"><i class="chev" data-lucide="chevron-right"></i>${icon}<span class="n">${esc(name)}</span><span class="k">${m.kind}</span><span class="flow">${flowOf(name)}</span></button><div class="body">${body}</div></div>`;
  });
  const outRow = `<div class="mod open out"><div class="head"><i data-lucide="log-out"></i><span class="n">out</span><span class="k">the end, to its bus</span>${help('wiring')}</div><div class="body">${insRow(OUT)}</div></div>`;
  const add = `<div class="add">${addModuleSelect()}</div>`;
  const empty = names.length
    ? ''
    : '<p class="empty-note">An empty patch. Add an oscillator, wire it into out, and press Play. A one-shot needs an envelope to end; without one it plays for a second.</p>';
  $('rack').innerHTML = empty + renderMap() + mods.join('') + outRow + add;
}

function renderMix() {
  const mix = S.patch.mix;
  const prios = PRIORITIES.some(([p]) => p === mix.priority) ? PRIORITIES : [...PRIORITIES, [mix.priority, 'its own']];
  const len = S.patch.isLoop ? 'held (loop)' : fmt(patchLength(S.patch), 's');
  const details = mix.positional
    ? `Placed in the world: full volume within ${mix.referenceM ?? '?'} m, stopped past ${mix.maxM ?? '?'} m.`
    : 'Not placed in the world: the same everywhere, as your own car and the menus are.';
  $('mix').innerHTML = `<label for="bus">Bus</label><select id="bus" data-act="bus">${Object.values(BUS)
    .map(b => `<option${b === mix.bus ? ' selected' : ''}>${b}</option>`)
    .join(
      '',
    )}</select><label for="prio">Priority</label><select id="prio" data-act="prio">${prios.map(([p, what]) => `<option value="${p}"${p === mix.priority ? ' selected' : ''}>${p} · ${what}</option>`).join('')}</select><label for="level">Level</label><span class="level"><input id="level" type="range" min="-24" max="6" step="1" value="${mix.gainDb}" data-act="level" title="A balance between this sound and the rest of its bus, not a loudness: nothing measures loudness yet"><output for="level">${mix.gainDb} dB</output></span><label>Length</label><output>${len}</output><details><summary>Mix details</summary><p>${details} Voices ${mix.maxVoices}${mix.cooldownS ? `, ${mix.cooldownS} s apart` : ''}. This page plays every sound flat, through one limiter; the game adds the buses and the distance.</p></details><span class="mix-help">${help('mix')}</span>`;
}

const usedInputs = () =>
  Object.values(GAME_INPUT).filter(i =>
    Object.values(S.patch.modules).some(m => m.kind === KIND.INPUT && m.input === i),
  );

function inputText(name) {
  const v = S.inputs[name];
  if (name === GAME_INPUT.SPEED) return `${Math.round(v * 100)} % · ${Math.round(v * DRIVE.TOP_KMH)} km/h`;
  return `${Math.round(v * 100)} %`;
}

function renderInputs() {
  const box = $('inputs');
  const used = usedInputs();
  box.hidden = !used.length;
  if (box.hidden) return;
  box.classList.toggle('following', S.driving);
  const rows = used
    .map(n => {
      const auto = S.driving && n !== GAME_INPUT.DAMAGE; // Drive sets these; damage stays yours
      return `<div class="row"><label for="in-${n}">${n}</label><input id="in-${n}" type="range" min="0" max="100" value="${Math.round(S.inputs[n] * 100)}" data-act="input" data-input="${n}" aria-valuetext="${inputText(n)}"${auto ? ' disabled' : ''}><span id="in-${n}-v">${inputText(n)}</span></div>`;
    })
    .join('');
  const drive = S.driving
    ? `<div class="drive"><button class="btn primary" type="button" data-act="gas" id="gasBtn"><i data-lucide="gauge"></i>Hold to drive</button><button class="btn" type="button" data-act="brake" id="brakeBtn"><i data-lucide="octagon-minus"></i>Brake</button><span>or hold W and S</span></div>`
    : '';
  box.innerHTML = `<header>Game inputs${help('inputs')}<span class="seg"><button type="button" data-act="sliders" aria-pressed="${!S.driving}">Sliders</button><button type="button" data-act="drive" aria-pressed="${S.driving}">Drive</button></span></header>${rows}${drive}`;
}

function renderStatus() {
  $('status').innerHTML = S.status;
  $('undoBtn').disabled = !S.undo;
  for (const b of document.querySelectorAll('#win [data-act="undo"]')) b.disabled = !S.undo;
  const playing = S.patch.isLoop ? loopPlaying() : S.repeat;
  for (const b of document.querySelectorAll('#win [data-act="play"]')) {
    b.innerHTML = playing ? '<i data-lucide="square"></i>' : '<i data-lucide="play"></i>';
    if (b.id === 'playBtn') b.innerHTML += playing ? 'Stop' : 'Play';
    b.setAttribute('aria-label', playing ? 'Stop' : 'Play');
  }
  const rep = $('repeatBtn');
  rep.hidden = S.patch.isLoop;
  rep.setAttribute('aria-pressed', String(S.repeat));
  $('copyBtn').innerHTML = S.copied ? '<i data-lucide="check"></i>Copied' : '<i data-lucide="copy"></i>Copy';
  $('win').classList.toggle('copy-blocked', S.blocked);
  const tag = $('loopTag');
  tag.textContent = S.patch.isLoop ? 'Loop' : 'One-shot';
  tag.setAttribute('aria-label', `${tag.textContent}: switch to ${S.patch.isLoop ? 'one-shot' : 'loop'}`);
}

function render() {
  const list = S.mode === MODE.SIMPLE ? SIMPLE_BOARDS : BOARDS;
  // a sound carried over from Simple isn't one of the rack's boards: it gets its own line at the top
  const carried = list.some(b => b.id === S.boardId)
    ? ''
    : `<option value="${esc(S.boardId)}" selected>From Simple: ${esc(S.boardId)}</option>`;
  $('patch').innerHTML =
    carried +
    list.map(b => `<option value="${b.id}"${b.id === S.boardId ? ' selected' : ''}>${esc(b.name)}</option>`).join('');
  for (const b of document.querySelectorAll('#win [data-act="mode"]'))
    b.setAttribute('aria-selected', String(b.dataset.mode === S.mode));
  $('win').classList.toggle('board-mode', S.mode === MODE.BOARD);
  renderMix();
  renderInputs();
  if (S.mode === MODE.SIMPLE) $('rack').innerHTML = renderSimple();
  else if (S.mode === MODE.BOARD) mountBoard($('rack'), S.patch, S.boardPos, boardEdits());
  else renderRack();
  renderStatus();
  icons();
}
const icons = () => window.lucide?.createIcons({ attrs: { 'aria-hidden': 'true' } });

/** after a change to the patch's shape: draw it again and, if a loop is playing, start it again with the new shape */
function changed(status) {
  if (status !== undefined) S.status = status;
  S.copied = false;
  S.blocked = false; // the copied code is out of date
  render();
  if (loopPlaying()) restart();
}
const remember = () => {
  S.undo = { patch: clone(S.patch), boardId: S.boardId, mode: S.mode, simple: clone(S.simple) };
};

// ---------- Simple mode: a fixed synth, sliders only ----------
const simpleKnobs = SIMPLE_SECTIONS.flatMap(sec => sec.knobs);
const simpleScale = spec =>
  spec.signed ? { min: spec.min, max: spec.max, taper: TAPER.SIGNED, unit: spec.unit } : taperFor(spec);
/** a level from 0 to 1 reads as a percentage */
const simpleText = (spec, v) => (spec.unit === '' && spec.max === 1 ? `${Math.round(v * 100)} %` : fmt(v, spec.unit));

function simpleChoiceRow(c) {
  const value = S.simple[c.key];
  const id = `s-${c.key}`;
  if (c.options.every(o => SHAPES[o]))
    return `<div class="knob"><span class="label" id="${id}">${c.label}</span><span class="shapes" role="group" aria-labelledby="${id}">${c.options.map(o => `<button type="button" aria-pressed="${o === value}" aria-label="${o}" title="${o}" data-act="simple-shape" data-key="${c.key}" data-value="${o}">${shapeSvg(o)}</button>`).join('')}</span></div>`;
  return `<div class="knob"><label for="${id}">${c.label}</label><select class="choice" id="${id}" data-act="simple-choice" data-key="${c.key}">${c.options.map(o => `<option${o === value ? ' selected' : ''}>${o}</option>`).join('')}</select></div>`;
}

function simpleKnobRow(spec) {
  const value = S.simple[spec.key];
  const id = `s-${spec.key}`;
  const text = simpleText(spec, value);
  const mark = S.changed.has(spec.key);
  return `<div class="knob"><label for="${id}">${spec.label}</label><input id="${id}" type="range" min="0" max="${SLIDER_STEPS}" step="1" value="${Math.round(toShare(value, simpleScale(spec)) * SLIDER_STEPS)}" aria-valuetext="${text}" data-simple="${spec.key}"><output class="${mark ? 'changed' : ''}" for="${id}">${text}</output></div>`;
}

function renderSimple() {
  const sections = SIMPLE_SECTIONS.map(
    sec =>
      `<section class="simple-sec"><h3><i data-lucide="${sec.icon}"></i>${sec.title}</h3><p class="simple-help">${sec.help}</p>${(sec.choices ?? []).map(simpleChoiceRow).join('')}${sec.knobs.map(simpleKnobRow).join('')}${(sec.more ?? []).map(simpleChoiceRow).join('')}</section>`,
  ).join('');
  return `<p class="simple-intro">A synth with no wiring: every knob is here. Full shows this same sound as modules and wires, to change what goes where.</p>${sections}`;
}

/** after the synth is rebuilt: move a playing loop to match, knob by knob; false when it has to start again */
function syncLoop() {
  if (!loopPlaying()) return true;
  if (voice.isLoop !== S.patch.isLoop || JSON.stringify(voice.patch.wires) !== JSON.stringify(S.patch.wires))
    return false;
  for (const [name, m] of Object.entries(S.patch.modules)) {
    const was = voice.modules[name];
    if (!was) return false;
    const kind = MODULE_KINDS[m.kind];
    for (const { field } of Object.values(kind.choices))
      if (m[field] !== was[field] && !voice.setChoice(name, field, m[field])) return false;
    for (const knob of Object.keys(kind.knobs)) {
      const v = knobValue(m, knob);
      if (v !== knobValue(was, knob) && !voice.setKnob(name, knob, v)) return false;
    }
  }
  return true;
}

function rebuildSimple() {
  S.patch = buildSimplePatch(S.simple, S.patch.mix);
  S.copied = false;
  S.blocked = false;
}

function setSimpleChoice(key, value) {
  remember();
  S.simple[key] = value;
  rebuildSimple();
  render();
  if (!syncLoop()) restart();
  auditionChange();
}

function loadSimple(id) {
  remember();
  const board = SIMPLE_BOARDS.find(b => b.id === id);
  const wasLooping = loopPlaying();
  stopAll();
  S.boardId = id;
  S.simpleId = id;
  S.simple = clone(board.params);
  S.boardPos = {};
  S.patch = buildSimplePatch(S.simple);
  S.changed = new Set();
  S.blocked = false;
  S.status = `<b>${esc(board.name)}</b>: ${esc(board.what)}. ${S.patch.isLoop ? 'A loop: Play holds it until Stop.' : 'A one-shot: it plays again each time you let go of a slider.'}`;
  render();
  $('rack').scrollTop = 0;
  if (wasLooping && S.patch.isLoop) {
    play();
    renderStatus();
    icons();
  }
}

/** Simple to Full keeps the sound, as modules and wires; Full to Simple goes back to the synth's own settings */
function switchMode(mode) {
  if (mode === S.mode) return;
  remember();
  stopAll();
  S.mode = mode;
  S.changed = new Set();
  if (mode === MODE.SIMPLE) {
    S.boardId = S.simpleId; // Full may have picked one of its own boards
    S.patch = buildSimplePatch(S.simple);
    S.status = 'Simple: the synth as you left it. Changes made in Full stay there: Undo brings them back.';
  } else if (mode === MODE.BOARD) {
    S.status =
      'Board: the same sound as modules and cables. Drag from an output to a socket to wire; pick a cable up by its socket to move or remove it.';
  } else {
    S.locks = new Set();
    S.open = new Set();
    S.wiring = new Set();
    S.status = `Full: the same sound as modules and wires. The signal map shows what goes where; pick a board for the bigger ones (Engine, Crash).`;
  }
  render();
  $('rack').scrollTop = 0;
}

// ---------- playing ----------
/** starts the patch as it is now: a loop until it is stopped, a one-shot once */
function play() {
  // made on the first press: a browser lets a page start sound only after a click or a key
  if (!player) {
    player = new Player();
    player.setVolume(Number($('volume').value) / 100);
    drawScope();
  }
  if (player.ctx.state !== 'running') player.ctx.resume();
  voice = player.play(S.patch, S.inputs);
}

function restart() {
  voice?.stop();
  play();
}

function stopAll() {
  voice?.stop();
  voice = null;
  S.repeat = false;
  clearTimeout(repeatTimer);
}

function repeatLoop() {
  if (!S.repeat) return;
  play();
  repeatTimer = setTimeout(repeatLoop, (patchLength(S.patch) + REPEAT_GAP_S) * 1000);
}

function togglePlay() {
  if (S.patch.isLoop) {
    if (loopPlaying()) {
      stopAll();
      S.status = 'Stopped.';
    } else {
      play();
      S.status = usedInputs().length
        ? '<b>Playing</b>: move the game inputs, or switch to Drive and hold W.'
        : '<b>Playing</b>: turn the knobs while it plays.';
    }
  } else if (S.repeat) {
    stopAll();
    S.status = 'Stopped repeating.';
  } else {
    play();
    S.status = 'Played once. Repeat plays it again and again while you turn the knobs.';
  }
  renderStatus();
  icons();
}

/** a one-shot plays again when you let go of a knob, so you hear what you changed */
function auditionChange() {
  if (!S.patch.isLoop && !S.repeat) play();
}

// ---------- editing ----------
/** a choice from a fixed set: a wave, a filter type, a game input */
function setChoice(mod, field, value) {
  const m = S.patch.modules[mod];
  m[field] = value;
  if (isShelfQ(m, KNOB.Q)) {
    // a low- or high-pass: its q stays under the format's limit and takes no wire
    if ((m.q ?? 0) > SHELF_Q_MAX) m.q = SHELF_Q_MAX;
    S.patch.wires = S.patch.wires.filter(w => !(w.to === mod && w.knob === KNOB.Q));
  }
  if (field === 'type') renderRack();
  const live = loopPlaying() && voice.setChoice(mod, field, value);
  if (loopPlaying() && !live) restart();
  if (field === 'input') renderInputs();
  icons();
  auditionChange();
}

function setKnob(name, knob, value) {
  const m = S.patch.modules[name];
  m[MODULE_KINDS[m.kind].knobs[knob].field] = value;
  if (loopPlaying()) return voice.setKnob(name, knob, value);
  return true;
}

/** Mutate: move each unlocked number a random distance along its slider, at most `reach` of its length (1 is anywhere) */
function nudge(reach, verb) {
  if (S.mode === MODE.SIMPLE) return nudgeSimple(reach, verb);
  remember();
  S.changed = new Set();
  let moved = 0;
  let locked = 0;
  for (const [name, m] of Object.entries(S.patch.modules))
    for (const knob of Object.keys(MODULE_KINDS[m.kind].knobs)) {
      const key = `${name}.${knob}`;
      if (S.locks.has(key)) {
        locked++;
        continue;
      }
      if (isReplaced(name, knob)) continue;
      const sc = scaleOf(name, knob);
      const p = Math.min(1, Math.max(0, toShare(knobValue(m, knob), sc) + (Math.random() * 2 - 1) * reach));
      const value = fromShare(p, sc);
      if (value === knobValue(m, knob)) continue;
      m[MODULE_KINDS[m.kind].knobs[knob].field] = value;
      S.changed.add(key);
      moved++;
    }
  changed(
    `${verb} ${moved} knobs${locked ? `, ${locked} locked` : ''}. The game inputs' mappings start locked. Undo goes back one step.`,
  );
  auditionChange();
}

function nudgeSimple(reach, verb) {
  remember();
  S.changed = new Set();
  for (const spec of simpleKnobs) {
    const sc = simpleScale(spec);
    const p = Math.min(1, Math.max(0, toShare(S.simple[spec.key], sc) + (Math.random() * 2 - 1) * reach));
    const value = fromShare(p, sc);
    if (value === S.simple[spec.key]) continue;
    S.simple[spec.key] = value;
    S.changed.add(spec.key);
  }
  rebuildSimple();
  changed(`${verb} ${S.changed.size} sliders. Undo goes back one step.`);
  auditionChange();
}

function loadBoard(id) {
  if (S.mode === MODE.SIMPLE) return loadSimple(id);
  remember();
  const board = BOARDS.find(b => b.id === id);
  if (!board) return; // the line for a sound carried over from Simple: it is already loaded
  const wasLooping = loopPlaying();
  stopAll();
  S.boardId = id;
  S.patch = clone(board.patch);
  S.boardPos = {};
  S.changed = new Set();
  S.blocked = false;
  // a game input's mapping is the sound's contract with the game: Mutate leaves it alone until you unlock it
  S.locks = new Set(
    Object.entries(S.patch.modules)
      .filter(([, m]) => m.kind === KIND.INPUT)
      .flatMap(([n, m]) => Object.keys(MODULE_KINDS[m.kind].knobs).map(k => `${n}.${k}`)),
  );
  // everything folded: the signal map is the overview, and a name in it opens its module
  S.open = new Set();
  S.wiring = new Set();
  S.status = `<b>${esc(board.name)}</b>: ${esc(board.what)}. ${S.patch.isLoop ? 'A loop: Play holds it until Stop.' : 'A one-shot: Play plays it once.'}${S.mode === MODE.FULL ? ' Tap a name in the signal map to open its module.' : ''}`;
  render();
  $('rack').scrollTop = 0;
  if (wasLooping && S.patch.isLoop) {
    play();
    renderStatus();
    icons();
  }
}

function addModule(kind) {
  remember();
  const spec = MODULE_KINDS[kind];
  let i = 1;
  while (S.patch.modules[`${kind}-${i}`]) i++;
  const name = `${kind}-${i}`;
  const m = { kind };
  for (const [field, c] of Object.entries(spec.choices)) m[field] = c.default;
  for (const k of Object.values(spec.knobs)) m[k.field] = k.default;
  S.patch.modules[name] = m;
  S.open.add(name);
  changed(
    `Added <b>${esc(name)}</b>. ${spec.output === OUTPUT.SIGNAL ? 'Wire it into a module or out to hear it.' : 'Wire it into a knob with that knob’s “from”.'}`,
  );
  document.querySelector(`.mod[data-mod="${CSS.escape(name)}"]`)?.scrollIntoView({ block: 'nearest' });
}

function removeModule(name) {
  remember();
  delete S.patch.modules[name];
  S.patch.wires = S.patch.wires.filter(w => w.from !== name && w.to !== name);
  if (S.patch.variation) S.patch.variation = S.patch.variation.filter(v => v.module !== name);
  changed(`Removed <b>${esc(name)}</b> and its wires. Undo brings it back.`);
}

function rewire(name, knob, from) {
  remember();
  S.wiring.delete(`${name}.${knob}`);
  S.patch.wires = S.patch.wires.filter(w => !(w.to === name && w.knob === knob));
  if (from) S.patch.wires.push({ from, to: name, knob });
  const m = S.patch.modules[name];
  const spec = MODULE_KINDS[m.kind].knobs[knob];
  // an envelope opening a gain wants the gain shut, as the boards have it; an input replaces the value anyway
  changed(
    from
      ? `<b>${esc(knob)}</b> of ${esc(name)} now comes from <b>${esc(from)}</b>. ${S.patch.modules[from].kind === KIND.INPUT ? 'The input replaces its value.' : `It adds to its ${fmt(knobValue(m, knob), spec.unit)}.`}`
      : `Unwired <b>${esc(knob)}</b> of ${esc(name)}.`,
  );
}

// ---------- copy as code ----------
const CONSTS = {
  kind: ['KIND', KIND],
  wave: ['WAVE', WAVE],
  colour: ['NOISE', NOISE],
  type: ['FILTER', FILTER],
  curve: ['CURVE', CURVE],
  input: ['GAME_INPUT', GAME_INPUT],
  bus: ['BUS', BUS],
  knob: ['KNOB', KNOB],
};
const constRef = (field, value) => {
  const [mapName, map] = CONSTS[field];
  const key = Object.keys(map).find(k => map[k] === value);
  return key ? `${mapName}.${key}` : `'${value}'`;
};
const keyOf = name => (/^[a-z][a-zA-Z0-9]*$/.test(name) ? name : `'${name}'`);
const literal = (field, value) =>
  CONSTS[field] ? constRef(field, value) : typeof value === 'string' ? `'${value}'` : String(value);
const objectCode = obj =>
  `{ ${Object.entries(obj)
    .map(([k, v]) => `${k}: ${literal(k, v)}`)
    .join(', ')} }`;

function patchCode() {
  const p = S.patch;
  const camel = S.boardId.replace(/-(\w)/g, (_, c) => c.toUpperCase());
  const lines = [`export const ${camel} = definePatch({`, '  modules: {'];
  for (const name of ordered()) lines.push(`    ${keyOf(name)}: ${objectCode(p.modules[name])},`);
  lines.push('  },', '  wires: [');
  for (const w of p.wires)
    lines.push(
      `    { from: '${w.from}', to: ${w.to === OUT ? 'OUT' : `'${w.to}'`}${w.knob ? `, knob: ${constRef('knob', w.knob)}` : ''} },`,
    );
  lines.push('  ],', `  isLoop: ${p.isLoop},`);
  if (p.variation?.length) {
    lines.push('  variation: [');
    for (const v of p.variation)
      lines.push(`    { module: '${v.module}', knob: ${constRef('knob', v.knob)}, share: ${v.share} },`);
    lines.push('  ],');
  }
  lines.push(`  mix: ${objectCode(p.mix)},`, '});');
  return lines.join('\n');
}

async function copy() {
  const code = patchCode();
  const copied = S.patch;
  try {
    await navigator.clipboard.writeText(code);
    if (S.patch !== copied) return; // another board was picked while the browser answered
    Object.assign(S, {
      copied: true,
      blocked: false,
      status: 'Copied the patch as code: paste it into a PR. Nothing is saved here, so copy before you reload.',
    });
    renderStatus();
  } catch {
    if (S.patch !== copied) return;
    Object.assign(S, {
      copied: false,
      blocked: true,
      status: 'The browser refused the clipboard: the code is selected below, to copy by hand.',
    });
    renderStatus();
    const ta = $('win').querySelector('textarea');
    ta.value = code;
    ta.focus();
    ta.select();
  }
  icons();
}

// ---------- drive: a pretend car for the engine, as the game would derive it (audio.md, "How the engine would work") ----------
let lastFrame = 0;
function driveFrame(now) {
  if (!S.driving) return;
  const dt = Math.min(0.1, (now - (lastFrame || now)) / 1000);
  lastFrame = now;
  const i = S.inputs;
  i.throttle += ((S.gas ? 1 : 0) - i.throttle) * Math.min(1, dt * 8);
  const pull = i.throttle * DRIVE.ACCEL * (1 - i.speed) * (1.2 - i.speed);
  const drag = (DRIVE.COAST + (S.brake ? 0.6 : 0)) * i.speed;
  i.speed = Math.max(0, Math.min(1, i.speed + (pull - drag) * dt));
  // revs climb with speed inside a gear and drop at each change; at a standstill the throttle revs it
  const geared = i.speed * DRIVE.GEARS;
  const gear = Math.min(DRIVE.GEARS - 1, Math.floor(geared));
  const within = geared - gear;
  i.revs = i.speed < 0.02 ? 0.15 + i.throttle * 0.35 : gear === 0 ? 0.15 + 0.85 * within : 0.35 + 0.65 * within;
  voice?.setInputs?.(i);
  for (const n of [GAME_INPUT.REVS, GAME_INPUT.THROTTLE, GAME_INPUT.SPEED]) {
    const r = $(`in-${n}`);
    if (!r) continue;
    r.value = Math.round(i[n] * 100);
    $(`in-${n}-v`).textContent = n === GAME_INPUT.REVS ? `${inputText(n)} · gear ${gear + 1}` : inputText(n);
  }
  requestAnimationFrame(driveFrame);
}

// ---------- the scope: the master's wave, so you can see a sound that is too quiet to hear ----------
function drawScope() {
  const canvas = $('scope');
  const g = canvas.getContext('2d');
  const data = new Uint8Array(player.analyser.fftSize);
  const ink = getComputedStyle(document.body).getPropertyValue('--gold');
  const frame = () => {
    player.analyser.getByteTimeDomainData(data);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = ink;
    g.lineWidth = 1.5;
    g.beginPath();
    for (let x = 0; x < canvas.width; x++) {
      const v = data[Math.floor((x / canvas.width) * data.length)] / 128 - 1;
      const y = canvas.height / 2 - v * (canvas.height / 2 - 1);
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// ---------- events ----------
// the amount beside Mutate: low is a nudge, 100 % lands anywhere on each slider
const mutateAmount = () => Number($('amount').value) / 100;
$('amount').value = Math.round(MUTATE_START * 100);
$('amountOut').textContent = `${$('amount').value} %`;
$('amount').addEventListener('input', e => {
  $('amountOut').textContent = `${e.target.value} %`;
  e.target.setAttribute('aria-valuetext', `${e.target.value} %`);
});

const win = $('win');
let pendingRestart = false;

win.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.simple) {
    const spec = simpleKnobs.find(k => k.key === t.dataset.simple);
    const value = fromShare(Number(t.value) / SLIDER_STEPS, simpleScale(spec));
    S.simple[spec.key] = value;
    rebuildSimple();
    if (!syncLoop()) pendingRestart = true;
    const out = t.nextElementSibling;
    out.textContent = simpleText(spec, value);
    out.classList.remove('changed');
    t.setAttribute('aria-valuetext', out.textContent);
  } else if (t.matches('input[type="range"][data-knob]')) {
    const { mod, knob } = t.dataset;
    const sc = scaleOf(mod, knob);
    const value = fromShare(Number(t.value) / SLIDER_STEPS, sc);
    if (!setKnob(mod, knob, value)) pendingRestart = true;
    const out = t.nextElementSibling;
    out.textContent = fmt(value, sc.unit);
    t.setAttribute('aria-valuetext', out.textContent);
    S.changed.delete(`${mod}.${knob}`);
    out.classList.remove('changed');
    S.copied = false;
  } else if (t.dataset.act === 'input') {
    S.inputs[t.dataset.input] = Number(t.value) / 100;
    $(`in-${t.dataset.input}-v`).textContent = inputText(t.dataset.input);
    t.setAttribute('aria-valuetext', inputText(t.dataset.input));
    voice?.setInputs?.(S.inputs);
  } else if (t.dataset.act === 'level') {
    S.patch.mix.gainDb = Number(t.value);
    t.nextElementSibling.textContent = `${t.value} dB`;
    voice?.setLevel?.(S.patch.mix.gainDb);
  }
});

win.addEventListener('change', e => {
  const t = e.target;
  const act = t.dataset.act;
  if (t.dataset.simple) {
    // a slider that can't move a playing loop (an envelope's times) starts it again when you let go
    if (pendingRestart && loopPlaying()) restart();
    pendingRestart = false;
    renderMix(); // the length
    auditionChange();
  } else if (act === 'simple-choice') setSimpleChoice(t.dataset.key, t.value);
  else if (t.matches('input[type="range"][data-knob]')) {
    // a knob that can't move while a sound plays (an envelope's times) takes effect when it starts again
    if (pendingRestart && loopPlaying()) restart();
    pendingRestart = false;
    if (t.dataset.knob === KNOB.TO_MIN || t.dataset.knob === KNOB.TO_MAX) renderRack(); // the knob it drives shows the new range
    if (
      t.dataset.knob === KNOB.DELAY_S ||
      t.dataset.knob === KNOB.ATTACK_S ||
      t.dataset.knob === KNOB.HOLD_S ||
      t.dataset.knob === KNOB.RELEASE_S
    )
      renderMix(); // the length
    auditionChange();
  } else if (act === 'choice') setChoice(t.dataset.mod, t.dataset.field, t.value);
  else if (act === 'from') rewire(t.dataset.mod, t.dataset.knob, t.value);
  else if (act === 'add-in' && t.value) {
    remember();
    S.patch.wires.push({ from: t.value, to: t.dataset.to });
    changed(`Wired <b>${esc(t.value)}</b> into <b>${esc(t.dataset.to)}</b>.`);
  } else if (act === 'add-mod' && t.value) addModule(t.value);
  else if (act === 'bus') S.patch.mix.bus = t.value;
  else if (act === 'prio') S.patch.mix.priority = Number(t.value);
  else if (t.id === 'patch') loadBoard(t.value);
  icons();
});

win.addEventListener(
  'toggle',
  e => {
    if (e.target.classList?.contains('map')) S.mapOpen = e.target.open;
  },
  true,
);

win.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t || t.tagName === 'SELECT' || t.tagName === 'INPUT') return;
  const act = t.dataset.act;
  if (act === 'fold') {
    const mod = t.closest('.mod');
    const name = mod.dataset.mod;
    S.open.has(name) ? S.open.delete(name) : S.open.add(name);
    mod.classList.toggle('open', S.open.has(name));
    mod.classList.toggle('opening', S.open.has(name));
    t.setAttribute('aria-expanded', String(S.open.has(name)));
  } else if (act === 'play') togglePlay();
  else if (act === 'repeat') {
    if (S.repeat) stopAll();
    else {
      S.repeat = true;
      repeatLoop();
    }
    S.status = S.repeat ? '<b>Repeating</b>: each play uses the knobs as they are then.' : 'Stopped repeating.';
    renderStatus();
    icons();
  } else if (act === 'shape') {
    setChoice(t.dataset.mod, t.dataset.field, t.dataset.value);
    for (const b of t.parentElement.children) b.setAttribute('aria-pressed', String(b === t));
  } else if (act === 'plug') {
    S.wiring.add(t.dataset.key);
    renderRack();
    icons();
    const [mod, knob] = t.dataset.key.split('.');
    document.querySelector(`select[data-mod="${CSS.escape(mod)}"][data-knob="${knob}"]`)?.focus();
  } else if (act === 'goto') {
    // open the module the map names, and show where it is
    const name = t.dataset.mod;
    S.open.add(name);
    renderRack();
    icons();
    const mod = document.querySelector(`.mod[data-mod="${CSS.escape(name)}"]`);
    mod?.scrollIntoView({
      block: 'nearest',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
    mod?.classList.add('target');
    setTimeout(() => mod?.classList.remove('target'), 1200);
  } else if (act === 'simple-shape') setSimpleChoice(t.dataset.key, t.dataset.value);
  else if (act === 'mode') switchMode(t.dataset.mode);
  else if (act === 'mutate') nudge(mutateAmount(), `Mutated by up to ${Math.round(mutateAmount() * 100)} %:`);
  else if (act === 'undo' && S.undo) {
    const was = S.undo;
    S.undo = null;
    stopAll(); // the patch it goes back to may be the other kind, loop or one-shot
    S.patch = was.patch;
    S.boardId = was.boardId;
    S.mode = was.mode;
    S.simple = was.simple;
    if (S.mode === MODE.SIMPLE) S.simpleId = S.boardId;
    S.changed = new Set();
    changed('Back one step.');
    auditionChange();
  } else if (act === 'lock') {
    const key = t.dataset.key;
    S.locks.has(key) ? S.locks.delete(key) : S.locks.add(key);
    t.setAttribute('aria-pressed', String(S.locks.has(key)));
    t.innerHTML = `<i data-lucide="${S.locks.has(key) ? 'lock' : 'lock-open'}"></i>`;
    icons();
  } else if (act === 'unwire') {
    remember();
    S.patch.wires = S.patch.wires.filter(w => !(w.from === t.dataset.from && w.to === t.dataset.to && !w.knob));
    changed(`Unwired <b>${esc(t.dataset.from)}</b> from <b>${esc(t.dataset.to)}</b>.`);
  } else if (act === 'remove') removeModule(t.dataset.mod);
  else if (act === 'loop') {
    remember();
    stopAll();
    S.patch.isLoop = !S.patch.isLoop;
    S.simple.isLoop = S.patch.isLoop;
    changed(S.patch.isLoop ? 'Now a loop: it plays until Stop.' : 'Now a one-shot: it ends with its longest envelope.');
  } else if (act === 'copy') copy();
  else if (act === 'new') loadBoard(S.mode === MODE.SIMPLE ? 'plain' : 'empty');
  else if (act === 'sliders' || act === 'drive') {
    S.driving = act === 'drive';
    S.gas = S.brake = false;
    lastFrame = 0;
    renderInputs();
    icons();
    if (S.driving) {
      requestAnimationFrame(driveFrame);
      if (S.patch.isLoop && !voice) togglePlay();
    }
  } else if (act === 'close') {
    stopAll();
    win.hidden = true;
    $('reopenBtn').hidden = false;
  }
});

// Drive: hold the button, or W (gas) and S (brake), anywhere but in a text field
const pedal = (which, down) => {
  if (!S.driving) return;
  S[which] = down;
  $(which === 'gas' ? 'gasBtn' : 'brakeBtn')?.classList.toggle('held', down);
};
win.addEventListener('pointerdown', e => {
  const t = e.target.closest('[data-act="gas"], [data-act="brake"]');
  if (!t) return;
  t.setPointerCapture(e.pointerId);
  pedal(t.dataset.act, true);
});
for (const type of ['pointerup', 'pointercancel'])
  win.addEventListener(type, e => {
    const t = e.target.closest('[data-act="gas"], [data-act="brake"]');
    if (t) pedal(t.dataset.act, false);
  });
const pedalKey = e =>
  e.key.toLowerCase() === DRIVE.GAS_KEY ? 'gas' : e.key.toLowerCase() === DRIVE.BRAKE_KEY ? 'brake' : null;
addEventListener('keydown', e => {
  const which = pedalKey(e);
  if (which && !e.repeat && !e.target.matches('textarea, input[type="text"]')) pedal(which, true);
});
addEventListener('keyup', e => {
  const which = pedalKey(e);
  if (which) pedal(which, false);
});

$('volume').addEventListener('input', e => {
  player?.setVolume(Number(e.target.value) / 100);
  $('volumeOut').textContent = `${e.target.value} %`;
});
$('reopenBtn').addEventListener('click', e => {
  win.hidden = false;
  e.currentTarget.hidden = true;
});

// the phone frame: the drawer at 390 × 844, scaled to fit the screen; a real phone gets the drawer by its width
const stage = $('stage');
function fit() {
  stage.style.setProperty('--fit', Math.min(1, (innerHeight - 24) / 844, (innerWidth - 24) / 390));
}
$('phoneBtn').addEventListener('click', e => {
  const on = !stage.classList.contains('phone');
  stage.classList.toggle('phone', on);
  win.classList.toggle('drawer', on || innerWidth <= 600);
  e.currentTarget.setAttribute('aria-pressed', String(on));
  fit();
});
addEventListener('resize', () => {
  fit();
  win.classList.toggle('drawer', stage.classList.contains('phone') || innerWidth <= 600);
});
win.classList.toggle('drawer', innerWidth <= 600);

// for a check in a headless browser: render a board offline and measure it (README.md, "Checking the boards")
window.__studio = { BOARDS, Player, patchLength, patchCode, state: S };

document.querySelector('.mode-tabs').insertAdjacentHTML('beforeend', help('tabs'));
document.querySelector('#transport .spacer').insertAdjacentHTML('beforebegin', help('transport'));
loadSimple(SIMPLE_BOARDS[0].id);
S.undo = null;
renderStatus();
