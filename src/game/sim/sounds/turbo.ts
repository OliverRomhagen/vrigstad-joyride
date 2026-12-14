// The drift's mini-turbo (#1186), as the player hears it step up and fire: each level has sounds of its own, as a
// real car's would. Charging, at each spark it reaches the engine strains a step higher and lets off for a moment, so
// its own overrun crackles (chargeShares and CHARGE_LET_OFF_S in revs.ts), and the exhaust backfires, once at the
// blue and twice, deeper, at the orange (turboLevelUpBlue, turboLevelUpOrange). Firing, it is a deep whoff: a bass
// thump with a soft front and a rush of low air under it, no crack and no grit, the orange's lower, longer and louder than the blue's (turboKickBlue, turboKickOrange).
// The engine's revs lifting while it runs, and its crackle as it runs out, are the engine's own sound (boostShares in
// revs.ts). To be tuned by ear. Plain data.
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, type Patch } from './patch';

/** The whoff's modules, by the name `sound set` types. */
const WHOFF = {
  SUB: 'sub',
  SUB_DROP: 'sub-drop',
  SUB_LEVEL: 'sub-level',
  SUB_AMP: 'sub-amp',
  AIR: 'air',
  AIR_BAND: 'air-band',
  AIR_SWEEP: 'air-sweep',
  AIR_LEVEL: 'air-level',
  AIR_AMP: 'air-amp',
} as const;

/** What one spark's whoff is made of. Its times are read as the sound is built, so each spark has its own. */
interface Whoff {
  /** the thump's pitch once it has settled (Hz), how far above that it starts, and how quickly it falls (Hz, s) */
  subHz: number;
  dropHz: number;
  dropS: number;
  /** the thump's hold and fall (s), and its level */
  holdS: number;
  releaseS: number;
  level: number;
  /** the low air's top once it has closed (Hz), and how long it takes to close from 350 Hz above (s) */
  airHz: number;
  sweepS: number;
  /** the low air's hold and fall (s), and its level */
  airHoldS: number;
  airReleaseS: number;
  air: number;
  gainDb: number;
}

/** how far above its top the whoff's air opens, as it starts (Hz) */
const AIR_SWEEP_HZ = 350;

function whoff(w: Whoff): Patch {
  return definePatch({
    modules: {
      [WHOFF.SUB]: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: w.subHz },
      // a couple of semitones: a thump settling; a drop of an octave is a synth's bloop
      [WHOFF.SUB_DROP]: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: w.dropS, depth: w.dropHz },
      [WHOFF.SUB_LEVEL]: { kind: KIND.GAIN, gain: 0 },
      // a soft front, a few hundredths of a second: a whoff, where an instant one would be a knock
      [WHOFF.SUB_AMP]: { kind: KIND.ENVELOPE, attackS: 0.025, holdS: w.holdS, releaseS: w.releaseS, depth: w.level },
      [WHOFF.AIR]: { kind: KIND.NOISE, colour: NOISE.BROWN },
      [WHOFF.AIR_BAND]: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: w.airHz, q: 0.7 },
      // the low-pass closing on the air is the "wh-off" itself, and its open front is where a phone hears it
      [WHOFF.AIR_SWEEP]: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: w.sweepS, depth: AIR_SWEEP_HZ },
      [WHOFF.AIR_LEVEL]: { kind: KIND.GAIN, gain: 0 },
      [WHOFF.AIR_AMP]: {
        kind: KIND.ENVELOPE,
        attackS: 0.04,
        holdS: w.airHoldS,
        releaseS: w.airReleaseS,
        depth: w.air,
      },
    },
    wires: [
      { from: WHOFF.SUB, to: WHOFF.SUB_LEVEL },
      { from: WHOFF.SUB_DROP, to: WHOFF.SUB, knob: KNOB.FREQUENCY_HZ },
      { from: WHOFF.SUB_AMP, to: WHOFF.SUB_LEVEL, knob: KNOB.GAIN },
      { from: WHOFF.SUB_LEVEL, to: OUT },
      { from: WHOFF.AIR, to: WHOFF.AIR_BAND },
      { from: WHOFF.AIR_SWEEP, to: WHOFF.AIR_BAND, knob: KNOB.CUTOFF_HZ },
      { from: WHOFF.AIR_BAND, to: WHOFF.AIR_LEVEL },
      { from: WHOFF.AIR_AMP, to: WHOFF.AIR_LEVEL, knob: KNOB.GAIN },
      { from: WHOFF.AIR_LEVEL, to: OUT },
    ],
    isLoop: false,
    variation: [
      { module: WHOFF.SUB, knob: KNOB.FREQUENCY_HZ, share: 0.05 },
      { module: WHOFF.AIR_BAND, knob: KNOB.CUTOFF_HZ, share: 0.1 },
    ],
    // part of the engine, on its bus: it follows the engine's fader, under its loop (−12): felt more than heard, as a real one is
    mix: {
      bus: BUS.ENGINE,
      gainDb: w.gainDb,
      positional: true,
      referenceM: 12,
      maxM: 80,
      maxVoices: 1,
      cooldownS: 0.5,
      priority: 8, // a reward, level with the engine: above the player's own actions
    },
  });
}

