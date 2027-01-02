// Glass that breaks (#3057): a bus shelter's back and ends are panes, each broken on its own by a car driven into it
// fast enough, a shot or a swing, and back on the clock and the distance a knocked prop goes back on its stand by:
// PHYSICS.PROP_RESPAWN_S later, once the player is PHYSICS.PROP_RESPAWN_M from it and no car stands in its shelter's
// footprint (breakables.ts). Where the two differ: a prop your car knocks over stays down, and a pane your car broke
// comes back all the same, as the village's glass is mended whoever broke it. Each cause is settled where the game
// settles the hit itself, by a pure test against the panes: a car's body this step, a shot's way this step, a swing's
// reach. The frame stays: a pane stops nothing by itself, and a car is stopped, or knocks the whole shelter over, by
// the frame's solids as before. Only your own car, shots and swings break one: in a room each player breaks what they
// hit, and the host's record is the one that counts (docs/multiplayer.md).

import { FURNITURE, type FurnitureKind } from '#world/furniture/definitions';
import { type Breakables, paneId } from './breakables';
import { bodyRadius, type CarBody, nearestOnSpine, spineAhead, spineHalf } from './car-body';
import { PHYSICS } from './physics-tunables';
import { GLASS_HARDNESS, propHardness } from './sounds/impacts';

/** a car breaks a pane it drives into at this speed or more (m/s, 25 km/h): where a crash's damage begins too */
export const CAR_BREAKS_GLASS_MS = 7;
/** a car's body reaches this much further than its capsule for the glass (m): its mirrors and the give of the frame */
const CAR_GLASS_REACH_M = 0.15;
/**
 * a shot or a swing meets a pane this much thicker than the glass (m): a shot's ball, a fist's width. And a shot that
 * meets the frame where a pane is out is in its opening within this of the glass's middle plane, across it only: the
 * frame's posts round the opening still stop one
 */
const HIT_PAD_M = 0.05;
/** how fast the shards fly off a pane a shot or a swing broke (m/s): a car's own speed throws them on a car's */
const GLASS_SHARD_MS = { SHOT: 3, SWING: 2.5 } as const;
/** how often the panes that are due back are checked (s, game time): as often as the knocked props are */
const MEND_CHECK_S = 1;
/** a swing's wall check stops this far short of the pane (m), clear of the frame the glass sits in */
const SWING_SHORT_M = 0.2;
/** a swing reaches at this height over your feet (m): a fist, a kick and a shovel all meet the glass around the waist */
export const SWING_UP_M = 0.9;

/**
 * One pane: where it is on its placement (its middle in model space, scaled, and its half sizes, m), and where that
 * placement stands as built. A knocked-over shelter's panes go where its body lies (PaneFrame).
 */
export interface Pane {
  /** its id in the record: its placement's id and its number (paneId) */
  id: string;
  /** its placement's id: the same across a rebuild of the furniture, which makes new placement objects */
  placementId: string;
  /** its number on its placement, in FURNITURE[kind].panes */
  k: number;
  /** its middle, standing as built (m, world) */
  x: number;
  y: number;
  z: number;
  /** cos and sin of its placement's rotationY */
  cos: number;
  sin: number;
  /** its middle on its placement, from the placement's foot (m, model space, scaled) */
  lx: number;
  ly: number;
  lz: number;
  /** half its size along its own x (across), y and z (front to back) (m) */
  hx: number;
  hy: number;
  hz: number;
  /** the radius of a ball round it (m), for the quick test before the exact one */
  r: number;
  /** its placement's foot (m, world) and half its footprint across and front to back (m, scaled): where no car may stand as it comes back */
  footX: number;
  footZ: number;
  footHx: number;
  footHz: number;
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
  for (const p of placements) {
    const def = FURNITURE[p.kind],
      boxes = def.panes;
    if (!boxes) continue;
    const cos = Math.cos(p.rotationY),
      sin = Math.sin(p.rotationY),
      s = p.scale,
      y0 = groundAt(p.x, p.z);
    boxes.forEach((b, k) => {
      const hx = (b.widthM * s) / 2,
        hy = (b.heightM * s) / 2,
        hz = (b.depthM * s) / 2,
        lx = b.x * s,
        ly = b.y * s,
        lz = b.z * s;
      // turned about the vertical as three.js turns a placement: x' = x cos + z sin, z' = −x sin + z cos
      out.push({
        id: paneId(p.id, k),
        placementId: p.id,
        k,
        x: p.x + lx * cos + lz * sin,
        y: y0 + ly,
        z: p.z - lx * sin + lz * cos,
        cos,
        sin,
        lx,
        ly,
        lz,
        hx,
        hy,
        hz,
        r: Math.hypot(hx, hy, hz),
        footX: p.x,
        footZ: p.z,
        footHx: (def.widthM * s) / 2,
        footHz: (def.depthM * s) / 2,
      });
    });
  }
  return out;
}

