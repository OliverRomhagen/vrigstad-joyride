// The weapons lab's sounds (#512, lab: pickadoll), first drafts to be tuned by ear. Every gun is a village-built thing
// that goes pop: air and corks, not powder; what lands is wet and silly; the minigun is a drill with a card in its
// spokes. Families (docs/plans/audio.md, "Sound families"), each with a source of its own, so a player hears who did it
// before what:
// - pops: your shot leaving the gun. A cork tone bent down into place, with air; weight is the chest at 240 Hz, speed
//   the crack above 3.5 kHz
// - throws: a throw leaving the hand. A band of air sweeping up, no tone, so never heard as a gun
// - the minigun: one loop, the barrels' grind and a rattle that is its shots, a sizzle as it heats; and the clunk as
//   it overheats
// - splats: paint landing. A band of noise sweeping down fast, a short plop; dans adds a rising bwoip
// - hard on hard (pang, a grenade's clink, the golden pea's ting, fotanglar): members of the impacts' family
//   (impacts.ts), built with its recipe
// - hit marks: a shot that counts. Two pure tones a fifth apart, no noise, no bend, so never a menu press
// Shaped from the audio director's notes on #512. Plain data.

import { AmmoId } from '#game/sim/ammo';
import { HitKind, knockbackOf, WEAPONS, type Weapon, WeaponId } from '#game/sim/shots';
import { type Impact, impact } from './impacts';
import {
  CURVE,
  type Curve,
  FILTER,
  GAME_INPUT,
  KIND,
  KNOB,
  type Knob,
  NOISE,
  type NoiseColour,
  WAVE,
  type Wave,
} from './kinds';
import { BUS, type Mix, type Module, OUT, type Patch, PRIORITY, type Variation, type Wire } from './patch';

/** The weapons' sounds by the id people type (`sound play pop-pickadoll`), spread into the library's SOUND. */
export const WEAPON_SOUND = {
  POP_ARTPUFFRA: 'pop-artpuffra',
  POP_PICKADOLL: 'pop-pickadoll',
  POP_KPISTEN: 'pop-kpisten',
  POP_HAGELBOSSA: 'pop-hagelbossa',
  POP_GULDARTPUFFRA: 'pop-guldartpuffra',
  POP_KNALLEN: 'pop-knallen',
  POP_LUFTGEVAR: 'pop-luftgevar',
  POP_ALGSTUDSARE: 'pop-algstudsare',
  THROW_GRANAT: 'throw-granat',
  THROW_FOTANGLAR: 'throw-fotanglar',
  /** the minigun's barrels: a loop while they turn or it cools */
  MINIGUN: 'minigun',
  /** the minigun overheating: a clunk and a hiss */
  MINIGUN_OVERHEAT: 'minigun-overheat',
  SPLAT_GEGGA: 'splat-gegga',
  SPLAT_DANS: 'splat-dans',
  /** a grenade going off, by its ammo */
  BURST_GEGGA: 'burst-gegga',
  BURST_DANS: 'burst-dans',
  BURST_PANG: 'burst-pang',
  /** pang on the ground, a wall or a prop */
  PANG_SCUFF: 'pang-scuff',
  /** pang on a car's panel */
  PANG_DENT: 'pang-dent',
  /** a grenade bouncing */
  CLINK: 'clink',
  /** the golden pea bouncing */
  PEA_TING: 'pea-ting',
  /** fotanglar landing, all of a throw's as one rattle */
  SPIKES: 'spikes',
  HIT_MARK: 'hit-mark',
  HIT_MARK_HEAD: 'hit-mark-head',
} as const;
export type WeaponSoundId = (typeof WEAPON_SOUND)[keyof typeof WEAPON_SOUND];

// ---------- the two numbers every weapon sound follows ----------

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** a push (N·s) heard as no weight: the Ärtpuffra's pea */
const LIGHT_PUSH_NS = 5;
/** the push heard as the heaviest: 40 times the lightest, the Älgstudsare's */
const PUSH_RANGE = 40;
/** muzzle speeds (m/s) heard as slow and as the fastest: the Guldärtpuffran's and the Älgstudsare's */
const SLOW_MS = 30;
const SPEED_RANGE = 30.4;

