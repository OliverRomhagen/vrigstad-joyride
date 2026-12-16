// The studio's Simple mode: a fixed synth with no wiring, as a classic synth plugin is. Two tones and a noise go
// through a filter and a volume envelope; a pitch bend, a filter sweep and a wobble shape them. Every knob is a slider,
// and the synth is built as an ordinary patch (#1092's format), so it plays, copies and opens in the rack like any other.
import { BUS, CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, OUT, PRIORITY, SHELF_Q_MAX, WAVE } from './kinds.js';
import { PICTURE_KIND } from './pictures.js';

/** what the wobble moves */
const WOBBLE = { NONE: 'none', PITCH: 'pitch', FILTER: 'filter', VOLUME: 'volume' };
/** what the pitch follows: nothing, or a value from the game, as an engine's pitch follows its revs */
const FOLLOW = { NONE: 'nothing', ...GAME_INPUT };

/** a following pitch climbs this many times above its own pitch at the game value's top */
const FOLLOW_RANGE = 4;

// the sections and their knobs, each as a slider's range and taper (studio.js draws them as the rack's sliders)
const hz = (min, max) => ({ unit: 'Hz', min, max });
const secs = max => ({ unit: 's', min: 0, max });
const share = { unit: '', min: 0, max: 1 };
/** the most a Variation slider moves its knob each play, either way (a share of the knob's value) */
const VARY_MAX = 0.5;
/**
 * Variation's sliders: each varies a synth setting (`param`, a key of the settings) by rolling knobs of the patch, as
 * one group named for the setting, so the two tones move together and keeping a take can set the setting. Its share is ± of the setting's value on each play.
 */
const VARY_KNOBS = [
  {
    key: 'varyPitch',
    label: 'pitch',
    param: 'pitch',
    knobs: [
      ['tone-a', 'FREQUENCY_HZ'],
      ['tone-b', 'FREQUENCY_HZ'],
    ],
  },
  { key: 'varyCutoff', label: 'filter', param: 'cutoff', knobs: [['filter', 'CUTOFF_HZ']] },
  { key: 'varyLength', label: 'length', param: 'release', knobs: [['volume', 'RELEASE_S']] },
  { key: 'varyLevel', label: 'loudness', param: 'level', knobs: [['volume', 'DEPTH']] },
];
/**
 * Simple's sections, in the order that shapes a game sound most: the tone, how it rises and falls, its pitch bend,
 * then the filter and the rest. `picture` names the drawing over a section (pictures.js). A section with `power` has
 * an on/off switch: `off` is the settings that silence it, `on` what it starts from when switched on the first time.
 * `movesAKnob` marks a section that moves a knob in the sound's path (a bend, a wobble) rather than being a stage the
 * sound passes through (tone, filter, volume, echo): the rack draws its tap dashed, as the board draws a knob's cable.
 */
