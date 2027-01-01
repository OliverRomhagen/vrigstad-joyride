// Glass that breaks (#3057): a bus shelter's back and ends are panes, each broken on its own by a car driven into it
// fast enough, a shot or a swing, and back PANE_BACK_S later (breakables.ts). Each cause is settled where the game
// settles the hit itself, by a pure test against the panes: a car's body this step, a shot's way this step, a swing's
// reach. The frame stays: a pane stops nothing by itself, and a car is stopped, or knocks the whole shelter over, by
// the frame's solids as before. Only your own car, shots and swings break one: in a room each player breaks what they
// hit, and the host's record is the one that counts (docs/multiplayer.md).

import { FURNITURE, type FurnitureKind } from '#world/furniture/definitions';
import { type Breakables, paneId } from './breakables';
import { bodyRadius, type CarBody, spineAhead, spineHalf } from './car-body';
import { GLASS_HARDNESS, propHardness } from './sounds/impacts';

/** a car breaks a pane it drives into at this speed or more (m/s, 25 km/h): where a crash's damage begins too */
export const CAR_BREAKS_GLASS_MS = 7;
/** a car's body reaches this much further than its capsule for the glass (m): its mirrors and the give of the frame */
const CAR_GLASS_REACH_M = 0.15;
/** a shot or a swing meets a pane this much thicker than the glass (m): a shot's ball, a fist's width */
const HIT_PAD_M = 0.05;
/** how fast the shards fly off a pane a shot or a swing broke (m/s): a car's own speed throws them on a car's */
const GLASS_SHARD_MS = { SHOT: 3, SWING: 2.5 } as const;
/** a swing reaches at this height over your feet (m): a fist, a kick and a shovel all meet the glass around the waist */
export const SWING_UP_M = 0.9;

/** One pane where it stands in the world: its middle, its turn about the vertical, and its half sizes (m). */
export interface Pane {
  /** its id in the record: its placement's id and its number (paneId) */
  id: string;
  /** its placement's index, in the list it was made from */
  placement: number;
  /** its number on its placement, in FURNITURE[kind].panes */
  k: number;
  x: number;
  y: number;
  z: number;
  /** cos and sin of its placement's rotationY */
  cos: number;
  sin: number;
  /** half its size along its own x (across), y and z (front to back) (m) */
  hx: number;
  hy: number;
  hz: number;
  /** the radius of a ball round it (m), for the quick test before the exact one */
  r: number;
}

/** What a pane needs of its placement. */
export interface PanePlacement {
  id: string;
  kind: FurnitureKind;
  x: number;
  z: number;
  rotationY: number;
  scale: number;
}

/** Every pane of `placements`, in their order and each one's panes' order. */
export function panesOf(placements: readonly PanePlacement[], groundAt: (x: number, z: number) => number): Pane[] {
  const out: Pane[] = [];
  placements.forEach((p, placement) => {
    const boxes = FURNITURE[p.kind].panes;
    if (!boxes) return;
    const cos = Math.cos(p.rotationY),
      sin = Math.sin(p.rotationY),
      s = p.scale,
      y0 = groundAt(p.x, p.z);
    boxes.forEach((b, k) => {
      const hx = (b.widthM * s) / 2,
        hy = (b.heightM * s) / 2,
        hz = (b.depthM * s) / 2;
      // turned about the vertical as three.js turns a placement: x' = x cos + z sin, z' = −x sin + z cos
      out.push({
        id: paneId(p.id, k),
        placement,
        k,
        x: p.x + (b.x * cos + b.z * sin) * s,
        y: y0 + b.y * s,
        z: p.z + (-b.x * sin + b.z * cos) * s,
        cos,
        sin,
        hx,
        hy,
        hz,
        r: Math.hypot(hx, hy, hz),
      });
    });
  });
  return out;
}

/**
 * Of `panes`, the one the segment from a to b meets first, padded by `padM` on every side, or -1; where along it (0 at
 * a, 1 at b) goes into `at.t`. `skip` leaves a pane out: one broken, or on a shelter knocked off its stand.
 */
