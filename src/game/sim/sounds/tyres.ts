// The tyres (docs/plans/audio.md, "Tyres"): what a car's wheels sound like when they slide on the road, and how hard
// they are sliding. Plain data and functions: only the sound reads them, the driving doesn't.
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT } from './patch';

/** under this speed (m/s) braking only stops the car; over it the tyres start to squeal */
const BRAKE_SQUEAL_FROM_MS = 5;
/** the brake's squeal is at its loudest from this far over that speed (m/s) */
const BRAKE_SQUEAL_SPAN_MS = 12;
/** how hard braking in a straight line slides the tyres, as a share of a full slide: a howl under the drift's scream */
const BRAKE_SKID = 0.6;
/** a car is sliding sideways from this much slip (rad), and all the way at this much */
const SLIP_FROM_RAD = 0.06;
const SLIP_FULL_RAD = 0.6;
/** a burnout is the brake held with the throttle down, the car at a standstill or slower than this (m/s) */
const BURNOUT_UNDER_MS = 5;
/** the wheels start to spin against the brake from this much throttle, 0 to 1, and spin their hardest floored */
const BURNOUT_FROM_THROTTLE = 0.5;

/** What a car is doing, as its tyres' sound needs it. */
export interface Sliding {
  /** m/s, either way */
  speedMs: number;
  /** the throttle as the car answers it, −1 to 1 */
  throttle: number;
  /** the brake is on */
  braking: boolean;
  /** how far the nose points off the line of travel (rad) */
  slipRad: number;
  /** in water: wet tyres slide without a sound */
  wet: boolean;
}

const share = (v: number) => Math.min(1, Math.max(0, v));

/**
 * How hard a car is spinning its wheels against the brake, 0 to 1: the throttle down with the brake held, standing
 * still or nearly. Only forwards: reverse throttle while rolling forwards is the car braking, and it reads as that.
 */
export function burnout(d: Sliding): number {
  if (d.wet || !d.braking) return 0;
  const standing = share(1 - Math.abs(d.speedMs) / BURNOUT_UNDER_MS);
  return standing * share((d.throttle - BURNOUT_FROM_THROTTLE) / (1 - BURNOUT_FROM_THROTTLE));
}

/**
 * How hard a car's tyres are sliding, 0 (gripping, silent) to 1: sideways in a drift, locked up under the brake at
 * speed, or spinning against the brake in a burnout, whichever is most.
 */
export function tyreSkid(d: Sliding): number {
  if (d.wet) return 0;
  const speed = Math.abs(d.speedMs);
  const sideways = share((Math.abs(d.slipRad) - SLIP_FROM_RAD) / (SLIP_FULL_RAD - SLIP_FROM_RAD));
  const braking = d.braking ? BRAKE_SKID * share((speed - BRAKE_SQUEAL_FROM_MS) / BRAKE_SQUEAL_SPAN_MS) : 0;
  return Math.max(sideways, braking, burnout(d));
}

