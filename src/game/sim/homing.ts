// Homing shots: a gun whose shots home (the Guldärtpuffran's peas, #17) has it from one of its parts, as data
// (HomingSpec, a trait of the super scope in gun-builds.ts). A shot locks onto what it flies towards as it leaves, and
// after each bounce: the person, car or range target nearest its line of flight. It turns at most its spec's rate, and
// lets go of a target it has passed or that has slipped out of its cone, so one that steps aside can still dodge it.
// Plain data and functions: no three.js, no DOM.
import {
  MOOSE,
  MOVING_TARGETS,
  MoverKind,
  RANGE_X,
  RANGE_Z,
  rangeTargets,
  SLIDER_BOARD_M,
  SLIDER_HEIGHT_M,
  TARGET,
} from './shooting-range';

/** How a weapon's shots home: one of its characteristics, as data. */
export interface HomingSpec {
  /** the most a shot turns towards its target (rad/s) */
  readonly turnRadS: number;
  /** how far off its line of flight it locks onto a target (rad), on either side */
  readonly coneRad: number;
  /** how far away it locks on (m) */
  readonly reachM: number;
  /**
   * how far away it locks on the range's boards and moving targets, where that is farther than reachM (m): with none,
   * reachM holds for them too
   */
  readonly rangeReachM?: number;
  /** it flies this far straight before it turns, so it leaves the barrel where you aimed (m) */
  readonly armedM: number;
}

/** how high a shot aims above a person's feet, for a person of scale 1 (m): the middle of the body */
const PERSON_UP_M = 1;
/** and above a car's wheels (m) */
const CAR_UP_M = 0.8;

/** a 1 m range board's middle above the ground (m): what a board aims at that rangeTargets() doesn't list */
const BOARD_UP_M = TARGET.heightM - TARGET.boardM / 2;
/**
 * how high a shot aims on each standing board, in rangeTargets()' order, as HomeWorld's boards are (m): its own middle.
 * The boards past BOARD_GROWS_FROM_M are bigger and keep a 1 m board's bottom edge, so theirs is higher up
 */
const BOARD_UP_M_BY_BOARD = rangeTargets().map(t => t.heightM - t.boardM / 2);
/** how high a shot aims on each moving target, in MOVING_TARGETS' order (m): the middle of the moose's body, a slider's board */
const MOVER_UP_M = MOVING_TARGETS.map(m =>
  m.kind === MoverKind.MOOSE ? MOOSE.parts[0].y : SLIDER_HEIGHT_M - SLIDER_BOARD_M / 2,
);
/** the boards a pea looks at away from the range: none, one list for every shot */
const NO_BOARDS: readonly Home[] = [];
/** how far from the range's middle a pea looks for its boards at all (m): enough for any shot fired in a round */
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
  /** the range's moving targets where they are now, in MOVING_TARGETS' order */
  movers?: readonly Home[];
  /** the range's standing boards, in rangeTargets()' order, with the ones knocked over down; none without a physics world, which holds them */
  boards?: readonly Home[];
}

/**
 * Locks `s` onto the target nearest its line of flight, within the cone and reach, or onto none. The one you aim at is
 * on the line, so it wins over any beside it. It skips one too near and too far off to turn into: inside its turning
 * circle, where it would loop round past it. Its own speed sets the circle's size: from a moving car, the car's too.
 * It never homes on `ownCar`, the car it was fired from, even after a bounce, when a ricochet may still hit that car.
 */
export function lockHome(s: HomingShot, world: HomeWorld, spec: HomingSpec, ownCar?: unknown) {
  s.home = null;
  const flat = Math.hypot(s.vx, s.vz);
  if (flat < 1e-6) return;
  const turnM = Math.hypot(s.vx, s.vy, s.vz) / spec.turnRadS; // the turning circle's radius
  let bestOff = spec.coneRad;
  const consider = (t: Home, upM: number, reachM = spec.reachM) => {
    if (t.down || t === ownCar) return;
    const dx = t.x - s.x,
      dz = t.z - s.z,
      d = Math.hypot(dx, dz);
    if (d > reachM || d < 1e-3) return;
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
  const boards = Math.hypot(s.x - RANGE_X, s.z - RANGE_Z) < BOARDS_NEAR_M ? (world.boards ?? NO_BOARDS) : NO_BOARDS;
  const rangeReachM = Math.max(spec.reachM, spec.rangeReachM ?? 0);
  for (let k = 0; k < boards.length; k++) consider(boards[k], BOARD_UP_M_BY_BOARD[k] ?? BOARD_UP_M, rangeReachM);
  const movers = world.movers ?? [];
  for (let k = 0; k < movers.length; k++) consider(movers[k], MOVER_UP_M[k] ?? BOARD_UP_M, rangeReachM);
}

/**
 * Turns `s` towards its target over `dt` seconds, keeping its speed, once it is armed: flown its spec's stretch at its
 * own speed. A target that goes down, falls behind it or slips out of its cone lets it go: it flies on as it was, rather
 * than circle back to one it missed.
 */
export function steerHome(s: HomingShot, world: Pick<HomeWorld, 'groundAt'>, spec: HomingSpec, dt: number) {
  const t = s.home;
  if (!t) return;
  const tx = t.x - s.x,
    ty = world.groundAt(t.x, t.z) + (s.homeUpM ?? 0) - s.y,
    tz = t.z - s.z,
    toM = Math.hypot(tx, ty, tz),
    speed = Math.hypot(s.vx, s.vy, s.vz),
    flatTo = Math.hypot(tx, tz),
    flat = Math.hypot(s.vx, s.vz);
  // seen from above, as the lock looks: past the cone (or behind it, at π) it has missed
  const off =
    flatTo > 1e-3 && flat > 1e-6 ? Math.acos(Math.min(1, Math.max(-1, (tx * s.vx + tz * s.vz) / (flatTo * flat)))) : 0;
  if (t.down || off > spec.coneRad) {
    s.home = null;
    return;
  }
  if (s.lifeS * speed < spec.armedM) return;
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
