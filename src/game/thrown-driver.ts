// Taking a car someone is driving (#1763): you throw the driver out of their door. They join the crowd and the ragdolls
// knock them over, so the tumble, the getting up and the anger after it are what a pedestrian your car hits gets.
// Plain data and functions, no three.js or DOM.
import type { Crowd, Npc } from './pedestrians';
import { type CarNearby, type PlayerState, stepOut } from './player';
import type { Ragdolls } from './ragdolls';
import { HIT_MIN_MS } from './sim/ragdoll';

const THROW_MS = 5; // how fast you throw them out of the door (m/s), on top of the car's own speed: a stumble, not a launch
const DOOR_OUT_M = 1.1; // they start this far to the side of the car's middle (m): at the door, just outside the body

type Point = { x: number; z: number };

/** What throwing a driver out reads from the rest of the game. */
export interface ThrowDeps {
  crowd: Pick<Crowd, 'addThrown'>;
  ragdolls: Pick<Ragdolls, 'push'>;
  collide(o: Point, r: number): unknown;
  inWater(x: number, z: number): boolean;
}

/** The car the driver comes out of: where it is, which way it faces (`h`), and its speed `v` (m/s) along `vh`. */
export interface ThrownFrom extends CarNearby {
  vh: number;
}

// where stepOut would put you, worked out on a stand-in: the driver leaves by the side you would
const _spot: PlayerState = { x: 0, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0 };

/**
 * Throws the driver of `c` out of their door: their own (the car's left), or the right one when stepOut would put you
 * there, as when a wall or water is on the left. They join the crowd, angry, and are knocked over outwards; with no room
 * for another ragdoll they stand there, as angry. Returns the driver.
 */
export function throwDriver(c: ThrownFrom, g: ThrowDeps): Npc {
  stepOut(_spot, c, g.collide, g.inWater);
  // the car's left is (-cos h, -sin h); the side stepOut chose is the one its spot is on
  const lx = -Math.cos(c.h),
    lz = -Math.sin(c.h),
    side = (_spot.x - c.x) * lx + (_spot.z - c.z) * lz >= 0 ? 1 : -1,
    ox = lx * side,
    oz = lz * side;
  const n = g.crowd.addThrown(c.x + ox * DOOR_OUT_M, c.z + oz * DOOR_OUT_M, c.h);
  // outwards, plus the way the car was rolling: forward is (sin vh, -cos vh)
  const dx = ox * THROW_MS + Math.sin(c.vh) * c.v,
    dz = oz * THROW_MS - Math.cos(c.vh) * c.v;
  g.ragdolls.push(n, dx, dz, Math.max(HIT_MIN_MS, Math.hypot(dx, dz)));
  return n;
}
