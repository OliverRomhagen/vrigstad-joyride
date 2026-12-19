// The kiosk's steel roller shutter (#1521, shutter-sound.ts): rolled down over the hatch at closing, in 1.2 s, and up
// into its box in 5 s. Shaped by the sound designer from first guesses; to be tuned by ear. A rattle of thin sheet steel
// in its guides and a landing on the counter, never the flat tyre's 140 Hz flap or a knocked fence's fast stutter.
import { SHUTTER_DOWN_S, SHUTTER_UP_S } from '#game/cast/kiosk-keeper';
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, type Mix, OUT, PRIORITY } from './patch';

/** Both rolls, at the hatch: a sound of the world heard near the kiosk, one roll at a time. */
const SHUTTER_MIX: Omit<Mix, 'gainDb'> = {
  bus: BUS.EFFECTS,
  positional: true,
  referenceM: 4,
  maxM: 50,
  maxVoices: 1,
  cooldownS: 1,
  priority: PRIORITY.WORLD,
};

/** The roll down's modules, by the name `sound set` types. */
const DOWN = {
  STEEL: 'steel',
  CATCH_BAND: 'catch-band',
  CATCH_LEVEL: 'catch-level',
  CATCH_AMP: 'catch-amp',
  RATTLE_BAND: 'rattle-band',
  RATTLE_SWING: 'rattle-swing',
  RATTLE: 'rattle',
  RATTLE_FASTER: 'rattle-faster',
  SHEET: 'sheet',
  RATTLE_LEVEL: 'rattle-level',
  RATTLE_AMP: 'rattle-amp',
  THUD: 'thud',
  LANDING_BAND: 'landing-band',
  LANDING_LEVEL: 'landing-level',
  LANDING_AMP: 'landing-amp',
  STACK_BAND: 'stack-band',
  STACK_LEVEL: 'stack-level',
  STACK_AMP: 'stack-amp',
} as const;

/** when the shutter lands on the counter (s): just before it's all the way down */
const LANDS_S = SHUTTER_DOWN_S - 0.02;

