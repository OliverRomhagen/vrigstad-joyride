// The game's sounds, by the id people type (`sound play click`, once the commands exist): each a patch (patch.ts),
// tuned in the sound studio's prototype (docs/plans/audio-studio/) and pasted here. Plain data.
import { MAX_STARS } from '#game/police';
import { type CarParts, PART_SLOTS } from '#game/sim/car-part-types';
import { EXHAUSTS } from '#game/sim/parts/exhaust';
import type { CarType } from '#game/sim/vehicle-spec';
import { forest, lake, wind } from './ambience';
import { carDoorOpen, carDoorShut, engineOff, engineStart } from './car-doors';
import { type EngineVoice, engine } from './engine';
import { EXHAUST_ORDER, EXHAUST_TONE, type ExhaustId, exhaustVoice } from './exhaust';
import { CUCARACHA_S, cowHorn, cucarachaHorn, HORN_PARTS, HORNS, horn } from './horns';
import { IMPACT, IMPACTS, type ImpactMember } from './impacts';
import { accordion, comp, dunkBass, kick, oompah, reed } from './instruments';
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { kioskHatchUp, kioskKnock } from './kiosk-back';
import { kioskShutterDown, kioskShutterUp } from './kiosk-shutter';
import { BUS, definePatch, type Mix, OUT, type Patch, PRIORITY } from './patch';
import { radioSquelch, siren } from './siren';
import { STEPS, StepGround, stepLand } from './steps';
import { toyWhoosh } from './toys';
import { exhaustPop, turboKickBlue, turboKickOrange, turboLevelUpBlue, turboLevelUpOrange } from './turbo';
import { tyres } from './tyres';
import { WEAPON_SOUND, weaponSounds } from './weapons';
import { flatTyre, wade } from './wheels';

