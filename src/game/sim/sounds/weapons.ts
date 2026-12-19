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
  type FilterType,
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
  // take 2, real: a starter pistol in a barn
  BANG_ARTPUFFRA: 'bang-artpuffra',
  BANG_PICKADOLL: 'bang-pickadoll',
  BANG_KPISTEN: 'bang-kpisten',
  BANG_HAGELBOSSA: 'bang-hagelbossa',
  BANG_GULDARTPUFFRA: 'bang-guldartpuffra',
  BANG_KNALLEN: 'bang-knallen',
  BANG_LUFTGEVAR: 'bang-luftgevar',
  BANG_ALGSTUDSARE: 'bang-algstudsare',
  MINIGUN_REAL: 'minigun-real',
  BURST_GEGGA_REAL: 'burst-gegga-real',
  BURST_DANS_REAL: 'burst-dans-real',
  // take 3, whoof: air let out
  WHOOF_ARTPUFFRA: 'whoof-artpuffra',
  WHOOF_PICKADOLL: 'whoof-pickadoll',
  WHOOF_KPISTEN: 'whoof-kpisten',
  WHOOF_HAGELBOSSA: 'whoof-hagelbossa',
  WHOOF_GULDARTPUFFRA: 'whoof-guldartpuffra',
  WHOOF_KNALLEN: 'whoof-knallen',
  WHOOF_LUFTGEVAR: 'whoof-luftgevar',
  WHOOF_ALGSTUDSARE: 'whoof-algstudsare',
  MINIGUN_WHOOF: 'minigun-whoof',
  BURST_GEGGA_WHOOF: 'burst-gegga-whoof',
  BURST_DANS_WHOOF: 'burst-dans-whoof',
  // take 4, klick: a homemade gun you hear working
  KLICK_ARTPUFFRA: 'klick-artpuffra',
  KLICK_PICKADOLL: 'klick-pickadoll',
  KLICK_KPISTEN: 'klick-kpisten',
  KLICK_HAGELBOSSA: 'klick-hagelbossa',
  KLICK_GULDARTPUFFRA: 'klick-guldartpuffra',
  KLICK_KNALLEN: 'klick-knallen',
  KLICK_LUFTGEVAR: 'klick-luftgevar',
  KLICK_ALGSTUDSARE: 'klick-algstudsare',
  MINIGUN_KLICK: 'minigun-klick',
  // take 5, cap: a cap gun's snap
  CAP_ARTPUFFRA: 'cap-artpuffra',
  CAP_PICKADOLL: 'cap-pickadoll',
  CAP_KPISTEN: 'cap-kpisten',
  CAP_HAGELBOSSA: 'cap-hagelbossa',
  CAP_GULDARTPUFFRA: 'cap-guldartpuffra',
  CAP_KNALLEN: 'cap-knallen',
  CAP_LUFTGEVAR: 'cap-luftgevar',
  CAP_ALGSTUDSARE: 'cap-algstudsare',
  MINIGUN_CAP: 'minigun-cap',
  // take 6, slang: a slingshot cut from an inner tube
  SLANG_ARTPUFFRA: 'slang-artpuffra',
  SLANG_PICKADOLL: 'slang-pickadoll',
  SLANG_KPISTEN: 'slang-kpisten',
  SLANG_HAGELBOSSA: 'slang-hagelbossa',
  SLANG_GULDARTPUFFRA: 'slang-guldartpuffra',
  SLANG_KNALLEN: 'slang-knallen',
  SLANG_LUFTGEVAR: 'slang-luftgevar',
  SLANG_ALGSTUDSARE: 'slang-algstudsare',
  MINIGUN_SLANG: 'minigun-slang',
  // takes 2 to 6 share their paint landing: a wet slap, no tone
  SLAP_GEGGA: 'slap-gegga',
  SLAP_DANS: 'slap-dans',
  // a shotgun's pellets landing together, and the minigun's stream of them
  SLAP_SPATTER: 'slap-spatter',
  SLAP_STREAM: 'slap-stream',
} as const;
export type WeaponSoundId = (typeof WEAPON_SOUND)[keyof typeof WEAPON_SOUND];

/**
 * The drafts of the guns' sound, kept side by side to compare by ear (#512): `gun-sound <take>` in the lab, or
 * `?gun-sound=` at Start. Each changes how a gun fires, how paint lands and the minigun's rattle; throws, hard hits and
 * hit marks are the same in all. The one that wins stays, and the others go.
 */
export const GunTake = {
  CORK: 'cork',
  REAL: 'real',
  WHOOF: 'whoof',
  KLICK: 'klick',
  CAP: 'cap',
  SLANG: 'slang',
} as const;
export type GunTake = (typeof GunTake)[keyof typeof GunTake];
export const GUN_TAKES: readonly { id: GunTake; about: string }[] = [
  { id: GunTake.CORK, about: 'take 1: cork pops and bloopy splats' },
  { id: GunTake.REAL, about: 'take 2: a crack, a blast and the room, as real guns' },
  { id: GunTake.WHOOF, about: 'take 3: air let out, a low puff and a hiss' },
  { id: GunTake.KLICK, about: 'take 4: a homemade gun heard working, a hammer, a hollow thup and the bolt' },
  { id: GunTake.CAP, about: 'take 5: a cap gun, a clap-like snap of paper caps' },
  { id: GunTake.SLANG, about: "take 6: a slingshot, the rubber band's thwack and flap" },
];
/** The take a link names, or the first for none or one it doesn't know. */
export const gunTakeNamed = (name: string | null): GunTake => GUN_TAKES.find(t => t.id === name)?.id ?? GunTake.CORK;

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

