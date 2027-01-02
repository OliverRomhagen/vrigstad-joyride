// Witnesses (#34, docs/plans/senses.md, "Witnesses"): a crime costs a star only when someone sees
// or hears it. A deed is a crime at a moment and a place, kept in a small buffer; the NPCs near it check, right then,
// whether they saw or heard it, and those who did go through the witness modes (witness-modes.ts), the last of which
// calls the police. Plain data and functions on the shared senses (senses.ts): what each NPC does with its mode (stand
// still, face you, run) is the crowd's (pedestrians.ts), what raises a deed and gives the star is witness-lab.ts's.
//
// Every number here is a first guess, for systems-designer to own.

import {
  type ClearLine,
  type Eye,
  muffledReachM,
  NOISE_RADIUS_M,
  NoiseKind,
  PLAINLY_SEEN_SHARE,
  type SenseSpec,
  SightPose,
  type SightTarget,
  visibleShare,
} from './senses';
import { DEEDS_MAX, DeedKind, type Witness, WitnessMode } from './witness-modes';

/** How one kind of deed is sensed, and what a witness of it does. */
export interface DeedSpec {
  /** the noise it makes, heard within that noise's radius (muffled by houses), or null for a deed only seen */
  heard: NoiseKind | null;
  /** how long a witness's call takes before the star, on average (s) */
  callS: number;
  /** the share of those who saw it whose nerve fails: they run instead of calling */
  scaredShare: number;
  /**
   * of those whose nerve held, the share who call at all; the rest let it be and go back to what they did, and let that
   * kind be for DECLINED_S. 1 for a crime nobody shrugs off; rolled only when under 1, so those deeds roll as before
   */
  callShare: number;
  /**
   * one of this kind within this long (s) of the deed's first raising is that deed, wherever it is: a car through a
   * group, as the ragdolls' one star a crash counts it (STAR_COOL_S). null: `sameM`, `DEED_SAME_S` and `DEED_MAX_S`
   * decide
   */
  crashS: number | null;
  /**
   * one of this kind this near (m) to a live one is that deed going on, with `crashS` null: Infinity for a shot, so a
   * burst you keep firing is one crime wherever you drive it
   */
  sameM: number;
}

export const DEED_SPECS: Readonly<Record<DeedKind, Readonly<DeedSpec>>> = {
  [DeedKind.CAR_TAKEN]: { heard: null, callS: 6, scaredShare: 0.1, callShare: 1, crashS: null, sameM: 6 },
  [DeedKind.KNOCK_DOWN]: { heard: NoiseKind.CRASH, callS: 3, scaredShare: 0.3, callShare: 1, crashS: 3, sameM: 6 },
  [DeedKind.SHOT]: {
    heard: NoiseKind.SHOT,
    callS: 3,
    scaredShare: 0.5,
    callShare: 1,
    crashS: null,
    sameM: Number.POSITIVE_INFINITY,
  },
  // smashed glass: heard only as far as glass carries, and about a third of those who see it bother to call (one witness
  // calls 0.9 × 0.35 ≈ 0.32 of the time, a shot's 0.5, systems-designer); a run of panes at one shelter is one deed
  [DeedKind.VANDALISM]: { heard: NoiseKind.GLASS, callS: 6, scaredShare: 0.1, callShare: 0.35, crashS: null, sameM: 6 },
};

/** one who chose not to call about a kind of deed lets that kind be this long (s): a slow smashing of one shelter is one
 * roll for them, not one per pane */
export const DECLINED_S = 20;

/** Whether one whose nerve held calls about a deed of `kind` at all (DeedSpec.callShare), on the witnesses' `roll`. */
export const callsAbout = (kind: DeedKind, roll: () => number): boolean => {
  const share = DEED_SPECS[kind].callShare;
  return share >= 1 || roll() < share;
};

/** the call of someone your shot hit takes this long, on average (s): quicker than one about a shot they only saw */
export const VICTIM_CALL_S = 2;

