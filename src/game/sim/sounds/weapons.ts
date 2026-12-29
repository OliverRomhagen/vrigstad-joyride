// The weapons' sounds (#512), first drafts to be tuned by ear. Every gun is a village-built
// slangbella, a slingshot cut from an inner tube: what you hear is the rubber, not a gun; what lands is wet and silly;
// the minigun is bands let go one after another. Families (docs/plans/audio.md, "Sound families"), each with a source
// of its own, so a player hears who did it before what:
// - shots: your shot leaving the gun. The pouch's tick, the band's thwack on the wooden fork and its flap after; weight
//   lowers and fills it, speed sharpens it
// - throws: a throw leaving the hand. A band of air sweeping up, no tone, so never heard as a gun
// - the minigun: one loop, the barrels' grind and a rattle that is its shots, a sizzle as it heats; and the clunk as
//   it overheats
// - slaps: paint landing. A small wet fall in a wide band, no tone; dans adds a rising fwip
// - hard on hard (pang, a grenade's clink, the golden pea's ting, fotanglar): members of the impacts' family
//   (impacts.ts), built with its recipe
// - the aim: an arena bot drawing his band at you, a creak that climbs as the rubber stretches: his warning, heard
//   from where he stands (#2420)
// - hit marks: a shot that counts. Two pure tones a fifth apart, no noise, no bend, so never a menu press
// Shaped from the audio director's notes on #512, and picked by ear from six drafts. Plain data.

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

/** The weapons' sounds by the id people type (`sound play slang-pickadoll`), spread into the library's SOUND. */
export const WEAPON_SOUND = {
  SLANG_ARTPUFFRA: 'slang-artpuffra',
  SLANG_PICKADOLL: 'slang-pickadoll',
  BOT_AIM: 'bot-aim',
  SLANG_KPISTEN: 'slang-kpisten',
  SLANG_HAGELBOSSA: 'slang-hagelbossa',
  SLANG_GULDARTPUFFRA: 'slang-guldartpuffra',
  SLANG_LUFTGEVAR: 'slang-luftgevar',
  SLANG_ALGSTUDSARE: 'slang-algstudsare',
  /** an RC toy's gegga gun (lab rc): a small, light shot */
  SLANG_TOY: 'slang-toy',
  /** an RC helicopter's missile leaving its pod, and its motor burning as it flies, a straight rocket's and a homing one's */
  MISSILE_LAUNCH: 'missile-launch',
  MISSILE_ROCKET: 'missile-rocket',
  MISSILE_HOMING: 'missile-homing',
  THROW_GRANAT: 'throw-granat',
  THROW_FOTANGLAR: 'throw-fotanglar',
  /** the minigun's barrels: a loop while they turn or it cools */
  MINIGUN_SLANG: 'minigun-slang',
  /** the minigun overheating: a clunk and a hiss */
  MINIGUN_OVERHEAT: 'minigun-overheat',
  /** paint landing as a wet slap, no tone */
  SLAP_GEGGA: 'slap-gegga',
  SLAP_DANS: 'slap-dans',
  /** a shotgun's pellets landing together, and the minigun's stream of them */
  SLAP_SPATTER: 'slap-spatter',
  SLAP_STREAM: 'slap-stream',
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
  /** the golden pea locking onto a new target off a bounce: a glint over its ting, so it reads as the same pea */
  PEA_RELOCK: 'pea-relock',
  /** fotanglar landing, all of a throw's as one rattle */
  SPIKES: 'spikes',
  /** a bass box's paint shots (lab crews), played on its music's grid: a closed and an open hi-hat tick on the 16ths,
   * and the pomp of the big shot on each kick */
  PAINT_TICK: 'paint-tick',
  PAINT_TICK_OPEN: 'paint-tick-open',
  PAINT_POMP: 'paint-pomp',
  HIT_MARK: 'hit-mark',
  HIT_MARK_HEAD: 'hit-mark-head',
  /** an RC plane hit by another player's toy gun (lab rc): pang ticking off its shell, paint slapping on it */
  TOY_TICK: 'toy-tick',
  TOY_SLAP_GEGGA: 'toy-slap-gegga',
  TOY_SLAP_DANS: 'toy-slap-dans',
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
   * A layer of filtered noise, every shot and slap is made of: through its filter (swept by an envelope when `sweep`),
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

const SHOT_MIX: Mix = {
  bus: BUS.EFFECTS,
  gainDb: -15,
  positional: true,
  referenceM: 4,
  maxM: 80,
  maxVoices: 2,
  // well under a burst's gap (BURST_GAP_S, 0.06 s): the audio clock moves in steps, and a shot asked for inside the
  // cooldown is dropped, so at 0.05 a frame's jitter silenced some of the Kpisten's burst
  cooldownS: 0.02,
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
  return b.patch(false, { ...SHOT_MIX, gainDb: -20 });
}

// ---------- the minigun ----------

// One loop, never a voice a shot: the grind of the barrels as they turn, a rattle gated at the rate it fires (its
// shots), and a sizzle as it heats, near silent until it is nearly hot
/** What the minigun's rattle is made of, the shots its gate lets through: bands let go one after another, the thwack
 * and the shot's tick. */
const RATTLE_SOURCES: readonly { filter: FilterType; hz: number; q?: number; level: number }[] = [
  { filter: FILTER.BANDPASS, hz: 900, q: 1.1, level: 1 },
  { filter: FILTER.HIGHPASS, hz: 3500, level: 0.35 },
];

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
  const source = b.add('rattle-source', { kind: KIND.GAIN, gain: 1 });
  RATTLE_SOURCES.forEach((r, k) => {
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
    depth: 0.12 * RATTLE_SOURCES[0].hz,
  });
  b.wire('rattle-wobble', 'rattle-band-0', KNOB.CUTOFF_HZ);
  b.gate('rattle-gate', source, 8.3);
  spin('rattle-rate', 'rattle-gate-lfo', KNOB.RATE_HZ, 8.3, 33);
  // a second gate at twice the rate narrows each opening to a quarter: "chk", not a buzz at full speed
  const gated = b.gate('rattle-pulse', 'rattle-gate', 16.6);
  spin('rattle-pulse-rate', 'rattle-pulse-lfo', KNOB.RATE_HZ, 16.6, 66);
  b.add('rattle', { kind: KIND.GAIN, gain: 0 });
  b.wire(gated, 'rattle');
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
  return b.patch(true, { ...SHOT_MIX, gainDb: -14, maxVoices: 1, cooldownS: 0 });
}

