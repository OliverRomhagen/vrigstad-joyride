// The starting boards. First the game's own sounds (src/game/sim/sounds/library.ts), under the ids the game gives them,
// as the game plays them: tune one here and Copy it back. Then the drafts of sounds the game doesn't have yet, one
// patch per kind of sound, in #1092's format, to start from and tune by ear. Tuned by the sound designer toward the
// real thing with the modules there are: each draft's comment says what it is modelled on.
// Random hits come from noise: a low rumble through a hard shaper is a random on/off, wired into a gain's knob. A board isn't a finished sound: Play it, Mutate it, and Copy what you like into a PR.
import { SOUNDS } from '#game/sim/sounds/library';
import { BUS, FILTER, KIND, KNOB, NOISE, OUT, PRIORITY, WAVE } from './kinds.js';

const UI_MIX = { bus: BUS.UI, gainDb: -6, positional: false, maxVoices: 2, priority: PRIORITY.OWN_ACTION };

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
  mix: {
    bus: BUS.EFFECTS,
    gainDb: -6,
    positional: true,
    referenceM: 15,
    maxM: 400,
    maxVoices: 3,
    priority: PRIORITY.WARNING,
  },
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
  mix: {
    bus: BUS.EFFECTS,
    gainDb: -6,
    positional: true,
    referenceM: 10,
    maxM: 150,
    maxVoices: 4,
    priority: PRIORITY.REWARD,
  },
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
  mix: {
    bus: BUS.EFFECTS,
    gainDb: 0,
    positional: true,
    referenceM: 5,
    maxM: 60,
    maxVoices: 4,
    priority: PRIORITY.OWN_ACTION,
  },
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
  mix: {
    bus: BUS.EFFECTS,
    gainDb: -6,
    positional: true,
    referenceM: 5,
    maxM: 60,
    maxVoices: 6,
    priority: PRIORITY.WORLD,
  },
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
  mix: { bus: BUS.UI, gainDb: -6, positional: false, maxVoices: 2, priority: PRIORITY.REWARD },
};

