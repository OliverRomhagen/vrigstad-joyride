// The parts the landmarks are built from (landmarks.ts): walls and roofs on a mass (world/landmarks.ts), and the windows,
// doors, signs' boards, balconies and chimneys on them. Everything goes into one vertex-coloured mesh in the houses' own
// material, so the toon style shades and inks a landmark as it does the houses round it.
import * as THREE from 'three';
import {
  doorSteps,
  type Landmark,
  type LandmarkMass,
  landmarkPoint,
  massBase,
  massRoofAt,
  RoofKind,
  STEPS_GROUND_M,
  WallSide,
} from '#world/landmarks';
import { col } from '#world/three-legacy';
import { BOARD_M, HOUSE_PLINTH, HOUSE_WHITE } from './house-meshes';
import type { LitWindows } from './lit-windows';
import { type Corner, face } from './shell-face';
import { WINDOW_GLASS } from './window-frames';
import type { WindowSpill } from './window-spill';

/** walls go this far into the ground under a mass's highest corner (m), or to its lowest corner where that is further down */
const FOOT_M = 3;
const PLINTH_M = 0.35,
  PLINTH_OUT_M = 0.05;
/** a roof reaches this far out past its walls, and is this thick (m) */
const OVERHANG_M = 0.45,
  ROOF_M = 0.2;
/** how far out from the wall things stand (m): a window's glass, its frame and the bars across it */
const GLASS_OUT_M = 0.04,
  FRAME_OUT_M = 0.09,
  BAR_OUT_M = 0.075,
  BAR_M = 0.05;
const ARCH_STEPS = 8;
/** the share of a shop's windows that are lit in the dark, as shopfronts.ts has it */
const SHOP_SHARE = 0.85;

/** A colour as written in CSS. */
export type Paint = string;

/** An upright plane that things are put on: `s` runs along it (the frame's u or v, for a mass's own walls), `out` from it. */
export interface Wall {
  at(s: number, y: number, out: number): Corner;
  /** out from it, and along it: unit vectors in the frame */
  normal: Corner;
  along: Corner;
}

export interface PaneLook {
  /** panes across and up */
  panes?: readonly [number, number];
  frame?: Paint;
  frameM?: number;
  bars?: Paint;
  glass?: Paint;
  /** a round-arched top, in the window's own height */
  arched?: boolean;
  /** a shop's: lit all night, with light on the ground in front */
  shop?: boolean;
  /** never lit: louvres, and glass with nobody behind it */
  dark?: boolean;
}

export interface MassLook {
  wall: Paint;
  /** the gable walls over the eave, when they aren't as the rest */
  gable?: Paint;
  roof?: Paint;
  /** the roof's edges */
  trim?: Paint;
  /** corner boards' colour; none without it */
  corners?: Paint;
  /** the houses' without one; null leaves it out, where the wall itself goes down to the ground */
  plinth?: Paint | null;
  overhangM?: number;
  /** upright panel boards on the walls */
  boards?: boolean;
  /** walls left out, for an open shed */
  open?: readonly WallSide[];
  /** hatches cut in the walls: from `s0` to `s1` along one, `y0` to `y1` over the base (m); a `doorway` also cuts the plinth under it */
  hatches?: readonly { side: WallSide; s0: number; s1: number; y0: number; y1: number; doorway?: true }[];
}

const UP: Corner = [0, 1, 0];
const cache = new Map<Paint, THREE.Color>();
const paint = (k: Paint) => {
  const c = cache.get(k) ?? col(k);
  cache.set(k, c);
  return c;
};

/** A hole in a wall for cellsAround: from `s0` to `s1` along it and `y0` to `y1` up it (m). */
export interface WallHole {
  s0: number;
  s1: number;
  y0: number;
  y1: number;
}

/**
 * A wall from `s0` to `s1` and `y0` to `y1` round its holes, as a grid cut at every hole's edges without the cells inside
 * one, each [s0, s1, y0, y1]: the cells share their corners, so the ink draws no line between them. A cut stays within the
 * wall's ends, so a hole reaching past them (a doorway through the plinth) adds no row out there.
 */
