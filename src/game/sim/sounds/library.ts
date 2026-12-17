// The game's sounds, by the id people type (`sound play click`, once the commands exist): each a patch (patch.ts),
// tuned in the sound studio's prototype (docs/plans/audio-studio/) and pasted here. Plain data.
import type { CarType } from '#game/sim/vehicle-spec';
import { forest, lake, wind } from './ambience';
import { carDoor, engineOff, engineStart } from './car-doors';
import { engine } from './engine';
import { IMPACT, IMPACTS, type ImpactMember } from './impacts';
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { kioskHatchUp, kioskKnock } from './kiosk-back';
import { kioskShutterDown, kioskShutterUp } from './kiosk-shutter';
import { BUS, definePatch, OUT, type Patch, PRIORITY } from './patch';
import { STEPS, StepGround, stepLand } from './steps';
import { turboKickBlue, turboKickOrange, turboLevelUpBlue, turboLevelUpOrange } from './turbo';
import { tyres } from './tyres';
import { flatTyre, wade } from './wheels';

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
    // a narrow tick passes little energy, so it sits at 0 dB; a press repeated faster than this is one sound.
    // Ambient, though it is a press: flat at 0 m, it would beat every placed one-shot of its own tier, the car door
    // and the crash included, and the button shows the press anyway
    mix: { bus: BUS.UI, gainDb: 0, positional: false, maxVoices: 2, cooldownS: 0.03, priority: PRIORITY.AMBIENT },
  });

// A switch thrown: the click's bigger sibling, lower and a little longer, so it lands as a clunk. Which way it went
// is in the tone's direction, heard without the other to compare with: on rises into place, off falls. They also
// sit a tone and a half apart, with a brighter tick for on. Neither varies in pitch, which would blur that.
const CLUNK = { bendS: 0.025, toneReleaseS: 0.04, tickReleaseS: 0.02, pitchVariation: 0 } as const;

/**
 * The game's sounds by the id people type (`sound play car-door`): the one place each id is written. Code plays a
 * sound by its name here, never by the id.
 */
export const SOUND = {
  CLICK: 'click',
  TOGGLE_ON: 'toggle-on',
  TOGGLE_OFF: 'toggle-off',
  ENGINE_VOLVO: 'engine-volvo',
  ENGINE_SAAB: 'engine-saab',
  ENGINE_EPA: 'engine-epa',
  ENGINE_TRAKTOR: 'engine-traktor',
  ENGINE_POLIS: 'engine-polis',
  ENGINE_CROSSER: 'engine-crosser',
  /** the squeal of the tyres of the car you drive */
  TYRES: 'tyres',
  /** the driver's door, opened and shut as you get in or out */
  CAR_DOOR: 'car-door',
  /** the starter cranking as you get in, before the engine catches */
  ENGINE_START: 'engine-start',
  /** the engine switched off as you get out */
  ENGINE_OFF: 'engine-off',
  /** a car hitting a wall or another car */
  CRASH: 'crash',
  /** the same, when the hit cracks a car's glass */
  CRASH_GLASS: 'crash-glass',
  /** a person knocked down by a car */
  KNOCK_DOWN: 'knock-down',
  /** street furniture and fence panels knocked over (the Rapier lab), by what they are made of */
  PROP_TIN: 'prop-tin',
  PROP_PLASTIC: 'prop-plastic',
  PROP_POLE: 'prop-pole',
  PROP_WOOD: 'prop-wood',
  PROP_SOFT: 'prop-soft',
  /** a car driving into water */
  SPLASH: 'splash',
  /** the drift's mini-turbo firing from the blue spark: a deep whoff */
  TURBO_KICK_BLUE: 'turbo-kick-blue',
  /** from the orange spark: a deeper, longer one */
  TURBO_KICK_ORANGE: 'turbo-kick-orange',
  /** a drift's mini-turbo reaching the blue spark: the exhaust backfires */
  TURBO_LEVEL_UP_BLUE: 'turbo-level-up-blue',
  /** reaching the orange: twice, deeper */
  TURBO_LEVEL_UP_ORANGE: 'turbo-level-up-orange',
  /** a burst tyre thumping once a turn */
  FLAT_TYRE: 'flat-tyre',
  /** a car driving through water */
  WADE: 'wade',
  /** birds and leaves where the trees are (ambience.ts) */
  AMBIENCE_FOREST: 'ambience-forest',
  /** the lake lapping, near it */
  AMBIENCE_LAKE: 'ambience-lake',
  /** the wind over open ground */
  AMBIENCE_WIND: 'ambience-wind',
  /** your footsteps on foot, by what you step on (steps.ts) */
  STEP_HARD: 'step-hard',
  STEP_GRAVEL: 'step-gravel',
  STEP_GRASS: 'step-grass',
  /** on a car's roof or bonnet */
  STEP_METAL: 'step-metal',
  /** wading */
  STEP_WATER: 'step-water',
  /** landing from a jump */
  STEP_LAND: 'step-land',
  /** the kiosk's roller shutter rolled down at closing, and up into its box (kiosk-shutter.ts) */
  KIOSK_SHUTTER_DOWN: 'kiosk-shutter-down',
  KIOSK_SHUTTER_UP: 'kiosk-shutter-up',
  /** your knuckles on the kiosk's back wall on her night side, and its small hatch sliding up (kiosk-back.ts) */
  KIOSK_KNOCK: 'kiosk-knock',
  KIOSK_HATCH_UP: 'kiosk-hatch-up',
} as const;
/** A sound's id, as people type it. */
export type SoundId = (typeof SOUND)[keyof typeof SOUND];

