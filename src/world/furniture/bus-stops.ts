// Bus stops (#3057): each mapped stop's shelter, where OpenStreetMap has one, moved to the kerb of the road the bus stops
// on and open towards it, and its sign at the kerb past the shelter's end. A stop that serves both directions from one
// point, on a two-way road, gets the same on the far side too. The bench and bin of a stop without a shelter are in
// seats.ts. Pure: no three.js.
import { FurnitureCode, type FurniturePoint, ROAD_WIDTH_M, RoadClass } from '#world/data';
import { segmentParam } from '#world/polygon';
import { hash01 } from '#world/random';
import { BUS_SHELTER, FURNITURE } from './definitions';
import { type Candidate, type FurniturePlacement, heading, osmKey, type Placer } from './placer';

/** a bus stop finds its road within this (m): a service road too, as a station's bus loop is one */
export const BUS_ROAD_REACH_M = 30;
export const BUS_ROAD_CLASS = RoadClass.SERVICE;
/** a mapped shelter this close to a stop, and nearer it than to any other stop, is that stop's (m) */
const SHELTER_REACH_M = 25;
/** a stop's shelter stands with its roof's front edge this far back from the carriageway's edge (m) */
const SHELTER_KERB_M = 1.2;
/** the sign stands this far out from the carriageway's edge (m), and this far past a shelter's end, along the road */
const SIGN_KERB_M = 0.8;
const SIGN_PAST_SHELTER_M = 0.8;
/** without a shelter, the sign stands this far along the kerb from the bench, on the side away from its bin (m) */
const SIGN_FROM_BENCH_M = 1.5;

type RoadPoint = NonNullable<ReturnType<Placer['nearestRoadPoint']>>;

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
export function stopShelter(data: Placer['data'], stop: FurniturePoint): FurniturePoint | null {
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

/** A shelter with no stop near: where it is mapped, square to its footprint's long side, open towards the nearest road. */
function loneShelterFacing(placer: Placer, f: FurniturePoint): number {
  const road = placer.nearestRoadPoint(f.x, f.z, BUS_ROAD_CLASS, BUS_ROAD_REACH_M);
  if (f.d === undefined) return road && road.d > 0.01 ? heading((road.px - f.x) / road.d, (road.pz - f.z) / road.d) : 0;
  const a = (f.d * Math.PI) / 180,
    ax = Math.sin(a),
    az = -Math.cos(a); // degrees clockwise from north, and north is -z
  const towards = road ? (road.px - f.x) * -az + (road.pz - f.z) * ax : 1;
  return towards >= 0 ? heading(-az, ax) : heading(az, -ax);
}

/**
 * Places every stop's shelters and signs: a mapped shelter at its stop's kerb (authoritative, as mapped furniture is),
 * the far side's and the signs as generated furniture, which keeps clear of what stands already.
 */
export function placeBusStops(placer: Placer) {
  const { lines } = placer.input.roads;
  for (const f of placer.data.fu ?? [])
    if (f.k === FurnitureCode.BUS_SHELTER && !shelterStop(placer.data, f))
      placer.placeAuthoritative({
        id: `osm:${osmKey(f)}`,
        kind: 'bus-shelter',
        modelId: FURNITURE['bus-shelter'].modelId,
        x: f.x,
        z: f.z,
        rotationY: loneShelterFacing(placer, f),
        scale: 1,
        source: 'osm',
      });
  for (const stop of stops(placer.data)) {
    const nearest = placer.nearestRoadPoint(stop.x, stop.z, BUS_ROAD_CLASS, BUS_ROAD_REACH_M);
    if (!nearest) continue;
    const shelter = stopShelter(placer.data, stop);
    const at = shelter ? onStopRoad(placer, nearest, shelter.x, shelter.z) : nearest;
    const road = lines[at.ri];
    const [ux, uz] = stopSide(placer, stop, at);
    const sides: [number, number][] = [[ux, uz]];
    if (stop.b && !road.ow) sides.push([-ux, -uz]);
    const key = osmKey(stop);
    const edgeM = ROAD_WIDTH_M[road.c] / 2;
    sides.forEach(([sx, sz], i) => {
      const far = i > 0 ? ':far' : '';
      const place = (p: FurniturePlacement, generated: boolean) => {
        if (generated) return placer.tryPlace({ ...p, rank: 0, origin: 'bus stop', ri: at.ri } satisfies Candidate);
        placer.placeAuthoritative(p);
        return true;
      };
      const spot = (outM: number, alongM: number) => {
        const [vx, vz] = [-sz, sx]; // along the kerb, the other way from where seats.ts puts the bench's bin, (uz, -ux)
        return { x: at.px + sx * outM + vx * alongM, z: at.pz + sz * outM + vz * alongM };
      };
      const hasShelter =
        !!shelter &&
        place(
          {
            id: i === 0 ? `osm:${osmKey(shelter)}` : `gen:bus-shelter:${key}${far}`,
            kind: 'bus-shelter',
            modelId: FURNITURE['bus-shelter'].modelId,
            ...spot(edgeM + SHELTER_KERB_M + BUS_SHELTER.depthM / 2, 0),
            rotationY: heading(-sx, -sz),
            scale: 1,
            source: i === 0 ? 'osm' : 'procedural', // the mapped one, moved to the kerb from between the roads where it may be mapped
          },
          i > 0,
        );
      place(
        {
          id: `gen:bus-stop-sign:${key}${far}`,
          kind: 'bus-stop-sign',
          modelId: FURNITURE['bus-stop-sign'].modelId,
          ...spot(
            edgeM + SIGN_KERB_M,
            hasShelter ? BUS_SHELTER.widthM / 2 + SIGN_PAST_SHELTER_M : FURNITURE.bench.widthM / 2 + SIGN_FROM_BENCH_M,
          ),
          rotationY: heading(at.tx, at.tz), // the disc faces along the road, for a bus coming either way
          scale: 1,
          source: 'procedural',
        },
        true,
      );
    });
  }
}
