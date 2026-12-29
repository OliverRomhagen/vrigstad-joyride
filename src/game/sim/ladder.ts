// Climbing a ladder (#2603): the diving tower's and the jetty's bathing ladders (world/diving-tower.ts). You get on at a
// landing by pushing into the ladder, the stick along its facing climbs or comes down, pushing towards a landing at its
// height steps you off there, and Jump lets go. Plain data and functions: the loop owns the state and places you.
import type { Ladder } from '#world/diving-tower';

/** how fast you climb (m of height a second): the tower's 2.6 m in under 2 s */
export const CLIMB_LADDER_MS = 1.5;
/** letting go puts you this far back off the ladder (m), clear of its rungs, to fall from where you were */
export const LET_GO_M = 0.4;
/** your middle hangs this far back off the ladder's line (m), so the body is behind the rungs, not in them */
const BODY_BACK_M = 0.3;
/** a landing is in reach this far round its spot (m), and with your feet this near its height (m) */
const GRAB_R_M = 0.6,
  GRAB_Y_M = 0.3;
/** pushing less than this (0 to 1) neither takes a ladder nor steps off it, and a share of it along the ladder under ALONG_MIN doesn't climb */
const PUSH_MIN = 0.3,
  ALONG_MIN = 0.2;
/** pushing within this of the way to (or from) a landing counts as towards it: cos 50° */
const TOWARDS_COS = Math.cos((50 * Math.PI) / 180);
/** a landing beside the ladder (the low platform) takes you within this of its height (m) */
const SIDE_REACH_M = 0.2;
/** the climbing pose's cycle per metre climbed (rad): a hand over hand about every 0.6 m */
const PHASE_PER_M = 10;

/** Who is on which ladder: `ladder` its index (-1 on none), `t` how high up it the feet are (m), `phase` the pose's cycle. */
export interface ClimbState {
  ladder: number;
  t: number;
  phase: number;
}

/** How a step on a ladder ended: still on it, stepped off at a landing, or let go to fall. */
export const ClimbEnd = { NONE: 0, LANDING: 1, LET_GO: 2 } as const;
export type ClimbEnd = (typeof ClimbEnd)[keyof typeof ClimbEnd];

/** Where a climb step leaves you: your middle (x, z), your feet's height (world m), and the landing you stepped to (-1 for none). */
export interface ClimbAt {
  x: number;
  z: number;
  feetY: number;
  landing: number;
}

// how much of heading `way`'s push points along (dx, dz): x grows with sin(way), z falls with cos(way)
const towards = (way: number, dx: number, dz: number) => Math.sin(way) * dx - Math.cos(way) * dz;

/**
 * Takes the ladder whose landing you stand at, feet at `feetY` (world m), pushing (`push`, 0 to 1) the way `way` (a
 * heading, null for none) into the ladder: writes it and how high up you start to `state`. False when none is in reach.
 */
export function grab(
  state: ClimbState,
  ladders: readonly Ladder[],
  x: number,
  z: number,
  feetY: number,
  way: number | null,
  push: number,
) {
  if (way === null || push <= PUSH_MIN) return false;
  for (let i = 0; i < ladders.length; i++) {
    const L = ladders[i];
    for (const l of L.landings) {
      if (Math.abs(feetY - (L.y + l.t)) > GRAB_Y_M || Math.hypot(x - l.x, z - l.z) > GRAB_R_M) continue;
      if (towards(way, -l.wx, -l.wz) < TOWARDS_COS) continue;
      state.ladder = i;
      state.t = l.t;
      return true;
    }
  }
  return false;
}

/**
 * One step on `ladder`: Jump lets go; pushing towards a landing beside it at its height steps you off there; else the
 * push along its facing climbs and against it comes down, and climbing past its top or down to its foot steps you off
 * there. Writes where that leaves you to `out`, and takes you off the ladder (`state.ladder` -1) when it ends.
 */
export function climb(
  state: ClimbState,
  ladder: Ladder,
  way: number | null,
  push: number,
  jump: boolean,
  dt: number,
  out: ClimbAt,
): ClimbEnd {
  out.landing = -1;
  if (jump) {
    place(ladder, state.t, BODY_BACK_M + LET_GO_M, out);
    state.ladder = -1;
    return ClimbEnd.LET_GO;
  }
  let along = 0;
  if (way !== null && push > PUSH_MIN) {
    for (let i = 0; i < ladder.landings.length; i++) {
      const l = ladder.landings[i];
      if (l.t <= 0 || l.t >= ladder.rise || Math.abs(state.t - l.t) > SIDE_REACH_M) continue;
      if (towards(way, l.wx, l.wz) >= TOWARDS_COS) return land(state, ladder, i, out);
    }
    along = push * towards(way, ladder.fx, ladder.fz);
  }
  if (Math.abs(along) >= ALONG_MIN) {
    const t = Math.min(ladder.rise, Math.max(0, state.t + along * CLIMB_LADDER_MS * dt));
    state.phase += Math.abs(t - state.t) * PHASE_PER_M;
    state.t = t;
    if (along > 0 && t >= ladder.rise) return land(state, ladder, ladder.landings.length - 1, out);
    if (along < 0 && t <= 0) return land(state, ladder, 0, out);
  }
  place(ladder, state.t, BODY_BACK_M, out);
  return ClimbEnd.NONE;
}

// your middle `back` m behind the ladder's line, `t` m up it
function place(ladder: Ladder, t: number, back: number, out: ClimbAt) {
  const k = ladder.rise > 0 ? (ladder.run * t) / ladder.rise - back : -back;
  out.x = ladder.x + ladder.fx * k;
  out.z = ladder.z + ladder.fz * k;
  out.feetY = ladder.y + t;
}

function land(state: ClimbState, ladder: Ladder, i: number, out: ClimbAt) {
  const l = ladder.landings[i];
  out.x = l.x;
  out.z = l.z;
  out.feetY = ladder.y + l.t;
  out.landing = i;
  state.ladder = -1;
  return ClimbEnd.LANDING;
}