// Rolled down: the catch lets go, the slats rattle in their guides faster as the shutter falls (7 to 12 a second, under
// a knocked fence's 17), ringing like sheet steel, and it lands on the counter with the slats stacking on top.
export const kioskShutterDown = definePatch({
  modules: {
    [DOWN.STEEL]: { kind: KIND.NOISE, colour: NOISE.PINK }, // one source for the catch, the rattle and the slats
    [DOWN.CATCH_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2200, q: 2 },
    [DOWN.CATCH_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [DOWN.CATCH_AMP]: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.02, depth: 0.5 },
    [DOWN.RATTLE_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1100, q: 1.2 },
    [DOWN.RATTLE_SWING]: { kind: KIND.GAIN, gain: 0.5 }, // swings 0 to 1: each slat's knock
    [DOWN.RATTLE]: { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 7, depth: 0.5 },
    // the knocks speed up as it falls, 7 to 12 a second; the release only ends it after the rattle has
    [DOWN.RATTLE_FASTER]: { kind: KIND.ENVELOPE, attackS: 1.1, releaseS: 0.05, depth: 5 },
    [DOWN.SHEET]: { kind: KIND.DELAY, timeS: 0.0045, feedback: 0.4, mix: 0.3 }, // thin sheet steel ringing
    [DOWN.RATTLE_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [DOWN.RATTLE_AMP]: { kind: KIND.ENVELOPE, attackS: 0.05, holdS: 1.05, releaseS: 0.05, depth: 0.5 },
    [DOWN.THUD]: { kind: KIND.NOISE, colour: NOISE.BROWN },
    [DOWN.LANDING_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 170, q: 1.2 }, // the counter, not the 140 Hz flap
    [DOWN.LANDING_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [DOWN.LANDING_AMP]: {
      kind: KIND.ENVELOPE,
      delayS: LANDS_S,
      attackS: 0.002,
      holdS: 0.01,
      releaseS: 0.09,
      // measured: the spec's 1.6 landed 14 dB under the car door at 150 to 500 Hz; this is about 6 under
      depth: 4, // a gain's most
    },
    [DOWN.STACK_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 900, q: 1.2 }, // the slats settling on it
    [DOWN.STACK_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [DOWN.STACK_AMP]: { kind: KIND.ENVELOPE, delayS: LANDS_S, attackS: 0.001, releaseS: 0.06, depth: 0.4 },
  },
  wires: [
    { from: DOWN.STEEL, to: DOWN.CATCH_BAND },
    { from: DOWN.CATCH_BAND, to: DOWN.CATCH_LEVEL },
    { from: DOWN.CATCH_AMP, to: DOWN.CATCH_LEVEL, knob: KNOB.GAIN },
    { from: DOWN.CATCH_LEVEL, to: OUT },
    { from: DOWN.STEEL, to: DOWN.RATTLE_BAND },
    { from: DOWN.RATTLE_BAND, to: DOWN.RATTLE_SWING },
    { from: DOWN.RATTLE_FASTER, to: DOWN.RATTLE, knob: KNOB.RATE_HZ },
    { from: DOWN.RATTLE, to: DOWN.RATTLE_SWING, knob: KNOB.GAIN },
    { from: DOWN.RATTLE_SWING, to: DOWN.SHEET },
    { from: DOWN.SHEET, to: DOWN.RATTLE_LEVEL },
    { from: DOWN.RATTLE_AMP, to: DOWN.RATTLE_LEVEL, knob: KNOB.GAIN },
    { from: DOWN.RATTLE_LEVEL, to: OUT },
    { from: DOWN.THUD, to: DOWN.LANDING_BAND },
    { from: DOWN.LANDING_BAND, to: DOWN.LANDING_LEVEL },
    { from: DOWN.LANDING_AMP, to: DOWN.LANDING_LEVEL, knob: KNOB.GAIN },
    { from: DOWN.LANDING_LEVEL, to: OUT },
    { from: DOWN.STEEL, to: DOWN.STACK_BAND },
    { from: DOWN.STACK_BAND, to: DOWN.STACK_LEVEL },
    { from: DOWN.STACK_AMP, to: DOWN.STACK_LEVEL, knob: KNOB.GAIN },
    { from: DOWN.STACK_LEVEL, to: OUT },
  ],
  isLoop: false,
  variation: [
    { module: DOWN.RATTLE_BAND, knob: KNOB.CUTOFF_HZ, share: 0.1 },
    { module: DOWN.RATTLE, knob: KNOB.RATE_HZ, share: 0.1 },
    { module: DOWN.LANDING_BAND, knob: KNOB.CUTOFF_HZ, share: 0.1 },
  ],
  // a world sound under the car door: heard across Torget, never over the player's own doing
  mix: { ...SHUTTER_MIX, gainDb: -14 },
});

/** The roll up's modules, by the name `sound set` types. */
const UP = {
  COIL: 'coil',
  COIL_BAND: 'coil-band',
  COIL_LEVEL: 'coil-level',
  COIL_AMP: 'coil-amp',
  SLATS: 'slats',
  SLAT_SQ: 'slat-sq',
  SLAT_FOURTH: 'slat-4th',
  SLAT: 'slat',
  CLACK: 'clack',
  CLACK_BAND: 'clack-band',
  CLACK_GATE: 'clack-gate',
  CLACK_LEVEL: 'clack-level',
  CLACK_AMP: 'clack-amp',
  STOP_BAND: 'stop-band',
  STOP_LEVEL: 'stop-level',
  STOP_AMP: 'stop-amp',
} as const;

/** how many slats go into the box a second as it rolls up */
const SLATS_PER_S = 2.4;

// Rolled up: the spring coil in the box hums low as it winds the shutter in, each slat clacks into the box as it goes,
// and the bottom bar knocks against the box when it is all in. A triangle multiplied by itself three times (to the 8th
// power) is a spike at each of its peaks, twice a cycle, so it runs at half the clacks' rate: a clack, where a square
// would be a buzz. Not a sawtooth: its reset clicks once a cycle (docs/webaudio.md).
export const kioskShutterUp = definePatch({
  modules: {
    [UP.COIL]: { kind: KIND.NOISE, colour: NOISE.BROWN }, // one source for the coil and the stop
    [UP.COIL_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 300, q: 0.8 },
    [UP.COIL_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [UP.COIL_AMP]: { kind: KIND.ENVELOPE, attackS: 0.3, holdS: 4.4, releaseS: 0.3, depth: 0.25 },
    [UP.SLATS]: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, frequencyHz: SLATS_PER_S / 2 },
    [UP.SLAT_SQ]: { kind: KIND.GAIN, gain: 0 },
    [UP.SLAT_FOURTH]: { kind: KIND.GAIN, gain: 0 },
    [UP.SLAT]: { kind: KIND.GAIN, gain: 0 },
    [UP.CLACK]: { kind: KIND.NOISE, colour: NOISE.PINK },
    [UP.CLACK_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1800, q: 3 },
    [UP.CLACK_GATE]: { kind: KIND.GAIN, gain: 0 },
    [UP.CLACK_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    // the clacks last as long as the coil turns
    [UP.CLACK_AMP]: { kind: KIND.ENVELOPE, attackS: 0.05, holdS: 4.6, releaseS: 0.05, depth: 0.6 },
    [UP.STOP_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 160, q: 1.2 },
    [UP.STOP_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [UP.STOP_AMP]: { kind: KIND.ENVELOPE, delayS: SHUTTER_UP_S - 0.05, attackS: 0.002, releaseS: 0.08, depth: 0.5 },
  },
  wires: [
    { from: UP.COIL, to: UP.COIL_BAND },
    { from: UP.COIL_BAND, to: UP.COIL_LEVEL },
    { from: UP.COIL_AMP, to: UP.COIL_LEVEL, knob: KNOB.GAIN },
    { from: UP.COIL_LEVEL, to: OUT },
    { from: UP.SLATS, to: UP.SLAT_SQ },
    { from: UP.SLATS, to: UP.SLAT_SQ, knob: KNOB.GAIN },
    { from: UP.SLAT_SQ, to: UP.SLAT_FOURTH },
    { from: UP.SLAT_SQ, to: UP.SLAT_FOURTH, knob: KNOB.GAIN },
    { from: UP.SLAT_FOURTH, to: UP.SLAT },
    { from: UP.SLAT_FOURTH, to: UP.SLAT, knob: KNOB.GAIN },
    { from: UP.CLACK, to: UP.CLACK_BAND },
    { from: UP.CLACK_BAND, to: UP.CLACK_GATE },
    { from: UP.SLAT, to: UP.CLACK_GATE, knob: KNOB.GAIN },
    { from: UP.CLACK_GATE, to: UP.CLACK_LEVEL },
    { from: UP.CLACK_AMP, to: UP.CLACK_LEVEL, knob: KNOB.GAIN },
    { from: UP.CLACK_LEVEL, to: OUT },
    { from: UP.COIL, to: UP.STOP_BAND },
    { from: UP.STOP_BAND, to: UP.STOP_LEVEL },
    { from: UP.STOP_AMP, to: UP.STOP_LEVEL, knob: KNOB.GAIN },
    { from: UP.STOP_LEVEL, to: OUT },
  ],
  isLoop: false,
  // longer and softer than the roll down: under it, so the opening morning is a hum and not a show
  mix: { ...SHUTTER_MIX, gainDb: -18 },
});
