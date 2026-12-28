// What `?debug=senses` shows of the senses (docs/plans/senses.md, "Debugging"), worked out here and drawn by
// render/sense-debug-view.ts: the rays sight cast, what a viewer can see and a listener can hear in each direction, and
// why someone did or didn't see you. Plain data, no three.js or DOM. Nothing here runs unless the view is on.
import { wrap } from '#world/math';
import {
  type ClearLine,
  type Eye,
  litShare,
  type Muffle,
  muffledReachM,
  PLAINLY_SEEN_SHARE,
  type SenseSpec,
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

/**
 * How far along the line from (ax, ay, az) to (bx, by, bz) the first thing that blocks sight stands, 0 … 1, or 1 for
 * nothing: the physics world's casts, given by page code.
 */
export type SightReach = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => number;

/**
 * What a viewer at `eye` can see of someone standing on the ground, in `rays` directions across its field of view:
 * for each, the point where the line to a chest at full range is first blocked, written to `out` as x, z pairs. The
 * field and the range are the kind's in `light`; `groundAt` puts the chest over the ground at the far end. The near
 * range, where it senses you whatever the angle, is left to the drawing, as a circle.
 */
export function viewshed(
  eye: Readonly<Eye>,
  spec: Readonly<SenseSpec>,
  light: number,
  rays: number,
  reach: SightReach,
  groundAt: (x: number, z: number) => number,
  chestM: number,
  out: Float32Array,
): void {
  const rangeM = sightRangeM(spec, light),
    from = eye.h - spec.sightHalfAngleRad,
    step = (2 * spec.sightHalfAngleRad) / Math.max(1, rays - 1);
  for (let i = 0; i < rays; i++) {
    const a = from + i * step,
      fx = Math.sin(a),
      fz = -Math.cos(a),
      sx = eye.x + fx * eye.clearM,
      sz = eye.z + fz * eye.clearM,
      ex = eye.x + fx * rangeM,
      ez = eye.z + fz * rangeM,
      t = reach(sx, eye.y, sz, ex, groundAt(ex, ez) + chestM, ez),
      m = eye.clearM + (rangeM - eye.clearM) * t;
    out[i * 2] = eye.x + fx * m;
    out[i * 2 + 1] = eye.z + fz * m;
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
