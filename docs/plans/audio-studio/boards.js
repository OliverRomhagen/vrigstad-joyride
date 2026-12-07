// The starting boards: one patch per kind of sound, in #1092's format, to start from and tune by ear. Tuned by the
// sound designer toward the real thing with the modules there are: each board's comment says what it is modelled on.
// Random hits come from noise: a low rumble through a hard shaper is a random on/off, wired into a gain's knob. A board isn't a finished sound: Play it, Mutate it, and Copy what you like into a PR.
import { BUS, CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, OUT, WAVE } from './kinds.js';

const UI_MIX = { bus: BUS.UI, gainDb: -6, positional: false, maxVoices: 2, priority: 5 };

// A four-stroke four-cylinder fires twice a revolution, so its firing frequency is rpm / 30: 800 to 6000 rpm is 27 to
// 200 Hz. The tone sits on that and its harmonics, phase-locked as cylinders are (no detuned beating); pink noise
// chopped at the firing rate is the combustion; two fixed exhaust resonances let the harmonics sweep through them as
// the revs climb; a slow uneven pulse at half the firing rate is the lope, and damage deepens it into a misfire.
// No two firings are alike: slow noise nudges the pitch by about half a hertz (2 % at idle, next to nothing flat out,
// as a real engine settles at high revs) and the loudness by a few percent, and faster noise varies each chuff. A short
// delay feeding back on itself is the exhaust pipe's ring, a comb that gives the tone its car; grit comes in with the
// throttle, for the bite under load. Lifting off at high revs crackles: noise let through in short random bursts,
// about ten a second, by the eighth power of a low rumble (only its rare peaks stand above nothing), only while the
// throttle is closed and the revs high, and played down the pipe.
// Size breaks the phase-lock on purpose: a copy 10 cents sharp beats slowly against the tone, which no four-cylinder
// does but sounds bigger. The chest lifts a broad band around 190 Hz (about 100 to 350) with the throttle: the lowest
// band a phone speaker still plays, above the sub, which a phone can't.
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
    'throttle-chest': {
      kind: KIND.INPUT,
      input: GAME_INPUT.THROTTLE,
      toMin: 0.15,
      toMax: 0.45,
      curve: CURVE.LINEAR,
      smoothS: 0.08,
    },
    'throttle-grit': {
      kind: KIND.INPUT,
      input: GAME_INPUT.THROTTLE,
      toMin: 0,
      toMax: 0.5,
      curve: CURVE.LINEAR,
      smoothS: 0.08,
    },
    // the crackle's two gates: open with the throttle shut, and with the revs up
    lift: {
      kind: KIND.INPUT,
      input: GAME_INPUT.THROTTLE,
      toMin: 1,
      toMax: 0.01,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.15,
    },
    'overrun-revs': {
      kind: KIND.INPUT,
      input: GAME_INPUT.REVS,
      toMin: 0.02,
      toMax: 1,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.1,
    },
    jitter: { kind: KIND.NOISE, colour: NOISE.PINK },
    'jitter-slow': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 10, q: 0.71 },
    'jitter-hz': { kind: KIND.GAIN, gain: 2.5 },
    'jitter-swell': { kind: KIND.GAIN, gain: 0.375 },
    'jitter-fast': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 80, q: 0.71 },
    'fire-jitter': { kind: KIND.GAIN, gain: 1 },
    'saw-a': { kind: KIND.OSCILLATOR, wave: WAVE.SAW },
    'fire-level': { kind: KIND.GAIN, gain: 0.3 },
    'saw-b': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, ratio: 2 },
    h2: { kind: KIND.GAIN, gain: 0.3 },
    // size: a copy of the firing and octave tones 10 cents sharp, beating slowly against them as two engines would
    'unison-a': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, detuneCents: 10 },
    'unison-a-level': { kind: KIND.GAIN, gain: 0.15 },
    'unison-b': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, ratio: 2, detuneCents: 10 },
    'unison-b-level': { kind: KIND.GAIN, gain: 0.15 },
    sub: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, ratio: 0.5 },
    'sub-level': { kind: KIND.GAIN, gain: 0.4 },
    body: { kind: KIND.GAIN, gain: 1 },
    lope: { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 13.5, depth: 0.12 },
    load: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 400, q: 1.5 },
    pull: { kind: KIND.GAIN, gain: 0.6 },
    // the chest: the lowest band a phone speaker still plays, above the sub, louder as the throttle opens
    chest: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 190, q: 0.8 },
    'chest-level': { kind: KIND.GAIN, gain: 0 },
    pipe: { kind: KIND.DELAY, timeS: 0.006, feedback: 0.45, mix: 0.4 },
    grit: { kind: KIND.SHAPER, drive: 0.3 },
    'grit-level': { kind: KIND.GAIN, gain: 0 },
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
    pops: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'pop-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1800, q: 0.9 },
    'pop-clock': { kind: KIND.NOISE, colour: NOISE.PINK },
    'pop-clock-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 60, q: 0.7 },
    'pop-drive': { kind: KIND.GAIN, gain: 3 },
    // a shaper at drive 0 is a hard clip at ±1: it caps the powers below at 1, so a rare loud peak can't open the gate
    // to hundreds of times
    'pop-clip': { kind: KIND.SHAPER, drive: 0 },
    // a gain fed its own signal into its gain squares it; three times is the eighth power
    'pop-sq': { kind: KIND.GAIN, gain: 0 },
    'pop-fourth': { kind: KIND.GAIN, gain: 0 },
    'pop-peaks': { kind: KIND.GAIN, gain: 0 },
    'pop-gate': { kind: KIND.GAIN, gain: 0 },
    overrun: { kind: KIND.GAIN, gain: 0 },
    'overrun-high': { kind: KIND.GAIN, gain: 0 },
    'crackle-level': { kind: KIND.GAIN, gain: 2 },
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
    { from: 'revs', to: 'unison-a', knob: KNOB.FREQUENCY_HZ },
    { from: 'revs', to: 'unison-b', knob: KNOB.FREQUENCY_HZ },
    { from: 'jitter-hz', to: 'unison-a', knob: KNOB.FREQUENCY_HZ },
    { from: 'jitter-hz', to: 'unison-b', knob: KNOB.FREQUENCY_HZ },
    { from: 'unison-a', to: 'unison-a-level' },
    { from: 'unison-b', to: 'unison-b-level' },
    { from: 'unison-a-level', to: 'body' },
    { from: 'unison-b-level', to: 'body' },
    { from: 'lope-rate', to: 'lope', knob: KNOB.RATE_HZ },
    { from: 'damage', to: 'lope', knob: KNOB.DEPTH },
    { from: 'lope', to: 'body', knob: KNOB.GAIN },
    { from: 'jitter', to: 'jitter-slow' },
    { from: 'jitter-slow', to: 'jitter-hz' },
    { from: 'jitter-hz', to: 'saw-a', knob: KNOB.FREQUENCY_HZ },
    { from: 'jitter-hz', to: 'saw-b', knob: KNOB.FREQUENCY_HZ },
    { from: 'jitter-hz', to: 'sub', knob: KNOB.FREQUENCY_HZ },
    { from: 'jitter-slow', to: 'jitter-swell' },
    { from: 'jitter-swell', to: 'body', knob: KNOB.GAIN },
    { from: 'jitter', to: 'jitter-fast' },
    { from: 'jitter-fast', to: 'fire-jitter' },
    { from: 'fire-jitter', to: 'chop', knob: KNOB.GAIN },
    { from: 'body', to: 'load' },
    { from: 'throttle', to: 'load', knob: KNOB.CUTOFF_HZ },
    { from: 'load', to: 'pull' },
    { from: 'throttle-pull', to: 'pull', knob: KNOB.GAIN },
    { from: 'pull', to: 'pipe' },
    { from: 'pull', to: 'chest' },
    { from: 'chest', to: 'chest-level' },
    { from: 'throttle-chest', to: 'chest-level', knob: KNOB.GAIN },
    { from: 'chest-level', to: 'pipe' },
    { from: 'pipe', to: 'master' },
    { from: 'pipe', to: 'boom' },
    { from: 'boom', to: 'boom-level' },
    { from: 'boom-level', to: 'master' },
    { from: 'pipe', to: 'rasp' },
    { from: 'rasp', to: 'rasp-level' },
    { from: 'rasp-level', to: 'master' },
    // grit on the engine's body only, before the pipe: a shaper lifts quiet sounds, so the crackle stays out of it
    { from: 'pull', to: 'grit' },
    { from: 'grit', to: 'grit-level' },
    { from: 'throttle-grit', to: 'grit-level', knob: KNOB.GAIN },
    { from: 'grit-level', to: 'pipe' },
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
    { from: 'pops', to: 'pop-band' },
    { from: 'pop-band', to: 'pop-gate' },
    { from: 'pop-clock', to: 'pop-clock-band' },
    { from: 'pop-clock-band', to: 'pop-drive' },
    { from: 'pop-drive', to: 'pop-clip' },
    { from: 'pop-clip', to: 'pop-sq' },
    { from: 'pop-clip', to: 'pop-sq', knob: KNOB.GAIN },
    { from: 'pop-sq', to: 'pop-fourth' },
    { from: 'pop-sq', to: 'pop-fourth', knob: KNOB.GAIN },
    { from: 'pop-fourth', to: 'pop-peaks' },
    { from: 'pop-fourth', to: 'pop-peaks', knob: KNOB.GAIN },
    { from: 'pop-peaks', to: 'pop-gate', knob: KNOB.GAIN },
    { from: 'pop-gate', to: 'overrun' },
    { from: 'lift', to: 'overrun', knob: KNOB.GAIN },
    { from: 'overrun', to: 'overrun-high' },
    { from: 'overrun-revs', to: 'overrun-high', knob: KNOB.GAIN },
    { from: 'overrun-high', to: 'crackle-level' },
    { from: 'crackle-level', to: 'pipe' },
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
// then glass breaking 50 to 150 ms later. The crumple and the glass are gated on and off at random (a brown rumble
// through a hard shaper), each by its own noise so they don't hit together; the metal is a short strike ringing in two
// combs at times that don't divide into each other, so it rings like a panel, not a string; a little grit on the thump
// gives it harmonics a phone can play.
const crash = {
  modules: {
    burst: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'burst-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2500, q: 0.7 },
    crunch: { kind: KIND.GAIN, gain: 0.5 },
    'crunch-rand-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 46, q: 0.71 },
    'crunch-rand': { kind: KIND.SHAPER, drive: 1 },
    'crunch-rand-depth': { kind: KIND.GAIN, gain: 0.5 },
    'burst-level': { kind: KIND.GAIN, gain: 0 },
    'burst-amp': { kind: KIND.ENVELOPE, attackS: 0.002, holdS: 0.06, releaseS: 0.35, depth: 1 },
    thump: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 40 },
    'thump-drop': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.08, depth: 70 },
    // before the envelope: after it, the shaper would lift the quiet tail
    'thump-grit': { kind: KIND.SHAPER, drive: 0.04 },
    'thump-level': { kind: KIND.GAIN, gain: 0 },
    'thump-amp': { kind: KIND.ENVELOPE, attackS: 0.002, holdS: 0.03, releaseS: 0.3, depth: 0.9 },
    rumble: { kind: KIND.NOISE, colour: NOISE.BROWN },
    'rumble-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 400, q: 0.71 },
    'rumble-level': { kind: KIND.GAIN, gain: 0 },
    'rumble-amp': { kind: KIND.ENVELOPE, attackS: 0.005, holdS: 0.05, releaseS: 0.6, depth: 1 },
    metal: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'metal-a': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 420, q: 4 },
    'metal-b': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1130, q: 4 },
    'metal-c': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2870, q: 4 },
    'metal-level': { kind: KIND.GAIN, gain: 0 },
    'metal-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: 0.08, depth: 0.8 },
    'metal-comb-a': { kind: KIND.DELAY, timeS: 0.0031, feedback: 0.93, mix: 0.7 },
    'metal-comb-b': { kind: KIND.DELAY, timeS: 0.0053, feedback: 0.85, mix: 0.5 },
    glass: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'glass-ring': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 6500, q: 12 },
    'glass-ring-2': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 4200, q: 10 },
    'glass-gate': { kind: KIND.GAIN, gain: 0.5 },
    shards: { kind: KIND.NOISE, colour: NOISE.BROWN },
    'glass-rand-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 25, q: 0.71 },
    'glass-rand': { kind: KIND.SHAPER, drive: 1 },
    'glass-rand-depth': { kind: KIND.GAIN, gain: 0.5 },
    'glass-level': { kind: KIND.GAIN, gain: 0 },
    'glass-amp': { kind: KIND.ENVELOPE, delayS: 0.12, attackS: 0.002, holdS: 0.05, releaseS: 0.5, depth: 1.5 },
  },
  wires: [
    { from: 'burst', to: 'burst-band' },
    { from: 'burst-band', to: 'crunch' },
    { from: 'rumble', to: 'crunch-rand-low' },
    { from: 'crunch-rand-low', to: 'crunch-rand' },
    { from: 'crunch-rand', to: 'crunch-rand-depth' },
    { from: 'crunch-rand-depth', to: 'crunch', knob: KNOB.GAIN },
    { from: 'crunch', to: 'burst-level' },
    { from: 'burst-amp', to: 'burst-level', knob: KNOB.GAIN },
    { from: 'burst-level', to: OUT },
    { from: 'thump-drop', to: 'thump', knob: KNOB.FREQUENCY_HZ },
    { from: 'thump', to: 'thump-grit' },
    { from: 'thump-grit', to: 'thump-level' },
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
    { from: 'metal-level', to: 'metal-comb-a' },
    { from: 'metal-comb-a', to: 'metal-comb-b' },
    { from: 'metal-comb-b', to: OUT },
    { from: 'glass', to: 'glass-ring' },
    { from: 'glass', to: 'glass-ring-2' },
    { from: 'glass-ring', to: 'glass-gate' },
    { from: 'glass-ring-2', to: 'glass-gate' },
    { from: 'shards', to: 'glass-rand-low' },
    { from: 'glass-rand-low', to: 'glass-rand' },
    { from: 'glass-rand', to: 'glass-rand-depth' },
    { from: 'glass-rand-depth', to: 'glass-gate', knob: KNOB.GAIN },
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

// The paintball gun: a puff of air out of a barrel that rings, and a quieter comic thoop under it. The bolt closes the
// barrel's back as it fires, so it rings as a short tube, a few hundred hertz for 0.3 m: a short comb. A comb rings at
// every multiple of its note, where a tube closed at one end has only the odd ones (that would need negative feedback).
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
    'barrel-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 600, q: 4 },
    'barrel-level': { kind: KIND.GAIN, gain: 0 },
    'barrel-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.08, depth: 0.6 },
    'barrel-ring': { kind: KIND.DELAY, timeS: 0.004, feedback: 0.6, mix: 0.5 },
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
    { from: 'barrel-level', to: 'barrel-ring' },
    { from: 'barrel-ring', to: OUT },
  ],
  isLoop: false,
  variation: [{ module: 'tone', knob: KNOB.FREQUENCY_HZ, share: 0.1 }],
  mix: { bus: BUS.EFFECTS, gainDb: 0, positional: true, referenceM: 5, maxM: 60, maxVoices: 4, priority: 5 },
};

