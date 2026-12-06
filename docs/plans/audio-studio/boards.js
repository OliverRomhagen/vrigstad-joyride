// The starting boards: one patch per kind of sound, in #1092's format, to start from and tune by ear. The engine and
// the siren are the audio plan's (docs/plans/audio.md); the rest are first guesses. A board isn't a finished sound:
// Play it, Mutate it, and Copy what you like into a PR.
import { BUS, CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, OUT, WAVE } from './kinds.js';

const UI_MIX = { bus: BUS.UI, gainDb: -6, positional: false, maxVoices: 2, priority: 5 };

const engine = {
  modules: {
    revs: { kind: KIND.INPUT, input: GAME_INPUT.REVS, toMin: 45, toMax: 180, curve: CURVE.EXPONENTIAL, smoothS: 0.08 },
    throttle: {
      kind: KIND.INPUT,
      input: GAME_INPUT.THROTTLE,
      toMin: 300,
      toMax: 2500,
      curve: CURVE.LINEAR,
      smoothS: 0.05,
    },
    speed: { kind: KIND.INPUT, input: GAME_INPUT.SPEED, toMin: 0, toMax: 0.35, curve: CURVE.LINEAR, smoothS: 0.2 },
    damage: { kind: KIND.INPUT, input: GAME_INPUT.DAMAGE, toMin: 0, toMax: 0.6, curve: CURVE.LINEAR, smoothS: 0.3 },
    'saw-a': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, detuneCents: -7 },
    'saw-b': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, detuneCents: 7 },
    sub: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, ratio: 0.5 },
    body: { kind: KIND.GAIN, gain: 0.3 },
    load: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 300, q: 2 },
    wobble: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 25, depth: 0 },
    shake: { kind: KIND.GAIN, gain: 1 },
    air: { kind: KIND.NOISE, colour: NOISE.PINK },
    'air-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 900, q: 0.8 },
    'air-level': { kind: KIND.GAIN, gain: 0 },
    hold: { kind: KIND.ENVELOPE, attackS: 0.15, releaseS: 0.3, depth: 1 },
    master: { kind: KIND.GAIN, gain: 0 },
  },
  wires: [
    { from: 'revs', to: 'saw-a', knob: KNOB.FREQUENCY_HZ },
    { from: 'revs', to: 'saw-b', knob: KNOB.FREQUENCY_HZ },
    { from: 'revs', to: 'sub', knob: KNOB.FREQUENCY_HZ },
    { from: 'saw-a', to: 'body' },
    { from: 'saw-b', to: 'body' },
    { from: 'sub', to: 'body' },
    { from: 'body', to: 'load' },
    { from: 'throttle', to: 'load', knob: KNOB.CUTOFF_HZ },
    { from: 'load', to: 'shake' },
    { from: 'damage', to: 'wobble', knob: KNOB.DEPTH },
    { from: 'wobble', to: 'shake', knob: KNOB.GAIN },
    { from: 'shake', to: 'master' },
    { from: 'air', to: 'air-band' },
    { from: 'air-band', to: 'air-level' },
    { from: 'speed', to: 'air-level', knob: KNOB.GAIN },
    { from: 'air-level', to: 'master' },
    { from: 'hold', to: 'master', knob: KNOB.GAIN },
    { from: 'master', to: OUT },
  ],
  isLoop: true,
  mix: { bus: BUS.ENGINE, gainDb: -6, positional: false, maxVoices: 1, priority: 5 },
};

const siren = {
  modules: {
    tone: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, frequencyHz: 760 },
    // an LFO's depth is in the unit of the knob it is wired to: here Hz, so 650 to 870 Hz
    swing: { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 1.1, depth: 110 },
    band: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1200, q: 1.5 },
    level: { kind: KIND.GAIN, gain: 0 },
    hold: { kind: KIND.ENVELOPE, attackS: 0.02, releaseS: 0.25, depth: 0.6 },
  },
  wires: [
    { from: 'swing', to: 'tone', knob: KNOB.FREQUENCY_HZ },
    { from: 'tone', to: 'band' },
    { from: 'band', to: 'level' },
    { from: 'hold', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
  ],
  isLoop: true,
  mix: { bus: BUS.EFFECTS, gainDb: -6, positional: true, referenceM: 15, maxM: 400, maxVoices: 3, priority: 9 },
};

