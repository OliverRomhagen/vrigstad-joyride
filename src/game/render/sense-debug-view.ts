// Draws `?debug=senses` (docs/plans/senses.md, "Debugging"): see-through areas laid on the ground (what someone can
// see or hear) and lines (the rays sight cast, the edges of a field of view, rings round a noise). Two objects built
// once, every attribute set before the first draw, refilled each frame up to their capacity and drawn up to what was
// filled, as car-beams.ts does. Reads what the page hands it; changes nothing.
import * as THREE from 'three';
import { SeenCell } from '#game/sim/sense-debug';
import { col } from '#world/three-legacy';
import { uploadFirst } from './upload-range';

/** What a shape drawn means, which sets its colour. */
export const Shade = {
  /** a line of sight that met nothing */
  CLEAR: 'clear',
  /** one that was stopped */
  BLOCKED: 'blocked',
  /** only a head over cover in view */
  HEAD: 'head',
  /** someone's field of view, as their kind has it */
  CONE: 'cone',
  /** what the picked one can see */
  SIGHT: 'sight',
  /** how far the picked one hears a shot */
  HEARING: 'hearing',
  /** a noise, and how far it carries in the open */
  NOISE: 'noise',
  PATROL: 'patrol',
  SUSPICIOUS: 'suspicious',
  SEARCH: 'search',
  ALERT: 'alert',
  /** a witness watching you, before they count as having seen it (lab witnesses) */
  NOTICING: 'noticing',
} as const;
export type Shade = (typeof Shade)[keyof typeof Shade];

// as sRGB, converted once: see-through over the ground, so strong colours
const SHADES: Readonly<Record<Shade, THREE.Color>> = {
  [Shade.CLEAR]: col(0x4ade80),
  [Shade.BLOCKED]: col(0xf87171),
  [Shade.HEAD]: col(0xfacc15),
  [Shade.CONE]: col(0xe5e7eb),
  [Shade.SIGHT]: col(0x60a5fa),
  [Shade.HEARING]: col(0xc084fc),
  [Shade.NOISE]: col(0xfb923c),
  [Shade.PATROL]: col(0x93c5fd),
  [Shade.SUSPICIOUS]: col(0xfacc15),
  [Shade.SEARCH]: col(0xfb923c),
  [Shade.ALERT]: col(0xef4444),
  [Shade.NOTICING]: col(0xfde68a),
};
const _c = new THREE.Color();
/** `shade`'s colour, `k` as bright (0 … 1): a fading ray darkens, as the lines share one opacity */
const shadeOf = (shade: Shade, k: number) => _c.copy(SHADES[shade]).multiplyScalar(k);

/** the most triangles of area and line segments drawn in one frame: enough for every police car's fan and a picked NPC's */
const AREA_TRIANGLES_MAX = 16000,
  LINE_SEGMENTS_MAX = 12000;
/** how far an area or a line laid on the ground goes between points that follow the ground (m) */
const GROUND_STEP_M = 4;
/** how high over the ground what lies on it is drawn (m), with the materials' polygon offset */
const LIFT_M = 0.08;
/** how see-through the areas are: subtle, so the world under them still reads */
const AREA_OPACITY = 0.22;
/** a ring's segments */
const RING_SEGMENTS = 32;

type GroundAt = (x: number, z: number) => number;

export class SenseDebugView {
  readonly group = new THREE.Group();
  private readonly areaPos: THREE.BufferAttribute;
  private readonly areaColour: THREE.BufferAttribute;
  private readonly linePos: THREE.BufferAttribute;
  private readonly lineColour: THREE.BufferAttribute;
  private readonly area: THREE.Mesh;
  private readonly lines: THREE.LineSegments;
  private areaVerts = 0;
  private lineVerts = 0;

