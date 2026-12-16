// The tyres (docs/plans/audio.md, "Tyres"): what a car's wheels sound like when they slide on the road, and how hard
// they are sliding. Plain data and functions: only the sound reads them, the driving doesn't.

import { TURBO_AT } from '#game/cars';
import { Surface } from '#world/data';
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, PRIORITY } from './patch';

/** under this speed (m/s, 36 km/h) braking only stops the car; over it the tyres start to squeal: an ordinary stop is
 * quiet, so a squeal means a hard one */
const BRAKE_SQUEAL_FROM_MS = 10;
/** the brake's squeal is at its loudest from this far over that speed (m/s) */
const BRAKE_SQUEAL_SPAN_MS = 12;
/** how hard braking in a straight line slides the tyres, as a share of a full slide: a howl under the drift's scream */
const BRAKE_SKID = 0.4;
/**
 * a car is sliding sideways from this much slip (rad), and all the way at this much. A car that grips still holds a
 * little slip in a turn, its yaw rate over its grip: at full lock that is about 0.11 rad from 30 to 90 km/h, so the
 * squeal starts past it, or every firm curve whooshes
 */
const SLIP_FROM_RAD = 0.14;
const SLIP_FULL_RAD = 0.6;
/**
 * the squeal's pitch, as a share of its range: each slide's own character moves it up or down this far, and sliding
 * all the way sideways bends it this far down, as more of the tread drags and less of it sings
 */
const TREAD_PITCH = 0.16;
const SIDEWAYS_BEND = 0.12;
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
  /** s of drifting towards the mini-turbo (TURBO_AT) */
  chargeS: number;
}

/** each loose surface's level at a full slide, × its sound: set by measuring it against the squeal on asphalt */
const GRAVEL_LEVEL = 0.28;
const GRASS_LEVEL = 0.12;
/**
 * how far the gravel's loudness stutters, × the slow noise on its level: 6 in all, a third of its level up and down
 * (measured), in two stages as a gain module goes to 4
 */
const GRIT_DEPTH = 3;
const GRIT_MORE = 2;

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

/** How far a drift has charged its mini-turbo, 0 to 1 at the orange spark: the screech swells with it. */
export function turboCharge(d: Sliding): number {
  return share(d.chargeS / TURBO_AT[1]);
}

/** The mini-turbo's spark, as GAME_INPUT.SPARK gives it: none yet, the blue, the orange. */
export const TURBO_SPARK = { NONE: 0, BLUE: 0.5, ORANGE: 1 } as const;
export type TurboSpark = (typeof TURBO_SPARK)[keyof typeof TURBO_SPARK];

/** The mini-turbo's spark as the screech steps up to it. */
export function turboSpark(d: Sliding): TurboSpark {
  return d.chargeS > TURBO_AT[1] ? TURBO_SPARK.ORANGE : d.chargeS > TURBO_AT[0] ? TURBO_SPARK.BLUE : TURBO_SPARK.NONE;
}

/** How far sideways a car slides, 0 (on its line) to 1 (as far as a drift goes). */
function sideways(d: Sliding): number {
  return share((Math.abs(d.slipRad) - SLIP_FROM_RAD) / (SLIP_FULL_RAD - SLIP_FROM_RAD));
}

/**
 * The squeal's pitch, 0 to 1: the wheels' speed over the road (`wheelShare`, of the car's top), moved by this slide's
 * own character (`tread`, 0 to 1, 0.5 in the middle) and bent down the more sideways it slides.
 */
export function squealPitch(wheelShare: number, d: Sliding, tread: number): number {
  return share(wheelShare + (tread - 0.5) * 2 * TREAD_PITCH - SIDEWAYS_BEND * sideways(d));
}

/**
 * How hard a car's tyres are sliding, 0 (gripping, silent) to 1: sideways in a drift, locked up under the brake at
 * speed, or spinning against the brake in a burnout, whichever is most.
 */
export function tyreSkid(d: Sliding): number {
  if (d.wet) return 0;
  const speed = Math.abs(d.speedMs);
  const braking = d.braking ? BRAKE_SKID * share((speed - BRAKE_SQUEAL_FROM_MS) / BRAKE_SQUEAL_SPAN_MS) : 0;
  return Math.max(sideways(d), braking, burnout(d));
}

/** What the tyres slide on, as their sound tells it apart. */
export const TyreGround = { HARD: 'hard', GRAVEL: 'gravel', GRASS: 'grass' } as const;
export type TyreGround = (typeof TyreGround)[keyof typeof TyreGround];

