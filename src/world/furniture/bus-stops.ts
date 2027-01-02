// Bus stops (#3057): each mapped shelter where OpenStreetMap has it, open towards its stop's road, and each stop's sign,
// by its shelter or at the kerb. The bench of a stop without a shelter, and every stop's bin, are in seats.ts. Pure: no
// three.js.
import { FurnitureCode, type FurniturePoint, ROAD_WIDTH_M, RoadClass } from '#world/data';
import { segmentDistance, segmentParam } from '#world/polygon';
import { hash01 } from '#world/random';
import { BUS_SHELTER, FURNITURE } from './definitions';
import { heading, osmKey, type Placer } from './placer';

/** Vrigstad busstation's stop, an OSM node: where Länstrafiken's bus stands (src/game/main.ts) and the palms go */
export const BUSSTATION_STOP_OSM = 12750311012;
/** the palm planters stand this far along from the shelter's middle, either end, and this far back from its middle (m) */
const PALM_ALONG_M = 3.7; // the fans clear the sign at the shelter's front corner
const PALM_BACK_M = 0.15;

/** a bus stop finds its street within this (m) */
const BUS_ROAD_REACH_M = 30;
/** a stop mapped this near a service road is on it (m): a station's bus loop, which it then takes over any street */
const ON_SERVICE_ROAD_M = 2;
/** a mapped shelter this close to a stop, and nearer it than to any other stop, is that stop's (m) */
const SHELTER_REACH_M = 25;
/** without a shelter, the sign stands this far out from the carriageway's edge; by one, this far past the shelter's end (m) */
const SIGN_KERB_M = 0.8;
const SIGN_PAST_SHELTER_M = 0.8;
/** by a shelter, the bin stands this far past the shelter's other end from the sign (m) */
const BIN_PAST_SHELTER_M = 0.8;
/** or, when a path runs past that end, this far past the sign (m) */
const BIN_PAST_SIGN_M = 0.8;
/** and by the busstation's palms, this far past the reach of the palm's fans, clear of both footprints (m) */
const BIN_PAST_PALM_M = 0.7;
/** by a shelter, the sign takes its other end when a road's or a path's edge comes closer than this to the first (m) */
const SIGN_PATH_CLEAR_M = 0.5;
/** without a shelter, the sign stands this far along the kerb from the bench, on the side away from its bin (m) */
const SIGN_FROM_BENCH_M = 1.5;

type RoadPoint = NonNullable<ReturnType<Placer['nearestRoadPoint']>>;

/**
 * The road a bus stops on by (x, z): a service road only when the point is on one, as a station's stop is on its bus
 * loop, else the nearest street within reach, so a driveway or a parking aisle nearer a stop than its street isn't taken.
 * A stop at a street's kerb is nearer the street's edge than a driveway's centre line where the driveway leaves the
 * street beside it, so the service road counts only when the stop is nearer its centre line than the street's edge.
 */
export function busRoadPoint(placer: Placer, x: number, z: number): RoadPoint | null {
  const { lines } = placer.input.roads;
  const street = placer.nearestRoadPoint(x, z, RoadClass.STREET, BUS_ROAD_REACH_M);
  const on = placer.nearestRoadPoint(x, z, RoadClass.SERVICE, ON_SERVICE_ROAD_M);
  if (on && lines[on.ri].c === RoadClass.SERVICE && (!street || on.d < street.d - ROAD_WIDTH_M[lines[street.ri].c] / 2))
    return on;
  return street;
}

/** Only the busstation's stop has palms by its shelter (placePalms). */
const hasPalms = (stop: FurniturePoint) => stop.i === BUSSTATION_STOP_OSM && !stop.e;

const stops = (data: Placer['data']) => (data.fu ?? []).filter(f => f.k === FurnitureCode.BUS_STOP);
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** The stop nearest a mapped shelter, within reach, or null: the one the shelter belongs to. */
function shelterStop(data: Placer['data'], shelter: FurniturePoint): FurniturePoint | null {
  let best: FurniturePoint | null = null;
  for (const s of stops(data))
    if (dist(s, shelter) <= SHELTER_REACH_M && (!best || dist(s, shelter) < dist(best, shelter))) best = s;
  return best;
}

