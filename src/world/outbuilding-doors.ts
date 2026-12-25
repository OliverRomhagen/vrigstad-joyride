import { doorRoll, frontWall } from './building-doors';
import { BuildingFamily, buildingFamilies } from './building-families';
import type { BuildingShape, PointXZ } from './buildings';
import { RoadClass, RoadUse, type WorldData } from './data';
import type { FurnitureInput } from './furniture/placer';
import { pointInPolygon, polygonBounds, segmentParam, vertexCentre } from './polygon';

// The doors of the buildings that aren't homes (#1341, #225 §3): a garage's, a shed's, a barn's, and an industrial
// building's loading doors with a door for people beside them. They open from the ground, on the wall that faces the
// road or the yard. Plain data and functions, as building-doors.ts; render/outbuilding-door-mesh.ts draws them.

export const OutbuildingDoorKind = {
  GARAGE: 'garage',
  SHED: 'shed',
  BARN: 'barn',
  LOADING: 'loading',
  PERSONNEL: 'personnel',
} as const;
export type OutbuildingDoorKind = (typeof OutbuildingDoorKind)[keyof typeof OutbuildingDoorKind];

/** the frame round these doors: its width at each side and over the top (m) */
export const OUTBUILDING_FRAME_M = 0.12;
const GARAGE_W_M = 2.4,
  GARAGE_H_M = 2.1,
  SHED_W_M = 0.9,
  SHED_H_M = 1.9,
  PERSONNEL_W_M = 0.9,
  PERSONNEL_H_M = 2.05;
/** a barn's doors, and the least they shrink to on a small one (m) */
const BARN_W_M = 3.2,
  BARN_H_M = 3,
  BARN_LEAST_M = 2.4;
/** a loading door is between these wide, by the building's roll, this tall, or down to the least under a low roof (m) */
const LOADING_W_MIN_M = 3.5,
  LOADING_W_MAX_M = 4.5,
  LOADING_H_M = 3.5,
  LOADING_H_LEAST_M = 3;
/** one loading door for each this much wall (m), and the wall between one and the door for people beside it (m) */
const WALL_PER_LOADING_DOOR_M = 25,
  PERSONNEL_GAP_M = 0.8;
/** a garage is at least this big (m²) and deep in from its door (m), and this near the road or driveway a car comes by (m) */
const GARAGE_MIN_M2 = 15,
  GARAGE_DEPTH_M = 4.5,
  GARAGE_ROAD_M = 25;
/** how far a barn's or an industrial building's walls are from the road its doors face, at most (m) */
const YARD_ROAD_M = 60;
/** a shed by no road opens towards the nearest house within this (m) */
const YARD_HOUSE_M = 40;
/** a door keeps its frame this far in from its wall's ends (m), clear of the corner boards */
const WALL_END_M = 0.25;
/** and this far under the wall's top (m): under the eave, which hangs down in front of a gabled roof's walls, or the flat roof's board */
const EAVE_CLEAR_M = 0.45,
  FLAT_CLEAR_M = 0.25;
/** nothing stands in front of a door this far out (m) */
const CLEAR_OUT_M = 1.5;

/** One door: its size, where its middle is on the wall's line, along the wall (u) and out from it (n), as unit vectors. */
export interface OutbuildingDoor {
  kind: OutbuildingDoorKind;
  widthM: number;
  /** its height over the ground it stands on (m) */
  heightM: number;
  x: number;
  z: number;
  ux: number;
  uz: number;
  nx: number;
  nz: number;
}

type DoorShape = Pick<BuildingShape, 'outline' | 'winding' | 'yAt' | 'hi' | 'area' | 'building' | 'centre'>;

/** How tall a door the wall at `i` has room for under the roof (m). */
function roomUnderRoof({ outline, yAt, hi, building }: DoorShape, i: number) {
  const wallTop = Math.min(yAt(outline[i]), yAt(outline[(i + 1) % outline.length]));
  return wallTop - hi - OUTBUILDING_FRAME_M - (building.g ? EAVE_CLEAR_M : FLAT_CLEAR_M);
}