/** How heavy a shot is heard, 0 to 1, from its push (N·s): by ratio, as loudness and pitch are heard. */
export const weightOf = (pushNs: number) => clamp01(Math.log2(pushNs / LIGHT_PUSH_NS) / Math.log2(PUSH_RANGE));
/** How fast a shot is heard, 0 to 1, from its muzzle speed (m/s). */
export const speedOf = (speedMs: number) => clamp01(Math.log2(speedMs / SLOW_MS) / Math.log2(SPEED_RANGE));
/** How hard a shot lands, as GAME_INPUT.IMPACT gives it: its weight, from the push it lands with. */
export const landWeight = (pushNs: number) => weightOf(pushNs);

// ---------- building a patch, a layer at a time ----------

class Builder {
  readonly modules: Record<string, Module> = {};
  readonly wires: Wire[] = [];
  readonly variation: Variation[] = [];

  add(name: string, mod: Module) {
    this.modules[name] = mod;
    return name;
  }

  wire(from: string, to: string, knob?: Knob) {
    this.wires.push(knob ? { from, to, knob } : { from, to });
  }

  vary(module: string, knob: Knob, share: number) {
    this.variation.push({ module, knob, share });
  }

  noise(colour: NoiseColour) {
    this.modules[colour] ??= { kind: KIND.NOISE, colour };
    return colour;
  }

  /** noise of `colour` through a filter, named `name` */
  band(name: string, colour: NoiseColour, type: (typeof FILTER)[keyof typeof FILTER], hz: number, q = 0.71) {
    this.add(name, { kind: KIND.FILTER, type, cutoffHz: hz, q });
    this.wire(this.noise(colour), name);
    return name;
  }

  /** a tone of `wave` at `hz`, bent from `hz + bendHz` into place over `bendS` */
  tone(name: string, wave: Wave, hz: number, bendHz = 0, bendS = 0.02, attackS = 0.001) {
    this.add(name, { kind: KIND.OSCILLATOR, wave, frequencyHz: hz });
    if (bendHz) {
      this.add(`${name}-bend`, { kind: KIND.ENVELOPE, attackS, releaseS: bendS, depth: bendHz });
      this.wire(`${name}-bend`, name, KNOB.FREQUENCY_HZ);
    }
    return name;
  }

  /** `source` into `to` through a level an envelope opens: a one-shot's layer */
  layer(
    name: string,
    source: string,
    env: { delayS?: number; attackS: number; holdS?: number; releaseS: number },
    depth: number,
    to: string,
    hard?: { from: number; curve?: (typeof CURVE)[keyof typeof CURVE] },
  ) {
    this.add(`${name}-level`, { kind: KIND.GAIN, gain: 0 });
    this.add(`${name}-amp`, { kind: KIND.ENVELOPE, ...env, depth });
    this.wire(source, `${name}-level`);
    this.wire(`${name}-amp`, `${name}-level`, KNOB.GAIN);
    this.wire(`${name}-level`, to);
    if (hard) {
      // how hard it landed sets how far the envelope opens
      this.add(`${name}-hard`, {
        kind: KIND.INPUT,
        input: GAME_INPUT.IMPACT,
        toMin: hard.from,
        toMax: depth,
        curve: hard.curve ?? CURVE.LINEAR,
        smoothS: 0,
      });
      this.wire(`${name}-hard`, `${name}-amp`, KNOB.DEPTH);
    }
  }

  /** a gain swung between 0 and 1 by a square wave: a sound broken into pieces */
  gate(name: string, source: string, rateHz: number) {
    this.add(name, { kind: KIND.GAIN, gain: 0.5 });
    this.add(`${name}-lfo`, { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz, depth: 0.5 });
    this.wire(source, name);
    this.wire(`${name}-lfo`, name, KNOB.GAIN);
    return name;
  }

  patch(isLoop: boolean, mix: Mix): Patch {
    return { modules: this.modules, wires: this.wires, isLoop, variation: this.variation, mix };
  }
}

// ---------- pops: a shot leaving the gun ----------

