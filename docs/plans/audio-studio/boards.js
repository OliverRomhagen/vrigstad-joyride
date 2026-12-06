// The starting boards: one patch per kind of sound, in #1092's format, to start from and tune by ear. Tuned by the
// sound designer toward the real thing with the modules there are (no delay or distortion yet): each board's comment
// says what it is modelled on. A board isn't a finished sound: Play it, Mutate it, and Copy what you like into a PR.
import { BUS, CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, OUT, WAVE } from './kinds.js';

const UI_MIX = { bus: BUS.UI, gainDb: -6, positional: false, maxVoices: 2, priority: 5 };

// A four-stroke four-cylinder fires twice a revolution, so its firing frequency is rpm / 30: 800 to 6000 rpm is 27 to
// 200 Hz. The tone sits on that and its harmonics, phase-locked as cylinders are (no detuned beating); pink noise
// chopped at the firing rate is the combustion; two fixed exhaust resonances let the harmonics sweep through them as
// the revs climb; a slow uneven pulse at half the firing rate is the lope, and damage deepens it into a misfire.
const engine = {
  modules: {
    revs: { kind: KIND.INPUT, input: GAME_INPUT.REVS, toMin: 27, toMax: 200, curve: CURVE.EXPONENTIAL, smoothS: 0.08 },
    'lope-rate': {
      kind: KIND.INPUT,
      input: GAME_INPUT.REVS,
      toMin: 13.5,
      toMax: 100,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.08,
    },
    throttle: {
      kind: KIND.INPUT,
      input: GAME_INPUT.THROTTLE,
      toMin: 400,
      toMax: 1800,
      curve: CURVE.LINEAR,
      smoothS: 0.05,
    },
    'throttle-pull': {
      kind: KIND.INPUT,
      input: GAME_INPUT.THROTTLE,
      toMin: 0.6,
      toMax: 1,
      curve: CURVE.LINEAR,
      smoothS: 0.08,
    },
    'throttle-noise': {
      kind: KIND.INPUT,
      input: GAME_INPUT.THROTTLE,
      toMin: 0.05,
      toMax: 0.35,
      curve: CURVE.LINEAR,
      smoothS: 0.05,
    },
    speed: { kind: KIND.INPUT, input: GAME_INPUT.SPEED, toMin: 0, toMax: 0.35, curve: CURVE.LINEAR, smoothS: 0.2 },
    damage: { kind: KIND.INPUT, input: GAME_INPUT.DAMAGE, toMin: 0.12, toMax: 0.6, curve: CURVE.LINEAR, smoothS: 0.3 },
    'saw-a': { kind: KIND.OSCILLATOR, wave: WAVE.SAW },
    'fire-level': { kind: KIND.GAIN, gain: 0.3 },
    'saw-b': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, ratio: 2 },
    h2: { kind: KIND.GAIN, gain: 0.3 },
    sub: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, ratio: 0.5 },
    'sub-level': { kind: KIND.GAIN, gain: 0.4 },
    body: { kind: KIND.GAIN, gain: 1 },
    lope: { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 13.5, depth: 0.12 },
    load: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 400, q: 1.5 },
    pull: { kind: KIND.GAIN, gain: 0.6 },
    boom: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 160, q: 2.5 },
    'boom-level': { kind: KIND.GAIN, gain: 1 },
    rasp: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 750, q: 3 },
    'rasp-level': { kind: KIND.GAIN, gain: 0.4 },
    crank: { kind: KIND.NOISE, colour: NOISE.PINK },
    'crank-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 450, q: 1.5 },
    chop: { kind: KIND.GAIN, gain: 0.5 },
    'fire-lfo': { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 27, depth: 0.5 },
    'crank-level': { kind: KIND.GAIN, gain: 0 },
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
    { from: 'revs', to: 'fire-lfo', knob: KNOB.RATE_HZ },
    { from: 'saw-a', to: 'fire-level' },
    { from: 'saw-b', to: 'h2' },
    { from: 'sub', to: 'sub-level' },
    { from: 'fire-level', to: 'body' },
    { from: 'h2', to: 'body' },
    { from: 'sub-level', to: 'body' },
    { from: 'lope-rate', to: 'lope', knob: KNOB.RATE_HZ },
    { from: 'damage', to: 'lope', knob: KNOB.DEPTH },
    { from: 'lope', to: 'body', knob: KNOB.GAIN },
    { from: 'body', to: 'load' },
    { from: 'throttle', to: 'load', knob: KNOB.CUTOFF_HZ },
    { from: 'load', to: 'pull' },
    { from: 'throttle-pull', to: 'pull', knob: KNOB.GAIN },
    { from: 'pull', to: 'master' },
    { from: 'pull', to: 'boom' },
    { from: 'boom', to: 'boom-level' },
    { from: 'boom-level', to: 'master' },
    { from: 'pull', to: 'rasp' },
    { from: 'rasp', to: 'rasp-level' },
    { from: 'rasp-level', to: 'master' },
    { from: 'crank', to: 'crank-band' },
    { from: 'crank-band', to: 'chop' },
    { from: 'fire-lfo', to: 'chop', knob: KNOB.GAIN },
    { from: 'chop', to: 'crank-level' },
    { from: 'throttle-noise', to: 'crank-level', knob: KNOB.GAIN },
    { from: 'crank-level', to: 'master' },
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

