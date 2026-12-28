// Following a planned line along the roads (police.ts): how long it is, which vertex the car has reached, the point
// ahead it steers at, and how far it has strayed. Plain maths, no three.js or DOM, metres; nothing allocated on the hot path.
import type { Point } from '#world/roads';

const _p = { x: 0, z: 0 }; // the projection's nearest point, reused so a frame allocates nothing
// how many segments ahead progress may move in one call: a route that comes back past itself (a U round a block) must
// not jump to its far side
const ADVANCE_SEGS = 3;

// (x, z) projected onto segment i (line[i-1] to line[i]): the nearest point into `_p`, squared distance returned
function project(line: readonly Point[], i: number, x: number, z: number): number {
  const [ax, az] = line[i - 1]!,
    [bx, bz] = line[i]!,
    dx = bx - ax,
    dz = bz - az,
    len2 = dx * dx + dz * dz,
    t = len2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2)) : 0,
    px = ax + dx * t,
    pz = az + dz * t;
  _p.x = px;
  _p.z = pz;
  return (x - px) * (x - px) + (z - pz) * (z - pz);
}

/** Total metres along the polyline `line`. */
export function routeLength(line: readonly Point[]): number {
  let len = 0;
  for (let i = 1; i < line.length; i++) len += Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]);
  return len;
}

/**
 * Index of the first vertex the car at (x, z) has not yet reached: the end of the line segment nearest it, searched
 * over the ADVANCE_SEGS segments from `fromSeg` forward, so progress only moves forward and never leaps ahead.
 */
export function advanceOnRoute(line: readonly Point[], fromSeg: number, x: number, z: number): number {
  const first = Math.max(1, fromSeg);
  if (line.length < 2) return 1;
  if (first >= line.length) return line.length - 1;
  let best = first,
    bd = Infinity;
  for (let i = first; i < Math.min(line.length, first + ADVANCE_SEGS); i++) {
    const d2 = project(line, i, x, z);
    if (d2 < bd) {
      bd = d2;
      best = i;
    }
  }
  return best;
}

/**
 * The point `lookAheadM` metres ahead along `line` from where the car at (x, z) is on segment `seg`, written into `out`
 * (clamped to the final vertex).
 */
export function steerPoint(
  line: readonly Point[],
  seg: number,
  x: number,
  z: number,
  lookAheadM: number,
  out: { x: number; z: number },
): { x: number; z: number } {
  if (line.length === 0) {
    out.x = x;
    out.z = z;
    return out;
  }
  const s = Math.max(1, Math.min(seg, line.length - 1));
  project(line, s, x, z);
  let cx = _p.x,
    cz = _p.z,
    left = Math.max(0, lookAheadM);
  for (let i = s; i < line.length; i++) {
    const bx = line[i]![0],
      bz = line[i]![1],
      dx = bx - cx,
      dz = bz - cz,
      len = Math.hypot(dx, dz);
    if (len > 0 && left <= len) {
      const t = left / len;
      out.x = cx + dx * t;
      out.z = cz + dz * t;
      return out;
    }
    left -= len;
    cx = bx;
    cz = bz;
  }
  out.x = cx;
  out.z = cz;
  return out;
}

/** Distance (m) from (x, z) to the nearest point of `line`. */
export function offRouteDistM(line: readonly Point[], x: number, z: number): number {
  if (line.length === 0) return Infinity;
  if (line.length === 1) return Math.hypot(x - line[0]![0], z - line[0]![1]);
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const d2 = project(line, i, x, z);
    if (d2 < best) best = d2;
  }
  return Math.sqrt(best);
}