/** What one gun's pop is made of. */
interface Pop {
  /** the cork: a tone that starts `bendShare` above its pitch and falls into place in 20 ms (Hz) */
  toneHz: number;
  bendShare: number;
  toneReleaseS: number;
  toneDepth: number;
  /** the air let out: pink noise through a broad band (Hz) */
  airHz: number;
  airDepth: number;
  /** the weight: pink noise at 240 Hz, the band a phone plays */
  chestDepth: number;
  chestReleaseS: number;
  /** the speed: a few ms of pink noise above 3.5 kHz; 0 for a slow shot */
  crackDepth: number;
  /** a faint second partial an octave up: the golden pea's shine */
  shine?: number;
  /** a spring's twang on the air, a comb this short (s): the air rifle's */
  springS?: number;
  /** many pellets out at once, smeared over a few ms: the shotgun's */
  smear?: boolean;
  /** an echo off the forest's edge this long after (s): the moose rifle's, the one pop allowed a tail */
  slapS?: number;
}

/** A gun's pop from its weight and speed: the weapon lab's builds (#511) get theirs from their numbers alone. */
export function popOf(w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets'>): Pop {
  const weight = weightOf(knockbackOf(w)),
    speed = speedOf(w.speedMs);
  return {
    toneHz: 1300 * (380 / 1300) ** weight,
    bendShare: weight > 0.7 ? 0.35 : 0.6,
    toneReleaseS: 0.03 + 0.08 * weight,
    toneDepth: 0.5,
    airHz: 900 * 3.9 ** speed,
    airDepth: 0.35,
    chestDepth: 0.1 + 0.9 * weight,
    chestReleaseS: 0.04 + 0.05 * weight,
    crackDepth: clamp01((speed - 0.5) * 2),
    smear: w.pellets > 1,
  };
}

const POP_BEND_S = 0.02;

/** The pops' recipe. */
function pop(p: Pop, mix: Mix): Patch {
  const b = new Builder();
  const sum = b.add('sum', { kind: KIND.GAIN, gain: 1 });
  b.tone('cork', WAVE.TRIANGLE, p.toneHz, p.toneHz * p.bendShare, POP_BEND_S);
  b.layer('cork', 'cork', { attackS: 0.001, releaseS: p.toneReleaseS }, p.toneDepth, sum);
  b.vary('cork', KNOB.FREQUENCY_HZ, 0.04);
  if (p.shine) {
    b.tone('shine', WAVE.SINE, p.toneHz * 2, p.toneHz * 2 * p.bendShare, POP_BEND_S);
    b.layer('shine', 'shine', { attackS: 0.001, releaseS: p.toneReleaseS * 1.5 }, p.shine, sum);
  }
  let air = b.band('air-band', NOISE.PINK, FILTER.BANDPASS, p.airHz, 0.7);
  if (p.springS) {
    air = b.add('spring', { kind: KIND.DELAY, timeS: p.springS, feedback: 0.4, mix: 0.5 });
    b.wire('air-band', 'spring');
  }
  b.layer('air', air, { attackS: 0.001, releaseS: 0.05 }, p.airDepth, sum);
  b.vary('air-band', KNOB.CUTOFF_HZ, 0.1);
  b.band('chest-band', NOISE.PINK, FILTER.BANDPASS, 240, 1.2);
  b.layer('chest', 'chest-band', { attackS: 0.001, releaseS: p.chestReleaseS }, p.chestDepth, sum);
  if (p.crackDepth > 0) {
    b.band('crack-band', NOISE.PINK, FILTER.HIGHPASS, 3500);
    b.layer('crack', 'crack-band', { attackS: 0.001, releaseS: 0.005 }, p.crackDepth, sum);
  }
  let last = sum;
  if (p.smear) {
    b.add('smear', { kind: KIND.DELAY, timeS: 0.011, feedback: 0.35, mix: 0.4 });
    b.wire(last, 'smear');
    last = 'smear';
  }
  if (p.slapS) {
    b.add('slap', { kind: KIND.DELAY, timeS: p.slapS, feedback: 0, mix: 0.15 });
    b.wire(last, 'slap');
    last = 'slap';
  }
  b.wire(last, OUT);
  return b.patch(false, mix);
}

const POP_MIX: Mix = {
  bus: BUS.EFFECTS,
  gainDb: -15,
  positional: true,
  referenceM: 4,
  maxM: 80,
  maxVoices: 2,
  cooldownS: 0.05,
  priority: PRIORITY.OWN_ACTION,
};

const weaponOf = (id: WeaponId) => WEAPONS.find(w => w.id === id) ?? WEAPONS[0];

// ---------- throws: a throw leaving the hand ----------