export function cellsAround(s0: number, s1: number, y0: number, y1: number, holes: readonly WallHole[]) {
  const cuts = (lo: number, hi: number, inner: number[]) =>
      [...new Set([lo, hi, ...inner.map(c => Math.min(hi, Math.max(lo, c)))])].sort((a, b) => a - b),
    ss = cuts(
      s0,
      s1,
      holes.flatMap(h => [h.s0, h.s1]),
    ),
    ys = cuts(
      y0,
      y1,
      holes.flatMap(h => [h.y0, h.y1]),
    ),
    cells: [number, number, number, number][] = [];
  for (let i = 1; i < ss.length; i++)
    for (let j = 1; j < ys.length; j++) {
      const [a, b, c, d] = [ss[i - 1], ss[i], ys[j - 1], ys[j]];
      if (!holes.some(h => h.s0 <= a && b <= h.s1 && h.y0 <= c && d <= h.y1)) cells.push([a, b, c, d]);
    }
  return cells;
}

export class LandmarkModel {
  readonly positions: number[] = [];
  readonly colours: number[] = [];
  /** the panel boards' seams, over the walls: positions and uvs */
  readonly seams: number[] = [];
  readonly seamUvs: number[] = [];
  private windows = 0;
  private readonly bases = new Map<LandmarkMass, number>();
  private readonly cos: number;
  private readonly sin: number;

  constructor(
    readonly landmark: Landmark,
    readonly heightfield: { heightAt(x: number, z: number): number },
    private readonly lights: { litWindows: Pick<LitWindows, 'add'>; windowSpill: Pick<WindowSpill, 'add'> },
  ) {
    this.cos = Math.cos(landmark.angle);
    this.sin = Math.sin(landmark.angle);
  }

  /** The height a mass's own heights count from, in the terrain's (m). */
  base(m: LandmarkMass) {
    const b = this.bases.get(m) ?? massBase(this.landmark, m, this.heightfield);
    this.bases.set(m, b);
    return b;
  }

  /** The ground at a point of the frame, in the terrain's heights (m). */
  ground(u: number, v: number) {
    const p = landmarkPoint(this.landmark, u, v);
    return this.heightfield.heightAt(p.x, p.z);
  }

  private turned(u: number, v: number): [number, number] {
    return [u * this.cos - v * this.sin, u * this.sin + v * this.cos];
  }

  private readonly emit = (u: number, y: number, v: number, k: THREE.Color) => {
    const { x, z } = this.landmark,
      [dx, dz] = this.turned(u, v);
    this.positions.push(x + dx, y, z + dz);
    this.colours.push(k.r, k.g, k.b);
  };

  /** A flat face with its corners in order round it, turned to face `out`. */
  quad(k: Paint, out: Corner, a: Corner, b: Corner, c: Corner, d: Corner) {
    face(this.emit, paint(k), out, a, b, c, d);
  }

  /** A block between two outlines of four corners each, in the same order round: `lower` and `upper`; its `top` in a colour of its own. */
  hull(k: Paint, lower: readonly Corner[], upper: readonly Corner[], top = k) {
    const mid = [0, 1, 2].map(i => [...lower, ...upper].reduce((t, c) => t + c[i], 0) / 8);
    const out = (...cs: Corner[]) => [0, 1, 2].map(i => cs.reduce((t, c) => t + c[i], 0) / 4 - mid[i]) as Corner;
    const side = (paintIt: Paint, a: Corner, b: Corner, c: Corner, d: Corner) =>
      this.quad(paintIt, out(a, b, c, d), a, b, c, d);
    for (let i = 0; i < 4; i++) side(k, lower[i], lower[(i + 1) % 4], upper[(i + 1) % 4], upper[i]);
    side(k, lower[0], lower[1], lower[2], lower[3]);
    side(top, upper[0], upper[1], upper[2], upper[3]);
  }

  box(k: Paint, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number) {
    const ring = (y: number): Corner[] => [
      [u0, y, v0],
      [u1, y, v0],
      [u1, y, v1],
      [u0, y, v1],
    ];
    this.hull(k, ring(y0), ring(y1));
  }

  /** A block on a wall, from `s0` to `s1` along it and from `out0` to `out1` out from it. */
  board(k: Paint, w: Wall, s0: number, s1: number, y0: number, y1: number, out1: number, out0 = 0) {
    const ring = (y: number): Corner[] => [w.at(s0, y, out0), w.at(s1, y, out0), w.at(s1, y, out1), w.at(s0, y, out1)];
    this.hull(k, ring(y0), ring(y1));
  }

