// Riding a horse (#97, lab horses): how one carries you, from your intent (sim/riding.ts RideIntent). Forward and back
// go and rein in, left and right turn it, as in a car; how fast you ask (the intent's pace: W alone, W with Shift, or how
// far a touch stick is pushed) picks its gait, and a gallop waits until you have asked for one a while. Faster than a real
// cold-blood, from the playtest: a gallop well past your run and the tractor, still under half a police car's top speed.
// Plain data and functions: horses-lab.ts calls it each step for the horse you ride.

import type { WorldBounds } from '#world/data';
import { wrap } from '#world/math';
import type { Rideable, RideIntent } from './riding';

type Point = { x: number; z: number };

/** The horse's gaits under a rider, slowest first. */
export const Gait = { STAND: 0, WALK: 1, TROT: 2, GALLOP: 3 } as const;
export type Gait = (typeof Gait)[keyof typeof Gait];

export const RIDE_WALK_MS = 3; // a horse's walk under a rider (m/s): a brisk one, a little slower than your own walk
export const RIDE_TROT_MS = 7; // its trot (m/s): near your run
export const RIDE_GALLOP_MS = 16; // its gallop, 58 km/h (m/s): twice your run, under half a police car's top speed
const GAIT_MS: Record<Gait, number> = {
  [Gait.STAND]: 0,
  [Gait.WALK]: RIDE_WALK_MS,
  [Gait.TROT]: RIDE_TROT_MS,
  [Gait.GALLOP]: RIDE_GALLOP_MS,
};
const BACK_MS = 1; // backing a step, with back held at a stand (m/s): off a fence or a wall it faces
const BACK_AFTER_S = 0.3; // back held this long at a stand before it backs, so reining in from a gallop never flips into a back (s)
export const GALLOP_HOLD_S = 1.5; // a gallop asked for this long before a trot breaks into one (s)
const ACCEL_MS2 = 3.5, // speeding up into a walk or a trot (m/s²)
  GALLOP_ACCEL_MS2 = 3.6, // from a trot up to the gallop: 7 to 16 m/s in 2.5 s (m/s²)
  EASE_MS2 = 4, // asked for less: down to the gait still asked for (m/s²)
  HALT_MS2 = 7.5; // back held: reined in, from a gallop to a stand in about 2 s (m/s²)
const TURN_MAX_RAD_S = 1.6, // its quickest turn, at a walk or a trot (rad/s)
  TURN_GRIP_MS2 = 10, // and how hard it can lean into one: at a gallop the turn is wider, a 51 m circle (m/s²)
  TURN_STAND_RAD_S = 1.4, // turning at a stand, on its haunches, as a car can't (rad/s)
  STANDING_MS = 0.3; // below this it turns as standing (m/s)
const ASK_MIN = 0.08; // forward or back less than this asks for nothing, as a stick's dead middle on foot (player.ts MOVE_MIN)
/** How fast you ask, as the intent's pace: from this it trots, and from this it gallops, after GALLOP_HOLD_S. */
export const PACE_TROT = 0.5,
  PACE_GALLOP = 0.9;
const PACE_GIVE = 0.05; // a thumb resting on a line between two gaits keeps the one it has
const BALK_MS = 6, // into a wall faster than this, head on, it stops dead (m/s)
  GLANCE = 0.5, // met squarer than this (about 30° off along it), it stops rather than turning along what it met
  SLIDE_KEEP = 0.6; // at a glance it keeps its speed along what it met: all of it along, this share nearer square
/** Its size, as walls and the other horses see it: a circle round its middle (m). It is 2.2 m long. */
export const HORSE_R_M = 0.9;
/** At or below this you step off; faster, getting off is a jump, and you land knocked flat (m/s): above its walk. */
export const STEP_OFF_MS = 3.2;

/** What a ridden horse keeps between steps: the gait you ask for, and how long you have asked. */
export interface Rein {
  gait: Gait;
  /** s a gallop has been asked for */
  rushS: number;
  /** s back has been held at a stand */
  backS: number;
}

export const newRein = (): Rein => ({ gait: Gait.STAND, rushS: 0, backS: 0 });

/** What the rules read from the world. */
export interface RideWorld {
  /** pushes the circle `o` (radius r, m) out of walls; true on contact (BuildingIndex.collide) */
  collide(o: Point, r: number): boolean;
  /** the world's [x0, z0, x1, z1] (m) */
  readonly bounds: Readonly<WorldBounds>;
  /** the other horses, each HORSE_R_M round, which it doesn't go through; the one ridden may be among them */
  readonly others: readonly Point[];
}

