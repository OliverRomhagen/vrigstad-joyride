// Impacts (#1192): a car hitting a wall or another car, a person knocked down, a prop knocked off its foot. One family
// (docs/plans/audio.md, "Sound families"): one recipe, and what each member is made of in the few things it names. How
// hard the hit was comes in once, as the sound starts (GAME_INPUT.IMPACT), and sets each layer's level: a light knock is
// a thud, a hard one adds the crunch, the rattle of loose parts and, hardest, glass. The envelopes' times are read as a
// sound is built, so a harder hit sounds longer by the rattle's long tail coming in, not by stretching the rest.
// Shaped by the sound designer from first guesses; to be tuned by ear. Plain data.
import type { FurnitureKind } from '#world/furniture/definitions';
import { BoundaryKind } from '#world/plot-boundaries';
import { CRASH_COOL_S } from '../../health';
import { HIT_MIN_MS } from '../ragdoll';
import { CURVE, type Curve, FILTER, GAME_INPUT, KIND, KNOB, type Knob, NOISE, type NoiseColour, WAVE } from './kinds';
import { BUS, type Mix, type Module, OUT, type Patch, type Variation, type Wire } from './patch';

/** A layer's level as the hit's hardness sets it: its envelope's depth at hardness 0 and at 1. */
interface Depth {
  from: number;
  to: number;
  /** exponential keeps a layer near silent until the hit is hard: the glass, the rattle */
  curve?: Curve;
  /** what sets it: the hit's hardness unless given */
  input?: typeof GAME_INPUT.IMPACT | typeof GAME_INPUT.SHATTER;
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

/**
 * The recipe's modules, by the name `sound set` types (`sound set crash crunch-band.q 2`): each written once, here. A
 * member has only those of the layers it names.
 */
export const PART = {
  THUD: 'thud',
  THUD_BAND: 'thud-band',
  THUD_LEVEL: 'thud-level',
  THUD_AMP: 'thud-amp',
  THUD_HARD: 'thud-hard',
  /** the pink noise the chest, the crunch and the rattle share: one source, each through its own band */
  PINK: 'pink',
  CHEST_BAND: 'chest-band',
  CHEST_LEVEL: 'chest-level',
  CHEST_AMP: 'chest-amp',
  CHEST_HARD: 'chest-hard',
  BODY: 'body',
  BODY_BEND: 'body-bend',
  BODY_GRIT: 'body-grit',
  BODY_LEVEL: 'body-level',
  BODY_AMP: 'body-amp',
  CRUNCH_BAND: 'crunch-band',
  CRUNCH_BRIGHT: 'crunch-bright',
  CRUNCH_GRIT: 'crunch-grit',
  CRUMPLE: 'crumple',
  CRUMPLE_LFO: 'crumple-lfo',
  PANEL: 'panel',
  CRUNCH_LEVEL: 'crunch-level',
  CRUNCH_AMP: 'crunch-amp',
  CRUNCH_HARD: 'crunch-hard',
  RATTLE_BAND: 'rattle-band',
  CLATTER: 'clatter',
  CLATTER_LFO: 'clatter-lfo',
  RATTLE_LEVEL: 'rattle-level',
  RATTLE_AMP: 'rattle-amp',
  RATTLE_HARD: 'rattle-hard',
  SHARDS: 'shards',
  GLASS_BAND: 'glass-band',
  GLASS_HIGH: 'glass-high',
  TINKLE: 'tinkle',
  TINKLE_LFO: 'tinkle-lfo',
  GLASS_LEVEL: 'glass-level',
  GLASS_AMP: 'glass-amp',
  GLASS_HARD: 'glass-hard',
  BOING: 'boing',
  BOING_BEND: 'boing-bend',
  BOING_WOBBLE: 'boing-wobble',
  BOING_LEVEL: 'boing-level',
  BOING_AMP: 'boing-amp',
} as const;
type Part = (typeof PART)[keyof typeof PART];

/** A layer's level, the envelope that opens it and, when the hit's hardness sets how far, the input that gives it. */
interface Layer {
  level: Part;
  amp: Part;
  hard?: Part;
}

const LAYER = {
  THUD: { level: PART.THUD_LEVEL, amp: PART.THUD_AMP, hard: PART.THUD_HARD },
  CHEST: { level: PART.CHEST_LEVEL, amp: PART.CHEST_AMP, hard: PART.CHEST_HARD },
  BODY: { level: PART.BODY_LEVEL, amp: PART.BODY_AMP },
  CRUNCH: { level: PART.CRUNCH_LEVEL, amp: PART.CRUNCH_AMP, hard: PART.CRUNCH_HARD },
  RATTLE: { level: PART.RATTLE_LEVEL, amp: PART.RATTLE_AMP, hard: PART.RATTLE_HARD },
  GLASS: { level: PART.GLASS_LEVEL, amp: PART.GLASS_AMP, hard: PART.GLASS_HARD },
  BOING: { level: PART.BOING_LEVEL, amp: PART.BOING_AMP },
} as const satisfies Record<string, Layer>;

// The patch as the recipe builds it, a module and its wires at a time
class Builder {
  readonly modules: Partial<Record<Part, Module>> = {};
  readonly wires: Wire<Part>[] = [];
  readonly variation: Variation<Part>[] = [];