// The engines: one recipe (engine.ts), one voice a model, each from the real engine the model has (#1415). The Volvo
// is the anchor, tuned by ear: the game plays a real firing rate at about 0.8 of itself at idle and 0.6 flat out,
// and every other voice is scaled the same way from its engine's real idle and redline, except where its comment says
// why not. Firing rate is rpm × cylinders
// / 120. Researched from manufacturer data, workshop manuals and engine references; still to be tuned by ear.
// Volvo 240, B230F: a 2.3 eight-valve four, 1-3-4-2, idle ~800 and ~6000 rpm. Picked by ear from four try-outs, deep
// and with its pistons heard: the mellow, hollow redblock
const VOLVO: EngineVoice = { idleHz: 21, topHz: 120, roughness: 0.14, brightHz: 800, boom: 1.7, pistons: 0.28 };
// Saab 900 Turbo 16, B202: a 2.0 sixteen-valve four with a Garrett T3, idle ~850, fuel cut at 6200 rpm. It revs to
// about where the 240 does; the 16 valves' brighter, smoother top tells it apart
const SAAB: EngineVoice = {
  pipeS: 0.0065,
  blockHz: 340,
  raspHz: 760,
  idleHz: 23,
  topHz: 130,
  roughness: 0.1,
  brightHz: 1300,
  boom: 1.2,
  pistons: 0.14,
  sharpness: 16,
  rasp: 0.2,
};
// Volvo XC70 P2, B5254T2 2.5T: a petrol inline five, 1-2-4-5-3 every 144°, a light-pressure TD04L, idle ~850 and
// ~6300 rpm. Its crank orders fall between the firing note's harmonics: the five's warble. Petrol was the likelier
// Swedish XC70 until 2007, when diesel took over
const XC70: EngineVoice = {
  pipeS: 0.01,
  blockHz: 320,
  raspHz: 700,
  idleHz: 28,
  topHz: 155,
  roughness: 0.08,
  brightHz: 1100,
  boom: 1.3,
  pistons: 0.2,
  cylinders: 5,
  firing: [1, 0.8, 0.93, 0.74, 0.88],
  rasp: 0.2,
};
// the police XC70, D5: a 2.4 diesel five, the engine the Swedish police most often specified, idle ~775, 5000 rpm,
// a variable-geometry turbo. A dull exhaust, and a knock a firing, loudest idling and at light load:
// what tells it from the petrol XC70 standing still
const POLIS: EngineVoice = {
  pipeS: 0.012,
  blockHz: 280,
  raspHz: 560,
  idleHz: 26,
  topHz: 125,
  roughness: 0.06,
  brightHz: 800,
  boom: 1.5,
  pistons: 0.18,
  cylinders: 5,
  firing: [1, 0.82, 0.95, 0.78, 0.9],
  boomHz: 110,
  clatter: { hz: 2600, idle: 0.5, onLoad: 0.15 },
};
// Chevrolet Impala 1970, the 350 small-block: a cross-plane V8, 1-8-4-3-6-5-7-2, the banks firing L R R L R L L R,
// idle ~650 and ~5000 rpm. One bank's manifold and crossover run longer to its single exhaust, so its pulses arrive
// weaker, and the uneven pulses each bank sends are its burble. Long pipes and a big silencer boom lowest of the set.
// Flat out well under the scaling rule's 200 Hz, below the Micra's scream: at 200 the bangs ran into one even tone and
// a playtest heard an F1 car, not a burble. A lazy small-block on a three-speed automatic changes up early anyway.
// Its brightness stays the Volvo's, dark, for the same reason
const IMPALA: EngineVoice = {
  pipeS: 0.014,
  blockHz: 240,
  raspHz: 480,
  idleHz: 32,
  topHz: 130,
  roughness: 0.08,
  brightHz: 800,
  boom: 1.4,
  pistons: 0.32,
  cylinders: 8,
  firing: [1, 0.72, 0.72, 1, 0.72, 1, 1, 0.72],
  boomHz: 110,
  sharpness: 16,
  rasp: 0.6,
  bankTiming: 0.14,
};
// Nissan Micra K11, CG13DE: a 1.3 sixteen-valve aluminium four, idle ~750 and ~6500 rpm. Thin and buzzy, revving
// freely; a small single pipe, a boom a little above the Volvo's (a weaker, higher one left it in a mower's register). Flat out a little above the scaling rule's 130 Hz, for the
// small engine's scream
const MICRA: EngineVoice = {
  pipeS: 0.0055,
  blockHz: 380,
  raspHz: 1150,
  idleHz: 22,
  topHz: 140,
  // a worn little engine: its unevenness from the recipe's random firing-to-firing variation, its lope kept low
  roughness: 0.1,
  brightHz: 1100,
  boom: 1.3,
  pistons: 0.18,
  firing: [1, 0.95, 0.98, 0.93],
  boomHz: 150,
  sharpness: 16,
  rasp: 0.35,
};
// Volvo Duett P210 as an EPA, B18: a 1.8 pushrod four, idle ~650; geared to 30 km/h it runs near 5500 rpm, so it
// screams at walking pace. Busy and tinny, a bright edge on each bang, and a lumpy idle
const EPA: EngineVoice = {
  pipeS: 0.006,
  blockHz: 360,
  raspHz: 980,
  idleHz: 17,
  topHz: 105,
  roughness: 0.2,
  brightHz: 1300,
  boom: 1,
  pistons: 0.22,
  clatter: { hz: 2800, idle: 0.2, onLoad: 0.2 },
  sharpness: 16,
  rasp: 0.6,
};
// John Deere 6820, 6068T PowerTech: a 6.8 turbo-diesel inline six, 1-5-3-6-2-4 every 120°, 850 idle to a governed
// 2250 rpm. A six at 850 fires faster than a four idling, so it idles above a car; the governor keeps the pitch in a
// narrow band while it gets louder and gruffer. A clatter idling, softer under load
const TRAKTOR: EngineVoice = {
  pipeS: 0.005,
  blockHz: 260,
  raspHz: 520,
  idleHz: 30,
  topHz: 78,
  roughness: 0.12,
  brightHz: 1600,
  boom: 1,
  pistons: 0.05,
  cylinders: 6,
  firing: [1, 0.97, 0.99, 0.96, 1, 0.98],
  boomHz: 120,
  clatter: { hz: 2400, idle: 0.6, onLoad: 0.3 },
  rasp: 0.25,
};
// the motocross bike, a 250 cc two-stroke: buzzy, revving high (#299). Its first guess, as it came in, not yet heard
// against its real engine as the cars above were
const CROSSER: EngineVoice = { idleHz: 34, topHz: 220, roughness: 0.3, brightHz: 1900 };
// the cargo moped's 50 cc Sachs, a two-stroke single: a slow putt at idle, uneven, and a thin rasp through its short
// pipe. One cylinder, so no cylinder differs from another. A first guess, not yet heard against a real one
const FLAKMOPED: EngineVoice = {
  pipeS: 0.0045,
  blockHz: 420,
  raspHz: 1300,
  idleHz: 24,
  topHz: 100,
  roughness: 0.3,
  brightHz: 1700,
  boom: 0.6,
  pistons: 0,
  sharpness: 16,
  rasp: 0.5,
};
// a hire jetski's three-cylinder four-stroke (#2786), a Rotax-like 900 cc: idling it burbles through the water, and
// under way it howls higher than a car, with the jet pump's whine on top (the clatter). The boom is muffled, as the
// exhaust leaves under the hull. A first guess, not yet heard against a real one
const JETSKI: EngineVoice = {
  idleHz: 26,
  topHz: 170,
  roughness: 0.15,
  brightHz: 2100,
  boom: 0.5,
  pistons: 0.1, // the recipe has no three-cylinder rumble yet: its default four is near enough under the howl
  clatter: { hz: 2800, idle: 0.05, onLoad: 0.35 },
  rasp: 0.3,
};
// a radio-controlled toy's electric motor (#703): a smooth whine an octave and more above any engine, with no
// exhaust to boom and no pistons to beat, and the gears' faint high chatter under load (the clatter) and a breath of
// rasp from the brushes (#2004). Not a beep: no pure tone, the bangs' harmonics sweep through the bands as it revs.
// Measured, not yet heard against a real one
// Its idle at 125 Hz and its bangs sharp, so it climbs as it revs: from 70, plain, it measured quieter flat out than at a third.
// The toys' whines sit about 3½ semitones under their first guesses (150–600 Hz here), which wore on the ear over a flight
const RC: EngineVoice = {
  idleHz: 125,
  sharpness: 16,
  topHz: 490,
  roughness: 0,
  brightHz: 4200,
  boom: 0,
  pistons: 0,
  rasp: 0.05,
  clatter: { hz: 3200, idle: 0.05, onLoad: 0.25 },
};
// the RC plane's propeller (#2004): the same recipe as a buzz, its firings each a blade passing. An electric motor's
// blades all alike, so no pistons: with them, and lower, it leaned towards a moped. A rasp band where the air chops.
// No boom: nothing under its firing note
const PROP_RC: EngineVoice = {
  idleHz: 130,
  topHz: 340,
  roughness: 0.03,
  pistons: 0,
  boom: 0,
  raspHz: 1800,
  rasp: 0.2,
  brightHz: 3700,
};
// the RC helicopter's rotor (#2004): the blades' slap, each firing a blade passing overhead, 45 a second spinning idle
// and 110 flat out, a small rotor's quick flutter (at 22 to 75 it was a real helicopter far off). Sharp bangs, as a
// slap is short; the block band set high for the small blades' chop, and no boom
const ROTOR_RC: EngineVoice = {
  idleHz: 45,
  topHz: 110,
  sharpness: 16,
  roughness: 0.02,
  pistons: 0.1,
  boom: 0,
  blockHz: 420,
  raspHz: 1100,
  rasp: 0.35,
  brightHz: 2500,
};
// and its electric motor under the rotor, geared down to it: a whine of its own, well above the slap
const ROTOR_MOTOR: EngineVoice = {
  idleHz: 165,
  topHz: 740,
  roughness: 0,
  brightHz: 4200,
  boom: 0,
  pistons: 0,
  rasp: 0.05,
};

