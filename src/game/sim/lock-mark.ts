// What the homing lock's brackets (render/homing-lock.ts) are on, and how far they show: plain data and a step function,
// no three.js, no DOM. The lock is picked afresh every frame (homing.ts lockHome), so two people side by side, or one at
// the cone's edge, can trade it frame by frame. The brackets don't follow every trade, which would flicker: a lost lock
// stays HOLD_S before it fades, and another target takes the brackets only once it has been the pick for SWITCH_S.

/** What a lock is on, which sets its brackets' size. */
export const LockKind = {
  /** a person or the moose: the brackets frame its body, from how high the shot aims on it */
  BODY: 0,
  /** a car, wider than it is tall */
  CAR: 1,
  /** a range board standing on its post: the shot aims at the board, high up, but it is only about 1 m square */
  BOARD: 2,
} as const;
export type LockKind = (typeof LockKind)[keyof typeof LockKind];

/** What the lock is on this frame: the point the shot aims at (m), how high that is over its feet (m), and what it is. */
export interface LockTarget {
  x: number;
  y: number;
  z: number;
  /** how high over the target's feet the shot aims (m): the middle of its body, which sets a body's brackets' size */
  upM: number;
  /** what it is: a body, a car or a board, each with brackets of its own size */
  kind: LockKind;
  /** the target's own object, followed as it moves: a new one is a new lock, and the brackets close in again */
  target: object | null;
}

// Shown and gone, they then change at most about three times a second (ACCESSIBILITY.md), with less motion asked for too (s)
const HOLD_S = 0.35,
  SWITCH_S = 0.25;
/** a new lock's brackets show over LOCK_IN_S, and close in over it too; a lost one's fade over LOCK_OUT_S, quicker (s) */
const LOCK_IN_S = 0.16,
  LOCK_OUT_S = 0.08;

/** The brackets' state, from one frame to the next. */
export interface LockMark {
  /** the target they are on, or were last on: a person's, car's or board's own object */
  target: object | null;
  /** they are on `target`: shown, or fading off it */
  hasShown: boolean;
  /** s since they came onto it */
  lockedS: number;
  /** s since it was last the lock's pick */
  sincePickS: number;
  /** another target the lock has picked instead, waiting out SWITCH_S */
  pending: object | null;
  /** s it has been the pick */
  pendingS: number;
  /** how far they are shown, 0 to 1: up as they lock, down as they fade */
  shownK: number;
}

/** Brackets on nothing, shown not at all. */
export function newLockMark(): LockMark {
  return { target: null, hasShown: false, lockedS: 0, sincePickS: 0, pending: null, pendingS: 0, shownK: 0 };
}

/**
 * Moves `m` on by `dt` s, with `pick` the lock's pick this frame (null for none). True when the brackets are on `pick`
 * this frame, so they follow where it aims now; false when they hold where they were or fade. `calm` is true when the
 * player asked for less motion: they then show and go at once, without fading.
 */
export function stepLockMark(m: LockMark, pick: object | null, dt: number, calm: boolean): boolean {
  m.sincePickS += dt;
  m.lockedS += dt;
  let isOnPick = false;
  if (pick && m.hasShown && pick === m.target) {
    m.sincePickS = 0;
    m.pending = null;
    isOnPick = true;
  } else if (pick) {
    if (pick !== m.pending) {
      m.pending = pick;
      m.pendingS = 0;
    }
    m.pendingS += dt;
    // onto a new target: at once when nothing shows, else once it has kept the pick a moment; it closes in again
    if (m.shownK === 0 || m.pendingS >= SWITCH_S) {
      m.target = pick;
      m.hasShown = true;
      m.lockedS = m.sincePickS = 0;
      m.pending = null;
      isOnPick = true;
    }
  } else m.pending = null;
  const isOn = m.hasShown && m.sincePickS <= HOLD_S;
  m.shownK = calm ? (isOn ? 1 : 0) : Math.min(1, Math.max(0, m.shownK + (isOn ? dt / LOCK_IN_S : -dt / LOCK_OUT_S)));
  if (m.shownK === 0) m.hasShown = false;
  return isOnPick;
}

/** How far the brackets have closed in on their target, 0 as they come onto it to 1 after LOCK_IN_S; 1 when `calm`. */
export function lockClosedK(m: Readonly<LockMark>, calm: boolean) {
  return calm ? 1 : Math.min(1, m.lockedS / LOCK_IN_S);
}