// A forest at Slättsjön's edge: two birds and the leaves. Each bird sings a trill of chirps from two saws that start
// together and so stay in step: one sweeps the pitch down, the other jumps the chirp open as the sweep starts and lets
// it fade, so each chirp starts high and dies away. A phrase comes and goes at random (the fourth power of a slow
// rumble, clipped, so it sings now and then and is quiet between), and very slow drifts in its pitch and its trill's
// speed keep two phrases from sounding alike. A chaffinch-like trill and a great tit's slower "tee-tu", both falling.
// An echo later than a chirp is the trees around them, and a soft hiss of pines swells and settles under the birds.
const forest = {
  modules: {
    // bird a: a high, falling trill
    'a-tone': { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 3800 },
    'a-sweep': { kind: KIND.LFO, wave: WAVE.SAW, rateHz: 11, depth: -700 },
    'a-pulse': { kind: KIND.LFO, wave: WAVE.SAW, rateHz: 11, depth: -0.5 },
    'a-rate': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.07, depth: 2 },
    'a-drift': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.043, depth: 150 },
    'a-chirp': { kind: KIND.GAIN, gain: 0.5 },
    'a-clock': { kind: KIND.NOISE, colour: NOISE.BROWN },
    'a-clock-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 10, q: 0.71 },
    // a gain stops at 4, so the quiet rumble takes two to reach the clip
    'a-drive': { kind: KIND.GAIN, gain: 4 },
    'a-boost': { kind: KIND.GAIN, gain: 3 },
    // a shaper at drive 0 clips at ±1; a gain fed its own signal into its gain squares it, twice is the fourth power
    'a-clip': { kind: KIND.SHAPER, drive: 0 },
    'a-sq': { kind: KIND.GAIN, gain: 0 },
    'a-fourth': { kind: KIND.GAIN, gain: 0 },
    'a-phrase': { kind: KIND.GAIN, gain: 0 },
    'a-level': { kind: KIND.GAIN, gain: 0.5 },
    // bird b: a lower call that rises, slower
    'b-tone': { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 3800 },
    'b-sweep': { kind: KIND.LFO, wave: WAVE.SAW, rateHz: 4.5, depth: -900 },
    'b-pulse': { kind: KIND.LFO, wave: WAVE.SAW, rateHz: 4.5, depth: -0.5 },
    'b-drift': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.031, depth: 200 },
    'b-chirp': { kind: KIND.GAIN, gain: 0.5 },
    'b-clock': { kind: KIND.NOISE, colour: NOISE.BROWN },
    'b-clock-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 10, q: 0.71 },
    'b-drive': { kind: KIND.GAIN, gain: 4 },
    'b-boost': { kind: KIND.GAIN, gain: 3 },
    'b-clip': { kind: KIND.SHAPER, drive: 0 },
    'b-sq': { kind: KIND.GAIN, gain: 0 },
    'b-fourth': { kind: KIND.GAIN, gain: 0 },
    'b-phrase': { kind: KIND.GAIN, gain: 0 },
    'b-level': { kind: KIND.GAIN, gain: 0.5 },
    // the trees: an echo off the trunks, later than a chirp so it is room, not a comb on the tone
    canopy: { kind: KIND.DELAY, timeS: 0.13, feedback: 0.15, mix: 0.25 },
    // the pines: a soft hiss under the birds that swells, at a pace that wanders
    leaves: { kind: KIND.NOISE, colour: NOISE.PINK },
    'leaves-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1200, q: 0.4 },
    'leaves-gust': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.11, depth: 0.02 },
    'leaves-wander': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.023, depth: 0.06 },
    'leaves-level': { kind: KIND.GAIN, gain: 0.035 },
  },
  wires: [
    { from: 'a-sweep', to: 'a-tone', knob: KNOB.FREQUENCY_HZ },
    { from: 'a-drift', to: 'a-tone', knob: KNOB.DETUNE_CENTS },
    { from: 'a-rate', to: 'a-sweep', knob: KNOB.RATE_HZ },
    { from: 'a-rate', to: 'a-pulse', knob: KNOB.RATE_HZ },
    { from: 'a-tone', to: 'a-chirp' },
    { from: 'a-pulse', to: 'a-chirp', knob: KNOB.GAIN },
    { from: 'a-clock', to: 'a-clock-low' },
    { from: 'a-clock-low', to: 'a-drive' },
    { from: 'a-drive', to: 'a-boost' },
    { from: 'a-boost', to: 'a-clip' },
    { from: 'a-clip', to: 'a-sq' },
    { from: 'a-clip', to: 'a-sq', knob: KNOB.GAIN },
    { from: 'a-sq', to: 'a-fourth' },
    { from: 'a-sq', to: 'a-fourth', knob: KNOB.GAIN },
    { from: 'a-fourth', to: 'a-phrase', knob: KNOB.GAIN },
    { from: 'a-chirp', to: 'a-phrase' },
    { from: 'a-phrase', to: 'a-level' },
    { from: 'a-level', to: 'canopy' },
    { from: 'b-sweep', to: 'b-tone', knob: KNOB.FREQUENCY_HZ },
    { from: 'b-drift', to: 'b-tone', knob: KNOB.DETUNE_CENTS },
    { from: 'b-tone', to: 'b-chirp' },
    { from: 'b-pulse', to: 'b-chirp', knob: KNOB.GAIN },
    { from: 'b-clock', to: 'b-clock-low' },
    { from: 'b-clock-low', to: 'b-drive' },
    { from: 'b-drive', to: 'b-boost' },
    { from: 'b-boost', to: 'b-clip' },
    { from: 'b-clip', to: 'b-sq' },
    { from: 'b-clip', to: 'b-sq', knob: KNOB.GAIN },
    { from: 'b-sq', to: 'b-fourth' },
    { from: 'b-sq', to: 'b-fourth', knob: KNOB.GAIN },
    { from: 'b-fourth', to: 'b-phrase', knob: KNOB.GAIN },
    { from: 'b-chirp', to: 'b-phrase' },
    { from: 'b-phrase', to: 'b-level' },
    { from: 'b-level', to: 'canopy' },
    { from: 'canopy', to: OUT },
    { from: 'leaves', to: 'leaves-band' },
    { from: 'leaves-band', to: 'leaves-level' },
    { from: 'leaves-gust', to: 'leaves-level', knob: KNOB.GAIN },
    { from: 'leaves-wander', to: 'leaves-gust', knob: KNOB.RATE_HZ },
    { from: 'leaves-level', to: OUT },
  ],
  isLoop: true,
  mix: {
    bus: BUS.AMBIENCE,
    gainDb: -6,
    positional: true,
    referenceM: 20,
    maxM: 200,
    maxVoices: 2,
    priority: PRIORITY.AMBIENT,
  },
};