/** Where a placement's foot is and how it is turned (a unit quaternion), as a knocked-over prop lies (m, world). */
export interface FootPose {
  x: number;
  y: number;
  z: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
}

/** Where a pane is now: its middle (m, world) and its turn, a unit quaternion. */
type PaneFrame = FootPose;

/** A pane standing as built: turned rotationY about the vertical. */
function standingFrame(p: Pane, out: PaneFrame) {
  // a turn of r about +y is (0, sin r/2, 0, cos r/2); cos r/2 and sin r/2 from cos r and sin r, signed by sin r
  out.x = p.x;
  out.y = p.y;
  out.z = p.z;
  out.qx = out.qz = 0;
  out.qw = Math.sqrt(Math.max(0, (1 + p.cos) / 2));
  out.qy = Math.sign(p.sin || 1) * Math.sqrt(Math.max(0, (1 - p.cos) / 2));
  return out;
}

/** Pane p on its placement's foot at `foot`: its middle moved and turned with it. */
function frameOnFoot(p: Pane, foot: FootPose, out: PaneFrame) {
  rotate(foot.qx, foot.qy, foot.qz, foot.qw, p.lx, p.ly, p.lz, 1, _v);
  out.x = foot.x + _v.x;
  out.y = foot.y + _v.y;
  out.z = foot.z + _v.z;
  out.qx = foot.qx;
  out.qy = foot.qy;
  out.qz = foot.qz;
  out.qw = foot.qw;
  return out;
}

/** Where each pane is now, into `out`: standingFrame, or frameOnFoot for one on a shelter knocked off its stand. */
type FrameOf = (p: Pane, out: PaneFrame) => PaneFrame;

const _v = { x: 0, y: 0, z: 0 };
const _a = { x: 0, y: 0, z: 0 };
const _d = { x: 0, y: 0, z: 0 };
const _frame: PaneFrame = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };

/** (vx, vy, vz) turned by the quaternion q, or by its inverse when `sign` is −1, into `out`. */
function rotate(
  qx: number,
  qy: number,
  qz: number,
  qw: number,
  vx: number,
  vy: number,
  vz: number,
  sign: number,
  out: { x: number; y: number; z: number },
) {
  const x = qx * sign,
    y = qy * sign,
    z = qz * sign,
    // t = 2 q × v, then v + w t + q × t
    tx = 2 * (y * vz - z * vy),
    ty = 2 * (z * vx - x * vz),
    tz = 2 * (x * vy - y * vx);
  out.x = vx + qw * tx + (y * tz - z * ty);
  out.y = vy + qw * ty + (z * tx - x * tz);
  out.z = vz + qw * tz + (x * ty - y * tx);
  return out;
}

/** Whether (x, y, z) is within pane p, where it is at `f`, padded by `padM` on every side. */
function insidePane(p: Pane, f: PaneFrame, x: number, y: number, z: number, padM: number) {
  rotate(f.qx, f.qy, f.qz, f.qw, x - f.x, y - f.y, z - f.z, -1, _v);
  return Math.abs(_v.x) <= p.hx + padM && Math.abs(_v.y) <= p.hy + padM && Math.abs(_v.z) <= p.hz + padM;
}

/**
 * Whether (x, y, z) is in pane p's opening, where it is at `f`: within its width and height, and within `padM` of it
 * across its thickness only (its thinnest side: z on the back, x on the ends).
 */
function inOpening(p: Pane, f: PaneFrame, x: number, y: number, z: number, padM: number) {
  rotate(f.qx, f.qy, f.qz, f.qw, x - f.x, y - f.y, z - f.z, -1, _v);
  const acrossX = p.hx < p.hz;
  return (
    Math.abs(_v.x) <= p.hx + (acrossX ? padM : 0) &&
    Math.abs(_v.y) <= p.hy &&
    Math.abs(_v.z) <= p.hz + (acrossX ? 0 : padM)
  );
}

