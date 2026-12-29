// Lillebror's laps (#703): while nobody has borrowed his toys, he drives the RC car round Torget by remote, so something
// small and red buzzes about the square and draws you over to him. The loop is the car's time trial's gates
// (TORGET_TRIAL), which the level designer laid out round Torggrillen for this car. Steered at a point ahead on the
// loop, slowed into its turns; it waits while someone is in its way, backs out when it is stuck, and asks to be sent
// home when it is pushed far off the loop. Plain maths on plain data, no three.js or DOM, metres and seconds; nothing
// allocated per step.
import { clamp, wrap } from '#world/math';
import type { Point } from '#world/roads';
import { advanceOnRoute, steerPoint } from './police-route';
import { TORGET_TRIAL } from './ring-course';

/** m/s the car cruises at on the straights: a lap in about half a minute, slower than a player racing it */
const LAP_CRUISE_MS = 5.5;
/** how much a turn slows it: at a heading error of TURN_FULL_RAD it runs at (1 − this) of the cruise */
const TURN_SLOW = 0.6;
const TURN_FULL_RAD = 1.2;
/** rad of heading error for full lock */
const STEER_FULL_RAD = 0.6;
/** m ahead it steers at, per m/s, between the two */
const LOOK_AHEAD_S = 0.45,
  LOOK_MIN_M = 1.2,
  LOOK_MAX_M = 3;
/** how hard the throttle chases the target speed, per m/s short of it */
const THROTTLE_K = 0.5;
/** m/s over the target speed at which it brakes */
const OVER_BRAKE_MS = 1;
/** s it waits after its way clears before it sets off again, so you see it wait for you */
const WAIT_AFTER_S = 0.5;
/** below this speed (m/s) for STUCK_S while its way is clear it is stuck, and backs out for BACK_S with the wheel turned */
const STUCK_MS = 0.3,
  STUCK_S = 1.5,
  BACK_S = 0.8;
/** m off the loop past which it looks for the nearest part of it again, and past which it is sent home */
const REJOIN_M = 2,
  HOME_M = 8;
/** backing out this many times in a row sends it home */
const MOST_BACKS = 3;

/**
 * The loop, closed: the gates in order, then the first two again, so the point ahead is found past the last gate. Its
 * progress folds back by the gate count once it is past them.
 */
export const LAP_LOOP: readonly Point[] = [...TORGET_TRIAL.rings, ...TORGET_TRIAL.rings.slice(0, 2)].map(
  (r): Point => [r.x, r.z],
);
const GATES = TORGET_TRIAL.rings.length;

/** Where the car is on its loop and what it is doing about being stuck: plain data, one per car. */
export interface LapState {
  /** the loop's vertex it is heading for (advanceOnRoute) */
  seg: number;
  /** s it has been stuck with its way clear */
  stuckS: number;
  /** s left backing out, and which way the wheel is turned meanwhile */
  backS: number;
  backSteer: number;
  /** times it has backed out since it last got going */
  backs: number;
  /** s since its way cleared; it waits WAIT_AFTER_S before it sets off */
  clearS: number;
}

export const newLapState = (): LapState => ({ seg: 1, stuckS: 0, backS: 0, backSteer: 0, backs: 0, clearS: 0 });

/** The car as the laps read it: where it is, its heading (0 north, clockwise) and its speed along it (m/s). */
export interface LapCar {
  readonly x: number;
  readonly z: number;
  readonly h: number;
  readonly v: number;
}

/** What the laps ask of the car this step: drive()'s throttle (−1 to 1), steer (−1 to 1, right positive) and brake. */
export interface LapIntent {
  throttle: number;
  steer: number;
  brake: boolean;
}

const _ahead = { x: 0, z: 0 };

// squared distance from (x, z) to segment i of the loop
function segDist2(i: number, x: number, z: number): number {
  const [ax, az] = LAP_LOOP[i - 1]!,
    [bx, bz] = LAP_LOOP[i]!,
    dx = bx - ax,
    dz = bz - az,
    len2 = dx * dx + dz * dz,
    t = len2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / len2, 0, 1) : 0,
    px = ax + dx * t - x,
    pz = az + dz * t - z;
  return px * px + pz * pz;
}