// Slättsjön's shore on a calm day: a lake laps, it doesn't break. A swell of brown noise, in a band a phone can play,
// rises and falls every eight seconds or so, its pace wandering; laps come at random (a slow rumble, driven into a soft
// on and off); and now and then a drop rings high and narrow, from the fourth power of a quicker rumble.
const lake = {
  modules: {
    swell: { kind: KIND.NOISE, colour: NOISE.BROWN },
    'swell-low': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 250, q: 0.7 },
    'swell-lfo': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.12, depth: 0.35 },
    'swell-wander': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.031, depth: 0.04 },
    'swell-level': { kind: KIND.GAIN, gain: 0.5 },
    lap: { kind: KIND.NOISE, colour: NOISE.PINK },
    'lap-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 700, q: 0.8 },
    'lap-clock': { kind: KIND.NOISE, colour: NOISE.BROWN },
    'lap-clock-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 10, q: 0.71 },
    'lap-drive': { kind: KIND.GAIN, gain: 4 },
    'lap-boost': { kind: KIND.GAIN, gain: 2 },
    'lap-clip': { kind: KIND.SHAPER, drive: 0 },
    'lap-depth': { kind: KIND.GAIN, gain: 0.5 },
    'lap-gate': { kind: KIND.GAIN, gain: 0.5 },
    'lap-level': { kind: KIND.GAIN, gain: 0.6 },
    glint: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'glint-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2600, q: 15 },
    'glint-clock': { kind: KIND.NOISE, colour: NOISE.PINK },
    'glint-clock-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 12, q: 0.71 },
    'glint-drive': { kind: KIND.GAIN, gain: 2 },
    'glint-clip': { kind: KIND.SHAPER, drive: 0 },
    'glint-sq': { kind: KIND.GAIN, gain: 0 },
    'glint-fourth': { kind: KIND.GAIN, gain: 0 },
    'glint-gate': { kind: KIND.GAIN, gain: 0 },
    'glint-level': { kind: KIND.GAIN, gain: 2 },
  },
  wires: [
    { from: 'swell', to: 'swell-low' },
    { from: 'swell-low', to: 'swell-level' },
    { from: 'swell-lfo', to: 'swell-level', knob: KNOB.GAIN },
    { from: 'swell-wander', to: 'swell-lfo', knob: KNOB.RATE_HZ },
    { from: 'swell-level', to: OUT },
    { from: 'lap-clock', to: 'lap-clock-low' },
    { from: 'lap-clock-low', to: 'lap-drive' },
    { from: 'lap-drive', to: 'lap-boost' },
    { from: 'lap-boost', to: 'lap-clip' },
    { from: 'lap-clip', to: 'lap-depth' },
    { from: 'lap-depth', to: 'lap-gate', knob: KNOB.GAIN },
    { from: 'lap', to: 'lap-band' },
    { from: 'lap-band', to: 'lap-gate' },
    { from: 'lap-gate', to: 'lap-level' },
    { from: 'lap-level', to: OUT },
    { from: 'glint-clock', to: 'glint-clock-low' },
    { from: 'glint-clock-low', to: 'glint-drive' },
    { from: 'glint-drive', to: 'glint-clip' },
    { from: 'glint-clip', to: 'glint-sq' },
    { from: 'glint-clip', to: 'glint-sq', knob: KNOB.GAIN },
    { from: 'glint-sq', to: 'glint-fourth' },
    { from: 'glint-sq', to: 'glint-fourth', knob: KNOB.GAIN },
    { from: 'glint-fourth', to: 'glint-gate', knob: KNOB.GAIN },
    { from: 'glint', to: 'glint-band' },
    { from: 'glint-band', to: 'glint-gate' },
    { from: 'glint-gate', to: 'glint-level' },
    { from: 'glint-level', to: OUT },
  ],
  isLoop: true,
  mix: {
    bus: BUS.AMBIENCE,
    gainDb: -6,
    positional: true,
    referenceM: 10,
    maxM: 120,
    maxVoices: 2,
    priority: PRIORITY.AMBIENT,
  },
};

const empty = { modules: {}, wires: [], isLoop: false, mix: UI_MIX };

