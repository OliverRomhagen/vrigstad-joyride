// EPA-lillebror's moves (#1538): the EPA gang's youngest, the hardest in the village to pin down, whose own way through
// Vrigstad is speed on the ground. Jump while running fires his sneakers: a burst of super speed for under a second, from a
// couple of charges that refill. Jump standing or walking is still a hop. A burst into a house's wall runs him up it,
// onto the roof when its edge is low enough (#1541): the roofs' own edge-grab (roofFloor) pulls him over.
// Plain data and functions: no DOM, no three.js. The `?lab=lillebror` page code (lillebror-lab.ts) steps it.
import type { FootInput } from '#game/player';

// Each number's unit, range and meaning are in registerCharacterTunables (character-tunables.ts), and only there, so
// they can't drift apart; the comments here keep the reasons.
export const LILLEBROR = {
  // three times his run, 24 m/s: as fast as a car through the village, so on foot he can leave one behind
  BURST_K: 3,
  BURST_S: 0.8, // 19 m in a burst: across Torget, not out of sight
  CHARGES: 2, // two in a row get him round a corner and away
  RECHARGE_S: 3.5, // a charge back in this long: a chase is bursts between runs, never one long sprint
  // pushed at least this far on the stick or keys, a run counts as a run he can burst from
  PUSH_MIN: 0.5,
  // a burst runs him up a wall whose roof's edge is at most this far above his feet: the village's houses, 5.5 m to the
  // eaves (a shed's 2.8 m), not a two-storey house's 6.5 m nor a block of flats
  WALL_RUN_MAX_M: 6,
  WALL_RUN_MIN_M: 1, // lower, a wall is a step: he stops at it as anyone does
  // he must run at the wall: the cosine of the most his way may be off straight at it (about 50 degrees)
  WALL_RUN_FACING: 0.65,
  WALL_RUN_OVER_M: 0.3, // he's launched to reach this far above the edge, so the edge-grab catches it on the way
};

/** His sneakers. `charges` is how many bursts he has, and counts up between whole ones as they refill. */
export interface LillebrorState {
  charges: number;
  /** seconds of burst left; 0 when he isn't bursting */
  burstS: number;
  /** how many bursts he has made, ever: what draws the start of one counts them */
  bursts: number;
  /** how many walls he has run up, ever */
  wallRuns: number;
}

export const newLillebror = (): LillebrorState => ({ charges: LILLEBROR.CHARGES, burstS: 0, bursts: 0, wallRuns: 0 });

/**
 * A burst meeting a wall, after the walk: whether he runs up it, as the speed up (m/s) that gets his feet just over its
 * roof's edge under `gravityMs2`, or 0. `edgeAboveM` is how high the edge is above his feet; `facing`, the cosine of the
 * angle between his way and straight at the wall. Running up ends the burst.
 */
export function wallRun(s: LillebrorState, edgeAboveM: number, facing: number, gravityMs2: number): number {
  const c = LILLEBROR;
  if (s.burstS <= 0 || facing < c.WALL_RUN_FACING || edgeAboveM < c.WALL_RUN_MIN_M || edgeAboveM > c.WALL_RUN_MAX_M)
    return 0;
  s.burstS = 0;
  s.wallRuns++;
  return Math.sqrt(2 * gravityMs2 * (edgeAboveM + c.WALL_RUN_OVER_M));
}

/** Ends a burst under way: he was put somewhere else (back at Torget, out of a car), not run there. */
export function settleLillebror(s: LillebrorState) {
  s.burstS = 0;
}

/**
 * One step of his sneakers, before the walk: how many times faster than his run he moves this step. A fresh Jump while
 * he runs on his floor, with a charge, starts a burst and takes the press, so he doesn't also hop.
 */
export function paceLillebror(s: LillebrorState, dt: number, input: FootInput): number {
  const c = LILLEBROR;
  if (s.burstS > 0) {
    s.burstS = Math.max(0, s.burstS - dt);
    input.jump = false; // no hop in a burst: at its pace a jump would carry him through a car's body
  } else s.charges = Math.min(c.CHARGES, s.charges + dt / c.RECHARGE_S); // they refill between bursts, not during one
  if (
    input.jump &&
    input.run &&
    input.push >= c.PUSH_MIN &&
    input.standing &&
    !input.wading &&
    s.burstS === 0 &&
    s.charges >= 1
  ) {
    s.charges -= 1;
    s.burstS = c.BURST_S;
    s.bursts++;
    input.jump = false;
  }
  return s.burstS > 0 ? c.BURST_K : 1;
}
