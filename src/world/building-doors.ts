import { type BuildingShape, HOUSE_MAX_M2, HOUSE_MIN_M2, PLINTH_TOP_M, TIMBER_MAX_M2, windowRun } from './buildings';
import { BuildingKind, type WorldData } from './data';
import { type HouseFront, houseFronts, nearestHouseStreet } from './furniture/houses';
import type { FurnitureInput } from './furniture/placer';
import { vertexCentre } from './polygon';
import { arcLengths, pointAtArc } from './polyline';
import { hashInts } from './random';

// Where a house's front door goes: on the wall that faces the street, in a gap between its windows. Plain data and
// functions, so the render code only draws what this decides.

/** a door is this wide, and this much more with its frame (m) */
export const DOOR_W_M = 1.0,
  DOOR_FRAME_W_M = 1.2;
/** a door is this tall from the plinth's top, and its frame runs this much higher (m) */
export const DOOR_H_M = 2.1,
  DOOR_FRAME_TOP_M = 0.15;
/** the stoop in front of a door is this wide (m); it has to stay inside the wall too */
export const STOOP_W_M = 1.6;
/** the shortest wall a door goes on (m): the frame plus 0.2 m of wall each side */
const DOOR_WALL_MIN_M = DOOR_FRAME_W_M + 0.4;
/** The shapes of the canopy over a front door (#225): a small gabled roof, its ridge out from the wall, or a flat slab. */
export const CanopyKind = { GABLE: 'gable', FLAT: 'flat' } as const;
export type CanopyKind = (typeof CanopyKind)[keyof typeof CanopyKind];
/** a canopy is this wide and stands this far out from the wall (m) */
export const CANOPY_W_M = 1.6,
  CANOPY_DEPTH_M = 1.0;
/** its underside is this far above the plinth's top, over the door frame's (m), and it rises this much above that: a gabled one to its ridge, a flat one is a slab this thick */
export const CANOPY_BASE_M = 2.45,
  CANOPY_RISE_M = { [CanopyKind.GABLE]: 0.3, [CanopyKind.FLAT]: 0.1 };
/** it stays this far under the wall's top, clear of the eave (m) */
const CANOPY_EAVE_GAP_M = 0.2;
/** the share of houses with only the stoop over their door */
const NO_CANOPY_SHARE = 0.25;
/** moves the canopy's roll off the door's, which hashes the same two numbers */
const CANOPY_ROLL_SALT = 7919;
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
  const half = Math.max(DOOR_FRAME_W_M, STOOP_W_M, CANOPY_W_M) / 2; // the canopy never reaches past the wall's ends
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

/** A roll (0 to 1) for where a house's door goes and its colour, from where the house stands, not rnd(). */
export const doorRoll = (shape: Pick<BuildingShape, 'centre'>) =>
  hashInts(Math.round(shape.centre.x * 10), Math.round(shape.centre.z * 10));

/** A house's front door: which wall it is on, how far along it, and where it stands. */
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
}

/**
 * A house's front door, or null. A wall counts only where a door fits: tall enough under its eave, and a spot for it
 * between the windows. The render code draws it there, and the shop signs and the wheelie bins keep clear of it, so all
 * of them ask here. Only a house with trim gets one (hasHouseTrim): the callers check that.
 */
export function frontDoor(
  shape: Pick<BuildingShape, 'ring' | 'winding' | 'yAt' | 'hi' | 'area'>,
  street: Pt | null,
  roll: number,
): FrontDoor | null {
  const { ring, yAt, hi, winding } = shape,
    m = ring.length,
    isBlock = shape.area > TIMBER_MAX_M2,
    fits = (i: number, len: number) =>
      Math.min(yAt(ring[i]), yAt(ring[(i + 1) % m])) - (hi + PLINTH_TOP_M) > DOOR_H_M + 0.3 &&
      doorAlong(len, windowRun(len, isBlock), roll) !== null,
    wall = frontWall(ring, winding, street, fits);
  if (wall < 0) return null;
  const a = ring[wall],
    d = ring[(wall + 1) % m],
    len = Math.hypot(d.x - a.x, d.z - a.z),
    along = doorAlong(len, windowRun(len, isBlock), roll);
  if (along === null) return null;
  const ux = (d.x - a.x) / len,
    uz = (d.z - a.z) / len;
  return { wall, along, x: a.x + ux * along, z: a.z + uz * along, nx: winding * uz, nz: -winding * ux };
}