/** The wall length a door `widthM` wide needs (m). */
const wallFor = (widthM: number) => widthM + 2 * (OUTBUILDING_FRAME_M + WALL_END_M);

/** A wall of a footprint: its first corner, its direction, its outward normal and its length. */
function wallOf({ outline, winding }: DoorShape, i: number) {
  const a = outline[i],
    d = outline[(i + 1) % outline.length],
    len = Math.hypot(d.x - a.x, d.z - a.z),
    ux = (d.x - a.x) / len,
    uz = (d.z - a.z) / len;
  return { a, ux, uz, nx: winding * uz, nz: -winding * ux, len };
}

/** Whether a wall has GARAGE_DEPTH_M of building behind it. */
function deepEnough(shape: DoorShape, i: number) {
  const { a, nx, nz } = wallOf(shape, i);
  return shape.outline.some(p => (a.x - p.x) * nx + (a.z - p.z) * nz >= GARAGE_DEPTH_M);
}

/**
 * The doors on the wall that best faces `towards`, or none: `isClear` says whether the ground in front of a door is
 * free. `roll` (0 to 1) picks a shed door's place and a loading door's width.
 */
function doorsTowards(
  shape: DoorShape,
  kind: OutbuildingDoorKind,
  towards: PointXZ | null,
  roll: number,
  isClear: (x: number, z: number) => boolean,
): OutbuildingDoor[] {
  // [width, height] on wall i, or null where it doesn't fit
  const sizeOn = (i: number, len: number): [number, number] | null => {
    const room = roomUnderRoof(shape, i),
      fixed = (w: number, h: number): [number, number] | null => (room >= h && len >= wallFor(w) ? [w, h] : null);
    if (kind === OutbuildingDoorKind.GARAGE) return deepEnough(shape, i) ? fixed(GARAGE_W_M, GARAGE_H_M) : null;
    if (kind === OutbuildingDoorKind.SHED) return fixed(SHED_W_M, SHED_H_M);
    if (kind === OutbuildingDoorKind.BARN) {
      const w = Math.min(BARN_W_M, len - wallFor(0)),
        h = Math.min(BARN_H_M, room);
      return w >= BARN_LEAST_M && h >= BARN_LEAST_M ? [w, h] : null;
    }
    const w = Math.min(LOADING_W_MIN_M + roll * (LOADING_W_MAX_M - LOADING_W_MIN_M), len - wallFor(0)),
      h = Math.min(LOADING_H_M, room);
    return w >= LOADING_W_MIN_M && h >= LOADING_H_LEAST_M ? [w, h] : null;
  };
  const { outline } = shape,
    isFree = (i: number) => {
      const { a, ux, uz, nx, nz, len } = wallOf(shape, i);
      return isClear(a.x + (ux * len) / 2 + nx * CLEAR_OUT_M, a.z + (uz * len) / 2 + nz * CLEAR_OUT_M);
    },
    wall = frontWall(outline, shape.winding, towards, (i, len) => sizeOn(i, len) !== null && isFree(i));
  if (wall < 0) return [];
  const { a, ux, uz, nx, nz, len } = wallOf(shape, wall),
    [w, h] = sizeOn(wall, len) as [number, number], // fits, or the wall wouldn't have been picked
    at = (k: OutbuildingDoorKind, along: number, widthM: number, heightM: number): OutbuildingDoor => ({
      kind: k,
      widthM,
      heightM,
      x: a.x + ux * along,
      z: a.z + uz * along,
      ux,
      uz,
      nx,
      nz,
    });
  if (kind === OutbuildingDoorKind.SHED) {
    const end = wallFor(w) / 2;
    return [at(kind, end + roll * (len - 2 * end), w, h)];
  }
  if (kind !== OutbuildingDoorKind.LOADING) return [at(kind, len / 2, w, h)];
  const count = Math.max(1, Math.floor(len / WALL_PER_LOADING_DOOR_M)),
    besideM = PERSONNEL_GAP_M + 2 * OUTBUILDING_FRAME_M + PERSONNEL_W_M, // the wall the door for people takes
    hasPersonnel = len >= wallFor(w) + besideM,
    // on a wall with one loading door, the pair is centred
    shift = hasPersonnel && count === 1 ? besideM / 2 : 0,
    doors = Array.from({ length: count }, (_, k) => at(kind, (len * (k + 0.5)) / count - shift, w, h));
  if (hasPersonnel) {
    const along = len / (2 * count) - shift + w / 2 + besideM - PERSONNEL_W_M / 2;
    doors.push(at(OutbuildingDoorKind.PERSONNEL, along, PERSONNEL_W_M, PERSONNEL_H_M));
  }
  return doors;
}

