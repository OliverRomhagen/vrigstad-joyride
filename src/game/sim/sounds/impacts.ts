// Impacts (#1192): a car hitting a wall or another car, a person knocked down, a prop knocked off its foot. One family
// (docs/plans/audio.md, "Sound families"): one recipe, and what each member is made of in the few things it names. How
// hard the hit was comes in once, as the sound starts (GAME_INPUT.IMPACT), and sets each layer's level: a light knock is
// a thud, a hard one adds the crunch, the rattle of loose parts and, hardest, glass. The envelopes' times are read as a
// sound is built, so a harder hit sounds longer by the rattle's long tail coming in, not by stretching the rest.
// Shaped by the sound designer from first guesses; to be tuned by ear. Plain data.
import type { FurnitureKind } from '#world/furniture/definitions';
import { BoundaryKind } from '#world/plot-boundaries';
import { HIT_MIN_MS } from '../ragdoll';
import { CURVE, type Curve, FILTER, GAME_INPUT, KIND, KNOB, NOISE, type NoiseColour, WAVE } from './kinds';
import { BUS, type Mix, type Module, OUT, type Patch, type Variation, type Wire } from './patch';

/** A layer's level as the hit's hardness sets it: its envelope's depth at hardness 0 and at 1. */
interface Depth {
  from: number;
  to: number;
  /** exponential keeps a layer near silent until the hit is hard: the glass, the rattle */
  curve?: Curve;
}

/** What one member of the family is made of. A layer left out isn't in its patch at all. */
export interface Impact {
  /** the weight of the hit: low noise through a band (Hz), dying away over `releaseS` */
  thud: { hz: number; q: number; colour: NoiseColour; releaseS: number; depth: Depth };
  /** the hit's band a phone plays, 150 to 300 Hz (Hz) */
  chest?: { hz: number; depth: Depth };
  /** a short tone under the noise, bent down into place as it lands: the mass of what was hit (Hz) */
  body?: { hz: number; bendHz: number; depth: number };
  /**
   * metal or plastic giving way: noise through a band whose middle rises with the hit (Hz), roughened by a shaper
   * and stuttered as it folds, then rung by `ring`, a comb as short as a panel is wide (s) and how long it rings. A
   * delay in a loop is at least a block of 128 samples, 2.9 ms at 44.1 kHz: shorter, rolls included (±20 %), rings the same
   */
  crunch?: {
    loHz: number;
    hiHz: number;
    q: number;
    drive: number;
    depth: Depth;
    ring?: { timeS: number; feedback: number };
  };
  /** loose parts clattering after the hit, stuttered `stutterHz` times a second: what makes a hard hit long */
  rattle?: { hz: number; stutterHz: number; releaseS: number; depth: Depth };
  /** glass breaking: only a hard hit is loud enough to hear it */
  glass?: { depth: Depth };
  /** a cartoon spring for a person hit: a tone bent down from `hz + bendHz` with a wobble, never bones */
  boing?: { hz: number; bendHz: number; depth: number };
  mix: Mix;
}

// one layer: its source through to a level an envelope opens, the hit's hardness setting how far
function addLayer(
  modules: Record<string, Module>,
  wires: Wire[],
  name: string,
  source: string,
  env: { delayS?: number; attackS: number; holdS?: number; releaseS: number },
  depth: Depth | number,
) {
  const level = `${name}-level`,
    amp = `${name}-amp`;
  const fixed = typeof depth === 'number';
  modules[level] = { kind: KIND.GAIN, gain: 0 };
  modules[amp] = { kind: KIND.ENVELOPE, ...env, depth: fixed ? depth : depth.to };
  wires.push({ from: source, to: level }, { from: amp, to: level, knob: KNOB.GAIN }, { from: level, to: OUT });
  if (fixed) return;
  const hard = `${name}-hard`;
  modules[hard] = {
    kind: KIND.INPUT,
    input: GAME_INPUT.IMPACT,
    toMin: depth.from,
    toMax: depth.to,
    curve: depth.curve ?? CURVE.LINEAR,
    smoothS: 0,
  };
  wires.push({ from: hard, to: amp, knob: KNOB.DEPTH });
}