/** The throws' recipe: pink noise through a band that sweeps up from `fromHz` to `toHz` over `sweepS`. */
function swoosh(fromHz: number, toHz: number, sweepS: number): Patch {
  const b = new Builder();
  b.band('swoosh-band', NOISE.PINK, FILTER.BANDPASS, fromHz, 1.4);
  b.add('swoosh-sweep', { kind: KIND.ENVELOPE, attackS: sweepS, releaseS: 0.04, depth: toHz - fromHz });
  b.wire('swoosh-sweep', 'swoosh-band', KNOB.CUTOFF_HZ);
  b.layer('swoosh', 'swoosh-band', { attackS: sweepS * 0.6, releaseS: sweepS * 0.6 }, 0.8, OUT);
  b.vary('swoosh-band', KNOB.CUTOFF_HZ, 0.1);
  return b.patch(false, { ...POP_MIX, gainDb: -20 });
}

// ---------- the minigun ----------

// One loop, never a voice a shot: the grind of the barrels as they turn, a rattle gated at the rate it fires (its
// shots), a crack on the same gate, and a sizzle as it heats, near silent until it is nearly hot
function minigunLoop(): Patch {
  const b = new Builder();
  const out = b.add('motor', { kind: KIND.GAIN, gain: 0 });
  b.add('motor-amp', { kind: KIND.ENVELOPE, attackS: 0.05, releaseS: 0.2, depth: 1 });
  b.wire('motor-amp', out, KNOB.GAIN);
  b.wire(out, OUT);
  const spin = (name: string, to: string, knob: Knob, from: number, top: number, curve: Curve = CURVE.LINEAR) => {
    b.add(name, { kind: KIND.INPUT, input: GAME_INPUT.SPIN, toMin: from, toMax: top, curve, smoothS: 0.06 });
    b.wire(name, to, knob);
  };
  // the grind: rises in pitch and level as the barrels come up to speed
  b.band('grind-band', NOISE.PINK, FILTER.BANDPASS, 180, 1);
  spin('grind-pitch', 'grind-band', KNOB.CUTOFF_HZ, 180, 420, CURVE.EXPONENTIAL);
  b.add('grind', { kind: KIND.GAIN, gain: 0 });
  b.wire('grind-band', 'grind');
  spin('grind-level', 'grind', KNOB.GAIN, 0.1, 0.7);
  b.wire('grind', out);
  // the rattle: the shots, one opening of the gate a shot, 8.3 a second standing to 33 at full speed
  b.band('rattle-band', NOISE.PINK, FILTER.BANDPASS, 1100, 1);
  b.gate('rattle-gate', 'rattle-band', 8.3);
  spin('rattle-rate', 'rattle-gate-lfo', KNOB.RATE_HZ, 8.3, 33);
  b.band('rattle-crack-band', NOISE.PINK, FILTER.HIGHPASS, 3500);
  b.add('rattle-crack', { kind: KIND.GAIN, gain: 0.5 });
  b.wire('rattle-crack-band', 'rattle-crack');
  b.wire('rattle-gate-lfo', 'rattle-crack', KNOB.GAIN);
  b.add('rattle', { kind: KIND.GAIN, gain: 0 });
  b.wire('rattle-gate', 'rattle');
  b.add('rattle-crack-level', { kind: KIND.GAIN, gain: 0.35 });
  b.wire('rattle-crack', 'rattle-crack-level');
  b.wire('rattle-crack-level', 'rattle');
  b.add('trigger', {
    kind: KIND.INPUT,
    input: GAME_INPUT.TRIGGER,
    toMin: 0,
    toMax: 1,
    curve: CURVE.LINEAR,
    smoothS: 0.02,
  });
  b.wire('trigger', 'rattle', KNOB.GAIN);
  b.wire('rattle', out);
  // the sizzle: heard coming before it overheats
  b.band('sizzle-band', NOISE.WHITE, FILTER.HIGHPASS, 6000);
  b.add('sizzle', { kind: KIND.GAIN, gain: 0 });
  b.wire('sizzle-band', 'sizzle');
  b.add('sizzle-heat', {
    kind: KIND.INPUT,
    input: GAME_INPUT.HEAT,
    toMin: 0.001,
    toMax: 0.25,
    curve: CURVE.EXPONENTIAL,
    smoothS: 0.1,
  });
  b.wire('sizzle-heat', 'sizzle', KNOB.GAIN);
  b.wire('sizzle', out);
  // ticks as the metal cools: two slow gates at rates that never line up
  b.band('ticks-band', NOISE.PINK, FILTER.BANDPASS, 2800, 2);
  b.gate('ticks-a', 'ticks-band', 5.3);
  b.gate('ticks-b', 'ticks-a', 7.9);
  b.add('ticks', { kind: KIND.GAIN, gain: 0 });
  b.wire('ticks-b', 'ticks');
  b.add('ticks-heat', {
    kind: KIND.INPUT,
    input: GAME_INPUT.HEAT,
    toMin: 0,
    toMax: 0.1,
    curve: CURVE.LINEAR,
    smoothS: 0.1,
  });
  b.wire('ticks-heat', 'ticks', KNOB.GAIN);
  b.wire('ticks', out);
  return b.patch(true, { ...POP_MIX, gainDb: -14, maxVoices: 1, cooldownS: 0 });
}