// overheating: a clunk, and the heat let out in a hiss
function minigunOverheat(): Patch {
  const b = new Builder();
  b.band('clunk-band', NOISE.PINK, FILTER.BANDPASS, 260, 1);
  b.layer('clunk', 'clunk-band', { attackS: 0.002, holdS: 0.01, releaseS: 0.06 }, 1, OUT);
  b.band('hiss-band', NOISE.WHITE, FILTER.BANDPASS, 4000, 0.7);
  b.layer('hiss', 'hiss-band', { delayS: 0.03, attackS: 0.01, releaseS: 0.45 }, 0.5, OUT);
  return b.patch(false, { ...SHOT_MIX, gainDb: -12, maxVoices: 1, cooldownS: 0.5 });
}

const SLAP_MIX: Mix = {
  bus: BUS.EFFECTS,
  gainDb: -17,
  positional: true,
  referenceM: 5,
  maxM: 60,
  maxVoices: 3,
  cooldownS: 0.06,
  priority: PRIORITY.WORLD,
};
const BURST_MIX: Mix = {
  ...SLAP_MIX,
  gainDb: -9,
  referenceM: 12,
  maxM: 150,
  maxVoices: 1,
  cooldownS: 0.3,
  priority: PRIORITY.OWN_ACTION,
};

// ---------- hard on hard: the impacts' family ----------

const HARD_MIX: Mix = { ...SLAP_MIX, gainDb: -18, maxVoices: 2 };
/** a member with no thud of its own still names one, as the recipe needs it: this quiet, it isn't heard */
const NO_THUD = { hz: 300, q: 1, colour: NOISE.PINK, releaseS: 0.02, depth: { from: 0, to: 0.01 } } as const;