/**
 * An RC toy's motor: an engine patch at a toy's level, full within `referenceM` (m), about the camera's distance behind it, and stopped past
 * `maxM`. The engine recipe's own mix is for a car heard from 12 m behind it.
 */
const toy = <P extends Patch>(patch: P, mix: Pick<Mix, 'gainDb' | 'referenceM' | 'maxM'>): P => ({
  ...patch,
  mix: { ...patch.mix, ...mix },
});

/**
 * how many other cars are heard at once, the nearest (other-cars.ts): an engine each, and a squeal while one slides.
 * One per star, as each star sends a police car: at three stars every car chasing you is heard
 */
export const OTHER_CARS_HEARD = MAX_STARS;

/**
 * Another car's engine or squeal (#1181): the same sound as in the car you drive, on the world tier, below what you
 * do yourself, so with the voices full the car you drive and its crashes keep theirs and a passing car gives way. A
 * few at once, each its own voice, rather than the one the car you drive has.
 */
const fromAnotherCar = <P extends Patch>(patch: P): P => ({
  ...patch,
  // one more than the cars heard: a car let go fades out on its voice while the next starts, and the oldest of a
  // sound's own is the one stopped, which could be a car still passing
  mix: { ...patch.mix, priority: PRIORITY.WORLD, maxVoices: OTHER_CARS_HEARD + 1 },
});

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

// A board hit in a round at the shooting range (#545), lit or not: two bell notes a fifth apart, the upper a beat after the
// lower, rising as a reward does (a fall would sound like a miss). Our own: two sine tones, no tune. Heard over the
// shot's snap, so it sits on the UI bus, unplaced, and a quick double hit rings twice.
const rangeHit = definePatch({
  modules: {
    ring: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 1568 },
    'ring-bend': { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.03, depth: -180 },
    'ring-level': { kind: KIND.GAIN, gain: 0 },
    'ring-amp': { kind: KIND.ENVELOPE, attackS: 0.003, releaseS: 0.3, depth: 0.24 },
    fifth: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 2349 },
    'fifth-level': { kind: KIND.GAIN, gain: 0 },
    'fifth-amp': { kind: KIND.ENVELOPE, delayS: 0.07, attackS: 0.003, releaseS: 0.5, depth: 0.3 },
  },
  wires: [
    { from: 'ring-bend', to: 'ring', knob: KNOB.FREQUENCY_HZ },
    { from: 'ring', to: 'ring-level' },
    { from: 'ring-amp', to: 'ring-level', knob: KNOB.GAIN },
    { from: 'ring-level', to: OUT },
    { from: 'fifth', to: 'fifth-level' },
    { from: 'fifth-amp', to: 'fifth-level', knob: KNOB.GAIN },
    { from: 'fifth-level', to: OUT },
  ],
  isLoop: false,
  variation: [],
  controls: [
    {
      label: 'pitch',
      help: 'how high the bell rings',
      targets: [
        { module: 'ring', knob: KNOB.FREQUENCY_HZ, from: 800, to: 2400 },
        { module: 'fifth', knob: KNOB.FREQUENCY_HZ, from: 1200, to: 3600 },
      ],
    },
    {
      label: 'ring',
      help: 'how long it rings',
      targets: [{ module: 'fifth-amp', knob: KNOB.RELEASE_S, from: 0.15, to: 1 }],
    },
  ],
  mix: { bus: BUS.UI, gainDb: -4, positional: false, maxVoices: 3, cooldownS: 0.05, priority: PRIORITY.AMBIENT },
});