/** A surface as the tyres hear it: asphalt, concrete and paving sing, gravel and sand crunch, grass swishes. */
export function tyreGround(surface: Surface): TyreGround {
  if (surface === Surface.GRAVEL || surface === Surface.UNPAVED) return TyreGround.GRAVEL;
  if (surface === Surface.GRASS) return TyreGround.GRASS;
  return TyreGround.HARD;
}

// Rubber sliding on a road is noise, not a note: it howls where the tread sticks and lets go, a narrow band that rises
// with the speed, with a second band above it and the scrub of the rubber under both. Narrow bands of noise wander by
// themselves, which is what keeps a squeal from sounding like a whistle. Two wobbles move the howl, as the load
// shifts from wheel to wheel. How hard the tyres slide is how loud it is, and the hardest slides add a thin note on
// top, the screech, which swells in a moment after the squeal does. Only a hard top sings: on gravel the slide is a
// low scrub and a spray of stones, its loudness stuttering as they give way, and on grass a soft swish with no grain.
// Each surface has its own share, so a car with a wheel on each blends them.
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
    // the screech steps up at each spark of the mini-turbo: hold it, almost there (Hz)
    'screech-hz': {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPARK,
      toMin: 2900,
      toMax: 3500,
      curve: CURVE.LINEAR,
      smoothS: 0.03,
    },
    // the screech swells as a drift charges its mini-turbo (or a burnout spins its hardest): next to nothing as it
    // starts, all of it at the orange spark, half the charge an eighth of it
    edge: {
      kind: KIND.INPUT,
      input: GAME_INPUT.CHARGE,
      toMin: 0.015,
      toMax: 1,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.1,
    },
    // the surfaces' shares, each × its level at a full slide: gravel 3 dB under the squeal, grass 14 dB (measured at
    // half the top speed); quick, so crossing onto the verge is heard as it happens
    hard: { kind: KIND.INPUT, input: GAME_INPUT.HARD, toMin: 0, toMax: 1, curve: CURVE.LINEAR, smoothS: 0.1 },
    gravel: {
      kind: KIND.INPUT,
      input: GAME_INPUT.GRAVEL,
      toMin: 0,
      toMax: GRAVEL_LEVEL,
      curve: CURVE.LINEAR,
      smoothS: 0.1,
    },
    grass: {
      kind: KIND.INPUT,
      input: GAME_INPUT.GRASS,
      toMin: 0,
      toMax: GRASS_LEVEL,
      curve: CURVE.LINEAR,
      smoothS: 0.1,
    },
    rubber: { kind: KIND.NOISE, colour: NOISE.WHITE },
    howl: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 800, q: 14 },
    'howl-level': { kind: KIND.GAIN, gain: 1.8 },
    shriek: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1800, q: 10 },
    'shriek-level': { kind: KIND.GAIN, gain: 0.6 },
    screech: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 3200, q: 18 },
    // a thin tone where the ear is keenest (about 3 kHz): it sounds louder than it measures
    'screech-level': { kind: KIND.GAIN, gain: 0.25 },
    'screech-edge': { kind: KIND.GAIN, gain: 0 },
    // the rubber dragging: narrow enough to be rubber, where a wide band of noise is heard as air rushing past
    scrub: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 320, q: 1.6 },
    'scrub-level': { kind: KIND.GAIN, gain: 0.35 },
    // the throttle down in a slide drags the rubber harder: up to 3 dB more scrub, flat out
    power: { kind: KIND.INPUT, input: GAME_INPUT.THROTTLE, toMin: 1, toMax: 1.4, curve: CURVE.LINEAR, smoothS: 0.2 },
    'scrub-power': { kind: KIND.GAIN, gain: 1 },
    // each slide's own character: how much the tread chatters, from a steady sing to a ragged one (Hz)
    tread: { kind: KIND.INPUT, input: GAME_INPUT.TREAD, toMin: 15, toMax: 70, curve: CURVE.LINEAR, smoothS: 0.05 },
    // two wobbles that never line up, in Hz: the slow one is the load shifting, the quick one the tread chattering
    sings: { kind: KIND.GAIN, gain: 0 },
    'gravel-scrub': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 250, q: 0.9 },
    'gravel-scrub-level': { kind: KIND.GAIN, gain: 1 },
    spray: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1800, q: 0.7 },
    'spray-level': { kind: KIND.GAIN, gain: 0.8 },
    // the stones: the spray's band hops about quickly, and the whole crunch's loudness stutters, slow noise on its level
    stones: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 9, depth: 600 },
    grit: { kind: KIND.NOISE, colour: NOISE.BROWN },
    'grit-slow': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 25, q: 0.71 },
    'grit-depth': { kind: KIND.GAIN, gain: GRIT_DEPTH },
    'grit-more': { kind: KIND.GAIN, gain: GRIT_MORE },
    crunch: { kind: KIND.GAIN, gain: 1 },
    'gravel-mix': { kind: KIND.GAIN, gain: 0 },
    swish: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 450, q: 0.5 },
    'swish-level': { kind: KIND.GAIN, gain: 0.6 },
    blades: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 3000, q: 0.5 },
    'blades-level': { kind: KIND.GAIN, gain: 0.3 },
    'grass-mix': { kind: KIND.GAIN, gain: 0 },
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
    { from: 'howl-level', to: 'sings' },
    { from: 'rubber', to: 'shriek' },
    { from: 'shriek-hz', to: 'shriek', knob: KNOB.CUTOFF_HZ },
    { from: 'shriek', to: 'shriek-level' },
    { from: 'shriek-level', to: 'sings' },
    { from: 'rubber', to: 'screech' },
    { from: 'screech-hz', to: 'screech', knob: KNOB.CUTOFF_HZ },
    { from: 'screech', to: 'screech-level' },
    { from: 'screech-level', to: 'screech-edge' },
    { from: 'edge', to: 'screech-edge', knob: KNOB.GAIN },
    { from: 'screech-edge', to: 'sings' },
    { from: 'rubber', to: 'scrub' },
    { from: 'scrub', to: 'scrub-level' },
    { from: 'scrub-level', to: 'scrub-power' },
    { from: 'power', to: 'scrub-power', knob: KNOB.GAIN },
    { from: 'scrub-power', to: 'sings' },
    { from: 'tread', to: 'chatter', knob: KNOB.DEPTH },
    { from: 'hard', to: 'sings', knob: KNOB.GAIN },
    { from: 'sings', to: 'held' },
    { from: 'rubber', to: 'gravel-scrub' },
    { from: 'gravel-scrub', to: 'gravel-scrub-level' },
    { from: 'gravel-scrub-level', to: 'crunch' },
    { from: 'rubber', to: 'spray' },
    { from: 'stones', to: 'spray', knob: KNOB.CUTOFF_HZ },
    { from: 'spray', to: 'spray-level' },
    { from: 'spray-level', to: 'crunch' },
    { from: 'grit', to: 'grit-slow' },
    { from: 'grit-slow', to: 'grit-depth' },
    { from: 'grit-depth', to: 'grit-more' },
    { from: 'grit-more', to: 'crunch', knob: KNOB.GAIN },
    { from: 'crunch', to: 'gravel-mix' },
    { from: 'gravel', to: 'gravel-mix', knob: KNOB.GAIN },
    { from: 'gravel-mix', to: 'held' },
    { from: 'rubber', to: 'swish' },
    { from: 'swish', to: 'swish-level' },
    { from: 'swish-level', to: 'grass-mix' },
    { from: 'rubber', to: 'blades' },
    { from: 'blades', to: 'blades-level' },
    { from: 'blades-level', to: 'grass-mix' },
    { from: 'grass', to: 'grass-mix', knob: KNOB.GAIN },
    { from: 'grass-mix', to: 'held' },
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
      label: 'gravel',
      help: 'the slide on gravel and sand: scrub, spray and crunch',
      targets: [
        { module: 'gravel-scrub-level', knob: KNOB.GAIN, from: 0, to: 2 },
        { module: 'spray-level', knob: KNOB.GAIN, from: 0, to: 1.6 },
      ],
    },
    {
      label: 'grass',
      help: 'the slide on grass: a soft swish',
      targets: [
        { module: 'swish-level', knob: KNOB.GAIN, from: 0, to: 1.2 },
        { module: 'blades-level', knob: KNOB.GAIN, from: 0, to: 0.6 },
      ],
    },
    {
      label: 'wander',
      help: 'how far the squeal’s pitch drifts: 0 is a whistle',
      targets: [{ module: 'wander', knob: KNOB.DEPTH, from: 0, to: 250 }],
    },
  ],
  // -9 dB: narrow bands pass little of the noise, and a full slide then averages about half the engine flat out, in
  // the band the ear hears best, where it was too loud level with it
  // under the engine of the car you drive and the siren; from the car, and gone well before another car's would matter.
  // Full volume only within 4 m, so from the chase camera, several metres back, it is heard out at the car, not in your ear
  mix: {
    bus: BUS.EFFECTS,
    gainDb: -9,
    positional: true,
    referenceM: 4,
    maxM: 120,
    maxVoices: 2,
    priority: PRIORITY.OWN_ACTION,
  },
});