// every refusal, one sound: two buzzy tones, the second lower, "eh-eh"
const no = {
  modules: {
    'buzz-a': { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, frequencyHz: 220 },
    'buzz-b': { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, frequencyHz: 220, detuneCents: 25 },
    step: { kind: KIND.ENVELOPE, delayS: 0.11, attackS: 0.01, holdS: 0.3, releaseS: 0, depth: -55 },
    dull: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 1100, q: 0.71 },
    level: { kind: KIND.GAIN, gain: 0 },
    amp: { kind: KIND.ENVELOPE, attackS: 0.004, holdS: 0.2, releaseS: 0.05, depth: 0.5 },
  },
  wires: [
    { from: 'step', to: 'buzz-a', knob: KNOB.FREQUENCY_HZ },
    { from: 'step', to: 'buzz-b', knob: KNOB.FREQUENCY_HZ },
    { from: 'buzz-a', to: 'dull' },
    { from: 'buzz-b', to: 'dull' },
    { from: 'dull', to: 'level' },
    { from: 'amp', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
  ],
  isLoop: false,
  mix: UI_MIX,
};

// a menu button: a short blip with a tick of noise on top, gone in about 50 ms
const click = {
  modules: {
    tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 1800 },
    'tone-level': { kind: KIND.GAIN, gain: 0 },
    'tone-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: 0.045, depth: 0.8 },
    tick: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'tick-band': { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 3000, q: 0.71 },
    'tick-level': { kind: KIND.GAIN, gain: 0 },
    'tick-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.015, depth: 0.35 },
  },
  wires: [
    { from: 'tone', to: 'tone-level' },
    { from: 'tone-amp', to: 'tone-level', knob: KNOB.GAIN },
    { from: 'tone-level', to: OUT },
    { from: 'tick', to: 'tick-band' },
    { from: 'tick-band', to: 'tick-level' },
    { from: 'tick-amp', to: 'tick-level', knob: KNOB.GAIN },
    { from: 'tick-level', to: OUT },
  ],
  isLoop: false,
  variation: [{ module: 'tone', knob: KNOB.FREQUENCY_HZ, share: 0.04 }],
  mix: { ...UI_MIX, gainDb: -12, priority: 1 },
};