// overheating: a clunk, and the heat let out in a hiss
function minigunOverheat(): Patch {
  const b = new Builder();
  b.band('clunk-band', NOISE.PINK, FILTER.BANDPASS, 260, 1);
  b.layer('clunk', 'clunk-band', { attackS: 0.002, holdS: 0.01, releaseS: 0.06 }, 1, OUT);
  b.band('hiss-band', NOISE.WHITE, FILTER.BANDPASS, 4000, 0.7);
  b.layer('hiss', 'hiss-band', { delayS: 0.03, attackS: 0.01, releaseS: 0.45 }, 0.5, OUT);
  return b.patch(false, { ...POP_MIX, gainDb: -12, maxVoices: 1, cooldownS: 0.5 });
}

// ---------- splats: paint landing ----------

/** What one splat is made of. */
interface Splat {
  /** the wet smack: a band of pink noise sweeping down from `fromHz` to `toHz` over `sweepS` */
  fromHz: number;
  toHz: number;
  sweepS: number;
  q: number;
  /** the plop under it: a sine falling `bendHz` into place, kept under four semitones so it isn't a cartoon drop */
  plopHz: number;
  plopBendHz: number;
  /** dans: a sine rising 400 to 900 Hz, the prank's contour, heard alone */
  rise?: boolean;
  /** a grenade's: the weight in the 220 Hz a phone plays, and the drops falling back after */
  chest?: boolean;
  drips?: boolean;
}

function splat(s: Splat, mix: Mix): Patch {
  const b = new Builder();
  b.band('smack-band', NOISE.PINK, FILTER.BANDPASS, s.toHz, s.q);
  b.add('smack-sweep', { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: s.sweepS, depth: s.fromHz - s.toHz });
  b.wire('smack-sweep', 'smack-band', KNOB.CUTOFF_HZ);
  b.layer('smack', 'smack-band', { attackS: 0.002, holdS: 0.01, releaseS: s.sweepS + 0.05 }, 1, OUT, { from: 0.4 });
  b.vary('smack-sweep', KNOB.DEPTH, 0.15);
  b.tone('plop', WAVE.SINE, s.plopHz, s.plopBendHz, 0.04);
  b.layer('plop', 'plop', { attackS: 0.002, releaseS: 0.05 }, 0.3, OUT, { from: 0.15 });
  b.vary('plop', KNOB.FREQUENCY_HZ, 0.08);
  if (s.rise) {
    b.add('bwoip', { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 400 });
    b.add('bwoip-rise', { kind: KIND.ENVELOPE, attackS: 0.08, holdS: 0.02, releaseS: 0.02, depth: 500 });
    b.wire('bwoip-rise', 'bwoip', KNOB.FREQUENCY_HZ);
    b.layer('bwoip', 'bwoip', { delayS: 0.02, attackS: 0.005, holdS: 0.06, releaseS: 0.05 }, 0.2, OUT);
  }
  if (s.chest) {
    b.band('chest-band', NOISE.PINK, FILTER.BANDPASS, 220, 1.2);
    b.layer('chest', 'chest-band', { attackS: 0.002, releaseS: 0.18 }, 1, OUT);
  }
  if (s.drips) {
    b.band('drips-band', NOISE.PINK, FILTER.BANDPASS, 2600, 3);
    b.gate('drips-a', 'drips-band', 6);
    b.gate('drips-b', 'drips-a', 11);
    b.layer('drips', 'drips-b', { delayS: 0.15, attackS: 0.01, holdS: 0.05, releaseS: 0.5 }, 0.35, OUT);
  }
  return b.patch(false, mix);
}

