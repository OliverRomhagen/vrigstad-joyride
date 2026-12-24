// The police siren (#1426) and the radio's squelch (#1924). A car in the chase wails from where it is, as its engine
// does, and is heard coming and going; a radio line is heard before it's read. Drafted in the sound studio's prototype
// (docs/plans/audio-studio/boards.js) and shaped by the sound designer from what Swedish police cars and their radio
// sound like, from memory, not from a recording: still to be tuned by ear. Plain data and functions.
import { MAX_STARS } from '#game/police';
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, PRIORITY } from './patch';

/** the speed of sound in air (m/s) */
const SOUND_MS = 343;
/**
 * GAME_INPUT.APPROACH spans this many cents each way: a police car closing at 40 m/s (144 km/h) is about 215 cents
 * sharp and one leaving as fast about 191 flat, so ±240 holds every chase with room
 */
const DOPPLER_CENTS = 240;
/** the wail's swing each way about the sweep's middle (Hz): 650 to 1390 Hz. The yelp swings as far */
const SWING_HZ = 370;

const share = (v: number) => Math.min(1, Math.max(0, v));
/** held short of the speed of sound, which no car here reaches: past it the formula turns over */
const subsonic = (v: number) => Math.min(SOUND_MS * 0.5, Math.max(-SOUND_MS * 0.5, v));

/**
 * How a siren is heard, as GAME_INPUT.APPROACH: 0.5 at rest, above it sharper and below it flatter. `sourceMs` is how
 * fast the siren comes toward the ears (negative as it goes), `earsMs` how fast the ears go toward it. Doppler,
 * f · (c + ears) / (c − source), in cents over DOPPLER_CENTS.
 */
export function approachShare(sourceMs: number, earsMs = 0): number {
  const cents = 1200 * Math.log2((SOUND_MS + subsonic(earsMs)) / (SOUND_MS - subsonic(sourceMs)));
  return share(0.5 + cents / (2 * DOPPLER_CENTS));
}

/** The siren's modules, by the name `sound set` types. */
const SIREN = {
  TONE: 'tone',
  WAIL: 'wail',
  WAIL_DEPTH: 'wail-depth',
  YELP: 'yelp',
  YELP_DEPTH: 'yelp-depth',
  WIND: 'wind',
  APPROACH: 'approach',
  BAND: 'band',
  HORN: 'horn',
  HORN_TOP: 'horn-top',
  LEVEL: 'level',
  HOLD: 'hold',
} as const;

