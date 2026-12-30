// Riding a horse (#97, lab horses): how one carries you, from your intent (sim/riding.ts RideIntent). Steered as a car is:
// forward and back go and rein in, left and right turn it. It walks; Shift trots it, and Shift held a while longer breaks
// it into a gallop. On a touch stick, how far you push picks the gait instead, with the same wait before a gallop. A
// cold-blood at its real speeds, from the systems-designer agent: a gallop beats your run and the tractor, never a police
// car on a road. Plain data and functions: horses-lab.ts calls it each step for the horse you ride.

import type { WorldBounds } from '#world/data';
import { wrap } from '#world/math';
import type { Rideable, RideIntent } from './riding';

type Point = { x: number; z: number };

/** The horse's gaits under a rider, slowest first. */
export const Gait = { STAND: 0, WALK: 1, TROT: 2, GALLOP: 3 } as const;
export type Gait = (typeof Gait)[keyof typeof Gait];

export const RIDE_WALK_MS = 2; // a farm horse's walk under a rider (m/s): slower than your own walk, a cold-blood's
export const RIDE_TROT_MS = 4.5; // its trot (m/s)
export const RIDE_GALLOP_MS = 12; // its gallop, 43 km/h (m/s): 1.5 times your run, a third of a police car's top speed
const GAIT_MS: Record<Gait, number> = {
  [Gait.STAND]: 0,
  [Gait.WALK]: RIDE_WALK_MS,
  [Gait.TROT]: RIDE_TROT_MS,
  [Gait.GALLOP]: RIDE_GALLOP_MS,
};
const BACK_MS = 0.8; // backing a step, with S held at a stand (m/s): off a fence or a wall it faces
const BACK_AFTER_S = 0.3; // S held this long at a stand before it backs, so reining in from a gallop never flips into a back (s)
export const GALLOP_HOLD_S = 1.5; // Shift held this long, from the press, before a trot breaks into a gallop (s)
const ACCEL_MS2 = 2.5, // speeding up into a walk or a trot (m/s²)
  GALLOP_ACCEL_MS2 = 3, // from a trot up to the gallop: 4.5 to 12 m/s in 2.5 s (m/s²)
  EASE_MS2 = 3, // a key let go: down to the gait still asked for (m/s²)
  HALT_MS2 = 6; // S held: reined in, from a gallop to a stand in 2 s (m/s²)
const TURN_MAX_RAD_S = 1.4, // its quickest turn, at a walk or a trot (rad/s)
  TURN_GRIP_MS2 = 8, // and how hard it can lean into one: at a gallop the turn is wider, an 18 m circle (m/s²)
  TURN_STAND_RAD_S = 1.2, // turning at a stand, on its haunches, as a car can't (rad/s)
  STANDING_MS = 0.3; // below this it turns as standing (m/s)
const STICK_MIN = 0.08, // a stick pushed less than this asks for nothing, as on foot (player.ts MOVE_MIN)
  STICK_TROT = 0.5, // pushed this far, it trots
  STICK_GALLOP = 0.9, // and this far, it gallops, after GALLOP_HOLD_S as with Shift
  STICK_HYST = 0.05; // a thumb resting on a line between two gaits keeps the one it has
const BALK_MS = 6, // into a wall faster than this, head on, it stops dead (m/s)
  SLIDE_KEEP = 0.6; // otherwise, meeting it nearly square, it keeps this share of its speed along it
/** Its size, as walls see it: a circle round its middle (m). It is 2.2 m long, so its nose and tail reach a little past. */
export const HORSE_R_M = 0.9;
/** At or below this you step off; faster, getting off is a jump, and you land knocked flat (m/s): its walk, not its trot. */
export const STEP_OFF_MS = 2.6;

/** What a ridden horse keeps between steps: the gait you ask for, and how long you have asked. */
export interface Rein {
  gait: Gait;
  /** s Shift (or the stick pushed to a gallop) has been held */
  rushS: number;
  /** s S has been held at a stand */
  backS: number;
}

