// Your footsteps (#1411): when a foot lands, what it lands on, how hard, and the step sounds themselves. Plain data and
// functions: only the sound reads them, the walking doesn't.
import { RUN_MS, SPRINT_WADE_MS } from '#game/player';
import type { Surface } from '#world/data';
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, type Knob, NOISE } from './kinds';
import { BUS, type Mix, type Module, OUT, type Patch, PRIORITY, type Variation, type Wire } from './patch';
import { TyreGround, tyreGround } from './tyres';

/** What a step lands on, as its sound tells it apart. */
export const StepGround = {
  HARD: 'hard',
  GRAVEL: 'gravel',
  GRASS: 'grass',
  /** a car's roof, bonnet or boot, when you stand on one */
  METAL: 'metal',
  /** wading */
  WATER: 'water',
} as const;
export type StepGround = (typeof StepGround)[keyof typeof StepGround];

/**
 * What a foot lands on: water when you wade, a car's metal when you stand on one, else the ground, heard as the tyres
 * hear it (asphalt, concrete and paving are hard; gravel and sand crunch; grass is soft).
 */
export function stepGround(o: { wet: boolean; onCar: boolean; surface: Surface }): StepGround {
  if (o.onCar) return StepGround.METAL;
  if (o.wet) return StepGround.WATER;
  const ground = tyreGround(o.surface);
  return ground === TyreGround.GRAVEL
    ? StepGround.GRAVEL
    : ground === TyreGround.GRASS
      ? StepGround.GRASS
      : StepGround.HARD;
}

// The legs swing as sin(phase) (render/player-pose.ts): a foot lands at each end of the swing, where sin is ±1, so
// every half turn of the phase from a quarter turn on
const FIRST_FOOTFALL = Math.PI / 2;

/**
 * Whether a foot landed as the walk cycle moved from `before` to `now`: it passed an end of the legs' swing going
 * forwards. Standing still the phase eases back towards 0, which lands no foot.
 */
export function footLanded(before: number, now: number): boolean {
  if (now <= before) return false;
  return Math.floor((now - FIRST_FOOTFALL) / Math.PI) > Math.floor((before - FIRST_FOOTFALL) / Math.PI);
}

/**
 * How hard a step lands, 0 to 1, as GAME_INPUT.IMPACT gives it: by how fast you go, against the fastest you can go
 * there. On land running is as hard as a step gets and walking a little over half of it; in water a sprint is as hard
 * as a wading step gets, not a third of a run, and a walking wade a little over half of that.
 */
export const stepWeight = (speedMs: number, wading: boolean) =>
  Math.min(1, Math.max(0, speedMs / (wading ? SPRINT_WADE_MS : RUN_MS)));

/** falling faster than this (m/s) as you land is heard: a hop's landing is, stepping off a kerb isn't */
export const LAND_FROM_MS = 2.5;
/** a landing from this fast (m/s) is as hard as one gets: a full jump comes down at about 5 */
export const HARDEST_LANDING_MS = 6;

// ---------- the step sounds ----------
// One family (docs/plans/audio.md, "Sound families"): a heel and its toe of pink noise in the band a phone plays, a few
// ms of the sole's snap at 1.8 to 3 kHz, and what the ground adds: gravel's grains, grass brushing the shoe, water pushed
// aside and dripping, a car's sheet metal hollow underfoot. How hard the step is comes in once, as it starts
// (GAME_INPUT.IMPACT: a little over half walking, 1 running, on land or through water; a landing, how fast it fell). Shaped by the sound designer
// from first guesses; to be tuned by ear.

/** A layer's level at hardness 0 and at 1. */
interface Depth {
  from: number;
  to: number;
}

