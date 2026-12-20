// A heist (#1724): the game's first mission. It starts, the player grabs the loot, and it ends out at the exit with the
// loot, or caught, which puts the loot back; then it resets. Plain data and functions, no three.js, no DOM: the place
// and the loot are a `HeistPlan` passed in, so nothing here knows the bank of the night heist (#1722).
//
// The shape later missions copy (tailing someone, #332): a phase that goes from IDLE through running to one of two
// ends, a clock that runs only while it runs, a count of times the player was seen, a reset, and events out. What is a
// heist's own is the loot: the CARRYING phase, grabbing it and carrying it to the exit. A second mission is the time to
// lift the shared part out, not this one.

/** A place in a plan the player reaches by standing within `reachM` of it (m, on the ground: y is ignored). */
type HeistSpot = { x: number; z: number; reachM: number };

/** One heist, as data: where it starts, the loot and the way out. */
export type HeistPlan = {
  id: string;
  /** where the heist is offered; whoever offers it reads this, the step doesn't */
  start: HeistSpot;
  /** what is taken, and where it lies until it is */
  loot: HeistSpot & { name: string };
  /** reached while carrying the loot, the heist is done */
  exit: HeistSpot;
  /** offered only in the dark; the sim has no clock of the day, so whoever offers it checks */
  nightOnly: boolean;
};

/** Where a heist is: not started, in progress, loot in hand, out with it, caught, or given up. */
export const HeistPhase = {
  IDLE: 'idle',
  ON: 'on',
  CARRYING: 'carrying',
  ESCAPED: 'escaped',
  CAUGHT: 'caught',
  /** the player left without being caught (R, or knocked out with no stars): the loot goes back, as when caught */
  ABANDONED: 'abandoned',
} as const;
export type HeistPhase = (typeof HeistPhase)[keyof typeof HeistPhase];

/**
 * What happened in a heist, in the past tense, for the HUD and the sounds to react to. Until the event bus (#367),
 * the functions below push them to a list the caller passes in and empties, and the caller hands them on.
 */
export const HeistEvent = {
  STARTED: 'heist-started',
  LOOTED: 'heist-looted',
  ESCAPED: 'heist-escaped',
  CAUGHT: 'heist-caught',
  ABANDONED: 'heist-abandoned',
} as const;
export type HeistEvent = (typeof HeistEvent)[keyof typeof HeistEvent];

export type HeistState = {
  planId: string;
  phase: HeistPhase;
  /** time since the start, counted only while it runs (s) */
  timeS: number;
  /** times the player was fully seen during this run, for a "not seen" rating */
  seenCount: number;
  /** the quickest escape so far, kept across resets (s); null until one */
  bestTimeS: number | null;
};

/** A heist of `plan`, not started. */
export function newHeist(plan: HeistPlan): HeistState {
  return { planId: plan.id, phase: HeistPhase.IDLE, timeS: 0, seenCount: 0, bestTimeS: null };
}

/** Whether the heist is in progress, with or without the loot. */
export const heistRunning = (s: HeistState) => s.phase === HeistPhase.ON || s.phase === HeistPhase.CARRYING;

/** Whether the loot lies where the plan puts it: not in hand, and not taken away. */
export const lootInPlace = (s: HeistState) => s.phase !== HeistPhase.CARRYING && s.phase !== HeistPhase.ESCAPED;

/** Starts a heist that hasn't started. Returns whether it did; reset an ended one first. */
export function startHeist(s: HeistState, events: HeistEvent[]): boolean {
  if (s.phase !== HeistPhase.IDLE) return false;
  s.phase = HeistPhase.ON;
  events.push(HeistEvent.STARTED);
  return true;
}

const within = (spot: HeistSpot, x: number, z: number) => {
  const dx = x - spot.x,
    dz = z - spot.z;
  return dx * dx + dz * dz <= spot.reachM * spot.reachM;
};

/** Whether the player at (x, z) stands at the plan's start, where it is offered. */
export const atHeistStart = (plan: HeistPlan, x: number, z: number) => within(plan.start, x, z);

/**
 * One step of `dt` seconds with the player at (x, z): the clock runs, the loot is grabbed within its reach, and the
 * heist ends at the exit if the player carries it. At most one of those per step.
 */
export function stepHeist(
  s: HeistState,
  plan: HeistPlan,
  player: { x: number; z: number },
  dt: number,
  events: HeistEvent[],
): void {
  if (!heistRunning(s)) return;
  s.timeS += dt;
  if (s.phase === HeistPhase.ON) {
    if (within(plan.loot, player.x, player.z)) {
      s.phase = HeistPhase.CARRYING;
      events.push(HeistEvent.LOOTED);
    }
  } else if (within(plan.exit, player.x, player.z)) {
    s.phase = HeistPhase.ESCAPED;
    if (s.bestTimeS === null || s.timeS < s.bestTimeS) s.bestTimeS = s.timeS;
    events.push(HeistEvent.ESCAPED);
  }
}

/** Ends a running heist caught: the loot goes back. Returns whether it was running. */
export function caughtInHeist(s: HeistState, events: HeistEvent[]): boolean {
  if (!heistRunning(s)) return false;
  s.phase = HeistPhase.CAUGHT;
  events.push(HeistEvent.CAUGHT);
  return true;
}

/** Ends a running heist given up, as R or a knock-out does: the loot goes back. Returns whether it was running. */
export function abandonHeist(s: HeistState, events: HeistEvent[]): boolean {
  if (!heistRunning(s)) return false;
  s.phase = HeistPhase.ABANDONED;
  events.push(HeistEvent.ABANDONED);
  return true;
}

/** Counts one time the player was fully seen, while the heist runs: call it once per sighting, not each step they're seen. */
export function noteSeen(s: HeistState): void {
  if (heistRunning(s)) s.seenCount++;
}

/** Back to not started, the loot in place; the best time stays. */
export function resetHeist(s: HeistState): void {
  s.phase = HeistPhase.IDLE;
  s.timeS = 0;
  s.seenCount = 0;
}