export const SIMPLE_SECTIONS = [
  {
    title: 'Tone',
    icon: 'audio-waveform',
    help: 'Two tones of the same wave, the second nudged against the first, and a hiss.',
    picture: PICTURE_KIND.WAVE,
    // picked on its picture, which draws the wave: the names along the screen's foot, not shapes on buttons
    pictureChoice: {
      key: 'wave',
      label: 'wave',
      options: Object.values(WAVE),
      names: { [WAVE.SINE]: 'sine', [WAVE.TRIANGLE]: 'triangle', [WAVE.SAW]: 'saw', [WAVE.SQUARE]: 'square' },
    },
    knobs: [
      { key: 'pitch', label: 'pitch', ...hz(30, 4000) },
      { key: 'tone', label: 'tone level', ...share },
      { key: 'second', label: 'second tone', ...share },
      { key: 'detune', label: 'detune', unit: 'ct', min: -1200, max: 1200, signed: true },
      { key: 'noise', label: 'noise level', ...share },
      { key: 'grit', label: 'grit', ...share },
    ],
    more: [{ key: 'colour', label: 'noise', options: Object.values(NOISE) }],
  },
  {
    title: 'Volume',
    icon: 'volume-2',
    help: 'How the sound rises, holds and fades. A loop holds until you press Stop.',
    picture: PICTURE_KIND.ENVELOPE,
    knobs: [
      { key: 'attack', label: 'attack', ...secs(2) },
      { key: 'hold', label: 'hold', ...secs(3) },
      { key: 'release', label: 'release', ...secs(4) },
      { key: 'level', label: 'level', ...share },
    ],
  },
  {
    title: 'Pitch bend',
    movesAKnob: true,
    icon: 'trending-down',
    help: 'Starts the pitch higher (or lower) and slides it back: a zap, a thud, a pop.',
    picture: PICTURE_KIND.BEND,
    power: { off: { bend: 0 }, on: { bend: 600 } },
    knobs: [
      { key: 'bend', label: 'bend', unit: 'Hz', min: -2000, max: 4000, signed: true },
      { key: 'bendTime', label: 'bend time', ...secs(2) },
    ],
  },
  {
    title: 'Filter',
    icon: 'funnel',
    help: 'Cuts part of the sound away. The sweep opens it at the start, then it closes.',
    picture: PICTURE_KIND.FILTER,
    // picked on its picture, as the tone's wave is: the curve shows what each type keeps
    pictureChoice: {
      key: 'type',
      label: 'type',
      options: Object.values(FILTER),
      names: { [FILTER.LOWPASS]: 'low pass', [FILTER.HIGHPASS]: 'high pass', [FILTER.BANDPASS]: 'band pass' },
    },
    knobs: [
      { key: 'cutoff', label: 'cutoff', ...hz(40, 16000) },
      { key: 'resonance', label: 'resonance', unit: '', min: 0.5, max: SHELF_Q_MAX },
      { key: 'sweep', label: 'sweep', unit: 'Hz', min: -8000, max: 8000, signed: true },
      { key: 'sweepTime', label: 'sweep time', ...secs(3) },
    ],
  },
  {
    title: 'Echo',
    icon: 'repeat',
    help: 'The sound again after a moment: a few ms ring like metal, 0.1 s is a wall next to you, 0.4 s an echo.',
    picture: PICTURE_KIND.ECHO,
    power: { off: { echo: 0 }, on: { echo: 0.3 } },
    knobs: [
      { key: 'echo', label: 'echo level', ...share },
      { key: 'echoTime', label: 'time', unit: 's', min: 0.003, max: 2 },
      { key: 'echoFeedback', label: 'repeats', unit: '', min: 0, max: 0.95 },
    ],
  },
  {
    title: 'Wobble',
    movesAKnob: true,
    icon: 'waves',
    help: 'A slow wave that moves the pitch, the filter or the volume: vibrato, a siren, a tremolo.',
    picture: PICTURE_KIND.WOBBLE,
    power: { off: { wobble: WOBBLE.NONE }, on: { wobble: WOBBLE.PITCH } },
    choices: [{ key: 'wobble', label: 'moves', options: Object.values(WOBBLE).filter(w => w !== WOBBLE.NONE) }],
    knobs: [
      { key: 'rate', label: 'rate', ...hz(0.1, 40) },
      { key: 'depth', label: 'depth', ...share },
    ],
  },
  {
    title: 'Variation',
    movesAKnob: true,
    icon: 'dices',
    help: 'How much each play differs from the last, so a sound heard often doesn’t repeat exactly. Play ×5 (V) plays five in a row.',
    power: { off: Object.fromEntries(VARY_KNOBS.map(v => [v.key, 0])), on: { varyPitch: 0.05 } },
    knobs: VARY_KNOBS.map(({ key, label }) => ({ key, label, unit: '', min: 0, max: VARY_MAX, percent: true })),
  },
  {
    title: 'Follows the game',
    movesAKnob: true,
    icon: 'gauge',
    help: 'The pitch climbs with a value from the game, up to four times higher: an engine on its revs.',
    power: { off: { follow: FOLLOW.NONE }, on: { follow: GAME_INPUT.REVS } },
    choices: [{ key: 'follow', label: 'pitch follows', options: Object.values(FOLLOW).filter(f => f !== FOLLOW.NONE) }],
    knobs: [],
  },
];

/** a section with a switch is off while every one of its `off` settings is at its off value */
export const isSectionOff = (section, params) =>
  !!section.power && Object.entries(section.power.off).every(([key, off]) => (params[key] ?? off) === off);

