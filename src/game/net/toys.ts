// Multiplayer prototype (lab: multiplayer) with the RC toys (lab rc, #703): what a player sends of their own toys, and
// how the others draw them between two snapshots. Each player owns and flies only their own set; the others only draw
// it, and no toy is ever handed over. Plain data, so it can cross a channel as it is. No three.js or DOM here.

import type { AmmoId } from '#game/sim/ammo';
import type { ToyKind } from '#game/sim/toy-kinds';
import { sameBuild, type ToyBuild } from '#game/sim/toy-parts';
import { wrap } from '#world/math';
import { MAX_ROOM } from './relay-protocol';

/**
 * A player's RC car: where it is, its speed (m/s) and damage, and the parts it is built of. The build is sent only after
 * it changed and every BUILD_REFRESH_MS (BuildSender); a receiver keeps the last one it heard.
 */
export interface ToyCarState {
  x: number;
  z: number;
  h: number;
  v: number;
  dmg: number;
  build?: ToyBuild;
}

/**
 * A player's RC plane: `y` its height above the ground under it (m), which every client has the same of: the sim's y
 * less the ground, so GEAR_M (not 0) at rest on its wheels; `pitch` and `roll` as the flight has them (rad) and `v` its
 * airspeed (m/s); whether its motor runs, whether it lies broken, how many shots its guns have fired so far, and its
 * parts, sent as the car's are. The others fire as many from where they draw it (remote-toys.ts), so their shots and
 * splats are theirs to work out, not sent. What the others' guns did to it, its `wear` (1 shot down) and its
 * `paint`, of the ammo `paintAmmo`, its owner works out and sends (sim/toy-hits.ts); while it is shot down, `downedBy`
 * says by whom, and `immune` is true while it is in the air but no hit lands on it: just thrown, downed or broken
 * (sim/toy-hits.ts, isImmune), so a shooter's shots pass it as its owner would refuse them. `hitsOn` is what its own
 * guns did: the running total of hits on each player's plane it hit lately (net/toy-fights.ts).
 */
export interface ToyPlaneState {
  x: number;
  y: number;
  z: number;
  h: number;
  pitch: number;
  roll: number;
  v: number;
  motor: boolean;
  broken: boolean;
  shots: number;
  wear: number;
  paint: number;
  paintAmmo: AmmoId | null;
  downedBy?: string;
  immune?: boolean;
  hitsOn?: HitsOn;
  build?: ToyBuild;
}

/**
 * A player's RC helicopter: `y` its skids' height above the ground under it (m), as the plane's is, so 0 resting on the
 * ground and a roof's height resting on a roof; `pitch` and `roll` as its flight has them (rad); `aim` the tilt of its
 * guns and pods on their gimbal (rad, nose up positive: sim/toy-guns.ts heliGunPose); `rotor` its rotor's share of its
 * full turns; whether it lies broken; how many shots its guns and how many missiles its pods have fired so far, and
 * whether the next missile homes (`home`, which its player swaps); and its parts, sent as the car's are. The others
 * fire as many of each from where they draw it (remote-toys.ts), as they do the plane's. No shot hits it yet.
 */
export interface ToyHeliState {
  x: number;
  y: number;
  z: number;
  h: number;
  pitch: number;
  roll: number;
  aim: number;
  rotor: number;
  broken: boolean;
  shots: number;
  missiles: number;
  home: boolean;
  build?: ToyBuild;
}

/** A shooter's running totals of hits, by the id of the player whose plane they landed on, with the ammo of the last. */
export type HitsOn = Record<string, { n: number; ammo: AmmoId }>;

/**
 * One player's toys at one moment: the stand they belong to (`seat`), which toy's remote the player holds, if any, and
 * the toys. A tab from before the helicopter travelled sends none of it.
 */
export interface Toys {
  seat: number;
  remote: ToyKind | null;
  car: ToyCarState;
  plane: ToyPlaneState;
  heli?: ToyHeliState;
}

/** As many stands as a room has players (relay-protocol.ts), so each player has one of their own. */
export const MAX_SEATS = MAX_ROOM;
/**
 * ms between two sends of the builds when neither changed: how long a player who just came in waits to see the others'
 * toys. The builds are most of what the toys weigh on the wire, so they don't go in every snapshot
 */
export const BUILD_REFRESH_MS = 2000;
/** m a toy moves between two snapshots past which it was put back at its stand, not driven there: it isn't blended */
export const TOY_JUMP_M = 10;

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const blankHeli = (): ToyHeliState => ({
  x: 0,
  y: 0,
  z: 0,
  h: 0,
  pitch: 0,
  roll: 0,
  aim: 0,
  rotor: 0,
  broken: false,
  shots: 0,
  missiles: 0,
  home: false,
  build: {},
});

