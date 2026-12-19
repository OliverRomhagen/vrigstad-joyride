// The kiosk's back wall on her night side (#1521, back-hatch-sound.ts): your knuckles on it, and the small hatch in it
// sliding up when she comes. First guesses, to be tuned by ear. The booth is sheet metal over plywood, hollow: a knock
// rings at one note, where a footstep (240 Hz, broad) and a knocked fence (160 Hz thud, a 1400 Hz stutter) don't.
import { SLIDE_UP_S } from '#game/kiosk-back-hatch';
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, PRIORITY } from './patch';

/** The knock's modules, by the name `sound set` types. */
const KNOCK = {
  KNUCKLE: 'knuckle',
  BODY_BAND: 'body-band',
  BODY_LEVEL: 'body-level',
  BODY_1: 'body-1',
  BODY_2: 'body-2',
  BODY_3: 'body-3',
  TIN_BAND: 'tin-band',
  TIN_RING: 'tin-ring',
  TIN_LEVEL: 'tin-level',
  TIN_1: 'tin-1',
  TIN_2: 'tin-2',
  TIN_3: 'tin-3',
} as const;

/** when each of the three knocks lands (s): a knuckle's quick, slightly uneven "knock-knock-knock" */
const KNOCK_1_S = 0;
const KNOCK_2_S = 0.15;
const KNOCK_3_S = 0.31;