const BASE = {
  wave: WAVE.SQUARE,
  pitch: 440,
  tone: 0.8,
  second: 0,
  detune: 0,
  noise: 0,
  colour: NOISE.WHITE,
  type: FILTER.LOWPASS,
  cutoff: 8000,
  resonance: 0.71,
  sweep: 0,
  sweepTime: 0.2,
  attack: 0.005,
  hold: 0.05,
  release: 0.2,
  level: 0.6,
  bend: 0,
  bendTime: 0.1,
  wobble: WOBBLE.NONE,
  rate: 5,
  depth: 0.2,
  follow: FOLLOW.NONE,
  // grit and echo start off, so a board that doesn't ask for them sounds as it did before they existed
  grit: 0,
  echo: 0,
  echoTime: 0.25,
  echoFeedback: 0.3,
  varyPitch: 0,
  varyCutoff: 0,
  varyLength: 0,
  varyLevel: 0,
  isLoop: false,
};

export const SIMPLE_BOARDS = [
  {
    id: 'laser',
    name: 'Laser',
    what: 'A zap that falls',
    params: {
      ...BASE,
      wave: WAVE.SQUARE,
      pitch: 300,
      // a zap fired again and again: a little pitch from shot to shot, so it doesn't sound like one sample
      varyPitch: 0.05,
      second: 0.5,
      detune: 15,
      bend: 2200,
      bendTime: 0.18,
      cutoff: 6000,
      hold: 0.05,
      release: 0.2,
      wobble: WOBBLE.PITCH,
      rate: 30,
      depth: 0.05,
    },
  },
  {
    id: 'thud',
    name: 'Thud',
    what: 'Something heavy landing',
    params: {
      ...BASE,
      wave: WAVE.SINE,
      pitch: 55,
      bend: 90,
      bendTime: 0.06,
      noise: 0.5,
      colour: NOISE.BROWN,
      cutoff: 400,
      sweep: 1500,
      sweepTime: 0.05,
      hold: 0.02,
      release: 0.25,
      level: 0.9,
      // a 55 Hz sine is silent on a phone: a little grit gives it harmonics it can play
      grit: 0.04,
    },
  },
  {
    id: 'whoosh',
    name: 'Whoosh',
    what: 'Air going past',
    params: {
      ...BASE,
      tone: 0,
      noise: 1,
      colour: NOISE.PINK,
      type: FILTER.BANDPASS,
      // the brightness rises and falls with the volume (one slow swing of the wobble), where a sweep would be at its
      // brightest while the volume is still 0
      cutoff: 800,
      resonance: 2,
      sweep: 0,
      sweepTime: 0.9,
      wobble: WOBBLE.FILTER,
      rate: 0.6,
      depth: 1,
      attack: 0.35,
      hold: 0,
      release: 0.7,
      level: 1,
    },
  },
  {
    id: 'ping',
    name: 'Ping',
    what: 'A bright ding',
    params: { ...BASE, wave: WAVE.SINE, pitch: 1320, second: 0.25, detune: 1200, hold: 0, release: 0.9, level: 0.5 },
  },
  {
    id: 'hum',
    name: 'Hum',
    what: 'A loop that follows the revs',
    params: {
      ...BASE,
      wave: WAVE.SAW,
      pitch: 40,
      second: 0.7,
      detune: 3,
      noise: 0.15,
      colour: NOISE.BROWN,
      cutoff: 500,
      resonance: 2,
      wobble: WOBBLE.VOLUME,
      rate: 20,
      depth: 0.15,
      attack: 0.1,
      release: 0.3,
      level: 0.25,
      follow: FOLLOW.REVS,
      isLoop: true,
    },
  },
  {
    id: 'alarm',
    name: 'Alarm',
    what: 'A car alarm swinging between tones',
    params: {
      ...BASE,
      pitch: 1000,
      type: FILTER.BANDPASS,
      cutoff: 1500,
      resonance: 1.5,
      wobble: WOBBLE.PITCH,
      rate: 4,
      depth: 0.45,
      attack: 0.02,
      release: 0.2,
      isLoop: true,
    },
  },
  { id: 'plain', name: 'Plain', what: 'One square tone, nothing else', params: { ...BASE } },
];

/** how far the wobble swings, in the unit of what it moves */
function wobbleDepth(p) {
  if (p.wobble === WOBBLE.PITCH) return p.depth * p.pitch * 0.5;
  if (p.wobble === WOBBLE.FILTER) return p.depth * p.cutoff;
  if (p.wobble === WOBBLE.VOLUME) return p.depth * p.level * 0.5;
  return 0;
}