  add(part: Part, mod: Module) {
    this.modules[part] = mod;
  }

  wire(from: Part, to: Part | typeof OUT, knob?: Knob) {
    this.wires.push(knob ? { from, to, knob } : { from, to });
  }

  vary(module: Part, knob: Knob, share: number) {
    this.variation.push({ module, knob, share });
  }

  // one layer: its source through to a level an envelope opens, the hit's hardness setting how far, or a fixed depth
  layer(
    layer: Layer,
    source: Part,
    env: { delayS?: number; attackS: number; holdS?: number; releaseS: number },
    depth: Depth | number,
  ) {
    const fixed = typeof depth === 'number';
    this.add(layer.level, { kind: KIND.GAIN, gain: 0 });
    this.add(layer.amp, { kind: KIND.ENVELOPE, ...env, depth: fixed ? depth : depth.to });
    this.wire(source, layer.level);
    this.wire(layer.amp, layer.level, KNOB.GAIN);
    this.wire(layer.level, OUT);
    if (fixed || !layer.hard) return;
    this.add(layer.hard, {
      kind: KIND.INPUT,
      input: depth.input ?? GAME_INPUT.IMPACT,
      toMin: depth.from,
      toMax: depth.to,
      curve: depth.curve ?? CURVE.LINEAR,
      smoothS: 0,
    });
    this.wire(layer.hard, layer.amp, KNOB.DEPTH);
  }

  // a gain swung between 0 and 1 by a square wave: a sound broken into pieces
  stutter(gate: Part, lfo: Part, source: Part, rateHz: number) {
    this.add(gate, { kind: KIND.GAIN, gain: 0.5 });
    this.add(lfo, { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz, depth: 0.5 });
    this.wire(source, gate);
    this.wire(lfo, gate, KNOB.GAIN);
  }

  // the pink noise, made the first time a layer asks for it
  pink(): Part {
    this.modules[PART.PINK] ??= { kind: KIND.NOISE, colour: NOISE.PINK };
    return PART.PINK;
  }
}

/** The impact recipe: one member's patch, a one-shot placed where the hit was. */
export function impact(i: Impact): Patch {
  const b = new Builder();

  const { thud } = i;
  b.add(PART.THUD, { kind: KIND.NOISE, colour: thud.colour });
  b.add(PART.THUD_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: thud.hz, q: thud.q });
  b.wire(PART.THUD, PART.THUD_BAND);
  b.layer(LAYER.THUD, PART.THUD_BAND, { attackS: 0.002, holdS: 0.015, releaseS: thud.releaseS }, thud.depth);
  b.vary(PART.THUD_BAND, KNOB.CUTOFF_HZ, 0.12);