export const newRein = (): Rein => ({ gait: Gait.STAND, rushS: 0, backS: 0 });

/** What the rules read from the world. */
export interface RideWorld {
  /** pushes the circle `o` (radius r, m) out of walls; true on contact (BuildingIndex.collide) */
  collide(o: Point, r: number): boolean;
  /** the world's [x0, z0, x1, z1] (m) */
  readonly bounds: Readonly<WorldBounds>;
}

// the gait your intent asks for, before the wait for a gallop
function asked(rein: Readonly<Rein>, i: RideIntent): Gait {
  if (i.ahead <= STICK_MIN) return Gait.STAND;
  if (!i.stick) return i.rush ? Gait.GALLOP : Gait.WALK;
  // a stick: its push, with a little give either side of each line for the gait it already has
  const give = (line: number, above: Gait) => (rein.gait >= above ? line - STICK_HYST : line + STICK_HYST);
  return i.ahead >= give(STICK_GALLOP, Gait.GALLOP)
    ? Gait.GALLOP
    : i.ahead >= give(STICK_TROT, Gait.TROT)
      ? Gait.TROT
      : Gait.WALK;
}

/** One step of the horse `k` under you: picks its gait, speeds it up or reins it in, turns it, and moves it, stopped by walls. */
export function rideHorse(k: Rideable, rein: Rein, i: RideIntent, dt: number, world: RideWorld) {
  const wish = asked(rein, i);
  // a gallop waits until you have asked for it long enough: a trot until then
  rein.rushS = wish === Gait.GALLOP ? rein.rushS + dt : 0;
  rein.gait = wish === Gait.GALLOP && rein.rushS < GALLOP_HOLD_S ? Gait.TROT : wish;
  const reining = i.ahead < -STICK_MIN;
  rein.backS = reining && k.v <= 0 ? rein.backS + dt : 0;
  const goal = rein.backS > BACK_AFTER_S ? -BACK_MS : reining ? Math.min(0, k.v) : GAIT_MS[rein.gait];
  if (k.v < goal) k.v = Math.min(goal, k.v + (goal > RIDE_TROT_MS ? GALLOP_ACCEL_MS2 : ACCEL_MS2) * dt);
  else if (k.v > goal) k.v = Math.max(goal, k.v - (reining ? HALT_MS2 : EASE_MS2) * dt);
  const sp = Math.abs(k.v),
    turn = sp < STANDING_MS ? TURN_STAND_RAD_S : Math.min(TURN_MAX_RAD_S, TURN_GRIP_MS2 / sp);
  k.h = wrap(k.h + Math.max(-1, Math.min(1, i.steer)) * turn * dt);
  const ax = Math.sin(k.h),
    az = -Math.cos(k.h),
    tx = k.x + ax * k.v * dt,
    tz = k.z + az * k.v * dt;
  k.x = tx;
  k.z = tz;
  const [x0, z0, x1, z1] = world.bounds;
  k.x = Math.max(x0, Math.min(x1, k.x));
  k.z = Math.max(z0, Math.min(z1, k.z));
  if (world.collide(k, HORSE_R_M) || k.x !== tx || k.z !== tz) hitWall(k, tx, tz, ax, az);
}

// pushed back from (tx, tz) by a wall: head on and fast it stops dead, otherwise it slides along, slower
function hitWall(k: Rideable, tx: number, tz: number, ax: number, az: number) {
  const px = k.x - tx,
    pz = k.z - tz,
    d = Math.hypot(px, pz);
  if (d < 1e-6) return;
  const into = -(ax * px + az * pz) / d, // how square it met the wall: 1 head on, 0 along it
    sign = Math.sign(k.v);
  if (Math.abs(k.v) * into > BALK_MS) k.v = 0;
  // the speed into the wall is lost, and the squarer it met it the more of the rest: none scraping along it
  else k.v = sign * Math.abs(k.v) * Math.sqrt(Math.max(0, 1 - into * into)) * (1 - (1 - SLIDE_KEEP) * into);
}