const SPLAT_MIX: Mix = {
  bus: BUS.EFFECTS,
  gainDb: -17,
  positional: true,
  referenceM: 5,
  maxM: 60,
  maxVoices: 3,
  cooldownS: 0.06,
  priority: PRIORITY.WORLD,
};
const GEGGA: Splat = { fromHz: 2200, toHz: 500, sweepS: 0.06, q: 2.5, plopHz: 320, plopBendHz: 60 };
const BURST: Splat = {
  fromHz: 1600,
  toHz: 300,
  sweepS: 0.15,
  q: 2,
  plopHz: 140,
  plopBendHz: 20,
  chest: true,
  drips: true,
};
const BURST_MIX: Mix = {
  ...SPLAT_MIX,
  gainDb: -9,
  referenceM: 12,
  maxM: 150,
  maxVoices: 1,
  cooldownS: 0.3,
  priority: PRIORITY.OWN_ACTION,
};

// ---------- hard on hard: the impacts' family ----------

const HARD_MIX: Mix = { ...SPLAT_MIX, gainDb: -18, maxVoices: 2 };
/** a member with no thud of its own still names one, as the recipe needs it: this quiet, it isn't heard */
const NO_THUD = { hz: 300, q: 1, colour: NOISE.PINK, releaseS: 0.02, depth: { from: 0, to: 0.01 } } as const;

const HARD: Record<
  | typeof WEAPON_SOUND.PANG_SCUFF
  | typeof WEAPON_SOUND.PANG_DENT
  | typeof WEAPON_SOUND.CLINK
  | typeof WEAPON_SOUND.PEA_TING
  | typeof WEAPON_SOUND.SPIKES
  | typeof WEAPON_SOUND.BURST_PANG,
  Impact
> = {
  // pang on the ground or a wall: a short dull scuff
  [WEAPON_SOUND.PANG_SCUFF]: {
    thud: { hz: 320, q: 1, colour: NOISE.PINK, releaseS: 0.05, depth: { from: 0.4, to: 1 } },
    mix: HARD_MIX,
  },
  // pang on a car: that car's own panel ringing, lightly, with no crunch
  [WEAPON_SOUND.PANG_DENT]: {
    thud: { hz: 300, q: 1, colour: NOISE.PINK, releaseS: 0.06, depth: { from: 0.3, to: 0.8 } },
    clang: {
      tones: [
        { wave: WAVE.TRIANGLE, hz: 1130, releaseS: 0.3, depth: 0.22 },
        { wave: WAVE.SINE, hz: 1790, releaseS: 0.2, depth: 0.16 },
        { wave: WAVE.SINE, hz: 2410, releaseS: 0.13, depth: 0.12 },
      ],
      bendHz: 40,
      level: { from: 0.2, to: 0.4 },
    },
    mix: HARD_MIX,
  },
  // a grenade's bounce: a small can, lower than a mailbox's ting
  [WEAPON_SOUND.CLINK]: {
    thud: { hz: 280, q: 1, colour: NOISE.BROWN, releaseS: 0.05, depth: { from: 0.2, to: 0.6 } },
    clang: {
      tones: [
        { wave: WAVE.SINE, hz: 1250, releaseS: 0.12, depth: 0.15 },
        { wave: WAVE.SINE, hz: 2050, releaseS: 0.07, depth: 0.08 },
      ],
      bendHz: 30,
      level: { from: 0.4, to: 1 },
    },
    mix: { ...HARD_MIX, referenceM: 4, maxM: 40, maxVoices: 3, cooldownS: 0.03 },
  },
  // the golden pea's bounce: one bright ting with a hard front, never a bird's swell
  [WEAPON_SOUND.PEA_TING]: {
    thud: NO_THUD,
    clang: {
      tones: [{ wave: WAVE.SINE, hz: 1900, releaseS: 0.05, depth: 0.3 }],
      bendHz: 20,
      level: { from: 0.5, to: 1 },
    },
    mix: { ...HARD_MIX, gainDb: -22, referenceM: 4, maxM: 40, maxVoices: 3, cooldownS: 0.03 },
  },
  // fotanglar landing: steel scattering, a rattle and two small high rings
  [WEAPON_SOUND.SPIKES]: {
    thud: NO_THUD,
    clang: {
      tones: [
        { wave: WAVE.SINE, hz: 2300, releaseS: 0.1, depth: 0.08 },
        { wave: WAVE.SINE, hz: 3400, releaseS: 0.08, depth: 0.06 },
      ],
      bendHz: 40,
      level: { from: 0.5, to: 1 },
    },
    rattle: { hz: 3200, stutterHz: 21, releaseS: 0.35, depth: { from: 0.3, to: 0.5 } },
    mix: { ...HARD_MIX, gainDb: -16, maxVoices: 1, cooldownS: 0.3 },
  },
  // a grenade of pang: a deep thump and the dirt falling back
  [WEAPON_SOUND.BURST_PANG]: {
    thud: { hz: 120, q: 1, colour: NOISE.BROWN, releaseS: 0.25, depth: { from: 0.8, to: 1.4 } },
    chest: { hz: 220, depth: { from: 0.6, to: 1.2 } },
    debris: { depth: { from: 0.1, to: 0.3 } },
    mix: BURST_MIX,
  },
};