// An electronic wail, as Swedish police cars run today: a slow triangle sweep from 600 to 1400 Hz over 4.3 s, through
// a horn speaker (a band-pass and a high-pass). For the yelp in a close chase: swing sawtooth at 3.3 Hz. From memory,
// not a recording: compare with a Polisen utryckning before trusting it.
const siren = {
  modules: {
    tone: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, frequencyHz: 1000 },
    swing: { kind: KIND.LFO, wave: WAVE.TRIANGLE, rateHz: 0.23, depth: 400 },
    band: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1400, q: 1.2 },
    'horn-hp': { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 500, q: 0.71 },
    level: { kind: KIND.GAIN, gain: 0 },
    // a slapback off the houses along the street, 120 ms away
    echo: { kind: KIND.DELAY, timeS: 0.12, feedback: 0.25, mix: 0.25 },
    hold: { kind: KIND.ENVELOPE, attackS: 0.02, releaseS: 0.25, depth: 0.6 },
  },
  wires: [
    { from: 'swing', to: 'tone', knob: KNOB.FREQUENCY_HZ },
    { from: 'tone', to: 'band' },
    { from: 'band', to: 'horn-hp' },
    { from: 'horn-hp', to: 'level' },
    { from: 'hold', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: 'echo' },
    { from: 'echo', to: OUT },
  ],
  isLoop: true,
  mix: { bus: BUS.EFFECTS, gainDb: -6, positional: true, referenceM: 15, maxM: 400, maxVoices: 3, priority: 9 },
};

// Every refusal, one sound: two separate buzzes, the second a minor third down, with the rasp of 50 Hz mains in them
// as a Swedish buzzer has.
const no = {
  modules: {
    'buzz-a': { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, frequencyHz: 220 },
    'buzz-b': { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, frequencyHz: 220, detuneCents: 40 },
    step: { kind: KIND.ENVELOPE, delayS: 0.12, attackS: 0.01, holdS: 0.3, releaseS: 0, depth: -35 },
    dull: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 1100, q: 0.71 },
    mains: { kind: KIND.GAIN, gain: 0.8 },
    // the buzzer's rasp: a little drive on top of the mains hum
    grit: { kind: KIND.SHAPER, drive: 0.35 },
    'mains-lfo': { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 50, depth: 0.2 },
    level: { kind: KIND.GAIN, gain: 0 },
    amp: { kind: KIND.ENVELOPE, attackS: 0.004, holdS: 0.08, releaseS: 0.03, depth: 0.5 },
    'amp-2': { kind: KIND.ENVELOPE, delayS: 0.14, attackS: 0.004, holdS: 0.14, releaseS: 0.06, depth: 0.5 },
  },
  wires: [
    { from: 'step', to: 'buzz-a', knob: KNOB.FREQUENCY_HZ },
    { from: 'step', to: 'buzz-b', knob: KNOB.FREQUENCY_HZ },
    { from: 'buzz-a', to: 'dull' },
    { from: 'buzz-b', to: 'dull' },
    { from: 'dull', to: 'mains' },
    { from: 'mains-lfo', to: 'mains', knob: KNOB.GAIN },
    { from: 'mains', to: 'grit' },
    { from: 'grit', to: 'level' },
    { from: 'amp', to: 'level', knob: KNOB.GAIN },
    { from: 'amp-2', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
  ],
  isLoop: false,
  mix: UI_MIX,
};

