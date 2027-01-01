// What the rest of the game reads of the witnesses (#34): the kinds of deed, a witness's modes and the plain data on a
// pedestrian. Kept apart from sim/witnesses.ts, the deeds and their stepping, which only witness-lab.ts needs.
import { hashInts } from '#world/random';
import { type Eye, litShare, SENSES, SenseKind, type SenseSpec, type SightTarget, sightRangeM } from './senses';

/** The crimes a witness can see or hear. Taking a car from its driver, a crew's car and ramming the police aren't here: they cost a star always, as before. */
export const DeedKind = {
  CAR_TAKEN: 'car-taken',
  KNOCK_DOWN: 'knock-down',
  SHOT: 'shot',
  /** breaking public property: a bus shelter's glass for now; a kiosk's or a house's window, a lamp, a bin later */
  VANDALISM: 'vandalism',
} as const;
export type DeedKind = (typeof DeedKind)[keyof typeof DeedKind];

/** what the toast says after a crime nobody saw or heard: the sign that hiding worked */
export const NOBODY_NOTICED = 'Nobody noticed.';

/** how many deeds are kept: a deed is looked up by its witnesses until they are done with it, up to about 16 s (3 s
 * noticing, 0.6 s frozen, a call of up to 7.8 s, then a second deed's call); one still needed is overwritten last */
export const DEEDS_MAX = 8;

/** how fast a scared witness runs from you (m/s): a run, slower than your sprint (8) */
export const SCARED_RUN_MS = 4.5;

/** What a witness is doing about a deed. */
export const WitnessMode = {
  /** about their day */
  NONE: 'none',
  /** heard it: turns to the noise and looks for the doer */
  ALARMED: 'alarmed',
  /** saw you far off or in poor light: keeps watching, and has seen it once you stayed plainly seen long enough */
  NOTICING: 'noticing',
  /** saw it: freezes facing you, and shouts */
  SAW: 'saw',
  /** on the phone to the police: a ring fills over their head */
  CALLING: 'calling',
  /** their nerve failed: they run from you, and don't call */
  SCARED: 'scared',
} as const;
export type WitnessMode = (typeof WitnessMode)[keyof typeof WitnessMode];

/**
 * How observant a person is, as a share of a pedestrian's daylight sight (`SenseSpec.sightM`): the least observant
 * (on their phone, a cap pulled low) see this share as far, the most see all of it. Fixed per person, from their id, so
 * the same person always sees as far: no dice roll on whether you are seen (docs/plans/senses.md, decided). It scales
 * only the far sight: within `nearSenseM` everyone sees, and the field of view stays the kind's.
 */
export const ATTENTIVENESS_MIN_SHARE = 0.7;
/** mixed into the person's id, so attentiveness doesn't follow any other choice made from the id */
const ATTENTIVENESS_SALT = 34;

/** How observant the person with crowd id `personId` is, `ATTENTIVENESS_MIN_SHARE` … 1: the same for the same id. */
export const attentiveness = (personId: number): number =>
  ATTENTIVENESS_MIN_SHARE + (1 - ATTENTIVENESS_MIN_SHARE) * hashInts(personId, ATTENTIVENESS_SALT);

/** Writes into `out` a pedestrian's senses with the sight of someone `attentive` (`attentiveness`), and returns it. */
export function witnessSenses(out: SenseSpec, attentive: number): SenseSpec {
  Object.assign(out, SENSES[SenseKind.PEDESTRIAN]);
  out.sightM *= attentive;
  return out;
}

/**
 * Noticing takes time at the edge (docs/plans/senses.md, decided): a deed seen near is seen at once, but one seen past
 * this share of the way from `nearSenseM` to the viewer's range (scaled by their attentiveness and the light) needs
 * you plainly seen for a while first, rising smoothly to `NOTICE_MAX_S` at the range's edge …
 */
export const NOTICE_START_SHARE = 0.5;
export const NOTICE_MAX_S = 1;
/** … and in light under this (0 dark … 1 day) it takes up to `NOTICE_MAX_S` anywhere past `nearSenseM`, darker longer */
export const NOTICE_GOOD_LIGHT = 0.6;
/**
 * How long a viewer at `eye`, of senses `spec`, must see `doer` plainly before it counts (s), at `light` (lightAt's):
 * 0 within `nearSenseM`, and in good light up to `NOTICE_START_SHARE` of the way to its range; from there it rises to
 * `NOTICE_MAX_S` at the range's edge, and in poor light it is at least the dark's share of it.
 */
export function noticeS(
  eye: Readonly<Eye>,
  spec: Readonly<SenseSpec>,
  doer: Readonly<SightTarget>,
  light: number,
): number {
  const d = Math.hypot(doer.x - eye.x, doer.z - eye.z),
    near = spec.nearSenseM;
  if (d <= near) return 0;
  const rangeM = sightRangeM(spec, light),
    u = rangeM > near ? Math.min(1, (d - near) / (rangeM - near)) : 1,
    k = Math.max(0, (u - NOTICE_START_SHARE) / (1 - NOTICE_START_SHARE)),
    far = k * k * (3 - 2 * k), // smoothstep
    dark = Math.max(0, (NOTICE_GOOD_LIGHT - litShare(light)) / NOTICE_GOOD_LIGHT);
  return NOTICE_MAX_S * Math.max(far, dark);
}

/** One NPC's part in a deed. Plain data on the NPC, made the first time they witness one and reused after. */
export interface Witness {
  /** how observant they are (`attentiveness`), fixed when the witness is made */
  attentiveness: number;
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
  /** time until the next look while alarmed or noticing (s) */
  lookS: number;
  /** while noticing: how long they have watched you plainly seen (s), and how long they need to (s) */
  seenS: number;
  needS: number;
  /** you have been farther than `CALL_DROP_M` during their call: coming within it now is reaching them */
  doerWasFar: boolean;
  /** they saw it as the one your shot hit: they don't lose their nerve, and their call is quicker (`VICTIM_CALL_S`) */
  isVictim: boolean;
  /**
   * the deed your shot hit them in (`Deed.id`, 0 for none), kept until they have called about it or been stopped: one
   * knocked over by it, whose witnessing the crowd drops while they lie there, calls once they are up
   */
  victimDeedId: number;
  /**
   * a kind of deed they saw and chose not to call about (DeedSpec.callShare), and until when they let that kind be (s,
   * the deeds' clock): a run of panes smashed in front of them is one shrug, not a roll each. null for none
   */
  declinedKind: DeedKind | null;
  declinedUntilS: number;
}

export const newWitness = (attentive = 1): Witness => ({
  attentiveness: attentive,
  mode: WitnessMode.NONE,
  s: 0,
  deedId: 0,
  nextDeedId: 0,
  lookX: 0,
  lookZ: 0,
  callS: 0,
  lookS: 0,
  seenS: 0,
  needS: 0,
  doerWasFar: false,
  isVictim: false,
  victimDeedId: 0,
  declinedKind: null,
  declinedUntilS: 0,
});

/** Whether `w` is witnessing anything: the crowd leaves their walk alone while they are. */
export const witnessing = (w: Readonly<Witness> | undefined): w is Witness =>
  w !== undefined && w.mode !== WitnessMode.NONE;

/**
 * Ends whatever `w` was doing: knocked down mid-call, or the deed forgotten. A victim's deed (`victimDeedId`) stays, so
 * one knocked over by the shot still calls once up; forgetting you clears it too.
 */
export function dropWitness(w: Witness): void {
  w.mode = WitnessMode.NONE;
  w.s = 0;
  w.deedId = 0;
  w.nextDeedId = 0;
  w.isVictim = false;
}