// ---------- hit marks ----------

// two pure tones a fifth apart, nothing else; a head adds a third a fourth up, after it: rising, a yes heard alone
function hitMark(isHead: boolean): Patch {
  const b = new Builder();
  b.tone('low', WAVE.SINE, 1760);
  b.layer('low', 'low', { attackS: 0.002, releaseS: 0.04 }, 0.25, OUT);
  b.tone('high', WAVE.SINE, 2640);
  b.layer('high', 'high', { attackS: 0.002, releaseS: 0.04 }, 0.18, OUT);
  if (isHead) {
    b.tone('top', WAVE.SINE, 3520);
    b.layer('top', 'top', { delayS: 0.04, attackS: 0.002, releaseS: 0.06 }, 0.2, OUT);
  }
  b.vary('low', KNOB.FREQUENCY_HZ, 0.02);
  b.vary('high', KNOB.FREQUENCY_HZ, 0.02);
  return b.patch(false, {
    bus: BUS.UI,
    gainDb: -12,
    positional: false,
    maxVoices: 1,
    cooldownS: 0.07,
    priority: PRIORITY.REWARD,
  });
}

// ---------- the sounds ----------

/** The pops, each from its gun's numbers and what makes it its own. */
function pops(): Record<string, Patch> {
  const of = (id: WeaponId, own: Partial<Pop> = {}, mix: Partial<Mix> = {}) =>
    pop({ ...popOf(weaponOf(id)), ...own }, { ...POP_MIX, ...mix });
  return {
    // "pfft": nearly all air
    [WEAPON_SOUND.POP_ARTPUFFRA]: of(WeaponId.ARTPUFFRA, { toneDepth: 0.15, airDepth: 0.5 }, { gainDb: -18 }),
    // the anchor: a cork
    [WEAPON_SOUND.POP_PICKADOLL]: of(WeaponId.PICKADOLL),
    // the same, played three times by its burst: its cooldown is under the burst's gap
    [WEAPON_SOUND.POP_KPISTEN]: of(WeaponId.KPISTEN),
    [WEAPON_SOUND.POP_HAGELBOSSA]: of(WeaponId.HAGELBOSSA, {}, { gainDb: -12 }),
    // the Ärtpuffra with a shine: its bounces are its signature
    [WEAPON_SOUND.POP_GULDARTPUFFRA]: of(
      WeaponId.GULDARTPUFFRA,
      { toneDepth: 0.2, airDepth: 0.45, shine: 0.08 },
      { gainDb: -18 },
    ),
    [WEAPON_SOUND.POP_KNALLEN]: of(WeaponId.KNALLEN, {}, { gainDb: -12 }),
    // "thwip": a spring
    [WEAPON_SOUND.POP_LUFTGEVAR]: of(WeaponId.LUFTGEVAR, { springS: 0.004 }),
    // the one with a tail: it fires every 1.4 s
    [WEAPON_SOUND.POP_ALGSTUDSARE]: of(WeaponId.ALGSTUDSARE, { slapS: 0.17 }, { gainDb: -10 }),
  };
}