// A menu button: a switch, not a beep. A narrow tick of noise and a tone that drops in 10 ms.
const click = {
  modules: {
    tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 1200 },
    'tone-drop': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.01, depth: 800 },
    'tone-level': { kind: KIND.GAIN, gain: 0 },
    'tone-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: 0.015, depth: 0.35 },
    tick: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'tick-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 3500, q: 6 },
    'tick-level': { kind: KIND.GAIN, gain: 0 },
    'tick-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.012, depth: 0.5 },
  },
  wires: [
    { from: 'tone-drop', to: 'tone', knob: KNOB.FREQUENCY_HZ },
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
  // a narrow tick passes little energy, so it sits at 0 dB to peak near the old 50 ms beep
  mix: { ...UI_MIX, gainDb: 0, priority: 1 },
};

// A real crash layers: the body's thud, a crumple of many small hits, metal ringing at a panel's inharmonic modes,
// then glass breaking 50 to 150 ms later. The crumple and the glass are gated by square LFOs at rates that don't
// divide into each other, the nearest these modules get to random hits.
const crash = {
  modules: {
    burst: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'burst-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2500, q: 0.7 },
    crunch: { kind: KIND.GAIN, gain: 0.5 },
    'crunch-lfo': { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 37, depth: 0.5 },
    'burst-level': { kind: KIND.GAIN, gain: 0 },
    'burst-amp': { kind: KIND.ENVELOPE, attackS: 0.002, holdS: 0.06, releaseS: 0.35, depth: 1 },
    thump: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 40 },
    'thump-drop': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.08, depth: 70 },
    'thump-level': { kind: KIND.GAIN, gain: 0 },
    'thump-amp': { kind: KIND.ENVELOPE, attackS: 0.002, holdS: 0.03, releaseS: 0.3, depth: 0.9 },
    rumble: { kind: KIND.NOISE, colour: NOISE.BROWN },
    'rumble-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 400, q: 0.71 },
    'rumble-level': { kind: KIND.GAIN, gain: 0 },
    'rumble-amp': { kind: KIND.ENVELOPE, attackS: 0.005, holdS: 0.05, releaseS: 0.6, depth: 1 },
    metal: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'metal-a': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 420, q: 25 },
    'metal-b': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1130, q: 25 },
    'metal-c': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2870, q: 25 },
    'metal-level': { kind: KIND.GAIN, gain: 0 },
    'metal-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: 0.5, depth: 2.5 },
    glass: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'glass-ring': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 6500, q: 12 },
    'glass-ring-2': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 4200, q: 10 },
    'glass-gate': { kind: KIND.GAIN, gain: 0 },
    'glass-lfo-a': { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 17, depth: 0.5 },
    'glass-lfo-b': { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 29, depth: 0.5 },
    'glass-level': { kind: KIND.GAIN, gain: 0 },
    'glass-amp': { kind: KIND.ENVELOPE, delayS: 0.12, attackS: 0.002, holdS: 0.05, releaseS: 0.5, depth: 1.5 },
  },
  wires: [
    { from: 'burst', to: 'burst-band' },
    { from: 'burst-band', to: 'crunch' },
    { from: 'crunch-lfo', to: 'crunch', knob: KNOB.GAIN },
    { from: 'crunch', to: 'burst-level' },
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
    { from: 'metal', to: 'metal-a' },
    { from: 'metal', to: 'metal-b' },
    { from: 'metal', to: 'metal-c' },
    { from: 'metal-a', to: 'metal-level' },
    { from: 'metal-b', to: 'metal-level' },
    { from: 'metal-c', to: 'metal-level' },
    { from: 'metal-amp', to: 'metal-level', knob: KNOB.GAIN },
    { from: 'metal-level', to: OUT },
    { from: 'glass', to: 'glass-ring' },
    { from: 'glass', to: 'glass-ring-2' },
    { from: 'glass-ring', to: 'glass-gate' },
    { from: 'glass-ring-2', to: 'glass-gate' },
    { from: 'glass-lfo-a', to: 'glass-gate', knob: KNOB.GAIN },
    { from: 'glass-lfo-b', to: 'glass-gate', knob: KNOB.GAIN },
    { from: 'glass-gate', to: 'glass-level' },
    { from: 'glass-amp', to: 'glass-level', knob: KNOB.GAIN },
    { from: 'glass-level', to: OUT },
  ],
  isLoop: false,
  variation: [
    { module: 'burst-band', knob: KNOB.CUTOFF_HZ, share: 0.2 },
    { module: 'thump', knob: KNOB.FREQUENCY_HZ, share: 0.15 },
    { module: 'glass-amp', knob: KNOB.DELAY_S, share: 0.3 },
  ],
  mix: { bus: BUS.EFFECTS, gainDb: -6, positional: true, referenceM: 10, maxM: 150, maxVoices: 4, priority: 7 },
};