// A paintball landing: the shell cracks, a wet slap goes dull, a low blob, and droplets after it, landing at random
// for a third of a second.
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
    'drops-gate': { kind: KIND.GAIN, gain: 0.5 },
    // brown, not the spray's white: white noise this low is too quiet to drive the shaper to a clean on and off
    drip: { kind: KIND.NOISE, colour: NOISE.BROWN },
    'drops-rand-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 25, q: 0.71 },
    'drops-rand': { kind: KIND.SHAPER, drive: 1 },
    'drops-rand-depth': { kind: KIND.GAIN, gain: 0.5 },
    'drops-level': { kind: KIND.GAIN, gain: 0 },
    'drops-amp': { kind: KIND.ENVELOPE, delayS: 0.05, attackS: 0.002, releaseS: 0.3, depth: 0.3 },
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
    { from: 'drip', to: 'drops-rand-low' },
    { from: 'drops-rand-low', to: 'drops-rand' },
    { from: 'drops-rand', to: 'drops-rand-depth' },
    { from: 'drops-rand-depth', to: 'drops-gate', knob: KNOB.GAIN },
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
  [`${prefix}-amp`]: { kind: KIND.ENVELOPE, delayS, attackS: 0.002, releaseS: 1.8, depth: 0.45 },
  [`${prefix}-beat`]: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: hz, detuneCents: 3 },
  [`${prefix}-beat-level`]: { kind: KIND.GAIN, gain: 0 },
  // quiet against the note, so the beat shimmers (about 3.5 dB) rather than swinging like a wah
  [`${prefix}-beat-amp`]: { kind: KIND.ENVELOPE, delayS, attackS: 0.002, releaseS: 1.8, depth: 0.08 },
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
// Smart Controls do. Its place is read back from its first knob, so Simple and the board always agree.
const to = (module, knob, from, end) => ({ module, knob, from, to: end });
const both = (prefixes, part, knob, from, end) => prefixes.map(p => to(`${p}${part}`, knob, from, end));
const CHIME = ['ding', 'dong'];
const CHIME_ENVELOPES = ['-amp', '-beat-amp', '-partial-amp', '-high-amp', '-strike-amp'];

