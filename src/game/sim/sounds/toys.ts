// The RC toys' own sounds (#2004, lab rc), beside their motors, which are the engine recipe's (library.ts): the air
// rushing past the plane. First guesses, measured but not yet heard. Plain data.
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE } from './kinds';
import { BUS, definePatch, OUT, PRIORITY } from './patch';

/** the plane's air, a band of noise rising with its speed (Hz) */
const WHOOSH_LOW_HZ = 500,
  WHOOSH_HIGH_HZ = 2200;
/**
 * the air's top edge (Hz), bent by how fast the plane comes or goes: ×2^(±0.2) is the ±240 cents GAME_INPUT.APPROACH
 * spans (siren.ts). A patch's knob takes one input, and the band's middle has the speed's
 */
const WHOOSH_TOP_HZ = 3400,
  WHOOSH_DOPPLER = 2 ** (240 / 1200);

// The air over a model plane's wing and round its wires as it flies past: pink noise in one broad band whose middle
// climbs with its speed, as loud as its speed squared, as the push of the air is. No tone, so it is never heard as a
// second engine; nothing under 200 Hz, which a phone wouldn't play and which on headphones would be a rumble the plane
// hasn't the size for. Its speed is a share of 20 m/s, about the plane flat out. Doppler bends it, as it does a
// siren's pitch (siren.ts, approachShare): noise has no pitch to bend, so its top edge moves, brighter coming and duller
// going, which is what a Doppler shift does to it
export const toyWhoosh = definePatch({
  modules: {
    air: { kind: KIND.NOISE, colour: NOISE.PINK },
    band: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: WHOOSH_LOW_HZ, q: 0.8 },
    'band-speed': {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPEED,
      toMin: WHOOSH_LOW_HZ,
      toMax: WHOOSH_HIGH_HZ,
      curve: CURVE.LINEAR,
      smoothS: 0.2,
    },
    top: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: WHOOSH_TOP_HZ, q: 0.71 },
    'top-approach': {
      kind: KIND.INPUT,
      input: GAME_INPUT.APPROACH,
      toMin: WHOOSH_TOP_HZ / WHOOSH_DOPPLER,
      toMax: WHOOSH_TOP_HZ * WHOOSH_DOPPLER,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0.12,
    },
    floor: { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 200, q: 0.71 },
    // the speed twice over, a gain each: its square
    push: { kind: KIND.GAIN, gain: 0 },
    'push-speed': { kind: KIND.INPUT, input: GAME_INPUT.SPEED, toMin: 0, toMax: 1, curve: CURVE.LINEAR, smoothS: 0.2 },
    'push-again': { kind: KIND.GAIN, gain: 0 },
    'push-again-speed': {
      kind: KIND.INPUT,
      input: GAME_INPUT.SPEED,
      toMin: 0,
      toMax: 1,
      curve: CURVE.LINEAR,
      smoothS: 0.2,
    },
    amp: { kind: KIND.GAIN, gain: 0 },
    'amp-env': { kind: KIND.ENVELOPE, attackS: 0.05, releaseS: 0.25, depth: 1 },
  },
  wires: [
    { from: 'air', to: 'band' },
    { from: 'band-speed', to: 'band', knob: KNOB.CUTOFF_HZ },
    { from: 'band', to: 'top' },
    { from: 'top-approach', to: 'top', knob: KNOB.CUTOFF_HZ },
    { from: 'top', to: 'floor' },
    { from: 'floor', to: 'push' },
    { from: 'push-speed', to: 'push', knob: KNOB.GAIN },
    { from: 'push', to: 'push-again' },
    { from: 'push-again-speed', to: 'push-again', knob: KNOB.GAIN },
    { from: 'push-again', to: 'amp' },
    { from: 'amp-env', to: 'amp', knob: KNOB.GAIN },
    { from: 'amp', to: OUT },
  ],
  isLoop: true,
  variation: [],
  controls: [
    {
      label: 'brightness',
      help: 'where the air sits at full speed',
      targets: [{ module: 'band-speed', knob: KNOB.TO_MAX, from: 1200, to: 4000 }],
    },
  ],
  // on the engine bus with the toys' motors, so it falls quiet with them under the pause menu. Under the propeller,
  // which it rides on: the toy is the motor first
  mix: {
    bus: BUS.ENGINE,
    gainDb: -26,
    positional: true,
    referenceM: 3,
    maxM: 60,
    maxVoices: 1,
    priority: PRIORITY.OWN_ACTION,
  },
});