// A switch thrown: the click's bigger sibling, lower and a little longer, so it lands as a clunk. Which way it went
// is in the tone's direction, heard without the other to compare with: on rises into place, off falls. They also
// sit a tone and a half apart, with a brighter tick for on. Neither varies in pitch, which would blur that.
const CLUNK = { bendS: 0.025, toneReleaseS: 0.04, tickReleaseS: 0.02, pitchVariation: 0 } as const;

/**
 * The game's sounds by the id people type (`sound play car-door-open`): the one place each id is written. Code plays a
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
  ENGINE_XC70: 'engine-xc70',
  ENGINE_IMPALA: 'engine-impala',
  ENGINE_MICRA: 'engine-micra',
  ENGINE_CROSSER: 'engine-crosser',
  ENGINE_JETSKI: 'engine-jetski',
  ENGINE_FLAKMOPED: 'engine-flakmoped',
  /** the RC car's electric motor */
  ENGINE_RC: 'engine-rc',
  /** the RC plane's propeller, and the air it rushes through (toys.ts) */
  PROP_RC: 'prop-rc',
  TOY_WHOOSH: 'toy-whoosh',
  /** the RC helicopter's rotor, and its motor's whine under it */
  ROTOR_RC: 'rotor-rc',
  ROTOR_WHINE_RC: 'rotor-whine-rc',
  /** the same engines in the cars that pass you, traffic and the police (#1181) */
  OTHER_ENGINE_VOLVO: 'other-engine-volvo',
  OTHER_ENGINE_SAAB: 'other-engine-saab',
  OTHER_ENGINE_EPA: 'other-engine-epa',
  OTHER_ENGINE_TRAKTOR: 'other-engine-traktor',
  OTHER_ENGINE_POLIS: 'other-engine-polis',
  OTHER_ENGINE_XC70: 'other-engine-xc70',
  OTHER_ENGINE_IMPALA: 'other-engine-impala',
  OTHER_ENGINE_MICRA: 'other-engine-micra',
  OTHER_ENGINE_FLAKMOPED: 'other-engine-flakmoped',
  /** the squeal of the tyres of the car you drive */
  TYRES: 'tyres',
  /** the squeal of another car's tyres */
  OTHER_TYRES: 'other-tyres',
  /** the driver's door, opened and shut as you get in or out */
  CAR_DOOR_OPEN: 'car-door-open',
  CAR_DOOR_SHUT: 'car-door-shut',
  /** the horn of the car you drive, held with H (horns.ts): one per model that has one */
  HORN_VOLVO: 'horn-volvo',
  HORN_SAAB: 'horn-saab',
  HORN_XC70: 'horn-xc70',
  HORN_IMPALA: 'horn-impala',
  HORN_MICRA: 'horn-micra',
  HORN_EPA: 'horn-epa',
  HORN_TRAKTOR: 'horn-traktor',
  /** the horns Plåt-Pelle sells (#465): a cow, held, and La Cucaracha, played through once a press */
  HORN_COW: 'horn-cow',
  HORN_CUCARACHA: 'horn-cucaracha',
  /** the starter cranking as you get in, before the engine catches */
  ENGINE_START: 'engine-start',
  /** the engine switched off as you get out */
  ENGINE_OFF: 'engine-off',
  /** a police car's siren, from each car in the chase (siren.ts) */
  SIREN: 'siren',
  /** the police radio keyed as one of its lines shows (siren.ts) */
  RADIO_SQUELCH: 'radio-squelch',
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
  /** a pane of a bus shelter's glass bursting: by a car, a shot or a swing */
  PROP_GLASS: 'prop-glass',
  /** a car driving into water */
  SPLASH: 'splash',
  /** an RC toy breaking, and into the water */
  CRASH_TOY: 'crash-toy',
  SPLASH_TOY: 'splash-toy',
  /** a dive off the tower: in clean, and a magplask (#2603) */
  DIVE: 'dive',
  MAGPLASK: 'magplask',
  /** the drift's mini-turbo firing from the blue spark: a deep whoff */
  TURBO_KICK_BLUE: 'turbo-kick-blue',
  /** from the orange spark: a deeper, longer one */
  TURBO_KICK_ORANGE: 'turbo-kick-orange',
  /** a drift's mini-turbo reaching the blue spark: the exhaust backfires */
  TURBO_LEVEL_UP_BLUE: 'turbo-level-up-blue',
  /** reaching the orange: twice, deeper */
  TURBO_LEVEL_UP_ORANGE: 'turbo-level-up-orange',
  /** a straight pipe popping as the foot comes off at high revs (exhaust.ts), yours and another car's */
  EXHAUST_POP: 'exhaust-pop',
  OTHER_EXHAUST_POP: 'other-exhaust-pop',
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
  /** the music's dragspel reed (instruments.ts): `sound play` holds its middle note, a piece plays its notes */
  INSTRUMENT_REED: 'instrument-reed',
  /** the range's dragspel, brighter and wider than the reed (instruments.ts) */
  INSTRUMENT_ACCORDION: 'instrument-accordion',
  /** the range's oompah bass (instruments.ts) */
  INSTRUMENT_OOMPAH: 'instrument-oompah',
  /** the range's afterbeat chords, a tone a track (instruments.ts) */
  INSTRUMENT_COMP: 'instrument-comp',
  /** the EPA gang's bass box's kick, EPA-dunk's (instruments.ts) */
  INSTRUMENT_KICK: 'instrument-kick',
  /** and its offbeat bass, the "dunka" (instruments.ts) */
  INSTRUMENT_DUNK_BASS: 'instrument-dunk-bass',
  /** a board hit in a round at the shooting range: two bell notes, rising */
  RANGE_HIT: 'range-hit',
  /** the weapons': guns, throws, landings and hit marks (weapons.ts) */
  ...WEAPON_SOUND,
  /** the kiosk's roller shutter rolled down at closing, and up into its box (kiosk-shutter.ts) */
  KIOSK_SHUTTER_DOWN: 'kiosk-shutter-down',
  KIOSK_SHUTTER_UP: 'kiosk-shutter-up',
  /** your knuckles on the kiosk's back wall on her night side, and its small hatch sliding up (kiosk-back.ts) */
  KIOSK_KNOCK: 'kiosk-knock',
  KIOSK_HATCH_UP: 'kiosk-hatch-up',
} as const;
/**
 * The engines that take an exhaust at Skroten (sim/parts/exhaust.ts), by their sound: each plays a step of itself for
 * each exhaust (exhaust.ts), as `<engine>-<exhaust>` and `other-<engine>-<exhaust>`. The others have none to fit.
 */
