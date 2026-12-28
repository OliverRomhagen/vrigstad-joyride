// What the rest of the game reads of the witnesses (the lab `witnesses`, #34): the kinds of deed, a witness's modes and
// the plain data on a pedestrian. Kept apart from sim/witnesses.ts so the crowd, main.ts and the debug view, which load
// with the flag off, don't take the deeds and their stepping with them: those load behind the flag (witness-lab.ts).

/** The crimes a witness can see or hear. Taking a car from its driver, a crew's car and ramming the police aren't here: they cost a star always, as before. */
export const DeedKind = {
  CAR_TAKEN: 'car-taken',
  KNOCK_DOWN: 'knock-down',
  SHOT: 'shot',
} as const;
export type DeedKind = (typeof DeedKind)[keyof typeof DeedKind];

/** how many deeds are kept: a deed is looked up by its callers until their calls end, the longest about 8 s */
export const DEEDS_MAX = 8;

/** how fast a scared witness runs from you (m/s): a run, slower than your sprint (8) */
export const SCARED_RUN_MS = 4.5;

/** What a witness is doing about a deed. */
export const WitnessMode = {
  /** about their day */
  NONE: 'none',
  /** heard it: turns to the noise and looks for the doer */
  ALARMED: 'alarmed',
  /** saw it: freezes facing you, and shouts */
  SAW: 'saw',
  /** on the phone to the police: a ring fills over their head */
  CALLING: 'calling',
  /** their nerve failed: they run from you, and don't call */
  SCARED: 'scared',
} as const;
export type WitnessMode = (typeof WitnessMode)[keyof typeof WitnessMode];

/** One NPC's part in a deed. Plain data on the NPC, made the first time they witness one and reused after. */
export interface Witness {
  mode: WitnessMode;
  /** seconds left in the mode */
  s: number;
  /** the deed they witnessed (`Deed.id`) */
  deedId: number;
  /**
   * a second deed they saw while busy with the first (`Deed.id`, 0 for none): they call about it once their first call
   * ends, unless they are stopped or run first
   */
  nextDeedId: number;
  /** where they look: the noise while alarmed, you once they saw you */
  lookX: number;
  lookZ: number;
  /** how long the call takes in all, for the ring's fill (s) */
  callS: number;
  /** time until the next look while alarmed (s) */
  lookS: number;
  /** you have been farther than `CALL_DROP_M` during their call: coming within it now is reaching them */
  doerWasFar: boolean;
}

export const newWitness = (): Witness => ({
  mode: WitnessMode.NONE,
  s: 0,
  deedId: 0,
  nextDeedId: 0,
  lookX: 0,
  lookZ: 0,
  callS: 0,
  lookS: 0,
  doerWasFar: false,
});

/** Whether `w` is witnessing anything: the crowd leaves their walk alone while they are. */
export const witnessing = (w: Readonly<Witness> | undefined): w is Witness =>
  w !== undefined && w.mode !== WitnessMode.NONE;

/** Ends whatever `w` was doing: knocked down mid-call, or the deed forgotten. */
export function dropWitness(w: Witness): void {
  w.mode = WitnessMode.NONE;
  w.s = 0;
  w.nextDeedId = 0;
}