/** the synth's settings as a patch: always the same modules, so a slider moves a playing loop without rebuilding it */
export function buildSimplePatch(p, mix) {
  const modules = {
    'tone-a': { kind: KIND.OSCILLATOR, wave: p.wave, frequencyHz: p.pitch },
    'tone-a-level': { kind: KIND.GAIN, gain: p.tone },
    'tone-b': { kind: KIND.OSCILLATOR, wave: p.wave, frequencyHz: p.pitch, detuneCents: p.detune },
    'tone-b-level': { kind: KIND.GAIN, gain: p.second },
    noise: { kind: KIND.NOISE, colour: p.colour },
    'noise-level': { kind: KIND.GAIN, gain: p.noise },
    filter: {
      kind: KIND.FILTER,
      type: p.type,
      cutoffHz: p.cutoff,
      q: p.type === FILTER.BANDPASS ? p.resonance : Math.min(p.resonance, SHELF_Q_MAX),
    },
    sweep: { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: p.sweepTime, depth: p.sweep },
    grit: { kind: KIND.SHAPER, drive: p.grit ?? 0 },
    amp: { kind: KIND.GAIN, gain: 0 },
    echo: { kind: KIND.DELAY, timeS: p.echoTime ?? 0.25, feedback: p.echoFeedback ?? 0.3, mix: p.echo ?? 0 },
    volume: { kind: KIND.ENVELOPE, attackS: p.attack, holdS: p.hold, releaseS: p.release, depth: p.level },
    bend: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: p.bendTime, depth: p.bend },
    wobble: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: p.rate, depth: wobbleDepth(p) },
  };
  const wires = [
    { from: 'tone-a', to: 'tone-a-level' },
    { from: 'tone-b', to: 'tone-b-level' },
    { from: 'noise', to: 'noise-level' },
    { from: 'tone-a-level', to: 'filter' },
    { from: 'tone-b-level', to: 'filter' },
    { from: 'noise-level', to: 'filter' },
    { from: 'filter', to: 'grit' },
    { from: 'grit', to: 'amp' },
    { from: 'volume', to: 'amp', knob: KNOB.GAIN },
    { from: 'amp', to: 'echo' },
    { from: 'echo', to: OUT },
    { from: 'sweep', to: 'filter', knob: KNOB.CUTOFF_HZ },
    { from: 'bend', to: 'tone-a', knob: KNOB.FREQUENCY_HZ },
    { from: 'bend', to: 'tone-b', knob: KNOB.FREQUENCY_HZ },
  ];
  if (p.wobble === WOBBLE.PITCH)
    wires.push(
      { from: 'wobble', to: 'tone-a', knob: KNOB.FREQUENCY_HZ },
      { from: 'wobble', to: 'tone-b', knob: KNOB.FREQUENCY_HZ },
    );
  else if (p.wobble === WOBBLE.FILTER) wires.push({ from: 'wobble', to: 'filter', knob: KNOB.CUTOFF_HZ });
  else if (p.wobble === WOBBLE.VOLUME) wires.push({ from: 'wobble', to: 'amp', knob: KNOB.GAIN });
  if (p.follow !== FOLLOW.NONE) {
    modules.follow = {
      kind: KIND.INPUT,
      input: p.follow,
      toMin: p.pitch,
      toMax: Math.min(20000, p.pitch * FOLLOW_RANGE),
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.08,
    };
    wires.push(
      { from: 'follow', to: 'tone-a', knob: KNOB.FREQUENCY_HZ },
      { from: 'follow', to: 'tone-b', knob: KNOB.FREQUENCY_HZ },
    );
  }
  // a sound saved before Variation existed has none of its keys: it doesn't vary
  const variation = VARY_KNOBS.filter(v => p[v.key] > 0).flatMap(v =>
    v.knobs.map(([module, knob]) => ({ module, knob: KNOB[knob], share: p[v.key], group: v.param })),
  );
  return {
    modules,
    wires,
    ...(variation.length ? { variation } : {}),
    isLoop: p.isLoop,
    mix: mix ?? {
      bus: p.isLoop ? BUS.ENGINE : BUS.EFFECTS,
      gainDb: 0, // the synth's levels already leave room: at -6 dB its boards played half as loud as the rack's
      positional: false,
      maxVoices: 2,
      priority: PRIORITY.OWN_ACTION,
    },
  };
}
