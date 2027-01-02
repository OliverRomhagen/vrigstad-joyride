// Benches (#144): round Torget, at bus stops, in the parks near Torget and round the church, with how many each place
// takes. Pure: no three.js.
import { FurnitureCode, LandUse, ROAD_WIDTH_M, RoadClass, torgetDistance } from '#world/data';
import { pointInPolygon, vertexCentre } from '#world/polygon';
import { fnv1a, hash01 } from '#world/random';
import { busRoadPoint, shelterBinSpot, stopSide } from './bus-stops';
import { FURNITURE } from './definitions';
import {
  byOrder,
  type Candidate,
  type CandidateOrigin,
  heading,
  insideOutlineSpots,
  jitterRad,
  osmKey,
  type Placer,
} from './placer';

/** Torget's benches: how many, set back from the outline, apart, and away from a building wall (m) */
export const TORGET_BENCHES = { min: 4, max: 6 };
const TORGET_SETBACK_M = 1.5;
const TORGET_BENCH_GAP_M = 6;
const TORGET_WALL_M = 3;
/** Torget's candidates along its outline every this far (m) */
const TORGET_STEP_M = 3;
/** bus stops: the bench this far back from the kerb, the bin this far along from the bench's end (m) */
const BUS_BENCH_BACK_M = 2;
const BUS_BIN_M = 1;
/** parks within this of Torget get benches (m), at most this many each, set back this far from the edge (m) */
const PARK_REACH_M = 300;
const PARK_BENCHES = 2;
const PARK_SETBACK_M = 1.5;
const PARK_STEP_M = 6;
/** a park bench faces a road or path within this, else the park's middle (m) */
const PARK_FACE_REACH_M = 40;
/** benches round the church: on these rings round its label, so many spots per ring, at most this many benches */
const CHURCH_RINGS_M = [16, 22];
const CHURCH_SPOTS_PER_RING = 12;
const CHURCH_BENCHES = 2;
/** and each beside a path within this of its spot (m) that runs along the church, this far back from the path's edge (m) */
const CHURCH_PATH_REACH_M = 6;
const CHURCH_BENCH_BACK_M = 0.35;
/** and this far apart (m): not two side by side */
const CHURCH_BENCH_GAP_M = 12;
/** a path runs along the church where the way across it is at most this far off the way to the church (cosine) */
const CHURCH_ALONG_MIN = 0.7;
/** how many benches each place takes at most; a park's cap is per park */
const BENCH_CAP: Partial<Record<CandidateOrigin, number>> = {
  torget: TORGET_BENCHES.max,
  park: PARK_BENCHES,
  church: CHURCH_BENCHES,
};
/** rotation jitter (rad) */
const BENCH_JITTER_RAD = (5 * Math.PI) / 180;

/** A bench candidate: only what differs between places. */
function benchCandidate(
  id: string,
  x: number,
  z: number,
  rotationY: number,
  origin: CandidateOrigin,
  rank: number,
  ri = -1,
): Candidate {
  return {
    id,
    kind: 'bench',
    modelId: FURNITURE.bench.modelId,
    x,
    z,
    rotationY,
    scale: 1,
    source: 'procedural',
    rank,
    origin,
    ri,
  };
}

/** Torget, unless its benches are mapped: benches along the inside of the outline, facing its middle, in a hash order so they spread round it. */
function torgetBenchCandidates(placer: Placer): Candidate[] {
  const { torget } = placer;
  if (!torget) return [];
  const mapped = (placer.data.fu ?? []).some(f => f.k === FurnitureCode.BENCH && pointInPolygon(torget.ring, f.x, f.z));
  if (mapped) return [];
  const out: Candidate[] = [];
  for (const spot of insideOutlineSpots(torget.ring, TORGET_STEP_M, TORGET_STEP_M / 2, TORGET_SETBACK_M)) {
    if (placer.input.buildings.collide({ x: spot.ex, z: spot.ez }, TORGET_WALL_M)) continue; // a building's front: no bench before its door
    const id = `gen:bench:torget:${spot.count}`;
    const fx = torget.cx - spot.x;
    const fz = torget.cz - spot.z;
    const length = Math.hypot(fx, fz) || 1;
    out.push(
      benchCandidate(
        id,
        spot.x,
        spot.z,
        heading(fx / length, fz / length) + jitterRad(id, BENCH_JITTER_RAD),
        'torget',
        1 + hash01(id, 'order'),
      ),
    );
  }
  return out;
}