const _onSpine = { x: 0, z: 0 };
/** Whether `car`'s body comes within `marginM` of pane p's shelter's footprint, where it stands as built. */
function carInFootprint(p: Pane, car: CarBody, marginM: number) {
  const reach = bodyRadius(car) + marginM,
    // the footprint's corners are this far from its foot at most
    r = Math.hypot(p.footHx, p.footHz) + reach + spineHalf(car) + Math.abs(spineAhead(car));
  if (Math.hypot(car.x - p.footX, car.z - p.footZ) > r) return false;
  // the point of the spine nearest the foot, then the spine's ends: a car across the shelter or along it
  const half = spineHalf(car),
    fx = Math.sin(car.h),
    fz = -Math.cos(car.h),
    o = spineAhead(car);
  nearestOnSpine(car, p.footX, p.footZ, _onSpine);
  for (let k = -1; k <= 1; k++) {
    const x = k ? car.x + fx * (o + k * half) : _onSpine.x,
      z = k ? car.z + fz * (o + k * half) : _onSpine.z,
      dx = x - p.footX,
      dz = z - p.footZ,
      // into the placement's own frame: the inverse of x' = x cos + z sin, z' = −x sin + z cos
      lx = dx * p.cos - dz * p.sin,
      lz = dx * p.sin + dz * p.cos;
    if (Math.abs(lx) <= p.footHx + reach && Math.abs(lz) <= p.footHz + reach) return true;
  }
  return false;
}

/** Where a segment enters and leaves the slabs met so far (0 to 1 along it): scratch for paneOnSegment, which runs every shot. */
const _slab = { enter: 0, leave: 1 };

/** Narrows _slab to where a segment from `o` moving `d` is within `h` of a slab's middle, along one of its axes. */
function slab(o: number, d: number, h: number) {
  if (Math.abs(d) < 1e-12) {
    if (Math.abs(o) > h) _slab.enter = Infinity; // alongside the slab, outside it
    return;
  }
  const t1 = (-h - o) / d,
    t2 = (h - o) / d;
  _slab.enter = Math.max(_slab.enter, Math.min(t1, t2));
  _slab.leave = Math.min(_slab.leave, Math.max(t1, t2));
}

/**
 * Of `panes`, the one the segment from a to b meets first, padded by `padM` on every side, or -1; where along it (0 at
 * a, 1 at b) goes into `at.t`. `skip` leaves a pane out (one broken); `frameOf` says where each is now.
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
  frameOf: FrameOf = standingFrame,
): number {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    len2 = dx * dx + dy * dy + dz * dz;
  let best = -1,
    bestT = Infinity;
  for (let i = 0; i < panes.length; i++) {
    const p = panes[i];
    if (skip(p)) continue;
    const f = frameOf(p, _frame);
    // the quick test: the segment's nearest point to the pane's middle, against the ball round it
    const t0 = len2 > 0 ? Math.min(1, Math.max(0, ((f.x - ax) * dx + (f.y - ay) * dy + (f.z - az) * dz) / len2)) : 0,
      r = p.r + padM;
    if ((ax + dx * t0 - f.x) ** 2 + (ay + dy * t0 - f.y) ** 2 + (az + dz * t0 - f.z) ** 2 > r * r) continue;
    // into the pane's own frame, then through its three slabs
    rotate(f.qx, f.qy, f.qz, f.qw, ax - f.x, ay - f.y, az - f.z, -1, _a);
    rotate(f.qx, f.qy, f.qz, f.qw, dx, dy, dz, -1, _d);
    _slab.enter = 0;
    _slab.leave = 1;
    slab(_a.x, _d.x, p.hx + padM);
    slab(_a.y, _d.y, p.hy + padM);
    slab(_a.z, _d.z, p.hz + padM);
    if (_slab.enter <= _slab.leave && _slab.enter < bestT) {
      best = i;
      bestT = _slab.enter;
    }
  }
  at.t = best >= 0 ? bestT : 0;
  return best;
}

/** a car meets the glass at this height over the ground under it (m): its body's middle, below a shelter's waist */
const CAR_MIDDLE_M = 0.6;

/**
 * Adds to `out` the index of every pane of `panes` that `car`'s body comes within `marginM` of, and returns how many it
 * added: the spine looked at every body radius along its length at the body's middle height, `airM` over the ground,
 * as the cars' own contacts are, and stretched `aheadM` on along the way the body points (back, when negative): where
 * this step's move takes it, so only what lies ahead is reached further, not a pane beside a car driving past. `skip`
 * leaves a pane out; `frameOf` says where each is now.
 */