  /** A beam with a square section between two points. */
  beam(k: Paint, a: Corner, b: Corner, thickM: number) {
    const from = new THREE.Vector3(...a),
      way = new THREE.Vector3(...b).sub(from),
      g = new THREE.BoxGeometry(thickM, way.length(), thickM);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
    this.solid(k, g, from.x + way.x / 2, from.y + way.y / 2, from.z + way.z / 2);
  }

  /** Any three.js geometry, moved to (u, y, v); frees it. */
  solid(k: Paint, geometry: THREE.BufferGeometry, u: number, y: number, v: number) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry,
      p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) this.emit(p.getX(i) + u, p.getY(i) + y, p.getZ(i) + v, paint(k));
    geometry.dispose();
    g.dispose();
  }

  /** A model made in Blender in the landmark's frame, its floor at height `y`. Its materials are named for their colours, as CSS writes them. */
  model(scene: THREE.Object3D, y: number) {
    scene.updateMatrixWorld(true);
    const p = new THREE.Vector3();
    scene.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      const position = o.geometry.getAttribute('position'),
        index = o.geometry.getIndex(),
        k = paint(o.material.name);
      for (let i = 0; i < (index ?? position).count; i++) {
        p.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(o.matrixWorld);
        this.emit(p.x, y + p.y, p.z, k);
      }
    });
  }

  /** An upright round thing, `r1` wide at its top. */
  cylinder(k: Paint, u: number, v: number, y0: number, y1: number, r: number, r1 = r, sides = 18) {
    this.solid(k, new THREE.CylinderGeometry(r1, r, y1 - y0, sides), u, (y0 + y1) / 2, v);
  }

  /** A round plate on a wall, standing `out` m from it. */
  cylinderOn(w: Wall, s: number, y: number, r: number, out: number, k: Paint) {
    const [u, h, v] = w.at(s, y, out / 2),
      g = new THREE.CylinderGeometry(r, r, out, 14);
    g.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...w.normal)),
    );
    this.solid(k, g, u, h, v);
  }

  wall({ u0, u1, v0, v1 }: LandmarkMass, side: WallSide): Wall {
    switch (side) {
      case WallSide.NORTH:
        return { at: (s, y, out) => [s, y, v0 - out], normal: [0, 0, -1], along: [1, 0, 0] };
      case WallSide.SOUTH:
        return { at: (s, y, out) => [s, y, v1 + out], normal: [0, 0, 1], along: [1, 0, 0] };
      case WallSide.WEST:
        return { at: (s, y, out) => [u0 - out, y, s], normal: [-1, 0, 0], along: [0, 0, 1] };
      case WallSide.EAST:
        return { at: (s, y, out) => [u1 + out, y, s], normal: [1, 0, 0], along: [0, 0, 1] };
    }
  }

  /** The wall through two points of the frame, `s` counted from the first, facing right of the way there on a north-up map. */
  wallThrough(ua: number, va: number, ub: number, vb: number): Wall {
    const len = Math.hypot(ub - ua, vb - va),
      du = (ub - ua) / len,
      dv = (vb - va) / len;
    return {
      at: (s, y, out) => [ua + du * s - dv * out, y, va + dv * s + du * out],
      normal: [-dv, 0, du],
      along: [du, 0, dv],
    };
  }

  /** A mass's walls, plinth and roof. */
  mass(m: LandmarkMass, look: MassLook) {
    const { u0, u1, v0, v1, eaveM, roof } = m,
      base = this.base(m),
      // below the ground at its lowest corner, on a slope
      foot = Math.min(base - FOOT_M, ...[u0, u1].flatMap(u => [v0, v1].map(v => this.ground(u, v) - 0.5))),
      eave = base + eaveM,
      open = look.open ?? [];
    for (const side of Object.values(WallSide)) {
      if (open.includes(side)) continue;
      const w = this.wall(m, side),
        alongU = side === WallSide.NORTH || side === WallSide.SOUTH,
        [s0, s1] = alongU ? [u0, u1] : [v0, v1],
        isGable = roof?.kind === RoofKind.GABLE && (alongU ? u1 - u0 < v1 - v0 : u1 - u0 >= v1 - v0),
        ridge = eave + (roof?.riseM ?? 0),
        mid = (s0 + s1) / 2;
      // round its hatches the wall is a grid cut at every hatch's edges, without the cells inside one: the pieces share
      // their corners, so the ink draws no line between them. A cut stays within the wall's ends: a hatch reaching below its
      // foot (a doorway through the plinth) or past its eave adds no row out there
      const hs = look.hatches?.filter(o => o.side === side) ?? [],
        pieces = cellsAround(
          s0,
          s1,
          foot,
          eave,
          hs.map(h => ({ s0: h.s0, s1: h.s1, y0: base + h.y0, y1: base + h.y1 })),
        );
      for (const [a, b, c, d] of pieces)
        this.quad(look.wall, w.normal, w.at(a, c, 0), w.at(b, c, 0), w.at(b, d, 0), w.at(a, d, 0));
      if (isGable)
        this.quad(
          look.gable ?? look.wall,
          w.normal,
          w.at(s0, eave, 0),
          w.at(s1, eave, 0),
          w.at(mid, ridge, 0),
          w.at(mid, ridge, 0),
        );
      // the plinth runs along the wall but under a doorway
      if (look.plinth !== null)
        for (const [a, b] of wallRuns(
          s0,
          s1,
          hs.filter(h => h.doorway),
        ))
          this.board(look.plinth ?? HOUSE_PLINTH, w, a, b, foot, base + PLINTH_M, PLINTH_OUT_M);
      if (look.boards) {
        const top = eave - 0.1,
          low = base + PLINTH_M;
        for (const [a, b, c, d] of pieces) {
          const [lo, hi] = [Math.max(c, low), Math.min(d, top)];
          this.seam(w, [a, lo], [b, lo], [b, hi], [a, hi]);
        }
        if (isGable) this.seam(w, [s0, top], [s1, top], [mid, ridge - 0.1], [mid, ridge - 0.1]);
      }
      if (look.corners)
        for (const [a, b] of [
          [s0 - 0.07, s0 + 0.18],
          [s1 - 0.18, s1 + 0.07],
        ])
          this.board(look.corners, w, a, b, base + PLINTH_M, eave - 0.05, 0.07);
    }
    if (!look.roof) return;
    if (roof) this.roof(m, base, look.roof, look.trim ?? HOUSE_WHITE, look.overhangM ?? OVERHANG_M);
    else {
      // a flat roof: a lid with a low edge
      const o = look.overhangM ?? 0.15;
      this.box(look.trim ?? look.roof, u0 - o, u1 + o, eave - 0.05, eave + 0.22, v0 - o, v1 + o);
      this.quad(
        look.roof,
        UP,
        [u0, eave + 0.24, v0],
        [u1, eave + 0.24, v0],
        [u1, eave + 0.24, v1],
        [u0, eave + 0.24, v1],
      );
    }
  }

  /** The seams of the boards on a part of a wall, its corners given as [s, y]. */
  private seam(w: Wall, a: Pt, b: Pt, c: Pt, d: Pt) {
    for (const [s, y] of [a, b, c, a, c, d]) {
      const [u, h, v] = w.at(s, y, 0.02),
        [dx, dz] = this.turned(u, v);
      this.seams.push(this.landmark.x + dx, h, this.landmark.z + dz);
      this.seamUvs.push(s / BOARD_M, 0);
    }
  }

  /** The slopes of a mass's roof, each a slab as thick as the roof with its edges in `trim`. */
  private roof(m: LandmarkMass, base: number, k: Paint, trim: Paint, o: number) {
    const { u0, u1, v0, v1, roof } = m;
    if (!roof) return;
    const w = u1 - u0,
      d = v1 - v0,
      half = Math.min(w, d) / 2,
      alongU = w >= d,
      hip = roof.kind === RoofKind.HIP ? half : -o, // how far in from the ends the ridge stops: past them on a gable
      at = (u: number, v: number): Corner => [u, base + massRoofAt(m, u, v), v],
      um = (u0 + u1) / 2,
      vm = (v0 + v1) / 2;
    const [r0, r1] = alongU ? [at2(u0 + hip, vm), at2(u1 - hip, vm)] : [at2(um, v0 + hip), at2(um, v1 - hip)];
    const nw = at2(u0 - o, v0 - o),
      ne = at2(u1 + o, v0 - o),
      se = at2(u1 + o, v1 + o),
      sw = at2(u0 - o, v1 + o);
    const slabs: [Pt, Pt, Pt, Pt][] = alongU
      ? [
          [nw, ne, r1, r0],
          [se, sw, r0, r1],
        ]
      : [
          [ne, se, r1, r0],
          [sw, nw, r0, r1],
        ];
    if (roof.kind === RoofKind.HIP) slabs.push(alongU ? [ne, se, r1, r1] : [nw, ne, r0, r0]);
    if (roof.kind === RoofKind.HIP) slabs.push(alongU ? [sw, nw, r0, r0] : [se, sw, r1, r1]);
    for (const slab of slabs)
      this.hull(
        trim,
        slab.map(p => at(...p)),
        slab.map(p => lift(at(...p))),
        k,
      );
  }

  /** The boards along a gable's two slopes, with a scalloped edge: `rise` over the half width, down to `s` at height `y`. */
  bargeboards(m: LandmarkMass, side: WallSide, k: Paint, wideM: number, scallops = 0) {
    const w = this.wall(m, side),
      alongU = side === WallSide.NORTH || side === WallSide.SOUTH,
      [s0, s1] = alongU ? [m.u0, m.u1] : [m.v0, m.v1],
      mid = (s0 + s1) / 2,
      rise = m.roof?.riseM ?? 0,
      pitch = rise / (mid - s0),
      eave = this.base(m) + m.eaveM,
      o = OVERHANG_M;
    for (const e of [-1, 1]) {
      const end = e < 0 ? s0 - o : s1 + o,
        yEnd = eave - o * pitch,
        ridge = eave + rise,
        steps = Math.max(1, scallops);
      const ring = (out: number): Corner[] => [
        w.at(end, yEnd - wideM, out),
        w.at(mid, ridge - wideM, out),
        w.at(mid, ridge + ROOF_M, out),
        w.at(end, yEnd + ROOF_M, out),
      ];
      this.hull(k, ring(o), ring(o + 0.06));
      if (!scallops) continue;
      const put = (t: number, drop: number) =>
        w.at(end + (mid - end) * t, yEnd + (ridge - yEnd) * t - wideM - drop, o + 0.03);
      for (let i = 0; i < steps; i++) {
        const t = (n: number) => (i + n) / steps;
        this.quad(k, w.normal, put(t(0), -0.02), put(t(0.25), 0.16), put(t(0.75), 0.16), put(t(1), -0.02));
      }
    }
  }

  /** The points round an opening's edge, in from it by `inset`, from its foot at the left up and over to the right. */
  private outline(s: number, y: number, w: number, h: number, inset: number, arched: boolean): Pt[] {
    const r = w / 2 - inset,
      low: [Pt, Pt] = [
        [s - r, y + inset],
        [s + r, y + inset],
      ];
    if (!arched) return [low[0], [s - r, y + h - inset], [s + r, y + h - inset], low[1]];
    const arc = Array.from({ length: ARCH_STEPS + 1 }, (_, i): Pt => {
      const a = Math.PI * (1 - i / ARCH_STEPS);
      return [s + r * Math.cos(a), y + h - w / 2 + r * Math.sin(a)];
    });
    return [low[0], ...arc, low[1]];
  }

  /** A window `w` wide and `h` tall, its middle at `s` along the wall and its foot at height `y` (the terrain's). */
  window(wall: Wall, s: number, y: number, w: number, h: number, look: PaneLook = {}) {
    const { frame = HOUSE_WHITE, frameM = 0.1, glass = WINDOW_GLASS, arched = false, panes = [2, 1] } = look,
      outer = this.outline(s, y, w, h, 0, arched),
      inner = this.outline(s, y, w, h, frameM, arched),
      n = outer.length;
    // the frame, a ring with its edge out to the wall
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        [a, b, c, d] = [outer[i], outer[j], inner[j], inner[i]];
      this.quad(
        frame,
        wall.normal,
        wall.at(...a, FRAME_OUT_M),
        wall.at(...b, FRAME_OUT_M),
        wall.at(...c, FRAME_OUT_M),
        wall.at(...d, FRAME_OUT_M),
      );
      const ds = b[0] - a[0],
        dy = b[1] - a[1],
        side: Corner = [-dy * wall.along[0], ds, -dy * wall.along[2]];
      this.quad(
        frame,
        side,
        wall.at(...a, 0),
        wall.at(...b, 0),
        wall.at(...b, FRAME_OUT_M),
        wall.at(...a, FRAME_OUT_M),
      );
    }
    // the glass, in slices from its left edge to its right
    for (let i = 0; i < n / 2 - 1; i++) {
      const j = n - 1 - i;
      this.quad(
        glass,
        wall.normal,
        wall.at(...inner[i], GLASS_OUT_M),
        wall.at(...inner[j], GLASS_OUT_M),
        wall.at(...inner[j - 1], GLASS_OUT_M),
        wall.at(...inner[i + 1], GLASS_OUT_M),
      );
    }
    const bar = look.bars ?? frame,
      gw = w - 2 * frameM,
      gh = h - 2 * frameM,
      strip = (s0: number, s1: number, y0: number, y1: number) =>
        this.quad(
          bar,
          wall.normal,
          wall.at(s0, y0, BAR_OUT_M),
          wall.at(s1, y0, BAR_OUT_M),
          wall.at(s1, y1, BAR_OUT_M),
          wall.at(s0, y1, BAR_OUT_M),
        );
    for (let i = 1; i < panes[0]; i++) {
      const c = s - gw / 2 + (gw * i) / panes[0],
        drop = arched ? w / 2 - frameM - Math.sqrt(Math.max(0, (w / 2 - frameM) ** 2 - (c - s) ** 2)) : 0;
      strip(c - BAR_M / 2, c + BAR_M / 2, y + frameM, y + h - frameM - drop);
    }
    for (let i = 1; i < panes[1]; i++) {
      const c = y + frameM + (gh * i) / panes[1];
      strip(s - gw / 2, s + gw / 2, c - BAR_M / 2, c + BAR_M / 2);
    }
    if (look.dark) return;
    this.light(wall, s, y + frameM, gw, arched ? gh - w / 4 : gh, look.shop ?? false);
  }

  /** A pane of light over a window's glass and, for a shop, its light on the ground, when the window rolls lit. */
  light(wall: Wall, s: number, y: number, w: number, h: number, shop: boolean) {
    const { litWindows, windowSpill } = this.lights,
      { x, z } = this.landmark,
      [u, , v] = wall.at(s, y, GLASS_OUT_M + 0.005),
      [dx, dz] = this.turned(u, v),
      [ux, uz] = this.turned(wall.along[0], wall.along[2]),
      [nx, nz] = this.turned(wall.normal[0], wall.normal[2]),
      share = shop ? SHOP_SHARE : undefined,
      no = this.windows++;
    litWindows.add(x + dx, y + h / 2, z + dz, ux, uz, w / 2, h / 2, { x, z }, no, share, shop);
    if (shop) windowSpill.add(x + dx, z + dz, nx, nz, ux, uz, w, { x, z }, no, share, true);
  }

  /** A row of the same window, at each of `at` along the wall. */
  windowsAt(wall: Wall, at: readonly number[], y: number, w: number, h: number, look?: PaneLook) {
    for (const s of at) this.window(wall, s, y, w, h, look);
  }

  /** A door in a frame, its foot at height `y` with steps down to the ground; `glazed` for a shop's. */
  door(
    wall: Wall,
    s: number,
    y: number,
    w: number,
    k: Paint,
    look: { h?: number; frame?: Paint; glazed?: boolean } = {},
  ) {
    const { h = 2.15, frame = HOUSE_WHITE } = look;
    this.board(frame, wall, s - w / 2 - 0.12, s + w / 2 + 0.12, y, y + h + 0.12, 0.06);
    const leaves = w > 1.3 ? 2 : 1;
    for (let i = 0; i < leaves; i++) {
      const lw = w / leaves,
        c = s - w / 2 + lw * (i + 0.5);
      this.board(k, wall, c - lw / 2 + 0.02, c + lw / 2 - 0.02, y, y + h, 0.09);
      if (look.glazed)
        this.window(wall2(wall, 0.06), c, y + 0.35, lw - 0.2, h - 0.5, {
          frame: k,
          frameM: 0.05,
          panes: [1, 1],
          shop: true,
        });
      else
        for (const p of [0.25, 0.62])
          this.board(shade(k), wall, c - lw / 2 + 0.16, c + lw / 2 - 0.16, y + h * p - 0.35, y + h * p + 0.4, 0.11);
    }
    const [u, , v] = wall.at(s, 0, STEPS_GROUND_M),
      ground = this.ground(u, v),
      { halfM, treads } = doorSteps(y, ground, w);
    for (const t of treads) this.board('#8d8f8b', wall, s - halfM, s + halfM, ground - 0.4, t.y, t.outM);
  }

  /** A railing of upright bars along points of the frame, from height `y`; a solid one is a panel. */
  railing(k: Paint, points: readonly Pt[], y: number, h = 1, solid = false) {
    for (let i = 1; i < points.length; i++) {
      const [ua, va] = points[i - 1],
        [ub, vb] = points[i],
        len = Math.hypot(ub - ua, vb - va),
        at = (t: number, up: number): Corner => [ua + (ub - ua) * t, y + up, va + (vb - va) * t];
      this.beam(k, at(0, h), at(1, h), 0.09);
      if (solid) {
        const o: Corner = [vb - va, 0, ua - ub];
        this.quad(k, o, at(0, 0), at(1, 0), at(1, h), at(0, h));
        this.quad(k, [-o[0], 0, -o[2]], at(0, 0), at(1, 0), at(1, h), at(0, h));
        continue;
      }
      this.beam(k, at(0, 0.12), at(1, 0.12), 0.07);
      const bars = Math.max(1, Math.round(len / 0.35));
      for (let b = 0; b <= bars; b++) this.beam(k, at(b / bars, 0), at(b / bars, h), b % 5 ? 0.04 : 0.09);
    }
  }

  /** A chimney through the roof, its top `up` m over the mass's roof there, with a cap. */
  chimney(m: LandmarkMass, u: number, v: number, w: number, up: number, k: Paint, cap: Paint = k) {
    const y = this.base(m) + massRoofAt(m, u, v);
    this.box(k, u - w / 2, u + w / 2, y - 1, y + up, v - w / 2, v + w / 2);
    this.box(cap, u - w / 2 - 0.1, u + w / 2 + 0.1, y + up, y + up + 0.18, v - w / 2 - 0.1, v + w / 2 + 0.1);
  }

  /** A shop's awning over a window: a slope out from the wall and a hanging edge. */
  awning(wall: Wall, s: number, y: number, w: number, k: Paint, outM = 0.9, dropM = 0.6) {
    const a = s - w / 2,
      b = s + w / 2,
      ring = (d: number): Corner[] => [
        wall.at(a, y - d, 0.02),
        wall.at(b, y - d, 0.02),
        wall.at(b, y - dropM - d, outM),
        wall.at(a, y - dropM - d, outM),
      ];
    this.hull(k, ring(0.05), ring(0));
    this.board(k, wall, a, b, y - dropM - 0.25, y - dropM, outM, outM - 0.04);
  }
}

type Pt = [number, number];
/** The runs from `s0` to `s1` that the gaps from each `g.s0` to `g.s1` leave. */
const wallRuns = (s0: number, s1: number, gaps: readonly { s0: number; s1: number }[]) => {
  const runs: Pt[] = [];
  let at = s0;
  for (const g of [...gaps].sort((a, b) => a.s0 - b.s0)) {
    if (g.s0 > at) runs.push([at, g.s0]);
    at = Math.max(at, g.s1);
  }
  if (s1 > at) runs.push([at, s1]);
  return runs;
};
const at2 = (u: number, v: number): Pt => [u, v];
const lift = ([u, y, v]: Corner): Corner => [u, y + ROOF_M, v];
/** The same wall, `by` m further out. */
const wall2 = (w: Wall, by: number): Wall => ({ ...w, at: (s, y, out) => w.at(s, y, out + by) });
/** A shade darker, for a door's panels. */
const shade = (k: Paint) => `#${new THREE.Color().set(k).multiplyScalar(0.8).getHexString()}`;
