// Getting into a car and out of it (door-sound.ts, engine-sound.ts): the driver's door, and the engine started and
// switched off. Shaped by the sound designer and the audio director; to be tuned by ear.
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, PRIORITY } from './patch';

// The driver's door, in two: the latch clacks as it opens, and a solid "ka-THUNK" as it shuts, played when the drawn door
// lands (sim/car-entry.ts DOOR_SHUT_S). A Volvo 240's door: thick steel and a good seal, so low and short, never a rattle.
// Every layer is pink noise or low tones, so it doesn't hiss from the chase camera, and its weight sits at 150 to 300 Hz,
// the band a phone speaker plays: the engine's chest.
// a transient that peaks above the tyres' steady level; full volume within 6 m keeps it at the car from the chase camera
const DOOR_MIX = {
  bus: BUS.EFFECTS,
  gainDb: -10,
  positional: true,
  referenceM: 6,
  maxM: 40,
  maxVoices: 2,
  cooldownS: 0.3,
  priority: PRIORITY.OWN_ACTION,
} as const;

export const carDoorOpen = definePatch({
  modules: {
    noise: { kind: KIND.NOISE, colour: NOISE.PINK },
    'latch-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1900, q: 1.5 }, // a broad metal "chk", not a tick
    'latch-level': { kind: KIND.GAIN, gain: 0 },
    'open-amp': { kind: KIND.ENVELOPE, attackS: 0.001, holdS: 0.003, releaseS: 0.025, depth: 0.9 },
  },
  wires: [
    { from: 'noise', to: 'latch-band' },
    { from: 'latch-band', to: 'latch-level' },
    { from: 'open-amp', to: 'latch-level', knob: KNOB.GAIN },
    { from: 'latch-level', to: OUT },
  ],
  isLoop: false,
  variation: [{ module: 'latch-band', knob: KNOB.CUTOFF_HZ, share: 0.1 }],
  mix: { ...DOOR_MIX },
});

export const carDoorShut = definePatch({
  modules: {
    noise: { kind: KIND.NOISE, colour: NOISE.PINK }, // one source for the latch and the panel
    'latch-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1900, q: 1.5 },
    'latch-level': { kind: KIND.GAIN, gain: 0 },
    // the latch catching, a hair after the hit begins: the edge of one impact
    'close-amp': { kind: KIND.ENVELOPE, delayS: 0.002, attackS: 0.001, holdS: 0.002, releaseS: 0.03, depth: 1.1 },
    thunk: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, frequencyHz: 105 }, // the door's mass; its overtones carry on a phone
    // a slight sag as it lands, 117 Hz to 105: a drop of an octave, as before, was heard as a plop, a drop into water
    'thunk-bend': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.04, depth: 12 },
    'thunk-level': { kind: KIND.GAIN, gain: 0 },
    // short and under the panel's noise: a low tone left to ring is a plop too, where noise is a thud
    'thunk-amp': { kind: KIND.ENVELOPE, attackS: 0.002, holdS: 0.01, releaseS: 0.06, depth: 0.55 },
    'thunk-grit': { kind: KIND.SHAPER, drive: 0.05 }, // thickens the peak only; past 0.1 it buzzes
    'body-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 220, q: 0.9 }, // the panel's "dub"
    'body-level': { kind: KIND.GAIN, gain: 0 },
    'body-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.09, depth: 2.4 },
  },
  wires: [
    { from: 'noise', to: 'latch-band' },
    { from: 'latch-band', to: 'latch-level' },
    { from: 'close-amp', to: 'latch-level', knob: KNOB.GAIN },
    { from: 'latch-level', to: OUT },
    { from: 'thunk-bend', to: 'thunk', knob: KNOB.FREQUENCY_HZ },
    { from: 'thunk', to: 'thunk-level' },
    { from: 'thunk-amp', to: 'thunk-level', knob: KNOB.GAIN },
    { from: 'thunk-level', to: 'thunk-grit' },
    { from: 'thunk-grit', to: OUT },
    { from: 'noise', to: 'body-band' },
    { from: 'body-band', to: 'body-level' },
    { from: 'body-amp', to: 'body-level', knob: KNOB.GAIN },
    { from: 'body-level', to: OUT },
  ],
  isLoop: false,
  variation: [
    { module: 'thunk', knob: KNOB.FREQUENCY_HZ, share: 0.08 },
    { module: 'thunk-bend', knob: KNOB.DEPTH, share: 0.15 }, // each slam lands a little differently
    { module: 'body-band', knob: KNOB.CUTOFF_HZ, share: 0.12 },
    { module: 'latch-band', knob: KNOB.CUTOFF_HZ, share: 0.1 },
  ],
  mix: { ...DOOR_MIX },
});