  if (i.chest) {
    b.add(PART.CHEST_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: i.chest.hz, q: 0.9 });
    b.wire(b.pink(), PART.CHEST_BAND);
    b.layer(LAYER.CHEST, PART.CHEST_BAND, { attackS: 0.001, releaseS: 0.12 }, i.chest.depth);
  }

  if (i.body) {
    b.add(PART.BODY, { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, frequencyHz: i.body.hz });
    b.add(PART.BODY_BEND, { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.05, depth: i.body.bendHz });
    // a little grit on the peak only, as the door's thunk has; and short: a low tone left to ring is a plop
    b.add(PART.BODY_GRIT, { kind: KIND.SHAPER, drive: 0.08 });
    b.wire(PART.BODY_BEND, PART.BODY, KNOB.FREQUENCY_HZ);
    b.wire(PART.BODY, PART.BODY_GRIT);
    b.layer(LAYER.BODY, PART.BODY_GRIT, { attackS: 0.002, holdS: 0.01, releaseS: 0.07 }, i.body.depth);
    b.vary(PART.BODY, KNOB.FREQUENCY_HZ, 0.1);
  }

  if (i.crunch) {
    const { crunch } = i;
    b.add(PART.CRUNCH_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: crunch.loHz, q: crunch.q });
    b.add(PART.CRUNCH_BRIGHT, {
      kind: KIND.INPUT,
      input: GAME_INPUT.IMPACT,
      toMin: crunch.loHz,
      toMax: crunch.hiHz,
      curve: CURVE.EXPONENTIAL,
      smoothS: 0,
    });
    b.wire(b.pink(), PART.CRUNCH_BAND);
    b.wire(PART.CRUNCH_BRIGHT, PART.CRUNCH_BAND, KNOB.CUTOFF_HZ);
    let last: Part = PART.CRUNCH_BAND;
    if (crunch.drive > 0) {
      b.add(PART.CRUNCH_GRIT, { kind: KIND.SHAPER, drive: crunch.drive });
      b.wire(last, PART.CRUNCH_GRIT);
      last = PART.CRUNCH_GRIT;
    }
    b.stutter(PART.CRUMPLE, PART.CRUMPLE_LFO, last, 23);
    last = PART.CRUMPLE;
    if (crunch.ring) {
      b.add(PART.PANEL, { kind: KIND.DELAY, timeS: crunch.ring.timeS, feedback: crunch.ring.feedback, mix: 0.4 });
      b.wire(last, PART.PANEL);
      last = PART.PANEL;
      b.vary(PART.PANEL, KNOB.TIME_S, 0.2);
    }
    b.layer(LAYER.CRUNCH, last, { attackS: 0.001, holdS: 0.02, releaseS: 0.15 }, crunch.depth);
    b.vary(PART.CRUNCH_BAND, KNOB.Q, 0.15);
  }

  if (i.rattle) {
    const { rattle } = i;
    b.add(PART.RATTLE_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: rattle.hz, q: 0.8 });
    b.wire(b.pink(), PART.RATTLE_BAND);
    b.stutter(PART.CLATTER, PART.CLATTER_LFO, PART.RATTLE_BAND, rattle.stutterHz);
    const env = { delayS: 0.06, attackS: 0.01, holdS: 0.05, releaseS: rattle.releaseS };
    b.layer(LAYER.RATTLE, PART.CLATTER, env, rattle.depth);
    b.vary(PART.CLATTER_LFO, KNOB.RATE_HZ, 0.25);
  }

  if (i.glass) {
    // two bands of white noise, the shards' high ring, broken into a tinkle; a hair after the hit, as glass gives last
    b.add(PART.SHARDS, { kind: KIND.NOISE, colour: NOISE.WHITE });
    b.add(PART.GLASS_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 4200, q: 2 });
    b.add(PART.GLASS_HIGH, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 6500, q: 3 });
    b.wire(PART.SHARDS, PART.GLASS_BAND);
    b.wire(PART.SHARDS, PART.GLASS_HIGH);
    b.stutter(PART.TINKLE, PART.TINKLE_LFO, PART.GLASS_BAND, 31);
    b.wire(PART.GLASS_HIGH, PART.TINKLE);
    b.layer(LAYER.GLASS, PART.TINKLE, { delayS: 0.025, attackS: 0.001, releaseS: 0.22 }, i.glass.depth);
    b.vary(PART.GLASS_BAND, KNOB.CUTOFF_HZ, 0.1);
  }

  if (i.boing) {
    const { boing } = i;
    b.add(PART.BOING, { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: boing.hz });
    b.add(PART.BOING_BEND, { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.15, depth: boing.bendHz });
    b.add(PART.BOING_WOBBLE, { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 14, depth: 35 });
    b.wire(PART.BOING_BEND, PART.BOING, KNOB.FREQUENCY_HZ);
    b.wire(PART.BOING_WOBBLE, PART.BOING, KNOB.FREQUENCY_HZ);
    b.layer(LAYER.BOING, PART.BOING, { attackS: 0.003, releaseS: 0.25 }, boing.depth);
    b.vary(PART.BOING, KNOB.FREQUENCY_HZ, 0.15);
  }

  const { modules, wires, variation } = b;
  // the parts a member doesn't name are left out: the patch's modules are the ones it added
  return { modules: modules as Record<Part, Module>, wires, isLoop: false, variation, mix: i.mix };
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
  SPLASH: 'splash',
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
    // a hubcap and loose tin settling: the laugh in a crash
    rattle: { hz: 1700, stutterHz: 9, releaseS: 0.4, depth: { from: 0.01, to: 0.5, curve: CURVE.EXPONENTIAL } },
    // the most violent layer there is, so held low, and heard only when the hit cracks a car's glass: as you see it
    glass: { depth: { from: 0, to: 0.35, input: GAME_INPUT.SHATTER } },
    // louder than the door and the tyres; under the engine you drive and the siren
    mix: {
      bus: BUS.EFFECTS,
      gainDb: -6,
      positional: true,
      referenceM: 8,
      maxM: 100,
      maxVoices: 2,
      cooldownS: 0.08,
      priority: 7,
    },
  }),
  // a person knocked down: a padded thump and a cartoon spring, no crunch, nothing that sounds like it hurt
  [IMPACT.PERSON]: impact({
    thud: { hz: 200, q: 0.9, colour: NOISE.BROWN, releaseS: 0.12, depth: { from: 0.6, to: 1.2 } },
    body: { hz: 150, bendHz: 20, depth: 0.5 },
    boing: { hz: 420, bendHz: 180, depth: 0.45 }, // in front of the thud: softer than a car's crash, and funny
    mix: {
      bus: BUS.EFFECTS,
      gainDb: -10,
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
    mix: { ...PROP_MIX, gainDb: -14 },
  }),
  // a car driving into water: a deep slap, the water thrown up, and its drops falling back
  [IMPACT.SPLASH]: impact({
    thud: { hz: 90, q: 1, colour: NOISE.BROWN, releaseS: 0.2, depth: { from: 0.4, to: 1.4 } },
    crunch: { loHz: 900, hiHz: 1500, q: 0.8, drive: 0, depth: { from: 0.2, to: 0.8 } },
    rattle: { hz: 3000, stutterHz: 19, releaseS: 0.6, depth: { from: 0.05, to: 0.5, curve: CURVE.EXPONENTIAL } },
    // the player's own moment, not a prop's: louder, and kept over the props
    mix: { ...PROP_MIX, gainDb: -8, referenceM: 6, maxM: 80, maxVoices: 1, cooldownS: 1, priority: 6 },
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
/** a crash that cracks glass breaks it at least this loud, as a share of the glass's full level */
const SHATTER_LEAST = 0.5;

/** How loud a crash's glass breaks, 0 to 1: not at all unless it `cracked` a car's glass, then with the hit's hardness. */
export const shatterShare = (hardness: number, cracked: boolean) => (cracked ? Math.max(SHATTER_LEAST, hardness) : 0);
/** How hard a person hit by a car at `speedMs` sounds, 0 to 1: 0 at the slowest speed that knocks anyone over. */
export const personHardness = (speedMs: number) => share((speedMs - HIT_MIN_MS) / (PERSON_FULL_MS - HIT_MIN_MS));
/** How hard a prop knocked over by a car at `speedMs` sounds, 0 to 1. */
export const propHardness = (speedMs: number) => share(speedMs / PROP_FULL_MS);

/**
 * The game reports a crash every step two cars touch, so a car scraping along a wall would sound a crash sixty times
 * a second. A car's next crash is heard only as long after its last as a crash's damage waits (health.ts)
 */
export const CRASH_AGAIN_S = CRASH_COOL_S;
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