/** The stop's mapped shelter: the nearest of those it is the nearest stop to, or null. */
function stopShelter(data: Placer['data'], stop: FurniturePoint): FurniturePoint | null {
  let best: FurniturePoint | null = null;
  for (const s of data.fu ?? [])
    if (
      s.k === FurnitureCode.BUS_SHELTER &&
      shelterStop(data, s) === stop &&
      (!best || dist(s, stop) < dist(best, stop))
    )
      best = s;
  return best;
}

/**
 * The unit vector from the road out to the stop's side: towards its shelter, else towards the stop when it is mapped
 * beside the road, else a side chosen by hash, across the road's direction, for one mapped on the road itself.
 */
export function stopSide(placer: Placer, stop: FurniturePoint, nearest: RoadPoint): [number, number] {
  const off = stopShelter(placer.data, stop) ?? stop;
  const across = (off.x - nearest.px) * -nearest.tz + (off.z - nearest.pz) * nearest.tx; // the offset's part across the road
  if (Math.abs(across) > 0.01) return across > 0 ? [-nearest.tz, nearest.tx] : [nearest.tz, -nearest.tx];
  const side = hash01(osmKey(stop), 'bus side') < 0.5 ? -1 : 1;
  return [-nearest.tz * side, nearest.tx * side];
}

/**
 * The point nearest (x, z) on the stop's road: the piece the stop is on, or another piece of the same street, so a shelter
 * mapped nearer another road (a station's between its bus loop and the main road) still goes to the bus's.
 */
function onStopRoad(placer: Placer, road: RoadPoint, x: number, z: number): RoadPoint {
  const { lines } = placer.input.roads;
  const street = lines[road.ri];
  let best = road;
  let bestD = Infinity;
  placer.input.roads.forEachSegmentNear(x, z, BUS_ROAD_REACH_M, (ax, az, bx, bz, ri) => {
    if (ri !== road.ri && (!street.n || lines[ri].n !== street.n || lines[ri].c !== street.c)) return;
    const t = segmentParam(x, z, ax, az, bx, bz);
    const px = ax + (bx - ax) * t,
      pz = az + (bz - az) * t,
      d = Math.hypot(x - px, z - pz);
    if (d >= bestD) return;
    const len = Math.hypot(bx - ax, bz - az) || 1;
    bestD = d;
    best = { ri, d, px, pz, tx: (bx - ax) / len, tz: (bz - az) / len };
  });
  return best;
}

/** How far (x, z) is from the edge of the nearest road or path of any class, within a few metres, else Infinity. */
function edgeGap(placer: Placer, x: number, z: number) {
  const { lines } = placer.input.roads;
  let best = Infinity;
  placer.input.roads.forEachSegmentNear(x, z, 10, (ax, az, bx, bz, ri) => {
    best = Math.min(best, segmentDistance(x, z, ax, az, bx, bz) - ROAD_WIDTH_M[lines[ri].c] / 2);
  });
  return best;
}

/**
 * The two ends of the shelter `shelter`, turned by `rotationY` (its open front is +z), this far past each end along its
 * open front (m): the first end, then the other.
 */
function shelterEnds(shelter: FurniturePoint, rotationY: number, pastM: number) {
  const [fx, fz] = [Math.sin(rotationY), Math.cos(rotationY)], // out of the open front
    [ax, az] = [fz, -fx]; // along it
  const end = (side: number) => ({
    x: shelter.x + fx * (BUS_SHELTER.depthM / 2) + side * ax * (BUS_SHELTER.widthM / 2 + pastM),
    z: shelter.z + fz * (BUS_SHELTER.depthM / 2) + side * az * (BUS_SHELTER.widthM / 2 + pastM),
  });
  return [end(1), end(-1)] as const;
}

/**
 * Which end of its shelter a stop's sign takes: the first, out of the way of the bench and of anyone walking in, or the
 * other when a footpath (or a road) runs past the first and the other is clearer. The ends are the shelter's own, as it
 * is turned by `rotationY`, which needn't be square to the road.
 */
