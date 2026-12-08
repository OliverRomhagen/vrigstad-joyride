// Getting into a car and out of it (door-sound.ts, engine-sound.ts): the driver's door, and the engine started and
// switched off. First guesses from the sound designer, to be tuned by ear.
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT } from './patch';

// The latch clacks as the door opens, then at 0.45 s a heavy, damped thunk with the latch catching on top. A Volvo
// 240's door: thick steel and a good seal, so low and short, never a rattle.
export const carDoor = definePatch({
  modules: {
    noise: { kind: KIND.NOISE, colour: NOISE.WHITE }, // one source for every click and the body
    'open-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1800, q: 4 }, // the handle and latch letting go
    'open-level': { kind: KIND.GAIN, gain: 0 },
    'open-amp': { kind: KIND.ENVELOPE, attackS: 0.001, holdS: 0.008, releaseS: 0.045, depth: 0.6 },
    thunk: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 75 }, // the door's mass hitting the seal
    'thunk-bend': { kind: KIND.ENVELOPE, delayS: 0.45, attackS: 0.001, releaseS: 0.06, depth: 55 }, // from 130 Hz down: the hit
    'thunk-level': { kind: KIND.GAIN, gain: 0 },
    'thunk-amp': { kind: KIND.ENVELOPE, delayS: 0.45, attackS: 0.003, holdS: 0.02, releaseS: 0.16, depth: 0.9 },
    'body-band': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 380, q: 1 }, // the panel's thud, the part a phone plays
    'body-level': { kind: KIND.GAIN, gain: 0 },
    'body-amp': { kind: KIND.ENVELOPE, delayS: 0.45, attackS: 0.002, releaseS: 0.09, depth: 1.2 },
    'close-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2600, q: 5 }, // the latch catching, just after
    'close-level': { kind: KIND.GAIN, gain: 0 },
    'close-amp': { kind: KIND.ENVELOPE, delayS: 0.465, attackS: 0.001, releaseS: 0.025, depth: 0.45 },
  },
  wires: [
    { from: 'noise', to: 'open-band' },
    { from: 'open-band', to: 'open-level' },
    { from: 'open-amp', to: 'open-level', knob: KNOB.GAIN },
    { from: 'open-level', to: OUT },
    { from: 'thunk-bend', to: 'thunk', knob: KNOB.FREQUENCY_HZ },
    { from: 'thunk', to: 'thunk-level' },
    { from: 'thunk-amp', to: 'thunk-level', knob: KNOB.GAIN },
    { from: 'thunk-level', to: OUT },
    { from: 'noise', to: 'body-band' },
    { from: 'body-band', to: 'body-level' },
    { from: 'body-amp', to: 'body-level', knob: KNOB.GAIN },
    { from: 'body-level', to: OUT },
    { from: 'noise', to: 'close-band' },
    { from: 'close-band', to: 'close-level' },
    { from: 'close-amp', to: 'close-level', knob: KNOB.GAIN },
    { from: 'close-level', to: OUT },
  ],
  isLoop: false,
  variation: [
    { module: 'thunk', knob: KNOB.FREQUENCY_HZ, share: 0.08 },
    { module: 'body-band', knob: KNOB.CUTOFF_HZ, share: 0.12 },
    { module: 'open-band', knob: KNOB.CUTOFF_HZ, share: 0.1 },
    { module: 'close-band', knob: KNOB.CUTOFF_HZ, share: 0.08 },
  ],
  // a transient that peaks above the tyres' steady level; full volume within 6 m keeps it at the car from the chase camera
  mix: {
    bus: BUS.EFFECTS,
    gainDb: -10,
    positional: true,
    referenceM: 6,
    maxM: 40,
    maxVoices: 2,
    cooldownS: 0.3,
    priority: 5,
  },
});

// The starter cranking: a buzzing motor dragged down on each compression, a chug at 7 Hz quickening to 9, and a low
// whump as the engine catches at about 0.5 s, as the loop takes over (CRANK_S). On the engines' bus, as the first
// moment of the engine: it follows the engine's fader.
export const engineStart = definePatch({
  modules: {
    whine: { kind: KIND.OSCILLATOR, wave: WAVE.SAW, frequencyHz: 240 }, // the starter motor: buzzy, as real ones are
    'spin-up': { kind: KIND.ENVELOPE, attackS: 0.45, releaseS: 0.08, depth: 60 }, // it gathers speed, 240 to 300 Hz
    'whine-load': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 7, depth: -35 }, // dragged down on each compression
    'whine-level': { kind: KIND.GAIN, gain: 0.12 },
    crank: { kind: KIND.NOISE, colour: NOISE.PINK },
    'crank-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 170, q: 1.2 }, // the block turning over
    chug: { kind: KIND.GAIN, gain: 1.5 }, // pulses 0 to 3 with the compression
    compression: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 7, depth: 1.5 },
    'rate-up': { kind: KIND.ENVELOPE, attackS: 0.45, releaseS: 0.05, depth: 2 }, // the rhythm quickens, 7 to 9 Hz
    master: { kind: KIND.GAIN, gain: 0 },
    hold: { kind: KIND.ENVELOPE, attackS: 0.02, holdS: 0.43, releaseS: 0.07, depth: 1 }, // the cranking stops at 0.52 s
    'catch-level': { kind: KIND.GAIN, gain: 0 }, // the catch: the same low band, one big burst
    'catch-amp': { kind: KIND.ENVELOPE, delayS: 0.48, attackS: 0.005, releaseS: 0.12, depth: 2.5 },
  },
  wires: [
    { from: 'spin-up', to: 'whine', knob: KNOB.FREQUENCY_HZ },
    { from: 'whine-load', to: 'whine', knob: KNOB.FREQUENCY_HZ },
    { from: 'whine', to: 'whine-level' },
    { from: 'whine-level', to: 'master' },
    { from: 'crank', to: 'crank-band' },
    { from: 'crank-band', to: 'chug' },
    { from: 'compression', to: 'chug', knob: KNOB.GAIN },
    { from: 'chug', to: 'master' },
    { from: 'rate-up', to: 'compression', knob: KNOB.RATE_HZ },
    { from: 'rate-up', to: 'whine-load', knob: KNOB.RATE_HZ },
    { from: 'hold', to: 'master', knob: KNOB.GAIN },
    { from: 'master', to: OUT },
    { from: 'crank-band', to: 'catch-level' },
    { from: 'catch-amp', to: 'catch-level', knob: KNOB.GAIN },
    { from: 'catch-level', to: OUT },
  ],
  isLoop: false,
  variation: [
    { module: 'whine', knob: KNOB.FREQUENCY_HZ, share: 0.06 },
    { module: 'compression', knob: KNOB.RATE_HZ, share: 0.1, group: 'rhythm' },
    { module: 'whine-load', knob: KNOB.RATE_HZ, share: 0.1, group: 'rhythm' },
  ],
  // level with the loop it hands over to; the cooldown keeps a mashed E from stacking cranks
  mix: {
    bus: BUS.ENGINE,
    gainDb: -12,
    positional: true,
    referenceM: 12,
    maxM: 60,
    maxVoices: 1,
    cooldownS: 0.5,
    priority: 7,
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
    priority: 6,
  },
});
