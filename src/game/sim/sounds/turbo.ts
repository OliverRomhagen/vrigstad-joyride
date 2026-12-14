// The drift's mini-turbo (#1186), as the player hears it step up and fire. Charging, each spark it reaches is a short
// rising buzz, the orange a fifth above the blue and starting where the blue ended, so it reads as a level gained
// (turboLevelUp). Firing, it booms: a kick drum's sine dropping into place, pushed into grit so a phone, which plays
// nothing at 50 Hz, still hears its weight in the harmonics; an exhaust's crack on top and its rumble after
// (turboKickBlue, turboKickOrange). The engine's revs lifting while it runs, and its crackle as it runs out, are the
// engine's own sound (boostShares in revs.ts). Shaped by the sound designer; to be tuned by ear. Plain data.
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, type Patch } from './patch';

/** The boom's modules, by the name `sound set` types. */
const KICK = {
  BOOM: 'boom',
  BOOM_DROP: 'boom-drop',
  BOOM_DRIVE: 'boom-drive',
  BOOM_AMP: 'boom-amp',
  BOOM_GRIT: 'boom-grit',
  BOOM_LEVEL: 'boom-level',
  BARK: 'bark',
  BARK_BAND: 'bark-band',
  BARK_LEVEL: 'bark-level',
  BARK_AMP: 'bark-amp',
  TAIL: 'tail',
  TAIL_BAND: 'tail-band',
  TAIL_LEVEL: 'tail-level',
  TAIL_AMP: 'tail-amp',
} as const;

/** What one spark's boom is made of. Its times and grit are read as the sound is built, so each spark has its own. */
interface Kick {
  /** the boom's pitch once it has dropped (Hz): higher sounds smaller */
  boomHz: number;
  /** how far above that it starts, and how long it takes to fall (Hz, s) */
  dropHz: number;
  dropS: number;
  /** how long the boom holds and dies away (s), and how hard it is pushed into grit, 0 to 1 */
  holdS: number;
  releaseS: number;
  drive: number;
  level: number;
  /** the exhaust's crack: its band (Hz) and level */
  barkHz: number;
  bark: number;
  /** the exhaust's rumble after it: its rise, hold and fall (s) and level */
  tail: { attackS: number; holdS: number; releaseS: number; depth: number };
  gainDb: number;
}

function kick(k: Kick): Patch {
  return definePatch({
    modules: {
      [KICK.BOOM]: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: k.boomHz },
      // quick, so it lands as a punch: a phone hears only the top of a drop, and a slow one there is a plop
      [KICK.BOOM_DROP]: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: k.dropS, depth: k.dropHz },
      [KICK.BOOM_DRIVE]: { kind: KIND.GAIN, gain: 0 },
      // before the shaper, so the grit cleans up as the boom fades, as an exhaust's does
      [KICK.BOOM_AMP]: { kind: KIND.ENVELOPE, attackS: 0.002, holdS: k.holdS, releaseS: k.releaseS, depth: 1 },
      [KICK.BOOM_GRIT]: { kind: KIND.SHAPER, drive: k.drive },
      [KICK.BOOM_LEVEL]: { kind: KIND.GAIN, gain: k.level },
      [KICK.BARK]: { kind: KIND.NOISE, colour: NOISE.PINK },
      [KICK.BARK_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: k.barkHz, q: 0.8 },
      [KICK.BARK_LEVEL]: { kind: KIND.GAIN, gain: 0 },
      [KICK.BARK_AMP]: { kind: KIND.ENVELOPE, attackS: 0.001, holdS: 0.015, releaseS: 0.06, depth: k.bark },
      [KICK.TAIL]: { kind: KIND.NOISE, colour: NOISE.BROWN },
      // a band a phone plays: below 150 Hz the rumble would be a click on its speaker
      [KICK.TAIL_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 200, q: 0.7 },
      [KICK.TAIL_LEVEL]: { kind: KIND.GAIN, gain: 0 },
      [KICK.TAIL_AMP]: { kind: KIND.ENVELOPE, delayS: 0.02, ...k.tail },
    },
    wires: [
      { from: KICK.BOOM, to: KICK.BOOM_DRIVE },
      { from: KICK.BOOM_DROP, to: KICK.BOOM, knob: KNOB.FREQUENCY_HZ },
      { from: KICK.BOOM_AMP, to: KICK.BOOM_DRIVE, knob: KNOB.GAIN },
      { from: KICK.BOOM_DRIVE, to: KICK.BOOM_GRIT },
      { from: KICK.BOOM_GRIT, to: KICK.BOOM_LEVEL },
      { from: KICK.BOOM_LEVEL, to: OUT },
      { from: KICK.BARK, to: KICK.BARK_BAND },
      { from: KICK.BARK_BAND, to: KICK.BARK_LEVEL },
      { from: KICK.BARK_AMP, to: KICK.BARK_LEVEL, knob: KNOB.GAIN },
      { from: KICK.BARK_LEVEL, to: OUT },
      { from: KICK.TAIL, to: KICK.TAIL_BAND },
      { from: KICK.TAIL_BAND, to: KICK.TAIL_LEVEL },
      { from: KICK.TAIL_AMP, to: KICK.TAIL_LEVEL, knob: KNOB.GAIN },
      { from: KICK.TAIL_LEVEL, to: OUT },
    ],
    isLoop: false,
    variation: [
      { module: KICK.BOOM, knob: KNOB.FREQUENCY_HZ, share: 0.06 },
      { module: KICK.BARK_BAND, knob: KNOB.CUTOFF_HZ, share: 0.15 },
      { module: KICK.TAIL_BAND, knob: KNOB.CUTOFF_HZ, share: 0.1 },
    ],
    // part of the engine, on its bus: it follows the engine's fader, a few dB over its loop (−12)
    mix: {
      bus: BUS.ENGINE,
      gainDb: k.gainDb,
      positional: true,
      referenceM: 12,
      maxM: 80,
      maxVoices: 1,
      cooldownS: 0.5,
      priority: 8, // a reward, level with the engine: above the player's own actions
    },
  });
}