/**
 * Bus stops: a bench back from the kerb facing the road, and its bin beside it, by the bench's id (for bins.ts to place
 * once the bench stands), on the stop's side (bus-stops.ts). A stop with a mapped shelter has its bench in the shelter,
 * so it gets no bench, and its bin stands by the shelter's end (`shelterBinSpot`): in `shelterBins`, for bins.ts to place.
 */
function busStopCandidates(placer: Placer) {
  const benches: Candidate[] = [];
  const binByBench = new Map<string, Candidate>();
  const shelterBins: Candidate[] = [];
  for (const f of placer.data.fu ?? []) {
    if (f.k !== FurnitureCode.BUS_STOP) continue;
    const key = osmKey(f);
    const nearest = busRoadPoint(placer, f.x, f.z);
    if (!nearest) continue;
    const road = placer.input.roads.lines[nearest.ri];
    const [ux, uz] = stopSide(placer, f, nearest);
    const back = ROAD_WIDTH_M[road.c] / 2 + BUS_BENCH_BACK_M + FURNITURE.bench.depthM / 2;
    const bench = benchCandidate(
      `gen:bench:bus:${key}`,
      nearest.px + ux * back,
      nearest.pz + uz * back,
      heading(-ux, -uz),
      'bus stop',
      0,
      nearest.ri,
    );
    const along = FURNITURE.bench.widthM / 2 + BUS_BIN_M; // along the kerb, past the bench's end
    const bin: Candidate = {
      ...bench,
      id: `gen:waste-bin:bus:${key}`,
      kind: 'waste-bin',
      modelId: FURNITURE['waste-bin'].modelId,
      x: bench.x + uz * along,
      z: bench.z - ux * along,
    };
    const byShelter = shelterBinSpot(placer, f);
    if (byShelter) shelterBins.push({ ...bin, ...byShelter });
    else {
      benches.push(bench);
      binByBench.set(bench.id, bin);
    }
  }
  return { benches, binByBench, shelterBins };
}

/**
 * A grass area's stable key, from its outline rather than its place in the data, which a refresh reorders: land areas
 * carry no OSM id. Like roadKey for hand-made roads.
 */
const parkKey = (ring: readonly number[]) =>
  'h' + fnv1a(ring.length, ring[0].toFixed(1), ring[1].toFixed(1), ring[2].toFixed(1), ring[3].toFixed(1));

/** Parks near Torget: benches along the inside of each grass area, facing a nearby road or path, else its middle. */
function parkBenchCandidates(placer: Placer): Candidate[] {
  const out: Candidate[] = [];
  for (const area of placer.data.l) {
    if (area.k !== LandUse.GRASS) continue;
    const ring = area.p;
    const { x: cx, z: cz } = vertexCentre(ring);
    if (torgetDistance(placer.data, cx, cz) > PARK_REACH_M) continue;
    const park = parkKey(ring);
    for (const spot of insideOutlineSpots(ring, PARK_STEP_M, PARK_STEP_M / 2, PARK_SETBACK_M)) {
      const id = `gen:bench:park:${park}:${spot.count}`;
      const toCentre = Math.hypot(cx - spot.x, cz - spot.z) || 1;
      const toMiddle = heading((cx - spot.x) / toCentre, (cz - spot.z) / toCentre);
      const facing = placer.faceNearestRoad(spot.x, spot.z, RoadClass.PATH, PARK_FACE_REACH_M, toMiddle);
      out.push({
        ...benchCandidate(
          id,
          spot.x,
          spot.z,
          facing + jitterRad(id, BENCH_JITTER_RAD),
          'park',
          1 + hash01(id, 'order'),
        ),
        group: park,
      });
    }
  }
  return out;
}

