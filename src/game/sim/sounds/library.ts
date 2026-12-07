// The game's sounds, by the id people type (`sound play click`, once the commands exist): each a patch (patch.ts),
// tuned in the sound studio's prototype (docs/plans/audio-studio/) and pasted here. Plain data.
import type { CarType } from '../vehicle-spec';
import { engine } from './engine';
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT, type Patch } from './patch';

// Sounds with the same job are one family (docs/plans/audio.md, "Sound families"): one recipe, as a function, and
// the few named things its members differ in, each of which means something.

/** What tells one of the menu's presses from another: the rest of the sound is the same for all of them. */
interface Press {
  /** where the tone lands (Hz) */
  toneHz: number;
  /**
   * how far from there it starts (Hz), the knock of the press: above, it falls, which is a press and a switch going
   * off; below (a negative number), it rises, which is a switch going on
   */
  bendHz: number;
  /** how long the tone takes to get there (s) */
  bendS: number;
  /** how long the tone takes to die away (s): a few hundredths more turns a click into a clunk */
  toneReleaseS: number;
  /** the middle of the tick's noise (Hz): lower is a bigger, duller part */
  tickHz: number;
  tickReleaseS: number;
  /** the share of the tone's pitch rolled each play; 0 for sounds told apart by their pitch */
  pitchVariation: number;
}

// A press in the menus, as of a real switch and not a beep: a narrow tick of noise and a tone that bends into place.
// Every menu sound is this one with other numbers, so they are heard as parts of one machine.
const press = ({ toneHz, bendHz, bendS, toneReleaseS, tickHz, tickReleaseS, pitchVariation }: Press) =>
  definePatch({
    modules: {
      tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: toneHz },
      'tone-bend': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: bendS, depth: bendHz },
      'tone-level': { kind: KIND.GAIN, gain: 0 },
      'tone-amp': { kind: KIND.ENVELOPE, attackS: 0.002, releaseS: toneReleaseS, depth: 0.35 },
      tick: { kind: KIND.NOISE, colour: NOISE.WHITE },
      'tick-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: tickHz, q: 6 },
      'tick-level': { kind: KIND.GAIN, gain: 0 },
      'tick-amp': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: tickReleaseS, depth: 0.5 },
    },
    wires: [
      { from: 'tone-bend', to: 'tone', knob: KNOB.FREQUENCY_HZ },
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

// A switch thrown: the click's bigger sibling, lower and a little longer, so it lands as a clunk. Which way it went
// is in the tone's direction, heard without the other to compare with: on rises into place, off falls. They also
// sit a tone and a half apart, with a brighter tick for on. Neither varies in pitch, which would blur that.
const CLUNK = { bendS: 0.025, toneReleaseS: 0.04, tickReleaseS: 0.02, pitchVariation: 0 } as const;

export const SOUNDS = {
  // a menu button
  click: press({
    toneHz: 1200,
    bendHz: 800,
    bendS: 0.01,
    toneReleaseS: 0.015,
    tickHz: 3500,
    tickReleaseS: 0.012,
    pitchVariation: 0.04,
  }),
  'toggle-on': press({ ...CLUNK, toneHz: 640, bendHz: -280, tickHz: 2300 }),
  'toggle-off': press({ ...CLUNK, toneHz: 540, bendHz: 450, tickHz: 1900 }),
  // The engines: one recipe (engine.ts), told apart by how fast they fire, how evenly, and how bright they get.
  // First guesses from what each car is, to be tuned by ear. Lowered and darkened once, after a first listen found
  // them sharp: growl before brightness.
  'engine-volvo': engine({ idleHz: 24, topHz: 165, roughness: 0.16, brightHz: 1300 }), // the B21, a slow-revving four
  'engine-saab': engine({ idleHz: 26, topHz: 190, roughness: 0.1, brightHz: 1600 }), // a turbo: smoother, revs higher
  'engine-epa': engine({ idleHz: 22, topHz: 85, roughness: 0.22, brightHz: 1100 }), // geared down to 30 km/h: it screams at walking pace
  'engine-traktor': engine({ idleHz: 16, topHz: 62, roughness: 0.32, brightHz: 850 }), // a slow diesel that lopes
  'engine-polis': engine({ idleHz: 27, topHz: 200, roughness: 0.07, brightHz: 1800 }), // new, even and sharp
  // Try-outs of the Volvo's engine, to pick the closest by ear with ?engine=a (b, c, d). To be deleted once one is
  // chosen and written into engine-volvo above.
  'engine-try-a': engine({ idleHz: 24, topHz: 165, roughness: 0.16, brightHz: 1300 }), // as engine-volvo is now
  'engine-try-b': engine({ idleHz: 21, topHz: 140, roughness: 0.2, brightHz: 1000, boom: 1.8 }), // deeper and darker: all growl
  'engine-try-c': engine({ idleHz: 24, topHz: 165, roughness: 0.22, brightHz: 1200, pistons: 0.3, pistonsCents: 22 }), // the pistons: more of the beating copy, further out of tune, and rougher
  'engine-try-d': engine({
    idleHz: 21,
    topHz: 145,
    roughness: 0.24,
    brightHz: 1050,
    boom: 1.7,
    pistons: 0.3,
    pistonsCents: 20,
  }), // both: deep, and the pistons
} as const satisfies Record<string, Patch>;

/** A sound's id, as people type it. */
export type SoundId = keyof typeof SOUNDS;

/** Each car type's engine. */
export const ENGINE_BY_CAR: Readonly<Record<CarType, SoundId>> = {
  volvo: 'engine-volvo',
  saab: 'engine-saab',
  epa: 'engine-epa',
  traktor: 'engine-traktor',
  polis: 'engine-polis',
};