// a gain swung between 0 and 1 by a square wave: a sound broken into pieces
function addStutter(modules: Record<string, Module>, wires: Wire[], name: string, source: string, rateHz: number) {
  modules[name] = { kind: KIND.GAIN, gain: 0.5 };
  modules[`${name}-lfo`] = { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz, depth: 0.5 };
  wires.push({ from: source, to: name }, { from: `${name}-lfo`, to: name, knob: KNOB.GAIN });
}

/** The impact recipe: one member's patch, a one-shot placed where the hit was. */
export function impact(i: Impact): Patch {
  const modules: Record<string, Module> = {};
  const wires: Wire[] = [];
  const variation: Variation[] = [];

  const { thud } = i;
  modules.thud = { kind: KIND.NOISE, colour: thud.colour };
  modules['thud-band'] = { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: thud.hz, q: thud.q };
  wires.push({ from: 'thud', to: 'thud-band' });
  addLayer(modules, wires, 'thud', 'thud-band', { attackS: 0.002, holdS: 0.015, releaseS: thud.releaseS }, thud.depth);
  variation.push({ module: 'thud-band', knob: KNOB.CUTOFF_HZ, share: 0.12 });

  // the pink noise the chest, the crunch and the rattle share: one source, each through its own band
  const pink = () => {
    modules.pink ??= { kind: KIND.NOISE, colour: NOISE.PINK };
    return 'pink';
  };

  if (i.chest) {
    modules['chest-band'] = { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: i.chest.hz, q: 0.9 };
    wires.push({ from: pink(), to: 'chest-band' });
    addLayer(modules, wires, 'chest', 'chest-band', { attackS: 0.001, releaseS: 0.12 }, i.chest.depth);
  }

  if (i.body) {
    modules.body = { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, frequencyHz: i.body.hz };
    modules['body-bend'] = { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.05, depth: i.body.bendHz };
    // a little grit on the peak only, as the door's thunk has; and short: a low tone left to ring is a plop
    modules['body-grit'] = { kind: KIND.SHAPER, drive: 0.08 };
    wires.push({ from: 'body-bend', to: 'body', knob: KNOB.FREQUENCY_HZ }, { from: 'body', to: 'body-grit' });
    addLayer(modules, wires, 'body', 'body-grit', { attackS: 0.002, holdS: 0.01, releaseS: 0.07 }, i.body.depth);
    variation.push({ module: 'body', knob: KNOB.FREQUENCY_HZ, share: 0.1 });
  }

  if (i.crunch) {
    const { crunch } = i;
    modules['crunch-band'] = { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: crunch.loHz, q: crunch.q };
    modules['crunch-bright'] = {
      kind: KIND.INPUT,
      input: GAME_INPUT.IMPACT,
      toMin: crunch.loHz,
      toMax: crunch.hiHz,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0,
    };
    wires.push({ from: pink(), to: 'crunch-band' }, { from: 'crunch-bright', to: 'crunch-band', knob: KNOB.CUTOFF_HZ });
    let last = 'crunch-band';
    if (crunch.drive > 0) {
      modules['crunch-grit'] = { kind: KIND.SHAPER, drive: crunch.drive };
      wires.push({ from: last, to: 'crunch-grit' });
      last = 'crunch-grit';
    }
    addStutter(modules, wires, 'crumple', last, 23);
    last = 'crumple';
    if (crunch.ring) {
      modules.panel = { kind: KIND.DELAY, timeS: crunch.ring.timeS, feedback: crunch.ring.feedback, mix: 0.4 };
      wires.push({ from: last, to: 'panel' });
      last = 'panel';
      variation.push({ module: 'panel', knob: KNOB.TIME_S, share: 0.2 });
    }
    addLayer(modules, wires, 'crunch', last, { attackS: 0.001, holdS: 0.02, releaseS: 0.15 }, crunch.depth);
    variation.push({ module: 'crunch-band', knob: KNOB.Q, share: 0.15 });
  }

  if (i.rattle) {
    const { rattle } = i;
    modules['rattle-band'] = { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: rattle.hz, q: 0.8 };
    wires.push({ from: pink(), to: 'rattle-band' });
    addStutter(modules, wires, 'clatter', 'rattle-band', rattle.stutterHz);
    const env = { delayS: 0.06, attackS: 0.01, holdS: 0.05, releaseS: rattle.releaseS };
    addLayer(modules, wires, 'rattle', 'clatter', env, rattle.depth);
    variation.push({ module: 'clatter-lfo', knob: KNOB.RATE_HZ, share: 0.25 });
  }

  if (i.glass) {
    // two bands of white noise, the shards' high ring, broken into a tinkle; a hair after the hit, as glass gives last
    modules.shards = { kind: KIND.NOISE, colour: NOISE.WHITE };
    modules['glass-band'] = { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 4200, q: 2 };
    modules['glass-high'] = { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 6500, q: 3 };
    wires.push({ from: 'shards', to: 'glass-band' }, { from: 'shards', to: 'glass-high' });
    addStutter(modules, wires, 'tinkle', 'glass-band', 31);
    wires.push({ from: 'glass-high', to: 'tinkle' });
    addLayer(modules, wires, 'glass', 'tinkle', { delayS: 0.025, attackS: 0.001, releaseS: 0.22 }, i.glass.depth);
    variation.push({ module: 'glass-band', knob: KNOB.CUTOFF_HZ, share: 0.1 });
  }

  if (i.boing) {
    const { boing } = i;
    modules.boing = { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: boing.hz };
    modules['boing-bend'] = { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.15, depth: boing.bendHz };
    modules['boing-wobble'] = { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 14, depth: 35 };
    wires.push(
      { from: 'boing-bend', to: 'boing', knob: KNOB.FREQUENCY_HZ },
      { from: 'boing-wobble', to: 'boing', knob: KNOB.FREQUENCY_HZ },
    );
    addLayer(modules, wires, 'boing', 'boing', { attackS: 0.003, releaseS: 0.25 }, boing.depth);
    variation.push({ module: 'boing', knob: KNOB.FREQUENCY_HZ, share: 0.15 });
  }

  return { modules, wires, isLoop: false, variation, mix: i.mix };
}

