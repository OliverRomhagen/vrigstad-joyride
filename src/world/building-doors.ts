import { type BuildingShape, HOUSE_MAX_M2, HOUSE_MIN_M2 } from './buildings';
import { BuildingKind, type WorldData } from './data';
import { nearestHouseStreet } from './furniture/houses';
import type { FurnitureInput } from './furniture/placer';
import { hashInts } from './random';

// Where a house's front door goes: on the wall that faces the street, in a gap between its windows. Plain data and
// functions, so the render code only draws what this decides.

/** The window tile's width (m): a 1.0 m window centred in it, so along a wall the windows stand about this far apart. */
export const WINDOW_TILE_M = 3.2;
// a house: no windows on a wall shorter than this, and none closer to a corner; a big building (an apartment block) has
// a regular grid closer to its corners
const HOUSE_WALL_MIN_M = 3,
  HOUSE_CORNER_M = 0.9,
  BLOCK_WALL_MIN_M = 1.6,
  BLOCK_CORNER_M = 0.4;

/**
 * Where a wall `len` metres long gets its windows (#413): `count` tiles `tile` metres wide from `start` metres along it,
 * centred, so the corners are clear; null for a wall too short for one. A short wall gets one window in its middle. The
 * tile keeps within 0.9 to 1.15 of WINDOW_TILE_M, so a window keeps about its size.
 */
export function windowRun(len: number, isBlock: boolean): { count: number; start: number; tile: number } | null {
  if (len < (isBlock ? BLOCK_WALL_MIN_M : HOUSE_WALL_MIN_M)) return null;
  const free = len - 2 * (isBlock ? BLOCK_CORNER_M : HOUSE_CORNER_M),
    count = Math.max(1, Math.round(free / WINDOW_TILE_M)),
    tile = Math.min(Math.max(free / count, 0.9 * WINDOW_TILE_M), 1.15 * WINDOW_TILE_M, len / count);
  return { count, start: (len - count * tile) / 2, tile };
}

/** the big buildings (apartment blocks) start here (m²): their windows sit in a grid, and their walls are plastered, not timber */
export const TIMBER_MAX_M2 = 450;
/** how high the plinth's top stands over the highest ground under a house, and the front door's height over it (m) */
export const PLINTH_TOP_M = 0.45,
  DOOR_H_M = 2.1;

/** a door is this wide, and this much more with its frame (m) */
export const DOOR_W_M = 1.0,
  DOOR_FRAME_W_M = 1.2;
/** the stoop in front of a door is this wide (m); it has to stay inside the wall too */
export const STOOP_W_M = 1.6;
/** the shortest wall a door goes on (m): the frame plus 0.2 m of wall each side */
const DOOR_WALL_MIN_M = DOOR_FRAME_W_M + 0.4;
/** a wall counts as facing the street when its outward normal and the way to the street's nearest point have a dot product above this */
const FACING_MIN = 0.3;
/** the painted window's frame width (m); the render code draws it, and a door keeps clear of half of it */
export const WINDOW_W_M = 1;
const WINDOW_HALF_W_M = WINDOW_W_M / 2;

interface Pt {
  x: number;
  z: number;
}

/**
 * The index of the wall that faces `street` most directly (the longer on a tie), or -1: no street, or no wall long enough
 * for a door that faces it. `fits` (wall index, length) says whether a door can go on that wall at all, so a wall that
 * can't take one doesn't win the choice over another that can. The wall from ring[i] to ring[i + 1]; `winding` is the footprint's, as BuildingShape's.
 */
export function frontWall(
  ring: readonly Pt[],
  winding: number,
  street: Pt | null,
  fits: (wall: number, len: number) => boolean = () => true,
): number {
  if (!street) return -1;
  const m = ring.length;
  let best = -1,
    bestDot = FACING_MIN,
    bestLen = 0;
  for (let i = 0; i < m; i++) {
    const a = ring[i],
      d = ring[(i + 1) % m],
      len = Math.hypot(d.x - a.x, d.z - a.z);
    if (len < DOOR_WALL_MIN_M || !fits(i, len)) continue;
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

/** The point on the nearest street (class STREET or bigger, not a sidewalk) within reach of (x, z), or null: as houseFronts' street. */
export function nearestStreetPoint(data: WorldData, roads: FurnitureInput['roads'], x: number, z: number): Pt | null {
  const street = nearestHouseStreet(data, roads, () => true, x, z);
  return street && { x: street.x, z: street.z };
}

/** A house's front door: which wall it is on, how far along it, where it stands, and the roll its colour comes from. */
export interface FrontDoor {
  /** the wall from ring[wall] to ring[wall + 1] of the house's BuildingShape */
  wall: number;
  /** the door's middle, this far along that wall from ring[wall] (m) */
  along: number;
  /** the door's middle on the wall line, and the wall's outward normal */
  x: number;
  z: number;
  nx: number;
  nz: number;
  /** 0 to 1 from where the house stands, so a house keeps its door's place and colour whatever the data's order */
  roll: number;
}

/** Whether a building gets the houses' trim: not the church, not a shed or a barn; the render code also leaves out what it draws itself. */
export const hasHouseTrim = ({ building: b, area }: BuildingShape) =>
  b.k !== BuildingKind.CHURCH && area >= HOUSE_MIN_M2 && area <= HOUSE_MAX_M2;

/**
 * The front door of a house with trim: on the wall that faces `street` and has room for it under its eave, in a gap between
 * the windows; null for no street, or no such wall. The render code draws the door here, and the wheelie bins keep clear of it.
 */
export function frontDoor(shape: BuildingShape, street: Pt | null): FrontDoor | null {
  if (!hasHouseTrim(shape)) return null;
  const { ring, winding, yAt, hi, area, centre } = shape;
  const m = ring.length,
    roll = hashInts(Math.round(centre.x * 10), Math.round(centre.z * 10)),
    runOf = (len: number) => windowRun(len, area > TIMBER_MAX_M2),
    // a wall counts only where a door fits: tall enough under its eave, and a spot for it between the windows
    fits = (i: number, len: number) =>
      Math.min(yAt(ring[i]), yAt(ring[(i + 1) % m])) - (hi + PLINTH_TOP_M) > DOOR_H_M + 0.3 &&
      doorAlong(len, runOf(len), roll) !== null,
    wall = frontWall(ring, winding, street, fits);
  if (wall < 0) return null;
  const a = ring[wall],
    d = ring[(wall + 1) % m],
    len = Math.hypot(d.x - a.x, d.z - a.z),
    along = doorAlong(len, runOf(len), roll) as number,
    ux = (d.x - a.x) / len,
    uz = (d.z - a.z) / len;
  return { wall, along, x: a.x + ux * along, z: a.z + uz * along, nx: winding * uz, nz: -winding * ux, roll };
}