/** Every weapon sound's patch, by id. */
export function weaponSounds() {
  return {
    ...pops(),
    [WEAPON_SOUND.THROW_GRANAT]: swoosh(450, 1300, 0.22),
    [WEAPON_SOUND.THROW_FOTANGLAR]: swoosh(700, 2000, 0.16),
    [WEAPON_SOUND.MINIGUN]: minigunLoop(),
    [WEAPON_SOUND.MINIGUN_OVERHEAT]: minigunOverheat(),
    [WEAPON_SOUND.SPLAT_GEGGA]: splat(GEGGA, SPLAT_MIX),
    [WEAPON_SOUND.SPLAT_DANS]: splat({ ...GEGGA, rise: true }, SPLAT_MIX),
    [WEAPON_SOUND.BURST_GEGGA]: splat(BURST, BURST_MIX),
    [WEAPON_SOUND.BURST_DANS]: splat({ ...BURST, rise: true }, BURST_MIX),
    ...Object.fromEntries(Object.entries(HARD).map(([id, member]) => [id, impact(member)])),
    [WEAPON_SOUND.HIT_MARK]: hitMark(false),
    [WEAPON_SOUND.HIT_MARK_HEAD]: hitMark(true),
  } as Record<WeaponSoundId, Patch>;
}

/** Each gun's pop or throw as it fires; null for the minigun, whose shots are its loop's rattle. */
export const SHOT_SOUND: Readonly<Record<WeaponId, WeaponSoundId | null>> = {
  [WeaponId.ARTPUFFRA]: WEAPON_SOUND.POP_ARTPUFFRA,
  [WeaponId.PICKADOLL]: WEAPON_SOUND.POP_PICKADOLL,
  [WeaponId.KPISTEN]: WEAPON_SOUND.POP_KPISTEN,
  [WeaponId.HAGELBOSSA]: WEAPON_SOUND.POP_HAGELBOSSA,
  [WeaponId.MINIGUN]: null,
  [WeaponId.GULDARTPUFFRA]: WEAPON_SOUND.POP_GULDARTPUFFRA,
  [WeaponId.KNALLEN]: WEAPON_SOUND.POP_KNALLEN,
  [WeaponId.LUFTGEVAR]: WEAPON_SOUND.POP_LUFTGEVAR,
  [WeaponId.ALGSTUDSARE]: WEAPON_SOUND.POP_ALGSTUDSARE,
  [WeaponId.GRANAT]: WEAPON_SOUND.THROW_GRANAT,
  [WeaponId.FOTANGLAR]: WEAPON_SOUND.THROW_FOTANGLAR,
};

/** What a shot sounds like as it bounces and flies on; null for one that bounces silently. */
const BOUNCE_SOUND: Readonly<Partial<Record<WeaponId, WeaponSoundId>>> = {
  [WeaponId.GULDARTPUFFRA]: WEAPON_SOUND.PEA_TING,
  [WeaponId.GRANAT]: WEAPON_SOUND.CLINK,
};

const BURST_SOUND: Readonly<Partial<Record<AmmoId, WeaponSoundId>>> = {
  [AmmoId.GEGGA]: WEAPON_SOUND.BURST_GEGGA,
  [AmmoId.DANS]: WEAPON_SOUND.BURST_DANS,
  [AmmoId.PANG]: WEAPON_SOUND.BURST_PANG,
};

/**
 * What a shot of `weapon`'s loaded with `ammo` sounds like as it meets `kind`: a bounce when it flies on, a burst when
 * it goes off, else its ammo landing. Null for none, and for pang on a person: that is the impacts' knock-down, which
 * the caller plays, as a car's does.
 */
export function landSound(
  weapon: WeaponId,
  ammo: AmmoId,
  kind: HitKind,
  bounced: boolean,
  wentOff: boolean,
): WeaponSoundId | null {
  if (wentOff) return BURST_SOUND[ammo] ?? null;
  if (bounced) return BOUNCE_SOUND[weapon] ?? null;
  switch (ammo) {
    case AmmoId.GEGGA:
      return WEAPON_SOUND.SPLAT_GEGGA;
    case AmmoId.DANS:
      return WEAPON_SOUND.SPLAT_DANS;
    case AmmoId.FOTANGLAR:
      return WEAPON_SOUND.SPIKES;
    case AmmoId.PANG:
      return kind === HitKind.PERSON ? null : kind === HitKind.CAR ? WEAPON_SOUND.PANG_DENT : WEAPON_SOUND.PANG_SCUFF;
  }
  return null;
}