// The props' mix: quieter and closer than a car's crash. Many may fall at once as a car ploughs through a row, so few
// of each play at once and not in quick succession: they would take the voices of the sounds that matter more
const PROP_MIX: Mix = {
  bus: BUS.EFFECTS,
  gainDb: -12,
  positional: true,
  referenceM: 5,
  maxM: 60,
  maxVoices: 2,
  cooldownS: 0.12,
  priority: 4,
};

/** The family's members: what was hit. */
export const IMPACT = {
  CAR: 'car',
  PERSON: 'person',
  TIN: 'tin',
  PLASTIC: 'plastic',
  POLE: 'pole',
  WOOD: 'wood',
  SOFT: 'soft',
} as const;
export type ImpactMember = (typeof IMPACT)[keyof typeof IMPACT];

/** The family's members' patches. */
export const IMPACTS = {
  // a car into a wall or another car: the thud, the panel's crunch, and from about 20 m/s the glass
  [IMPACT.CAR]: impact({
    thud: { hz: 130, q: 1, colour: NOISE.BROWN, releaseS: 0.18, depth: { from: 0.35, to: 1.6 } },
    chest: { hz: 220, depth: { from: 0.6, to: 2.2 } },
    body: { hz: 85, bendHz: 20, depth: 0.5 },
    crunch: {
      loHz: 900,
      hiHz: 2200,
      q: 1.2,
      drive: 0.5,
      depth: { from: 0.15, to: 1.1 },
      ring: { timeS: 0.0047, feedback: 0.55 },
    },
    rattle: { hz: 2600, stutterHz: 13, releaseS: 0.35, depth: { from: 0.01, to: 0.5, curve: CURVE.EXPONENTIAL } },
    glass: { depth: { from: 0.003, to: 0.6, curve: CURVE.EXPONENTIAL } },
    // louder than the door and the tyres; under the engine you drive and the siren
    mix: {
      bus: BUS.EFFECTS,
      gainDb: -6,
      positional: true,
      referenceM: 8,
      maxM: 150,
      maxVoices: 3,
      cooldownS: 0.08,
      priority: 7,
    },
  }),
  // a person knocked down: a padded thump and a cartoon spring, no crunch, nothing that sounds like it hurt
  [IMPACT.PERSON]: impact({
    thud: { hz: 200, q: 0.9, colour: NOISE.BROWN, releaseS: 0.12, depth: { from: 0.6, to: 1.6 } },
    body: { hz: 150, bendHz: 20, depth: 0.5 },
    boing: { hz: 420, bendHz: 180, depth: 0.25 },
    mix: {
      bus: BUS.EFFECTS,
      gainDb: -8,
      positional: true,
      referenceM: 6,
      maxM: 80,
      maxVoices: 2,
      cooldownS: 0.25,
      priority: 6,
    },
  }),
  // a mailbox or a chain-link panel: thin sheet metal, a bright tinny crunch that rings
  [IMPACT.TIN]: impact({
    thud: { hz: 260, q: 1, colour: NOISE.BROWN, releaseS: 0.12, depth: { from: 0.2, to: 0.5 } },
    crunch: {
      loHz: 1600,
      hiHz: 2400,
      q: 2,
      drive: 0.5,
      depth: { from: 0.2, to: 0.6 },
      ring: { timeS: 0.0038, feedback: 0.7 },
    },
    rattle: { hz: 2600, stutterHz: 13, releaseS: 0.3, depth: { from: 0.01, to: 0.3, curve: CURVE.EXPONENTIAL } },
    mix: PROP_MIX,
  }),
  // a bin or a roadside post: a hollow box that gives, no grit
  [IMPACT.PLASTIC]: impact({
    thud: { hz: 180, q: 1, colour: NOISE.BROWN, releaseS: 0.14, depth: { from: 0.4, to: 0.9 } },
    crunch: {
      loHz: 500,
      hiHz: 700,
      q: 1.5,
      drive: 0,
      depth: { from: 0.1, to: 0.3 },
      ring: { timeS: 0.006, feedback: 0.35 },
    },
    mix: PROP_MIX,
  }),
  // a street lamp: a heavy pole that clangs, and its head's glass
  [IMPACT.POLE]: impact({
    thud: { hz: 110, q: 1, colour: NOISE.BROWN, releaseS: 0.18, depth: { from: 0.6, to: 1.4 } },
    body: { hz: 70, bendHz: 15, depth: 0.5 },
    crunch: {
      loHz: 1400,
      hiHz: 1800,
      q: 1.2,
      drive: 0.5,
      depth: { from: 0.2, to: 0.5 },
      ring: { timeS: 0.004, feedback: 0.85 },
    },
    glass: { depth: { from: 0.003, to: 0.25, curve: CURVE.EXPONENTIAL } },
    mix: { ...PROP_MIX, gainDb: -8, priority: 5 },
  }),
  // a picket or board panel: a wooden crack and its planks clattering down
  [IMPACT.WOOD]: impact({
    thud: { hz: 160, q: 1, colour: NOISE.BROWN, releaseS: 0.14, depth: { from: 0.4, to: 0.9 } },
    crunch: { loHz: 700, hiHz: 1100, q: 1, drive: 0.2, depth: { from: 0.3, to: 0.7 } },
    rattle: { hz: 1400, stutterHz: 17, releaseS: 0.35, depth: { from: 0.05, to: 0.6, curve: CURVE.EXPONENTIAL } },
    mix: { ...PROP_MIX, gainDb: -10 },
  }),
  // a silage bale: wrapped grass, nothing in it to break
  [IMPACT.SOFT]: impact({
    thud: { hz: 100, q: 1, colour: NOISE.BROWN, releaseS: 0.2, depth: { from: 0.5, to: 1.2 } },
    mix: { ...PROP_MIX, gainDb: -10 },
  }),
} as const satisfies Record<ImpactMember, Patch>;

