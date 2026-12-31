// Geometry on flat [x, z, x, z, ...] arrays, in metres.
import { clamp } from './math';

/** Even-odd test: true when (x, z) is inside the polygon. */
export function pointInPolygon(p: readonly number[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i])
      inside = !inside;
  }
  return inside;
}

export interface Bounds {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** The middle of a polygon's vertices (not its area's centroid), flat [x, z, ...]. */
export function vertexCentre(p: readonly number[]) {
  let x = 0;
  let z = 0;
  for (let i = 0; i < p.length; i += 2) {
    x += p[i];
    z += p[i + 1];
  }
  const n = p.length / 2;
  return { x: x / n, z: z / n };
}

/** Grows `into` to cover the polygon, and returns it; with no `into`, the polygon's own bounding box. */
export function polygonBounds(
  p: readonly number[],
  into: Bounds = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity },
) {
  for (let i = 0; i < p.length; i += 2) {
    into.x0 = Math.min(into.x0, p[i]);
    into.x1 = Math.max(into.x1, p[i]);
    into.z0 = Math.min(into.z0, p[i + 1]);
    into.z1 = Math.max(into.z1, p[i + 1]);
  }
  return into;
}

/**
 * The point (u, v) of a frame (an origin and a turn, as a landmark's) at the world point (x, z): the inverse of
 * `fromFrame`, u along (cos angle, sin angle) and v along (-sin angle, cos angle).
 */
export function inFrame(
  { x: x0, z: z0, angle }: { x: number; z: number; angle: number },
  x: number,
  z: number,
  out = { u: 0, v: 0 }, // pass one to reuse it where this runs every step
) {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    dx = x - x0,
    dz = z - z0;
  out.u = dx * c + dz * s;
  out.v = dz * c - dx * s;
  return out;
}

/** The world point at (u, v) in a frame (an origin and a turn, as a landmark's): the inverse of `inFrame`. */
export function fromFrame(
  { x, z, angle }: { x: number; z: number; angle: number },
  u: number,
  v: number,
  out = { x: 0, z: 0 }, // pass one to reuse it where this runs every step
) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  out.x = x + u * c - v * s;
  out.z = z + u * s + v * c;
  return out;
}

/** Where along the segment from (ax, az) to (bx, bz) the point nearest (x, z) lies, from 0 at a to 1 at b. */
export function segmentParam(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax;
  const dz = bz - az;
  const lengthSq = dx * dx + dz * dz;
  return lengthSq ? clamp(((x - ax) * dx + (z - az) * dz) / lengthSq, 0, 1) : 0;
}

/** Distance from (x, z) to the segment from (ax, az) to (bx, bz). */
export function segmentDistance(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const t = segmentParam(x, z, ax, az, bx, bz);
  return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
}

/** Area of the polygon (m²), positive or negative with the way it winds. */
export function signedPolygonArea(p: number[]) {
  let twice = 0;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) twice += p[j] * p[i + 1] - p[i] * p[j + 1];
  return twice / 2;
}

/** Area of the polygon (m²), whichever way it winds. */
export function polygonArea(p: number[]) {
  return Math.abs(signedPolygonArea(p));
}

interface Pt {
  x: number;
  z: number;
}

/** > 0 when c is left of the line from a to b, < 0 right of it (x east, z south). */
export const turnOf = (ax: number, az: number, bx: number, bz: number, cx: number, cz: number) =>
  (bx - ax) * (cz - az) - (bz - az) * (cx - ax);

/** True when segment a–b crosses segment c–d. */
export function segmentsCross(a: Pt, b: Pt, cx: number, cz: number, dx: number, dz: number) {
  return (
    turnOf(a.x, a.z, b.x, b.z, cx, cz) * turnOf(a.x, a.z, b.x, b.z, dx, dz) < 0 &&
    turnOf(cx, cz, dx, dz, a.x, a.z) * turnOf(cx, cz, dx, dz, b.x, b.z) < 0
  );
}

/** True when segment a–b crosses the polygon's outline, flat [x, z, ...]. */
export function crossesOutline(p: readonly number[], a: Pt, b: Pt) {
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (segmentsCross(a, b, p[j], p[j + 1], p[i], p[i + 1])) return true;
  return false;
}

/**
 * The polygon's triangles by ear clipping, as indices into its corners (three per triangle), either winding, convex or
 * not; a polygon that crosses itself gets what clipping finds before it gives up. Plain arrays, for code that can't use
 * three's triangulator (the physics world's roofs). O(n²) for n corners: a building's outline, not a lake.
 */
export function triangulate(p: readonly number[]): number[] {
  const n = p.length / 2,
    out: number[] = [];
  if (n < 3) return out;
  let area = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) area += p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1];
  const turn = area > 0 ? 1 : -1, // the sign a convex corner's cross product has, for this winding
    left = Array.from({ length: n }, (_, i) => i);
  const cross = (a: number, b: number, c: number) =>
    (p[b * 2] - p[a * 2]) * (p[c * 2 + 1] - p[a * 2 + 1]) - (p[b * 2 + 1] - p[a * 2 + 1]) * (p[c * 2] - p[a * 2]);
  const inside = (a: number, b: number, c: number, k: number) =>
    cross(a, b, k) * turn >= 0 && cross(b, c, k) * turn >= 0 && cross(c, a, k) * turn >= 0;
  let guard = 0;
  while (left.length > 3 && guard++ < n * n) {
    let clipped = false;
    for (let i = 0; i < left.length; i++) {
      const a = left[(i + left.length - 1) % left.length],
        b = left[i],
        c = left[(i + 1) % left.length];
      if (cross(a, b, c) * turn <= 0) continue; // a reflex or flat corner is no ear
      let ear = true;
      for (const k of left)
        if (k !== a && k !== b && k !== c && inside(a, b, c, k)) {
          ear = false;
          break;
        }
      if (!ear) continue;
      out.push(a, b, c);
      left.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  if (left.length === 3) out.push(left[0], left[1], left[2]);
  return out;
}

/** Whether the segment from (ax, az) to (bx, bz) crosses the polygon's outline, or lies inside it. */
export function segmentMeetsPolygon(p: readonly number[], ax: number, az: number, bx: number, bz: number) {
  if (pointInPolygon(p, ax, az)) return true;
  const dx = bx - ax,
    dz = bz - az;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ex = p[i] - p[j],
      ez = p[i + 1] - p[j + 1],
      den = dx * ez - dz * ex;
    if (den === 0) continue;
    const t = ((p[j] - ax) * ez - (p[j + 1] - az) * ex) / den,
      u = ((p[j] - ax) * dz - (p[j + 1] - az) * dx) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true;
  }
  return false;
}