function signEnd(placer: Placer, shelter: FurniturePoint, rotationY: number): 0 | 1 {
  const [first, other] = shelterEnds(shelter, rotationY, SIGN_PAST_SHELTER_M),
    firstGap = edgeGap(placer, first.x, first.z);
  return firstGap >= SIGN_PATH_CLEAR_M || edgeGap(placer, other.x, other.z) <= firstGap ? 0 : 1;
}

/** Where a shelter's sign stands: at the front corner of the end `signEnd` picks. */
function shelterSignSpot(placer: Placer, shelter: FurniturePoint, rotationY: number) {
  return shelterEnds(shelter, rotationY, SIGN_PAST_SHELTER_M)[signEnd(placer, shelter, rotationY)];
}

/**
 * Where the bin of a stop with a mapped shelter stands, or null for a stop without one: just past the shelter's other end
 * from its sign, level with its open front, so it follows the shelter wherever OSM maps it, clear of where people wait.
 * When a footpath runs past that end (which is why the sign took the other), the bin stands past the sign instead.
 */
export function shelterBinSpot(placer: Placer, stop: FurniturePoint): { x: number; z: number } | null {
  const shelter = stopShelter(placer.data, stop);
  if (!shelter) return null;
  const rotationY = shelterTurn(placer, shelter, stop),
    bySign = signEnd(placer, shelter, rotationY);
  // by the busstation's shelter, past the palm at that end (placePalms), whose fans would turn it down
  const past = hasPalms(stop)
    ? PALM_ALONG_M + FURNITURE['palm-planter'].widthM / 2 + BIN_PAST_PALM_M - BUS_SHELTER.widthM / 2
    : BIN_PAST_SHELTER_M;
  const spot = shelterEnds(shelter, rotationY, past)[1 - bySign];
  if (edgeGap(placer, spot.x, spot.z) >= SIGN_PATH_CLEAR_M) return spot;
  return shelterEnds(shelter, rotationY, SIGN_PAST_SHELTER_M + BIN_PAST_SIGN_M)[bySign];
}

/**
 * A mapped shelter's turn: square to its footprint's long side, open towards `road` (its stop's, else the nearest a bus
 * drives on), as it stands where OSM maps it: by a street's kerb, or at the edge of a station's forecourt.
 */
function shelterFacing(f: FurniturePoint, road: RoadPoint | null): number {
  if (f.d === undefined) return road && road.d > 0.01 ? heading((road.px - f.x) / road.d, (road.pz - f.z) / road.d) : 0;
  const a = (f.d * Math.PI) / 180,
    ax = Math.sin(a),
    az = -Math.cos(a); // degrees clockwise from north, and north is -z
  const towards = road ? (road.px - f.x) * -az + (road.pz - f.z) * ax : 1;
  return towards >= 0 ? heading(-az, ax) : heading(az, -ax);
}

/** The turn a mapped shelter stands at: open towards its stop's road, else towards the nearest road a bus drives on. */
function shelterTurn(placer: Placer, f: FurniturePoint, stop: FurniturePoint | null): number {
  const stopRoad = stop && busRoadPoint(placer, stop.x, stop.z);
  return shelterFacing(f, stopRoad ? onStopRoad(placer, stopRoad, f.x, f.z) : busRoadPoint(placer, f.x, f.z));
}

/**
 * Places every mapped shelter where it is mapped (authoritative, as mapped furniture is) and each stop's sign as generated
 * furniture: at its shelter's front corner, or at the kerb beside its bench.
 */
