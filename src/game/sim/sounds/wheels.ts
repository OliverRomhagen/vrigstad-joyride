// The wheels on the ground, beside the squeal (tyres.ts): a burst tyre thumping once a turn (#1188), and a car wading
// through water (#1189), where the tyres can't slide and so make no squeal. Shaped by the sound designer from first
// guesses; to be tuned by ear. Plain data and functions.
import { WATER_TOP_MS } from '#game/cars';
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, PRIORITY } from './patch';

/** a car's wheel's radius (m): a 175/70 R14 on a Volvo 240, near enough for every car */
const WHEEL_RADIUS_M = 0.32;
/** the thump keeps time with the wheel up to this many turns a second, about 145 km/h: GAME_INPUT.WHEEL's 1 */
const WHEEL_TURNS_MAX = 20;
/**
 * the wading's share of speed is full from this speed (m/s): the fastest water lets a car go, so wading at it is heard
 * in full. A car that drives in faster is braked down to it within a second, the splash its own sound meanwhile
 */
const WADE_FULL_MS = WATER_TOP_MS;
/** a splash is at its hardest from this speed into the water (m/s) */
const SPLASH_FULL_MS = 20;

const share = (v: number) => Math.min(1, Math.max(0, v));

/**
 * How fast a wheel turns at `speedMs`, as GAME_INPUT.WHEEL: 0 at one turn a second (or slower) to 1 at
 * WHEEL_TURNS_MAX, so the flat tyre's thump, which maps it from 1 Hz up, keeps time with the wheel.
 */
export const wheelTurns = (speedMs: number) =>
  share((Math.abs(speedMs) / (2 * Math.PI * WHEEL_RADIUS_M) - 1) / (WHEEL_TURNS_MAX - 1));
/** How fast a car wades, as a share: GAME_INPUT.SPEED to the wading. */
export const wadeSpeed = (speedMs: number) => share(Math.abs(speedMs) / WADE_FULL_MS);
/** How hard a car drives into water at `speedMs`, 0 to 1: GAME_INPUT.IMPACT to the splash (impacts.ts). */
export const splashHardness = (speedMs: number) => share(Math.abs(speedMs) / SPLASH_FULL_MS);

/** The flat tyre's modules, by the name `sound set` types. */
const FLAT = {
  TURNS: 'turns',
  TURN: 'turn',
  THUMP_SQ: 'thump-sq',
  THUMP_FOURTH: 'thump-4th',
  THUMP: 'thump',
  RUMBLE: 'rumble',
  FLAP_BAND: 'flap-band',
  FLAP_GATE: 'flap-gate',
  FLAP_LEVEL: 'flap-level',
  FLAP_SLOW: 'flap-slow',
  SCRUB: 'scrub',
  SLAP_BAND: 'slap-band',
  SLAP_GATE: 'slap-gate',
  SLAP_LEVEL: 'slap-level',
  GRIND_BAND: 'grind-band',
  GRIND_GRIT: 'grind-grit',
  GRIND_LEVEL: 'grind-level',
  GRIND_FAST: 'grind-fast',
  RIM: 'rim',
  LEVEL: 'level',
  HOLD: 'hold',
} as const;