// An electronic siren, as Swedish police cars run one: a square wave through a horn speaker's band (about 550 Hz to
// 4 kHz, loudest near 1.3), its odd overtones the speaker's rasp. On the open road it wails, a slow sweep up and down;
// close in it yelps, the same sweep over ten times as fast, as officers switch at junctions and on a car's tail: the
// two sweeps cross-fade on GAME_INPUT.YELP in one voice, so a car costs one voice either way. It winds up as a car
// joins the chase and down as it drops out: the pitch rises from well under the sweep over the first half second and
// falls back as the voice is let go, so a chase is heard starting and ending in the siren itself, with no cue laid
// over it. Each car's sweeps run at their own rates, so three sirens are three, not one chord. No echo of its own: the
// houses' (space.ts) answer it in town, and nothing does in the fields.
export const siren = definePatch({
  modules: {
    // the sweep's middle once wound up: the base here plus the wind's depth
    [SIREN.TONE]: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, frequencyHz: 500 },
    // the wail: once round in about 4.3 s. Its depth and the yelp's are the inputs' (an input replaces a knob), SWING_HZ
    // handed from one to the other as a car closes in
    [SIREN.WAIL]: { kind: KIND.LFO, wave: WAVE.TRIANGLE, rateHz: 0.23, depth: 0 },
    [SIREN.WAIL_DEPTH]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.YELP,
      toMin: SWING_HZ,
      toMax: 0,
      curve: CURVE.LINEAR,
      smoothS: 0.12,
    },
    [SIREN.YELP]: { kind: KIND.LFO, wave: WAVE.TRIANGLE, rateHz: 3.2, depth: 0 },
    [SIREN.YELP_DEPTH]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.YELP,
      toMin: 0,
      toMax: SWING_HZ,
      curve: CURVE.LINEAR,
      smoothS: 0.12,
    },
    // winding up and down: from the base to the sweep's middle, 1020 Hz. A release falls fast at first (the player
    // gives it a fifth of its time to fall about two thirds), so 3 s is a fall of about a second, as heard
    [SIREN.WIND]: { kind: KIND.ENVELOPE, attackS: 0.5, releaseS: 3, depth: 520 },
    // Doppler (approachShare) on the detune, which scales the whole sweep: a car passing 3 m off at 30 m/s turns from
    // sharp to flat in about 0.2 s, and the glide must keep up
    [SIREN.APPROACH]: {
      kind: KIND.INPUT,
      input: GAME_INPUT.APPROACH,
      toMin: -DOPPLER_CENTS,
      toMax: DOPPLER_CENTS,
      curve: CURVE.LINEAR,
      smoothS: 0.12,
    },
    [SIREN.BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1300, q: 1.1 },
    // a horn speaker gives nothing low, and little above 4 kHz: without the top, the square's overtones fizz up close
    [SIREN.HORN]: { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 550, q: 0.71 },
    [SIREN.HORN_TOP]: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 4000, q: 0.71 },
    [SIREN.LEVEL]: { kind: KIND.GAIN, gain: 0 },
    // it fades over the wind-down, a little ahead of the pitch: 20 dB down about 0.7 s after a car drops out, the middle
    // of the sweep fallen to about 660 Hz, and gone before its bottom falls under the horn's band, where it would buzz
    [SIREN.HOLD]: { kind: KIND.ENVELOPE, attackS: 0.15, releaseS: 2.5, depth: 0.5 },
  },
  wires: [
    { from: SIREN.WAIL_DEPTH, to: SIREN.WAIL, knob: KNOB.DEPTH },
    { from: SIREN.YELP_DEPTH, to: SIREN.YELP, knob: KNOB.DEPTH },
    { from: SIREN.WAIL, to: SIREN.TONE, knob: KNOB.FREQUENCY_HZ },
    { from: SIREN.YELP, to: SIREN.TONE, knob: KNOB.FREQUENCY_HZ },
    { from: SIREN.WIND, to: SIREN.TONE, knob: KNOB.FREQUENCY_HZ },
    { from: SIREN.APPROACH, to: SIREN.TONE, knob: KNOB.DETUNE_CENTS },
    { from: SIREN.TONE, to: SIREN.BAND },
    { from: SIREN.BAND, to: SIREN.HORN },
    { from: SIREN.HORN, to: SIREN.HORN_TOP },
    { from: SIREN.HORN_TOP, to: SIREN.LEVEL },
    { from: SIREN.HOLD, to: SIREN.LEVEL, knob: KNOB.GAIN },
    { from: SIREN.LEVEL, to: OUT },
  ],
  isLoop: true,
  // each car's own sweep rates
  variation: [
    { module: SIREN.WAIL, knob: KNOB.RATE_HZ, share: 0.12 },
    { module: SIREN.YELP, knob: KNOB.RATE_HZ, share: 0.06 },
  ],
  controls: [
    {
      label: 'pitch',
      help: 'where the sweep sits: its middle is this plus the wind-up',
      targets: [{ module: SIREN.TONE, knob: KNOB.FREQUENCY_HZ, from: 250, to: 900 }],
    },
    {
      label: 'wail speed',
      help: 'how slowly the wail goes round',
      targets: [{ module: SIREN.WAIL, knob: KNOB.RATE_HZ, from: 0.1, to: 0.5 }],
    },
    {
      label: 'yelp speed',
      help: 'how quick the yelp is, close in',
      targets: [{ module: SIREN.YELP, knob: KNOB.RATE_HZ, from: 2, to: 5 }],
    },
    {
      label: 'horn',
      help: 'where the speaker is loudest',
      targets: [{ module: SIREN.BAND, knob: KNOB.CUTOFF_HZ, from: 700, to: 2800 }],
    },
    {
      label: 'wind-down',
      help: 'how long the pitch takes to fall as a car drops out',
      targets: [{ module: SIREN.WIND, knob: KNOB.RELEASE_S, from: 0.6, to: 6 }],
    },
  ],
  mix: {
    bus: BUS.EFFECTS,
    // inside the reference it plays at full level, so 5 m behind you is no louder than 15 m: at about your own engine
    // flat out, never above it by much, and the falloff past it carries the siren far
    gainDb: -14,
    positional: true,
    referenceM: 15,
    maxM: 400,
    // one a chasing car, and one more winding down while the next starts
    maxVoices: MAX_STARS + 1,
    priority: PRIORITY.WARNING,
  },
});