/** a call takes its deed's callS times 1 ± this, rolled per witness */
export const CALL_SPREAD = 0.3;
/** a witness who heard a deed looks towards it this long for the doer (s) … */
export const ALARMED_S = 2;
/** … looking again this often (s), not every step: each look casts rays */
export const WITNESS_LOOK_S = 0.25;
/** one who saw it freezes, facing you, this long before calling or running (s): the sign the player reads */
export const SAW_S = 0.6;
/** one whose nerve failed runs this long (s), and doesn't call */
export const SCARED_S = 10;
/** one noticing looks again this often (s): each look casts a ray or two */
export const NOTICE_LOOK_S = 0.15;
/**
 * a look that loses you takes this much off what they have watched, per second of looking (s/s): as much as one that
 * sees you adds, so a lamppost passed doesn't wipe it, and they let it go once they have missed you more than seen you
 */
export const NOTICE_DRAIN_PER_S = 1;
/** one who hasn't seen enough of you in this long (s) shrugs it off */
export const NOTICE_GIVE_UP_S = 3;

/** reached this near (m) while calling, from farther off, they drop the call: one this near as the call starts keeps on */
export const CALL_DROP_M = 3;

/** How full a caller's ring is, 0 … 1; 0 for anyone not calling. */
export const ringFill = (w: Readonly<Witness>): number =>
  w.mode === WitnessMode.CALLING && w.callS > 0 ? Math.min(1, 1 - w.s / w.callS) : 0;

/** One crime, at a moment and a place. */
export interface Deed {
  /** a number no earlier deed has, from 1 up */
  id: number;
  kind: DeedKind;
  /** where the doer was (m) */
  x: number;
  z: number;
  /** the height of what the doer stood on (m) and how, for those who look */
  baseY: number;
  pose: SightPose;
  /** the buffer's time when it was last raised (s) */
  atS: number;
  /** the buffer's time when it was first raised (s), for its kind's `crashS` */
  firstAtS: number;
  /** a call about it got through: its star is given, and nobody else's call about it counts */
  called: boolean;
  /** a shot deed that a blast of yours (a grenade) joined: the same crime, told in its own words */
  isBlast: boolean;
  /** anyone saw or heard it, as last asked */
  witnessed: boolean;
  /** the buffer's time when who sensed it was last asked (s): a deed going on is asked again only every `REJUDGE_S` */
  judgedAtS: number;
  /** it was asked as a loud deed last time: a quiet shot's asking, then a loud one's, asks again at once */
  judgedLoud: boolean;
  /** where it was when last asked (m): a burst driven past people is asked again once it has moved `REJUDGE_M` */
  judgedX: number;
  judgedZ: number;
}

/** a deed going on (a burst of shots) asks again who senses it at most this often (s): each asking casts rays … */
export const REJUDGE_S = 0.5;
/** … or once it has moved this far since (m), so the people a burst from a car passes between askings are asked too */
export const REJUDGE_M = 6;

/**
 * a deed of the same kind within its `sameM` and this recent (s) is that deed going on, a minigun's burst or a car
 * through a group: one crime, one star. A gun slower than a shot in this long makes a deed of each shot
 */
export const DEED_SAME_S = 2;
/** a deed goes on at most this long from its first raising (s): past it, a burst held across the village is a new crime */
export const DEED_MAX_S = 8;

const newDeed = (): Deed => ({
  id: 0,
  kind: DeedKind.CAR_TAKEN,
  x: 0,
  z: 0,
  baseY: 0,
  pose: SightPose.STANDING,
  atS: Number.NEGATIVE_INFINITY,
  firstAtS: Number.NEGATIVE_INFINITY,
  called: false,
  isBlast: false,
  witnessed: false,
  judgedAtS: Number.NEGATIVE_INFINITY,
  judgedLoud: false,
  judgedX: 0,
  judgedZ: 0,
});

