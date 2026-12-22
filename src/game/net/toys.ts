// Multiplayer prototype (lab: multiplayer) with the RC toys (lab rc, #703): what a player sends of their own toys, and
// how the others draw them between two snapshots. Each player owns and flies only their own set; the others only draw
// it, and no toy is ever handed over. Plain data, so it can cross a channel as it is. No three.js or DOM here.
import type { ToyKind } from '#game/rc-lab';
import type { ToyBuild } from '#game/sim/toy-parts';
import { wrap } from '#world/math';
import { MAX_ROOM } from './relay-protocol';

/** A player's RC car: where it is, its speed (m/s) and damage, and the parts it is built of. */
export interface ToyCarState {
  x: number;
  z: number;
  h: number;
  v: number;
  dmg: number;
  build: ToyBuild;
}

/**
 * A player's RC plane: `y` its wheels' height above the ground under it (m), which every client has the same of, and
 * `pitch` and `roll` as the flight has them (rad); whether its motor runs, whether it lies broken, and its parts.
 */
export interface ToyPlaneState {
  x: number;
  y: number;
  z: number;
  h: number;
  pitch: number;
  roll: number;
  motor: boolean;
  broken: boolean;
  build: ToyBuild;
}

/**
 * One player's toys at one moment: the stand they belong to (`seat`), which toy's remote the player holds, if any, and
 * the two toys.
 */
export interface Toys {
  seat: number;
  remote: ToyKind | null;
  car: ToyCarState;
  plane: ToyPlaneState;
}

/** As many stands as a room has players (relay-protocol.ts), so each player has one of their own. */
export const MAX_SEATS = MAX_ROOM;
/** m a toy moves between two snapshots past which it was put back at its stand, not driven there: it isn't blended */
const TOY_JUMP_M = 10;

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Empty toys, for a buffer to copy into. */
export const blankToys = (): Toys => ({
  seat: 0,
  remote: null,
  car: { x: 0, z: 0, h: 0, v: 0, dmg: 0, build: {} },
  plane: { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0, motor: false, broken: false, build: {} },
});

/** Copies `from` into `to`, field by field: whatever else a peer put in them stays out. The builds are shared, never changed. */
export function copyToys(from: Toys, to: Toys): Toys {
  to.seat = from.seat;
  to.remote = from.remote;
  const c = from.car,
    p = from.plane;
  Object.assign(to.car, { x: c.x, z: c.z, h: c.h, v: c.v, dmg: c.dmg, build: c.build });
  Object.assign(to.plane, {
    x: p.x,
    y: p.y,
    z: p.z,
    h: p.h,
    pitch: p.pitch,
    roll: p.roll,
    motor: p.motor,
    broken: p.broken,
    build: p.build,
  });
  return to;
}

/**
 * Moves `out`, a copy of the earlier snapshot's toys, `k` of the way to `b`'s. A toy that jumped further than it can
 * move in a snapshot's time (back at its stand after a crash) isn't blended: it stays where it was until the next.
 */
export function blendToys(out: Toys, b: Toys, k: number) {
  const c = out.car,
    bc = b.car;
  if (Math.hypot(bc.x - c.x, bc.z - c.z) < TOY_JUMP_M) {
    c.x = lerp(c.x, bc.x, k);
    c.z = lerp(c.z, bc.z, k);
    c.h += wrap(bc.h - c.h) * k;
    c.v = lerp(c.v, bc.v, k);
  }
  const p = out.plane,
    bp = b.plane;
  if (Math.hypot(bp.x - p.x, bp.y - p.y, bp.z - p.z) < TOY_JUMP_M) {
    p.x = lerp(p.x, bp.x, k);
    p.y = lerp(p.y, bp.y, k);
    p.z = lerp(p.z, bp.z, k);
    p.h += wrap(bp.h - p.h) * k;
    p.pitch = lerp(p.pitch, bp.pitch, k);
    p.roll = lerp(p.roll, bp.roll, k);
  }
}

/**
 * The stand this player's toys belong to, `mine` now, when the others hold the stands in `others` (player id to
 * stand). A player keeps their stand unless another holds it who comes first: the host, or between two guests the
 * lower id. Then they move to the lowest stand nobody holds. Each player works it out from what everyone sends, so two
 * who claimed one stand at once agree which of them moves.
 */
export function pickSeat(me: string, mine: number, others: Iterable<[string, number]>, host: string): number {
  const taken = new Set<number>();
  let lost = false;
  for (const [id, seat] of others) {
    taken.add(seat);
    if (seat === mine && id !== me && (id === host || (me !== host && id < me))) lost = true;
  }
  if (!lost) return mine;
  for (let seat = 0; seat < MAX_SEATS; seat++) if (!taken.has(seat)) return seat;
  return mine; // every stand held: share this one
}