/** What one member of the family is made of. A layer left out isn't in its patch at all. */
interface Step {
  /** the weight: pink noise through a broad band a phone plays (Hz), short, so it is a step and not a thud */
  heel: { hz: number; q: number; releaseS: number; depth: Depth };
  /** the foot rolling onto its toe `delayS` later, on the heel's band at a fixed level; a landing's second foot */
  toe?: { delayS: number; depth: number };
  /** the sole meeting the ground: a few ms of pink noise high up (Hz), so a step isn't muffled */
  snap?: { hz: number; releaseS: number; depth: Depth };
  /** sheet metal under you: the heel through a short comb (s), hollow; its feedback low, so it never rings a note */
  hollow?: { timeS: number; feedback: number; mix: number };
  /**
   * grains: noise high up, opened and shut by a random gate about `clockHz` times a second: stones, or drips. Random,
   * so the grains fall somewhere else in every step; a fixed beat under it would buzz, the same in every step
   */
  grit?: { hz: number; q: number; clockHz: number; delayS: number; releaseS: number; depth: Depth };
  /** a band of noise with a soft front (Hz): grass brushing the shoe, or water pushed aside, its band rising `riseHz` */
  brush?: { hz: number; q: number; attackS: number; releaseS: number; riseHz?: number; depth: Depth };
  mix: Mix;
}

/** The recipe's modules, by the name `sound set` types (`sound set step-hard heel-band.q 1.3`). */
const STEP_PART = {
  PINK: 'pink',
  HEEL_BAND: 'heel-band',
  HEEL_LEVEL: 'heel-level',
  HEEL_AMP: 'heel-amp',
  HEEL_HARD: 'heel-hard',
  TOE_AMP: 'toe-amp',
  HOLLOW: 'hollow',
  SNAP_BAND: 'snap-band',
  SNAP_LEVEL: 'snap-level',
  SNAP_AMP: 'snap-amp',
  SNAP_HARD: 'snap-hard',
  GRIT_BAND: 'grit-band',
  GRIT_GATE: 'grit-gate',
  GRIT_CLOCK: 'grit-clock',
  GRIT_CLOCK_LOW: 'grit-clock-low',
  GRIT_DRIVE: 'grit-drive',
  GRIT_BOOST: 'grit-boost',
  GRIT_CLIP: 'grit-clip',
  GRIT_DEPTH: 'grit-depth',
  GRIT_LEVEL: 'grit-level',
  GRIT_AMP: 'grit-amp',
  GRIT_HARD: 'grit-hard',
  BRUSH_BAND: 'brush-band',
  BRUSH_RISE: 'brush-rise',
  BRUSH_LEVEL: 'brush-level',
  BRUSH_AMP: 'brush-amp',
  BRUSH_HARD: 'brush-hard',
} as const;
type Part = (typeof STEP_PART)[keyof typeof STEP_PART];
const P = STEP_PART;

