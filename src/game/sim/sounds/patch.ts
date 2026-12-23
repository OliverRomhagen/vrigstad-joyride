// A sound is a patch (#580, docs/plans/audio.md): modules (kinds.ts) joined by wires, and how it sits in the mix. Plain
// data, so it can be checked in Node, edited by commands, copied as code and sent over a network. The audio player
// turns it into Web Audio nodes when it plays. A patch declared in code goes through definePatch, so the compiler checks
// each wire against the patch's own modules; one built in the studio or read from a link is checked by checkPatch.
import type { Curve, FilterType, GameInput, KIND, Knob, NoiseColour, Wave } from './kinds';

/**
 * The mix buses a patch can play on. Each goes into the master, with its own volume. Music is a loudspeaker's: no place
 * in the village, so neither the car's cabin nor the houses' echo touch it (mixer.svelte.ts)
 */
export const BUS = {
  ENGINE: 'engine',
  EFFECTS: 'effects',
  VOICE: 'voice',
  AMBIENCE: 'ambience',
  UI: 'ui',
  MUSIC: 'music',
  /** music from a place in the village (a box on a car, placed-music.ts): heard in the world, at the Music setting */
  WORLD_MUSIC: 'world-music',
} as const;
export type Bus = (typeof BUS)[keyof typeof BUS];

/**
 * How long a patch's voice is kept when the voices run out, by what it means to the player, highest first: the voice
 * on the lowest tier stops for a new sound. WARNING is kept for what the player must not miss (the siren, the "no"),
 * above every other sound, so a new sound never lands there by copying a neighbour.
 */
export const PRIORITY = {
  WARNING: 'warning',
  REWARD: 'reward',
  OWN_ACTION: 'own-action',
  WORLD: 'world',
  AMBIENT: 'ambient',
} as const;
export type Priority = (typeof PRIORITY)[keyof typeof PRIORITY];

/** Each tier's rank for the voice budget: a higher rank is kept longer. */
export const PRIORITY_RANK: Readonly<Record<Priority, number>> = Object.fromEntries(
  Object.values(PRIORITY).map((tier, i, tiers) => [tier, tiers.length - i]),
) as Record<Priority, number>; // from PRIORITY's own order, highest first: adding a tier is one edit there

/** Where every patch ends: its bus. It is always there, so a patch doesn't list it among its modules. */
export const OUT = 'out';

export interface OscillatorModule {
  kind: typeof KIND.OSCILLATOR;
  wave: Wave;
  /** left out when an input drives the pitch, which replaces it */
  frequencyHz?: number;
  detuneCents?: number;
  ratio?: number;
  /**
   * a cycle of levels (0 to 1) held in equal steps, played in place of `wave` (pattern.ts): an engine's cylinders, one
   * step a firing
   */
  pattern?: readonly number[];
}
export interface NoiseModule {
  kind: typeof KIND.NOISE;
  colour?: NoiseColour;
}
export interface GainModule {
  kind: typeof KIND.GAIN;
  /** 0 when an envelope opens it */
  gain: number;
}
export interface FilterModule {
  kind: typeof KIND.FILTER;
  type: FilterType;
  cutoffHz: number;
  q?: number;
}
export interface EnvelopeModule {
  kind: typeof KIND.ENVELOPE;
  delayS?: number;
  attackS: number;
  /** a one-shot's time at the top; a loop stays there until it is stopped */
  holdS?: number;
  releaseS: number;
  /** added to the knob it is wired to, in its unit: 1 opens a gain whose own gain is 0, -25 drops a pitch by 25 Hz */
  depth: number;
}
export interface LfoModule {
  kind: typeof KIND.LFO;
  wave: Wave;
  rateHz: number;
  /** swings the knob it is wired to this far each way, in its unit: 110 on a frequency is ±110 Hz */
  depth: number;
}
export interface InputModule {
  kind: typeof KIND.INPUT;
  input: GameInput;
  /** the game value's share, 0 to 1, maps onto toMin..toMax in the unit of the knob it is wired to, replacing its value */
  toMin: number;
  toMax: number;
  curve: Curve;
  smoothS?: number;
}