// the gait your intent asks for, before the wait for a gallop: a little give either side of each line, for the gait it has
function asked(rein: Readonly<Rein>, i: RideIntent): Gait {
  if (i.ahead <= ASK_MIN) return Gait.STAND;
  const line = (at: number, above: Gait) => (rein.gait >= above ? at - PACE_GIVE : at + PACE_GIVE);
  return i.pace >= line(PACE_GALLOP, Gait.GALLOP)
    ? Gait.GALLOP
    : i.pace >= line(PACE_TROT, Gait.TROT)
      ? Gait.TROT
      : Gait.WALK;
}

/** One step of the horse `k` under you: picks its gait, speeds it up or reins it in, turns it, and moves it, stopped by walls. */
export function rideHorse(k: Rideable, rein: Rein, i: RideIntent, dt: number, world: RideWorld) {
  const wish = asked(rein, i);
  // a gallop waits until you have asked for it long enough: a trot until then
  rein.rushS = wish === Gait.GALLOP ? rein.rushS + dt : 0;
  rein.gait = wish === Gait.GALLOP && rein.rushS < GALLOP_HOLD_S ? Gait.TROT : wish;
  const reining = i.ahead < -ASK_MIN;
  rein.backS = reining && k.v <= 0 ? rein.backS + dt : 0;
  const goal = rein.backS > BACK_AFTER_S ? -BACK_MS : reining ? Math.min(0, k.v) : GAIT_MS[rein.gait];
  if (k.v < goal) k.v = Math.min(goal, k.v + (goal > RIDE_TROT_MS ? GALLOP_ACCEL_MS2 : ACCEL_MS2) * dt);
  else if (k.v > goal) k.v = Math.max(goal, k.v - (reining ? HALT_MS2 : EASE_MS2) * dt);
  const sp = Math.abs(k.v),
    turn = sp < STANDING_MS ? TURN_STAND_RAD_S : Math.min(TURN_MAX_RAD_S, TURN_GRIP_MS2 / sp);
  k.h = wrap(k.h + Math.max(-1, Math.min(1, i.steer)) * turn * dt);
  const sx = k.x,
    sz = k.z,
    tx = k.x + Math.sin(k.h) * k.v * dt,
    tz = k.z - Math.cos(k.h) * k.v * dt;
  k.x = tx;
  k.z = tz;
  const [x0, z0, x1, z1] = world.bounds;
  k.x = Math.max(x0, Math.min(x1, k.x));
  k.z = Math.max(z0, Math.min(z1, k.z));
  world.collide(k, HORSE_R_M);
  for (const o of world.others) {
    if (o === k) continue;
    const dx = k.x - o.x,
      dz = k.z - o.z,
      d = Math.hypot(dx, dz),
      apart = 2 * HORSE_R_M;
    if (d >= apart || d < 1e-6) continue;
    k.x += (dx / d) * (apart - d);
    k.z += (dz / d) * (apart - d);
  }
  if (k.x !== tx || k.z !== tz) hitWall(k, sx, sz, tx, tz);
}

/** Something that isn't a wall (a car, loop.ts) pushed `k` off (x, z), where it stood: it stops, or turns along it, as at a wall. */
export const bumpHorse = (k: Rideable, x: number, z: number) => hitWall(k, x, z, x, z); // pushed only away from it: no step along it to undo

// pushed back from (tx, tz) by a wall, the world's edge or another horse, having started the step at (sx, sz): met squarely,
// or fast, it stops where it started along what it met, so pressing into a wall at a slant doesn't slide it there like a
// statue; at a glance it loses the speed it had into what it met, once, and turns along it, so the next step slides on
function hitWall(k: Rideable, sx: number, sz: number, tx: number, tz: number) {
  const nx = k.x - tx,
    nz = k.z - tz,
    n = Math.hypot(nx, nz);
  if (n < 1e-6 || k.v === 0) return;
  const way = Math.sign(k.v),
    ax = Math.sin(k.h) * way, // the way it moves: backwards while it backs
    az = -Math.cos(k.h) * way,
    into = -(ax * nx + az * nz) / n; // how square it met it: 1 head on, 0 along it
  if (into <= 0) return; // moving away from what pushed it
  if (into >= GLANCE || Math.abs(k.v) * into > BALK_MS) {
    k.v = 0;
    const ux = nx / n,
      uz = nz / n,
      dx = k.x - sx,
      dz = k.z - sz,
      along = dx * -uz + dz * ux; // how far the step went along what it met
    k.x -= -uz * along;
    k.z -= ux * along;
    return;
  }
  // along what it met: its way with the part into it taken out
  const lx = ax + (into * nx) / n,
    lz = az + (into * nz) / n,
    l = Math.hypot(lx, lz);
  k.v *= Math.sqrt(Math.max(0, 1 - into * into)) * (1 - (1 - SLIDE_KEEP) * into);
  if (l > 1e-6) k.h = Math.atan2(lx * way, -lz * way);
}