/**
 * The deeds of the last few seconds, in `DEEDS_MAX` reused slots; a new one takes the oldest that no witness still
 * needs (`needed`), so a run of deeds nobody saw can't wipe a call going on. Whoever does a crime raises it; the
 * witnesses who sensed it keep its id, and look it up when their call ends.
 */
export class Deeds {
  private readonly slots: Deed[] = Array.from({ length: DEEDS_MAX }, newDeed);
  private lastId = 0;
  private nowS = 0;
  /** adds to `out` the ids of the deeds someone still needs (a witness looking, frozen, calling, or with it as their
   * next call): asked once a new deed, in one pass over them */
  private readonly needed: (out: Set<number>) => void;
  private readonly neededIds = new Set<number>();

  constructor(needed: (out: Set<number>) => void = () => {}) {
    this.needed = needed;
  }

  /** The buffer's time (s). */
  get timeS(): number {
    return this.nowS;
  }

  /**
   * Raise a deed of `kind` at `at`. The same kind within its `sameM` and `DEED_SAME_S` of a live one, up to `DEED_MAX_S`
   * from its first raising (or within its kind's `crashS` of that), is that one going on: it moves here, under its old
   * id, and `fresh` in the result is false. `doneAgoS`: it was done that long ago (s), and is raised only now, a
   * grenade going off after its fuse: the windows count from when it was thrown.
   */
  raise(kind: DeedKind, at: Readonly<SightTarget>, doneAgoS = 0): { deed: Deed; fresh: boolean } {
    const { crashS, sameM } = DEED_SPECS[kind],
      doneS = this.nowS - doneAgoS;
    for (const d of this.slots) {
      if (d.id === 0 || d.kind !== kind) continue;
      if (crashS !== null) {
        if (this.nowS - d.firstAtS > crashS) continue;
      } else {
        if (doneS - d.atS > DEED_SAME_S || doneS - d.firstAtS > DEED_MAX_S) continue;
        const dx = d.x - at.x,
          dz = d.z - at.z;
        if (dx * dx + dz * dz > sameM * sameM) continue;
      }
      copySpot(d, at);
      // from when it was done, so a grenade's windows run from its throw, not its bang; a blast thrown before the
      // deed began moves its start back, so it never looks newer than its throw
      d.atS = Math.max(d.atS, doneS);
      d.firstAtS = Math.min(d.firstAtS, doneS);
      _raised.deed = d;
      _raised.fresh = false;
      return _raised;
    }
    const d = this.freeSlot();
    d.id = ++this.lastId;
    d.kind = kind;
    copySpot(d, at);
    d.atS = d.firstAtS = doneS;
    d.called = false;
    d.isBlast = false;
    d.witnessed = false;
    d.judgedAtS = Number.NEGATIVE_INFINITY;
    d.judgedLoud = false;
    _raised.deed = d;
    _raised.fresh = true;
    return _raised;
  }

  /**
   * The slot a new deed takes: an empty one, else the oldest no witness needs, else (all eight needed, which takes eight
   * crimes seen by eight people within a call's time) the oldest of all.
   */
  private freeSlot(): Deed {
    for (const d of this.slots) if (d.id === 0) return d;
    const needed = this.neededIds;
    needed.clear();
    this.needed(needed);
    let oldest: Deed | null = null,
      oldestNeeded: Deed | null = null;
    for (const d of this.slots) {
      if (needed.has(d.id)) {
        if (!oldestNeeded || d.id < oldestNeeded.id) oldestNeeded = d;
      } else if (!oldest || d.id < oldest.id) oldest = d;
    }
    return (oldest ?? oldestNeeded)!;
  }

  /** The deed with id `id`, or null once it has been overwritten. */
  byId(id: number): Deed | null {
    for (const d of this.slots) if (d.id === id && id !== 0) return d;
    return null;
  }