/** The squelch's modules, by the name `sound set` types. */
const SQUELCH = {
  HISS: 'hiss',
  PHONE_LO: 'phone-lo',
  PHONE_HI: 'phone-hi',
  CRUNCH: 'crunch',
  CHOP: 'chop',
  CHOP_GAIN: 'chop-gain',
  LEVEL: 'level',
  KEY: 'key',
  BODY: 'body',
} as const;

// The police radio keyed as a line shows: a quarter-second hiss in a radio speaker's band. The police's radio is RAKEL, a
// digital TETRA network with no analogue squelch tail; what it has is a stutter at its 17.6 Hz frame rate, chopped
// into the hiss here, so it reads as radio without the old walkie-talkie cliché. No tone, so it never touches the
// siren's; no click of its own, which would be heard as the car door's latch (car-doors.ts). Under the siren.
export const radioSquelch = definePatch({
  modules: {
    [SQUELCH.HISS]: { kind: KIND.NOISE, colour: NOISE.WHITE },
    [SQUELCH.PHONE_LO]: { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 500, q: 0.71 },
    [SQUELCH.PHONE_HI]: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 2800, q: 0.71 },
    // grit is fine on a one-shot: no peaks held flat now and then, as on a loop. Before the speaker's band, which takes
    // off the fizz it adds above 6 kHz
    [SQUELCH.CRUNCH]: { kind: KIND.SHAPER, drive: 0.5 },
    // the TETRA frames, about five over the squelch: the gain swings between 0.15 and 1, deep enough to hear as radio
    [SQUELCH.CHOP]: { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 17.6, depth: 0.45 },
    [SQUELCH.CHOP_GAIN]: { kind: KIND.GAIN, gain: 0.6 },
    [SQUELCH.LEVEL]: { kind: KIND.GAIN, gain: 0 },
    // the key going down: a spike in the hiss itself
    [SQUELCH.KEY]: { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: 0.012, depth: 0.5 },
    [SQUELCH.BODY]: { kind: KIND.ENVELOPE, delayS: 0.004, attackS: 0.004, holdS: 0.22, releaseS: 0.05, depth: 0.22 },
  },
  wires: [
    { from: SQUELCH.HISS, to: SQUELCH.CRUNCH },
    { from: SQUELCH.CRUNCH, to: SQUELCH.PHONE_LO },
    { from: SQUELCH.PHONE_LO, to: SQUELCH.PHONE_HI },
    { from: SQUELCH.PHONE_HI, to: SQUELCH.CHOP_GAIN },
    { from: SQUELCH.CHOP, to: SQUELCH.CHOP_GAIN, knob: KNOB.GAIN },
    { from: SQUELCH.CHOP_GAIN, to: SQUELCH.LEVEL },
    { from: SQUELCH.KEY, to: SQUELCH.LEVEL, knob: KNOB.GAIN },
    { from: SQUELCH.BODY, to: SQUELCH.LEVEL, knob: KNOB.GAIN },
    { from: SQUELCH.LEVEL, to: OUT },
  ],
  isLoop: false,
  variation: [{ module: SQUELCH.PHONE_HI, knob: KNOB.CUTOFF_HZ, share: 0.08 }],
  controls: [
    {
      label: 'radio band',
      help: 'how far up the speaker reaches: low is a small handset',
      targets: [{ module: SQUELCH.PHONE_HI, knob: KNOB.CUTOFF_HZ, from: 1800, to: 4000 }],
    },
    {
      label: 'stutter',
      help: 'how deep the digital radio chops the hiss',
      targets: [{ module: SQUELCH.CHOP, knob: KNOB.DEPTH, from: 0, to: 0.5 }],
    },
    {
      label: 'length',
      help: 'how long the radio stays keyed',
      targets: [{ module: SQUELCH.BODY, knob: KNOB.HOLD_S, from: 0.04, to: 0.3 }],
    },
  ],
  // flat, as a voice over the radio is: measured 8 dB under a siren 30 m off in the band they share (500 to 2000 Hz)
  // on your own action's tier, as the radio answers what you did: on the world tier, a phone's eight voices full in a
  // three-star chase (your engine and tyres, three sirens, three engines) would refuse it every time
  mix: { bus: BUS.VOICE, gainDb: -9, positional: false, maxVoices: 1, cooldownS: 1.5, priority: PRIORITY.OWN_ACTION },
});