const EXHAUST_ENGINES = {
  [SOUND.ENGINE_VOLVO]: VOLVO,
  [SOUND.ENGINE_SAAB]: SAAB,
  [SOUND.ENGINE_XC70]: XC70,
  [SOUND.ENGINE_IMPALA]: IMPALA,
  [SOUND.ENGINE_MICRA]: MICRA,
  [SOUND.ENGINE_EPA]: EPA,
} as const;
type ExhaustEngine = keyof typeof EXHAUST_ENGINES;
type ExhaustSoundId = `${ExhaustEngine}-${ExhaustId}` | `other-${ExhaustEngine}-${ExhaustId}`;

/** A sound's id, as people type it. */
export type SoundId = (typeof SOUND)[keyof typeof SOUND] | ExhaustSoundId;

/** An engine's patch lifted by its exhaust's level. */
const lifted = (patch: Patch, id: ExhaustId): Patch => ({
  ...patch,
  mix: { ...patch.mix, gainDb: patch.mix.gainDb + EXHAUST_TONE[id].liftDb },
});

/** the id of an engine's step for an exhaust, yours or another car's */
const exhaustSoundId = (engineId: ExhaustEngine, exhaust: ExhaustId, other: boolean): ExhaustSoundId =>
  other ? `other-${engineId}-${exhaust}` : `${engineId}-${exhaust}`;