/** The whoff as the blue spark's boost fires. */
export const turboKickBlue = whoff({
  subHz: 55,
  dropHz: 6,
  dropS: 0.08,
  holdS: 0.04,
  releaseS: 0.35,
  level: 0.5,
  airHz: 220,
  sweepS: 0.15,
  airHoldS: 0.03,
  airReleaseS: 0.3,
  air: 0.85,
  gainDb: -15,
});
/** The orange's: lower, longer and louder. */
export const turboKickOrange = whoff({
  subHz: 42,
  dropHz: 5,
  dropS: 0.12,
  holdS: 0.08,
  releaseS: 0.6,
  level: 0.65,
  airHz: 180,
  sweepS: 0.28,
  airHoldS: 0.06,
  airReleaseS: 0.55,
  air: 1.2,
  gainDb: -12,
});

/** The backfire's modules, by the name `sound set` types: a bang's low body and its crack, twice for the orange. */
const BANG = {
  BODY: 'body',
  BODY_BAND: 'body-band',
  BODY_GRIT: 'body-grit',
  BODY_LEVEL: 'body-level',
  BODY_AMP: 'body-amp',
  BODY_AGAIN: 'body-again',
  CRACK: 'crack',
  CRACK_BAND: 'crack-band',
  CRACK_LEVEL: 'crack-level',
  CRACK_AMP: 'crack-amp',
  CRACK_AGAIN: 'crack-again',
  PIPE: 'pipe',
} as const;

/** What one spark's backfire is made of. */
interface Backfire {
  /** the bang's low body (Hz) and its level */
  bodyHz: number;
  body: number;
  /** the crack on its front, and its level */
  crack: number;
  /** a second bang this long after the first (s), at this share of it; 0 for one bang */
  againS: number;
  again: number;
  gainDb: number;
}

// A drift reaching a spark: the engine strains a step higher (chargeShares in revs.ts) and the exhaust backfires.
function backfire(b: Backfire): Patch {
  const bang = (delayS: number, depth: number, releaseS: number) =>
    ({ kind: KIND.ENVELOPE, delayS, attackS: 0.001, holdS: 0.01, releaseS, depth }) as const;
  return definePatch({
    modules: {
      [BANG.BODY]: { kind: KIND.NOISE, colour: NOISE.BROWN },
      [BANG.BODY_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: b.bodyHz, q: 0.9 },
      // a little: after the level, so the grit follows the bang's loudness; much more squares the whole fall off
      [BANG.BODY_GRIT]: { kind: KIND.SHAPER, drive: 0.1 },
      [BANG.BODY_LEVEL]: { kind: KIND.GAIN, gain: 0 },
      // short: a backfire pops, where a longer fall is a thud, such as a person knocked down
      [BANG.BODY_AMP]: bang(0, b.body, 0.07),
      [BANG.BODY_AGAIN]: bang(b.againS, b.body * b.again, 0.07),
      [BANG.CRACK]: { kind: KIND.NOISE, colour: NOISE.PINK },
      // the engine's own overrun pop's band (engine.ts), so it is the same exhaust
      [BANG.CRACK_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 650, q: 1.2 },
      [BANG.CRACK_LEVEL]: { kind: KIND.GAIN, gain: 0 },
      [BANG.CRACK_AMP]: bang(0, b.crack, 0.03),
      [BANG.CRACK_AGAIN]: bang(b.againS, b.crack * b.again, 0.03),
      // the engine's pipe (engine.ts): its ring is what makes a bang an exhaust's
      [BANG.PIPE]: { kind: KIND.DELAY, timeS: 0.009, feedback: 0.4, mix: 0.4 },
    },
    wires: [
      { from: BANG.BODY, to: BANG.BODY_BAND },
      { from: BANG.BODY_BAND, to: BANG.BODY_LEVEL },
      { from: BANG.BODY_AMP, to: BANG.BODY_LEVEL, knob: KNOB.GAIN },
      { from: BANG.BODY_AGAIN, to: BANG.BODY_LEVEL, knob: KNOB.GAIN },
      // after the level, so the grit follows the bang's loudness: hardest at its front
      { from: BANG.BODY_LEVEL, to: BANG.BODY_GRIT },
      { from: BANG.BODY_GRIT, to: BANG.PIPE },
      { from: BANG.CRACK, to: BANG.CRACK_BAND },
      { from: BANG.CRACK_BAND, to: BANG.CRACK_LEVEL },
      { from: BANG.CRACK_AMP, to: BANG.CRACK_LEVEL, knob: KNOB.GAIN },
      { from: BANG.CRACK_AGAIN, to: BANG.CRACK_LEVEL, knob: KNOB.GAIN },
      { from: BANG.CRACK_LEVEL, to: BANG.PIPE },
      { from: BANG.PIPE, to: OUT },
    ],
    isLoop: false,
    variation: [
      { module: BANG.BODY_BAND, knob: KNOB.CUTOFF_HZ, share: 0.1 },
      { module: BANG.CRACK_BAND, knob: KNOB.CUTOFF_HZ, share: 0.15 },
    ],
    // the engine's own, on its bus, well under its loop: the engine's own crackle carries the step, the bang only
    // marks it. The steps are over a second apart, so the cooldown only keeps a spark flickering at its threshold from
    // banging twice
    mix: {
      bus: BUS.ENGINE,
      gainDb: b.gainDb,
      positional: true,
      referenceM: 12,
      maxM: 80,
      maxVoices: 1,
      cooldownS: 0.3,
      priority: 7, // under the whoff
    },
  });
}

/** The blue spark reached: one backfire. */
export const turboLevelUpBlue = backfire({ bodyHz: 200, body: 1.2, crack: 0.25, againS: 0, again: 0, gainDb: -18 });
/** The orange: a deeper, louder bang, and a second after it. */
export const turboLevelUpOrange = backfire({
  bodyHz: 150,
  body: 1.6,
  crack: 0.35,
  againS: 0.09,
  again: 0.7,
  gainDb: -15,
});
