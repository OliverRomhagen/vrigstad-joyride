// The drift's mini-turbo (#1186), as the player hears it step up and fire: each level has sounds of its own, as a
// real car's would. Charging, at each spark it reaches, the engine half lifts and its own overrun crackles, then it
// steps up a little higher (chargeShares and CHARGE_LET_OFF_S in revs.ts), and the exhaust backfires with a crack,
// once at the blue and twice, deeper, at the orange (turboLevelUpBlue, turboLevelUpOrange). Firing, it is a whoff: a
// short breath of air closing down over a soft low thump, the orange's longer and heavier than the blue's
// (turboKickBlue, turboKickOrange). While the boost runs the engine lifts its revs and opens up, and crackles as it
// runs out (boostShares in revs.ts, the engine's `boost-open`). Levels set by measuring; to be tuned by ear. Plain data.
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, type Patch, PRIORITY } from './patch';

/** The whoff's modules, by the name `sound set` types. */
const WHOFF = {
  SUB: 'sub',
  SUB_DROP: 'sub-drop',
  SUB_LEVEL: 'sub-level',
  SUB_AMP: 'sub-amp',
  AIR: 'air',
  AIR_BAND: 'air-band',
  AIR_SWEEP: 'air-sweep',
  SUB_OCTAVE: 'sub-octave',
  SUB_OCTAVE_LEVEL: 'sub-octave-level',
  CHUFF: 'chuff',
  CHUFF_LEVEL: 'chuff-level',
  CHUFF_AMP: 'chuff-amp',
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
  /** the air's top once it has closed (Hz), and how long it takes to close from AIR_SWEEP_HZ above (s) */
  airHz: number;
  sweepS: number;
  /** the air's hold and fall (s), and its level; the chuff's fall (s) */
  airHoldS: number;
  airReleaseS: number;
  air: number;
  chuffS: number;
  gainDb: number;
}

/** how far above its top the whoff's air opens, as it starts (Hz): near 1.2 kHz, where a phone hears its front */
const AIR_SWEEP_HZ = 900;
/** the sub and its octave are rolled together under this name, so the octave stays an octave */
const PITCH_GROUP = 'pitch';
/** the whoff's chuff, its first breath at 1.2 kHz: this share of the air's level, about 6 dB under it */
const CHUFF_SHARE = 0.5;

