// The game's sounds, by the id people type (`sound play click`, once the commands exist): each a patch (patch.ts),
// tuned in the sound studio's prototype (docs/plans/audio-studio/) and pasted here. Plain data.
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, type Patch } from './patch';

/** What tells one of the menu's presses from another: the rest of the sound is the same for all of them. */
interface Press {
  /** where the tone lands (Hz) */
  toneHz: number;
  /** how far above that it starts (Hz), falling in a hundredth of a second: the knock of the press */
  dropHz: number;
  /** how long the tone takes to die away (s): a few hundredths more turns a click into a clunk */
  toneReleaseS: number;
  /** the middle of the tick's noise (Hz): lower is a bigger, duller part */
  tickHz: number;
  tickReleaseS: number;
  /** the share of the tone's pitch rolled each play; 0 for sounds told apart by their pitch */
  pitchVariation: number;
}

// A press in the menus, as of a real switch and not a beep: a narrow tick of noise and a tone that drops in 10 ms.
// Every menu sound is this one with other numbers, so they are heard as parts of one machine.
const press = ({ toneHz, dropHz, toneReleaseS, tickHz, tickReleaseS, pitchVariation }: Press) =>
  definePatch({
    modules: {
      tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: toneHz },
      'tone-drop': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.01, depth: dropHz },
      'tone-level': { kind: KIND.GAIN, gain: 0 },
      'tone-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: toneReleaseS, depth: 0.35 },
      tick: { kind: KIND.NOISE, colour: NOISE.WHITE },
      'tick-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: tickHz, q: 6 },
      'tick-level': { kind: KIND.GAIN, gain: 0 },
      'tick-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: tickReleaseS, depth: 0.5 },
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
    variation: pitchVariation ? [{ module: 'tone', knob: KNOB.FREQUENCY_HZ, share: pitchVariation }] : [],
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
    // a narrow tick passes little energy, so it sits at 0 dB; a press repeated faster than this is one sound
    mix: { bus: BUS.UI, gainDb: 0, positional: false, maxVoices: 2, cooldownS: 0.03, priority: 1 },
  });

// A switch thrown: the click's bigger sibling, lower and a little longer, so it lands as a clunk. On and off differ
// by a tone and a half and by how bright the tick is, enough to tell them apart and no more; neither varies in pitch,
// which would blur that.
const CLUNK = { dropHz: 450, toneReleaseS: 0.04, tickReleaseS: 0.02, pitchVariation: 0 } as const;

export const SOUNDS = {
  // a menu button
  click: press({
    toneHz: 1200,
    dropHz: 800,
    toneReleaseS: 0.015,
    tickHz: 3500,
    tickReleaseS: 0.012,
    pitchVariation: 0.04,
  }),
  'toggle-on': press({ ...CLUNK, toneHz: 640, tickHz: 2300 }),
  'toggle-off': press({ ...CLUNK, toneHz: 540, tickHz: 1900 }),
} as const satisfies Record<string, Patch>;

/** A sound's id, as people type it. */
export type SoundId = keyof typeof SOUNDS;