export function placeBusStops(placer: Placer) {
  const { lines } = placer.input.roads;
  for (const f of placer.data.fu ?? []) {
    if (f.k !== FurnitureCode.BUS_SHELTER) continue;
    const stop = shelterStop(placer.data, f);
    const placed = {
      id: `osm:${osmKey(f)}`,
      kind: 'bus-shelter',
      modelId: FURNITURE['bus-shelter'].modelId,
      x: f.x,
      z: f.z,
      rotationY: shelterTurn(placer, f, stop),
      scale: 1,
      source: 'osm',
    } as const;
    placer.placeAuthoritative(placed);
    if (stop && hasPalms(stop)) placePalms(placer, f, placed.rotationY);
  }
  for (const stop of stops(placer.data)) {
    const nearest = busRoadPoint(placer, stop.x, stop.z);
    if (!nearest) continue;
    const shelter = stopShelter(placer.data, stop);
    const at = shelter ? onStopRoad(placer, nearest, shelter.x, shelter.z) : nearest;
    const [ux, uz] = stopSide(placer, stop, at);
    const [vx, vz] = [-uz, ux]; // along the kerb, the other way from where seats.ts puts the bench's bin, (uz, -ux)
    const spot = shelter
      ? shelterSignSpot(placer, shelter, shelterTurn(placer, shelter, stop))
      : {
          x:
            at.px +
            ux * (ROAD_WIDTH_M[lines[at.ri].c] / 2 + SIGN_KERB_M) +
            vx * (FURNITURE.bench.widthM / 2 + SIGN_FROM_BENCH_M),
          z:
            at.pz +
            uz * (ROAD_WIDTH_M[lines[at.ri].c] / 2 + SIGN_KERB_M) +
            vz * (FURNITURE.bench.widthM / 2 + SIGN_FROM_BENCH_M),
        };
    const sign = {
      id: `gen:bus-stop-sign:${osmKey(stop)}`,
      kind: 'bus-stop-sign',
      modelId: FURNITURE['bus-stop-sign'].modelId,
      ...spot,
      rotationY: heading(at.tx, at.tz), // the disc faces along the road, for a bus coming either way
      scale: 1,
      source: 'procedural',
    } as const;
    // by a mapped shelter it stands as the shelter does, unchecked: a station's forecourt is paved as a car park, which
    // generated furniture keeps off
    if (shelter) placer.placeAuthoritative(sign);
    else placer.tryPlace({ ...sign, rank: 0, origin: 'bus stop', ri: at.ri });
  }
}

/** a bus at a stop with a shelter stands this far out from the shelter's open front (m) */
export const BUS_BAY_GAP_M = 1.5;

/**
 * Where a bus stands at the mapped stop `stopId` (an OSM node) by its mapped shelter: the point on the line the bus's
 * door side runs along, square in front of the shelter's middle, and the heading of a bus there, with the shelter on its
 * right, as buses drive on the right. A car's heading: 0 faces north (-z) and π/2 east. Null for a stop that isn't mapped,
 * or has no shelter whose footprint gives it a long side.
 */
export function busBay(data: Placer['data'], stopId: number): { x: number; z: number; h: number } | null {
  const stop = stops(data).find(s => s.i === stopId && !s.e);
  const shelter = stop && stopShelter(data, stop);
  if (!stop || !shelter || shelter.d === undefined) return null;
  const a = (shelter.d * Math.PI) / 180,
    ax = Math.sin(a),
    az = -Math.cos(a); // along the shelter's long side; degrees clockwise from north, and north is -z
  // across it, out of its open front: towards the stop, which is mapped where the bus stands
  const side = (stop.x - shelter.x) * -az + (stop.z - shelter.z) * ax >= 0 ? 1 : -1;
  const nx = -az * side,
    nz = ax * side,
    out = BUS_SHELTER.depthM / 2 + BUS_BAY_GAP_M;
  // the shelter on the right: a bus heading (ux, uz) has its right at (-uz, ux), which is (-nx, -nz), back to the shelter
  return { x: shelter.x + nx * out, z: shelter.z + nz * out, h: Math.atan2(-nz, -nx) };
}

/**
 * Two windmill palms in planters, one at either end of the shelter `f` turned by `rotationY` (its open front is +z):
 * a nod to JLT's stop in Brandstorp, whose shelter stands between two. Only the busstation's stop gets them.
 */
function placePalms(placer: Placer, f: FurniturePoint, rotationY: number) {
  const [fx, fz] = [Math.sin(rotationY), Math.cos(rotationY)], // out of the open front
    [ax, az] = [fz, -fx]; // along it
  for (const side of [-1, 1])
    placer.placeAuthoritative({
      id: `gen:palm-planter:${osmKey(f)}:${side}`,
      kind: 'palm-planter',
      modelId: FURNITURE['palm-planter'].modelId,
      x: f.x + ax * side * PALM_ALONG_M - fx * PALM_BACK_M,
      z: f.z + az * side * PALM_ALONG_M - fz * PALM_BACK_M,
      rotationY,
      scale: 1,
      source: 'override',
    });
}
