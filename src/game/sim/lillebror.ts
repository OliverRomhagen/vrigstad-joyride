// EPA-lillebror's moves (#1538): the EPA gang's youngest, the hardest in the village to pin down, whose own way through
// Vrigstad is speed on the ground. Jump while running fires his sneakers: a burst of super speed for under a second, from a
// couple of charges that refill. Jump standing or walking is still a hop.
// A burst into a wall runs him up it a set height (#1541). A lower wall he runs past the top of, keeping his speed, out
// over the roof; a higher one he slides back down, unless its edge is close enough at the top to grab. Each burst leaves
// an afterimage of him where it starts, which the police chase for a moment instead of him (#1542): the trickster's move.
// Plain data and functions: no DOM, no three.js. The `?character=lillebror` page code (lillebror-lab.ts) steps it.
import type { FootInput, HopStep, PlayerState } from '#game/player';

/**
 * how big he is on foot, as a share of a grown-up: about 1.35 m with his cap, a kid beside the box person's 2 m. His
 * model is drawn at it (render/lillebror-body.ts), and his muzzle and reach follow it (shots.ts, pickadoll.ts)
 */
export const KID_SCALE = 0.66;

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
  // every wall run takes him this high: past a house's 5.5 m eaves with speed to spare, a little short of a block of flats
  WALL_RUN_M: 7,
  WALL_RUN_MIN_M: 1, // a wall's edge lower than this is a step: he stops at it as anyone does
  // he runs at the wall within about 65 degrees of straight at it: forgiving, as long as it isn't a glance along it
  WALL_RUN_FACING: 0.4,
  WALL_RUN_LATE_S: 0.25, // a wall met this soon after a burst ends still counts, so a burst that falls just short isn't lost
  // past the top of a wall, the burst picks up again for this long at least, so he runs on out over the roof
  WALL_PAST_S: 0.35,
  WALL_SLIDE_MS: 2.5, // short of a high wall's top, he slides down it no faster than this
  // a burst leaves an afterimage the police chase this long (#1542): long enough to round a corner, short of the 18 s it
  // takes to lose them, so it helps an escape without being one
  DECOY_S: 2,
};

/** Where a wall run is: up the wall, or sliding back down a wall too high; NONE off any wall. */
export const WallRun = { NONE: 'none', UP: 'up', SLIDE: 'slide' } as const;
export type WallRun = (typeof WallRun)[keyof typeof WallRun];

/** His sneakers. `charges` is how many bursts he has, and counts up between whole ones as they refill. */
export interface LillebrorState {
  charges: number;
  /** seconds of burst left; 0 when he isn't bursting */
  burstS: number;
  /** seconds since a burst ended */
  sinceBurstS: number;
  /** how many bursts he has made, ever: what draws the start of one counts them */
  bursts: number;
  wall: WallRun;
  /** on a wall: how high its roof's edge is above the ground under him (m) */
  wallEdgeM: number;
  /** on a wall: the burst he gets back once past its top (s) */
  wallKeepS: number;
  /** how many walls he has run up, ever */
  wallRuns: number;
}

export const newLillebror = (): LillebrorState => ({
  charges: LILLEBROR.CHARGES,
  burstS: 0,
  sinceBurstS: Number.POSITIVE_INFINITY,
  bursts: 0,
  wall: WallRun.NONE,
  wallEdgeM: 0,
  wallKeepS: 0,
  wallRuns: 0,
});

/**
 * A burst meeting a wall, standing, after the walk: whether he runs up it, as the speed up (m/s) that takes him
 * WALL_RUN_M up under `gravityMs2`, or 0. `edgeAboveM` is how high its roof's edge is above his feet, `feetM` how high
 * his feet are above the ground, `way` the way he moves this step (rad, 0 is north; null standing still), and `into`
 * the way into the wall. His way, not where his model faces, which turns after it: a burst that swerves into a wall at
 * the last moment runs up it. The burst stops while he runs up, and picks up again past the top.
 */
