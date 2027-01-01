// Bus stops (#3057): each mapped stop's sign at the kerb, and its shelter where OpenStreetMap has one, which then holds
// the stop's bench. The stop's bench and bin are in seats.ts. Pure: no three.js.
import { FurnitureCode, type FurniturePoint, ROAD_WIDTH_M, RoadClass } from '#world/data';
import { hash01 } from '#world/random';
import { BUS_SHELTER, FURNITURE } from './definitions';
import { type Candidate, heading, osmKey, type Placer } from './placer';

/** a bus stop finds its road within this (m): a service road too, as a station's bus loop is one */
export const BUS_ROAD_REACH_M = 30;
export const BUS_ROAD_CLASS = RoadClass.SERVICE;
/** a mapped shelter this close to a stop, and nearer it than to any other stop, is that stop's (m) */
const SHELTER_REACH_M = 25;
/** the sign stands this far out from the carriageway's edge (m), and this far past a shelter's end, along the road */
const SIGN_KERB_M = 0.8;
const SIGN_PAST_SHELTER_M = 0.8;
/** without a shelter, the sign stands this far along the kerb from the bench, on the side away from its bin (m) */
const SIGN_FROM_BENCH_M = 1.5;

type RoadPoint = NonNullable<ReturnType<Placer['nearestRoadPoint']>>;

const stops = (data: Placer['data']) => (data.fu ?? []).filter(f => f.k === FurnitureCode.BUS_STOP);
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** The stop's mapped shelter: the nearest within reach that no other stop is nearer to, or null. */
export function stopShelter(data: Placer['data'], stop: FurniturePoint): FurniturePoint | null {
  const all = stops(data);
  let best: FurniturePoint | null = null;
  for (const s of data.fu ?? []) {
    if (s.k !== FurnitureCode.BUS_SHELTER || dist(s, stop) > SHELTER_REACH_M) continue;
    if (all.some(o => o !== stop && dist(o, s) < dist(stop, s))) continue;
    if (!best || dist(s, stop) < dist(best, stop)) best = s;
  }
  return best;
}

/**
 * The unit vector from the road out to the stop's side: towards its shelter, else towards the stop when it is mapped
 * beside the road, else a side chosen by hash, across the road's direction, for one mapped on the road itself.
 */
export function stopSide(placer: Placer, stop: FurniturePoint, nearest: RoadPoint): [number, number] {
  const shelter = stopShelter(placer.data, stop);
  const off = shelter ?? stop;
  const dx = off.x - nearest.px,
    dz = off.z - nearest.pz,
    d = Math.hypot(dx, dz);
  if (d > 0.01) {
    const across = dx * -nearest.tz + dz * nearest.tx; // the offset's part across the road
    if (Math.abs(across) > 0.01) return across > 0 ? [-nearest.tz, nearest.tx] : [nearest.tz, -nearest.tx];
  }
  const side = hash01(osmKey(stop), 'bus side') < 0.5 ? -1 : 1;
  return [-nearest.tz * side, nearest.tx * side];
}

/** A mapped shelter's turn: square to its footprint's long side, open towards the nearest road a bus drives on. */
export function shelterFacing(placer: Placer, f: FurniturePoint): number {
  const road = placer.nearestRoadPoint(f.x, f.z, BUS_ROAD_CLASS, BUS_ROAD_REACH_M);
  if (f.d === undefined) return road && road.d > 0.01 ? heading((road.px - f.x) / road.d, (road.pz - f.z) / road.d) : 0;
  const a = (f.d * Math.PI) / 180,
    ax = Math.sin(a),
    az = -Math.cos(a); // degrees clockwise from north, and north is -z
  const towards = road ? (road.px - f.x) * -az + (road.pz - f.z) * ax : 1;
  return towards >= 0 ? heading(-az, ax) : heading(az, -ax);
}

/** Each stop's sign, at the kerb on its side: past its shelter's end, or beside its bench. Its disc faces along the road. */
export function busStopSignCandidates(placer: Placer): Candidate[] {
  const out: Candidate[] = [];
  for (const stop of stops(placer.data)) {
    const nearest = placer.nearestRoadPoint(stop.x, stop.z, BUS_ROAD_CLASS, BUS_ROAD_REACH_M);
    if (!nearest) continue;
    const shelter = stopShelter(placer.data, stop);
    const at = (shelter && placer.nearestRoadPoint(shelter.x, shelter.z, BUS_ROAD_CLASS, BUS_ROAD_REACH_M)) || nearest;
    const [ux, uz] = stopSide(placer, stop, at);
    const kerbM = ROAD_WIDTH_M[placer.input.roads.lines[at.ri].c] / 2 + SIGN_KERB_M;
    // along the kerb, the other way from where seats.ts puts the bench's bin, (uz, -ux)
    const [vx, vz] = [-uz, ux];
    const alongM = shelter
      ? BUS_SHELTER.widthM / 2 + SIGN_PAST_SHELTER_M
      : FURNITURE.bench.widthM / 2 + SIGN_FROM_BENCH_M;
    const key = osmKey(stop);
    out.push({
      id: `gen:bus-stop-sign:${key}`,
      kind: 'bus-stop-sign',
      modelId: FURNITURE['bus-stop-sign'].modelId,
      x: at.px + ux * kerbM + vx * alongM,
      z: at.pz + uz * kerbM + vz * alongM,
      rotationY: heading(at.tx, at.tz),
      scale: 1,
      source: 'procedural',
      rank: 0,
      origin: 'bus stop',
      ri: at.ri,
    });
  }
  return out;
}