// The key turned: the starter's pinion meshing with the flywheel, a short thump through the floor. The starter motor
// itself is in the engine's own sound (engine.ts), turning on its firing ramp, so it keeps step with each car's
// cranking. A whir of its own here was a tone whose pitch and level never moved, heard as a beep.
// On the engines' bus, as part of the engine: it follows the engine's fader.
export const engineStart = definePatch({
  modules: {
    clunk: { kind: KIND.NOISE, colour: NOISE.BROWN },
    band: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 180, q: 1.2 }, // the lowest a phone plays is about 150
    level: { kind: KIND.GAIN, gain: 0 },
    amp: { kind: KIND.ENVELOPE, attackS: 0.003, holdS: 0.01, releaseS: 0.03, depth: 2 },
  },
  wires: [
    { from: 'clunk', to: 'band' },
    { from: 'band', to: 'level' },
    { from: 'amp', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
  ],
  isLoop: false,
  variation: [{ module: 'band', knob: KNOB.CUTOFF_HZ, share: 0.1 }],
  // the cooldown keeps a mashed E from meshing it again
  mix: {
    bus: BUS.ENGINE,
    gainDb: -10,
    positional: true,
    referenceM: 12,
    maxM: 60,
    maxVoices: 1,
    cooldownS: 0.9,
    priority: PRIORITY.OWN_ACTION,
  },
});

// Switched off: the last firings slow and judder as the loop's own release fades, and the block rocks back on its mounts.
export const engineOff = definePatch({
  modules: {
    shudder: { kind: KIND.OSCILLATOR, wave: WAVE.SAW, frequencyHz: 38 }, // the last firings
    'wind-down': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.3, depth: 22 }, // falls from 60 to 38 Hz
    'shake-gain': { kind: KIND.GAIN, gain: 0.5 }, // swings 0 to 1: the judder
    shake: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 11, depth: 0.5 },
    tone: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 320, q: 1.2 }, // a rumble, not a buzz
    level: { kind: KIND.GAIN, gain: 0 },
    amp: { kind: KIND.ENVELOPE, attackS: 0.004, holdS: 0.05, releaseS: 0.25, depth: 0.9 },
    thud: { kind: KIND.NOISE, colour: NOISE.BROWN },
    'thud-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 140, q: 1.2 }, // the body, felt through the floor
    'thud-level': { kind: KIND.GAIN, gain: 0 },
    'thud-amp': { kind: KIND.ENVELOPE, attackS: 0.003, releaseS: 0.12, depth: 1.8 }, // the thump as it cuts
    'settle-amp': { kind: KIND.ENVELOPE, delayS: 0.22, attackS: 0.004, releaseS: 0.08, depth: 0.9 }, // back on its mounts
  },
  wires: [
    { from: 'wind-down', to: 'shudder', knob: KNOB.FREQUENCY_HZ },
    { from: 'shudder', to: 'shake-gain' },
    { from: 'shake', to: 'shake-gain', knob: KNOB.GAIN },
    { from: 'shake-gain', to: 'tone' },
    { from: 'tone', to: 'level' },
    { from: 'amp', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
    { from: 'thud', to: 'thud-band' },
    { from: 'thud-band', to: 'thud-level' },
    { from: 'thud-amp', to: 'thud-level', knob: KNOB.GAIN },
    { from: 'settle-amp', to: 'thud-level', knob: KNOB.GAIN },
    { from: 'thud-level', to: OUT },
  ],
  isLoop: false,
  variation: [{ module: 'shudder', knob: KNOB.FREQUENCY_HZ, share: 0.1 }],
  // 3 dB under the loop, which is still fading under it
  mix: {
    bus: BUS.ENGINE,
    gainDb: -15,
    positional: true,
    referenceM: 12,
    maxM: 60,
    maxVoices: 1,
    cooldownS: 0.5,
    priority: PRIORITY.OWN_ACTION,
  },
});