function whoff(w: Whoff): Patch {
  return definePatch({
    modules: {
      [WHOFF.SUB]: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: w.subHz },
      // a couple of semitones: a thump settling; a drop of an octave is a synth's bloop
      [WHOFF.SUB_DROP]: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: w.dropS, depth: w.dropHz },
      [WHOFF.SUB_LEVEL]: { kind: KIND.GAIN, gain: 0 },
      // a soft front, a few hundredths of a second: a whoff, where an instant one would be a knock
      [WHOFF.SUB_AMP]: { kind: KIND.ENVELOPE, attackS: 0.025, holdS: w.holdS, releaseS: w.releaseS, depth: w.level },
      // an octave up at half its level: the weight in a band a phone plays
      [WHOFF.SUB_OCTAVE]: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: w.subHz, ratio: 2 },
      [WHOFF.SUB_OCTAVE_LEVEL]: { kind: KIND.GAIN, gain: 0.5 },
      // pink: brown has nothing left above its sweep's front
      [WHOFF.AIR]: { kind: KIND.NOISE, colour: NOISE.PINK },
      [WHOFF.AIR_BAND]: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: w.airHz, q: 0.7 },
      // the low-pass closing on the air is the "wh-off" itself, and its open front is where a phone hears it
      [WHOFF.AIR_SWEEP]: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: w.sweepS, depth: AIR_SWEEP_HZ },
      [WHOFF.AIR_LEVEL]: { kind: KIND.GAIN, gain: 0 },
      // under a tenth of a second: a breath, where a held sweep was the whoosh that read as wind
      [WHOFF.CHUFF]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1200, q: 0.5 },
      [WHOFF.CHUFF_LEVEL]: { kind: KIND.GAIN, gain: 0 },
      [WHOFF.CHUFF_AMP]: { kind: KIND.ENVELOPE, attackS: 0.003, releaseS: w.chuffS, depth: w.air * CHUFF_SHARE },
      [WHOFF.AIR_AMP]: {
        kind: KIND.ENVELOPE,
        attackS: 0.015,
        holdS: w.airHoldS,
        releaseS: w.airReleaseS,
        depth: w.air,
      },
    },
    wires: [
      { from: WHOFF.SUB, to: WHOFF.SUB_LEVEL },
      { from: WHOFF.SUB_DROP, to: WHOFF.SUB_OCTAVE, knob: KNOB.FREQUENCY_HZ },
      { from: WHOFF.SUB_OCTAVE, to: WHOFF.SUB_OCTAVE_LEVEL },
      { from: WHOFF.SUB_OCTAVE_LEVEL, to: WHOFF.SUB_LEVEL },
      { from: WHOFF.SUB_DROP, to: WHOFF.SUB, knob: KNOB.FREQUENCY_HZ },
      { from: WHOFF.SUB_AMP, to: WHOFF.SUB_LEVEL, knob: KNOB.GAIN },
      { from: WHOFF.SUB_LEVEL, to: OUT },
      { from: WHOFF.AIR, to: WHOFF.AIR_BAND },
      { from: WHOFF.AIR_SWEEP, to: WHOFF.AIR_BAND, knob: KNOB.CUTOFF_HZ },
      { from: WHOFF.AIR_BAND, to: WHOFF.AIR_LEVEL },
      { from: WHOFF.AIR_AMP, to: WHOFF.AIR_LEVEL, knob: KNOB.GAIN },
      { from: WHOFF.AIR_LEVEL, to: OUT },
      { from: WHOFF.AIR, to: WHOFF.CHUFF },
      { from: WHOFF.CHUFF, to: WHOFF.CHUFF_LEVEL },
      { from: WHOFF.CHUFF_AMP, to: WHOFF.CHUFF_LEVEL, knob: KNOB.GAIN },
      { from: WHOFF.CHUFF_LEVEL, to: OUT },
    ],
    isLoop: false,
    variation: [
      { module: WHOFF.SUB, knob: KNOB.FREQUENCY_HZ, share: 0.05, group: PITCH_GROUP },
      { module: WHOFF.SUB_OCTAVE, knob: KNOB.FREQUENCY_HZ, share: 0.05, group: PITCH_GROUP },
      { module: WHOFF.AIR_BAND, knob: KNOB.CUTOFF_HZ, share: 0.1 },
    ],
    // part of the engine, on its bus. Set by measuring (docs/plans/audio.md): its air within about 6 dB of the engine's
    // pull in the band a phone plays (150 Hz to 2 kHz), its sub well under the engine's, so headphones don't boom
    mix: {
      bus: BUS.ENGINE,
      gainDb: w.gainDb,
      positional: true,
      referenceM: 12,
      maxM: 80,
      maxVoices: 1,
      cooldownS: 0.5,
      priority: PRIORITY.REWARD, // the payoff of a drift: kept over the player's own actions, the engine's included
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
  level: 0.15,
  airHz: 300,
  sweepS: 0.15,
  airHoldS: 0.03,
  airReleaseS: 0.18,
  air: 2.7,
  chuffS: 0.06,
  gainDb: -15,
});
/** The orange's: lower, longer and louder. */
export const turboKickOrange = whoff({
  subHz: 42,
  dropHz: 5,
  dropS: 0.12,
  holdS: 0.08,
  releaseS: 0.6,
  level: 0.2,
  airHz: 250,
  sweepS: 0.28,
  airHoldS: 0.06,
  airReleaseS: 0.3,
  air: 2.5,
  chuffS: 0.08,
  gainDb: -12,
});

/** The backfire's modules, by the name `sound set` types: a bang's low body and its crack, twice for the orange. */
const BANG = {
  BODY: 'body',
  BODY_BAND: 'body-band',
  BODY_LIFT: 'body-lift',
  BODY_LEVEL: 'body-level',
  BODY_AMP: 'body-amp',
  BODY_AGAIN: 'body-again',
  CRACK: 'crack',
  CRACK_BAND: 'crack-band',
  CRACK_LEVEL: 'crack-level',
  CRACK_AMP: 'crack-amp',
  CRACK_AGAIN: 'crack-again',
  SNAP: 'snap',
  SNAP_BAND: 'snap-band',
  SNAP_LEVEL: 'snap-level',
  SNAP_AMP: 'snap-amp',
  SNAP_AGAIN: 'snap-again',
  SNAP_BOOST: 'snap-boost',
  PIPE: 'pipe',
} as const;