export function wallRun(
  s: LillebrorState,
  edgeAboveM: number,
  feetM: number,
  way: number | null,
  into: { readonly nx: number; readonly nz: number },
  gravityMs2: number,
): number {
  const c = LILLEBROR;
  const bursting = s.burstS > 0 || s.sinceBurstS <= c.WALL_RUN_LATE_S;
  if (!bursting || s.wall !== WallRun.NONE || way === null || edgeAboveM < c.WALL_RUN_MIN_M) return 0;
  if (Math.sin(way) * into.nx - Math.cos(way) * into.nz < c.WALL_RUN_FACING) return 0; // the cosine to straight at it
  const upMs = Math.sqrt(2 * gravityMs2 * c.WALL_RUN_M);
  if (!(upMs > 0)) return 0; // a run up no height (wall-run-height tuned to 0) is none: his burst goes on
  s.wall = WallRun.UP;
  s.wallEdgeM = feetM + edgeAboveM;
  s.wallKeepS = Math.max(s.burstS, c.WALL_PAST_S);
  s.burstS = 0;
  s.wallRuns++;
  return upMs;
}

/**
 * One step of a wall run, after the walk and before the floor: past the edge, still at the wall, he gets his burst back
 * and runs on over the roof (not when he ran off its end and past a corner); stopped short of it he slides down, slowly,
 * while `touching` the wall. Writes this step's hop into `how`, which comes in as his usual one: whether he may grab a
 * roof's edge (not on his way up, when he runs past it instead), and, sliding, a pull down that leaves him at
 * WALL_SLIDE_MS by the step's end and never past it, since the hop applies it after this step.
 */
export function stepWall(
  s: LillebrorState,
  p: PlayerState,
  standing: boolean,
  touching: boolean,
  dt: number,
  how: HopStep,
) {
  const c = LILLEBROR;
  if (s.wall === WallRun.UP) {
    if (p.y >= s.wallEdgeM) {
      s.wall = WallRun.NONE;
      if (touching) s.burstS = s.wallKeepS; // past the top at the wall: out over the roof at his burst's pace
    } else if (p.vy <= 0) s.wall = WallRun.SLIDE; // as high as he goes, and still short of the top
  }
  if (s.wall === WallRun.SLIDE) {
    if (standing || !touching) s.wall = WallRun.NONE;
    else {
      p.vy = Math.max(p.vy, -c.WALL_SLIDE_MS);
      // only as much of the pull as takes him down to the slide's speed: none once he's at it
      if (dt > 0) how.gravityMs2 = Math.min(how.gravityMs2, (p.vy + c.WALL_SLIDE_MS) / dt);
    }
  }
  how.grabsEdges = s.wall !== WallRun.UP;
}

/** Ends a burst or a wall run under way: he was put somewhere else (back at Torget, out of a car), not run there. */
export function settleLillebror(s: LillebrorState) {
  s.burstS = 0;
  s.sinceBurstS = Number.POSITIVE_INFINITY;
  s.wall = WallRun.NONE;
}

/**
 * One step of his sneakers, before the walk: how many times faster than his run he moves this step. A fresh Jump while
 * he runs on his floor, with a charge, starts a burst and takes the press, so he doesn't also hop. `hopsInBurst` lets a
 * later press in the burst hop, for a rocket that takes off from it.
 */
export function paceLillebror(s: LillebrorState, dt: number, input: FootInput, hopsInBurst = false): number {
  const c = LILLEBROR;
  let hops = false; // a press that ends a burst in a hop doesn't start the next burst
  if (s.burstS > 0) {
    s.burstS = Math.max(0, s.burstS - dt);
    s.sinceBurstS = 0;
    // no hop in a burst: at its pace a jump would carry him through a car's body. With a rocket on his back
    // (`hopsInBurst`, ?lab=powers) a second press hops and ends the burst, so the rocket takes off from a run at a
    // run's pace; in the air the press is left for the rocket's boost, as a hop can't start there anyway
    hops = input.standing && input.jump && hopsInBurst;
    if (hops) s.burstS = 0;
    else if (input.standing) input.jump = false;
  } else {
    s.sinceBurstS += dt;
    if (s.wall === WallRun.NONE) s.charges = Math.min(c.CHARGES, s.charges + dt / c.RECHARGE_S); // between bursts, not during one
  }
  if (
    !hops &&
    input.jump &&
    input.run &&
    input.push >= c.PUSH_MIN &&
    input.standing &&
    !input.wading &&
    s.burstS === 0 &&
    s.wall === WallRun.NONE &&
    s.charges >= 1
  ) {
    s.charges -= 1;
    s.burstS = c.BURST_S;
    s.bursts++;
    input.jump = false;
  }
  return s.burstS > 0 ? c.BURST_K : 1;
}