export const SOUNDS = {
  // a menu button
  [SOUND.CLICK]: press({
    toneHz: 1200,
    bendHz: 800,
    bendS: 0.01,
    toneReleaseS: 0.015,
    tickHz: 3500,
    tickReleaseS: 0.012,
    pitchVariation: 0.04,
  }),
  [SOUND.TOGGLE_ON]: press({ ...CLUNK, toneHz: 640, bendHz: -280, tickHz: 2300 }),
  [SOUND.TOGGLE_OFF]: press({ ...CLUNK, toneHz: 540, bendHz: 450, tickHz: 1900 }),
  // The engines: one recipe (engine.ts), told apart by how fast they fire, how evenly, and how bright they get.
  // First guesses from what each car is, to be tuned by ear. Lowered and darkened once, after a first listen found
  // them sharp: growl before brightness.
  // the B21, a slow-revving four: the version picked by ear from four try-outs, deep and with its pistons heard
  [SOUND.ENGINE_VOLVO]: engine({ idleHz: 21, topHz: 120, roughness: 0.24, brightHz: 800, boom: 1.7, pistons: 0.28 }),
  [SOUND.ENGINE_SAAB]: engine({ idleHz: 26, topHz: 160, roughness: 0.1, brightHz: 1200 }), // a turbo: smoother, revs higher
  [SOUND.ENGINE_EPA]: engine({ idleHz: 22, topHz: 85, roughness: 0.22, brightHz: 1100 }), // geared down to 30 km/h: it screams at walking pace
  [SOUND.ENGINE_TRAKTOR]: engine({ idleHz: 16, topHz: 62, roughness: 0.32, brightHz: 850 }), // a slow diesel that lopes
  [SOUND.ENGINE_POLIS]: engine({ idleHz: 27, topHz: 170, roughness: 0.07, brightHz: 1350 }), // new, even and sharp
  [SOUND.ENGINE_CROSSER]: engine({ idleHz: 34, topHz: 220, roughness: 0.3, brightHz: 1900 }), // a 250 cc two-stroke: buzzy, revs high (#299)
  // rubber sliding on the road: a drift, a hard stop, a burnout (tyres.ts)
  [SOUND.TYRES]: tyres,
  // getting into a car and out of it (car-doors.ts): the driver's door, the starter, and the engine switched off
  [SOUND.CAR_DOOR]: carDoor,
  [SOUND.ENGINE_START]: engineStart,
  [SOUND.ENGINE_OFF]: engineOff,
  // hits, one family by what was hit (impacts.ts)
  [SOUND.CRASH]: IMPACTS[IMPACT.CAR],
  [SOUND.CRASH_GLASS]: IMPACTS[IMPACT.CAR_GLASS],
  [SOUND.KNOCK_DOWN]: IMPACTS[IMPACT.PERSON],
  [SOUND.PROP_TIN]: IMPACTS[IMPACT.TIN],
  [SOUND.PROP_PLASTIC]: IMPACTS[IMPACT.PLASTIC],
  [SOUND.PROP_POLE]: IMPACTS[IMPACT.POLE],
  [SOUND.PROP_WOOD]: IMPACTS[IMPACT.WOOD],
  [SOUND.PROP_SOFT]: IMPACTS[IMPACT.SOFT],
  [SOUND.SPLASH]: IMPACTS[IMPACT.SPLASH],
  // the car's wheels and its turbo, beside the engine and the squeal (turbo.ts, wheels.ts)
  [SOUND.TURBO_KICK_BLUE]: turboKickBlue,
  [SOUND.TURBO_KICK_ORANGE]: turboKickOrange,
  [SOUND.TURBO_LEVEL_UP_BLUE]: turboLevelUpBlue,
  [SOUND.TURBO_LEVEL_UP_ORANGE]: turboLevelUpOrange,
  [SOUND.FLAT_TYRE]: flatTyre,
  [SOUND.WADE]: wade,
  // the places around you, each as loud as how much of it there is (ambience.ts)
  [SOUND.AMBIENCE_FOREST]: forest,
  [SOUND.AMBIENCE_LAKE]: lake,
  [SOUND.AMBIENCE_WIND]: wind,
  // your feet, one family by what they land on (steps.ts)
  [SOUND.STEP_HARD]: STEPS[StepGround.HARD],
  [SOUND.STEP_GRAVEL]: STEPS[StepGround.GRAVEL],
  [SOUND.STEP_GRASS]: STEPS[StepGround.GRASS],
  [SOUND.STEP_METAL]: STEPS[StepGround.METAL],
  [SOUND.STEP_WATER]: STEPS[StepGround.WATER],
  [SOUND.STEP_LAND]: stepLand,
  // the kiosk's roller shutter, at its hatch (kiosk-shutter.ts)
  [SOUND.KIOSK_SHUTTER_DOWN]: kioskShutterDown,
  [SOUND.KIOSK_SHUTTER_UP]: kioskShutterUp,
  // round the kiosk's back on her night side (kiosk-back.ts)
  [SOUND.KIOSK_KNOCK]: kioskKnock,
  [SOUND.KIOSK_HATCH_UP]: kioskHatchUp,
} as const satisfies Record<SoundId, Patch>;