// The paintball gun: a puff of air out of a barrel that rings (a 0.3 m open tube rings near 570 Hz), and a quieter
// comic thoop under it.
const geggaPop = {
  modules: {
    tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 160 },
    drop: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.04, depth: 300 },
    'tone-level': { kind: KIND.GAIN, gain: 0 },
    'tone-amp': { kind: KIND.ENVELOPE, attackS: 0.003, holdS: 0.02, releaseS: 0.09, depth: 0.4 },
    puff: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'puff-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2200, q: 1.2 },
    'puff-level': { kind: KIND.GAIN, gain: 0 },
    'puff-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.06, depth: 0.7 },
    'barrel-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 600, q: 12 },
    'barrel-level': { kind: KIND.GAIN, gain: 0 },
    'barrel-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.08, depth: 1 },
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
    { from: 'puff', to: 'barrel-band' },
    { from: 'barrel-band', to: 'barrel-level' },
    { from: 'barrel-amp', to: 'barrel-level', knob: KNOB.GAIN },
    { from: 'barrel-level', to: OUT },
  ],
  isLoop: false,
  variation: [{ module: 'tone', knob: KNOB.FREQUENCY_HZ, share: 0.1 }],
  mix: { bus: BUS.EFFECTS, gainDb: 0, positional: true, referenceM: 5, maxM: 60, maxVoices: 4, priority: 5 },
};

// A paintball landing: the shell cracks, a wet slap goes dull, a low blob, and droplets after it.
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
    'blob-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: 0.12, depth: 0.5 },
    spray: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'crack-hp': { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 1500, q: 0.71 },
    'crack-level': { kind: KIND.GAIN, gain: 0 },
    'crack-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.012, depth: 0.8 },
    'drops-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 3000, q: 6 },
    'drops-gate': { kind: KIND.GAIN, gain: 0 },
    'drops-lfo-a': { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 19, depth: 0.5 },
    'drops-lfo-b': { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 31, depth: 0.5 },
    'drops-level': { kind: KIND.GAIN, gain: 0 },
    'drops-amp': { kind: KIND.ENVELOPE, delayS: 0.03, attackS: 0.002, releaseS: 0.15, depth: 0.3 },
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
    { from: 'spray', to: 'crack-hp' },
    { from: 'crack-hp', to: 'crack-level' },
    { from: 'crack-amp', to: 'crack-level', knob: KNOB.GAIN },
    { from: 'crack-level', to: OUT },
    { from: 'spray', to: 'drops-band' },
    { from: 'drops-band', to: 'drops-gate' },
    { from: 'drops-lfo-a', to: 'drops-gate', knob: KNOB.GAIN },
    { from: 'drops-lfo-b', to: 'drops-gate', knob: KNOB.GAIN },
    { from: 'drops-gate', to: 'drops-level' },
    { from: 'drops-amp', to: 'drops-level', knob: KNOB.GAIN },
    { from: 'drops-level', to: OUT },
  ],
  isLoop: false,
  variation: [{ module: 'wet', knob: KNOB.CUTOFF_HZ, share: 0.25 }],
  mix: { bus: BUS.EFFECTS, gainDb: -6, positional: true, referenceM: 5, maxM: 60, maxVoices: 6, priority: 3 },
};