export function panesAtCar(
  panes: readonly Pane[],
  car: CarBody,
  aheadM: number,
  airM: number,
  groundAt: (x: number, z: number) => number,
  marginM: number,
  skip: (pane: Pane) => boolean,
  out: number[],
  frameOf: FrameOf = standingFrame,
) {
  const radius = bodyRadius(car),
    half = spineHalf(car),
    fx = Math.sin(car.h),
    fz = -Math.cos(car.h),
    from = spineAhead(car) - half + Math.min(0, aheadM),
    to = spineAhead(car) + half + Math.max(0, aheadM),
    mid = (from + to) / 2,
    n = Math.max(1, Math.ceil((to - from) / Math.max(radius, 0.1))),
    reach = (to - from) / 2 + radius + marginM,
    y = groundAt(car.x, car.z) + airM + CAR_MIDDLE_M;
  let added = 0;
  for (let i = 0; i < panes.length; i++) {
    const p = panes[i];
    if (skip(p)) continue;
    const f = frameOf(p, _frame);
    if (Math.hypot(f.x - car.x - fx * mid, f.z - car.z - fz * mid) > reach + p.r) continue;
    for (let k = 0; k <= n; k++) {
      const along = from + ((to - from) * k) / n;
      if (insidePane(p, f, car.x + fx * along, y, car.z + fz * along, radius + marginM)) {
        out.push(i);
        added++;
        break;
      }
    }
  }
  return added;
}

/**
 * What broke a pane: your car driven into it, a gun's shot of yours, anything else of yours that flies (a throw, the
 * hook), or your swing.
 */
const BreakCause = { CAR: 'car', SHOT: 'shot', THROWN: 'thrown', SWING: 'swing' } as const;
type BreakCause = (typeof BreakCause)[keyof typeof BreakCause];

/**
 * how far back along a throw's way, from the glass it broke, its vandalism is raised (m): a pane sits inside its wall's
 * solid (the shelter's frame, 0.07 m deep), which stops every line of sight to its middle, so the deed goes out into
 * the air on the side the throw came from, where witnesses there can see it
 */
const THROWN_DEED_BACK_M = 0.6;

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
  readonly breakables: Breakables;
  /** the game's clock (s) */
  nowS(): number;
  groundAt(x: number, z: number): number;
  /**
   * where the placement with this id lies once it has been knocked off its stand, its foot into `out`; false while it
   * stands where it was built. Its panes are hit where it lies, and break there as standing
   */
  knockedPose(placementId: string, out: FootPose): boolean;
  /** pane broke: hide it and burst its shards */
  broke(pane: Pane, at: Readonly<PaneBreak>): void;
  /** pane came back */
  mended(pane: Pane): void;
  /** one hit's glass breaking, at (x, y, z), `hardness` 0 to 1: one sound for the panes a hit broke together */
  sounded(x: number, y: number, z: number, hardness: number): void;
  /**
   * your swing, your car, or something you threw or swung out (a throw, the hook) broke glass: public property, a
   * crime for whoever sees or hears it (DeedKind.VANDALISM). Called once for the panes one hit broke together; the
   * witnesses count panes broken within 6 m and 2 s of each other as one deed (Deeds.raise). Not for a gun's shot,
   * which is a crime of its own already (DeedKind.SHOT). `at` is null for your swing or your car, a deed where you are;
   * for a throw or the hook, which can break glass far from you, it is where the glass broke, moved out of the wall it
   * sat in (THROWN_DEED_BACK_M), so those by the shelter see and hear it there
   */
  vandalised(at: Readonly<{ x: number; z: number }> | null): void;
  /** every car in the village, parked, in traffic or yours: a pane waits to come back while one stands in its shelter */
  cars(): readonly CarBody[];
}

/** What a car needs to be for the glass: its body, how fast it goes (m/s, negative in reverse) and which way. */
export type GlassCar = CarBody & {
  readonly v: number;
  /** the way it moves, as a heading (rad): the way its body points, less its slide */
  readonly vh: number;
  /** how far over the ground it is (m) */
  readonly air: number;
};

/** What a swing needs from the world: whether something you'd walk into stands between (ax, az) and (bx, bz) (walledOff). */
export type SwingBlocked = (ax: number, az: number, bx: number, bz: number) => boolean;

