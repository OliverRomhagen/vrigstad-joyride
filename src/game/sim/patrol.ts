// A patrol's round (the night heist, #1722): a police car nobody has sent after you drives a closed loop of road points
// at a crawl, or another car at a speed of its own, the way traffic follows its road in cars.ts: moved along the line,
// kept to the right, and eased round the corners, so it never sticks on a kerb. Plain data and functions, no three.js, no DOM.
import { clamp, wrap } from '#world/math';

/** A closed loop of road points (m), driven in order and from the last back to the first. */
export type PatrolRoute = readonly (readonly [x: number, z: number])[];

/** Where a patrol car is on its round: the leg it drives (from point `leg` to the next) and how far along it (m). */
export interface PatrolDrive {
  leg: number;
  t: number;
  /** its speed (m/s) */
  v: number;
  /** how long something has stood in its way (s); past PATROL_BLOCKED_S it drives through for PATROL_GHOST_S */
  blockedS: number;
  ghostS: number;
  /** the first step puts the car on the line at once, not eased onto it */
  first: boolean;
}

/** its crawl (m/s): about 18 km/h, slow enough to look into the dark, and a walk can keep up with it for a while */
export const PATROL_MS = 5;
/** a wary patrol, one that noticed something, slows to this share of its crawl, so you see it has */
export const WARY_SHARE = 0.4;
/** how fast it gets up to its crawl, and slows for what's ahead (m/s²) */
const PATROL_ACC_MS2 = 2;
export const PATROL_BRAKE_MS2 = 6;
/** it keeps this far right of the line (m), as traffic does on a street */
const KEEP_RIGHT_M = 1.4;
/** blocked this long (s), it drives through what blocks it for this long (s), as traffic does */
const PATROL_BLOCKED_S = 4,
  PATROL_GHOST_S = 3;
/** how quickly the car eases onto its spot on the line (1/s), and turns to face along it (1/s): traffic's */
const EASE_PLACE_PER_S = 7,
  EASE_TURN_PER_S = 5;
// what stops it: a car or a person on the line ahead
/** this far ahead along its way (m) … */
const PATROL_LOOK_M = 10;
/** … and this close to the line ahead (m) */
const PATROL_LOOK_SIDE_M = 1.8;

/** A patrol starting at point `leg` of its round. */
export const newPatrolDrive = (leg = 0): PatrolDrive => ({ leg, t: 0, v: 0, blockedS: 0, ghostS: 0, first: true });

/** Whether (x, z) stands in the way of a car at (car.x, car.z) facing `car.h`: ahead on its line, within the look. */
export function inPatrolWay(car: { x: number; z: number; h: number }, x: number, z: number): boolean {
  const fx = Math.sin(car.h),
    fz = -Math.cos(car.h),
    dx = x - car.x,
    dz = z - car.z,
    fw = dx * fx + dz * fz;
  return fw > 0 && fw < PATROL_LOOK_M && Math.abs(-dx * fz + dz * fx) < PATROL_LOOK_SIDE_M;
}

/**
 * One step (`dt`, s) of car `car` on its round `route`: its speed eases to `speedMs` (WARY_SHARE of it while `wary`), or
 * to a stop while `blocked` (something in its way, inPatrolWay), and it moves along the loop, kept right of the line.
 * Writes the car's place, heading and speed.
 */
export function stepPatrol(
  car: { x: number; z: number; h: number; vh: number; v: number },
  p: PatrolDrive,
  route: PatrolRoute,
  blocked: boolean,
  dt: number,
  wary = false,
  /** the speed it drives its round at (m/s): the police's crawl unless whoever drives it says otherwise */
  speedMs = PATROL_MS,
): void {
  if (p.ghostS > 0) p.ghostS -= dt;
  const stopping = blocked && p.ghostS <= 0;
  p.blockedS = stopping ? p.blockedS + dt : 0;
  if (p.blockedS > PATROL_BLOCKED_S) {
    p.blockedS = 0;
    p.ghostS = PATROL_GHOST_S;
  }
  p.v += clamp(
    (stopping ? 0 : wary ? speedMs * WARY_SHARE : speedMs) - p.v,
    -PATROL_BRAKE_MS2 * dt,
    PATROL_ACC_MS2 * dt,
  );
  p.t += p.v * dt;
  const n = route.length;
  let a = route[p.leg % n],
    b = route[(p.leg + 1) % n],
    len = Math.max(0.01, Math.hypot(b[0] - a[0], b[1] - a[1]));
  for (let g = 0; p.t >= len && g < n; g++) {
    p.t -= len;
    p.leg = (p.leg + 1) % n;
    a = route[p.leg];
    b = route[(p.leg + 1) % n];
    len = Math.max(0.01, Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const dx = (b[0] - a[0]) / len,
    dz = (b[1] - a[1]) / len,
    tx = a[0] + dx * p.t - dz * KEEP_RIGHT_M,
    tz = a[1] + dz * p.t + dx * KEEP_RIGHT_M,
    k = p.first ? 1 : Math.min(1, dt * EASE_PLACE_PER_S),
    heading = Math.atan2(dx, -dz);
  car.x += (tx - car.x) * k;
  car.z += (tz - car.z) * k;
  car.h = p.first ? heading : wrap(car.h + wrap(heading - car.h) * Math.min(1, dt * EASE_TURN_PER_S));
  car.vh = car.h;
  car.v = p.v;
  p.first = false;
}
