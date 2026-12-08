// Getting into a car and out of it (door-sound.ts, engine-sound.ts): the driver's door, and the engine started and
// switched off. Shaped by the sound designer and the audio director; to be tuned by ear.
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT } from './patch';

// The latch clacks as the door opens, then at 0.22 s a solid "ka-THUNK" as it shuts. A Volvo 240's door: thick steel and
// a good seal, so low and short, never a rattle. Every layer is pink noise or low tones, so it doesn't hiss from the
// chase camera, and its weight sits at 150 to 300 Hz, the band a phone speaker plays: the engine's chest.
export const carDoor = definePatch({
  modules: {
    noise: { kind: KIND.NOISE, colour: NOISE.PINK }, // one source for the latch and the panel
    'latch-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1900, q: 1.5 }, // a broad metal "chk", not a tick
    'latch-level': { kind: KIND.GAIN, gain: 0 },
    'open-amp': { kind: KIND.ENVELOPE, attackS: 0.001, holdS: 0.003, releaseS: 0.025, depth: 0.9 },
    // the same latch catching, a hair after the hit begins: the edge of one impact
    'close-amp': { kind: KIND.ENVELOPE, delayS: 0.222, attackS: 0.001, holdS: 0.002, releaseS: 0.03, depth: 1.1 },
    thunk: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, frequencyHz: 105 }, // the door's mass; its overtones carry on a phone
    'thunk-bend': { kind: KIND.ENVELOPE, delayS: 0.22, attackS: 0.001, releaseS: 0.04, depth: 95 }, // 200 Hz down an octave: a thump
    'thunk-level': { kind: KIND.GAIN, gain: 0 },
    'thunk-amp': { kind: KIND.ENVELOPE, delayS: 0.22, attackS: 0.002, holdS: 0.015, releaseS: 0.12, depth: 0.8 },
    'thunk-grit': { kind: KIND.SHAPER, drive: 0.05 }, // thickens the peak only; past 0.1 it buzzes
    'body-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 220, q: 0.9 }, // the panel's "dub"
    'body-level': { kind: KIND.GAIN, gain: 0 },
    'body-amp': { kind: KIND.ENVELOPE, delayS: 0.22, attackS: 0.001, releaseS: 0.07, depth: 2.2 },
  },
  wires: [
    { from: 'noise', to: 'latch-band' },
    { from: 'latch-band', to: 'latch-level' },
    { from: 'open-amp', to: 'latch-level', knob: KNOB.GAIN },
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

// The starter motor's whir, under the engine's own sound as it turns it over below idle (START in revs.ts, CRANK_S):
// an electric motor gathering speed, between the engine's block and its rasp so it stands out without covering the
// compressions, about 8 dB under them. No rhythm of its own: it couldn't keep in step with each car's own cranking.
// On the engines' bus, as part of the engine: it follows the engine's fader.
export const engineStart = definePatch({
  modules: {
    motor: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, frequencyHz: 380 },
    // 380 rising to 460 Hz as it gathers speed, falling as it lets go
    'spin-up': { kind: KIND.ENVELOPE, attackS: 0.2, holdS: 0.55, releaseS: 0.15, depth: 80 },
    tone: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 1200, q: 0.71 }, // a whir, not a whine
    level: { kind: KIND.GAIN, gain: 0 },
    amp: { kind: KIND.ENVELOPE, attackS: 0.03, holdS: 0.72, releaseS: 0.08, depth: 0.2 }, // done just past the catch
  },
  wires: [
    { from: 'spin-up', to: 'motor', knob: KNOB.FREQUENCY_HZ },
    { from: 'motor', to: 'tone' },
    { from: 'tone', to: 'level' },
    { from: 'amp', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
  ],
  isLoop: false,
  variation: [{ module: 'motor', knob: KNOB.FREQUENCY_HZ, share: 0.08 }],
  // the cooldown, at least its length, keeps a mashed E from restarting it
  mix: {
    bus: BUS.ENGINE,
    gainDb: -12,
    positional: true,
    referenceM: 12,
    maxM: 60,
    maxVoices: 1,
    cooldownS: 0.9,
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