  /** The deed in slot `i`, 0 … DEEDS_MAX − 1, an empty one with id 0: for drawing them (the debug view). */
  // called through SenseDebugDeps' Pick<Deeds, …> (sense-debug.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  at(i: number): Readonly<Deed> {
    return this.slots[i]!;
  }

  /** Moves the buffer's time on by `dt` (s), once a step. */
  step(dt: number): void {
    this.nowS += dt;
  }
}

const _raised: { deed: Deed; fresh: boolean } = { deed: newDeed(), fresh: false };

function copySpot(d: Deed, at: Readonly<SightTarget>) {
  d.x = at.x;
  d.z = at.z;
  d.baseY = at.baseY;
  d.pose = at.pose;
}

/** How a viewer sensed a deed. */
export const Sensing = { NOTHING: 'nothing', HEARD: 'heard', SAW: 'saw' } as const;
export type Sensing = (typeof Sensing)[keyof typeof Sensing];

/**
 * What a viewer at `eye`, of kind `spec`, makes of a deed of `kind` done by `doer`: saw it (the doer plainly seen,
 * `PLAINLY_SEEN_SHARE`), heard it (within its noise's reach, cut by `houses` between, `muffledReachM`), or nothing.
 * `light` is how lit the doer's spot is (lightAt's), `clearLine` the line-of-sight ray. Sight is asked first, so a
 * deed close enough to be seen casts no muffle count; one too far to hear and see costs no ray. `loud` false makes
 * a shot quiet: a suppressed gun's, heard only close by.
 */
export function senseDeed(
  eye: Readonly<Eye>,
  spec: Readonly<SenseSpec>,
  kind: DeedKind,
  doer: Readonly<SightTarget>,
  light: number,
  clearLine: ClearLine,
  houses: (ax: number, az: number, bx: number, bz: number) => number,
  loud = true,
): Sensing {
  if (visibleShare(eye, spec, doer, light, clearLine) >= PLAINLY_SEEN_SHARE) return Sensing.SAW;
  const noise = deedNoise(kind, loud);
  if (noise === null) return Sensing.NOTHING;
  const openM = NOISE_RADIUS_M[noise] * spec.hearScale,
    d = Math.hypot(doer.x - eye.x, doer.z - eye.z);
  if (d > openM) return Sensing.NOTHING;
  return d <= muffledReachM(openM, houses(eye.x, eye.z, doer.x, doer.z)) ? Sensing.HEARD : Sensing.NOTHING;
}

/** the noise a deed of `kind` makes, or null when it is only seen: its kind's, but a shot that isn't `loud` is quiet */
const deedNoise = (kind: DeedKind, loud: boolean): NoiseKind | null => {
  const noise = DEED_SPECS[kind].heard;
  return !loud && noise === NoiseKind.SHOT ? NoiseKind.QUIET_SHOT : noise;
};

/**
 * The farthest a kind could sense a deed of `kind` from (m): its sight by day, or the deed's noise if that carries
 * further; `loud` false for a quiet shot, as senseDeed's.
 */
export function senseReachM(spec: Readonly<SenseSpec>, kind: DeedKind, loud = true): number {
  const noise = deedNoise(kind, loud);
  return Math.max(spec.sightM, noise === null ? 0 : NOISE_RADIUS_M[noise] * spec.hearScale);
}

/** `w` saw deed `deed`, or its doer at (x, z) while alarmed: they freeze facing you, and their nerve decides what's next. */
export function startSaw(w: Witness, deed: Readonly<Deed>, x: number, z: number): void {
  w.isVictim = false;
  w.mode = WitnessMode.SAW;
  w.s = SAW_S;
  w.deedId = deed.id;
  w.lookX = x;
  w.lookZ = z;
}

/**
 * `w` plainly saw the doer of `deed` at (x, z), but from far off or in poor light: they watch you, and have seen it once
 * they watched `needS` (noticeS). One already noticing keeps what they watched.
 */