/**
 * A hit on an RC plane, from the toy guns: small, and one sound for each batch of hits, as a stream lands. Heard from
 * where the plane is, on whichever side: your plane hit, or the plane your guns hit
 */
const TOY_HIT_MIX: Mix = { ...SLAP_MIX, gainDb: -22, referenceM: 2, maxM: 60, maxVoices: 1, cooldownS: 0.08 };

const HARD: Record<
  | typeof WEAPON_SOUND.TOY_TICK
  | typeof WEAPON_SOUND.PANG_SCUFF
  | typeof WEAPON_SOUND.PANG_DENT
  | typeof WEAPON_SOUND.CLINK
  | typeof WEAPON_SOUND.PEA_TING
  | typeof WEAPON_SOUND.PEA_RELOCK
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
  // the golden pea finding a new mark off a bounce: a quieter glint a fifth over its ting, ringing a little longer and
  // bending up, laid over the ting it bounced with
  [WEAPON_SOUND.PEA_RELOCK]: {
    thud: NO_THUD,
    clang: {
      tones: [
        { wave: WAVE.SINE, hz: 2850, releaseS: 0.12, depth: 0.25 },
        { wave: WAVE.SINE, hz: 3800, releaseS: 0.06, depth: 0.1 },
      ],
      bendHz: 120,
      level: { from: 0.5, to: 1 },
    },
    mix: { ...HARD_MIX, gainDb: -26, referenceM: 4, maxM: 40, maxVoices: 2, cooldownS: 0.03 },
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
  // pang off an RC plane's shell: a bright tick of hollow plastic, 15 ms, no thud and no ring. Not the hit mark, two
  // pure tones a fifth apart: noise, and higher than them
  [WEAPON_SOUND.TOY_TICK]: {
    thud: NO_THUD,
    crunch: { loHz: 3000, hiHz: 4200, q: 1.2, drive: 0, depth: { from: 0.2, to: 0.5 }, releaseS: 0.015 },
    // 4 dB over the slaps, and wider than a tick needs: a narrow 15 ms tick measured 12 dB under a slap, and under the
    // plane's own air at 2 to 6 kHz
    mix: { ...TOY_HIT_MIX, gainDb: -18 },
  },
  // a grenade of pang: a deep thump and the dirt falling back
  [WEAPON_SOUND.BURST_PANG]: {
    thud: { hz: 120, q: 1, colour: NOISE.BROWN, releaseS: 0.25, depth: { from: 0.8, to: 1.4 } },
    chest: { hz: 220, depth: { from: 0.6, to: 1.2 } },
    debris: { depth: { from: 0.1, to: 0.3 } },
    mix: BURST_MIX,
  },
};

// ---------- shots: a slingshot cut from an inner tube ----------
// The slangbella every village child made: the rubber, not a gun. A tick as the shot leaves the pouch, a broad thwack
// as the band hits the wooden fork, and the band flapping out after it, broken by two gates. No pitch moves. Weight
// lowers the thwack and the flap and fills the body; speed sharpens the tick and opens the thwack

/** One gun's shot, or one landing: its layers, each left out where it has none. */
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

/** The same shot with some of its layers changed, added (a whole layer) or left out (null). */
function touched(shot: Shot, own: Record<string, Partial<NoiseLayer> | null>): Shot {
  const layers: Record<string, NoiseLayer> = {};
  for (const [name, layer] of Object.entries(shot.layers))
    if (own[name] !== null) layers[name] = { ...layer, ...own[name] };
  for (const [name, layer] of Object.entries(own)) if (layer && !shot.layers[name]) layers[name] = layer as NoiseLayer;
  return { ...shot, layers };
}

// the pea rattling in a brass tube
const BRASS = { timeS: 0.003, feedback: 0.5, mix: 0.25 };