/** The footstep recipe: one member's patch, a one-shot placed at the feet. */
function step(s: Step): Patch {
  const modules: Partial<Record<Part, Module>> = {};
  const wires: Wire<Part>[] = [];
  const variation: Variation<Part>[] = [];
  const add = (part: Part, mod: Module) => {
    modules[part] = mod;
  };
  const wire = (from: Part, to: Part | typeof OUT, knob?: Knob) => {
    wires.push(knob ? { from, to, knob } : { from, to });
  };
  const vary = (module: Part, knob: Knob, share: number, group?: string) => {
    variation.push(group ? { module, knob, share, group } : { module, knob, share });
  };
  // how hard the step is, onto a layer's envelope depth. The input replaces the depth, so the roll goes on the
  // input's two ends together (each layer its own roll: the balance of heel and snap differs step to step)
  const hardness = (hard: Part, amp: Part, d: Depth, share: number) => {
    add(hard, {
      kind: KIND.INPUT,
      input: GAME_INPUT.IMPACT,
      toMin: d.from,
      toMax: d.to,
      curve: CURVE.LINEAR,
      smoothS: 0,
    });
    wire(hard, amp, KNOB.DEPTH);
    vary(hard, KNOB.TO_MIN, share, hard);
    vary(hard, KNOB.TO_MAX, share, hard);
  };
  add(P.PINK, { kind: KIND.NOISE, colour: NOISE.PINK }); // each play starts at its own place in the noise

  const { heel } = s;
  add(P.HEEL_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: heel.hz, q: heel.q });
  add(P.HEEL_LEVEL, { kind: KIND.GAIN, gain: 0 });
  add(P.HEEL_AMP, { kind: KIND.ENVELOPE, attackS: 0.002, holdS: 0.006, releaseS: heel.releaseS, depth: heel.depth.to });
  wire(P.PINK, P.HEEL_BAND);
  wire(P.HEEL_BAND, P.HEEL_LEVEL);
  wire(P.HEEL_AMP, P.HEEL_LEVEL, KNOB.GAIN);
  // each step's weight: a little heavier or lighter, as a foot comes down, ±2 dB and a heel a little longer or shorter.
  // A playtest heard ±1 dB as repetitive; much more and a walk would limp
  hardness(P.HEEL_HARD, P.HEEL_AMP, heel.depth, 0.25);
  vary(P.HEEL_AMP, KNOB.RELEASE_S, 0.15);
  vary(P.HEEL_BAND, KNOB.CUTOFF_HZ, 0.12); // ±2 semitones of a noise band: a spread, never a note

  if (s.toe) {
    // a second envelope on the heel's level: they add, as the car door's latch opens and closes on one level
    add(P.TOE_AMP, {
      kind: KIND.ENVELOPE,
      delayS: s.toe.delayS,
      attackS: 0.003,
      releaseS: heel.releaseS * 0.8,
      depth: s.toe.depth,
    });
    wire(P.TOE_AMP, P.HEEL_LEVEL, KNOB.GAIN);
    vary(P.TOE_AMP, KNOB.DELAY_S, 0.25); // the gait's unevenness
    vary(P.TOE_AMP, KNOB.DEPTH, 0.3);
  }

  if (s.hollow) {
    add(P.HOLLOW, { kind: KIND.DELAY, ...s.hollow });
    wire(P.HEEL_LEVEL, P.HOLLOW);
    wire(P.HOLLOW, OUT);
    vary(P.HOLLOW, KNOB.TIME_S, 0.1); // where on the panel you stand
  } else wire(P.HEEL_LEVEL, OUT);

  if (s.snap) {
    const { snap } = s;
    add(P.SNAP_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: snap.hz, q: 0.8 });
    add(P.SNAP_LEVEL, { kind: KIND.GAIN, gain: 0 });
    add(P.SNAP_AMP, {
      kind: KIND.ENVELOPE,
      attackS: 0.001,
      holdS: 0.002,
      releaseS: snap.releaseS,
      depth: snap.depth.to,
    });
    wire(P.PINK, P.SNAP_BAND);
    wire(P.SNAP_BAND, P.SNAP_LEVEL);
    wire(P.SNAP_AMP, P.SNAP_LEVEL, KNOB.GAIN);
    wire(P.SNAP_LEVEL, OUT);
    hardness(P.SNAP_HARD, P.SNAP_AMP, snap.depth, 0.2);
    vary(P.SNAP_BAND, KNOB.CUTOFF_HZ, 0.15);
  }

  if (s.grit) {
    const { grit } = s;
    add(P.GRIT_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: grit.hz, q: grit.q });
    wire(P.PINK, P.GRIT_BAND);
    vary(P.GRIT_BAND, KNOB.CUTOFF_HZ, 0.15); // the stones under each step are other stones
    // the gate, as the lake's laps (ambience.ts): a rumble low-passed at the grains' pace, driven hard into a clip, so
    // it swings between shut and open at random; each play starts at its own place in the noise
    add(P.GRIT_GATE, { kind: KIND.GAIN, gain: 0.5 });
    add(P.GRIT_CLOCK, { kind: KIND.NOISE, colour: NOISE.BROWN });
    add(P.GRIT_CLOCK_LOW, { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: grit.clockHz, q: 0.71 });
    // a gain stops at 4, so the rumble takes two to reach the clip
    add(P.GRIT_DRIVE, { kind: KIND.GAIN, gain: 4 });
    add(P.GRIT_BOOST, { kind: KIND.GAIN, gain: 4 });
    add(P.GRIT_CLIP, { kind: KIND.SHAPER, drive: 0 });
    add(P.GRIT_DEPTH, { kind: KIND.GAIN, gain: 0.5 }); // ±1 clipped, onto the gate's 0.5: shut to open
    wire(P.GRIT_BAND, P.GRIT_GATE);
    wire(P.GRIT_CLOCK, P.GRIT_CLOCK_LOW);
    wire(P.GRIT_CLOCK_LOW, P.GRIT_DRIVE);
    wire(P.GRIT_DRIVE, P.GRIT_BOOST);
    wire(P.GRIT_BOOST, P.GRIT_CLIP);
    wire(P.GRIT_CLIP, P.GRIT_DEPTH);
    wire(P.GRIT_DEPTH, P.GRIT_GATE, KNOB.GAIN);
    vary(P.GRIT_CLOCK_LOW, KNOB.CUTOFF_HZ, 0.2); // the pace of the grains, step to step
    add(P.GRIT_LEVEL, { kind: KIND.GAIN, gain: 0 });
    add(P.GRIT_AMP, {
      kind: KIND.ENVELOPE,
      delayS: grit.delayS,
      attackS: 0.002,
      holdS: 0.02,
      releaseS: grit.releaseS,
      depth: grit.depth.to,
    });
    wire(P.GRIT_GATE, P.GRIT_LEVEL);
    wire(P.GRIT_AMP, P.GRIT_LEVEL, KNOB.GAIN);
    wire(P.GRIT_LEVEL, OUT);
    hardness(P.GRIT_HARD, P.GRIT_AMP, grit.depth, 0.2);
  }

  if (s.brush) {
    const { brush } = s;
    add(P.BRUSH_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: brush.hz, q: brush.q });
    wire(P.PINK, P.BRUSH_BAND);
    if (brush.riseHz) {
      // water parting: the band opens upward as the leg pushes through, and settles; broad noise, so a swish, not a pitch
      add(P.BRUSH_RISE, { kind: KIND.ENVELOPE, attackS: 0.1, releaseS: 0.12, depth: brush.riseHz });
      wire(P.BRUSH_RISE, P.BRUSH_BAND, KNOB.CUTOFF_HZ);
      vary(P.BRUSH_RISE, KNOB.DEPTH, 0.2);
    }
    add(P.BRUSH_LEVEL, { kind: KIND.GAIN, gain: 0 });
    add(P.BRUSH_AMP, {
      kind: KIND.ENVELOPE,
      attackS: brush.attackS,
      holdS: 0.02,
      releaseS: brush.releaseS,
      depth: brush.depth.to,
    });
    wire(P.BRUSH_BAND, P.BRUSH_LEVEL);
    wire(P.BRUSH_AMP, P.BRUSH_LEVEL, KNOB.GAIN);
    wire(P.BRUSH_LEVEL, OUT);
    hardness(P.BRUSH_HARD, P.BRUSH_AMP, brush.depth, 0.15);
    vary(P.BRUSH_BAND, KNOB.CUTOFF_HZ, 0.12);
  }

  // the parts a member doesn't name are left out
  return { modules: modules as Record<Part, Module>, wires, isLoop: false, variation, mix: s.mix };
}

