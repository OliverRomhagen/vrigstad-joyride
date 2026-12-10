import { RoadClass, RoadUse, type WorldData } from './data';
import type { RoadNetwork } from './roads';

// Where a house's front door goes: on the wall that faces the street, in a gap between its windows. Plain data and
// functions, so the render code only draws what this decides.

/** a door is this wide, and this much more with its frame (m) */
export const DOOR_W_M = 1.0,
  DOOR_FRAME_W_M = 1.2;
/** the stoop in front of a door is this wide (m); it has to stay inside the wall too */
export const STOOP_W_M = 1.6;
/** the shortest wall a door goes on (m): the frame plus 0.2 m of wall each side */
const DOOR_WALL_MIN_M = DOOR_FRAME_W_M + 0.4;
/** a wall counts as facing the street when its outward normal and the way to the street's nearest point have a dot product above this */
const FACING_MIN = 0.3;
/** half the width of a window (m): as WINDOW_W_M in the render code, which the world code can't import */
const WINDOW_HALF_W_M = 0.5;

interface Pt {
  x: number;
  z: number;
}

/**
 * The index of the wall that faces `street` most directly (the longer on a tie), or -1: no street, or no wall long enough
 * for a door that faces it. The wall from ring[i] to ring[i + 1]; `winding` is the footprint's, as BuildingShape's.
 */
export function frontWall(ring: readonly Pt[], winding: number, street: Pt | null): number {
  if (!street) return -1;
  const m = ring.length;
  let best = -1,
    bestDot = FACING_MIN,
    bestLen = 0;
  for (let i = 0; i < m; i++) {
    const a = ring[i],
      d = ring[(i + 1) % m],
      len = Math.hypot(d.x - a.x, d.z - a.z);
    if (len < DOOR_WALL_MIN_M) continue;
    const nx = (winding * (d.z - a.z)) / len,
      nz = (-winding * (d.x - a.x)) / len,
      tx = street.x - (a.x + d.x) / 2,
      tz = street.z - (a.z + d.z) / 2,
      dot = (nx * tx + nz * tz) / (Math.hypot(tx, tz) || 1);
    if (dot > bestDot + 1e-9 || (Math.abs(dot - bestDot) <= 1e-9 && len > bestLen)) {
      best = i;
      bestDot = dot;
      bestLen = len;
    }
  }
  return best;
}

/**
 * How far along a wall `len` m long its door's middle goes: on a boundary between two window tiles, or beside
 * the window on a wall with only one (`run`, as windowRun gives it; null for a wall with no windows), never at the wall's ends, picked by `pick`
 * (0 to 1) so the houses along a street don't all put it in the same place. Null when no spot has room for the stoop.
 */
export function doorAlong(
  len: number,
  run: { count: number; start: number; tile: number } | null,
  pick: number,
): number | null {
  const half = Math.max(DOOR_FRAME_W_M, STOOP_W_M) / 2;
  if (!run) return len >= DOOR_WALL_MIN_M ? len / 2 : null;
  const spots: number[] = [];
  if (run.count === 1) {
    // one window, no boundary: the middle of the gap on either side of it, kept only where the stoop fits beside it
    const mid = run.start + run.tile / 2;
    for (const along of [(mid - WINDOW_HALF_W_M) / 2, (mid + WINDOW_HALF_W_M + len) / 2])
      if (along >= half && along <= len - half && Math.abs(along - mid) >= WINDOW_HALF_W_M + half) spots.push(along);
  }
  for (let k = 1; k < run.count; k++) {
    const along = run.start + k * run.tile;
    if (along >= half && along <= len - half) spots.push(along);
  }
  return spots.length ? spots[Math.min(spots.length - 1, Math.floor(pick * spots.length))] : null;
}

/** how far from a house the street its door faces can be (m): as houseFronts' */
const STREET_REACH_M = 35;

/** The point on the nearest street (class STREET or bigger, not a sidewalk) within STREET_REACH_M of (x, z), or null. */
export function nearestStreetPoint(data: WorldData, roads: RoadNetwork, x: number, z: number): Pt | null {
  let best: Pt | null = null,
    bestD = STREET_REACH_M;
  roads.forEachSegmentNear(x, z, STREET_REACH_M, (ax, az, bx, bz, ri) => {
    if (roads.lines[ri].c > RoadClass.STREET || data.r[ri].s === RoadUse.SIDEWALK) return;
    const ex = bx - ax,
      ez = bz - az,
      t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))),
      px = ax + t * ex,
      pz = az + t * ez,
      d = Math.hypot(x - px, z - pz);
    if (d < bestD) {
      bestD = d;
      best = { x: px, z: pz };
    }
  });
  return best;
}