// Money, a win, a bought korv: a two-note door chime a major third apart (659 and 523 Hz). Each note is a chime bar:
// partials at 1, 2.76 and 5.4 times the note, the high ones dying first, a second fundamental 3 cents off for the slow
// beat a real bar has, and a short strike of noise at its start.
const chimeNote = (prefix, hz, delayS) => ({
  [prefix]: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: hz },
  [`${prefix}-level`]: { kind: KIND.GAIN, gain: 0 },
  [`${prefix}-amp`]: { kind: KIND.ENVELOPE, delayS, attackS: 0.002, releaseS: 1.8, depth: 0.4 },
  [`${prefix}-beat`]: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: hz, detuneCents: 3 },
  [`${prefix}-beat-level`]: { kind: KIND.GAIN, gain: 0 },
  [`${prefix}-beat-amp`]: { kind: KIND.ENVELOPE, delayS, attackS: 0.002, releaseS: 1.8, depth: 0.2 },
  [`${prefix}-partial`]: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: hz, ratio: 2.76 },
  [`${prefix}-partial-level`]: { kind: KIND.GAIN, gain: 0 },
  [`${prefix}-partial-amp`]: { kind: KIND.ENVELOPE, delayS, attackS: 0.002, releaseS: 0.35, depth: 0.2 },
  [`${prefix}-high`]: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: hz, ratio: 5.4 },
  [`${prefix}-high-level`]: { kind: KIND.GAIN, gain: 0 },
  [`${prefix}-high-amp`]: { kind: KIND.ENVELOPE, delayS, attackS: 0.002, releaseS: 0.12, depth: 0.1 },
  [`${prefix}-strike-level`]: { kind: KIND.GAIN, gain: 0 },
  [`${prefix}-strike-amp`]: { kind: KIND.ENVELOPE, delayS, attackS: 0.001, releaseS: 0.008, depth: 0.3 },
});
const chimeWires = prefix => [
  ...['', '-beat', '-partial', '-high'].flatMap(part => [
    { from: `${prefix}${part}`, to: `${prefix}${part}-level` },
    { from: `${prefix}${part}-amp`, to: `${prefix}${part}-level`, knob: KNOB.GAIN },
    { from: `${prefix}${part}-level`, to: OUT },
  ]),
  { from: 'strike-hp', to: `${prefix}-strike-level` },
  { from: `${prefix}-strike-amp`, to: `${prefix}-strike-level`, knob: KNOB.GAIN },
  { from: `${prefix}-strike-level`, to: OUT },
];
const kioskBell = {
  modules: {
    strike: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'strike-hp': { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 5000, q: 0.71 },
    ...chimeNote('ding', 659, 0),
    ...chimeNote('dong', 523, 0.16),
  },
  wires: [{ from: 'strike', to: 'strike-hp' }, ...chimeWires('ding'), ...chimeWires('dong')],
  isLoop: false,
  mix: { bus: BUS.UI, gainDb: -6, positional: false, maxVoices: 2, priority: 7 },
};

const empty = { modules: {}, wires: [], isLoop: false, mix: UI_MIX };

// ---------- each rack board's Simple controls ----------
// A control is a plain-language slider that moves one or more knobs together, each between two values, as Logic's
// Smart Controls do. Its place is read back from its first knob, so Simple, Full and the board always agree.
const to = (module, knob, from, end) => ({ module, knob, from, to: end });
const both = (prefixes, part, knob, from, end) => prefixes.map(p => to(`${p}${part}`, knob, from, end));
const CHIME = ['ding', 'dong'];
const CHIME_ENVELOPES = ['-amp', '-beat-amp', '-partial-amp', '-high-amp', '-strike-amp'];