// a clatter and a thump: a burst of noise, a falling thump, a rumble, and glass a moment later
const crash = {
  modules: {
    burst: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'burst-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2500, q: 0.7 },
    'burst-level': { kind: KIND.GAIN, gain: 0 },
    'burst-amp': { kind: KIND.ENVELOPE, attackS: 0.002, holdS: 0.02, releaseS: 0.35, depth: 1 },
    thump: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 40 },
    'thump-drop': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.18, depth: 70 },
    'thump-level': { kind: KIND.GAIN, gain: 0 },
    'thump-amp': { kind: KIND.ENVELOPE, attackS: 0.002, holdS: 0.03, releaseS: 0.3, depth: 1.2 },
    rumble: { kind: KIND.NOISE, colour: NOISE.BROWN },
    'rumble-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 400, q: 0.71 },
    'rumble-level': { kind: KIND.GAIN, gain: 0 },
    'rumble-amp': { kind: KIND.ENVELOPE, attackS: 0.005, holdS: 0.05, releaseS: 0.6, depth: 1 },
    glass: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'glass-ring': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 6500, q: 8 },
    'glass-level': { kind: KIND.GAIN, gain: 0 },
    'glass-amp': { kind: KIND.ENVELOPE, delayS: 0.12, attackS: 0.002, holdS: 0.05, releaseS: 0.5, depth: 1.5 },
  },
  wires: [
    { from: 'burst', to: 'burst-band' },
    { from: 'burst-band', to: 'burst-level' },
    { from: 'burst-amp', to: 'burst-level', knob: KNOB.GAIN },
    { from: 'burst-level', to: OUT },
    { from: 'thump-drop', to: 'thump', knob: KNOB.FREQUENCY_HZ },
    { from: 'thump', to: 'thump-level' },
    { from: 'thump-amp', to: 'thump-level', knob: KNOB.GAIN },
    { from: 'thump-level', to: OUT },
    { from: 'rumble', to: 'rumble-low' },
    { from: 'rumble-low', to: 'rumble-level' },
    { from: 'rumble-amp', to: 'rumble-level', knob: KNOB.GAIN },
    { from: 'rumble-level', to: OUT },
    { from: 'glass', to: 'glass-ring' },
    { from: 'glass-ring', to: 'glass-level' },
    { from: 'glass-amp', to: 'glass-level', knob: KNOB.GAIN },
    { from: 'glass-level', to: OUT },
  ],
  isLoop: false,
  variation: [
    { module: 'burst-band', knob: KNOB.CUTOFF_HZ, share: 0.2 },
    { module: 'thump', knob: KNOB.FREQUENCY_HZ, share: 0.15 },
    { module: 'glass-amp', knob: KNOB.DELAY_S, share: 0.3 },
  ],
  mix: { bus: BUS.EFFECTS, gainDb: -3, positional: true, referenceM: 10, maxM: 150, maxVoices: 4, priority: 7 },
};

// the paintball gun: a thoop, a tone that falls fast, with a puff of air
const geggaPop = {
  modules: {
    tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 160 },
    drop: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.07, depth: 380 },
    'tone-level': { kind: KIND.GAIN, gain: 0 },
    'tone-amp': { kind: KIND.ENVELOPE, attackS: 0.003, holdS: 0.02, releaseS: 0.09, depth: 0.9 },
    puff: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'puff-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1200, q: 1 },
    'puff-level': { kind: KIND.GAIN, gain: 0 },
    'puff-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.05, depth: 0.5 },
  },
  wires: [
    { from: 'drop', to: 'tone', knob: KNOB.FREQUENCY_HZ },
    { from: 'tone', to: 'tone-level' },
    { from: 'tone-amp', to: 'tone-level', knob: KNOB.GAIN },
    { from: 'tone-level', to: OUT },
    { from: 'puff', to: 'puff-band' },
    { from: 'puff-band', to: 'puff-level' },
    { from: 'puff-amp', to: 'puff-level', knob: KNOB.GAIN },
    { from: 'puff-level', to: OUT },
  ],
  isLoop: false,
  variation: [{ module: 'tone', knob: KNOB.FREQUENCY_HZ, share: 0.1 }],
  mix: { bus: BUS.EFFECTS, gainDb: -6, positional: true, referenceM: 5, maxM: 60, maxVoices: 4, priority: 5 },
};

// a paintball landing: a wet slap that goes dull, and a low blob
const geggaSplat = {
  modules: {
    slap: { kind: KIND.NOISE, colour: NOISE.PINK },
    wet: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 500, q: 1 },
    dulls: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.12, depth: 2500 },
    'slap-level': { kind: KIND.GAIN, gain: 0 },
    'slap-amp': { kind: KIND.ENVELOPE, attackS: 0.002, holdS: 0.01, releaseS: 0.18, depth: 1.4 },
    blob: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 60 },
    'blob-drop': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.1, depth: 90 },
    'blob-level': { kind: KIND.GAIN, gain: 0 },
    'blob-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: 0.12, depth: 0.7 },
  },
  wires: [
    { from: 'slap', to: 'wet' },
    { from: 'dulls', to: 'wet', knob: KNOB.CUTOFF_HZ },
    { from: 'wet', to: 'slap-level' },
    { from: 'slap-amp', to: 'slap-level', knob: KNOB.GAIN },
    { from: 'slap-level', to: OUT },
    { from: 'blob-drop', to: 'blob', knob: KNOB.FREQUENCY_HZ },
    { from: 'blob', to: 'blob-level' },
    { from: 'blob-amp', to: 'blob-level', knob: KNOB.GAIN },
    { from: 'blob-level', to: OUT },
  ],
  isLoop: false,
  variation: [{ module: 'wet', knob: KNOB.CUTOFF_HZ, share: 0.25 }],
  mix: { bus: BUS.EFFECTS, gainDb: -6, positional: true, referenceM: 5, maxM: 60, maxVoices: 6, priority: 3 },
};