/** What each piece of street furniture a car can knock over sounds like. */
export const FURNITURE_IMPACT: Readonly<Record<FurnitureKind, ImpactMember>> = {
  'street-lamp': IMPACT.POLE,
  bench: IMPACT.WOOD,
  'waste-bin': IMPACT.PLASTIC,
  'wheelie-bin': IMPACT.PLASTIC,
  mailbox: IMPACT.TIN,
  'mailbox-stand': IMPACT.TIN,
  'street-cabinet': IMPACT.TIN,
  'roadside-post': IMPACT.PLASTIC,
  'silage-bale': IMPACT.SOFT,
};

/** What a fence panel knocked off its posts sounds like; a hedge and a wall don't come off. */
export const PANEL_IMPACT: Readonly<Partial<Record<BoundaryKind, ImpactMember>>> = {
  [BoundaryKind.PICKET]: IMPACT.WOOD,
  [BoundaryKind.BOARD]: IMPACT.WOOD,
  [BoundaryKind.MESH]: IMPACT.TIN,
};

const share = (v: number) => Math.min(1, Math.max(0, v));

/** a car's hit is heard from this hard (m/s): slower is a car resting against something */
const CRASH_HEARD_MS = 1.5;
/** a crash's hardness: 0 at 2 m/s, full from 30 m/s; damage begins at 7 m/s, about 0.18 */
const CRASH_SOFT_MS = 2,
  CRASH_FULL_MS = 30;