// Every engine that takes an exhaust, through each: built once as the library loads, as every patch is
function exhaustSounds(): Record<ExhaustSoundId, Patch> {
  const out = {} as Record<ExhaustSoundId, Patch>;
  for (const [engineId, voice] of Object.entries(EXHAUST_ENGINES) as [ExhaustEngine, EngineVoice][])
    for (const exhaust of EXHAUST_ORDER) {
      const v = exhaustVoice(voice, exhaust);
      out[exhaustSoundId(engineId, exhaust, false)] = lifted(engine(v), exhaust);
      out[exhaustSoundId(engineId, exhaust, true)] = lifted(fromAnotherCar(engine({ ...v, passing: true })), exhaust);
    }
  return out;
}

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
  [SOUND.RANGE_HIT]: rangeHit,
  [SOUND.TOGGLE_OFF]: press({ ...CLUNK, toneHz: 540, bendHz: 450, tickHz: 1900 }),
  // the engines (above), in the car you drive and in the cars that pass you
  [SOUND.ENGINE_VOLVO]: engine(VOLVO),
  [SOUND.ENGINE_SAAB]: engine(SAAB),
  [SOUND.ENGINE_XC70]: engine(XC70),
  [SOUND.ENGINE_POLIS]: engine(POLIS),
  [SOUND.ENGINE_IMPALA]: engine(IMPALA),
  [SOUND.ENGINE_MICRA]: engine(MICRA),
  [SOUND.ENGINE_EPA]: engine(EPA),
  [SOUND.ENGINE_TRAKTOR]: engine(TRAKTOR),
  [SOUND.ENGINE_CROSSER]: engine(CROSSER),
  [SOUND.ENGINE_JETSKI]: engine(JETSKI),
  [SOUND.ENGINE_FLAKMOPED]: engine(FLAKMOPED),
  // the RC toys, heard from the camera that follows them, as your own car is: quiet, and gone soon past that
  [SOUND.ENGINE_RC]: toy(engine(RC), { gainDb: -24, referenceM: 2, maxM: 50 }),
  [SOUND.PROP_RC]: toy(engine(PROP_RC), { gainDb: -21, referenceM: 3, maxM: 120 }),
  [SOUND.TOY_WHOOSH]: toyWhoosh,
  [SOUND.ROTOR_RC]: toy(engine(ROTOR_RC), { gainDb: -26, referenceM: 2, maxM: 90 }),
  // the helicopter's motor under its slap, at the rotor's revs, quieter
  [SOUND.ROTOR_WHINE_RC]: toy(engine(ROTOR_MOTOR), { gainDb: -30, referenceM: 2, maxM: 90 }),
  [SOUND.OTHER_ENGINE_VOLVO]: fromAnotherCar(engine({ ...VOLVO, passing: true })),
  [SOUND.OTHER_ENGINE_SAAB]: fromAnotherCar(engine({ ...SAAB, passing: true })),
  [SOUND.OTHER_ENGINE_XC70]: fromAnotherCar(engine({ ...XC70, passing: true })),
  [SOUND.OTHER_ENGINE_POLIS]: fromAnotherCar(engine({ ...POLIS, passing: true })),
  [SOUND.OTHER_ENGINE_IMPALA]: fromAnotherCar(engine({ ...IMPALA, passing: true })),
  [SOUND.OTHER_ENGINE_MICRA]: fromAnotherCar(engine({ ...MICRA, passing: true })),
  [SOUND.OTHER_ENGINE_EPA]: fromAnotherCar(engine({ ...EPA, passing: true })),
  [SOUND.OTHER_ENGINE_FLAKMOPED]: fromAnotherCar(engine({ ...FLAKMOPED, passing: true })),
  [SOUND.OTHER_ENGINE_TRAKTOR]: fromAnotherCar(engine({ ...TRAKTOR, passing: true })),
  // rubber sliding on the road: a drift, a hard stop, a burnout (tyres.ts)
  [SOUND.TYRES]: tyres,
  // 6 dB under your own squeal: a police car sliding is heard, not on top of you
  [SOUND.OTHER_TYRES]: {
    ...fromAnotherCar(tyres),
    mix: { ...fromAnotherCar(tyres).mix, gainDb: tyres.mix.gainDb - 6 },
  },
  // getting into a car and out of it (car-doors.ts): the driver's door, the starter, and the engine switched off
  [SOUND.CAR_DOOR_OPEN]: carDoorOpen,
  [SOUND.HORN_VOLVO]: horn(HORNS.VOLVO),
  [SOUND.HORN_SAAB]: horn(HORNS.SAAB),
  [SOUND.HORN_XC70]: horn(HORNS.XC70),
  [SOUND.HORN_IMPALA]: horn(HORNS.IMPALA),
  [SOUND.HORN_MICRA]: horn(HORNS.MICRA),
  [SOUND.HORN_EPA]: horn(HORNS.EPA),
  [SOUND.HORN_TRAKTOR]: horn(HORNS.TRAKTOR),
  [SOUND.HORN_COW]: cowHorn,
  [SOUND.HORN_CUCARACHA]: cucarachaHorn,
  [SOUND.CAR_DOOR_SHUT]: carDoorShut,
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
  [SOUND.PROP_GLASS]: IMPACTS[IMPACT.GLASS],
  [SOUND.SPLASH]: IMPACTS[IMPACT.SPLASH],
  [SOUND.CRASH_TOY]: IMPACTS[IMPACT.TOY],
  [SOUND.SPLASH_TOY]: IMPACTS[IMPACT.TOY_SPLASH],
  [SOUND.DIVE]: IMPACTS[IMPACT.DIVE],
  [SOUND.MAGPLASK]: IMPACTS[IMPACT.MAGPLASK],
  // the police in the chase, from each car (siren.ts)
  [SOUND.SIREN]: siren,
  [SOUND.RADIO_SQUELCH]: radioSquelch,
  // the car's wheels and its turbo, beside the engine and the squeal (turbo.ts, wheels.ts)
  [SOUND.TURBO_KICK_BLUE]: turboKickBlue,
  [SOUND.TURBO_KICK_ORANGE]: turboKickOrange,
  [SOUND.TURBO_LEVEL_UP_BLUE]: turboLevelUpBlue,
  [SOUND.TURBO_LEVEL_UP_ORANGE]: turboLevelUpOrange,
  // the straight pipe's pop: under the engine's own sounds, a garnish on a lift-off, not a reward. Each car's
  // LIFT_OFF.REST_S (exhaust.ts) is the one rule that spaces its pops, so no cooldown here: a cooldown is kept per
  // sound, and every passing car shares one, so the backfire's own would drop a second car's pop
  [SOUND.EXHAUST_POP]: { ...exhaustPop, mix: { ...exhaustPop.mix, priority: PRIORITY.OWN_ACTION, cooldownS: 0 } },
  [SOUND.OTHER_EXHAUST_POP]: {
    ...fromAnotherCar(exhaustPop),
    mix: { ...fromAnotherCar(exhaustPop).mix, gainDb: exhaustPop.mix.gainDb - 3, cooldownS: 0 },
  },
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
  // the music's instruments (instruments.ts), played by the music player (src/game/audio/music.ts)
  [SOUND.INSTRUMENT_REED]: reed,
  [SOUND.INSTRUMENT_ACCORDION]: accordion,
  [SOUND.INSTRUMENT_OOMPAH]: oompah,
  [SOUND.INSTRUMENT_COMP]: comp,
  [SOUND.INSTRUMENT_KICK]: kick,
  [SOUND.INSTRUMENT_DUNK_BASS]: dunkBass,
  // the weapons', a family each for pops, throws, the minigun, splats and hit marks (weapons.ts)
  ...weaponSounds(),
  // each engine through each exhaust, yours and another car's (exhaust.ts)
  ...exhaustSounds(),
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
  [IMPACT.GLASS]: SOUND.PROP_GLASS,
  [IMPACT.SPLASH]: SOUND.SPLASH,
  [IMPACT.TOY]: SOUND.CRASH_TOY,
  [IMPACT.TOY_SPLASH]: SOUND.SPLASH_TOY,
  [IMPACT.DIVE]: SOUND.DIVE,
  [IMPACT.MAGPLASK]: SOUND.MAGPLASK,
};