/** One layer of filtered noise (Builder.noiseLayer). */
interface NoiseLayer {
  colour: NoiseColour;
  filter: FilterType;
  hz: number;
  q?: number;
  /** an envelope added to the cutoff: it opens `hz` higher and closes back */
  sweep?: { hz: number; attackS: number; releaseS: number };
  drive?: number;
  comb?: { timeS: number; feedback: number; mix: number };
  /** square gates in a row (Hz): a sound broken into grains */
  gates?: readonly number[];
  env: { delayS?: number; attackS: number; holdS?: number; releaseS: number };
  depth: number;
  /** how hard it landed opens it this far at least (GAME_INPUT.IMPACT); without, always `depth` */
  hard?: { from: number };
  /** an echo after its level: a room, the forest's edge */
  echo?: { timeS: number; feedback: number; mix: number };
}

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

  vary(module: string, knob: Knob, share: number, group?: string) {
    this.variation.push(group === undefined ? { module, knob, share } : { module, knob, share, group });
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

  /**
   * A layer of filtered noise, the takes 2 and 3 are made of: through its filter (swept by an envelope when `sweep`),
   * a shaper, a comb, gates, then its level, and an echo after the level, so the echo outlasts it.
   */
  noiseLayer(name: string, l: NoiseLayer, to: string) {
    let last = this.band(`${name}-band`, l.colour, l.filter, l.hz, l.q);
    if (l.sweep) {
      this.add(`${name}-sweep`, {
        kind: KIND.ENVELOPE,
        attackS: l.sweep.attackS,
        releaseS: l.sweep.releaseS,
        depth: l.sweep.hz,
      });
      this.wire(`${name}-sweep`, last, KNOB.CUTOFF_HZ);
    }
    if (l.drive) last = this.chain(`${name}-grit`, { kind: KIND.SHAPER, drive: l.drive }, last);
    if (l.comb) last = this.chain(`${name}-comb`, { kind: KIND.DELAY, ...l.comb }, last);
    (l.gates ?? []).forEach((hz, k) => {
      last = this.gate(`${name}-gate-${k}`, last, hz);
    });
    let level = to;
    if (l.echo) {
      level = this.add(`${name}-echo`, { kind: KIND.DELAY, ...l.echo });
      this.wire(level, to);
    }
    this.layer(name, last, l.env, l.depth, level, l.hard);
  }

  /** a module after `from`, returned for the next */
  chain(name: string, mod: Module, from: string) {
    this.add(name, mod);
    this.wire(from, name);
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
/** What the minigun's rattle is made of, by take: the shots its gate lets through. */
const RATTLE_SOURCES: Record<GunTake, readonly { filter: FilterType; hz: number; q?: number; level: number }[]> = {
  // a card in the spokes
  [GunTake.CORK]: [{ filter: FILTER.BANDPASS, hz: 1100, q: 1, level: 1 }],
  // a stream of shots: a crack and a body
  [GunTake.REAL]: [
    { filter: FILTER.HIGHPASS, hz: 3000, level: 0.5 },
    { filter: FILTER.LOWPASS, hz: 1200, level: 0.8 },
  ],
  // puffs: low air and the valve
  [GunTake.WHOOF]: [
    { filter: FILTER.LOWPASS, hz: 600, level: 1 },
    { filter: FILTER.HIGHPASS, hz: 1800, level: 0.35 },
  ],
  // the barrel's thup and the hammer
  [GunTake.KLICK]: [
    { filter: FILTER.BANDPASS, hz: 950, q: 1.4, level: 1 },
    { filter: FILTER.BANDPASS, hz: 4800, q: 6, level: 0.4 },
  ],
  // caps going off in a strip
  [GunTake.CAP]: [
    { filter: FILTER.BANDPASS, hz: 2200, q: 1.2, level: 0.9 },
    { filter: FILTER.BANDPASS, hz: 520, q: 1, level: 0.6 },
  ],
  // bands let go one after another: the thwack and the shot's tick
  [GunTake.SLANG]: [
    { filter: FILTER.BANDPASS, hz: 900, q: 1.1, level: 1 },
    { filter: FILTER.HIGHPASS, hz: 3500, level: 0.35 },
  ],
};

function minigunLoop(take: GunTake): Patch {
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
  const source = b.add('rattle-source', { kind: KIND.GAIN, gain: 1 });
  RATTLE_SOURCES[take].forEach((r, k) => {
    b.band(`rattle-band-${k}`, NOISE.PINK, r.filter, r.hz, r.q);
    b.chain(`rattle-level-${k}`, { kind: KIND.GAIN, gain: r.level }, `rattle-band-${k}`);
    b.wire(`rattle-level-${k}`, source);
  });
  // a slow wobble of the first source's colour, at a rate that never lines up with the gate's, so no two shots in the
  // loop are the same
  b.add('rattle-wobble', {
    kind: KIND.LFO,
    wave: WAVE.TRIANGLE,
    rateHz: 3.7,
    depth: 0.12 * RATTLE_SOURCES[take][0].hz,
  });
  b.wire('rattle-wobble', 'rattle-band-0', KNOB.CUTOFF_HZ);
  let gated = b.gate('rattle-gate', source, 8.3);
  spin('rattle-rate', 'rattle-gate-lfo', KNOB.RATE_HZ, 8.3, 33);
  if (take !== GunTake.CORK) {
    // a second gate at twice the rate narrows each opening to a quarter: "chk", not a buzz at full speed
    gated = b.gate('rattle-pulse', gated, 16.6);
    spin('rattle-pulse-rate', 'rattle-pulse-lfo', KNOB.RATE_HZ, 16.6, 66);
  }
  b.add('rattle', { kind: KIND.GAIN, gain: 0 });
  b.wire(gated, 'rattle');
  if (take === GunTake.CORK) {
    b.band('rattle-crack-band', NOISE.PINK, FILTER.HIGHPASS, 3500);
    b.add('rattle-crack', { kind: KIND.GAIN, gain: 0.5 });
    b.wire('rattle-crack-band', 'rattle-crack');
    b.wire('rattle-gate-lfo', 'rattle-crack', KNOB.GAIN);
    b.add('rattle-crack-level', { kind: KIND.GAIN, gain: 0.35 });
    b.wire('rattle-crack', 'rattle-crack-level');
    b.wire('rattle-crack-level', 'rattle');
  }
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

// ---------- take 2, real: a crack, a blast, the room ----------
// A starter pistol in a barn, not a war film. No tone anywhere: the bloop of take 1 was its tones and narrow bands.
// Weight darkens and lengthens the blast and fills the chest; speed brightens and lengthens the crack. The crack never
// goes over 0.6 of the blast: short, it sounds louder than it measures

/** One gun's sound in takes 2 and 3: its layers, each left out where the gun has none. */
interface Shot {
  layers: Record<string, NoiseLayer>;
  /** many pellets smeared over a few ms, on the whole shot */
  smear?: { timeS: number; feedback: number; mix: number };
}

const SHOT_PITCH = 'pitch';

function shotPatch(shot: Shot, mix: Mix): Patch {
  const b = new Builder();
  const sum = b.add('sum', { kind: KIND.GAIN, gain: 1 });
  for (const [name, layer] of Object.entries(shot.layers)) b.noiseLayer(name, layer, sum);
  // each shot a little different, but still the same gun: the colour of every layer moves together, and each layer's
  // level and length on its own. A layer that a hit's hardness opens keeps its level, which the hit sets
  for (const [name, layer] of Object.entries(shot.layers)) {
    b.vary(`${name}-band`, KNOB.CUTOFF_HZ, 0.07, SHOT_PITCH);
    if (!layer.hard) b.vary(`${name}-amp`, KNOB.DEPTH, 0.12);
    b.vary(`${name}-amp`, KNOB.RELEASE_S, 0.1);
    if (layer.comb) b.vary(`${name}-comb`, KNOB.TIME_S, 0.05, SHOT_PITCH);
  }
  b.wire(shot.smear ? b.chain('smear', { kind: KIND.DELAY, ...shot.smear }, sum) : sum, OUT);
  return b.patch(false, mix);
}

/** A gun's real take from its weight and speed alone. */
function bangOf(w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets'>): Shot {
  const weight = weightOf(knockbackOf(w)),
    speed = speedOf(w.speedMs),
    many = w.pellets > 1;
  return {
    layers: {
      crack: {
        colour: NOISE.PINK,
        filter: FILTER.HIGHPASS,
        hz: 2500 + 1500 * speed,
        env: { attackS: 0.001, holdS: 0.002, releaseS: 0.006 + 0.01 * speed },
        depth: 0.25 + 0.35 * speed,
      },
      blast: {
        colour: NOISE.PINK,
        filter: FILTER.LOWPASS,
        hz: 1600 - 800 * weight,
        sweep: { hz: 2500, attackS: 0.001, releaseS: 0.03 },
        drive: 0.2 + 0.3 * weight,
        env: { attackS: 0.001, holdS: 0.004, releaseS: 0.05 + 0.15 * weight + (many ? 0.04 : 0) },
        depth: 0.9,
        echo: { timeS: 0.09, feedback: 0.15, mix: 0.08 + 0.12 * weight },
      },
      chest: {
        colour: NOISE.PINK,
        filter: FILTER.BANDPASS,
        hz: 230,
        q: 1.1,
        env: { attackS: 0.001, releaseS: 0.04 + 0.08 * weight },
        depth: 0.2 + 0.8 * weight,
      },
    },
    smear: many ? { timeS: 0.007, feedback: 0.3, mix: 0.35 } : undefined,
  };
}

// ---------- take 3, whoof: air let out ----------
// A low puff of air that opens up and closes, a valve's snap so it isn't muffled, and a hiss after, which is what
// tells it from the turbo's whoff (turbo.ts: pink at 1200 Hz): the puff stays at 600 Hz and under. Weight makes it lower
// and longer; speed opens it brighter and sharpens the valve and the hiss

/** A gun's whoof take from its weight and speed alone. */
function whoofOf(w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets'>): Shot {
  const weight = weightOf(knockbackOf(w)),
    speed = speedOf(w.speedMs),
    many = w.pellets > 1;
  return {
    layers: {
      whoof: {
        colour: NOISE.PINK,
        filter: FILTER.LOWPASS,
        hz: 450 * 0.7 ** weight + 300 * speed,
        sweep: { hz: 900 + 600 * speed, attackS: 0.003, releaseS: 0.04 },
        env: { attackS: 0.004, holdS: 0.01, releaseS: 0.08 + 0.14 * weight + (many ? 0.05 : 0) },
        depth: 1,
      },
      chest: {
        colour: NOISE.PINK,
        filter: FILTER.BANDPASS,
        hz: 250,
        q: 1.1,
        env: { attackS: 0.002, releaseS: 0.05 + 0.08 * weight },
        depth: 0.3 + 0.7 * weight,
      },
      valve: {
        colour: NOISE.PINK,
        filter: FILTER.HIGHPASS,
        hz: 1800,
        env: { attackS: 0.001, releaseS: 0.003 },
        depth: 0.25 + 0.35 * speed,
      },
      hiss: {
        colour: NOISE.WHITE,
        filter: FILTER.BANDPASS,
        hz: 4500,
        q: 0.8,
        env: { delayS: 0.01, attackS: 0.01, releaseS: 0.12 },
        depth: 0.12 + 0.18 * speed,
      },
    },
    smear: many ? { timeS: 0.009, feedback: 0.3, mix: 0.3 } : undefined,
  };
}

/** The same shot with some of its layers changed, added (a whole layer) or left out (null). */
function touched(shot: Shot, own: Record<string, Partial<NoiseLayer> | null>): Shot {
  const layers: Record<string, NoiseLayer> = {};
  for (const [name, layer] of Object.entries(shot.layers))
    if (own[name] !== null) layers[name] = { ...layer, ...own[name] };
  for (const [name, layer] of Object.entries(own)) if (layer && !shot.layers[name]) layers[name] = layer as NoiseLayer;
  return { ...shot, layers };
}

const at = (shot: Shot, name: string) => shot.layers[name];
// the pea rattling in a brass tube, and an air rifle's spring
const BRASS = { timeS: 0.003, feedback: 0.5, mix: 0.25 };
const SPRING = { timeS: 0.004, feedback: 0.45, mix: 0.3 };

function bangs(): Record<string, Patch> {
  const of = (id: WeaponId) => bangOf(weaponOf(id)),
    mix = (gainDb: number) => ({ ...POP_MIX, gainDb });
  // the peas: no blast, a breath of air
  const pea = (id: WeaponId) =>
    touched(of(id), {
      blast: null,
      chest: null,
      crack: { depth: 0.15 },
      breath: {
        colour: NOISE.PINK,
        filter: FILTER.BANDPASS,
        hz: 1300,
        q: 0.8,
        env: { attackS: 0.002, releaseS: 0.04 },
        depth: 0.6,
      },
    });
  const knallen = of(WeaponId.KNALLEN),
    alg = of(WeaponId.ALGSTUDSARE),
    hagel = of(WeaponId.HAGELBOSSA);
  return {
    [WEAPON_SOUND.BANG_ARTPUFFRA]: shotPatch(pea(WeaponId.ARTPUFFRA), mix(-21)),
    [WEAPON_SOUND.BANG_GULDARTPUFFRA]: shotPatch(
      touched(pea(WeaponId.GULDARTPUFFRA), { crack: { depth: 0.15, comb: BRASS } }),
      mix(-21),
    ),
    [WEAPON_SOUND.BANG_PICKADOLL]: shotPatch(of(WeaponId.PICKADOLL), mix(-17)),
    [WEAPON_SOUND.BANG_KPISTEN]: shotPatch(of(WeaponId.KPISTEN), mix(-18)),
    // "tchk": the spring, and little blast
    [WEAPON_SOUND.BANG_LUFTGEVAR]: shotPatch(
      touched(of(WeaponId.LUFTGEVAR), { crack: { comb: SPRING }, blast: { depth: 0.4 } }),
      mix(-19),
    ),
    [WEAPON_SOUND.BANG_HAGELBOSSA]: shotPatch(
      touched(hagel, {
        chest: { depth: at(hagel, 'chest').depth + 0.2 },
        blast: { env: { ...at(hagel, 'blast').env, releaseS: at(hagel, 'blast').env.releaseS + 0.06 } },
      }),
      mix(-14),
    ),
    [WEAPON_SOUND.BANG_KNALLEN]: shotPatch(
      touched(knallen, { blast: { drive: 0.55, echo: { timeS: 0.09, feedback: 0.15, mix: 0.2 } } }),
      mix(-14),
    ),
    // the room is the forest
    [WEAPON_SOUND.BANG_ALGSTUDSARE]: shotPatch(
      touched(alg, {
        blast: {
          env: { ...at(alg, 'blast').env, releaseS: 0.25 },
          echo: { timeS: 0.17, feedback: 0.3, mix: 0.25 },
        },
      }),
      mix(-12),
    ),
  };
}

function whoofs(): Record<string, Patch> {
  const of = (id: WeaponId) => whoofOf(weaponOf(id)),
    mix = (gainDb: number) => ({ ...POP_MIX, gainDb });
  // the peas: a "pfft" in place of the puff
  const pea = (id: WeaponId) =>
    touched(of(id), {
      chest: null,
      whoof: {
        filter: FILTER.BANDPASS,
        hz: 1600,
        q: 0.7,
        sweep: undefined,
        env: { attackS: 0.004, holdS: 0.005, releaseS: 0.03 },
      },
    });
  const knallen = of(WeaponId.KNALLEN),
    alg = of(WeaponId.ALGSTUDSARE);
  return {
    [WEAPON_SOUND.WHOOF_ARTPUFFRA]: shotPatch(pea(WeaponId.ARTPUFFRA), mix(-20)),
    [WEAPON_SOUND.WHOOF_GULDARTPUFFRA]: shotPatch(
      touched(pea(WeaponId.GULDARTPUFFRA), { valve: { comb: BRASS } }),
      mix(-20),
    ),
    [WEAPON_SOUND.WHOOF_PICKADOLL]: shotPatch(of(WeaponId.PICKADOLL), mix(-16)),
    [WEAPON_SOUND.WHOOF_KPISTEN]: shotPatch(of(WeaponId.KPISTEN), mix(-17)),
    [WEAPON_SOUND.WHOOF_LUFTGEVAR]: shotPatch(touched(of(WeaponId.LUFTGEVAR), { valve: { comb: SPRING } }), mix(-18)),
    [WEAPON_SOUND.WHOOF_HAGELBOSSA]: shotPatch(of(WeaponId.HAGELBOSSA), mix(-13)),
    // a thump: chest and valve full, the puff a little driven
    [WEAPON_SOUND.WHOOF_KNALLEN]: shotPatch(
      touched(knallen, { chest: { depth: 1 }, valve: { depth: 0.6 }, whoof: { drive: 0.3 } }),
      mix(-13),
    ),
    [WEAPON_SOUND.WHOOF_ALGSTUDSARE]: shotPatch(
      touched(alg, {
        whoof: { env: { ...at(alg, 'whoof').env, releaseS: 0.3 }, echo: { timeS: 0.17, feedback: 0, mix: 0.15 } },
      }),
      mix(-11),
    ),
  };
}

// ---------- take 4, klick: a homemade gun you hear working ----------
// The sound designer's take: a hammer's tick, then 14 ms later a noise thup with the barrel's hollow ring (a comb, no
// oscillator: nothing to bloop), then the bolt or the pump resetting. Funny as a contraption is, not as a cartoon.
// Weight lowers the hammer and the barrel and fills the body; speed sharpens the thup's front and adds a crack. Kept
// apart from step-metal (a 5.5 ms comb at 190 Hz): the comb stays at 4.5 ms and under, the thup at 480 Hz and over

/** A gun's klick take from its weight and speed alone. */
function klickOf(w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets'>): Shot {
  const weight = weightOf(knockbackOf(w)),
    speed = speedOf(w.speedMs);
  const layers: Record<string, NoiseLayer> = {
    hammer: {
      colour: NOISE.WHITE,
      filter: FILTER.BANDPASS,
      hz: 4800 * (3200 / 4800) ** weight,
      q: 6,
      env: { attackS: 0.001, releaseS: 0.006 },
      depth: 0.3 + 0.3 * speed,
    },
    thup: {
      colour: NOISE.PINK,
      filter: FILTER.BANDPASS,
      hz: 950 * (480 / 950) ** weight,
      q: 1.4,
      sweep: { hz: 500 + 1500 * speed, attackS: 0.001, releaseS: 0.03 },
      drive: 0.1 + 0.4 * weight,
      comb: { timeS: 0.003 + 0.0015 * weight, feedback: 0.55, mix: 0.5 },
      env: { delayS: 0.014, attackS: 0.002, holdS: 0.006, releaseS: 0.04 + 0.06 * weight },
      depth: 0.9,
    },
    body: {
      colour: NOISE.PINK,
      filter: FILTER.BANDPASS,
      hz: 380,
      q: 1.3,
      env: { delayS: 0.014, attackS: 0.002, releaseS: 0.04 + 0.05 * weight },
      depth: 0.1 + 0.8 * weight,
    },
    bolt: {
      colour: NOISE.WHITE,
      filter: FILTER.BANDPASS,
      hz: 3400,
      q: 5,
      // split into "t-tk": two openings 14 ms apart (an LFO runs at 100 Hz at most)
      gates: [70],
      env: { delayS: 0.05 + 0.04 * weight, attackS: 0.001, holdS: 0.012, releaseS: 0.008 },
      depth: 0.25,
    },
  };
  if (speed > 0.5)
    layers.crack = {
      colour: NOISE.WHITE,
      filter: FILTER.HIGHPASS,
      hz: 5000,
      env: { attackS: 0.001, releaseS: 0.004 },
      depth: 1.2 * (speed - 0.5),
    };
  return { layers };
}

function klicks(): Record<string, Patch> {
  const of = (id: WeaponId) => klickOf(weaponOf(id)),
    mix = (gainDb: number) => ({ ...POP_MIX, gainDb });
  // a squeeze toy: a high tick, a short tube, no bolt
  const pea = (id: WeaponId, feedback: number) =>
    touched(of(id), {
      hammer: { hz: 5500, q: 8, depth: 0.3 },
      thup: { comb: { ...at(of(id), 'thup').comb!, feedback } },
      bolt: null,
    });
  const kpisten = of(WeaponId.KPISTEN),
    luft = of(WeaponId.LUFTGEVAR),
    alg = of(WeaponId.ALGSTUDSARE);
  return {
    [WEAPON_SOUND.KLICK_ARTPUFFRA]: shotPatch(pea(WeaponId.ARTPUFFRA, 0.4), mix(-19)),
    // the tube rings brassy
    [WEAPON_SOUND.KLICK_GULDARTPUFFRA]: shotPatch(pea(WeaponId.GULDARTPUFFRA, 0.7), mix(-18)),
    [WEAPON_SOUND.KLICK_PICKADOLL]: shotPatch(of(WeaponId.PICKADOLL), mix(-15)),
    // the bolt lands before the burst's next hammer, 60 ms on
    [WEAPON_SOUND.KLICK_KPISTEN]: shotPatch(
      touched(kpisten, { bolt: { env: { ...at(kpisten, 'bolt').env, delayS: 0.035 } } }),
      mix(-16),
    ),
    // the spring is the sound
    [WEAPON_SOUND.KLICK_LUFTGEVAR]: shotPatch(
      touched(luft, {
        hammer: { depth: 0.2 },
        thup: { comb: SPRING_LONG, env: { ...at(luft, 'thup').env, releaseS: 0.12 } },
        bolt: null,
      }),
      mix(-16),
    ),
    // a pump: chk-chk
    [WEAPON_SOUND.KLICK_HAGELBOSSA]: {
      ...shotPatch(
        {
          ...touched(of(WeaponId.HAGELBOSSA), {
            bolt: {
              hz: 2400,
              q: 3,
              gates: [14],
              env: { delayS: 0.18, attackS: 0.001, holdS: 0.08, releaseS: 0.02 },
              depth: 0.35,
            },
          }),
          smear: { timeS: 0.011, feedback: 0.35, mix: 0.4 },
        },
        mix(-13),
      ),
    },
    // a revolver: a heavy hammer, and the cylinder ticking round
    [WEAPON_SOUND.KLICK_KNALLEN]: shotPatch(
      touched(of(WeaponId.KNALLEN), {
        hammer: { hz: 3200, q: 4, depth: 0.7 },
        thup: { drive: 0.4 },
        bolt: {
          hz: 4200,
          q: 6,
          gates: [],
          env: { delayS: 0.09, attackS: 0.001, holdS: 0.006, releaseS: 0.008 },
          depth: 0.2,
        },
      }),
      mix(-12),
    ),
    // a bolt action, klick-klack, and the forest's edge: it fires every 1.4 s
    [WEAPON_SOUND.KLICK_ALGSTUDSARE]: shotPatch(
      touched(alg, {
        thup: {
          hz: 480,
          comb: { timeS: 0.0045, feedback: 0.55, mix: 0.5 },
          drive: 0.5,
          echo: { timeS: 0.2, feedback: 0.15, mix: 0.15 },
        },
        crack: { depth: 0.6 },
        bolt: {
          hz: 2800,
          q: 4,
          gates: [9],
          env: { delayS: 0.35, attackS: 0.001, holdS: 0.11, releaseS: 0.008 },
          depth: 0.35,
        },
      }),
      mix(-11),
    ),
  };
}
const SPRING_LONG = { timeS: 0.004, feedback: 0.75, mix: 0.4 };

// ---------- take 5, cap: a cap gun's snap ----------
// A cap gun, the knallpulver every village child had: a paper cap goes off as a snap of a few bursts a few ms apart,
// as a clap is, a tear of paper above it, and the toy's plastic body under it. No tone and no air. Weight lowers the
// snap, fills the body and lets the room answer; speed brightens the paper's tear

/** A gun's cap take from its weight and speed alone. */
function capOf(w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets'>): Shot {
  const weight = weightOf(knockbackOf(w)),
    speed = speedOf(w.speedMs);
  return {
    layers: {
      // a square gate at 90 Hz opens it in bursts 11 ms apart: two in the hold, grains in the tail
      snap: {
        colour: NOISE.WHITE,
        filter: FILTER.BANDPASS,
        hz: 2200 * (1500 / 2200) ** weight,
        q: 1.2,
        gates: [90],
        env: { attackS: 0.001, holdS: 0.018, releaseS: 0.03 },
        depth: 0.9,
        echo: { timeS: 0.07, feedback: 0.2, mix: 0.05 + 0.15 * weight },
      },
      paper: {
        colour: NOISE.WHITE,
        filter: FILTER.HIGHPASS,
        hz: 6000,
        env: { attackS: 0.001, releaseS: 0.01 },
        depth: 0.2 + 0.3 * speed,
      },
      body: {
        colour: NOISE.PINK,
        filter: FILTER.BANDPASS,
        hz: 520 * 0.75 ** weight,
        q: 1,
        env: { attackS: 0.002, releaseS: 0.05 + 0.08 * weight },
        depth: 0.3 + 0.6 * weight,
      },
    },
    smear: w.pellets > 1 ? { timeS: 0.006, feedback: 0.3, mix: 0.4 } : undefined,
  };
}

function caps(): Record<string, Patch> {
  const of = (id: WeaponId) => capOf(weaponOf(id)),
    mix = (gainDb: number) => ({ ...POP_MIX, gainDb });
  const alg = of(WeaponId.ALGSTUDSARE);
  return {
    // a pea's cap: half a snap, no body
    [WEAPON_SOUND.CAP_ARTPUFFRA]: shotPatch(
      touched(of(WeaponId.ARTPUFFRA), { snap: { depth: 0.5 }, body: null }),
      mix(-19),
    ),
    [WEAPON_SOUND.CAP_GULDARTPUFFRA]: shotPatch(
      touched(of(WeaponId.GULDARTPUFFRA), { snap: { depth: 0.5, comb: BRASS }, body: null }),
      mix(-18),
    ),
    [WEAPON_SOUND.CAP_PICKADOLL]: shotPatch(of(WeaponId.PICKADOLL), mix(-15)),
    [WEAPON_SOUND.CAP_KPISTEN]: shotPatch(of(WeaponId.KPISTEN), mix(-16)),
    [WEAPON_SOUND.CAP_LUFTGEVAR]: shotPatch(touched(of(WeaponId.LUFTGEVAR), { snap: { comb: SPRING } }), mix(-17)),
    [WEAPON_SOUND.CAP_HAGELBOSSA]: shotPatch(of(WeaponId.HAGELBOSSA), mix(-13)),
    // the cap gun's magnum: a gritty snap and all of its body
    [WEAPON_SOUND.CAP_KNALLEN]: shotPatch(
      touched(of(WeaponId.KNALLEN), { snap: { drive: 0.4 }, body: { depth: 1 } }),
      mix(-12),
    ),
    [WEAPON_SOUND.CAP_ALGSTUDSARE]: shotPatch(
      touched(alg, { snap: { echo: { timeS: 0.17, feedback: 0.3, mix: 0.25 } } }),
      mix(-11),
    ),
  };
}

// ---------- take 6, slang: a slingshot cut from an inner tube ----------
// The slangbella every village child made: the rubber, not a gun. A tick as the shot leaves the pouch, a broad thwack
// as the band hits the wooden fork, and the band flapping out after it, broken by two gates. No pitch moves. Weight
// lowers the thwack and the flap and fills the body; speed sharpens the tick and opens the thwack

/** A gun's slang take from its weight and speed alone. */
function slangOf(w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets'>): Shot {
  const weight = weightOf(knockbackOf(w)),
    speed = speedOf(w.speedMs),
    flapHz = 45 + 25 * speed - 12 * weight;
  return {
    layers: {
      tick: {
        colour: NOISE.PINK,
        filter: FILTER.HIGHPASS,
        hz: 2800 + 1700 * speed,
        env: { attackS: 0.001, releaseS: 0.004 + 0.006 * speed },
        depth: 0.2 + 0.4 * speed,
      },
      // the comb is the fork's wood
      thwack: {
        colour: NOISE.PINK,
        filter: FILTER.BANDPASS,
        hz: 1400 * (700 / 1400) ** weight,
        q: 0.9,
        sweep: { hz: 1200 + 1800 * speed, attackS: 0.002, releaseS: 0.015 },
        comb: { timeS: 0.003 + 0.001 * weight, feedback: 0.35, mix: 0.3 },
        env: { attackS: 0.002, holdS: 0.004, releaseS: 0.03 + 0.03 * weight },
        depth: 0.9,
      },
      // the two gates stay under 92 Hz, the LFO's limit
      flap: {
        colour: NOISE.PINK,
        filter: FILTER.BANDPASS,
        hz: 900 * (500 / 900) ** weight,
        q: 1.1,
        gates: [flapHz, flapHz + 22],
        env: { delayS: 0.008, attackS: 0.003, releaseS: 0.05 + 0.07 * weight },
        depth: 0.45 + 0.2 * weight,
      },
      body: {
        colour: NOISE.PINK,
        filter: FILTER.BANDPASS,
        hz: 260,
        q: 1.1,
        env: { attackS: 0.002, releaseS: 0.04 + 0.08 * weight },
        depth: 0.15 + 0.75 * weight,
      },
    },
    // a handful of gravel
    smear: w.pellets > 1 ? { timeS: 0.008, feedback: 0.3, mix: 0.35 } : undefined,
  };
}

function slangs(): Record<string, Patch> {
  const of = (id: WeaponId) => slangOf(weaponOf(id)),
    mix = (gainDb: number) => ({ ...POP_MIX, gainDb });
  return {
    // a pea: no body, a lighter flap
    [WEAPON_SOUND.SLANG_ARTPUFFRA]: shotPatch(
      touched(of(WeaponId.ARTPUFFRA), { body: null, flap: { depth: 0.3 } }),
      mix(-19),
    ),
    [WEAPON_SOUND.SLANG_GULDARTPUFFRA]: shotPatch(
      touched(of(WeaponId.GULDARTPUFFRA), { body: null, flap: { depth: 0.3 }, tick: { comb: BRASS } }),
      mix(-18),
    ),
    [WEAPON_SOUND.SLANG_PICKADOLL]: shotPatch(of(WeaponId.PICKADOLL), mix(-15)),
    // its flap ends before the burst's next shot, 60 ms on
    [WEAPON_SOUND.SLANG_KPISTEN]: shotPatch(
      touched(of(WeaponId.KPISTEN), { flap: { env: { delayS: 0.008, attackS: 0.003, releaseS: 0.045 } } }),
      mix(-16),
    ),
    [WEAPON_SOUND.SLANG_LUFTGEVAR]: shotPatch(of(WeaponId.LUFTGEVAR), mix(-17)),
    [WEAPON_SOUND.SLANG_HAGELBOSSA]: shotPatch(of(WeaponId.HAGELBOSSA), mix(-13)),
    [WEAPON_SOUND.SLANG_KNALLEN]: shotPatch(
      touched(of(WeaponId.KNALLEN), { thwack: { drive: 0.4 }, body: { depth: 1 } }),
      mix(-12),
    ),
    [WEAPON_SOUND.SLANG_ALGSTUDSARE]: shotPatch(
      touched(of(WeaponId.ALGSTUDSARE), {
        thwack: { echo: { timeS: 0.17, feedback: 0.3, mix: 0.25 } },
        tick: { depth: 0.7 },
      }),
      mix(-11),
    ),
  };
}

// ---------- takes 2 to 6: paint landing as a wet slap ----------
// A small fall in a wide band, not a vowel; the paint's mass under it; a squish of grains after. Dans rises in noise,
// with no tone. A grenade's is a whoof, its chest and the drips falling back; take 2 adds a crack and grit

const SLAP: Record<string, NoiseLayer> = {
  slap: {
    colour: NOISE.PINK,
    filter: FILTER.BANDPASS,
    hz: 1400,
    q: 0.8,
    sweep: { hz: 600, attackS: 0.001, releaseS: 0.025 },
    env: { attackS: 0.001, holdS: 0.008, releaseS: 0.07 },
    depth: 1,
    hard: { from: 0.4 },
  },
  mass: {
    colour: NOISE.PINK,
    filter: FILTER.BANDPASS,
    hz: 260,
    q: 1,
    env: { attackS: 0.001, releaseS: 0.05 },
    depth: 0.4,
    hard: { from: 0.15 },
  },
  squish: {
    colour: NOISE.PINK,
    filter: FILTER.HIGHPASS,
    hz: 2500,
    gates: [37, 53],
    env: { delayS: 0.01, attackS: 0.002, releaseS: 0.06 },
    depth: 0.25,
  },
};
const FWIP: NoiseLayer = {
  colour: NOISE.PINK,
  filter: FILTER.BANDPASS,
  hz: 1200,
  q: 1.2,
  sweep: { hz: 1200, attackS: 0.06, releaseS: 0.02 },
  env: { delayS: 0.03, attackS: 0.02, releaseS: 0.04 },
  depth: 0.25,
};
const BURST_WET: Record<string, NoiseLayer> = {
  whoof: {
    colour: NOISE.PINK,
    filter: FILTER.LOWPASS,
    hz: 350,
    sweep: { hz: 1200, attackS: 0.002, releaseS: 0.06 },
    env: { attackS: 0.002, holdS: 0.02, releaseS: 0.3 },
    depth: 1,
  },
  chest: {
    colour: NOISE.PINK,
    filter: FILTER.BANDPASS,
    hz: 220,
    q: 1,
    env: { attackS: 0.002, releaseS: 0.2 },
    depth: 1,
  },
  drips: {
    colour: NOISE.PINK,
    filter: FILTER.BANDPASS,
    hz: 2600,
    q: 3,
    gates: [6, 11],
    env: { delayS: 0.15, attackS: 0.01, holdS: 0.05, releaseS: 0.5 },
    depth: 0.35,
  },
};
const BURST_REAL: Record<string, NoiseLayer> = {
  ...BURST_WET,
  whoof: { ...BURST_WET.whoof, drive: 0.3 },
  crack: {
    colour: NOISE.PINK,
    filter: FILTER.HIGHPASS,
    hz: 3000,
    env: { attackS: 0.001, releaseS: 0.002 },
    depth: 0.4,
  },
};

function slaps(): Record<string, Patch> {
  const of = (layers: Record<string, NoiseLayer>, mix: Mix) => shotPatch({ layers }, mix);
  return {
    [WEAPON_SOUND.SLAP_GEGGA]: of(SLAP, SPLAT_MIX),
    [WEAPON_SOUND.SLAP_DANS]: of({ ...SLAP, fwip: FWIP }, SPLAT_MIX),
    // the pellets smeared into one wet spatter, which the slap's cooldown would cut to a single slap
    [WEAPON_SOUND.SLAP_SPATTER]: shotPatch(
      {
        layers: { ...SLAP, squish: { ...SLAP.squish, depth: 0.4 } },
        smear: { timeS: 0.012, feedback: 0.45, mix: 0.5 },
      },
      SPLAT_MIX,
    ),
    // up to 33 a second: quieter, fewer, so the stream doesn't bury the world
    [WEAPON_SOUND.SLAP_STREAM]: of(SLAP, { ...SPLAT_MIX, gainDb: -23, maxVoices: 2, cooldownS: 0.09 }),
    [WEAPON_SOUND.BURST_GEGGA_REAL]: of(BURST_REAL, BURST_MIX),
    [WEAPON_SOUND.BURST_DANS_REAL]: of({ ...BURST_REAL, fwip: FWIP }, BURST_MIX),
    [WEAPON_SOUND.BURST_GEGGA_WHOOF]: of(BURST_WET, BURST_MIX),
    [WEAPON_SOUND.BURST_DANS_WHOOF]: of({ ...BURST_WET, fwip: FWIP }, BURST_MIX),
  };
}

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
/**
 * Every gun's shot, in every take, heard as far as its weight carries: a pea fades out by 50 m, the Älgstudsare
 * carries across Torget. Throws keep their own.
 */
function carried(sounds: Record<WeaponSoundId, Patch>): Record<WeaponSoundId, Patch> {
  const throws = new Set<WeaponSoundId | null>(Object.values(THROWS));
  for (const byWeapon of Object.values(SHOT_SOUND))
    for (const w of WEAPONS) {
      const id = byWeapon[w.id];
      if (!id || throws.has(id)) continue;
      const weight = weightOf(knockbackOf(w));
      sounds[id] = { ...sounds[id], mix: { ...sounds[id].mix, referenceM: 3 + 9 * weight, maxM: 50 + 150 * weight } };
    }
  return sounds;
}

export function weaponSounds() {
  return carried({
    ...pops(),
    [WEAPON_SOUND.THROW_GRANAT]: swoosh(450, 1300, 0.22),
    [WEAPON_SOUND.THROW_FOTANGLAR]: swoosh(700, 2000, 0.16),
    [WEAPON_SOUND.MINIGUN]: minigunLoop(GunTake.CORK),
    [WEAPON_SOUND.MINIGUN_REAL]: minigunLoop(GunTake.REAL),
    [WEAPON_SOUND.MINIGUN_WHOOF]: minigunLoop(GunTake.WHOOF),
    [WEAPON_SOUND.MINIGUN_KLICK]: minigunLoop(GunTake.KLICK),
    [WEAPON_SOUND.MINIGUN_CAP]: minigunLoop(GunTake.CAP),
    [WEAPON_SOUND.MINIGUN_SLANG]: minigunLoop(GunTake.SLANG),
    ...klicks(),
    ...caps(),
    ...slangs(),
    ...bangs(),
    ...whoofs(),
    ...slaps(),
    [WEAPON_SOUND.MINIGUN_OVERHEAT]: minigunOverheat(),
    [WEAPON_SOUND.SPLAT_GEGGA]: splat(GEGGA, SPLAT_MIX),
    [WEAPON_SOUND.SPLAT_DANS]: splat({ ...GEGGA, rise: true }, SPLAT_MIX),
    [WEAPON_SOUND.BURST_GEGGA]: splat(BURST, BURST_MIX),
    [WEAPON_SOUND.BURST_DANS]: splat({ ...BURST, rise: true }, BURST_MIX),
    ...Object.fromEntries(Object.entries(HARD).map(([id, member]) => [id, impact(member)])),
    [WEAPON_SOUND.HIT_MARK]: hitMark(false),
    [WEAPON_SOUND.HIT_MARK_HEAD]: hitMark(true),
  } as Record<WeaponSoundId, Patch>);
}

const THROWS = {
  [WeaponId.MINIGUN]: null,
  [WeaponId.GRANAT]: WEAPON_SOUND.THROW_GRANAT,
  [WeaponId.FOTANGLAR]: WEAPON_SOUND.THROW_FOTANGLAR,
} as const;

// Kaparen's own (?lab=kaparen): Tysta Tora (#1484) and Entrahaken (#1494) came after these families, and have no sounds yet (#1769)
const KAPARENS = {
  [WeaponId.TYSTA_TORA]: null,
  [WeaponId.ENTRAHAKEN]: null,
} as const;

/** Each gun's sound as it fires, by take; a throw's whoosh; null for the minigun, whose shots are its loop's rattle. */
export const SHOT_SOUND: Readonly<Record<GunTake, Readonly<Record<WeaponId, WeaponSoundId | null>>>> = {
  [GunTake.CORK]: {
    ...THROWS,
    ...KAPARENS,
    [WeaponId.ARTPUFFRA]: WEAPON_SOUND.POP_ARTPUFFRA,
    [WeaponId.PICKADOLL]: WEAPON_SOUND.POP_PICKADOLL,
    [WeaponId.KPISTEN]: WEAPON_SOUND.POP_KPISTEN,
    [WeaponId.HAGELBOSSA]: WEAPON_SOUND.POP_HAGELBOSSA,
    [WeaponId.GULDARTPUFFRA]: WEAPON_SOUND.POP_GULDARTPUFFRA,
    [WeaponId.KNALLEN]: WEAPON_SOUND.POP_KNALLEN,
    [WeaponId.LUFTGEVAR]: WEAPON_SOUND.POP_LUFTGEVAR,
    [WeaponId.ALGSTUDSARE]: WEAPON_SOUND.POP_ALGSTUDSARE,
  },
  [GunTake.REAL]: {
    ...THROWS,
    ...KAPARENS,
    [WeaponId.ARTPUFFRA]: WEAPON_SOUND.BANG_ARTPUFFRA,
    [WeaponId.PICKADOLL]: WEAPON_SOUND.BANG_PICKADOLL,
    [WeaponId.KPISTEN]: WEAPON_SOUND.BANG_KPISTEN,
    [WeaponId.HAGELBOSSA]: WEAPON_SOUND.BANG_HAGELBOSSA,
    [WeaponId.GULDARTPUFFRA]: WEAPON_SOUND.BANG_GULDARTPUFFRA,
    [WeaponId.KNALLEN]: WEAPON_SOUND.BANG_KNALLEN,
    [WeaponId.LUFTGEVAR]: WEAPON_SOUND.BANG_LUFTGEVAR,
    [WeaponId.ALGSTUDSARE]: WEAPON_SOUND.BANG_ALGSTUDSARE,
  },
  [GunTake.KLICK]: {
    ...THROWS,
    ...KAPARENS,
    [WeaponId.ARTPUFFRA]: WEAPON_SOUND.KLICK_ARTPUFFRA,
    [WeaponId.PICKADOLL]: WEAPON_SOUND.KLICK_PICKADOLL,
    [WeaponId.KPISTEN]: WEAPON_SOUND.KLICK_KPISTEN,
    [WeaponId.HAGELBOSSA]: WEAPON_SOUND.KLICK_HAGELBOSSA,
    [WeaponId.GULDARTPUFFRA]: WEAPON_SOUND.KLICK_GULDARTPUFFRA,
    [WeaponId.KNALLEN]: WEAPON_SOUND.KLICK_KNALLEN,
    [WeaponId.LUFTGEVAR]: WEAPON_SOUND.KLICK_LUFTGEVAR,
    [WeaponId.ALGSTUDSARE]: WEAPON_SOUND.KLICK_ALGSTUDSARE,
  },
  [GunTake.CAP]: {
    ...THROWS,
    ...KAPARENS,
    [WeaponId.ARTPUFFRA]: WEAPON_SOUND.CAP_ARTPUFFRA,
    [WeaponId.PICKADOLL]: WEAPON_SOUND.CAP_PICKADOLL,
    [WeaponId.KPISTEN]: WEAPON_SOUND.CAP_KPISTEN,
    [WeaponId.HAGELBOSSA]: WEAPON_SOUND.CAP_HAGELBOSSA,
    [WeaponId.GULDARTPUFFRA]: WEAPON_SOUND.CAP_GULDARTPUFFRA,
    [WeaponId.KNALLEN]: WEAPON_SOUND.CAP_KNALLEN,
    [WeaponId.LUFTGEVAR]: WEAPON_SOUND.CAP_LUFTGEVAR,
    [WeaponId.ALGSTUDSARE]: WEAPON_SOUND.CAP_ALGSTUDSARE,
  },
  [GunTake.SLANG]: {
    ...THROWS,
    ...KAPARENS,
    [WeaponId.ARTPUFFRA]: WEAPON_SOUND.SLANG_ARTPUFFRA,
    [WeaponId.PICKADOLL]: WEAPON_SOUND.SLANG_PICKADOLL,
    [WeaponId.KPISTEN]: WEAPON_SOUND.SLANG_KPISTEN,
    [WeaponId.HAGELBOSSA]: WEAPON_SOUND.SLANG_HAGELBOSSA,
    [WeaponId.GULDARTPUFFRA]: WEAPON_SOUND.SLANG_GULDARTPUFFRA,
    [WeaponId.KNALLEN]: WEAPON_SOUND.SLANG_KNALLEN,
    [WeaponId.LUFTGEVAR]: WEAPON_SOUND.SLANG_LUFTGEVAR,
    [WeaponId.ALGSTUDSARE]: WEAPON_SOUND.SLANG_ALGSTUDSARE,
  },
  [GunTake.WHOOF]: {
    ...THROWS,
    ...KAPARENS,
    [WeaponId.ARTPUFFRA]: WEAPON_SOUND.WHOOF_ARTPUFFRA,
    [WeaponId.PICKADOLL]: WEAPON_SOUND.WHOOF_PICKADOLL,
    [WeaponId.KPISTEN]: WEAPON_SOUND.WHOOF_KPISTEN,
    [WeaponId.HAGELBOSSA]: WEAPON_SOUND.WHOOF_HAGELBOSSA,
    [WeaponId.GULDARTPUFFRA]: WEAPON_SOUND.WHOOF_GULDARTPUFFRA,
    [WeaponId.KNALLEN]: WEAPON_SOUND.WHOOF_KNALLEN,
    [WeaponId.LUFTGEVAR]: WEAPON_SOUND.WHOOF_LUFTGEVAR,
    [WeaponId.ALGSTUDSARE]: WEAPON_SOUND.WHOOF_ALGSTUDSARE,
  },
};

/** The minigun's loop, by take. */
export const MINIGUN_SOUND: Readonly<Record<GunTake, WeaponSoundId>> = {
  [GunTake.CORK]: WEAPON_SOUND.MINIGUN,
  [GunTake.REAL]: WEAPON_SOUND.MINIGUN_REAL,
  [GunTake.WHOOF]: WEAPON_SOUND.MINIGUN_WHOOF,
  [GunTake.KLICK]: WEAPON_SOUND.MINIGUN_KLICK,
  [GunTake.CAP]: WEAPON_SOUND.MINIGUN_CAP,
  [GunTake.SLANG]: WEAPON_SOUND.MINIGUN_SLANG,
};

/** What a shot sounds like as it bounces and flies on; null for one that bounces silently. */
const BOUNCE_SOUND: Readonly<Partial<Record<WeaponId, WeaponSoundId>>> = {
  [WeaponId.GULDARTPUFFRA]: WEAPON_SOUND.PEA_TING,
  [WeaponId.GRANAT]: WEAPON_SOUND.CLINK,
};

/** What paint landing and a grenade going off sound like in one take. */
interface Paint {
  splat: Partial<Record<AmmoId, WeaponSoundId>>;
  burst: Partial<Record<AmmoId, WeaponSoundId>>;
}

/** Paint landing and a grenade going off, by take: takes 2 to 5 share the wet slap, and 3 to 5 the wet burst. */
const PAINT_SOUND: Readonly<Record<GunTake, Paint>> = {
  [GunTake.CORK]: {
    splat: { [AmmoId.GEGGA]: WEAPON_SOUND.SPLAT_GEGGA, [AmmoId.DANS]: WEAPON_SOUND.SPLAT_DANS },
    burst: {
      [AmmoId.GEGGA]: WEAPON_SOUND.BURST_GEGGA,
      [AmmoId.DANS]: WEAPON_SOUND.BURST_DANS,
      [AmmoId.PANG]: WEAPON_SOUND.BURST_PANG,
    },
  },
  [GunTake.REAL]: {
    splat: { [AmmoId.GEGGA]: WEAPON_SOUND.SLAP_GEGGA, [AmmoId.DANS]: WEAPON_SOUND.SLAP_DANS },
    burst: {
      [AmmoId.GEGGA]: WEAPON_SOUND.BURST_GEGGA_REAL,
      [AmmoId.DANS]: WEAPON_SOUND.BURST_DANS_REAL,
      [AmmoId.PANG]: WEAPON_SOUND.BURST_PANG,
    },
  },
  [GunTake.WHOOF]: {
    splat: { [AmmoId.GEGGA]: WEAPON_SOUND.SLAP_GEGGA, [AmmoId.DANS]: WEAPON_SOUND.SLAP_DANS },
    burst: {
      [AmmoId.GEGGA]: WEAPON_SOUND.BURST_GEGGA_WHOOF,
      [AmmoId.DANS]: WEAPON_SOUND.BURST_DANS_WHOOF,
      [AmmoId.PANG]: WEAPON_SOUND.BURST_PANG,
    },
  },
  [GunTake.KLICK]: {
    splat: { [AmmoId.GEGGA]: WEAPON_SOUND.SLAP_GEGGA, [AmmoId.DANS]: WEAPON_SOUND.SLAP_DANS },
    burst: {
      [AmmoId.GEGGA]: WEAPON_SOUND.BURST_GEGGA_WHOOF,
      [AmmoId.DANS]: WEAPON_SOUND.BURST_DANS_WHOOF,
      [AmmoId.PANG]: WEAPON_SOUND.BURST_PANG,
    },
  },
  [GunTake.SLANG]: {
    splat: { [AmmoId.GEGGA]: WEAPON_SOUND.SLAP_GEGGA, [AmmoId.DANS]: WEAPON_SOUND.SLAP_DANS },
    burst: {
      [AmmoId.GEGGA]: WEAPON_SOUND.BURST_GEGGA_WHOOF,
      [AmmoId.DANS]: WEAPON_SOUND.BURST_DANS_WHOOF,
      [AmmoId.PANG]: WEAPON_SOUND.BURST_PANG,
    },
  },
  [GunTake.CAP]: {
    splat: { [AmmoId.GEGGA]: WEAPON_SOUND.SLAP_GEGGA, [AmmoId.DANS]: WEAPON_SOUND.SLAP_DANS },
    burst: {
      [AmmoId.GEGGA]: WEAPON_SOUND.BURST_GEGGA_WHOOF,
      [AmmoId.DANS]: WEAPON_SOUND.BURST_DANS_WHOOF,
      [AmmoId.PANG]: WEAPON_SOUND.BURST_PANG,
    },
  },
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
  take: GunTake = GunTake.CORK,
): WeaponSoundId | null {
  const paint = PAINT_SOUND[take];
  if (wentOff) return paint.burst[ammo] ?? null;
  if (bounced) return BOUNCE_SOUND[weapon] ?? null;
  switch (ammo) {
    case AmmoId.GEGGA:
    case AmmoId.DANS:
      // the slap takes give many landings at once their own: one spatter for a shotgun's pellets, a quiet stream for
      // the minigun
      if (take !== GunTake.CORK && weapon === WeaponId.MINIGUN) return WEAPON_SOUND.SLAP_STREAM;
      if (take !== GunTake.CORK && weaponOf(weapon).pellets > 1) return WEAPON_SOUND.SLAP_SPATTER;
      return paint.splat[ammo] ?? null;
    case AmmoId.FOTANGLAR:
      return WEAPON_SOUND.SPIKES;
    case AmmoId.PANG:
      return kind === HitKind.PERSON ? null : kind === HitKind.CAR ? WEAPON_SOUND.PANG_DENT : WEAPON_SOUND.PANG_SCUFF;
  }
  return null;
}