/** the sections a board's Simple controls fall into, in this order, when it has too many for one list */
export const MACRO_GROUP = { RUNNING: 'running', BODY: 'body', EXHAUST: 'exhaust', NOISE: 'noise' };

const MACROS = {
  engine: [
    {
      label: 'idle pitch',
      group: MACRO_GROUP.RUNNING,
      help: 'the firing rate at idle: low is a big engine',
      targets: [to('revs', KNOB.TO_MIN, 18, 45)],
    },
    {
      label: 'top pitch',
      group: MACRO_GROUP.RUNNING,
      help: 'the firing rate flat out: an EPA tops out near 90 Hz, a Volvo near 250',
      targets: [to('revs', KNOB.TO_MAX, 80, 300)],
    },
    {
      label: 'brightness',
      group: MACRO_GROUP.BODY,
      help: 'how far the throttle opens the sound',
      targets: [to('throttle', KNOB.TO_MAX, 700, 4000)],
    },
    {
      label: 'roughness',
      group: MACRO_GROUP.RUNNING,
      help: 'how unevenly it runs, before any damage',
      targets: [to('damage', KNOB.TO_MIN, 0, 0.45)],
    },
    {
      label: 'exhaust boom',
      group: MACRO_GROUP.EXHAUST,
      help: 'the low resonance of the exhaust',
      targets: [to('boom-level', KNOB.GAIN, 0, 2)],
    },
    {
      label: 'rasp',
      group: MACRO_GROUP.EXHAUST,
      help: 'the exhaust’s higher, buzzing resonance',
      targets: [to('rasp-level', KNOB.GAIN, 0, 1.2)],
    },
    {
      label: 'combustion',
      group: MACRO_GROUP.NOISE,
      help: 'the chuff of the explosions, louder with throttle',
      targets: [to('throttle-noise', KNOB.TO_MIN, 0, 0.15), to('throttle-noise', KNOB.TO_MAX, 0, 0.8)],
    },
    {
      label: 'wind',
      group: MACRO_GROUP.NOISE,
      help: 'wind and tyres at speed',
      targets: [to('speed', KNOB.TO_MAX, 0, 0.8)],
    },
    {
      label: 'wobble',
      group: MACRO_GROUP.RUNNING,
      help: 'how unsteady the pitch and loudness are, most at idle: 0 is a machine',
      targets: [to('jitter-hz', KNOB.GAIN, 0, 4), to('jitter-swell', KNOB.GAIN, 0, 0.6)],
    },
    {
      label: 'exhaust pipe',
      group: MACRO_GROUP.EXHAUST,
      help: 'the ring of the pipe, which makes it a car',
      targets: [to('pipe', KNOB.MIX, 0, 0.8)],
    },
    {
      label: 'grit',
      group: MACRO_GROUP.BODY,
      help: 'the bite under load, louder with throttle',
      targets: [to('throttle-grit', KNOB.TO_MAX, 0, 1.2)],
    },
    {
      label: 'size',
      group: MACRO_GROUP.BODY,
      help: 'a second engine a hair out of tune beside the first: 0 is one clean engine',
      targets: [to('unison-a-level', KNOB.GAIN, 0, 0.3), to('unison-b-level', KNOB.GAIN, 0, 0.3)],
    },
    {
      label: 'chest',
      group: MACRO_GROUP.BODY,
      help: 'the low-mid weight a phone can still play, more with throttle',
      targets: [to('throttle-chest', KNOB.TO_MIN, 0, 0.3), to('throttle-chest', KNOB.TO_MAX, 0, 0.9)],
    },
    {
      label: 'crackle',
      group: MACRO_GROUP.EXHAUST,
      help: 'the pops when you lift off at high revs',
      targets: [to('crackle-level', KNOB.GAIN, 0, 6)],
    },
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
      targets: [to('burst-amp', KNOB.DEPTH, 0.2, 1.6), to('crunch-rand-low', KNOB.CUTOFF_HZ, 15, 70)],
    },
    { label: 'metal', help: 'panels ringing', targets: [to('metal-amp', KNOB.DEPTH, 0, 2.5)] },
    { label: 'glass', help: 'windows breaking', targets: [to('glass-amp', KNOB.DEPTH, 0, 3)] },
    { label: 'glass delay', help: 'how long before the glass goes', targets: [to('glass-amp', KNOB.DELAY_S, 0, 0.4)] },
  ],
  'gegga-pop': [
    { label: 'air', help: 'the puff out of the barrel', targets: [to('puff-amp', KNOB.DEPTH, 0, 1.4)] },
    { label: 'barrel', help: 'the ring of the barrel', targets: [to('barrel-amp', KNOB.DEPTH, 0, 2)] },
    {
      label: 'barrel length',
      help: 'a long barrel rings low, a short one high',
      targets: [to('barrel-band', KNOB.CUTOFF_HZ, 1500, 300), to('barrel-ring', KNOB.TIME_S, 0.003, 0.0043)],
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