  constructor(private readonly groundAt: GroundAt) {
    const make = (n: number) => new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.areaPos = make(AREA_TRIANGLES_MAX * 3);
    this.areaColour = make(AREA_TRIANGLES_MAX * 3);
    this.linePos = make(LINE_SEGMENTS_MAX * 2);
    this.lineColour = make(LINE_SEGMENTS_MAX * 2);
    const areaGeometry = new THREE.BufferGeometry(),
      lineGeometry = new THREE.BufferGeometry();
    areaGeometry.setAttribute('position', this.areaPos);
    areaGeometry.setAttribute('color', this.areaColour);
    lineGeometry.setAttribute('position', this.linePos);
    lineGeometry.setAttribute('color', this.lineColour);
    areaGeometry.setDrawRange(0, 0);
    lineGeometry.setDrawRange(0, 0);
    this.area = new THREE.Mesh(
      areaGeometry,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: AREA_OPACITY,
        depthWrite: false,
        polygonOffset: true, // over the ground it lies on, also far off where depth is coarse
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -6,
        side: THREE.DoubleSide, // a fan's winding follows the rays' order, either way round
        forceSinglePass: true, // see-through and double-sided would otherwise draw twice, back faces then front
        fog: false,
      }),
    );
    // see-through, so the ink outline pass cuts no hole behind them (toon-style.ts)
    this.lines = new THREE.LineSegments(
      lineGeometry,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        fog: false,
      }),
    );
    for (const o of [this.area, this.lines]) {
      o.frustumCulled = false; // refilled every frame: its bounds would always be stale
      o.renderOrder = 1; // after the opaque ground
      this.group.add(o);
    }
    this.group.name = 'sense-debug';
    this.group.visible = false;
  }

  /** Shows or hides everything it draws. */
  // called through SenseDebugDeps' view (sense-debug.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  set visible(on: boolean) {
    this.group.visible = on;
  }

  /** Starts a frame's drawing: what was drawn before is dropped. */
  // called through SenseDebugDeps' view (sense-debug.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  begin(): void {
    this.areaVerts = this.lineVerts = 0;
  }

  /** Sends what this frame drew to the GPU. */
  // called through SenseDebugDeps' view (sense-debug.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  end(): void {
    uploadFirst(this.areaPos, this.areaVerts * 3);
    uploadFirst(this.areaColour, this.areaVerts * 3);
    uploadFirst(this.linePos, this.lineVerts * 3);
    uploadFirst(this.lineColour, this.lineVerts * 3);
    this.area.geometry.setDrawRange(0, this.areaVerts);
    this.lines.geometry.setDrawRange(0, this.lineVerts);
    // nothing to draw is no draw: WebGPU warns about a draw of no vertices
    this.area.visible = this.areaVerts > 0;
    this.lines.visible = this.lineVerts > 0;
  }

  /** A straight line from a to b, in the air as given. */
  line(ax: number, ay: number, az: number, bx: number, by: number, bz: number, shade: Shade, k = 1): void {
    if (this.lineVerts + 2 > LINE_SEGMENTS_MAX * 2) return;
    const colour = shadeOf(shade, k);
    put(this.linePos, this.lineColour, this.lineVerts++, ax, ay, az, colour);
    put(this.linePos, this.lineColour, this.lineVerts++, bx, by, bz, colour);
  }

  /** A small cross at (x, y, z), `sizeM` across: where a ray was stopped. */
  // called through SenseDebugDeps' view (sense-debug.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  cross(x: number, y: number, z: number, sizeM: number, shade: Shade, k = 1): void {
    const h = sizeM / 2;
    this.line(x - h, y, z, x + h, y, z, shade, k);
    this.line(x, y - h, z, x, y + h, z, shade, k);
    this.line(x, y, z - h, x, y, z + h, shade, k);
  }

  /** A line over the ground from (ax, az) to (bx, bz), following it. */
  groundLine(ax: number, az: number, bx: number, bz: number, shade: Shade, k = 1): void {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / GROUND_STEP_M));
    let px = ax,
      pz = az,
      py = this.groundAt(ax, az) + LIFT_M;
    for (let step = 1; step <= n; step++) {
      const x = ax + ((bx - ax) * step) / n,
        z = az + ((bz - az) * step) / n,
        y = this.groundAt(x, z) + LIFT_M;
      this.line(px, py, pz, x, y, z, shade, k);
      px = x;
      pz = z;
      py = y;
    }
  }

  /**
   * A ring of radius `r` round (x, z) over the ground, `k` bright; `share` of it (0 … 1), clockwise from north, for one
   * that fills as something goes on.
   */
  // called through SenseDebugDeps' view (sense-debug.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  ring(x: number, z: number, r: number, shade: Shade, k = 1, share = 1): void {
    const segments = Math.round(RING_SEGMENTS * Math.min(1, Math.max(0, share)));
    for (let i = 0; i < segments; i++) {
      const a = (i / RING_SEGMENTS) * Math.PI * 2,
        b = ((i + 1) / RING_SEGMENTS) * Math.PI * 2;
      this.groundLine(x + Math.sin(a) * r, z - Math.cos(a) * r, x + Math.sin(b) * r, z - Math.cos(b) * r, shade, k);
    }
  }

  /**
   * An area over the ground from (cx, cz) out to the `n` points in `pts` (x, z pairs), in their order, between each
   * point and the next, and the last and the first when `closed`; with its edge drawn as a line.
   */
  // called through SenseDebugDeps' view (sense-debug.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  fan(cx: number, cz: number, pts: Float32Array, n: number, closed: boolean, shade: Shade, filled = true): void {
    let longest = 0;
    for (let i = 0; i < n; i++) longest = Math.max(longest, Math.hypot(pts[i * 2]! - cx, pts[i * 2 + 1]! - cz));
    const steps = Math.max(1, Math.ceil(longest / GROUND_STEP_M)),
      edges = closed ? n : n - 1;
    for (let i = 0; i < edges; i++) {
      const j = (i + 1) % n,
        ax = pts[i * 2]!,
        az = pts[i * 2 + 1]!,
        bx = pts[j * 2]!,
        bz = pts[j * 2 + 1]!;
      for (let k = 0; filled && k < steps; k++) {
        const t0 = k / steps,
          t1 = (k + 1) / steps;
        this.groundTriangle(
          cx + (ax - cx) * t0,
          cz + (az - cz) * t0,
          cx + (ax - cx) * t1,
          cz + (az - cz) * t1,
          cx + (bx - cx) * t1,
          cz + (bz - cz) * t1,
          shade,
        );
        if (k > 0)
          this.groundTriangle(
            cx + (ax - cx) * t0,
            cz + (az - cz) * t0,
            cx + (bx - cx) * t1,
            cz + (bz - cz) * t1,
            cx + (bx - cx) * t0,
            cz + (bz - cz) * t0,
            shade,
          );
      }
      this.groundLine(ax, az, bx, bz, shade);
    }
    if (!closed && n > 0) {
      this.groundLine(cx, cz, pts[0]!, pts[1]!, shade);
      this.groundLine(cx, cz, pts[(n - 1) * 2]!, pts[(n - 1) * 2 + 1]!, shade);
    }
  }

  /**
   * The cells of a field of view (`viewCells`) from (cx, cz): `rays` directions from `fromRad`, `stepRad` apart (0
   * north), each `perRay` cells of `cellM` deep in `seen`; a cell where you are plainly seen is filled in `plain`, one
   * where only your head is in `head`, and a hidden one is left empty. `heights` keeps the ground's height at every
   * corner of the cells, `(rays + 1) × (perRay + 1)` of them, for the frames until they are cast again: it is filled
   * when `fillHeights` says they were cast since.
   */
  // called through SenseDebugDeps' view (sense-debug.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  cells(
    cx: number,
    cz: number,
    fromRad: number,
    stepRad: number,
    rays: number,
    cellM: number,
    perRay: number,
    seen: Uint8Array,
    heights: Float32Array,
    fillHeights: boolean,
    plain: Shade,
    head: Shade,
  ): void {
    const toRad = fromRad + stepRad * (rays - 1),
      corners = perRay + 1;
    if (fillHeights)
      for (let k = 0; k <= rays; k++) {
        const e = edgeRad(fromRad, toRad, stepRad, k),
          s = Math.sin(e),
          c = -Math.cos(e);
        for (let j = 0; j <= perRay; j++) {
          const r = j * cellM;
          heights[k * corners + j] = this.groundAt(cx + s * r, cz + c * r) + LIFT_M;
        }
      }
    for (let i = 0; i < rays; i++) {
      const a = edgeRad(fromRad, toRad, stepRad, i),
        b = edgeRad(fromRad, toRad, stepRad, i + 1),
        sa = Math.sin(a),
        ca = -Math.cos(a),
        sb = Math.sin(b),
        cb = -Math.cos(b),
        ka = i * corners,
        kb = ka + corners;
      for (let j = 0; j < perRay; j++) {
        const code = seen[i * perRay + j];
        if (code === SeenCell.HIDDEN) continue;
        const colour = SHADES[code === SeenCell.PLAIN ? plain : head],
          r0 = j * cellM,
          r1 = r0 + cellM;
        if (this.areaVerts + (j > 0 ? 6 : 3) > AREA_TRIANGLES_MAX * 3) return;
        const ax0 = cx + sa * r0,
          az0 = cz + ca * r0,
          bx1 = cx + sb * r1,
          bz1 = cz + cb * r1;
        put(this.areaPos, this.areaColour, this.areaVerts++, ax0, heights[ka + j]!, az0, colour);
        put(this.areaPos, this.areaColour, this.areaVerts++, cx + sa * r1, heights[ka + j + 1]!, cz + ca * r1, colour);
        put(this.areaPos, this.areaColour, this.areaVerts++, bx1, heights[kb + j + 1]!, bz1, colour);
        if (j > 0) {
          put(this.areaPos, this.areaColour, this.areaVerts++, ax0, heights[ka + j]!, az0, colour);
          put(this.areaPos, this.areaColour, this.areaVerts++, bx1, heights[kb + j + 1]!, bz1, colour);
          put(this.areaPos, this.areaColour, this.areaVerts++, cx + sb * r0, heights[kb + j]!, cz + cb * r0, colour);
        }
      }
    }
  }

  private groundTriangle(ax: number, az: number, bx: number, bz: number, qx: number, qz: number, shade: Shade) {
    if (this.areaVerts + 3 > AREA_TRIANGLES_MAX * 3) return;
    const g = this.groundAt,
      colour = SHADES[shade];
    put(this.areaPos, this.areaColour, this.areaVerts++, ax, g(ax, az) + LIFT_M, az, colour);
    put(this.areaPos, this.areaColour, this.areaVerts++, bx, g(bx, bz) + LIFT_M, bz, colour);
    put(this.areaPos, this.areaColour, this.areaVerts++, qx, g(qx, qz) + LIFT_M, qz, colour);
  }
}

/**
 * The edge `k` of a field of view's directions, `stepRad` apart from `fromRad` to `toRad` (rad): each direction's cells
 * reach half way to the next on either side, and no further than the field's edges.
 */
function edgeRad(fromRad: number, toRad: number, stepRad: number, k: number): number {
  return Math.min(toRad, Math.max(fromRad, fromRad + (k - 0.5) * stepRad));
}

function put(
  pos: THREE.BufferAttribute,
  colourOf: THREE.BufferAttribute,
  i: number,
  x: number,
  y: number,
  z: number,
  c: THREE.Color,
) {
  const p = pos.array as Float32Array,
    q = colourOf.array as Float32Array,
    k = i * 3;
  p[k] = x;
  p[k + 1] = y;
  p[k + 2] = z;
  q[k] = c.r;
  q[k + 1] = c.g;
  q[k + 2] = c.b;
}