export interface DelayModule {
  kind: typeof KIND.DELAY;
  timeS: number;
  feedback?: number;
  /** 0 is only the sound, 1 only its echo */
  mix?: number;
}
export interface ShaperModule {
  kind: typeof KIND.SHAPER;
  /** 0 passes the sound clean, clipped at ±1; 1 is a fuzz */
  drive: number;
}

/** One module; a union by kind, so each kind has exactly its own fields and the compiler checks them. */
export type Module =
  | OscillatorModule
  | NoiseModule
  | GainModule
  | FilterModule
  | EnvelopeModule
  | LfoModule
  | InputModule
  | DelayModule
  | ShaperModule;

/** A module's output into another module's signal input, into one of its knobs when `knob` is given, or out. */
export interface Wire<Name extends string = string> {
  from: Name;
  to: Name | typeof OUT;
  knob?: Knob;
}

/**
 * A share of a knob's value rolled each play, so a sound heard often doesn't repeat exactly: 0.15 is ±15 %, at most
 * 0.5. The player keeps the rolled value inside the knob's range.
 */
export interface Variation<Name extends string = string> {
  module: Name;
  knob: Knob;
  share: number;
  /**
   * entries with the same group share one roll, so knobs that make one setting move together: a synth's two tones
   * stay in tune with each other while the pitch varies
   */
  group?: string;
}

/** One knob a control moves, from its value at the control's 0 to its value at 1. */
export interface ControlTarget<Name extends string = string> {
  module: Name;
  knob: Knob;
  from: number;
  to: number;
}

/**
 * A plain-language slider over several knobs, as Logic's Smart Controls are: the studio shows a sound's controls
 * before its modules, and moves every target together, each along its own knob's scale. The player ignores them; they
 * travel with the sound, so its help and its tuning stay with it when it is copied or saved.
 */
export interface Control<Name extends string = string> {
  label: string;
  /** a line on what it does to the sound */
  help?: string;
  /** a name the studio shows it under, with the other controls of that group */
  group?: string;
  targets: ControlTarget<Name>[];
}

/** How a patch sits in the mix. */
export interface Mix {
  bus: Bus;
  /** a balance between this patch and the rest of its bus, not a loudness: nothing measures loudness yet */
  gainDb: number;
  /** placed in the world, panned and quieter with distance, when it is played at a place; flat for the menus */
  positional: boolean;
  /** metres: full volume inside it, quieter beyond (positional only) */
  referenceM?: number;
  /** metres: past it a loop is stopped, not muted (positional only) */
  maxM?: number;
  /** how many of this patch may play at once */
  maxVoices: number;
  /** seconds before it may start again */
  cooldownS?: number;
  /** its tier when the voices run out (PRIORITY) */
  priority: Priority;
}

export interface Patch<Name extends string = string> {
  /** id → module; an id is kebab-case, as it is typed in `sound set` and is part of a tunable's key */
  modules: Record<Name, Module>;
  wires: Wire<Name>[];
  /**
   * a loop plays until it is stopped, its envelopes held at the top, then lets them fall; a one-shot ends when its
   * longest envelope has (delay + attack + hold + release), so it needs one. Either then rings on through its echoes:
   * each delay on the way out adds its tail, the time its echoes take to fall 60 dB, `timeS · ln(0.001) /
   * ln(feedback)` (one `timeS` at feedback 0), with both at their largest when a wire moves them, and delays one after
   * another add theirs. At the knobs' limits (2 s, 0.95) a tail is over four minutes, so the player may cut it short
   */
  isLoop: boolean;
  variation?: Variation<Name>[];
  /**
   * the sound's own controls, for the studio. A control has no value of its own: the studio shows where its first
   * target's knob sits between that target's `from` and `to`
   */
  controls?: Control<Name>[];
  mix: Mix;
}

/**
 * Returns the patch as it is, and makes the compiler check that each wire, variation and control names a module of
 * this patch:
 * `definePatch({ modules: { tone: … }, wires: [{ from: 'tone', to: OUT }], … })`.
 */
export function definePatch<const M extends Record<string, Module>>(
  patch: Patch<keyof M & string> & { modules: M },
): Patch<keyof M & string> {
  return patch;
}