/** Each ground's step. */
export const STEP_SOUND: Readonly<Record<StepGround, SoundId>> = {
  [StepGround.HARD]: SOUND.STEP_HARD,
  [StepGround.GRAVEL]: SOUND.STEP_GRAVEL,
  [StepGround.GRASS]: SOUND.STEP_GRASS,
  [StepGround.METAL]: SOUND.STEP_METAL,
  [StepGround.WATER]: SOUND.STEP_WATER,
};

/** Each car type's engine, for a car with no model of its own (the drawn stand-in body). */
export const ENGINE_BY_CAR: Readonly<Record<CarType, SoundId>> = {
  volvo: SOUND.ENGINE_VOLVO,
  saab: SOUND.ENGINE_SAAB,
  epa: SOUND.ENGINE_EPA,
  traktor: SOUND.ENGINE_TRAKTOR,
  polis: SOUND.ENGINE_POLIS,
  crosser: SOUND.ENGINE_CROSSER,
  jetski: SOUND.ENGINE_JETSKI,
  flakmoped: SOUND.ENGINE_FLAKMOPED,
  buss: SOUND.ENGINE_TRAKTOR, // shortcut: the tractor's diesel, until the bus gets an engine of its own
  rc: SOUND.ENGINE_RC,
};

/** Each model's engine, by its id in the vehicle registry (src/game/render/vehicle-registry.ts). */
export const ENGINE_BY_MODEL: Readonly<Record<string, SoundId>> = {
  volvo240: SOUND.ENGINE_VOLVO,
  saab900: SOUND.ENGINE_SAAB,
  xc70: SOUND.ENGINE_XC70,
  'xc70-police': SOUND.ENGINE_POLIS,
  impala1970: SOUND.ENGINE_IMPALA,
  'micra-k11': SOUND.ENGINE_MICRA,
  'duett-epa': SOUND.ENGINE_EPA,
  jd6820: SOUND.ENGINE_TRAKTOR,
  'husqvarna-250cr': SOUND.ENGINE_CROSSER,
  'mcb-1189': SOUND.ENGINE_FLAKMOPED,
};

/** What the engine is read from: the car's model, its type, and the exhaust in its parts. */
type EngineOf = { type: CarType; model: string | null; parts?: CarParts };

// its model's, or its type's when it has no model
const stockEngineFor = (car: EngineOf): SoundId =>
  (car.model !== null && Object.hasOwn(ENGINE_BY_MODEL, car.model) ? ENGINE_BY_MODEL[car.model] : undefined) ??
  ENGINE_BY_CAR[car.type];

/** Each engine's steps for each exhaust: yours and another car's, looked up every frame, so made once here. */
const EXHAUST_STEPS: Readonly<Partial<Record<SoundId, Readonly<Record<string, { own: SoundId; other: SoundId }>>>>> =
  Object.fromEntries(
    (Object.keys(EXHAUST_ENGINES) as ExhaustEngine[]).map(engineId => [
      engineId,
      Object.fromEntries(
        EXHAUST_ORDER.map(e => [
          e,
          { own: exhaustSoundId(engineId, e, false), other: exhaustSoundId(engineId, e, true) },
        ]),
      ),
    ]),
  );

// the step a car's exhaust plays of its engine, if its engine takes that exhaust
const exhaustStep = (car: EngineOf, stock: SoundId) => {
  const exhaust = car.parts?.exhaust;
  const steps = EXHAUST_STEPS[stock];
  return exhaust !== undefined && steps && Object.hasOwn(steps, exhaust) ? steps[exhaust] : undefined;
};