export function startNoticing(w: Witness, deed: Readonly<Deed>, needS: number, x: number, z: number): void {
  // the sighting that started it counts as a look, so one miss just after (a lamppost) doesn't end it at once
  if (w.mode !== WitnessMode.NOTICING) w.seenS = NOTICE_LOOK_S;
  w.mode = WitnessMode.NOTICING;
  w.s = NOTICE_GIVE_UP_S;
  w.deedId = deed.id;
  w.needS = needS;
  w.lookS = NOTICE_LOOK_S;
  w.lookX = x;
  w.lookZ = z;
}

/** What one look of a noticing witness came to. */
export const NoticeLook = {
  /** still watching */
  WATCHING: 'watching',
  /** watched long enough: they saw it (the caller calls `startSaw`) */
  SAW: 'saw',
  /** lost you for good: back about their day */
  LOST: 'lost',
} as const;
export type NoticeLook = (typeof NoticeLook)[keyof typeof NoticeLook];

/**
 * One look of noticing witness `w`: `isSeen` whether they plainly saw you, `needS` how long they need to from where you
 * are now (noticeS). A look that sees you adds `NOTICE_LOOK_S`; one that doesn't takes as much off, and below empty
 * they have lost you.
 */
export function noticeLook(w: Witness, isSeen: boolean, needS: number): NoticeLook {
  w.needS = needS;
  if (isSeen) {
    w.seenS += NOTICE_LOOK_S;
    return w.seenS >= needS ? NoticeLook.SAW : NoticeLook.WATCHING;
  }
  w.seenS -= NOTICE_DRAIN_PER_S * NOTICE_LOOK_S;
  if (w.seenS >= 0) return NoticeLook.WATCHING;
  w.seenS = 0;
  w.mode = WitnessMode.NONE;
  w.deedId = 0;
  return NoticeLook.LOST;
}

/** `w` heard deed `deed`: they turn to it and look for the doer, for `ALARMED_S`. */
export function startAlarmed(w: Witness, deed: Readonly<Deed>): void {
  w.isVictim = false;
  w.mode = WitnessMode.ALARMED;
  w.s = ALARMED_S;
  w.deedId = deed.id;
  w.lookX = deed.x;
  w.lookZ = deed.z;
  w.lookS = 0;
}

/**
 * Your shot hit `w`'s person in `deed`, you at (x, z): they saw it, whatever they faced, and freeze and shout as any
 * witness does, but their nerve holds and their call is quicker (`VICTIM_CALL_S`).
 */
export function startVictim(w: Witness, deed: Readonly<Deed>, x: number, z: number): void {
  startSaw(w, deed, x, z);
  w.isVictim = true;
  w.nextDeedId = 0; // what they saw before, they forget for this
}

/**
 * `w` starts calling about `deed`: from SAW once their nerve held, or straight after a first call, about the second deed
 * they saw meanwhile (`Witness.nextDeedId`). `roll` is the witnesses' stream, for the call's spread.
 */
export function startCalling(w: Witness, deed: Readonly<Deed>, roll: () => number): void {
  w.mode = WitnessMode.CALLING;
  w.deedId = deed.id;
  w.doerWasFar = false;
  w.callS = (w.isVictim ? VICTIM_CALL_S : DEED_SPECS[deed.kind].callS) * (1 + CALL_SPREAD * (2 * roll() - 1));
  w.s = w.callS;
}

/** Whether a new deed can make `w` a witness of it: someone calling, running or frozen stays with what they saw. */
export const canWitness = (w: Readonly<Witness> | undefined): boolean =>
  w === undefined || w.mode === WitnessMode.NONE || w.mode === WitnessMode.ALARMED || w.mode === WitnessMode.NOTICING;