// ---------- each rack board's Simple controls, written into its patch below ----------
// A control is a plain-language slider that moves one or more knobs together, each between two values, as Logic's
// Smart Controls do. Its place is read back from its first knob, so Simple and the board always agree. They are the
// patch's own `controls`, so they are saved and copied with it; a group is a name of the sound's own, and Simple shows
// its controls together under it, in the order the groups first appear.
const to = (module, knob, from, end) => ({ module, knob, from, to: end });
const both = (prefixes, part, knob, from, end) => prefixes.map(p => to(`${p}${part}`, knob, from, end));
const CHIME = ['ding', 'dong'];
const CHIME_ENVELOPES = ['-amp', '-beat-amp', '-partial-amp', '-high-amp', '-strike-amp'];

const CONTROLS = {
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
  'crash-draft': [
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
  forest: [
    {
      label: 'birds',
      help: 'how loud the birds sing',
      targets: [to('a-level', KNOB.GAIN, 0, 1), to('b-level', KNOB.GAIN, 0, 1)],
    },
    {
      label: 'chatter',
      help: 'how often they sing: low is a bird now and then, high is a dawn chorus',
      targets: [to('a-boost', KNOB.GAIN, 2, 4), to('b-boost', KNOB.GAIN, 2, 4)],
    },
    {
      label: 'pitch',
      help: 'small birds sing high, bigger ones lower',
      targets: [to('a-tone', KNOB.FREQUENCY_HZ, 2500, 5100), to('b-tone', KNOB.FREQUENCY_HZ, 2500, 5100)],
    },
    {
      label: 'trill speed',
      help: 'how quick the chirps in a trill come',
      targets: [to('a-sweep', KNOB.RATE_HZ, 6, 16), to('a-pulse', KNOB.RATE_HZ, 6, 16)],
    },
    { label: 'trees', help: 'the echo off the trunks around them', targets: [to('canopy', KNOB.MIX, 0, 0.5)] },
    {
      label: 'leaves',
      help: 'the hiss of the pines in the wind',
      targets: [to('leaves-level', KNOB.GAIN, 0, 0.07), to('leaves-gust', KNOB.DEPTH, 0, 0.04)],
    },
  ],
  lake: [
    {
      label: 'swell',
      help: 'how far the water rises and falls',
      targets: [to('swell-lfo', KNOB.DEPTH, 0, 0.5)],
    },
    {
      label: 'wave pace',
      help: 'how often the swell comes: slow is a calm lake, quick a windy one',
      targets: [to('swell-lfo', KNOB.RATE_HZ, 0.06, 0.4)],
    },
    { label: 'lapping', help: 'the water lapping at the shore', targets: [to('lap-level', KNOB.GAIN, 0, 1.2)] },
    {
      label: 'brightness',
      help: 'dull is far off or a soft shore, bright is close on stones',
      targets: [to('lap-band', KNOB.CUTOFF_HZ, 300, 1600)],
    },
    { label: 'drops', help: 'small drops and ripples glinting', targets: [to('glint-level', KNOB.GAIN, 0, 4)] },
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

/** the game's own sounds, each under its id in the game */
const GAME_BOARDS = Object.entries(SOUNDS).map(([id, patch]) => ({
  id,
  name: id,
  what: `The game’s own ${patch.isLoop ? 'loop' : 'one-shot'}, as it plays in the game`,
  patch,
  isGame: true,
}));

/** the drafts: sounds the game doesn't have yet */
const DRAFT_BOARDS = [
  { id: 'siren', name: 'Siren', what: 'A police car chasing you', patch: siren },
  { id: 'no', name: 'No', what: 'Every refusal, one sound', patch: no },
  { id: 'crash-draft', name: 'Crash (draft)', what: 'A crumple, a thump, metal and glass', patch: crash },
  { id: 'gegga-pop', name: 'Gegga pop', what: 'The paintball gun: a puff and a thoop', patch: geggaPop },
  { id: 'gegga-splat', name: 'Gegga splat', what: 'A paintball landing', patch: geggaSplat },
  { id: 'kiosk-bell', name: 'Kiosk bell', what: 'Money, a win, a bought korv', patch: kioskBell },
  { id: 'forest', name: 'Forest', what: 'Birds and leaves: ambience by the trees', patch: forest },
  { id: 'lake', name: 'Lake', what: 'Water lapping at the shore', patch: lake },
  { id: 'empty', name: 'Empty', what: 'Nothing yet: add modules', patch: empty },
].map(board => (CONTROLS[board.id] ? { ...board, patch: { ...board.patch, controls: CONTROLS[board.id] } } : board));

export const BOARDS = [...GAME_BOARDS, ...DRAFT_BOARDS];
