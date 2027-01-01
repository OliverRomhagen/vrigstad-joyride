// Lillebror's laps (#703): while nobody has borrowed his toys, he drives the RC car round Torget by remote, so something
// small and red buzzes about the square and draws you over to him. The loop is the car's time trial's gates
// (TORGET_TRIAL), which the level designer laid out round Torggrillen for this car, and two points more round the
// house (LAP_POINTS). Steered at a point ahead on the loop, slowed into its turns; it waits while someone is in its
// way, backs out when it is stuck or a car has held it up a while, and asks to be sent home when it is pushed far off
// the loop or can't get past. Plain maths on plain data, no three.js or DOM, metres and seconds; nothing allocated per
// step.
import { clamp, wrap } from '#world/math';
import type { Point } from '#world/roads';
import { bodyRadius, bodyReach, type CarBody, nearestBetweenSpines } from './car-body';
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
/**
 * m it must get from where it was within STUCK_S of driving with its way clear, or it is stuck, and backs out for BACK_S
 * with the wheel turned. Judged by how far it got, not by its speed: pinned against a wall or a car, drive() damps the
 * speed on each contact while the throttle tops it up, so a car going nowhere still shows about 2.65 m/s.
 */
const STUCK_PROGRESS_M = 0.5,
  STUCK_S = 1.5,
  BACK_S = 0.8;
/** m off the loop past which it looks for the nearest part of it again, and past which it is sent home */
const REJOIN_M = 2,
  HOME_M = 8;
/** backing out this many times in a row sends it home */
const MOST_BACKS = 3;
/** s a car in its way holds it up before it backs out to go round, as when it is stuck: a parked one never moves */
const CAR_WAIT_S = 5;
/** m/s under which it counts as stopped: it brakes for what is in its way only down to this, then rests */
const STOPPED_MS = 0.05;

/**
 * What is in the way of Lillebror's car, by how it deals with it: nothing; someone (you, a pedestrian, a cat), whom it
 * waits for as long as they stand there; or a car, which it waits for a while and then backs out to go round.
 */
export const LapBlock = { CLEAR: 'clear', SOMEONE: 'someone', CAR: 'car' } as const;
export type LapBlock = (typeof LapBlock)[keyof typeof LapBlock];

/**
 * The loop's own points round Torggrillen (m, x east, z south), where a player drives round what a straight line
 * between the gates goes through and the lap car follows the straight lines: by the house's north wall before the last
 * gate, so it keeps off the café tables there instead of cutting across one, and off the house's north-west corner
 * after it, so the way back to the first gate goes round the house, not through it.
 */
const BY_GRILL_NORTH_WALL: Point = [-15.8, 47.5],
  OFF_GRILL_NW_CORNER: Point = [-25, 46.2];
/** The loop's points: the time trial's gates in order, with its own two round Torggrillen. */
const GATE_POINTS = TORGET_TRIAL.rings.map((r): Point => [r.x, r.z]);
const LAP_POINTS: readonly Point[] = [
  ...GATE_POINTS.slice(0, -1),
  BY_GRILL_NORTH_WALL,
  GATE_POINTS.at(-1)!,
  OFF_GRILL_NW_CORNER,
];
/**
 * The loop, closed: its points in order, then the first two again, so the point ahead is found past the last one. Its
 * progress folds back by the point count once it is past them.
 */
export const LAP_LOOP: readonly Point[] = [...LAP_POINTS, ...LAP_POINTS.slice(0, 2)];
/** how many points the loop has once round: the gates and the two round Torggrillen, not only the gates */
const POINTS = LAP_POINTS.length;
/** m along the loop to where each segment starts, by its end vertex (1 to POINTS), and once round it (m) */
const SEG_START_M: number[] = [0, 0];
for (let i = 1; i <= POINTS; i++) {
  const [ax, az] = LAP_LOOP[i - 1]!,
    [bx, bz] = LAP_LOOP[i]!;
  SEG_START_M[i + 1] = SEG_START_M[i]! + Math.hypot(bx - ax, bz - az);
}
const LOOP_M = SEG_START_M[POINTS + 1]!;

// m along the loop of the point on segment seg nearest (x, z)
function lapAlongM(seg: number, x: number, z: number): number {
  const [ax, az] = LAP_LOOP[seg - 1]!,
    [bx, bz] = LAP_LOOP[seg]!,
    dx = bx - ax,
    dz = bz - az,
    len = Math.hypot(dx, dz);
  return SEG_START_M[seg]! + (len > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / len, 0, len) : 0);
}