/** The nearest point within `reachM` of (x, z) on a road a car drives (up to class `least`), or null. */
function nearestDrivable(data: WorldData, roads: RoadLookup, x: number, z: number, reachM: number, least: RoadClass) {
  let best: PointXZ | null = null,
    bestM = reachM;
  roads.forEachSegmentNear(x, z, reachM, (ax, az, bx, bz, ri) => {
    if (roads.lines[ri].c > least || data.r[ri].s === RoadUse.SIDEWALK) return;
    const t = segmentParam(x, z, ax, az, bx, bz),
      px = ax + (bx - ax) * t,
      pz = az + (bz - az) * t,
      m = Math.hypot(px - x, pz - z);
    if (m > bestM) return;
    bestM = m;
    best = { x: px, z: pz };
  });
  return best;
}

type RoadLookup = Pick<FurnitureInput['roads'], 'lines' | 'forEachSegmentNear'>;

/**
 * Says which doors a building has, by its shape and its index in `data.b`: null for a house, which gets a front door
 * instead (frontDoor), and none (an empty list) for another building with no wall that can take one. All that draw the
 * doors or keep clear of them ask here. A building added in the builder is past the end of `data.b`, and so a house, until
 * it is saved: from the next load it is told by its size and place like any other. `roll` is the building's doorRoll, which
 * a caller that has kept the one it had before it moved passes in.
 */
export function outbuildingDoors(data: WorldData, roads: RoadLookup) {
  const families = buildingFamilies(data),
    footprints = data.b.map(({ p }) => ({ p, ...polygonBounds(p) }));
  return (shape: DoorShape, index: number, roll = doorRoll(shape)): OutbuildingDoor[] | null => {
    const family = families[index] ?? BuildingFamily.HOUSE;
    if (family === BuildingFamily.HOUSE) return null;
    const { x, z } = shape.centre,
      halfM = Math.max(...shape.outline.map(p => Math.hypot(p.x - x, p.z - z))),
      isClear = (px: number, pz: number) =>
        !footprints.some(
          (f, i) => i !== index && px >= f.x0 && px <= f.x1 && pz >= f.z0 && pz <= f.z1 && pointInPolygon(f.p, px, pz),
        ),
      doors = (kind: OutbuildingDoorKind, towards: PointXZ | null) => doorsTowards(shape, kind, towards, roll, isClear);
    if (family !== BuildingFamily.OUTBUILDING) {
      const kind = family === BuildingFamily.BARN ? OutbuildingDoorKind.BARN : OutbuildingDoorKind.LOADING;
      return doors(kind, nearestDrivable(data, roads, x, z, YARD_ROAD_M + halfM, RoadClass.TRACK));
    }
    const road = nearestDrivable(data, roads, x, z, GARAGE_ROAD_M + halfM, RoadClass.SERVICE);
    const garage = shape.area >= GARAGE_MIN_M2 ? doors(OutbuildingDoorKind.GARAGE, road) : [];
    if (garage.length) return garage;
    let house: PointXZ | null = null,
      houseM = YARD_HOUSE_M;
    footprints.forEach(({ p }, i) => {
      if (families[i] !== BuildingFamily.HOUSE) return;
      const c = vertexCentre(p),
        m = Math.hypot(c.x - x, c.z - z);
      if (m >= houseM) return;
      houseM = m;
      house = c;
    });
    const toHouse = doors(OutbuildingDoorKind.SHED, house);
    return toHouse.length ? toHouse : doors(OutbuildingDoorKind.SHED, road);
  };
}

/** What outbuildingDoors returns: built once at load and shared by all that ask, as each build walks every building. */
export type OutbuildingDoorsAt = ReturnType<typeof outbuildingDoors>;
