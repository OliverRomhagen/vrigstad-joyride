// The game's sounds, by the id people type (`sound play click`, once the commands exist): each a patch (patch.ts),
// tuned in the sound studio's prototype (docs/plans/audio-studio/) and pasted here. Plain data.
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, type Patch } from './patch';

/** a switch's pluck when it goes on (Hz); off is a fifth below, so the two are told apart with eyes shut */
const TOGGLE_ON_HZ = 880;
const TOGGLE_OFF_HZ = (TOGGLE_ON_HZ * 2) / 3;

// A switch: a pluck, as of a short string. A soft tone that starts a little sharp and settles, with a brighter
// one an octave up that dies away sooner, which is what makes it read as plucked and not beeped.
const toggle = (hz: number) =>
  definePatch({
    modules: {
      body: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, frequencyHz: hz },
      'body-bend': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.03, depth: hz * 0.12 },
      'body-level': { kind: KIND.GAIN, gain: 0 },
      'body-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: 0.11, depth: 0.4 },
      shine: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: hz * 2 },
      'shine-level': { kind: KIND.GAIN, gain: 0 },
      'shine-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.035, depth: 0.2 },
    },
    wires: [
      { from: 'body-bend', to: 'body', knob: KNOB.FREQUENCY_HZ },
      { from: 'body', to: 'body-level' },
      { from: 'body-amp', to: 'body-level', knob: KNOB.GAIN },
      { from: 'body-level', to: OUT },
      { from: 'shine', to: 'shine-level' },
      { from: 'shine-amp', to: 'shine-level', knob: KNOB.GAIN },
      { from: 'shine-level', to: OUT },
    ],
    isLoop: false,
    // no variation: on and off are told apart by pitch, so each keeps its own
    mix: { bus: BUS.UI, gainDb: -3, positional: false, maxVoices: 2, cooldownS: 0.03, priority: 1 },
  });

export const SOUNDS = {
  // A menu button: a switch, not a beep. A narrow tick of noise and a tone that drops in 10 ms.
  click: definePatch({
    modules: {
      tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 1200 },
      'tone-drop': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.01, depth: 800 },
      'tone-level': { kind: KIND.GAIN, gain: 0 },
      'tone-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: 0.015, depth: 0.35 },
      tick: { kind: KIND.NOISE, colour: NOISE.WHITE },
      'tick-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 3500, q: 6 },
      'tick-level': { kind: KIND.GAIN, gain: 0 },
      'tick-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.012, depth: 0.5 },
    },
    wires: [
      { from: 'tone-drop', to: 'tone', knob: KNOB.FREQUENCY_HZ },
      { from: 'tone', to: 'tone-level' },
      { from: 'tone-amp', to: 'tone-level', knob: KNOB.GAIN },
      { from: 'tone-level', to: OUT },
      { from: 'tick', to: 'tick-band' },
      { from: 'tick-band', to: 'tick-level' },
      { from: 'tick-amp', to: 'tick-level', knob: KNOB.GAIN },
      { from: 'tick-level', to: OUT },
    ],
    isLoop: false,
    variation: [{ module: 'tone', knob: KNOB.FREQUENCY_HZ, share: 0.04 }],
    controls: [
      {
        label: 'pitch',
        help: 'small and high, or big and low',
        targets: [
          { module: 'tone', knob: KNOB.FREQUENCY_HZ, from: 500, to: 3000 },
          { module: 'tick-band', knob: KNOB.CUTOFF_HZ, from: 1500, to: 7000 },
        ],
      },
      {
        label: 'snap',
        help: 'the tick of the switch',
        targets: [{ module: 'tick-amp', knob: KNOB.DEPTH, from: 0, to: 1 }],
      },
      {
        label: 'tone',
        help: 'the beep under it',
        targets: [{ module: 'tone-amp', knob: KNOB.DEPTH, from: 0, to: 0.8 }],
      },
    ],
    // a narrow tick passes little energy, so it sits at 0 dB; a press repeated faster than this is one click
    mix: { bus: BUS.UI, gainDb: 0, positional: false, maxVoices: 2, cooldownS: 0.03, priority: 1 },
  }),
  'toggle-on': toggle(TOGGLE_ON_HZ),
  'toggle-off': toggle(TOGGLE_OFF_HZ),
} as const satisfies Record<string, Patch>;

/** A sound's id, as people type it. */
export type SoundId = keyof typeof SOUNDS;