// m from `fromM` forward to `toM` along the loop, the short way round: negative when toM is behind
function lapAheadM(fromM: number, toM: number): number {
  const d = toM - fromM;
  return d > LOOP_M / 2 ? d - LOOP_M : d < -LOOP_M / 2 ? d + LOOP_M : d;
}

/** Where the car is on its loop and what it is doing about being stuck: plain data, one per car. */
export interface LapState {
  /** the loop's vertex it is heading for (advanceOnRoute) */
  seg: number;
  /** where it was when it last made STUCK_PROGRESS_M of way, or last set off, and s of clear driving since (m, s) */
  checkX: number;
  checkZ: number;
  checkS: number;
  /** s left backing out, and which way the wheel is turned meanwhile */
  backS: number;
  backSteer: number;
  /** times it has backed out since it last got going */
  backs: number;
  /** s since its way cleared; it waits WAIT_AFTER_S before it sets off */
  clearS: number;
  /** s a car has held it up for */
  carWaitS: number;
  /**
   * m along the loop (lapAlongM) where it last backed out, from a car or stuck, or −1: only getting STUCK_PROGRESS_M
   * further along than that counts as past it, so a car, a kerb or a bin it can't get round sends it home after
   * MOST_BACKS, even when backing out leaves it off the loop beside the segment before
   */
  backAtM: number;
  /**
   * Whether the last time it asked to be sent home, it was because a car held it up past backing out: a parked car
   * would hold it up again on the next lap, so it waits at home for that car to move (rc-lab.ts)
   */
  heldByCar: boolean;
}

export const newLapState = (): LapState => ({
  seg: 1,
  checkX: 0,
  checkZ: 0,
  checkS: 0,
  backS: 0,
  backSteer: 0,
  backs: 0,
  clearS: 0,
  carWaitS: 0,
  backAtM: -1,
  heldByCar: false,
});

/** Whether the car is backing out: it drives backwards, so what is in its way is behind it (lapStep's `blocked`). */
export const lapBacking = (s: LapState): boolean => s.backS > 0;

// starts backing out, the wheel turned against `steer`; false when it has backed out too often and should go home
function backOut(s: LapState, steer: number): boolean {
  if (++s.backs > MOST_BACKS) return false;
  s.backS = BACK_S;
  s.backSteer = steer >= 0 ? -1 : 1; // backing out turns the nose the other way round
  return true;
}

// starts judging its progress again from where it is now: when it sets off, and each time it makes way
function checkFrom(s: LapState, car: LapCar) {
  s.checkX = car.x;
  s.checkZ = car.z;
  s.checkS = 0;
}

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

/** The segment of the loop nearest (x, z), by its end vertex, and how far it is (m), into `out`. */
export function nearestLapSeg(x: number, z: number, out: { seg: number; offM: number }): { seg: number; offM: number } {
  let seg = 1,
    best = Infinity;
  for (let i = 1; i <= POINTS; i++) {
    const d2 = segDist2(i, x, z);
    if (d2 < best) {
      best = d2;
      seg = i;
    }
  }
  out.seg = seg;
  out.offM = Math.sqrt(best);
  return out;
}

const _near = { seg: 1, offM: 0 };

/**
 * One step of Lillebror's driving: what the car is asked, into `out`. `blocked` says what is in the way it drives: ahead,
 * or behind while it backs out (lapBacking); it brakes for it. Returns false when the car should be sent home: pushed
 * far off its loop, or stuck or held up by a car past backing out.
 */