// Rubber sliding on a road is noise, not a note: it howls where the tread sticks and lets go, a narrow band that rises
// with the speed, with a second band above it and the scrub of the rubber under both. Narrow bands of noise wander by
// themselves, which is what keeps a squeal from sounding like a whistle. Two wobbles move the howl, as the load
// shifts from wheel to wheel. How hard the tyres slide is how loud it is, and the hardest slides add a thin note on
// top, the screech, which swells in a moment after the squeal does.
export const tyres = definePatch({
  modules: {
    skid: { kind: KIND.INPUT, input: GAME_INPUT.SKID, toMin: 0, toMax: 1, curve: CURVE.LINEAR, smoothS: 0.08 },
    'howl-hz': {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPEED,
      toMin: 700,
      toMax: 1300,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.15,
    },
    'shriek-hz': {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPEED,
      toMin: 1700,
      toMax: 2800,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.15,
    },
    'screech-hz': {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPEED,
      toMin: 2900,
      toMax: 3800,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.15,
    },
    // next to nothing in a gentle slide, all of it in the hardest: half a slide gives an eighth of it. Slow, so it
    // comes in after the squeal has started and a held slide builds
    edge: { kind: KIND.INPUT, input: GAME_INPUT.SKID, toMin: 0.015, toMax: 1, curve: CURVE.EXPONENTIAL, smoothS: 0.5 },
    rubber: { kind: KIND.NOISE, colour: NOISE.WHITE },
    howl: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 800, q: 14 },
    'howl-level': { kind: KIND.GAIN, gain: 2.2 },
    shriek: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1800, q: 10 },
    'shriek-level': { kind: KIND.GAIN, gain: 0.9 },
    screech: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 3200, q: 18 },
    'screech-level': { kind: KIND.GAIN, gain: 1.1 },
    'screech-edge': { kind: KIND.GAIN, gain: 0 },
    scrub: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 320, q: 0.9 },
    'scrub-level': { kind: KIND.GAIN, gain: 0.35 },
    // two wobbles that never line up, in Hz: the slow one is the load shifting, the quick one the tread chattering
    wander: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.83, depth: 90 },
    chatter: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 5.7, depth: 35 },
    hold: { kind: KIND.ENVELOPE, attackS: 0.04, releaseS: 0.18, depth: 1 },
    held: { kind: KIND.GAIN, gain: 0 },
    master: { kind: KIND.GAIN, gain: 0 },
  },
  wires: [
    { from: 'rubber', to: 'howl' },
    { from: 'howl-hz', to: 'howl', knob: KNOB.CUTOFF_HZ },
    { from: 'howl', to: 'howl-level' },
    { from: 'howl-level', to: 'held' },
    { from: 'rubber', to: 'shriek' },
    { from: 'shriek-hz', to: 'shriek', knob: KNOB.CUTOFF_HZ },
    { from: 'shriek', to: 'shriek-level' },
    { from: 'shriek-level', to: 'held' },
    { from: 'rubber', to: 'screech' },
    { from: 'screech-hz', to: 'screech', knob: KNOB.CUTOFF_HZ },
    { from: 'screech', to: 'screech-level' },
    { from: 'screech-level', to: 'screech-edge' },
    { from: 'edge', to: 'screech-edge', knob: KNOB.GAIN },
    { from: 'screech-edge', to: 'held' },
    { from: 'rubber', to: 'scrub' },
    { from: 'scrub', to: 'scrub-level' },
    { from: 'scrub-level', to: 'held' },
    { from: 'wander', to: 'howl', knob: KNOB.CUTOFF_HZ },
    { from: 'wander', to: 'shriek', knob: KNOB.CUTOFF_HZ },
    { from: 'chatter', to: 'howl', knob: KNOB.CUTOFF_HZ },
    { from: 'chatter', to: 'screech', knob: KNOB.CUTOFF_HZ },
    { from: 'hold', to: 'held', knob: KNOB.GAIN },
    { from: 'held', to: 'master' },
    { from: 'skid', to: 'master', knob: KNOB.GAIN },
    { from: 'master', to: OUT },
  ],
  isLoop: true,
  controls: [
    {
      label: 'howl',
      help: 'the squeal itself: the band the tread sings in',
      targets: [{ module: 'howl-level', knob: KNOB.GAIN, from: 0, to: 4 }],
    },
    {
      label: 'shriek',
      help: 'the band above the howl: the edge of it',
      targets: [{ module: 'shriek-level', knob: KNOB.GAIN, from: 0, to: 2 }],
    },
    {
      label: 'screech',
      help: 'the thin note on top that only the hardest slides have',
      targets: [{ module: 'screech-level', knob: KNOB.GAIN, from: 0, to: 3 }],
    },
    {
      label: 'scrub',
      help: 'the rubber dragging under the squeal',
      targets: [{ module: 'scrub-level', knob: KNOB.GAIN, from: 0, to: 1.2 }],
    },
    {
      label: 'wander',
      help: 'how far the squeal’s pitch drifts: 0 is a whistle',
      targets: [{ module: 'wander', knob: KNOB.DEPTH, from: 0, to: 250 }],
    },
  ],
  // -9 dB: narrow bands pass little of the noise, and a full slide then averages about half the engine flat out, in
  // the band the ear hears best, where it was too loud level with it
  // under the engine of the car you drive and the siren; from the car, and gone well before another car's would matter
  mix: { bus: BUS.EFFECTS, gainDb: -9, positional: true, referenceM: 12, maxM: 120, maxVoices: 2, priority: 6 },
});
