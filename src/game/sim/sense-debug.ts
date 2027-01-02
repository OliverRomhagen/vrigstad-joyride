// What `?debug=senses` shows of the senses (docs/plans/senses.md, "Debugging"), worked out here and drawn by
// render/sense-debug-view.ts: the rays sight cast, what a viewer can see where and a listener can hear in each direction, and
// why someone did or didn't see you. Plain data, no three.js or DOM. Nothing here runs unless the view is on.
import { wrap } from '#world/math';
import {
  type ClearLine,
  type Eye,
  litShare,
  type Muffle,
  muffledReachM,
  newSightTarget,
  PLAINLY_SEEN_SHARE,
  type SenseSpec,
  type SightPose,
  type SightTarget,
  sightRangeM,
  visibleShare,
} from './senses';

/** how many of the last sight rays are kept for drawing: a few steps' worth with every police car looking */
export const SIGHT_RAYS_KEPT = 64;
/** a ray kept this long fades out (s) */
export const SIGHT_RAY_SHOWN_S = 1;
// numbers per kept ray: from (x, y, z), to (x, y, z), where it was stopped (x, y, z), whether it was clear, its time
const RAY_FIELDS = 11;

/**
 * The last `SIGHT_RAYS_KEPT` lines of sight cast, oldest overwritten first, each with where it was stopped. Filled
 * only while the view is on: `physicsClearLine` is given it then (police-sight.ts).
 */
export class SightRays {
  readonly data = new Float32Array(SIGHT_RAYS_KEPT * RAY_FIELDS);
  private next = 0;
  private filled = 0;
  /** the time the rays are stamped with (s), which the page moves on */
  nowS = 0;

  /** How many rays are kept. */
  get count(): number {
    return this.filled;
  }

  /** A ray from a to b: clear, or stopped at h. */
  record(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    clear: boolean,
    hx: number,
    hy: number,
    hz: number,
  ): void {
    const k = this.next * RAY_FIELDS,
      d = this.data;
    d[k] = ax;
    d[k + 1] = ay;
    d[k + 2] = az;
    d[k + 3] = bx;
    d[k + 4] = by;
    d[k + 5] = bz;
    d[k + 6] = hx;
    d[k + 7] = hy;
    d[k + 8] = hz;
    d[k + 9] = clear ? 1 : 0;
    d[k + 10] = this.nowS;
    this.next = (this.next + 1) % SIGHT_RAYS_KEPT;
    this.filled = Math.min(this.filled + 1, SIGHT_RAYS_KEPT);
  }

  /** Ray `i` (0 … count − 1): its numbers start at `i * fields` in `data`. */
  static readonly fields = RAY_FIELDS;

  /** How old ray `i` is (s). */
  ageS(i: number): number {
    return this.nowS - this.data[i * RAY_FIELDS + 10]!;
  }
}

/** a field of view is cut into at most this many cells along each direction … */
const VIEW_CELLS_PER_RAY = 24;
/** … each between these deep (m): a cat's short sight gets metre cells, the police's long sight 5 m ones */
const VIEW_CELL_MIN_M = 1,
  VIEW_CELL_MAX_M = 5;
/**
 * how far inside the field's edges its outer directions are cast (rad): exactly on the edge, `visibleShare`'s angle
 * test compares two equal numbers, and rounding hides some cells and not others
 */
const VIEW_EDGE_IN_RAD = 1e-4;

/** What a viewer sees of you at a cell of its field of view (`viewCells`). */
export const SeenCell = { HIDDEN: 0, HEAD: 1, PLAIN: 2 } as const;

/** How deep each cell is that `viewCells` cuts a field of view of this kind into (m). */
export const viewCellM = (spec: Readonly<SenseSpec>): number =>
  Math.min(VIEW_CELL_MAX_M, Math.max(VIEW_CELL_MIN_M, spec.sightM / VIEW_CELLS_PER_RAY));

/** How many cells deep `viewCells` cuts a field of view of this kind, at its full day range. */
export const viewCellsPerRay = (spec: Readonly<SenseSpec>): number => Math.ceil(spec.sightM / viewCellM(spec));

const _cell = newSightTarget(); // viewCells puts you in each cell in turn

/**
 * What a viewer at `eye` would see of you standing in each cell of its field of view: `rays` directions across it,
 * each cut into `viewCellsPerRay(spec)` cells `viewCellM(spec)` deep, written to `out` direction by direction as
 * `SeenCell`s. Each cell is the real check, `visibleShare`, with you (`pose`) on the ground (`groundAt`) at its
 * middle, `liftM` above it (below, crouched), in the light there as the viewer sees it (`lightAt`) and through
 * `clearLine`: behind a hedge it sees a head where the line to it clears the hedge, and you again further off where
 * the line has come down to clear it. The near range, where it senses you whatever the angle, is left to the
 * drawing, as a circle.
 */