const MACROS = {
  engine: [
    {
      label: 'idle pitch',
      help: 'the firing rate at idle: low is a big engine',
      targets: [to('revs', KNOB.TO_MIN, 18, 45)],
    },
    {
      label: 'top pitch',
      help: 'the firing rate flat out: an EPA tops out near 90 Hz, a Volvo near 250',
      targets: [to('revs', KNOB.TO_MAX, 80, 300)],
    },
    {
      label: 'brightness',
      help: 'how far the throttle opens the sound',
      targets: [to('throttle', KNOB.TO_MAX, 700, 4000)],
    },
    {
      label: 'roughness',
      help: 'how unevenly it runs, before any damage',
      targets: [to('damage', KNOB.TO_MIN, 0, 0.45)],
    },
    { label: 'exhaust boom', help: 'the low resonance of the exhaust', targets: [to('boom-level', KNOB.GAIN, 0, 2)] },
    { label: 'rasp', help: 'the exhaust’s higher, buzzing resonance', targets: [to('rasp-level', KNOB.GAIN, 0, 1.2)] },
    {
      label: 'combustion',
      help: 'the chuff of the explosions, louder with throttle',
      targets: [to('throttle-noise', KNOB.TO_MIN, 0, 0.15), to('throttle-noise', KNOB.TO_MAX, 0, 0.8)],
    },
    { label: 'wind', help: 'wind and tyres at speed', targets: [to('speed', KNOB.TO_MAX, 0, 0.8)] },
  ],
  siren: [
    { label: 'pitch', help: 'the middle of the wail', targets: [to('tone', KNOB.FREQUENCY_HZ, 500, 1600)] },
    { label: 'width', help: 'how far the wail swings each way', targets: [to('swing', KNOB.DEPTH, 50, 700)] },
    {
      label: 'speed',
      help: 'slow is the wail, fast the yelp of a close chase',
      targets: [to('swing', KNOB.RATE_HZ, 0.1, 5)],
    },
    { label: 'horn', help: 'where the speaker is loudest', targets: [to('band', KNOB.CUTOFF_HZ, 700, 2800)] },
    { label: 'street echo', help: 'the slapback off the houses', targets: [to('echo', KNOB.MIX, 0, 0.6)] },
  ],
  no: [
    {
      label: 'pitch',
      help: 'how high the buzz is',
      targets: [to('buzz-a', KNOB.FREQUENCY_HZ, 110, 440), to('buzz-b', KNOB.FREQUENCY_HZ, 110, 440)],
    },
    { label: 'drop', help: 'how far the second buzz falls', targets: [to('step', KNOB.DEPTH, 0, -90)] },
    {
      label: 'rasp',
      help: 'the mains hum and grit in it',
      targets: [to('grit', KNOB.DRIVE, 0, 1), to('mains-lfo', KNOB.DEPTH, 0, 0.4)],
    },
    { label: 'length', help: 'how long the second buzz holds', targets: [to('amp-2', KNOB.HOLD_S, 0.03, 0.4)] },
  ],
  click: [
    {
      label: 'pitch',
      help: 'small and high, or big and low',
      targets: [to('tone', KNOB.FREQUENCY_HZ, 500, 3000), to('tick-band', KNOB.CUTOFF_HZ, 1500, 7000)],
    },
    { label: 'snap', help: 'the tick of the switch', targets: [to('tick-amp', KNOB.DEPTH, 0, 1)] },
    { label: 'tone', help: 'the beep under it', targets: [to('tone-amp', KNOB.DEPTH, 0, 0.8)] },
  ],
  crash: [
    {
      label: 'size',
      help: 'a bike or a bus: the thump’s pitch and how long the rumble lasts',
      targets: [to('thump', KNOB.FREQUENCY_HZ, 80, 25), to('rumble-amp', KNOB.RELEASE_S, 0.2, 1.2)],
    },
    {
      label: 'crumple',
      help: 'how much it crunches',
      targets: [to('burst-amp', KNOB.DEPTH, 0.2, 1.6), to('crunch-lfo', KNOB.RATE_HZ, 15, 70)],
    },
    { label: 'metal', help: 'panels ringing', targets: [to('metal-amp', KNOB.DEPTH, 0, 5)] },
    { label: 'glass', help: 'windows breaking', targets: [to('glass-amp', KNOB.DEPTH, 0, 3)] },
    { label: 'glass delay', help: 'how long before the glass goes', targets: [to('glass-amp', KNOB.DELAY_S, 0, 0.4)] },
  ],
  'gegga-pop': [
    { label: 'air', help: 'the puff out of the barrel', targets: [to('puff-amp', KNOB.DEPTH, 0, 1.4)] },
    { label: 'barrel', help: 'the ring of the barrel', targets: [to('barrel-amp', KNOB.DEPTH, 0, 2)] },
    {
      label: 'barrel length',
      help: 'a long barrel rings low, a short one high',
      targets: [to('barrel-band', KNOB.CUTOFF_HZ, 1500, 300)],
    },
    { label: 'thoop', help: 'the comic falling tone', targets: [to('tone-amp', KNOB.DEPTH, 0, 1)] },
  ],
  'gegga-splat': [
    { label: 'wetness', help: 'the slap of paint', targets: [to('slap-amp', KNOB.DEPTH, 0.3, 2)] },
    { label: 'crack', help: 'the shell breaking', targets: [to('crack-amp', KNOB.DEPTH, 0, 1.6)] },
    { label: 'droplets', help: 'paint spattering after it', targets: [to('drops-amp', KNOB.DEPTH, 0, 0.8)] },
    { label: 'blob', help: 'the low body of the hit', targets: [to('blob-amp', KNOB.DEPTH, 0, 1)] },
  ],
  'kiosk-bell': [
    {
      label: 'pitch',
      help: 'both notes together, a major third apart',
      targets: [
        ...['', '-beat', '-partial', '-high'].map(part => to(`ding${part}`, KNOB.FREQUENCY_HZ, 400, 1100)),
        ...['', '-beat', '-partial', '-high'].map(part => to(`dong${part}`, KNOB.FREQUENCY_HZ, 320, 880)),
      ],
    },
    {
      label: 'ring',
      help: 'how long the notes ring on',
      targets: [...both(CHIME, '-amp', KNOB.RELEASE_S, 0.4, 4), ...both(CHIME, '-beat-amp', KNOB.RELEASE_S, 0.4, 4)],
    },
    {
      label: 'shimmer',
      help: 'the bright partial above each note',
      targets: both(CHIME, '-partial-amp', KNOB.DEPTH, 0, 0.5),
    },
    { label: 'strike', help: 'the tap of the hammer', targets: both(CHIME, '-strike-amp', KNOB.DEPTH, 0, 0.8) },
    {
      label: 'gap',
      help: 'how long between ding and dong',
      targets: CHIME_ENVELOPES.map(env => to(`dong${env}`, KNOB.DELAY_S, 0.05, 0.5)),
    },
  ],
};

export const BOARDS = [
  { id: 'engine', name: 'Engine', what: 'Your car: a loop on revs and throttle', patch: engine },
  { id: 'siren', name: 'Siren', what: 'A police car chasing you', patch: siren },
  { id: 'no', name: 'No', what: 'Every refusal, one sound', patch: no },
  { id: 'click', name: 'Click', what: 'A menu button, a switch', patch: click },
  { id: 'crash', name: 'Crash', what: 'A crumple, a thump, metal and glass', patch: crash },
  { id: 'gegga-pop', name: 'Gegga pop', what: 'The paintball gun: a puff and a thoop', patch: geggaPop },
  { id: 'gegga-splat', name: 'Gegga splat', what: 'A paintball landing', patch: geggaSplat },
  { id: 'kiosk-bell', name: 'Kiosk bell', what: 'Money, a win, a bought korv', patch: kioskBell },
  { id: 'empty', name: 'Empty', what: 'Nothing yet: add modules', patch: empty },
].map(board => ({ ...board, macros: MACROS[board.id] ?? [] }));