export class Glass {
  private list: readonly Pane[];
  private byId: Map<string, Pane>;
  private readonly touched: number[] = [];
  private readonly mendedIds: string[] = [];
  private readonly at: PaneBreak = { x: 0, y: 0, z: 0, dx: 0, dz: 0, speedMs: 0 };
  private readonly along = { t: 0 };
  private readonly deedSpot = { x: 0, z: 0 };
  /** a pane left out of the tests: broken already */
  private readonly skip = (p: Pane) => this.g.breakables.isBroken(p.id);
  private readonly foot: FootPose = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };
  /** where a pane is now: as built, or where its shelter lies once knocked over, so a pane still breaks there */
  private readonly frameOf: FrameOf = (p, out) =>
    this.g.knockedPose(p.placementId, this.foot) ? frameOnFoot(p, this.foot, out) : standingFrame(p, out);
  private readonly hitFrame: PaneFrame = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };
  private nextCheckS = -Infinity;
  private viewerX = 0;
  private viewerZ = 0;
  private farM = 0;
  /**
   * a due pane may come back once the viewer is PHYSICS.PROP_RESPAWN_M from where it stood and from where it is now
   * (on a knocked shelter, where that lies), and no car's body is in its shelter's footprint, as a knocked prop waits
   * for its stand to be clear of cars (physics-world.ts): glass put back round a car parked in the shelter would stand
   * through its body. One no longer in the village goes at once
   */
  private readonly mayMend = (id: string) => {
    const p = this.byId.get(id);
    if (!p) return true;
    const f = this.frameOf(p, this.hitFrame);
    if (
      Math.hypot(p.x - this.viewerX, p.z - this.viewerZ) < this.farM ||
      Math.hypot(f.x - this.viewerX, f.z - this.viewerZ) < this.farM
    )
      return false;
    for (const c of this.g.cars()) if (carInFootprint(p, c, CAR_GLASS_REACH_M)) return false;
    return true;
  };

  constructor(
    private readonly g: GlassDeps,
    panes: readonly Pane[],
  ) {
    this.list = panes;
    this.byId = new Map(panes.map(p => [p.id, p]));
  }

  /** The panes where they stand now. */
  get panes(): readonly Pane[] {
    return this.list;
  }

  /**
   * Puts the panes where the furniture now stands, after a rebuild (the builder's preview): the record is kept, by id,
   * so a pane broken before is still broken, and a shelter moved is hit where it is drawn.
   */
  setPanes(panes: readonly Pane[]) {
    this.list = panes;
    this.byId = new Map(panes.map(p => [p.id, p]));
  }

  /**
   * On each of the game's steps: about once a second, the panes broken PHYSICS.PROP_RESPAWN_S ago come back, those the
   * player (`viewer`: their car, or them on foot, as for the props) is PHYSICS.PROP_RESPAWN_M or more from, with no car
   * in their shelter. One still in sight, or with a car there, waits for the next check. Both numbers are read at the check, so the console's `tune` changes them at once.
   */
  step(viewer: { readonly x: number; readonly z: number }) {
    const { g } = this,
      nowS = g.nowS();
    if (nowS < this.nextCheckS) return;
    this.nextCheckS = nowS + MEND_CHECK_S;
    this.viewerX = viewer.x;
    this.viewerZ = viewer.z;
    this.farM = PHYSICS.PROP_RESPAWN_M;
    for (const id of g.breakables.step(nowS, PHYSICS.PROP_RESPAWN_S, this.mayMend, this.mendedIds)) {
      const pane = this.byId.get(id);
      if (pane) g.mended(pane);
    }
  }

  /** Your car this step, `dt` long: the panes it drives into this step at CAR_BREAKS_GLASS_MS or more break. */
  drive(car: GlassCar, dt: number) {
    const speedMs = Math.abs(car.v);
    if (speedMs < CAR_BREAKS_GLASS_MS || !this.list.length) return 0;
    const { touched } = this;
    touched.length = 0;
    // its body where this step's move takes it, so a pane breaks as the car meets the frame, not a step after it stopped
    const n = panesAtCar(
      this.list,
      car,
      car.v * dt,
      car.air,
      this.g.groundAt,
      CAR_GLASS_REACH_M,
      this.skip,
      touched,
      this.frameOf,
    );
    if (!n) return 0;
    const way = car.v < 0 ? car.vh + Math.PI : car.vh;
    this.breakAll(
      touched,
      Math.sin(way),
      -Math.cos(way),
      speedMs,
      Math.max(GLASS_HARDNESS.CAR_LEAST, propHardness(speedMs)),
      BreakCause.CAR,
    );
    return n;
  }

  /**
   * A shot of yours flew from a to b this step: the first pane on its way breaks. `byGun` says a gun fired it
   * (firesShot), whose glass is part of the shot's own deed; anything else that flies, a throw or the hook, breaks
   * glass as vandalism. Returns the id of the placement whose pane broke, or null.
   */
  shot(ax: number, ay: number, az: number, bx: number, by: number, bz: number, byGun = true) {
    const i = paneOnSegment(this.list, ax, ay, az, bx, by, bz, HIT_PAD_M, this.skip, this.along, this.frameOf);
    if (i < 0) return null;
    const d = Math.hypot(bx - ax, bz - az) || 1;
    this.touched.length = 0;
    this.touched.push(i);
    this.breakAll(
      this.touched,
      (bx - ax) / d,
      (bz - az) / d,
      GLASS_SHARD_MS.SHOT,
      GLASS_HARDNESS.SHOT,
      byGun ? BreakCause.SHOT : BreakCause.THROWN,
    );
    return this.list[i].placementId;
  }

  /**
   * The id of the placement with a broken pane's opening at (x, y, z), where the shelter is now (inOpening: padded across
   * the glass only, so a post beside it is no opening); null when none is there. A shot that meets a shelter's frame
   * where a pane is missing went through the opening.
   */
  brokenPaneAt(x: number, y: number, z: number) {
    return this.openingAt(x, y, z, true);
  }

  /**
   * The id of the placement with a pane's opening at (x, y, z), broken or whole, as brokenPaneAt; null when none is
   * there. For the aim arc of a throw, which flies through a whole pane as the throw itself breaks it on its way.
   */
  paneAt(x: number, y: number, z: number) {
    return this.openingAt(x, y, z, false);
  }

  private openingAt(x: number, y: number, z: number, brokenOnly: boolean) {
    for (const p of this.list) {
      if (brokenOnly && !this.g.breakables.isBroken(p.id)) continue;
      const f = this.frameOf(p, this.hitFrame);
      if ((x - f.x) ** 2 + (y - f.y) ** 2 + (z - f.z) ** 2 > (p.r + HIT_PAD_M) ** 2) continue;
      if (inOpening(p, f, x, y, z, HIT_PAD_M)) return p.placementId;
    }
    return null;
  }

  /**
   * Your swing from (x, y, z), facing along (fx, fz), reaching `reachM`: the first pane in its reach breaks, unless
   * `blocked` finds a wall between you and it, as a swing at a person is stopped. True when one did.
   */
  swing(x: number, y: number, z: number, fx: number, fz: number, reachM: number, blocked?: SwingBlocked) {
    const { along } = this,
      i = paneOnSegment(
        this.list,
        x,
        y,
        z,
        x + fx * reachM,
        y,
        z + fz * reachM,
        HIT_PAD_M,
        this.skip,
        along,
        this.frameOf,
      );
    if (i < 0) return false;
    // up to just short of where it meets the pane: the shelter's own frame, where the glass sits, doesn't stop it
    const toM = Math.max(0, along.t * reachM - SWING_SHORT_M);
    if (blocked?.(x, z, x + fx * toM, z + fz * toM)) return false;
    this.touched.length = 0;
    this.touched.push(i);
    this.breakAll(this.touched, fx, fz, GLASS_SHARD_MS.SWING, GLASS_HARDNESS.SWING, BreakCause.SWING);
    return true;
  }

  private breakAll(
    indices: readonly number[],
    dx: number,
    dz: number,
    speedMs: number,
    hardness: number,
    cause: BreakCause,
  ) {
    const { g, at } = this,
      nowS = g.nowS();
    let sx = 0,
      sy = 0,
      sz = 0,
      n = 0;
    for (const i of indices) {
      const p = this.list[i];
      if (!g.breakables.break(p.id, nowS)) continue;
      const f = this.frameOf(p, this.hitFrame);
      at.x = f.x;
      at.y = f.y;
      at.z = f.z;
      at.dx = dx;
      at.dz = dz;
      at.speedMs = speedMs;
      g.broke(p, at);
      sx += f.x;
      sy += f.y;
      sz += f.z;
      n++;
    }
    if (n && cause === BreakCause.THROWN) {
      this.deedSpot.x = sx / n - dx * THROWN_DEED_BACK_M;
      this.deedSpot.z = sz / n - dz * THROWN_DEED_BACK_M;
      g.vandalised(this.deedSpot);
    } else if (n && cause !== BreakCause.SHOT) g.vandalised(null);
    if (n) g.sounded(sx / n, sy / n, sz / n, Math.min(1, hardness + (n > 1 ? GLASS_HARDNESS.MORE_PANES : 0)));
  }
}