// Three knocks: the plywood panel's hollow "tok", a narrow ring at 420 Hz that a phone plays, and the sheet metal over
// it, a short tinny tick ringing in a comb. The last knock is a little softer, as a hand lets up.
export const kioskKnock = definePatch({
  modules: {
    [KNOCK.KNUCKLE]: { kind: KIND.NOISE, colour: NOISE.PINK }, // one source for the panel and the tin
    [KNOCK.BODY_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 420, q: 2.5 }, // hollow, and broad: a narrower band was heard as a pitched boop
    [KNOCK.BODY_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [KNOCK.BODY_1]: { kind: KIND.ENVELOPE, delayS: KNOCK_1_S, attackS: 0.001, releaseS: 0.06, depth: 1.4 },
    [KNOCK.BODY_2]: { kind: KIND.ENVELOPE, delayS: KNOCK_2_S, attackS: 0.001, releaseS: 0.06, depth: 1.5 },
    [KNOCK.BODY_3]: { kind: KIND.ENVELOPE, delayS: KNOCK_3_S, attackS: 0.001, releaseS: 0.07, depth: 1.1 },
    [KNOCK.TIN_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2400, q: 3 },
    [KNOCK.TIN_RING]: { kind: KIND.DELAY, timeS: 0.003, feedback: 0.3, mix: 0.3 }, // the sheet metal, briefly
    [KNOCK.TIN_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [KNOCK.TIN_1]: { kind: KIND.ENVELOPE, delayS: KNOCK_1_S, attackS: 0.001, releaseS: 0.015, depth: 0.2 },
    [KNOCK.TIN_2]: { kind: KIND.ENVELOPE, delayS: KNOCK_2_S, attackS: 0.001, releaseS: 0.015, depth: 0.23 },
    [KNOCK.TIN_3]: { kind: KIND.ENVELOPE, delayS: KNOCK_3_S, attackS: 0.001, releaseS: 0.015, depth: 0.17 },
  },
  wires: [
    { from: KNOCK.KNUCKLE, to: KNOCK.BODY_BAND },
    { from: KNOCK.BODY_BAND, to: KNOCK.BODY_LEVEL },
    { from: KNOCK.BODY_1, to: KNOCK.BODY_LEVEL, knob: KNOB.GAIN },
    { from: KNOCK.BODY_2, to: KNOCK.BODY_LEVEL, knob: KNOB.GAIN },
    { from: KNOCK.BODY_3, to: KNOCK.BODY_LEVEL, knob: KNOB.GAIN },
    { from: KNOCK.BODY_LEVEL, to: OUT },
    { from: KNOCK.KNUCKLE, to: KNOCK.TIN_BAND },
    { from: KNOCK.TIN_BAND, to: KNOCK.TIN_RING },
    { from: KNOCK.TIN_RING, to: KNOCK.TIN_LEVEL },
    { from: KNOCK.TIN_1, to: KNOCK.TIN_LEVEL, knob: KNOB.GAIN },
    { from: KNOCK.TIN_2, to: KNOCK.TIN_LEVEL, knob: KNOB.GAIN },
    { from: KNOCK.TIN_3, to: KNOCK.TIN_LEVEL, knob: KNOB.GAIN },
    { from: KNOCK.TIN_LEVEL, to: OUT },
  ],
  isLoop: false,
  variation: [
    { module: KNOCK.BODY_BAND, knob: KNOB.CUTOFF_HZ, share: 0.08 },
    { module: KNOCK.TIN_BAND, knob: KNOB.CUTOFF_HZ, share: 0.1 },
  ],
  // your own doing, at your hand: under the car door, as a knuckle is lighter than a slammed door
  mix: {
    bus: BUS.EFFECTS,
    gainDb: 2, // the player's own hand, close by: about 7 dB under the car door (the audio director's review). Loud here, as the checks add every
    // knock's envelope up as if they overlapped, so each knock's depth is kept small enough that their sum stays a gain's 4
    positional: true,
    referenceM: 3,
    maxM: 30,
    maxVoices: 1,
    cooldownS: 0.5,
    priority: PRIORITY.OWN_ACTION,
  },
});

/** The back hatch's modules, by the name `sound set` types. */
const HATCH = {
  WOOD: 'wood',
  SCRAPE_BAND: 'scrape-band',
  SCRAPE_SWING: 'scrape-swing',
  STICK: 'stick',
  SCRAPE_LEVEL: 'scrape-level',
  SCRAPE_AMP: 'scrape-amp',
  RUNNER_BAND: 'runner-band',
  RUNNER_LEVEL: 'runner-level',
  RUNNER_AMP: 'runner-amp',
  STOP_BAND: 'stop-band',
  STOP_LEVEL: 'stop-level',
  STOP_AMP: 'stop-amp',
} as const;

/** when the hatch reaches the top of its runners (s): it slides up in 1.8 s */
const HATCH_TOP_S = SLIDE_UP_S;

// The hatch slid up by hand: a dry wooden scrape in its runners, catching and slipping a few times a second, starting
// as a crack and slow; under it the runners' lower rub, and a soft wooden tap as it stops at the top.
export const kioskHatchUp = definePatch({
  modules: {
    [HATCH.WOOD]: { kind: KIND.NOISE, colour: NOISE.PINK },
    [HATCH.SCRAPE_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1300, q: 1.5 },
    [HATCH.SCRAPE_SWING]: { kind: KIND.GAIN, gain: 0.65 }, // 0.3 to 1: sticking and slipping, never a stutter
    [HATCH.STICK]: { kind: KIND.LFO, wave: WAVE.TRIANGLE, rateHz: 5, depth: 0.35 },
    [HATCH.SCRAPE_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    // slow at first, a crack, then steady to the top
    [HATCH.SCRAPE_AMP]: { kind: KIND.ENVELOPE, attackS: 0.5, holdS: 1.2, releaseS: 0.1, depth: 0.5 },
    [HATCH.RUNNER_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 550, q: 1 },
    [HATCH.RUNNER_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [HATCH.RUNNER_AMP]: { kind: KIND.ENVELOPE, attackS: 0.5, holdS: 1.2, releaseS: 0.1, depth: 0.4 },
    [HATCH.STOP_BAND]: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 380, q: 2 }, // a tap, not the knock-down's 200 Hz
    [HATCH.STOP_LEVEL]: { kind: KIND.GAIN, gain: 0 },
    [HATCH.STOP_AMP]: { kind: KIND.ENVELOPE, delayS: HATCH_TOP_S, attackS: 0.002, releaseS: 0.05, depth: 1.2 },
  },
  wires: [
    { from: HATCH.WOOD, to: HATCH.SCRAPE_BAND },
    { from: HATCH.SCRAPE_BAND, to: HATCH.SCRAPE_SWING },
    { from: HATCH.STICK, to: HATCH.SCRAPE_SWING, knob: KNOB.GAIN },
    { from: HATCH.SCRAPE_SWING, to: HATCH.SCRAPE_LEVEL },
    { from: HATCH.SCRAPE_AMP, to: HATCH.SCRAPE_LEVEL, knob: KNOB.GAIN },
    { from: HATCH.SCRAPE_LEVEL, to: OUT },
    { from: HATCH.WOOD, to: HATCH.RUNNER_BAND },
    { from: HATCH.RUNNER_BAND, to: HATCH.RUNNER_LEVEL },
    { from: HATCH.RUNNER_AMP, to: HATCH.RUNNER_LEVEL, knob: KNOB.GAIN },
    { from: HATCH.RUNNER_LEVEL, to: OUT },
    { from: HATCH.WOOD, to: HATCH.STOP_BAND },
    { from: HATCH.STOP_BAND, to: HATCH.STOP_LEVEL },
    { from: HATCH.STOP_AMP, to: HATCH.STOP_LEVEL, knob: KNOB.GAIN },
    { from: HATCH.STOP_LEVEL, to: OUT },
  ],
  isLoop: false,
  variation: [
    { module: HATCH.SCRAPE_BAND, knob: KNOB.CUTOFF_HZ, share: 0.1 },
    { module: HATCH.STICK, knob: KNOB.RATE_HZ, share: 0.15 },
  ],
  // a small hatch, quieter than the shutter's roll: heard up close, at the back wall
  mix: {
    bus: BUS.EFFECTS,
    gainDb: -14, // the answer to your knock: about 10 dB under it, or a phone loses it (the audio director's review)
    positional: true,
    referenceM: 3,
    maxM: 30,
    maxVoices: 1,
    cooldownS: 1,
    priority: PRIORITY.OWN_ACTION, // what you knocked for: dropped only for a warning or a reward
  },
});