/** What a step of a witness ended in, for the caller to act on. */
export const WitnessStep = {
  /** nothing to act on */
  NONE: 'none',
  /** looking while alarmed or noticing: the caller asks whether they see the doer (startSaw, startNoticing, noticeLook) */
  LOOK: 'look',
  /** frozen long enough, nerve held: started calling (the caller shows the shout) */
  CALLING: 'calling',
  /** frozen long enough, nerve failed: started running */
  SCARED: 'scared',
  /** frozen long enough, nerve held, but they let it be (DeedSpec.callShare): back to what they did */
  DECLINED: 'declined',
  /** the call got through: the caller gives the star for the deed, if nobody's call did yet */
  CALLED: 'called',
  /** reached within `CALL_DROP_M` mid-call from farther off, or the deed was forgotten: the call is dropped */
  DROPPED: 'dropped',
} as const;
export type WitnessStep = (typeof WitnessStep)[keyof typeof WitnessStep];

/**
 * One step (`dt`, s) of a witness of `deed` (null once it is forgotten). `doerDistM` is how far you are from them now
 * (m). `roll` is the witnesses' own stream (0 … 1), read only as they leave SAW: their nerve, then the call's spread.
 */
export function stepWitness(
  w: Witness,
  dt: number,
  doerDistM: number,
  deed: Readonly<Deed> | null,
  roll: () => number,
): WitnessStep {
  switch (w.mode) {
    case WitnessMode.NONE:
      return WitnessStep.NONE;
    case WitnessMode.ALARMED:
      w.s -= dt;
      if (w.s <= 0) {
        w.mode = WitnessMode.NONE;
        w.deedId = 0; // they only heard it: the same deed going on can still be seen
        return WitnessStep.NONE;
      }
      w.lookS -= dt;
      if (w.lookS > 0) return WitnessStep.NONE;
      w.lookS = WITNESS_LOOK_S;
      return WitnessStep.LOOK;
    case WitnessMode.NOTICING:
      w.s -= dt;
      // given up, or the deed called in or forgotten: nothing left to notice
      if (w.s <= 0 || !deed || deed.called) {
        w.mode = WitnessMode.NONE;
        w.deedId = 0;
        return WitnessStep.NONE;
      }
      w.lookS -= dt;
      if (w.lookS > 0) return WitnessStep.NONE;
      w.lookS = NOTICE_LOOK_S;
      return WitnessStep.LOOK;
    case WitnessMode.SAW: {
      w.s -= dt;
      if (w.s > 0) return WitnessStep.NONE;
      if (!deed) {
        w.mode = WitnessMode.NONE;
        w.deedId = 0;
        return WitnessStep.DROPPED;
      }
      if (!w.isVictim && roll() < DEED_SPECS[deed.kind].scaredShare) {
        w.mode = WitnessMode.SCARED;
        w.s = SCARED_S;
        w.nextDeedId = 0; // running, they call about nothing
        return WitnessStep.SCARED;
      }
      if (!w.isVictim && !callsAbout(deed.kind, roll)) {
        w.mode = WitnessMode.NONE;
        w.deedId = 0;
        return WitnessStep.DECLINED;
      }
      startCalling(w, deed, roll);
      return WitnessStep.CALLING;
    }
    case WitnessMode.CALLING:
      // a deed already called in, or forgotten, ends the call: their star is given, or nobody can be told where
      if (!deed || deed.called) {
        w.mode = WitnessMode.NONE;
        w.deedId = 0;
        return WitnessStep.DROPPED;
      }
      // you walking up to them ends it; standing beside them as they dial doesn't
      if (doerDistM > CALL_DROP_M) w.doerWasFar = true;
      else if (w.doerWasFar) {
        w.mode = WitnessMode.NONE;
        w.deedId = 0;
        w.nextDeedId = 0; // stopped: the second deed they saw goes uncalled too,
        w.victimDeedId = 0; // and so does a shot that hit them while they were on the phone
        return WitnessStep.DROPPED;
      }
      w.s -= dt;
      if (w.s > 0) return WitnessStep.NONE;
      w.mode = WitnessMode.NONE;
      return WitnessStep.CALLED;
    case WitnessMode.SCARED:
      w.s -= dt;
      if (w.s <= 0) w.mode = WitnessMode.NONE;
      return WitnessStep.NONE;
  }
}