/** Each impact's sound. */
export const IMPACT_SOUND: Readonly<Record<ImpactMember, SoundId>> = {
  [IMPACT.CAR]: SOUND.CRASH,
  [IMPACT.CAR_GLASS]: SOUND.CRASH_GLASS,
  [IMPACT.PERSON]: SOUND.KNOCK_DOWN,
  [IMPACT.TIN]: SOUND.PROP_TIN,
  [IMPACT.PLASTIC]: SOUND.PROP_PLASTIC,
  [IMPACT.POLE]: SOUND.PROP_POLE,
  [IMPACT.WOOD]: SOUND.PROP_WOOD,
  [IMPACT.SOFT]: SOUND.PROP_SOFT,
  [IMPACT.SPLASH]: SOUND.SPLASH,
};

/** Each ground's step. */
export const STEP_SOUND: Readonly<Record<StepGround, SoundId>> = {
  [StepGround.HARD]: SOUND.STEP_HARD,
  [StepGround.GRAVEL]: SOUND.STEP_GRAVEL,
  [StepGround.GRASS]: SOUND.STEP_GRASS,
  [StepGround.METAL]: SOUND.STEP_METAL,
  [StepGround.WATER]: SOUND.STEP_WATER,
};

/** Each car type's engine. */
export const ENGINE_BY_CAR: Readonly<Record<CarType, SoundId>> = {
  volvo: SOUND.ENGINE_VOLVO,
  saab: SOUND.ENGINE_SAAB,
  epa: SOUND.ENGINE_EPA,
  traktor: SOUND.ENGINE_TRAKTOR,
  polis: SOUND.ENGINE_POLIS,
  crosser: SOUND.ENGINE_CROSSER,
};