/**
 * The engine a car plays: its model's, or its type's when it has no model, through the exhaust it wears, when its
 * engine takes one. Makes nothing: it is asked every frame.
 */
export const engineSoundFor = (car: EngineOf): SoundId => {
  const stock = stockEngineFor(car);
  return exhaustStep(car, stock)?.own ?? stock;
};

/** The engines that pop on a lift-off, yours and another car's: those through a straight pipe. */
export const POPS_ON_LIFT_OFF: ReadonlySet<SoundId> = new Set(
  (Object.keys(EXHAUST_ENGINES) as ExhaustEngine[]).flatMap(engineId => [
    exhaustSoundId(engineId, EXHAUSTS.KANON, false),
    exhaustSoundId(engineId, EXHAUSTS.KANON, true),
  ]),
);

/** Each car type's horn: the motocross and a radio-controlled toy have none. */
const HORN_BY_CAR: Readonly<Record<CarType, SoundId | null>> = {
  volvo: SOUND.HORN_VOLVO,
  saab: SOUND.HORN_SAAB,
  epa: SOUND.HORN_EPA,
  traktor: SOUND.HORN_TRAKTOR,
  polis: SOUND.HORN_XC70,
  crosser: null,
  jetski: null,
  flakmoped: null,
  buss: null,
  rc: null,
};

/** Each model's horn, by its id in the vehicle registry: the police XC70 keeps the factory horn. */
const HORN_BY_MODEL: Readonly<Record<string, SoundId | null>> = {
  volvo240: SOUND.HORN_VOLVO,
  saab900: SOUND.HORN_SAAB,
  xc70: SOUND.HORN_XC70,
  'xc70-police': SOUND.HORN_XC70,
  impala1970: SOUND.HORN_IMPALA,
  'micra-k11': SOUND.HORN_MICRA,
  'duett-epa': SOUND.HORN_EPA,
  jd6820: SOUND.HORN_TRAKTOR,
  'husqvarna-250cr': null,
};

/** The car types with a horn of their own: what the horn shelf may fit (sim/parts/horn.ts, which can't import this file). */
export const typeHasHorn = (type: CarType): boolean => HORN_BY_CAR[type] !== null;

/** Each horn Plåt-Pelle sells, by its option id on the horn shelf (#465). */
const HORN_BY_PART: Readonly<Record<string, SoundId>> = {
  [HORN_PARTS.COW]: SOUND.HORN_COW,
  [HORN_PARTS.CUCARACHA]: SOUND.HORN_CUCARACHA,
};

/** How long a horn that plays its tune through once a press plays (s): null for a held one. */
export const HORN_TUNE_S: Readonly<Partial<Record<SoundId, number>>> = { [SOUND.HORN_CUCARACHA]: CUCARACHA_S };

/**
 * The horn a car sounds: the one bought on Plåt-Pelle's lift, else its model's, or its type's when it has no model;
 * null for one with no horn.
 */
export function hornSoundFor(car: { type: CarType; model: string | null; parts?: CarParts }): SoundId | null {
  const bought = car.parts?.[PART_SLOTS.HORN];
  if (bought !== undefined && Object.hasOwn(HORN_BY_PART, bought) && HORN_BY_CAR[car.type] !== null)
    return HORN_BY_PART[bought];
  return car.model !== null && Object.hasOwn(HORN_BY_MODEL, car.model)
    ? HORN_BY_MODEL[car.model]
    : HORN_BY_CAR[car.type];
}

/** Each engine's copy in a car that passes you (#1181). */
const OTHER_ENGINE: Readonly<Partial<Record<SoundId, SoundId>>> = {
  [SOUND.ENGINE_VOLVO]: SOUND.OTHER_ENGINE_VOLVO,
  [SOUND.ENGINE_SAAB]: SOUND.OTHER_ENGINE_SAAB,
  [SOUND.ENGINE_XC70]: SOUND.OTHER_ENGINE_XC70,
  [SOUND.ENGINE_POLIS]: SOUND.OTHER_ENGINE_POLIS,
  [SOUND.ENGINE_IMPALA]: SOUND.OTHER_ENGINE_IMPALA,
  [SOUND.ENGINE_MICRA]: SOUND.OTHER_ENGINE_MICRA,
  [SOUND.ENGINE_EPA]: SOUND.OTHER_ENGINE_EPA,
  [SOUND.ENGINE_FLAKMOPED]: SOUND.OTHER_ENGINE_FLAKMOPED,
  [SOUND.ENGINE_TRAKTOR]: SOUND.OTHER_ENGINE_TRAKTOR,
};

/** The engine a car that passes you plays: its model's, as another car's (#1181), through its exhaust. */
export const otherEngineSoundFor = (car: EngineOf): SoundId => {
  const stock = stockEngineFor(car);
  return exhaustStep(car, stock)?.other ?? OTHER_ENGINE[stock] ?? SOUND.OTHER_ENGINE_VOLVO;
};