export function paneOnSegment(
  panes: readonly Pane[],
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  padM: number,
  skip: (pane: Pane) => boolean,
  at: { t: number } = { t: 0 },
): number {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    len2 = dx * dx + dy * dy + dz * dz;
  let best = -1,
    bestT = Infinity;
  for (let i = 0; i < panes.length; i++) {
    const p = panes[i];
    // the quick test: the segment's nearest point to the pane's middle, against the ball round it
    const t0 = len2 > 0 ? Math.min(1, Math.max(0, ((p.x - ax) * dx + (p.y - ay) * dy + (p.z - az) * dz) / len2)) : 0,
      r = p.r + padM;
    if ((ax + dx * t0 - p.x) ** 2 + (ay + dy * t0 - p.y) ** 2 + (az + dz * t0 - p.z) ** 2 > r * r) continue;
    if (skip(p)) continue;
    // into the pane's own frame (the other way round from panesOf's turn), then through its three slabs
    const rx = ax - p.x,
      rz = az - p.z,
      lax = rx * p.cos - rz * p.sin,
      laz = rx * p.sin + rz * p.cos,
      ldx = dx * p.cos - dz * p.sin,
      ldz = dx * p.sin + dz * p.cos;
    let enter = 0,
      leave = 1;
    for (const [o, d, h] of [
      [lax, ldx, p.hx + padM],
      [ay - p.y, dy, p.hy + padM],
      [laz, ldz, p.hz + padM],
    ] as const) {
      if (Math.abs(d) < 1e-12) {
        if (Math.abs(o) > h) enter = Infinity; // alongside the slab, outside it
        continue;
      }
      const t1 = (-h - o) / d,
        t2 = (h - o) / d;
      enter = Math.max(enter, Math.min(t1, t2));
      leave = Math.min(leave, Math.max(t1, t2));
    }
    if (enter <= leave && enter < bestT) {
      best = i;
      bestT = enter;
    }
  }
  at.t = best >= 0 ? bestT : 0;
  return best;
}

const _spine = { x: 0, z: 0 };

/**
 * Adds to `out` the index of every pane of `panes` that `car`'s body comes within `marginM` of, along the ground, and
 * returns how many it added: the spine looked at every body radius along its length, as the cars' own contacts are.
 * A car `airM` over the ground clears a pane whose top is lower. `skip` leaves a pane out.
 */
export function panesAtCar(
  panes: readonly Pane[],
  car: CarBody,
  airM: number,
  groundAt: (x: number, z: number) => number,
  marginM: number,
  skip: (pane: Pane) => boolean,
  out: number[],
) {
  const radius = bodyRadius(car),
    half = spineHalf(car),
    fx = Math.sin(car.h),
    fz = -Math.cos(car.h),
    mid = spineAhead(car),
    n = Math.max(1, Math.ceil((2 * half) / Math.max(radius, 0.1))),
    reach = half + radius + marginM;
  let added = 0;
  for (let i = 0; i < panes.length; i++) {
    const p = panes[i];
    if (Math.hypot(p.x - car.x - fx * mid, p.z - car.z - fz * mid) > reach + p.r) continue;
    if (airM > 0 && groundAt(car.x, car.z) + airM > p.y + p.hy) continue; // over it
    if (skip(p)) continue;
    const ex = p.hx + radius + marginM,
      ez = p.hz + radius + marginM;
    for (let k = 0; k <= n; k++) {
      const along = mid - half + (2 * half * k) / n;
      _spine.x = car.x + fx * along - p.x;
      _spine.z = car.z + fz * along - p.z;
      const lx = _spine.x * p.cos - _spine.z * p.sin,
        lz = _spine.x * p.sin + _spine.z * p.cos;
      if (Math.abs(lx) <= ex && Math.abs(lz) <= ez) {
        out.push(i);
        added++;
        break;
      }
    }
  }
  return added;
}

/** Where a pane broke, and which way what broke it was going: the shards fly off that way, as fast as `speedMs`. */
export interface PaneBreak {
  x: number;
  y: number;
  z: number;
  /** along the ground, a unit vector */
  dx: number;
  dz: number;
  speedMs: number;
}

export interface GlassDeps {
  readonly panes: readonly Pane[];
  readonly breakables: Breakables;
  /** the game's clock (s) */
  nowS(): number;
  groundAt(x: number, z: number): number;
  /** whether the placement a pane is on stands where it was built: a shelter knocked over is tested nowhere */
  standing(placement: number): boolean;
  /** pane broke: hide it and burst its shards */
  broke(pane: Pane, at: Readonly<PaneBreak>): void;
  /** pane came back */
  mended(pane: Pane): void;
  /** one hit's glass breaking, at (x, y, z), `hardness` 0 to 1: one sound for the panes a hit broke together */
  sounded(x: number, y: number, z: number, hardness: number): void;
}