// Placed at the feet. Full volume inside 6 m: the camera on foot is 6.2 m back at its normal zoom (camera-rig.ts) and
// 1.6 m above them in first person, so both hear the same step; zoomed out to 12 m it is half as loud. The lowest tier:
// a step says nothing the player doesn't see, and one lost to a crash or a prop goes unheard; played two to five times
// a second, on a higher tier it would take their voices. Two at once: a wading step's tail meets the next. The
// cooldown is under a run's 0.19 s between steps, and swallows a foot reported twice in a frame's jitter.
const STEP_MIX: Mix = {
  bus: BUS.EFFECTS,
  gainDb: -23, // a playtest found -20 a little forward
  positional: true,
  referenceM: 6,
  maxM: 30,
  maxVoices: 2,
  cooldownS: 0.12,
  priority: PRIORITY.AMBIENT,
};

/** Each ground's step. */
export const STEPS: Readonly<Record<StepGround, Patch>> = {
  // asphalt, concrete, paving: a tight heel and toe, a crisp sole. About 0.09 s
  [StepGround.HARD]: step({
    heel: { hz: 240, q: 1.1, releaseS: 0.045, depth: { from: 0.3, to: 0.9 } },
    toe: { delayS: 0.045, depth: 0.25 },
    snap: { hz: 2600, releaseS: 0.014, depth: { from: 0.1, to: 0.4 } }, // running is brighter
    mix: STEP_MIX,
  }),
  // gravel and unpaved: a softer heel, the click mostly swallowed, and stones grinding a little longer than the step
  [StepGround.GRAVEL]: step({
    heel: { hz: 200, q: 1, releaseS: 0.05, depth: { from: 0.3, to: 0.8 } },
    toe: { delayS: 0.05, depth: 0.2 },
    snap: { hz: 1800, releaseS: 0.012, depth: { from: 0.04, to: 0.16 } },
    // grains fast (about 110 a second): stones, not the crash's crumple (19–41 Hz, 700–1900 Hz) or debris (6–11 Hz).
    // The random gate is open about half the time, where two square ones were a quarter: 3 dB less depth for as loud
    grit: { hz: 2900, q: 0.8, clockHz: 110, delayS: 0.004, releaseS: 0.11, depth: { from: 0.14, to: 0.56 } },
    mix: STEP_MIX,
  }),
  // grass: a dull, lower heel, no sole click, and the blades brushing the shoe with a soft front for the top end
  [StepGround.GRASS]: step({
    heel: { hz: 170, q: 0.9, releaseS: 0.06, depth: { from: 0.2, to: 0.6 } },
    toe: { delayS: 0.06, depth: 0.15 },
    brush: { hz: 3400, q: 0.6, attackS: 0.012, releaseS: 0.09, depth: { from: 0.06, to: 0.26 } },
    mix: STEP_MIX,
  }),
  // a car's roof or bonnet: the panel flexing, a hollow "dunk" from a short comb at about 180 Hz. Feedback 0.4 keeps
  // its peaks about 7 dB over its dips and its tail near 50 ms: hollow, never a pot's ring. A hard sole's tick on
  // painted steel at 3 kHz, clear of the car door's latch (1.9 kHz) and the tin prop's crunch (1.6–2.4 kHz)
  [StepGround.METAL]: step({
    heel: { hz: 190, q: 1, releaseS: 0.05, depth: { from: 0.4, to: 1.0 } },
    toe: { delayS: 0.04, depth: 0.3 },
    hollow: { timeS: 0.0055, feedback: 0.4, mix: 0.45 },
    snap: { hz: 3000, releaseS: 0.01, depth: { from: 0.08, to: 0.3 } },
    mix: STEP_MIX,
  }),
  // wading: the leg's low push, water swept aside in a band rising from about 480 Hz to 1 kHz, and a few drips falling
  // back. About 0.3 s; nothing like the car's splash (a 90 Hz slap, 900–1500 Hz, a 0.6 s patter at 3 kHz)
  [StepGround.WATER]: step({
    heel: { hz: 170, q: 0.9, releaseS: 0.08, depth: { from: 0.15, to: 0.45 } },
    brush: { hz: 480, q: 0.9, attackS: 0.02, releaseS: 0.2, riseHz: 600, depth: { from: 0.3, to: 0.9 } },
    // drips about 20 a second, at random: drops, not a flutter
    grit: { hz: 2000, q: 1.2, clockHz: 20, delayS: 0.08, releaseS: 0.14, depth: { from: 0.03, to: 0.15 } },
    mix: STEP_MIX,
  }),
};

// Landing from a jump on the ground: both feet, 22 ms apart, longer than a step, as hard as the fall. Its weight at
// 220 Hz, broad, inside the 150 to 300 Hz a phone plays, so a phone keeps the thump: longer through its release, not
// lower. Pink, two-footed and with a snap: the knock-down's thud is brown 200 Hz over 0.12 s with nothing above 2 kHz
export const stepLand = step({
  heel: { hz: 220, q: 0.8, releaseS: 0.09, depth: { from: 0.4, to: 1.4 } },
  toe: { delayS: 0.022, depth: 0.6 },
  snap: { hz: 2300, releaseS: 0.016, depth: { from: 0.15, to: 0.5 } },
  mix: { ...STEP_MIX, maxVoices: 1, cooldownS: 0.3 },
});
