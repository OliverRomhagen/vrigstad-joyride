// The drift's mini-turbo firing (#1186): a whoosh that sweeps up and a whump under it, as it kicks in. The engine's
// revs lifting while it runs, and its crackle as it runs out, are the engine's own sound (boostShares in revs.ts): a
// lift of a tenth of the rev range is easy to miss on a phone, so the moment it fires gets a sound of its own. Shaped
// by the sound designer; to be tuned by ear. Plain data.
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE } from './kinds';
import { BUS, definePatch, OUT } from './patch';

/** The turbo kick's modules, by the name `sound set` types. */
const KICK = {
  AIR: 'air',
  WHOOSH_BAND: 'whoosh-band',
  WHOOSH_SWEEP: 'whoosh-sweep',
  WHOOSH_LEVEL: 'whoosh-level',
  WHOOSH_AMP: 'whoosh-amp',
  WHOOSH_SPARK: 'whoosh-spark',
  WHUMP: 'whump',
  WHUMP_BAND: 'whump-band',
  WHUMP_LEVEL: 'whump-level',
  WHUMP_AMP: 'whump-amp',
  WHUMP_SPARK: 'whump-spark',
} as const;

// The spark it was fired from (GAME_INPUT.SPARK, 0.5 the blue, 1 the orange) sets how loud: the orange is stronger
export const turboKick = definePatch({
  modules: {
    [KICK.AIR]: { kind: KIND.NOISE, colour: NOISE.PINK },
    [KICK.WHOOSH_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 500, q: 1.2 },
    // 500 Hz up to 1300 and back: a rusty exhaust's pfft, not a jet's whoosh, so the whump under it leads
    [KICK.WHOOSH_SWEEP]: { kind: KIND.ENVELOPE, attackS: 0.12, releaseS: 0.2, depth: 800 },
    [KICK.WHOOSH_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [KICK.WHOOSH_AMP]: { kind: KIND.ENVELOPE, attackS: 0.06, holdS: 0.06, releaseS: 0.25, depth: 0.9 },
    // from above 0, so `sound play turbo-kick`, whose spark is 0, is heard too: the blue at 0.6, the orange at 0.9
    [KICK.WHOOSH_SPARK]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPARK,
      toMin: 0.3,
      toMax: 0.9,
      curve: CURVE.LINEAR,
      smoothS: 0,
    },
    [KICK.WHUMP]: { kind: KIND.NOISE, colour: NOISE.BROWN },
    [KICK.WHUMP_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 120, q: 1.2 },
    [KICK.WHUMP_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [KICK.WHUMP_AMP]: { kind: KIND.ENVELOPE, attackS: 0.003, releaseS: 0.15, depth: 1.1 },
    [KICK.WHUMP_SPARK]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPARK,
      toMin: 0.4,
      toMax: 1.1,
      curve: CURVE.LINEAR,
      smoothS: 0,
    },
  },
  wires: [
    { from: KICK.AIR, to: KICK.WHOOSH_BAND },
    { from: KICK.WHOOSH_SWEEP, to: KICK.WHOOSH_BAND, knob: KNOB.CUTOFF_HZ },
    { from: KICK.WHOOSH_BAND, to: KICK.WHOOSH_LEVEL },
    { from: KICK.WHOOSH_AMP, to: KICK.WHOOSH_LEVEL, knob: KNOB.GAIN },
    { from: KICK.WHOOSH_SPARK, to: KICK.WHOOSH_AMP, knob: KNOB.DEPTH },
    { from: KICK.WHOOSH_LEVEL, to: OUT },
    { from: KICK.WHUMP, to: KICK.WHUMP_BAND },
    { from: KICK.WHUMP_BAND, to: KICK.WHUMP_LEVEL },
    { from: KICK.WHUMP_AMP, to: KICK.WHUMP_LEVEL, knob: KNOB.GAIN },
    { from: KICK.WHUMP_SPARK, to: KICK.WHUMP_AMP, knob: KNOB.DEPTH },
    { from: KICK.WHUMP_LEVEL, to: OUT },
  ],
  isLoop: false,
  variation: [{ module: KICK.WHOOSH_BAND, knob: KNOB.CUTOFF_HZ, share: 0.1 }],
  // part of the engine, on its bus: it follows the engine's fader
  mix: {
    bus: BUS.ENGINE,
    gainDb: -10,
    positional: true,
    referenceM: 12,
    maxM: 80,
    maxVoices: 1,
    cooldownS: 0.5,
    priority: 8, // a reward, level with the engine: above the player's own actions
  },
});