/** A gun's shot from its weight and speed alone. */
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
    mix = (gainDb: number) => ({ ...SHOT_MIX, gainDb });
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
    // an RC toy's gun: the lightest band there is, cut small. Only the pouch's tick, high, and a short bright thwack: no
    // flap and no body, as nothing in it is big enough to carry them. Quiet: a toy, not the
    // Ärtpuffran (which keeps its flap, a third lower)
    [WEAPON_SOUND.SLANG_TOY]: shotPatch(
      touched(of(WeaponId.ARTPUFFRA), {
        tick: { hz: 5000 },
        thwack: { hz: 2400, env: { attackS: 0.002, holdS: 0.004, releaseS: 0.02 } },
        flap: null,
        body: null,
      }),
      // full level to 6 m: the plane flies its guns that far from the hand at least, and from 1.5 m they were lost
      { ...SHOT_MIX, gainDb: -24, referenceM: 6, maxM: 40, cooldownS: 0.06 },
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

// ---------- the aim: a band drawn at you ----------

// The rubber creaking as it is stretched: grains of noise through a band that climbs. No tone, so never a hit mark, and
// noise is what an ear places best. Over within the shortest aim a pickadoll gives (arena.ts, BOT_AIM_S), so it is
// heard before the shot. Over the world's sounds in a full voice budget; the warning tier is the siren's
function botAim(): Patch {
  const b = new Builder();
  b.noiseLayer(
    'creak',
    {
      colour: NOISE.PINK,
      filter: FILTER.BANDPASS,
      hz: 700,
      q: 3,
      sweep: { hz: 1300, attackS: 0.22, releaseS: 0.05 },
      gates: [31],
      env: { attackS: 0.03, holdS: 0.16, releaseS: 0.06 },
      depth: 1,
    },
    OUT,
  );
  b.vary('creak-band', KNOB.CUTOFF_HZ, 0.08);
  return b.patch(false, {
    bus: BUS.EFFECTS,
    gainDb: -10,
    positional: true,
    // full level as far as a bot usually stands, so one across the grounds is still heard over your own shots
    referenceM: 14,
    maxM: 80,
    maxVoices: 1,
    cooldownS: 0.2,
    priority: PRIORITY.OWN_ACTION,
  });
}

// ---------- missiles: an RC helicopter's (lab rc) ----------
// A model rocket's motor: a hiss, no tone and no grit, that flutters as it burns unevenly. One loop a missile, carried
// with it while its motor burns, and let go quickly as it burns out; a one-shot as it leaves the pod, the motor
// catching. Not the minigun's sizzle, which is white noise above 6 kHz and only as it heats; not a throw's swoosh,
// which sweeps up through a band: this holds still, but for the Doppler, as it comes or goes

/** the burn's floor (Hz), and how far Doppler moves it: ×2^(±0.2) is the ±240 cents GAME_INPUT.APPROACH spans */
const BURN_HZ = 2500,
  HOMING_BURN_HZ = 1800,
  BURN_DOPPLER = 2 ** (240 / 1200);
/**
 * the burn's top (Hz): pink noise left open above its floor puts its weight over 6 kHz, where the minigun's sizzle is;
 * closed here, it is a roar in 2 to 6 kHz instead
 */
const BURN_TOP_HZ = 6500;
/** how fast the burn flutters (Hz), and how deep: a homing missile's motor burns longer, and steadier */
const FLUTTER_HZ = 23,
  FLUTTER = 0.15,
  HOMING_FLUTTER = 0.08;
/** a homing missile's motor is smaller, so it burns longer: quieter (dB) */
const HOMING_DB = -5;

const MISSILE_MIX: Mix = {
  bus: BUS.EFFECTS,
  gainDb: -20,
  positional: true,
  referenceM: 2,
  maxM: 80,
  // a pod fires every half second and a rocket burns 1.2 s: up to three in the air, the oldest's hiss going for a third.
  // On the lowest tier: a phone has eight voices, and a loop is never taken for a one-shot of its own tier or one
  // below, so on any higher one the burns with the helicopter's rotor would refuse its guns, launches, hits (world)
  // and crashes. A hiss lost to a shot is heard as its burning out early
  maxVoices: 2,
  cooldownS: 0,
  priority: PRIORITY.AMBIENT,
};

function missileBurn(isHoming: boolean): Patch {
  const b = new Builder(),
    hz = isHoming ? HOMING_BURN_HZ : BURN_HZ;
  b.band('burn-band', NOISE.PINK, FILTER.HIGHPASS, hz);
  b.add('burn-approach', {
    kind: KIND.INPUT,
    input: GAME_INPUT.APPROACH,
    toMin: hz / BURN_DOPPLER,
    toMax: hz * BURN_DOPPLER,
    curve: CURVE.EXPONENTIAL,
    smoothS: 0.12,
  });
  b.wire('burn-approach', 'burn-band', KNOB.CUTOFF_HZ);
  b.chain('burn-top', { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: BURN_TOP_HZ, q: 0.71 }, 'burn-band');
  b.add('flutter', { kind: KIND.GAIN, gain: 1 });
  b.add('flutter-lfo', {
    kind: KIND.LFO,
    wave: WAVE.SINE,
    rateHz: FLUTTER_HZ,
    depth: isHoming ? HOMING_FLUTTER : FLUTTER,
  });
  b.wire('burn-top', 'flutter');
  b.wire('flutter-lfo', 'flutter', KNOB.GAIN);
  // as it leaves, the loop fades in under the launch's one-shot; it burns out in a few hundredths of a second
  b.layer('burn', 'flutter', { attackS: 0.01, releaseS: 0.08 }, 0.6, OUT);
  b.vary('flutter-lfo', KNOB.RATE_HZ, 0.15);
  return b.patch(true, isHoming ? { ...MISSILE_MIX, gainDb: MISSILE_MIX.gainDb + HOMING_DB } : MISSILE_MIX);
}

// The motor catching as it leaves the pod: a short low-mid whump of noise, and the hiss starting hard over it
function missileLaunch(): Patch {
  const b = new Builder();
  b.band('whump-band', NOISE.PINK, FILTER.BANDPASS, 900, 1);
  b.layer('whump', 'whump-band', { attackS: 0.001, releaseS: 0.12 }, 1, OUT);
  b.band('catch-band', NOISE.PINK, FILTER.HIGHPASS, BURN_HZ);
  b.layer('catch', 'catch-band', { attackS: 0.001, holdS: 0.01, releaseS: 0.06 }, 0.5, OUT);
  b.vary('whump-band', KNOB.CUTOFF_HZ, 0.1);
  b.vary('whump-amp', KNOB.DEPTH, 0.1);
  return b.patch(false, { ...MISSILE_MIX, maxVoices: 2, cooldownS: 0.05, priority: PRIORITY.OWN_ACTION });
}

/** Each missile's motor as it burns, by whether it homes. */
export const missileSound = (isHoming: boolean): WeaponSoundId =>
  isHoming ? WEAPON_SOUND.MISSILE_HOMING : WEAPON_SOUND.MISSILE_ROCKET;

// ---------- slaps: paint landing ----------
// A small fall in a wide band, not a vowel; the paint's mass under it; a squish of grains after. Dans rises in noise,
// with no tone. A grenade's is a low puff, its chest and the drips falling back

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
  puff: {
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

function slaps(): Record<string, Patch> {
  const of = (layers: Record<string, NoiseLayer>, mix: Mix) => shotPatch({ layers }, mix);
  return {
    [WEAPON_SOUND.SLAP_GEGGA]: of(SLAP, SLAP_MIX),
    [WEAPON_SOUND.SLAP_DANS]: of({ ...SLAP, fwip: FWIP }, SLAP_MIX),
    // the same slaps on an RC plane, smaller: played at a light hit's hardness (TOY_HIT_IMPACT), and quieter
    [WEAPON_SOUND.TOY_SLAP_GEGGA]: of(SLAP, TOY_HIT_MIX),
    [WEAPON_SOUND.TOY_SLAP_DANS]: of({ ...SLAP, fwip: FWIP }, TOY_HIT_MIX),
    // the pellets smeared into one wet spatter, which the slap's cooldown would cut to a single slap
    [WEAPON_SOUND.SLAP_SPATTER]: shotPatch(
      {
        layers: { ...SLAP, squish: { ...SLAP.squish, depth: 0.4 } },
        smear: { timeS: 0.012, feedback: 0.45, mix: 0.5 },
      },
      SLAP_MIX,
    ),
    // up to 33 a second: quieter, fewer, so the stream doesn't bury the world
    [WEAPON_SOUND.SLAP_STREAM]: of(SLAP, { ...SLAP_MIX, gainDb: -23, maxVoices: 2, cooldownS: 0.09 }),
    [WEAPON_SOUND.BURST_GEGGA]: of(BURST_WET, BURST_MIX),
    [WEAPON_SOUND.BURST_DANS]: of({ ...BURST_WET, fwip: FWIP }, BURST_MIX),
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

// ---------- the bass box's shots ----------

// A family of its own, whose source is the speaker cone, not a gun: no shaper, no comb, a sine pomp and a noise hat,
// played on the box's music's grid (lab crews). The tick is noise above 7 kHz, where the music has almost nothing
// (placed-music.ts's low-pass near the box), so it sits low and still reads; quiet, short and the lowest tier, so a
// voice is never taken for it. The pomp is a tom, not a second kick drum: its boom at A3 (in the loop's Am, F and G),
// above the box kick's sine, so arriving a few ms behind the music it reads as the kick's crack, not a flam
const PAINT_TICK: Record<string, NoiseLayer> = {
  hat: { colour: NOISE.WHITE, filter: FILTER.HIGHPASS, hz: 7000, env: { attackS: 0.001, releaseS: 0.02 }, depth: 0.5 },
  spit: {
    colour: NOISE.PINK,
    filter: FILTER.BANDPASS,
    hz: 2400,
    q: 1.4,
    env: { attackS: 0.001, releaseS: 0.012 },
    depth: 0.3,
  },
};
const PAINT_TICK_MIX: Mix = {
  bus: BUS.EFFECTS,
  gainDb: -26,
  positional: true,
  referenceM: 3,
  maxM: 40,
  maxVoices: 2,
  cooldownS: 0.04,
  priority: PRIORITY.AMBIENT,
};

function paintPomp(): Patch {
  const b = new Builder();
  const sum = b.add('sum', { kind: KIND.GAIN, gain: 1 });
  b.noiseLayer(
    'snap',
    { colour: NOISE.PINK, filter: FILTER.HIGHPASS, hz: 3500, env: { attackS: 0.001, releaseS: 0.01 }, depth: 0.3 },
    sum,
  );
  b.noiseLayer(
    'thwack',
    {
      colour: NOISE.PINK,
      filter: FILTER.BANDPASS,
      hz: 1000,
      q: 0.9,
      sweep: { hz: 1500, attackS: 0.002, releaseS: 0.015 },
      env: { attackS: 0.002, holdS: 0.004, releaseS: 0.045 },
      depth: 0.7,
    },
    sum,
  );
  // the drum's weight is noise, a skin, not a note: a tone held over the loop's bars reads as a boop
  b.noiseLayer(
    'skin',
    {
      colour: NOISE.PINK,
      filter: FILTER.BANDPASS,
      hz: 210,
      q: 1.1,
      env: { attackS: 0.002, holdS: 0.008, releaseS: 0.09 },
      depth: 1,
    },
    sum,
  );
  b.tone('pomp', WAVE.SINE, 220, 27, 0.03); // two semitones up, falling to A3: a hint of pitch under the skin
  b.layer('pomp', 'pomp', { attackS: 0.002, releaseS: 0.05 }, 0.4, sum);
  // its tone never varies, so it stays in key: only the noise's colour and every level
  for (const n of ['snap', 'thwack', 'skin']) {
    b.vary(`${n}-band`, KNOB.CUTOFF_HZ, 0.07, SHOT_PITCH);
    b.vary(`${n}-amp`, KNOB.DEPTH, 0.1);
  }
  b.vary('pomp-amp', KNOB.DEPTH, 0.1);
  b.wire(sum, OUT);
  // measured (pnpm run sound:measure), at the box, where its music plays whole: the pomp's 150–500 Hz about 2 dB under
  // the box kick's there (−32 dB), its snap and thwack well over the music at 2–6 kHz, where the piece is quiet; 12 dB
  // under the music overall. The tick is 14 dB under the pomp, but 12 dB over the music above 6 kHz
  return b.patch(false, {
    bus: BUS.EFFECTS,
    gainDb: -11,
    positional: true,
    referenceM: 6,
    maxM: 120,
    maxVoices: 1,
    cooldownS: 0.25,
    priority: PRIORITY.OWN_ACTION,
  });
}

function paintShots(): Record<string, Patch> {
  return {
    [WEAPON_SOUND.PAINT_TICK]: shotPatch({ layers: PAINT_TICK }, PAINT_TICK_MIX),
    [WEAPON_SOUND.PAINT_TICK_OPEN]: shotPatch(
      touched({ layers: PAINT_TICK }, { hat: { env: { attackS: 0.001, releaseS: 0.07 }, depth: 0.6 } }),
      PAINT_TICK_MIX,
    ),
    [WEAPON_SOUND.PAINT_POMP]: paintPomp(),
  };
}

// ---------- the sounds ----------

/**
 * Every gun's shot heard as far as its weight carries: a pea fades out by 50 m, the Älgstudsare carries across Torget.
 * Throws keep their own.
 */
function carried(sounds: Record<WeaponSoundId, Patch>): Record<WeaponSoundId, Patch> {
  const throws = new Set<WeaponSoundId | null>(Object.values(THROWS));
  for (const w of WEAPONS) {
    const id = SHOT_SOUND[w.id];
    if (!id || throws.has(id)) continue;
    const weight = weightOf(knockbackOf(w));
    sounds[id] = { ...sounds[id], mix: { ...sounds[id].mix, referenceM: 3 + 9 * weight, maxM: 50 + 150 * weight } };
  }
  return sounds;
}

/** Every weapon sound's patch, by id. */
export function weaponSounds() {
  return carried({
    ...slangs(),
    [WEAPON_SOUND.THROW_GRANAT]: swoosh(450, 1300, 0.22),
    [WEAPON_SOUND.THROW_FOTANGLAR]: swoosh(700, 2000, 0.16),
    [WEAPON_SOUND.MINIGUN_SLANG]: minigunLoop(),
    [WEAPON_SOUND.MINIGUN_OVERHEAT]: minigunOverheat(),
    [WEAPON_SOUND.MISSILE_LAUNCH]: missileLaunch(),
    [WEAPON_SOUND.MISSILE_ROCKET]: missileBurn(false),
    [WEAPON_SOUND.MISSILE_HOMING]: missileBurn(true),
    ...slaps(),
    ...paintShots(),
    ...Object.fromEntries(Object.entries(HARD).map(([id, member]) => [id, impact(member)])),
    [WEAPON_SOUND.HIT_MARK]: hitMark(false),
    [WEAPON_SOUND.HIT_MARK_HEAD]: hitMark(true),
    [WEAPON_SOUND.BOT_AIM]: botAim(),
  } as Record<WeaponSoundId, Patch>);
}

const THROWS = {
  [WeaponId.MINIGUN]: null,
  [WeaponId.GRANAT]: WEAPON_SOUND.THROW_GRANAT,
  [WeaponId.FOTANGLAR]: WEAPON_SOUND.THROW_FOTANGLAR,
} as const;

// Kaparen's own (?character=kaparen): Tysta Tora (#1484) and Entrahaken (#1494) came after these families, and have no sounds yet (#1769)
const KAPARENS = {
  [WeaponId.TYSTA_TORA]: null,
  [WeaponId.ENTRAHAKEN]: null,
} as const;

/** Each gun's sound as it fires; a throw's whoosh; null for the minigun, whose shots are its loop's rattle. */
export const SHOT_SOUND: Readonly<Record<WeaponId, WeaponSoundId | null>> = {
  ...THROWS,
  ...KAPARENS,
  [WeaponId.ARTPUFFRA]: WEAPON_SOUND.SLANG_ARTPUFFRA,
  [WeaponId.PICKADOLL]: WEAPON_SOUND.SLANG_PICKADOLL,
  [WeaponId.KPISTEN]: WEAPON_SOUND.SLANG_KPISTEN,
  [WeaponId.REPAN]: WEAPON_SOUND.SLANG_KPISTEN, // Kpisten's crack until it has a sound of its own
  [WeaponId.HAGELBOSSA]: WEAPON_SOUND.SLANG_HAGELBOSSA,
  [WeaponId.GULDARTPUFFRA]: WEAPON_SOUND.SLANG_GULDARTPUFFRA,
  [WeaponId.LUFTGEVAR]: WEAPON_SOUND.SLANG_LUFTGEVAR,
  [WeaponId.ALGSTUDSARE]: WEAPON_SOUND.SLANG_ALGSTUDSARE,
};

/** The minigun's loop. */
export const MINIGUN_SOUND: WeaponSoundId = WEAPON_SOUND.MINIGUN_SLANG;

/** What a shot sounds like as it bounces and flies on; null for one that bounces silently. */
const BOUNCE_SOUND: Readonly<Partial<Record<WeaponId, WeaponSoundId>>> = {
  [WeaponId.GULDARTPUFFRA]: WEAPON_SOUND.PEA_TING,
  [WeaponId.GRANAT]: WEAPON_SOUND.CLINK,
};

/** Paint landing, by its ammo. */
const SLAP_SOUND: Readonly<Partial<Record<AmmoId, WeaponSoundId>>> = {
  [AmmoId.GEGGA]: WEAPON_SOUND.SLAP_GEGGA,
  [AmmoId.DANS]: WEAPON_SOUND.SLAP_DANS,
};
/** A grenade going off, by its ammo. */
const BURST_SOUND: Readonly<Partial<Record<AmmoId, WeaponSoundId>>> = {
  [AmmoId.GEGGA]: WEAPON_SOUND.BURST_GEGGA,
  [AmmoId.DANS]: WEAPON_SOUND.BURST_DANS,
  [AmmoId.PANG]: WEAPON_SOUND.BURST_PANG,
};

/** How hard a toy gun's hit on an RC plane lands, as GAME_INPUT.IMPACT gives it: a pea's, light. */
export const TOY_HIT_IMPACT = 0.2;

/** What a hit on an RC plane by a toy gun loaded with `ammo` sounds like: pang ticks off it, paint slaps on it. */
export const toyHitSound = (ammo: AmmoId): WeaponSoundId =>
  ammo === AmmoId.DANS
    ? WEAPON_SOUND.TOY_SLAP_DANS
    : ammo === AmmoId.GEGGA
      ? WEAPON_SOUND.TOY_SLAP_GEGGA
      : WEAPON_SOUND.TOY_TICK;

/** A flare's shot shattering where it lands (lab crews): its shards as one wet spatter. */
export const SHATTER_SOUND: WeaponSoundId = WEAPON_SOUND.SLAP_SPATTER;

/**
 * What a shot of `weapon`'s loaded with `ammo` sounds like as it meets `kind`: a bounce when it flies on, a burst when
 * it goes off, else its ammo landing; `isStream` for one of a stream's many, which lands as the minigun's do. Null for
 * none, and for pang on a person: that is the impacts' knock-down, which the caller plays, as a car's does.
 */
export function landSound(
  weapon: WeaponId,
  ammo: AmmoId,
  kind: HitKind,
  bounced: boolean,
  wentOff: boolean,
  isStream = false,
): WeaponSoundId | null {
  if (wentOff) return BURST_SOUND[ammo] ?? null;
  if (bounced) return BOUNCE_SOUND[weapon] ?? null;
  switch (ammo) {
    case AmmoId.GEGGA:
    case AmmoId.DANS:
      // many landings at once get their own: one spatter for a shotgun's pellets, a quiet stream for the minigun
      if (weapon === WeaponId.MINIGUN || isStream) return WEAPON_SOUND.SLAP_STREAM;
      if (weaponOf(weapon).pellets > 1) return WEAPON_SOUND.SLAP_SPATTER;
      return SLAP_SOUND[ammo] ?? null;
    case AmmoId.FOTANGLAR:
      return WEAPON_SOUND.SPIKES;
    case AmmoId.PANG:
      return kind === HitKind.PERSON ? null : kind === HitKind.CAR ? WEAPON_SOUND.PANG_DENT : WEAPON_SOUND.PANG_SCUFF;
  }
  return null;
}
