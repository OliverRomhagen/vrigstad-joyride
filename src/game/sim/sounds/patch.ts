// A sound is a patch (#580, docs/plans/audio.md): modules (kinds.ts) joined by wires, and how it sits in the mix. Plain
// data, so it can be checked in Node, edited by commands, copied as code and sent over a network. The audio player
// turns it into Web Audio nodes when it plays. A patch declared in code goes through definePatch, so the compiler checks
// each wire against the patch's own modules; one built in the studio or read from a link is checked by checkPatch.
import type { Curve, FilterType, GameInput, KIND, Knob, NoiseColour, Wave } from './kinds';

/** The mix buses a patch can play on. Each goes into the master, with its own volume. */
export const BUS = { ENGINE: 'engine', EFFECTS: 'effects', VOICE: 'voice', AMBIENCE: 'ambience', UI: 'ui' } as const;
export type Bus = (typeof BUS)[keyof typeof BUS];

/** Where every patch ends: its bus. It is always there, so a patch doesn't list it among its modules. */
export const OUT = 'out';

export interface OscillatorModule {
  kind: typeof KIND.OSCILLATOR;
  wave: Wave;
  /** left out when an input drives the pitch, which replaces it */
  frequencyHz?: number;
  detuneCents?: number;
  ratio?: number;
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

/** One module; a union by kind, so each kind has exactly its own fields and the compiler checks them. */
export type Module =
  | OscillatorModule
  | NoiseModule
  | GainModule
  | FilterModule
  | EnvelopeModule
  | LfoModule
  | InputModule;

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
}

/** How a patch sits in the mix. */
export interface Mix {
  bus: Bus;
  /** a balance between this patch and the rest of its bus, not a loudness: nothing measures loudness yet */
  gainDb: number;
  /** placed in the world, panned and quieter with distance; flat for the player's own car and the menus */
  positional: boolean;
  /** metres: full volume inside it, quieter beyond (positional only) */
  referenceM?: number;
  /** metres: past it a loop is stopped, not muted (positional only) */
  maxM?: number;
  /** how many of this patch may play at once */
  maxVoices: number;
  /** seconds before it may start again */
  cooldownS?: number;
  /** 1 to 9: a higher number is kept longer when the voices run out; the siren is 9 */
  priority: number;
}

export interface Patch<Name extends string = string> {
  /** id → module; an id is kebab-case, as it is typed in `sound set` and is part of a tunable's key */
  modules: Record<Name, Module>;
  wires: Wire<Name>[];
  /**
   * a loop plays until it is stopped, its envelopes held at the top, then lets them fall; a one-shot ends when its
   * longest envelope has (delay + attack + hold + release), so it needs one
   */
  isLoop: boolean;
  variation?: Variation<Name>[];
  mix: Mix;
}

/**
 * Returns the patch as it is, and makes the compiler check that each wire and variation names a module of this patch:
 * `definePatch({ modules: { tone: … }, wires: [{ from: 'tone', to: OUT }], … })`.
 */
export function definePatch<const M extends Record<string, Module>>(
  patch: Patch<keyof M & string> & { modules: M },
): Patch<keyof M & string> {
  return patch;
}