export function viewCells(
  eye: Readonly<Eye>,
  spec: Readonly<SenseSpec>,
  lightAt: (x: number, z: number) => number,
  rays: number,
  pose: SightPose,
  clearLine: ClearLine,
  groundAt: (x: number, z: number) => number,
  out: Uint8Array,
  liftM = 0,
): void {
  const perRay = viewCellsPerRay(spec),
    cellM = viewCellM(spec),
    half = Math.max(0, spec.sightHalfAngleRad - VIEW_EDGE_IN_RAD),
    from = eye.h - half,
    step = (2 * half) / Math.max(1, rays - 1);
  _cell.pose = pose;
  for (let i = 0; i < rays; i++) {
    const a = from + i * step,
      fx = Math.sin(a),
      fz = -Math.cos(a);
    for (let j = 0; j < perRay; j++) {
      const m = (j + 0.5) * cellM;
      _cell.x = eye.x + fx * m;
      _cell.z = eye.z + fz * m;
      _cell.baseY = groundAt(_cell.x, _cell.z) + liftM;
      const share = visibleShare(eye, spec, _cell, lightAt(_cell.x, _cell.z), clearLine);
      out[i * perRay + j] = share >= PLAINLY_SEEN_SHARE ? SeenCell.PLAIN : share > 0 ? SeenCell.HEAD : SeenCell.HIDDEN;
    }
  }
}

/**
 * How far a noise of radius `radiusM` is heard by a listener at (x, z) with `hearScale`, in `rays` directions round
 * it: for each, the furthest a noise can be and still be heard past the houses on the way (`muffle`), written to `out`
 * as x, z pairs. A few rounds settle it: the reach sets which houses count, and they set the reach.
 */
export function hearingReach(
  x: number,
  z: number,
  radiusM: number,
  hearScale: number,
  muffle: Muffle,
  rays: number,
  out: Float32Array,
): void {
  const openM = radiusM * hearScale;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2,
      fx = Math.sin(a),
      fz = -Math.cos(a);
    let m = openM;
    for (let round = 0; round < 3; round++) m = muffledReachM(openM, muffle(x, z, x + fx * m, z + fz * m, 2));
    out[i * 2] = x + fx * m;
    out[i * 2 + 1] = z + fz * m;
  }
}

/**
 * Why a viewer at `eye` does or doesn't see `target`, as lines for the console's `senses why`: each check in the order
 * `visibleShare` makes them, with its numbers, and what it found. `clearLine` is cast again, as the check casts it.
 */
export function explainSight(
  eye: Readonly<Eye>,
  spec: Readonly<SenseSpec>,
  target: Readonly<SightTarget>,
  light: number,
  clearLine: ClearLine,
): string[] {
  const lines: string[] = [],
    dx = target.x - eye.x,
    dz = target.z - eye.z,
    d = Math.hypot(dx, dz),
    rangeM = sightRangeM(spec, light),
    off = Math.abs(wrap(Math.atan2(dx, -dz) - eye.h));
  lines.push(`distance ${d.toFixed(1)} m; light ${litShare(light).toFixed(2)}, so it sees to ${rangeM.toFixed(1)} m`);
  if (d <= spec.nearSenseM) lines.push(`within its near range of ${spec.nearSenseM} m: any angle`);
  else if (d > rangeM) lines.push('too far to see in this light');
  else
    lines.push(
      `${off.toFixed(2)} rad off where it looks; it sees ${spec.sightHalfAngleRad} rad either side: ${off <= spec.sightHalfAngleRad ? 'in view' : 'out of view'}`,
    );
  const rays: string[] = [];
  const share = visibleShare(eye, spec, target, light, (ax, ay, az, bx, by, bz) => {
    const clear = clearLine(ax, ay, az, bx, by, bz);
    rays.push(`ray to ${(by - target.baseY).toFixed(1)} m up: ${clear ? 'clear' : 'blocked'}`);
    return clear;
  });
  lines.push(...rays);
  lines.push(
    share <= 0
      ? 'sees nothing of you'
      : share < PLAINLY_SEEN_SHARE
        ? `sees ${share.toFixed(1)} of you: your head, which draws a look`
        : `sees ${share.toFixed(1)} of you: plainly`,
  );
  return lines;
}