/** A canopy over a front door: its shape, and the height of its top (m). */
export interface DoorCanopy {
  kind: CanopyKind;
  top: number;
}

/**
 * The canopy over a house's front door (#225): gabled on a house with a ridge, flat on one without, and none on about a
 * quarter of them, rolled from where the house stands, not rnd(). A canopy that doesn't fit under the eave is dropped,
 * never scaled down. It can't pass the wall's ends, which doorAlong keeps clear of (CANOPY_W_M).
 */
export function doorCanopy(
  shape: Pick<BuildingShape, 'ring' | 'yAt' | 'hi' | 'building' | 'centre'>,
  door: Pick<FrontDoor, 'wall'>,
): DoorCanopy | null {
  const { ring, yAt, hi, building, centre } = shape;
  if (hashInts(Math.round(centre.x * 10) + CANOPY_ROLL_SALT, Math.round(centre.z * 10)) < NO_CANOPY_SHARE) return null;
  const kind = building.g ? CanopyKind.GABLE : CanopyKind.FLAT,
    top = hi + PLINTH_TOP_M + CANOPY_BASE_M + CANOPY_RISE_M[kind],
    wallTop = Math.min(yAt(ring[door.wall]), yAt(ring[(door.wall + 1) % ring.length]));
  return top + CANOPY_EAVE_GAP_M <= wallTop ? { kind, top } : null;
}

/** The point on the nearest street (class STREET or bigger, not a sidewalk) within reach of (x, z), or null: as houseFronts' street. */
export function nearestStreetPoint(data: WorldData, roads: FurnitureInput['roads'], x: number, z: number): Pt | null {
  const street = nearestHouseStreet(data, roads, () => true, x, z);
  return street && { x: street.x, z: street.z };
}

/**
 * The street point a house's door faces, by its outline: the one its mailbox and wheelie bins front (`houseFronts`: measured
 * from the middle of the corners, and moved to a mapped driveway's mouth), so a house has one street side. A building
 * `houseFronts` leaves out (a block, a shop), or one the builder moved, gets the nearest street point from the middle of its corners. `fronts` is the furniture's own, when it has
 * them; its streets differ from the ones here only by footpaths, which `nearestHouseStreet` never takes.
 */
export function doorStreets(
  data: WorldData,
  roads: FurnitureInput['roads'],
  fronts: readonly HouseFront[] = houseFronts(data, roads, () => true),
) {
  const byOutline = new Map(fronts.map(f => [f.outline, f])),
    arcs = new Map<number, number[]>(); // each street's arc lengths, once
  return (outline: readonly number[], _x: number, _z: number): Pt | null => {
    const f = byOutline.get(outline);
    // An outline that isn't one of `fronts`' (a building left out, or a house the builder moved, turned or added, whose
    // outline is a new array) is measured as houseFronts does, from the middle of its corners, not from the bounding
    // box's: a moved corner lot keeps the street its door faced. It loses only the driveway's pull.
    if (!f) {
      const c = vertexCentre(outline);
      return nearestStreetPoint(data, roads, c.x, c.z);
    }
    const line = roads.lines[f.ri].p;
    if (!arcs.has(f.ri)) arcs.set(f.ri, arcLengths(line));
    return pointAtArc(line, arcs.get(f.ri)!, f.alongM);
  };
}

/** Whether a building gets the houses' trim and a front door: not the church, not a shed or a barn; the render code also leaves out what it draws itself. */
export const hasHouseTrim = ({ building: b, area }: Pick<BuildingShape, 'building' | 'area'>) =>
  b.k !== BuildingKind.CHURCH && area >= HOUSE_MIN_M2 && area <= HOUSE_MAX_M2;
