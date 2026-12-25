// Homing shots: a weapon whose shots home (the Guldärtpuffran's peas, #17) says how, as data (HomingSpec, on the
// weapon in shots.ts). A shot locks onto what it flies towards as it leaves, and after each bounce: the person, car or
// range board nearest its line of flight. It turns at most its spec's rate, so a target that steps aside can still
// dodge one. Plain data and functions: no three.js, no DOM.
import { RANGE_X, RANGE_Z, rangeTargets, TARGET } from './shooting-range';

/** How a weapon's shots home: one of its characteristics, as data. */
export interface HomingSpec {
  /** the most a shot turns towards its target (rad/s) */
  readonly turnRadS: number;
  /** how far off its line of flight it locks onto a target (rad), on either side */
  readonly coneRad: number;
  /** how far away it locks on (m) */
  readonly reachM: number;
  /** it flies this far straight before it turns, so it leaves the barrel where you aimed (m) */
  readonly armedM: number;
}

/** how high a shot aims above a person's feet, for a person of scale 1 (m): the middle of the body */
const PERSON_UP_M = 1;
/** and above a car's wheels (m) */
const CAR_UP_M = 0.8;

/** a range board's middle above the ground (m) */
const BOARD_UP_M = TARGET.heightM - TARGET.boardM / 2;
/** the range's standing boards, which a pea locks onto as onto people; one knocked over still draws it there */
const BOARDS: readonly { x: number; z: number }[] = rangeTargets().map(({ x, z }) => ({ x, z }));
/** how far from the range's middle a pea looks for its boards at all (m): past it, none is ever in reach */
const BOARDS_NEAR_M = 200;

/** What a shot homes on: a person's, car's or board's own object, followed as it moves (how high up it aims is the shot's homeUpM). */
export interface Home {
  readonly x: number;
  readonly z: number;
  readonly down?: boolean;
}

/** a homing shot, as the shots module has it */
interface HomingShot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  lifeS: number;
  home?: Home | null;
  homeUpM?: number;
}

/** what a shot can home on */
interface HomeWorld {
  groundAt(x: number, z: number): number;
  people: readonly { x: number; z: number; scale: number; down?: boolean }[];
  cars: readonly { x: number; z: number }[];
  /** the car the shot left, which it doesn't home on */
  passCar?: unknown;
}

/**
 * Locks `s` onto the target nearest its line of flight, within the cone and reach, or onto none. The one you aim at is
 * on the line, so it wins over any beside it. It skips one too near and too far off to turn into: inside its turning
 * circle, where it would loop round past it (`speedMs`, its weapon's speed, sets the circle's size).
 */
export function lockHome(s: HomingShot, world: HomeWorld, spec: HomingSpec, speedMs: number) {
  s.home = null;
  const flat = Math.hypot(s.vx, s.vz);
  if (flat < 1e-6) return;
  const turnM = speedMs / spec.turnRadS; // the turning circle's radius
  let bestOff = spec.coneRad;
  const consider = (t: Home, upM: number) => {
    if (t.down || t === world.passCar) return;
    const dx = t.x - s.x,
      dz = t.z - s.z,
      d = Math.hypot(dx, dz);
    if (d > spec.reachM || d < 1e-3) return;
    // the angle between the way it flies and the way to the target, seen from above
    const off = Math.acos(Math.min(1, Math.max(-1, (dx * s.vx + dz * s.vz) / (d * flat))));
    // a chord of the turning circle at `off` from the start is 2·r·sin(off) long, after the stretch flown straight
    if (d < 2 * turnM * Math.sin(off) + spec.armedM) return;
    if (off < bestOff) {
      bestOff = off;
      s.home = t;
      s.homeUpM = upM;
    }
  };
  for (const p of world.people) consider(p, PERSON_UP_M * p.scale);
  for (const c of world.cars) consider(c, CAR_UP_M);
  if (Math.hypot(s.x - RANGE_X, s.z - RANGE_Z) < BOARDS_NEAR_M) for (const b of BOARDS) consider(b, BOARD_UP_M);
}

/**
 * Turns `s` towards its target over `dt` seconds, keeping its speed, once it is armed (`speedMs`, its weapon's speed,
 * says how far it has flown). A target that goes down lets it go: it flies on as it was.
 */
export function steerHome(
  s: HomingShot,
  world: Pick<HomeWorld, 'groundAt'>,
  spec: HomingSpec,
  speedMs: number,
  dt: number,
) {
  const t = s.home;
  if (!t) return;
  if (t.down) {
    s.home = null;
    return;
  }
  if (s.lifeS * speedMs < spec.armedM) return;
  const tx = t.x - s.x,
    ty = world.groundAt(t.x, t.z) + (s.homeUpM ?? 0) - s.y,
    tz = t.z - s.z,
    toM = Math.hypot(tx, ty, tz),
    speed = Math.hypot(s.vx, s.vy, s.vz);
  if (toM < 1e-3 || speed < 1e-6) return;
  // unit vectors along the flight and to the target, and the angle between them
  const ax = s.vx / speed,
    ay = s.vy / speed,
    az = s.vz / speed,
    bx = tx / toM,
    by = ty / toM,
    bz = tz / toM,
    angle = Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by + az * bz))),
    turn = spec.turnRadS * dt;
  if (angle <= turn) {
    s.vx = bx * speed;
    s.vy = by * speed;
    s.vz = bz * speed;
    return;
  }
  // a turn by `turn` along the great circle from the flight to the target
  const sin = Math.sin(angle),
    ka = Math.sin(angle - turn) / sin,
    kb = Math.sin(turn) / sin;
  s.vx = (ax * ka + bx * kb) * speed;
  s.vy = (ay * ka + by * kb) * speed;
  s.vz = (az * ka + bz * kb) * speed;
}