export function lapStep(car: LapCar, s: LapState, blocked: LapBlock, dt: number, out: LapIntent): boolean {
  out.throttle = 0;
  out.steer = 0;
  out.brake = false;
  // where it is on the loop: forward from where it was, or the nearest part again once pushed off it
  s.seg = advanceOnRoute(LAP_LOOP, s.seg, car.x, car.z);
  if (segDist2(s.seg, car.x, car.z) > REJOIN_M * REJOIN_M) {
    const near = nearestLapSeg(car.x, car.z, _near);
    if (near.offM > HOME_M) return false;
    s.seg = near.seg;
  }
  if (s.seg > POINTS) s.seg -= POINTS; // past the last point: round again from the first segment's end
  if (s.backS > 0) {
    s.backS -= dt;
    checkFrom(s, car); // backing out isn't driving on: its progress counts from where it stops
    if (blocked !== LapBlock.CLEAR) {
      out.brake = Math.abs(car.v) > STOPPED_MS; // something behind: it stops backing into it
      return true;
    }
    out.throttle = -1;
    out.steer = s.backSteer;
    return true;
  }
  if (blocked !== LapBlock.CLEAR) {
    s.clearS = 0;
    checkFrom(s, car); // nor is waiting
    out.brake = Math.abs(car.v) > STOPPED_MS;
    if (blocked === LapBlock.SOMEONE) {
      s.carWaitS = 0; // waits for someone as long as they stand there
      return true;
    }
    s.carWaitS += dt;
    if (s.carWaitS <= CAR_WAIT_S) return true;
    s.carWaitS = 0;
    // past the car, not past where it waited: it waits as soon as the car is within CAR_WAY_AHEAD_M of its nose, so
    // another approach can stop that much further on, short of the same car
    s.backAtM = (lapAlongM(s.seg, car.x, car.z) + CAR_WAY_AHEAD_M) % LOOP_M;
    if (backOut(s, 0)) return true;
    s.heldByCar = true;
    return false;
  }
  s.carWaitS = 0;
  s.clearS += dt;
  if (s.clearS < WAIT_AFTER_S) {
    checkFrom(s, car);
    out.brake = Math.abs(car.v) > STOPPED_MS;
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
  // stuck: going nowhere with its way clear, against a kerb, a bin, a wall or a car it didn't see
  s.checkS += dt;
  if (Math.hypot(car.x - s.checkX, car.z - s.checkZ) > STUCK_PROGRESS_M) {
    checkFrom(s, car);
    if (s.backAtM < 0 || lapAheadM(s.backAtM, lapAlongM(s.seg, car.x, car.z)) > STUCK_PROGRESS_M) {
      // going again, and further along the loop than where it last backed out, if it did
      s.backs = 0;
      s.backAtM = -1;
    }
  } else if (s.checkS > STUCK_S) {
    checkFrom(s, car);
    s.backAtM = lapAlongM(s.seg, car.x, car.z);
    return backOut(s, out.steer);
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

/**
 * m ahead of its nose that a car stops Lillebror's car, as for someone, and how far into the path its body would sweep
 * a car must reach (m): one alongside it, touching it or not, is left to the contacts and the stuck rule, since a way
 * wider than the car, or reaching back beside it, finds such a car both ahead and behind, and it could never move
 */
const CAR_WAY_AHEAD_M = STOP_AHEAD_M,
  CAR_WAY_INTO_M = 0.02;

// the way ahead of Lillebror's car, as a body as wide as the car: its rounded back end at the car's nose, its front
// CAR_WAY_AHEAD_M past it (car-body.ts: the spine is centred bodyAheadM ahead, and the ends are rounded by half the width)
const _wayT = { lengthM: 0, widthM: 0, bodyAheadM: 0 },
  _way: CarBody = { x: 0, z: 0, h: 0, T: _wayT },
  _onWay = { x: 0, z: 0 },
  _onCar = { x: 0, z: 0 };

/**
 * Whether car `o` is in the way of Lillebror's car `toy` driving heading h (its own heading, or turned round while it
 * backs out): any part of o's body, not only its middle, so a car across its way stops it however long it is.
 */
export function carInLapWay(toy: CarBody, h: number, o: CarBody): boolean {
  _wayT.lengthM = CAR_WAY_AHEAD_M;
  _wayT.widthM = toy.T.widthM;
  _wayT.bodyAheadM = toy.T.lengthM / 2 + CAR_WAY_AHEAD_M / 2;
  _way.x = toy.x;
  _way.z = toy.z;
  _way.h = h;
  const reach = bodyReach(_way) + bodyReach(o);
  if (Math.abs(o.x - toy.x) > reach || Math.abs(o.z - toy.z) > reach) return false;
  nearestBetweenSpines(_way, o, _onWay, _onCar);
  const r = bodyRadius(_way) + bodyRadius(o) - CAR_WAY_INTO_M;
  return (_onWay.x - _onCar.x) ** 2 + (_onWay.z - _onCar.z) ** 2 < r * r;
}