/** The boom as the blue spark's boost fires. */
export const turboKickBlue = kick({
  boomHz: 62,
  dropHz: 160,
  dropS: 0.045,
  holdS: 0.02,
  releaseS: 0.25,
  drive: 0.08,
  level: 0.6,
  barkHz: 600,
  bark: 0.45,
  tail: { attackS: 0.02, holdS: 0.04, releaseS: 0.35, depth: 0.4 },
  gainDb: -10,
});
/** The orange's: bigger in every way, lower, longer and grittier, with a rumble that runs on into the boost. */
export const turboKickOrange = kick({
  boomHz: 48,
  dropHz: 240,
  dropS: 0.06,
  holdS: 0.05,
  releaseS: 0.5,
  drive: 0.2,
  level: 0.8,
  barkHz: 450,
  bark: 0.7,
  tail: { attackS: 0.03, holdS: 0.1, releaseS: 0.7, depth: 0.75 },
  gainDb: -7,
});

/** The level-up buzz's modules, by the name `sound set` types. */
const ZAP = {
  HZ: 'zap-hz',
  RISE: 'zap-rise',
  RISE_HZ: 'zap-rise-hz',
  TONE: 'zap',
  OCTAVE: 'zap-octave',
  OCTAVE_LEVEL: 'zap-octave-level',
  SUM: 'zap-sum',
  FLUTTER: 'flutter',
  FLUTTER_LFO: 'flutter-lfo',
  LEVEL: 'zap-level',
  AMP: 'zap-amp',
  LOUD: 'zap-loud',
} as const;

// The spark it reached (GAME_INPUT.SPARK) sets the pitch: the blue chirps up from 440 to 660 Hz, the orange from 660
// to 990, so the orange starts where the blue ended. A pitched, pulsing tone carries over the squeal's noise without
// being high or harsh, which keeps it soft on a phone. Its pitch isn't varied: it says which level was reached.
export const turboLevelUp = definePatch({
  modules: {
    [ZAP.HZ]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPARK,
      toMin: 440,
      toMax: 990,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0,
    },
    // falls back to the spark's pitch from below it: a chirp up, by as far as the blue below the orange
    [ZAP.RISE]: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.08, depth: 0 },
    [ZAP.RISE_HZ]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPARK,
      toMin: -110,
      toMax: -330,
      curve: CURVE.LINEAR,
      smoothS: 0,
    },
    [ZAP.TONE]: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE },
    // an octave up, where a phone's speaker plays it
    [ZAP.OCTAVE]: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, ratio: 2 },
    [ZAP.OCTAVE_LEVEL]: { kind: KIND.GAIN, gain: 0.35 },
    [ZAP.SUM]: { kind: KIND.GAIN, gain: 1 },
    // swings between 0.2 and 1, 32 times a second: the buzz of a charge stepping up
    [ZAP.FLUTTER]: { kind: KIND.GAIN, gain: 0.6 },
    [ZAP.FLUTTER_LFO]: { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 32, depth: 0.4 },
    [ZAP.LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [ZAP.AMP]: { kind: KIND.ENVELOPE, attackS: 0.004, holdS: 0.06, releaseS: 0.18, depth: 0 },
    // the orange a little louder; from above 0, so `sound play turbo-level-up`, whose spark is 0, is heard too
    [ZAP.LOUD]: { kind: KIND.INPUT, input: GAME_INPUT.SPARK, toMin: 0.35, toMax: 0.7, curve: CURVE.LINEAR, smoothS: 0 },
  },
  wires: [
    { from: ZAP.HZ, to: ZAP.TONE, knob: KNOB.FREQUENCY_HZ },
    { from: ZAP.HZ, to: ZAP.OCTAVE, knob: KNOB.FREQUENCY_HZ },
    { from: ZAP.RISE_HZ, to: ZAP.RISE, knob: KNOB.DEPTH },
    { from: ZAP.RISE, to: ZAP.TONE, knob: KNOB.FREQUENCY_HZ },
    { from: ZAP.RISE, to: ZAP.OCTAVE, knob: KNOB.FREQUENCY_HZ },
    { from: ZAP.TONE, to: ZAP.SUM },
    { from: ZAP.OCTAVE, to: ZAP.OCTAVE_LEVEL },
    { from: ZAP.OCTAVE_LEVEL, to: ZAP.SUM },
    { from: ZAP.SUM, to: ZAP.FLUTTER },
    { from: ZAP.FLUTTER_LFO, to: ZAP.FLUTTER, knob: KNOB.GAIN },
    { from: ZAP.FLUTTER, to: ZAP.LEVEL },
    { from: ZAP.LOUD, to: ZAP.AMP, knob: KNOB.DEPTH },
    { from: ZAP.AMP, to: ZAP.LEVEL, knob: KNOB.GAIN },
    { from: ZAP.LEVEL, to: OUT },
  ],
  isLoop: false,
  // played twice a drift, so not the same each time; never its pitch, which says the level
  variation: [{ module: ZAP.FLUTTER_LFO, knob: KNOB.RATE_HZ, share: 0.1 }],
  // the steps are over a second apart: the cooldown only keeps a spark flickering at its threshold from buzzing twice
  mix: {
    bus: BUS.EFFECTS,
    gainDb: -11,
    positional: true,
    referenceM: 12,
    maxM: 60,
    maxVoices: 1,
    cooldownS: 0.3,
    priority: 7, // over the tyres it rides on, under the boom
  },
});