/** What a car needs to be for the glass: its body, how fast it goes (m/s, negative in reverse) and which way. */
export type GlassCar = CarBody & {
  readonly v: number;
  /** the way it moves, as a heading (rad): the way its body points, less its slide */
  readonly vh: number;
  /** how far over the ground it is (m) */
  readonly air: number;
};

export class Glass {
  private readonly byId: Map<string, Pane>;
  private readonly touched: number[] = [];
  private readonly mendedIds: string[] = [];
  private readonly at: PaneBreak = { x: 0, y: 0, z: 0, dx: 0, dz: 0, speedMs: 0 };
  private readonly along = { t: 0 };
  /** a pane tested: broken already, or on a shelter knocked over */
  private readonly skip = (p: Pane) => this.g.breakables.isBroken(p.id) || !this.g.standing(p.placement);

  constructor(private readonly g: GlassDeps) {
    this.byId = new Map(g.panes.map(p => [p.id, p]));
  }

  /** On each of the game's steps, after the cars have moved: the panes that are due come back. */
  step() {
    const { g } = this;
    for (const id of g.breakables.step(g.nowS(), this.mendedIds)) {
      const pane = this.byId.get(id);
      if (pane) g.mended(pane);
    }
  }

  /** Your car this step, `dt` long: the panes it is about to drive into at CAR_BREAKS_GLASS_MS or more break. */
  drive(car: GlassCar, dt: number) {
    const speedMs = Math.abs(car.v);
    if (speedMs < CAR_BREAKS_GLASS_MS || !this.g.panes.length) return 0;
    const { touched } = this;
    touched.length = 0;
    // reached within this step's move, so a pane breaks as the car meets the frame, not a step after it stopped
    const n = panesAtCar(
      this.g.panes,
      car,
      car.air,
      this.g.groundAt,
      speedMs * dt + CAR_GLASS_REACH_M,
      this.skip,
      touched,
    );
    if (!n) return 0;
    const way = car.v < 0 ? car.vh + Math.PI : car.vh;
    this.breakAll(touched, Math.sin(way), -Math.cos(way), speedMs, propHardness(speedMs));
    return n;
  }

  /** A shot of yours flew from a to b this step: the first pane on its way breaks. True when one did. */
  shot(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    const i = paneOnSegment(this.g.panes, ax, ay, az, bx, by, bz, HIT_PAD_M, this.skip, this.along);
    if (i < 0) return false;
    const d = Math.hypot(bx - ax, bz - az) || 1;
    this.touched.length = 0;
    this.touched.push(i);
    this.breakAll(this.touched, (bx - ax) / d, (bz - az) / d, GLASS_SHARD_MS.SHOT, GLASS_HARDNESS.SHOT);
    return true;
  }

  /** Your swing from (x, y, z), facing along (fx, fz), reaching `reachM`: the first pane in its reach breaks. True when one did. */
  swing(x: number, y: number, z: number, fx: number, fz: number, reachM: number) {
    const i = paneOnSegment(
      this.g.panes,
      x,
      y,
      z,
      x + fx * reachM,
      y,
      z + fz * reachM,
      HIT_PAD_M,
      this.skip,
      this.along,
    );
    if (i < 0) return false;
    this.touched.length = 0;
    this.touched.push(i);
    this.breakAll(this.touched, fx, fz, GLASS_SHARD_MS.SWING, GLASS_HARDNESS.SWING);
    return true;
  }

  private breakAll(indices: readonly number[], dx: number, dz: number, speedMs: number, hardness: number) {
    const { g, at } = this,
      nowS = g.nowS();
    let sx = 0,
      sy = 0,
      sz = 0,
      n = 0;
    for (const i of indices) {
      const p = g.panes[i];
      if (!g.breakables.break(p.id, nowS)) continue;
      at.x = p.x;
      at.y = p.y;
      at.z = p.z;
      at.dx = dx;
      at.dz = dz;
      at.speedMs = speedMs;
      g.broke(p, at);
      sx += p.x;
      sy += p.y;
      sz += p.z;
      n++;
    }
    if (n) g.sounded(sx / n, sy / n, sz / n, Math.min(1, hardness + (n > 1 ? GLASS_HARDNESS.MORE_PANES : 0)));
  }
}
