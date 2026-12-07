// The game's sounds, by the id people type (`sound play click`, once the commands exist): each a patch (patch.ts),
// tuned in the sound studio's prototype (docs/plans/audio-studio/) and pasted here. Plain data.
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, type Patch } from './patch';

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
} as const satisfies Record<string, Patch>;

/** A sound's id, as people type it. */
export type SoundId = keyof typeof SOUNDS;