/** The segment of the loop nearest (x, z), by its end vertex, and how far it is (m). */
export function nearestLapSeg(x: number, z: number): { seg: number; offM: number } {
  let seg = 1,
    best = Infinity;
  for (let i = 1; i <= GATES; i++) {
    const d2 = segDist2(i, x, z);
    if (d2 < best) {
      best = d2;
      seg = i;
    }
  }
  return { seg, offM: Math.sqrt(best) };
}

/**
 * One step of Lillebror's driving: what the car is asked, into `out`. `blocked` says someone is in its way, and it
 * brakes and waits. Returns false when the car should be sent home: pushed far off its loop, or stuck past backing out.
 */
export function lapStep(car: LapCar, s: LapState, blocked: boolean, dt: number, out: LapIntent): boolean {
  out.throttle = 0;
  out.steer = 0;
  out.brake = false;
  // where it is on the loop: forward from where it was, or the nearest part again once pushed off it
  s.seg = advanceOnRoute(LAP_LOOP, s.seg, car.x, car.z);
  if (segDist2(s.seg, car.x, car.z) > REJOIN_M * REJOIN_M) {
    const near = nearestLapSeg(car.x, car.z);
    if (near.offM > HOME_M) return false;
    s.seg = near.seg;
  }
  if (s.seg > GATES) s.seg -= GATES; // past the last gate: round again from the first segment's end
  if (s.backS > 0) {
    s.backS -= dt;
    out.throttle = -1;
    out.steer = s.backSteer;
    return true;
  }
  if (blocked) {
    s.clearS = 0;
    s.stuckS = 0;
    out.brake = Math.abs(car.v) > 0.05;
    return true;
  }
  s.clearS += dt;
  if (s.clearS < WAIT_AFTER_S) {
    out.brake = Math.abs(car.v) > 0.05;
    return true;
  }
  const look = clamp(Math.abs(car.v) * LOOK_AHEAD_S, LOOK_MIN_M, LOOK_MAX_M),
    at = steerPoint(LAP_LOOP, s.seg, car.x, car.z, look, _ahead),
    err = wrap(Math.atan2(at.x - car.x, -(at.z - car.z)) - car.h),
    target = LAP_CRUISE_MS * (1 - TURN_SLOW * Math.min(1, Math.abs(err) / TURN_FULL_RAD));
  out.steer = clamp(err / STEER_FULL_RAD, -1, 1);
  out.throttle = clamp((target - car.v) * THROTTLE_K, -1, 1);
  if (car.v > target + OVER_BRAKE_MS) {
    out.throttle = 0;
    out.brake = true;
  }
  // stuck: going nowhere with its way clear, against a kerb, a bin or a wall
  if (Math.abs(car.v) < STUCK_MS) {
    s.stuckS += dt;
    if (s.stuckS > STUCK_S) {
      s.stuckS = 0;
      if (++s.backs > MOST_BACKS) return false;
      s.backS = BACK_S;
      s.backSteer = out.steer >= 0 ? -1 : 1; // backing out turns the nose the other way round
    }
  } else if (car.v > 1) {
    s.stuckS = 0;
    s.backs = 0;
  }
  return true;
}

/** m ahead of its nose, and how far either side of straight ahead (rad), that someone stops Lillebror's car */
const STOP_AHEAD_M = 2.5,
  STOP_HALF_RAD = 0.5;
/** m from the car in any direction that someone stops it */
const STOP_BESIDE_M = 0.8;

/** Whether someone at (px, pz) is in the way of the car at (x, z) heading h: just ahead of its nose, or right beside it. */
export function inLapWay(x: number, z: number, h: number, px: number, pz: number): boolean {
  const dx = px - x,
    dz = pz - z,
    d = Math.hypot(dx, dz);
  if (d < STOP_BESIDE_M) return true;
  return d < STOP_AHEAD_M && Math.abs(wrap(Math.atan2(dx, -dz) - h)) < STOP_HALF_RAD;
}