// money, a win, a bought korv: ding-dong, each note a tone and a quieter partial 2.76 times above it, as a bell has
const kioskBell = {
  modules: {
    ding: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 1320 },
    'ding-level': { kind: KIND.GAIN, gain: 0 },
    'ding-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: 1.2, depth: 0.45 },
    'ding-partial': { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 1320, ratio: 2.75 },
    'ding-partial-level': { kind: KIND.GAIN, gain: 0 },
    'ding-partial-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: 0.35, depth: 0.2 },
    dong: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 1047 },
    'dong-level': { kind: KIND.GAIN, gain: 0 },
    'dong-amp': { kind: KIND.ENVELOPE, delayS: 0.16, attackS: 0.002, releaseS: 1.4, depth: 0.45 },
    'dong-partial': { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 1047, ratio: 2.75 },
    'dong-partial-level': { kind: KIND.GAIN, gain: 0 },
    'dong-partial-amp': { kind: KIND.ENVELOPE, delayS: 0.16, attackS: 0.002, releaseS: 0.4, depth: 0.2 },
  },
  wires: [
    { from: 'ding', to: 'ding-level' },
    { from: 'ding-amp', to: 'ding-level', knob: KNOB.GAIN },
    { from: 'ding-level', to: OUT },
    { from: 'ding-partial', to: 'ding-partial-level' },
    { from: 'ding-partial-amp', to: 'ding-partial-level', knob: KNOB.GAIN },
    { from: 'ding-partial-level', to: OUT },
    { from: 'dong', to: 'dong-level' },
    { from: 'dong-amp', to: 'dong-level', knob: KNOB.GAIN },
    { from: 'dong-level', to: OUT },
    { from: 'dong-partial', to: 'dong-partial-level' },
    { from: 'dong-partial-amp', to: 'dong-partial-level', knob: KNOB.GAIN },
    { from: 'dong-partial-level', to: OUT },
  ],
  isLoop: false,
  mix: { bus: BUS.UI, gainDb: -6, positional: false, maxVoices: 2, priority: 7 },
};

const empty = { modules: {}, wires: [], isLoop: false, mix: UI_MIX };

export const BOARDS = [
  { id: 'engine', name: 'Engine', icon: 'car', what: 'Your car: a loop on revs and throttle', patch: engine },
  { id: 'siren', name: 'Siren', icon: 'siren', what: 'A police car chasing you', patch: siren },
  { id: 'no', name: 'No', icon: 'circle-slash', what: 'Every refusal, one sound', patch: no },
  { id: 'click', name: 'Click', icon: 'mouse-pointer-click', what: 'A menu button, gone in 50 ms', patch: click },
  { id: 'crash', name: 'Crash', icon: 'car-front', what: 'A clatter and a thump', patch: crash },
  { id: 'gegga-pop', name: 'Gegga pop', icon: 'circle-dot', what: 'The paintball gun: a thoop', patch: geggaPop },
  { id: 'gegga-splat', name: 'Gegga splat', icon: 'droplets', what: 'A paintball landing', patch: geggaSplat },
  { id: 'kiosk-bell', name: 'Kiosk bell', icon: 'bell', what: 'Money, a win, a bought korv', patch: kioskBell },
  { id: 'empty', name: 'Empty', icon: 'square-dashed', what: 'Nothing yet: add modules', patch: empty },
];