/** Empty toys, for a buffer to copy into. */
export const blankToys = (): Toys => ({
  seat: 0,
  remote: null,
  car: { x: 0, z: 0, h: 0, v: 0, dmg: 0, build: {} },
  plane: {
    x: 0,
    y: 0,
    z: 0,
    h: 0,
    pitch: 0,
    roll: 0,
    v: 0,
    motor: false,
    broken: false,
    shots: 0,
    wear: 0,
    paint: 0,
    paintAmmo: null,
    build: {},
  },
  heli: blankHeli(),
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
    v: p.v,
    motor: p.motor,
    broken: p.broken,
    shots: p.shots,
    wear: p.wear,
    paint: p.paint,
    paintAmmo: p.paintAmmo,
    downedBy: p.downedBy,
    immune: p.immune,
    build: p.build,
  });
  const fh = from.heli;
  if (!fh)
    to.heli = undefined; // from a tab before the helicopter travelled
  else {
    to.heli ??= blankHeli(); // made again only after a snapshot without one
    const h = to.heli;
    h.x = fh.x;
    h.y = fh.y;
    h.z = fh.z;
    h.h = fh.h;
    h.pitch = fh.pitch;
    h.roll = fh.roll;
    h.aim = fh.aim;
    h.rotor = fh.rotor;
    h.broken = fh.broken;
    h.shots = fh.shots;
    h.missiles = fh.missiles;
    h.home = fh.home;
    h.build = fh.build;
  }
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
    p.v = lerp(p.v, bp.v, k);
  }
  const hl = out.heli,
    bh = b.heli;
  if (hl && bh && Math.hypot(bh.x - hl.x, bh.y - hl.y, bh.z - hl.z) < TOY_JUMP_M) {
    hl.x = lerp(hl.x, bh.x, k);
    hl.y = lerp(hl.y, bh.y, k);
    hl.z = lerp(hl.z, bh.z, k);
    hl.h += wrap(bh.h - hl.h) * k;
    hl.pitch = lerp(hl.pitch, bh.pitch, k);
    hl.roll = lerp(hl.roll, bh.roll, k);
    hl.aim = lerp(hl.aim, bh.aim, k);
    hl.rotor = lerp(hl.rotor, bh.rotor, k);
  }
}

/**
 * The player who holds `mine`, this player's stand, and comes first: the host, or between two guests the lower id. Null
 * when nobody does, and this player keeps their stand.
 */
export function seatHolder(me: string, mine: number, others: Iterable<readonly [string, number]>, host: string) {
  for (const [id, seat] of others)
    if (seat === mine && id !== me && (id === host || (me !== host && id < me))) return id;
  return null;
}

/**
 * The stand this player's toys belong to, `mine` now, when the others hold the stands in `others` (player id to
 * stand). A player keeps their stand unless another holds it who comes first (seatHolder). Then they move to the
 * lowest stand nobody holds. Each player works it out from what everyone sends, so two who claimed one stand at once
 * agree which of them moves.
 */
export function pickSeat(
  me: string,
  mine: number,
  others: readonly (readonly [string, number])[],
  host: string,
): number {
  if (!seatHolder(me, mine, others, host)) return mine;
  const taken = new Set(others.map(([, seat]) => seat));
  for (let seat = 0; seat < MAX_SEATS; seat++) if (!taken.has(seat)) return seat;
  return mine; // every stand held: share this one
}

/**
 * How many snapshots in a row carry a build once it is due: snapshots go on the fast channel, which may lose or reorder
 * one, so a build sent once could leave the others on the old one until the next refresh.
 */
export const BUILD_REPEATS = 3;

/**
 * Which of a player's builds go in the next snapshot: a toy's in the next BUILD_REPEATS snapshots after it changed, and
 * all of them in the next BUILD_REPEATS every BUILD_REFRESH_MS, or at once after `refresh()`, for a player who came in since.
 */
export class BuildSender {
  private car: ToyBuild | undefined;
  private plane: ToyBuild | undefined;
  private heli: ToyBuild | undefined;
  private carLeft = 0; // snapshots that still carry the car's build
  private planeLeft = 0;
  private heliLeft = 0;
  private sentAt = Number.NEGATIVE_INFINITY;
  private readonly out: Toys = blankToys();

  /** sends every build with the next BUILD_REPEATS snapshots */
  refresh() {
    this.sentAt = Number.NEGATIVE_INFINITY;
  }

  /** `toys` as they go out at `clock` (ms): a copy, with the builds left out that needn't go. Reused, as `toys` is. */
  toSend(toys: Readonly<Toys>, clock: number): Toys {
    if (clock - this.sentAt >= BUILD_REFRESH_MS) {
      this.sentAt = clock;
      this.carLeft = this.planeLeft = this.heliLeft = BUILD_REPEATS;
    }
    if (!sameBuild(toys.car.build, this.car)) {
      this.car = toys.car.build;
      this.carLeft = BUILD_REPEATS;
    }
    if (!sameBuild(toys.plane.build, this.plane)) {
      this.plane = toys.plane.build;
      this.planeLeft = BUILD_REPEATS;
    }
    if (toys.heli && !sameBuild(toys.heli.build, this.heli)) {
      this.heli = toys.heli.build;
      this.heliLeft = BUILD_REPEATS;
    }
    const out = copyToys(toys, this.out);
    // set to undefined rather than deleted, which keeps the reused object's shape; JSON leaves it out all the same
    if (this.carLeft > 0) this.carLeft--;
    else out.car.build = undefined;
    if (this.planeLeft > 0) this.planeLeft--;
    else out.plane.build = undefined;
    if (out.heli) {
      if (this.heliLeft > 0) this.heliLeft--;
      else out.heli.build = undefined;
    }
    return out;
  }
}