/** a person thrown hardest from this speed (m/s), as the ragdolls' launch stops growing there */
const PERSON_FULL_MS = 22;
/** a prop knocked over at this speed (m/s) or more sounds at full */
const PROP_FULL_MS = 20;

/** How hard a crash at `impactMs` (the speed into the hit, m/s) sounds, 0 to 1. */
export const crashHardness = (impactMs: number) => share((impactMs - CRASH_SOFT_MS) / (CRASH_FULL_MS - CRASH_SOFT_MS));
/** How hard a person hit by a car at `speedMs` sounds, 0 to 1: 0 at the slowest speed that knocks anyone over. */
export const personHardness = (speedMs: number) => share((speedMs - HIT_MIN_MS) / (PERSON_FULL_MS - HIT_MIN_MS));
/** How hard a prop knocked over by a car at `speedMs` sounds, 0 to 1. */
export const propHardness = (speedMs: number) => share(speedMs / PROP_FULL_MS);

/**
 * The game reports a crash every step two cars touch, so a car scraping along a wall would sound a crash sixty times
 * a second. A car's next crash is heard only this long after its last (s), as long as a crash's damage waits (health.ts)
 */
export const CRASH_AGAIN_S = 0.5;
/** or sooner, when it hits this many times harder than the last: a scrape that ends in a head-on */
const CRASH_HARDER = 1.5;

/** A car's last crash that was heard. */
export interface HeardCrash {
  atS: number;
  impactMs: number;
}

/** Whether a crash at `impactMs`, at `nowS`, is heard, given the car's last one heard. */
export function crashHeard(last: HeardCrash | undefined, nowS: number, impactMs: number): boolean {
  if (impactMs < CRASH_HEARD_MS) return false;
  return !last || nowS - last.atS >= CRASH_AGAIN_S || impactMs > last.impactMs * CRASH_HARDER;
}