// The burst tyre: once a turn the flat part of it slaps the road. A sawtooth multiplied by itself three times, to the
// eighth power, is a spike once a cycle a twelfth of it wide, as the engine's firings are (engine.ts): it opens the
// flap's low thud and the slap a phone plays. Slow, it is rubber flapping; fast, the thumps run together and the rim
// grinds on the road under it.
export const flatTyre = definePatch({
  modules: {
    // from 1 Hz, the lowest an oscillator's frequency goes in a patch (kinds.ts): one turn a second, about 2 m/s
    [FLAT.TURNS]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.WHEEL,
      toMin: 1,
      toMax: WHEEL_TURNS_MAX,
      curve: CURVE.LINEAR,
      smoothS: 0.1,
    },
    [FLAT.TURN]: { kind: KIND.OSCILLATOR, wave: WAVE.SAW },
    [FLAT.THUMP_SQ]: { kind: KIND.GAIN, gain: 0 },
    [FLAT.THUMP_FOURTH]: { kind: KIND.GAIN, gain: 0 },
    [FLAT.THUMP]: { kind: KIND.GAIN, gain: 0 },
    [FLAT.RUMBLE]: { kind: KIND.NOISE, colour: NOISE.BROWN },
    [FLAT.FLAP_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 140, q: 1.1 },
    [FLAT.FLAP_GATE]: { kind: KIND.GAIN, gain: 0 },
    [FLAT.FLAP_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    // the flap is loudest slow, where each slap is heard on its own
    [FLAT.FLAP_SLOW]: { kind: KIND.INPUT, input: GAME_INPUT.WHEEL, toMin: 1.6, toMax: 0.5, curve: CURVE.LINEAR },
    [FLAT.SCRUB]: { kind: KIND.NOISE, colour: NOISE.PINK },
    [FLAT.SLAP_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 420, q: 1.4 },
    [FLAT.SLAP_GATE]: { kind: KIND.GAIN, gain: 0 },
    [FLAT.SLAP_LEVEL]: { kind: KIND.GAIN, gain: 0.5 },
    [FLAT.GRIND_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1600, q: 2 },
    [FLAT.GRIND_GRIT]: { kind: KIND.SHAPER, drive: 0.4 },
    [FLAT.GRIND_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    // the rim comes in only fast
    [FLAT.GRIND_FAST]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.WHEEL,
      toMin: 0.01,
      toMax: 0.6,
      curve: CURVE.EXPONENTIAL,
    },
    [FLAT.RIM]: { kind: KIND.DELAY, timeS: 0.004, feedback: 0.5, mix: 0.3 },
    [FLAT.LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [FLAT.HOLD]: { kind: KIND.ENVELOPE, attackS: 0.1, releaseS: 0.3, depth: 1 },
  },
  wires: [
    { from: FLAT.TURNS, to: FLAT.TURN, knob: KNOB.FREQUENCY_HZ },
    { from: FLAT.TURN, to: FLAT.THUMP_SQ },
    { from: FLAT.TURN, to: FLAT.THUMP_SQ, knob: KNOB.GAIN },
    { from: FLAT.THUMP_SQ, to: FLAT.THUMP_FOURTH },
    { from: FLAT.THUMP_SQ, to: FLAT.THUMP_FOURTH, knob: KNOB.GAIN },
    { from: FLAT.THUMP_FOURTH, to: FLAT.THUMP },
    { from: FLAT.THUMP_FOURTH, to: FLAT.THUMP, knob: KNOB.GAIN },
    { from: FLAT.RUMBLE, to: FLAT.FLAP_BAND },
    { from: FLAT.FLAP_BAND, to: FLAT.FLAP_GATE },
    { from: FLAT.THUMP, to: FLAT.FLAP_GATE, knob: KNOB.GAIN },
    { from: FLAT.FLAP_GATE, to: FLAT.FLAP_LEVEL },
    { from: FLAT.FLAP_SLOW, to: FLAT.FLAP_LEVEL, knob: KNOB.GAIN },
    { from: FLAT.FLAP_LEVEL, to: FLAT.LEVEL },
    { from: FLAT.SCRUB, to: FLAT.SLAP_BAND },
    { from: FLAT.SLAP_BAND, to: FLAT.SLAP_GATE },
    { from: FLAT.THUMP, to: FLAT.SLAP_GATE, knob: KNOB.GAIN },
    { from: FLAT.SLAP_GATE, to: FLAT.SLAP_LEVEL },
    { from: FLAT.SLAP_LEVEL, to: FLAT.LEVEL },
    { from: FLAT.SCRUB, to: FLAT.GRIND_BAND },
    { from: FLAT.GRIND_BAND, to: FLAT.GRIND_GRIT },
    { from: FLAT.GRIND_GRIT, to: FLAT.GRIND_LEVEL },
    { from: FLAT.GRIND_FAST, to: FLAT.GRIND_LEVEL, knob: KNOB.GAIN },
    { from: FLAT.GRIND_LEVEL, to: FLAT.RIM },
    { from: FLAT.RIM, to: FLAT.LEVEL },
    { from: FLAT.HOLD, to: FLAT.LEVEL, knob: KNOB.GAIN },
    { from: FLAT.LEVEL, to: OUT },
  ],
  isLoop: true,
  // from the wheel's corner, under the squeal: a cause felt in the steering, heard as its reason
  mix: {
    bus: BUS.EFFECTS,
    gainDb: -12,
    positional: true,
    referenceM: 4,
    maxM: 60,
    // one car's one wheel; level with the squeal, as a flat taken for a prop's knock and asked for again stutters
    maxVoices: 1,
    priority: PRIORITY.OWN_ACTION,
  },
});

/** The wading's modules, by the name `sound set` types. */
const WADE = {
  WATER: 'water',
  WASH_BAND: 'wash-band',
  WASH_PITCH: 'wash-pitch',
  DEEP: 'deep',
  LAP_BAND: 'lap-band',
  LAP_GATE: 'lap-gate',
  SURGE: 'surge',
  SURGE_DEPTH: 'surge-depth',
  SURGE_MORE: 'surge-more',
  SPRAY_BAND: 'spray-band',
  SPRAY_LEVEL: 'spray-level',
  SPRAY_FAST: 'spray-fast',
  LEVEL: 'level',
  LOUDNESS: 'loudness',
  FADE: 'fade',
  HOLD: 'hold',
} as const;

// Wading: the wash of water parted by the car, rising with its speed, slow surges of it lapping round the wheels, and a
// spray that is only heard as it drives in fast. Pink and brown noise only, so it doesn't hiss from the chase camera.
export const wade = definePatch({
  modules: {
    [WADE.WATER]: { kind: KIND.NOISE, colour: NOISE.PINK },
    [WADE.WASH_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 350, q: 0.7 },
    [WADE.WASH_PITCH]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPEED,
      toMin: 350,
      toMax: 900,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.1,
    },
    [WADE.DEEP]: { kind: KIND.NOISE, colour: NOISE.BROWN },
    [WADE.LAP_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 250, q: 1 },
    [WADE.LAP_GATE]: { kind: KIND.GAIN, gain: 0.5 },
    // the surges: the same low noise slowed to a few swells a second, moving the lapping's level
    [WADE.SURGE]: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 10, q: 0.7 }, // the lowest a patch's filter goes (kinds.ts)
    // the slowed noise is about a twentieth of its level: 9 in all lifts the swells to about ±6 dB round the
    // lapping's 0.5, in two stages as a gain module goes to 4
    [WADE.SURGE_DEPTH]: { kind: KIND.GAIN, gain: 3 },
    [WADE.SURGE_MORE]: { kind: KIND.GAIN, gain: 3 },
    [WADE.SPRAY_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2200, q: 0.6 },
    [WADE.SPRAY_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [WADE.SPRAY_FAST]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPEED,
      toMin: 0.01,
      toMax: 1,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.1,
    },
    [WADE.LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [WADE.LOUDNESS]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPEED,
      toMin: 0.03,
      toMax: 1,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.15,
    },
    [WADE.FADE]: { kind: KIND.GAIN, gain: 0 },
    [WADE.HOLD]: { kind: KIND.ENVELOPE, attackS: 0.1, releaseS: 0.3, depth: 1 },
  },
  wires: [
    { from: WADE.WATER, to: WADE.WASH_BAND },
    { from: WADE.WASH_PITCH, to: WADE.WASH_BAND, knob: KNOB.CUTOFF_HZ },
    { from: WADE.WASH_BAND, to: WADE.LEVEL },
    { from: WADE.DEEP, to: WADE.LAP_BAND },
    { from: WADE.LAP_BAND, to: WADE.LAP_GATE },
    { from: WADE.DEEP, to: WADE.SURGE },
    { from: WADE.SURGE, to: WADE.SURGE_DEPTH },
    { from: WADE.SURGE_DEPTH, to: WADE.SURGE_MORE },
    { from: WADE.SURGE_MORE, to: WADE.LAP_GATE, knob: KNOB.GAIN },
    { from: WADE.LAP_GATE, to: WADE.LEVEL },
    { from: WADE.WATER, to: WADE.SPRAY_BAND },
    { from: WADE.SPRAY_BAND, to: WADE.SPRAY_LEVEL },
    { from: WADE.SPRAY_FAST, to: WADE.SPRAY_LEVEL, knob: KNOB.GAIN },
    { from: WADE.SPRAY_LEVEL, to: WADE.LEVEL },
    { from: WADE.LOUDNESS, to: WADE.LEVEL, knob: KNOB.GAIN },
    { from: WADE.LEVEL, to: WADE.FADE },
    { from: WADE.HOLD, to: WADE.FADE, knob: KNOB.GAIN },
    { from: WADE.FADE, to: OUT },
  ],
  isLoop: true,
  // about 10 dB under a full squeal on a road, which sits at −9: to be measured, as the squeal was
  mix: {
    bus: BUS.EFFECTS,
    gainDb: -19,
    positional: true,
    referenceM: 5,
    maxM: 80,
    maxVoices: 1,
    priority: PRIORITY.WORLD, // a long loop: the first of the car's sounds to give way
  },
});