/**
 * The church: from rings round its label to beside the paths that run along it, on the far side of the path and square to
 * it, facing the church. Not on the paths, and not out on the lawn among the graves.
 */
function churchBenchCandidates(placer: Placer): Candidate[] {
  const church = placer.data.labels.find(l => l.t === 'Vrigstad Kyrka');
  if (!church) return [];
  const out: Candidate[] = [];
  CHURCH_RINGS_M.forEach((radius, ring) => {
    for (let k = 0; k < CHURCH_SPOTS_PER_RING; k++) {
      const a = (k / CHURCH_SPOTS_PER_RING) * Math.PI * 2;
      const path = placer.nearestRoadPoint(
        church.x + Math.cos(a) * radius,
        church.z + Math.sin(a) * radius,
        RoadClass.PATH,
        CHURCH_PATH_REACH_M,
      );
      if (!path || placer.input.roads.lines[path.ri].c !== RoadClass.PATH) continue;
      const fromX = path.px - church.x;
      const fromZ = path.pz - church.z;
      const across = fromZ * path.tx - fromX * path.tz; // along the path's normal, away from the church on one side
      if (Math.abs(across) < CHURCH_ALONG_MIN * Math.hypot(fromX, fromZ)) continue;
      const nx = -path.tz * Math.sign(across);
      const nz = path.tx * Math.sign(across);
      const back = ROAD_WIDTH_M[RoadClass.PATH] / 2 + CHURCH_BENCH_BACK_M + FURNITURE.bench.depthM / 2;
      const id = `gen:bench:church:${ring}.${k}`;
      const rank = 1 + hash01(id, 'order');
      out.push(
        benchCandidate(id, path.px + nx * back, path.pz + nz * back, heading(-nx, -nz), 'church', rank, path.ri),
      );
    }
  });
  return out;
}

/**
 * Places the benches, each place up to its count, Torget's kept apart. Returns Torget's accepted benches, for its bins,
 * and the bin candidates of the bus stops whose bench stands (no lone bin where the bench was turned down) or that have
 * a shelter, whose own bench is the seat.
 */
export function placeBenches(placer: Placer) {
  const bus = busStopCandidates(placer);
  const candidates = [
    ...torgetBenchCandidates(placer),
    ...bus.benches,
    ...parkBenchCandidates(placer),
    ...churchBenchCandidates(placer),
  ].sort(byOrder);
  const placedByGroup = new Map<string, number>();
  const torgetBenches: Candidate[] = [];
  const churchBenches: Candidate[] = [];
  const busBins: Candidate[] = [...bus.shelterBins];
  for (const c of candidates) {
    const group = c.group ?? c.origin;
    if ((placedByGroup.get(group) ?? 0) >= (BENCH_CAP[c.origin] ?? Infinity)) continue;
    if (c.origin === 'torget' && torgetBenches.some(b => Math.hypot(b.x - c.x, b.z - c.z) < TORGET_BENCH_GAP_M)) {
      placer.rejected.furniture++;
      continue;
    }
    if (c.origin === 'church' && churchBenches.some(b => Math.hypot(b.x - c.x, b.z - c.z) < CHURCH_BENCH_GAP_M))
      continue;
    if (!placer.tryPlace(c)) continue;
    placedByGroup.set(group, (placedByGroup.get(group) ?? 0) + 1);
    if (c.origin === 'torget') torgetBenches.push(c);
    if (c.origin === 'church') churchBenches.push(c);
    const bin = bus.binByBench.get(c.id);
    if (bin) busBins.push(bin);
  }
  return { torgetBenches, busBins };
}