/** What one spark's backfire is made of. */
interface Backfire {
  /** the bang's low body (Hz) and its level */
  bodyHz: number;
  body: number;
  /** the pop on its front, in the band of the engine's own overrun pops, and its level */
  crack: number;
  /** the shock wave's snap, 1 to 6 kHz: its level and how fast it dies (s); what makes it a crack, not a thump */
  snap: number;
  snapS: number;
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
      // a plain lift where a waveshaper was: its grit was heard as a digital crackle in a playtest, and its gain is kept
      [BANG.BODY_LIFT]: { kind: KIND.GAIN, gain: 3 },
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
      [BANG.SNAP_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2500, q: 0.5 },
      [BANG.SNAP_LEVEL]: { kind: KIND.GAIN, gain: 0 },
      [BANG.SNAP_AMP]: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: b.snapS, depth: 1 },
      [BANG.SNAP_AGAIN]: {
        kind: KIND.ENVELOPE,
        delayS: b.againS,
        attackS: 0.001,
        releaseS: b.snapS,
        depth: b.again,
      },
      // its level after the envelopes, so the orange's two snaps together stay in a gain's range
      [BANG.SNAP_BOOST]: { kind: KIND.GAIN, gain: b.snap },
      // the engine's pipe (engine.ts): its ring is what makes a bang an exhaust's
      [BANG.PIPE]: { kind: KIND.DELAY, timeS: 0.009, feedback: 0.4, mix: 0.4 },
    },
    wires: [
      { from: BANG.BODY, to: BANG.BODY_BAND },
      { from: BANG.BODY_BAND, to: BANG.BODY_LEVEL },
      { from: BANG.BODY_AMP, to: BANG.BODY_LEVEL, knob: KNOB.GAIN },
      { from: BANG.BODY_AGAIN, to: BANG.BODY_LEVEL, knob: KNOB.GAIN },
      // after the level, so the grit follows the bang's loudness: hardest at its front
      { from: BANG.BODY_LEVEL, to: BANG.BODY_LIFT },
      { from: BANG.BODY_LIFT, to: BANG.PIPE },
      { from: BANG.CRACK, to: BANG.CRACK_BAND },
      { from: BANG.CRACK_BAND, to: BANG.CRACK_LEVEL },
      { from: BANG.CRACK_AMP, to: BANG.CRACK_LEVEL, knob: KNOB.GAIN },
      { from: BANG.CRACK_AGAIN, to: BANG.CRACK_LEVEL, knob: KNOB.GAIN },
      { from: BANG.CRACK_LEVEL, to: BANG.PIPE },
      { from: BANG.CRACK, to: BANG.SNAP_BAND },
      { from: BANG.SNAP_BAND, to: BANG.SNAP_LEVEL },
      { from: BANG.SNAP_AMP, to: BANG.SNAP_LEVEL, knob: KNOB.GAIN },
      { from: BANG.SNAP_AGAIN, to: BANG.SNAP_LEVEL, knob: KNOB.GAIN },
      { from: BANG.SNAP_LEVEL, to: BANG.SNAP_BOOST },
      { from: BANG.SNAP_BOOST, to: BANG.PIPE },
      { from: BANG.PIPE, to: OUT },
    ],
    isLoop: false,
    variation: [
      { module: BANG.BODY_BAND, knob: KNOB.CUTOFF_HZ, share: 0.1 },
      { module: BANG.CRACK_BAND, knob: KNOB.CUTOFF_HZ, share: 0.15 },
      { module: BANG.SNAP_BAND, knob: KNOB.CUTOFF_HZ, share: 0.2 },
    ],
    // the engine's own, on its bus. Set by measuring: its snap within about 6 dB of a drift's tyre squeal above 2 kHz,
    // which it plays over, its body under the engine's. The steps are over a second apart, so the cooldown only keeps
    // a spark flickering at its threshold from banging twice
    mix: {
      bus: BUS.ENGINE,
      gainDb: b.gainDb,
      positional: true,
      referenceM: 12,
      maxM: 80,
      maxVoices: 1,
      cooldownS: 0.3,
      priority: PRIORITY.REWARD, // the drift earning its next spark
    },
  });
}

/** The blue spark reached: one backfire. */
export const turboLevelUpBlue = backfire({
  bodyHz: 200,
  body: 1.6,
  crack: 0.25,
  snap: 2.4,
  snapS: 0.012,
  againS: 0,
  again: 0,
  gainDb: -15,
});
/** The orange: a deeper, louder bang, and a second after it. */
export const turboLevelUpOrange = backfire({
  bodyHz: 150,
  body: 2.1,
  crack: 0.35,
  snap: 3.2,
  snapS: 0.015,
  againS: 0.09,
  again: 0.7,
  gainDb: -15,
});
