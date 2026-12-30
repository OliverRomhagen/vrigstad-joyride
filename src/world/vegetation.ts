// Town trees, the trees along the edges of grass areas, and the bushes and trees on the banks of rivers, streams and
// lakes (#250). Pure: no three.js, no DOM. OSM maps no trees, parks or bank cover here, so rules decide where they
// grow from the land use, the buildings, the roads and the water. Every choice hashes a cell or bank key, never the
// game's rnd() or data order, so the forest, the houses and the cars don't shift. The forest (trees.ts) and the street
// trees (streetscape.ts) are drawn as before; these keep clear of them.
import { insideBounds } from './bounds';
import type { BuildingIndex } from './buildings';
import { LandUse, ROAD_WIDTH_M, RoadClass, type WorldData } from './data';
import { torgetArea } from './furniture/context';
import { insideOutlineSpots, PointGrid } from './furniture/placer';
import type { Heightfield } from './heightfield';
import { type Bounds, pointInPolygon, polygonBounds, segmentDistance } from './polygon';
import { hash01 } from './random';
import { nodeKey, type RoadNetwork } from './roads';
import { onTallasenGround } from './tallasen-markings';
import type { WaterBodies } from './water-shapes';

export const VegetationKind = { TREE: 'tree', SHRUBS: 'shrubs' } as const;
export type VegetationKind = (typeof VegetationKind)[keyof typeof VegetationKind];

/** Generic shapes, not species: a wide flat-bottomed crown, a compact taller one, a small open one. */
export const TreeArchetype = { BROAD: 'broad', DENSE: 'dense', LIGHT: 'light' } as const;
export type TreeArchetype = (typeof TreeArchetype)[keyof typeof TreeArchetype];

export const VegetationContext = {
  /** unzoned open ground round Torget: few large trees on open grass */
  TOWN_GREEN: 'town-green',
  /** the banks of rivers, streams and lakes: shrubs and young trees near the water, mature trees behind */
  RIVERSIDE: 'riverside',
  /** the edge band of a mapped grass area, so its middle stays open */
  OPEN_GRASS: 'open-grass',
} as const;
export type VegetationContext = (typeof VegetationContext)[keyof typeof VegetationContext];

/** What a lower quality drops first: young trees and shrubs go, landmark trees never do. */
export const VegetationPriority = { LANDMARK: 0, YOUNG: 1, SHRUBS: 2 } as const;
export type VegetationPriority = (typeof VegetationPriority)[keyof typeof VegetationPriority];

export interface VegetationPlacement {
  /** stable: 'gen:<context>:<cell, area or bank key>:<n>', or 'set:<context>:<x>,<z>' for one placed by hand */
  id: string;
  kind: VegetationKind;
  /** null for shrubs */
  archetype: TreeArchetype | null;
  /** which of the archetype's silhouettes, 0 to TEMPLATES - 1 */
  template: number;
  context: VegetationContext;
  x: number;
  z: number;
  /** radians about +y */
  rotationY: number;
  scale: number;
  /** radians off vertical, towards rotationY */
  lean: number;
  /** 0..1, a shade within the palette, never a colour */
  tone: number;
  priority: VegetationPriority;
}

/** Why a candidate was turned down, counted for the report. */
export const VegetationCheck = {
  WORLD: 'world',
  WATER: 'water',
  ROAD: 'road',
  JUNCTION: 'junction',
  CROSSING: 'crossing',
  BUILDING: 'building',
  SLOPE: 'slope',
  FURNITURE: 'furniture',
  TREE: 'tree',
  SPACING: 'spacing',
  /** on a pavement, a verge or a car park, or on what is laid at Tallåsen */
  PAVED: 'paved',
  /** on Hagabanan's track, or within TRACK_CLEAR_M of it */
  TRACK: 'track',
  /** where the input keeps clear */
  CLEAR: 'clear',
} as const;
export type VegetationCheck = (typeof VegetationCheck)[keyof typeof VegetationCheck];

export interface VegetationInput {
  data: WorldData;
  roads: Pick<RoadNetwork, 'lines' | 'forEachSegmentNear'>;
  /** collide is only ever given copies */
  buildings: Pick<BuildingIndex, 'collide'>;
  heightfield: Pick<Heightfield, 'normalAt'>;
  water: { inWater(x: number, z: number): boolean; readonly bodies: Pick<WaterBodies, 'courses' | 'lakes'> };
  /** trees already standing (forest and street trees), flat [x, z, scale, ...] */
  trees: readonly number[];
  /** street furniture, which trunks keep clear of */
  furniture?: readonly { x: number; z: number }[];
  /** the streetscape's raised strips and car parks (#187), which nothing grows through */
  street?: { surfaceAt(x: number, z: number): number | null };
  /** the motocross track (#117): nothing grows on it, or within TRACK_CLEAR_M */
  track?: { onTrack(x: number, z: number, marginM?: number): boolean };
  /** trees set by hand on open grass, as Slättsjön's oak and birches (#2602): they stand whatever the checks say, at any quality */
  planted?: readonly { x: number; z: number; archetype: TreeArchetype }[];
  /** where nothing grows by itself, as a bathing place's sand and jetties */
  clear?: (x: number, z: number) => boolean;
}

export interface VegetationLayout {
  placements: VegetationPlacement[];
  rejected: Record<VegetationCheck, number>;
}

/** silhouettes per archetype */
export const TEMPLATES = 3;
/** crown radius at scale 1 (m), and a shrub cluster's */
const CROWN_RADIUS_M: Record<TreeArchetype, number> = {
  [TreeArchetype.BROAD]: 5.5,
  [TreeArchetype.DENSE]: 3.75,
  [TreeArchetype.LIGHT]: 2.5,
};
const SHRUB_RADIUS_M = 1.1;
/** A placement's crown or cluster radius (m). */
export const crownRadiusM = (p: Pick<VegetationPlacement, 'archetype' | 'scale'>) =>
  (p.archetype ? CROWN_RADIUS_M[p.archetype] : SHRUB_RADIUS_M) * p.scale;
const SCALE_MIN = 0.85;
const SCALE_SPREAD = 0.4;
const LEAN_MAX_RAD = (4 * Math.PI) / 180;

/** the centre's radius round Torget, #187's (m) */
const CENTRE_M = 300;
/** within this of water, the bank's rules apply instead of the town's (m) */
const RIPARIAN_M = 25;
/** town trees: a jittered grid this fine (m), with this share of each cell's side as jitter */
const TOWN_TREE_SPACING_M = 16;
const TOWN_JITTER = 0.7;
/** town trees keep this far from a building (m) */
const TOWN_BUILDING_M = 6;
/** a value noise on a lattice this coarse (m) keeps lawns open where it is below LAWN_NOISE_BELOW, about 35 % of the area */
const LAWN_LATTICE_M = 60;
const LAWN_NOISE_BELOW = 0.42;
/** shares of town trees by archetype: the rest are light */
const TOWN_BROAD = 0.65;
const TOWN_DENSE = 0.2;
/** the share of town trees with a second trunk beside them, and of those with a third */
const TOWN_PAIR = 0.3;
const TOWN_THREE = 0.33;
/** the share of town cells with a shrub cluster at a trunk's foot */
const TOWN_SHRUB = 0.6;
/** trees in a grass area stand this far in from its edge, every this far along it (m) */
const GRASS_EDGE_M = 4;
const GRASS_STEP_M = 14;

/** banks are planted in stretches this long (m) */
const BANK_STRETCH_M = 12;
/** the near bank runs from the water to here, the outer bank from there to RIPARIAN_M (m); zone edges jitter this much */
const NEAR_BANK_FROM_M = 3;
const NEAR_BANK_TO_M = 10;
const OUTER_BANK_TO_M = 22;
const ZONE_JITTER_M = 1.5;
/** chances, per stretch, of a shrub cluster on the near bank, a second one, a young tree there, a mature tree behind */
const NEAR_SHRUBS = 0.7;
const NEAR_SECOND_SHRUBS = 0.5;
const NEAR_YOUNG_TREE = 0.65;
const OUTER_TREE = 0.6;
const OUTER_SHRUBS = 0.5;
/** view gaps: this far apart along a bank, and this long (m) */
const GAP_EVERY_M = [40, 90] as const;
const GAP_LENGTH_M = [10, 20] as const;
/** a bank with a road this near stays open over this share of its stretches, so the water shows from the road (m) */
const ROAD_FACING_M = 15;
const ROAD_FACING_OPEN = 0.4;
/** in a residential area, the bank keeps this far from a building: the gardens' zone (m) */
const RESIDENTIAL_BANK_BUILDING_M = 10;

/** clearances (m): trunks from a carriageway's and a path's edge, shrubs from either */
const TREE_ROAD_CLEARANCE_M = 3;
const TREE_PATH_CLEARANCE_M = 1;
const SHRUB_ROAD_CLEARANCE_M = 1;
/** nothing within this of a junction, nor of a road crossing water: the sightlines and the bridges stay open (m) */
const JUNCTION_M = 10;
const CROSSING_TREE_M = 12;
const CROSSING_SHRUB_M = 4;
/** trunks keep this far from a building at least, and from water; shrubs this far (m) */
const TREE_BUILDING_M = 4;
const SHRUB_BUILDING_M = 1.5;
const TREE_WATER_M = 1;
const SHRUB_WATER_M = 0.5;
/** the steepest ground a tree or a shrub stands on */
const TREE_MIN_NORMAL_Y = Math.cos((25 * Math.PI) / 180);
const SHRUB_MIN_NORMAL_Y = Math.cos((30 * Math.PI) / 180);
/** from furniture, and from trees already standing (m) */
const FURNITURE_M = 1.5;
const OLD_TREE_TREE_M = 4;
const OLD_TREE_SHRUB_M = 1.5;
/** new trees stand at least this share of their two crown radii apart */
const CROWN_SPACING = 0.8;
/** nothing within this of the world's edge (m) */
const WORLD_MARGIN_M = 20;
/** how far from Hagabanan's track's edge nothing grows (m) */
const TRACK_CLEAR_M = 4;
/** waterlines are sampled at least this often (m) */
const WATER_SAMPLE_M = 2;

interface Candidate extends VegetationPlacement {
  /** crown or cluster radius (m) */
  r: number;
  /** a bank in a residential area keeps further from houses */
  buildingM: number;
}

interface WaterSample {
  x: number;
  z: number;
  /** half the water's width here (m): 0 on a lake's shore */
  half: number;
}

/** One side of a river or stream, or a lake's shore, as stations every BANK_STRETCH_M. */
interface Bank {
  key: string;
  stations: { x: number; z: number; tx: number; tz: number; nx: number; nz: number; half: number }[];
}

export function placeVegetation(input: VegetationInput): VegetationLayout {
  const { data, roads, water } = input;
  const areas = data.l.map(a => ({ k: a.k, p: a.p, ...polygonBounds(a.p) }));
  const areaKindsAt = (x: number, z: number) => {
    let mask = 0;
    for (const a of areas) if (inBounds(a, x, z) && pointInPolygon(a.p, x, z)) mask |= 1 << a.k;
    return mask;
  };

  const waterGrid = new PointGrid<WaterSample>();
  for (const s of waterSamples(water.bodies)) waterGrid.add(s);
  /** distance from (x, z) to the nearest water's edge, or `reach` if none is nearer */
  const waterDistance = (x: number, z: number, reach: number) => {
    let d = reach;
    for (const s of waterGrid.near(x, z, reach + 10)) d = Math.min(d, Math.hypot(s.x - x, s.z - z) - s.half);
    return d;
  };

  const candidates: Candidate[] = [];
  townGreen(input, candidates, areaKindsAt, waterDistance);
  openGrass(data, candidates, areaKindsAt);
  for (const bank of banks(water.bodies)) plantBank(bank, input, candidates, areaKindsAt);

  // ---------- checks ----------
  const junctions = new PointGrid<{ x: number; z: number }>();
  const shared = new Map<string, number>();
  for (const l of roads.lines)
    if (l.c <= RoadClass.STREET) for (const p of l.p) shared.set(nodeKey(p), (shared.get(nodeKey(p)) ?? 0) + 1);
  for (const [k, n] of shared) {
    if (n < 2) continue;
    const [x, z] = k.split(',').map(Number);
    junctions.add({ x: x / 2, z: z / 2 });
  }
  // where a road runs over water: its bridge and the approaches stay open
  const crossings = new PointGrid<{ x: number; z: number }>();
  for (const l of roads.lines)
    for (let i = 1; i < l.p.length; i++) {
      const [ax, az] = l.p[i - 1];
      const [bx, bz] = l.p[i];
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / WATER_SAMPLE_M);
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n;
        const z = az + ((bz - az) * k) / n;
        if (waterDistance(x, z, 1) < 0) crossings.add({ x, z });
      }
    }
  const oldTrees = new PointGrid<{ x: number; z: number }>();
  for (let i = 0; i < input.trees.length; i += 3) oldTrees.add({ x: input.trees[i], z: input.trees[i + 1] });
  const furniture = new PointGrid<{ x: number; z: number }>();
  for (const f of input.furniture ?? []) furniture.add(f);
  const accepted = new PointGrid<Candidate>();
  const normal = { x: 0, y: 0, z: 0 };
  const probe = { x: 0, z: 0 };

  const rejected = Object.fromEntries(Object.values(VegetationCheck).map(c => [c, 0])) as Record<
    VegetationCheck,
    number
  >;
  const within = (grid: PointGrid<{ x: number; z: number }>, x: number, z: number, r: number) => {
    for (const o of grid.near(x, z, r)) if (Math.hypot(o.x - x, o.z - z) < r) return true;
    return false;
  };
  const roadTooNear = (c: Candidate) => {
    const tree = c.kind === VegetationKind.TREE;
    let near = false;
    roads.forEachSegmentNear(c.x, c.z, TREE_ROAD_CLEARANCE_M + ROAD_WIDTH_M[0], (ax, az, bx, bz, ri) => {
      const cls = roads.lines[ri].c;
      const clear = !tree
        ? SHRUB_ROAD_CLEARANCE_M
        : cls <= RoadClass.SERVICE
          ? TREE_ROAD_CLEARANCE_M
          : TREE_PATH_CLEARANCE_M;
      if (segmentDistance(c.x, c.z, ax, az, bx, bz) - ROAD_WIDTH_M[cls] / 2 < clear) near = true;
    });
    return near;
  };
  const check = (c: Candidate): VegetationCheck | null => {
    const tree = c.kind === VegetationKind.TREE;
    if (!insideBounds(data.bounds, c.x, c.z, WORLD_MARGIN_M)) return VegetationCheck.WORLD;
    if (input.clear?.(c.x, c.z)) return VegetationCheck.CLEAR;
    if (water.inWater(c.x, c.z) || waterDistance(c.x, c.z, 2) < (tree ? TREE_WATER_M : SHRUB_WATER_M))
      return VegetationCheck.WATER;
    if (roadTooNear(c)) return VegetationCheck.ROAD;
    if ((input.street && input.street.surfaceAt(c.x, c.z) !== null) || onTallasenGround(c.x, c.z))
      return VegetationCheck.PAVED;
    if (input.track?.onTrack(c.x, c.z, TRACK_CLEAR_M)) return VegetationCheck.TRACK;
    if (within(junctions, c.x, c.z, JUNCTION_M)) return VegetationCheck.JUNCTION;
    if (within(crossings, c.x, c.z, tree ? CROSSING_TREE_M : CROSSING_SHRUB_M)) return VegetationCheck.CROSSING;
    probe.x = c.x;
    probe.z = c.z;
    if (input.buildings.collide(probe, c.buildingM)) return VegetationCheck.BUILDING;
    if (input.heightfield.normalAt(c.x, c.z, normal).y < (tree ? TREE_MIN_NORMAL_Y : SHRUB_MIN_NORMAL_Y))
      return VegetationCheck.SLOPE;
    if (within(furniture, c.x, c.z, FURNITURE_M)) return VegetationCheck.FURNITURE;
    if (within(oldTrees, c.x, c.z, tree ? OLD_TREE_TREE_M : OLD_TREE_SHRUB_M)) return VegetationCheck.TREE;
    for (const o of accepted.near(c.x, c.z, 2 * CROWN_RADIUS_M[TreeArchetype.BROAD] * (SCALE_MIN + SCALE_SPREAD))) {
      const d = Math.hypot(o.x - c.x, o.z - c.z);
      // trees keep their crowns apart; a shrub only keeps off a trunk and out of another cluster
      const min =
        tree && o.kind === VegetationKind.TREE
          ? CROWN_SPACING * (o.r + c.r)
          : tree || o.kind === VegetationKind.TREE
            ? 1
            : o.r + c.r;
      if (d < min) return VegetationCheck.SPACING;
    }
    return null;
  };

  // trees before shrubs and landmarks before young trees, so undergrowth never blocks a tree; then in id order
  candidates.sort((a, b) => a.priority - b.priority || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const placements: VegetationPlacement[] = [];
  const { bt = [] } = data;
  const set = [
    ...Array.from({ length: bt.length / 2 }, (_, i) => ({
      context: VegetationContext.TOWN_GREEN,
      x: bt[2 * i],
      z: bt[2 * i + 1],
      archetype: TreeArchetype.BROAD,
    })),
    ...(input.planted ?? []).map(t => ({ ...t, context: VegetationContext.OPEN_GRASS })),
  ];
  for (const { context, x, z, archetype } of set) {
    const c = {
      ...candidate(`set:${context}:${x},${z}`, context, x, z, archetype, 0),
      priority: VegetationPriority.LANDMARK,
    };
    accepted.add(c);
    const { r: _r, buildingM: _b, ...placement } = c;
    placements.push(placement);
  }
  for (const c of candidates) {
    const why = check(c);
    if (why) {
      rejected[why]++;
      continue;
    }
    accepted.add(c);
    const { r: _r, buildingM: _b, ...placement } = c;
    placements.push(placement);
  }
  placements.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { placements, rejected };
}

const inBounds = (b: Bounds, x: number, z: number) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;

/** A tree or shrub cluster with its looks rolled from its id. */
function candidate(
  id: string,
  context: VegetationContext,
  x: number,
  z: number,
  archetype: TreeArchetype | null,
  buildingM: number,
): Candidate {
  const scale = SCALE_MIN + hash01(id, 'scale') * SCALE_SPREAD;
  return {
    id,
    kind: archetype ? VegetationKind.TREE : VegetationKind.SHRUBS,
    archetype,
    template: Math.floor(hash01(id, 'template') * TEMPLATES),
    context,
    x,
    z,
    rotationY: hash01(id, 'turn') * Math.PI * 2,
    scale,
    lean: archetype ? hash01(id, 'lean') * LEAN_MAX_RAD : 0,
    tone: hash01(id, 'tone'),
    priority: !archetype
      ? VegetationPriority.SHRUBS
      : archetype === TreeArchetype.LIGHT
        ? VegetationPriority.YOUNG
        : VegetationPriority.LANDMARK,
    r: crownRadiusM({ archetype, scale }),
    buildingM: archetype ? Math.max(buildingM, TREE_BUILDING_M) : Math.max(buildingM, SHRUB_BUILDING_M),
  };
}

const townArchetype = (h: number) =>
  h < TOWN_BROAD ? TreeArchetype.BROAD : h < TOWN_BROAD + TOWN_DENSE ? TreeArchetype.DENSE : TreeArchetype.LIGHT;

/** Smoothed value noise in [0, 1] on a LAWN_LATTICE_M lattice. */
function lawnNoise(x: number, z: number) {
  const gx = x / LAWN_LATTICE_M;
  const gz = z / LAWN_LATTICE_M;
  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const s = (t: number) => t * t * (3 - 2 * t);
  const fx = s(gx - ix);
  const fz = s(gz - iz);
  const v = (i: number, j: number) => hash01('lawn', ix + i, iz + j);
  return (v(0, 0) * (1 - fx) + v(1, 0) * fx) * (1 - fz) + (v(0, 1) * (1 - fx) + v(1, 1) * fx) * fz;
}

/** Large trees on the unzoned open ground round Torget, in ones, twos and threes, with lawns left open between. */
function townGreen(
  { data, roads, buildings }: VegetationInput,
  out: Candidate[],
  areaKindsAt: (x: number, z: number) => number,
  waterDistance: (x: number, z: number, reach: number) => number,
) {
  const torget = torgetArea(data, roads);
  if (!torget) return;
  const probe = { x: 0, z: 0 };
  const isTownGreen = (x: number, z: number) => {
    if (Math.hypot(x - torget.cx, z - torget.cz) > CENTRE_M) return false;
    if (areaKindsAt(x, z) !== 0 || pointInPolygon(torget.ring, x, z)) return false;
    probe.x = x;
    probe.z = z;
    return !buildings.collide(probe, TOWN_BUILDING_M) && waterDistance(x, z, RIPARIAN_M) >= RIPARIAN_M;
  };
  const S = TOWN_TREE_SPACING_M;
  for (let ix = Math.floor((torget.cx - CENTRE_M) / S); ix <= Math.floor((torget.cx + CENTRE_M) / S); ix++)
    for (let iz = Math.floor((torget.cz - CENTRE_M) / S); iz <= Math.floor((torget.cz + CENTRE_M) / S); iz++) {
      const key = `gen:${VegetationContext.TOWN_GREEN}:${ix},${iz}`;
      const x = (ix + 0.5 + (hash01(key, 'x') - 0.5) * TOWN_JITTER) * S;
      const z = (iz + 0.5 + (hash01(key, 'z') - 0.5) * TOWN_JITTER) * S;
      if (lawnNoise(x, z) < LAWN_NOISE_BELOW || !isTownGreen(x, z)) continue;
      const first = candidate(
        `${key}:0`,
        VegetationContext.TOWN_GREEN,
        x,
        z,
        townArchetype(hash01(key, 'kind')),
        TOWN_BUILDING_M,
      );
      out.push(first);
      let last = first;
      const group = hash01(key, 'pair') < TOWN_PAIR ? (hash01(key, 'three') < TOWN_THREE ? 3 : 2) : 1;
      for (let n = 1; n < group; n++) {
        const id = `${key}:${n}`;
        const archetype = townArchetype(hash01(id, 'kind'));
        const a = hash01(id, 'angle') * Math.PI * 2;
        const d = CROWN_SPACING * (last.r + CROWN_RADIUS_M[archetype] * SCALE_MIN) + hash01(id, 'gap') * 2;
        const nx = last.x + Math.cos(a) * d;
        const nz = last.z + Math.sin(a) * d;
        if (!isTownGreen(nx, nz)) break;
        last = candidate(id, VegetationContext.TOWN_GREEN, nx, nz, archetype, TOWN_BUILDING_M);
        out.push(last);
      }
      if (hash01(key, 'shrubs') < TOWN_SHRUB) {
        const id = `${key}:s`;
        const a = hash01(id, 'angle') * Math.PI * 2;
        const d = first.r * (0.5 + hash01(id, 'd') * 0.4);
        const sx = x + Math.cos(a) * d;
        const sz = z + Math.sin(a) * d;
        // kept with its tree: off the square and out of zoned land, as the tree is
        if (isTownGreen(sx, sz)) out.push(candidate(id, VegetationContext.TOWN_GREEN, sx, sz, null, 0));
      }
    }
}

/** Trees along the inside of each grass area's edge, so a sports field or playground stays open, and off the pitches in it. */
function openGrass(data: WorldData, out: Candidate[], areaKindsAt: (x: number, z: number) => number) {
  for (const a of data.l) {
    if (a.k !== LandUse.GRASS) continue;
    // keyed by the outline's first corner, not its place in the data
    const key = `gen:${VegetationContext.OPEN_GRASS}:${a.p[0].toFixed(1)},${a.p[1].toFixed(1)}`;
    for (const s of insideOutlineSpots(a.p, GRASS_STEP_M, GRASS_STEP_M / 2, GRASS_EDGE_M)) {
      if (areaKindsAt(s.x, s.z) & (1 << LandUse.PITCH)) continue;
      const id = `${key}:${s.count}`;
      out.push(candidate(id, VegetationContext.OPEN_GRASS, s.x, s.z, townArchetype(hash01(id, 'kind')), 0));
    }
  }
}

/** Points along every river's and stream's middle with its half width, and along every lake's shore. */
function* waterSamples(bodies: Pick<WaterBodies, 'courses' | 'lakes'>): Generator<WaterSample> {
  for (const c of bodies.courses) for (let k = 0; k < c.x.length; k++) yield { x: c.x[k], z: c.z[k], half: c.half[k] };
  for (const l of bodies.lakes)
    for (const r of l.rings)
      for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length;
        const n = Math.max(1, Math.ceil(Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]) / WATER_SAMPLE_M));
        for (let k = 0; k < n; k++)
          yield { x: r[i] + ((r[j] - r[i]) * k) / n, z: r[i + 1] + ((r[j + 1] - r[i + 1]) * k) / n, half: 0 };
      }
}

/** Both sides of each river and stream outside the lakes, and each lake's outline, as stations along the bank. */
function* banks(bodies: Pick<WaterBodies, 'courses' | 'lakes'>): Generator<Bank> {
  for (const c of bodies.courses) {
    // a course runs through lakes: plant each run between them on its own
    let run = 0;
    for (let k0 = 0; k0 < c.x.length; ) {
      if (c.lake[k0] >= 0) {
        k0++;
        continue;
      }
      let k1 = k0;
      while (k1 + 1 < c.x.length && c.lake[k1 + 1] < 0) k1++;
      for (const side of [1, -1]) {
        const stations: Bank['stations'] = [];
        for (let s = c.s[k0] + BANK_STRETCH_M / 2; s < c.s[k1]; s += BANK_STRETCH_M) {
          let k = k0;
          while (k < k1 - 1 && c.s[k + 1] < s) k++;
          const tx0 = c.x[k + 1] - c.x[k];
          const tz0 = c.z[k + 1] - c.z[k];
          const len = Math.hypot(tx0, tz0) || 1;
          const t = (s - c.s[k]) / (c.s[k + 1] - c.s[k] || 1);
          const tx = tx0 / len;
          const tz = tz0 / len;
          stations.push({
            x: c.x[k] + tx0 * t,
            z: c.z[k] + tz0 * t,
            tx,
            tz,
            nx: -tz * side,
            nz: tx * side,
            half: c.half[k] + (c.half[k + 1] - c.half[k]) * t,
          });
        }
        yield { key: `${c.key}:${run}:${side > 0 ? 'l' : 'r'}`, stations };
      }
      run++;
      k0 = k1 + 1;
    }
  }
  for (const l of bodies.lakes) {
    const r = l.rings[0];
    const stations: Bank['stations'] = [];
    let carry = BANK_STRETCH_M / 2;
    for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length;
      const len = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]);
      if (!len) continue;
      const tx = (r[j] - r[i]) / len;
      const tz = (r[j + 1] - r[i + 1]) / len;
      for (; carry < len; carry += BANK_STRETCH_M) {
        const x = r[i] + tx * carry;
        const z = r[i + 1] + tz * carry;
        // the normal that points away from the lake
        const out = pointInPolygon(r, x - tz, z + tx) ? -1 : 1;
        stations.push({ x, z, tx, tz, nx: -tz * out, nz: tx * out, half: 0 });
      }
      carry -= len;
    }
    yield { key: `${l.key}:shore`, stations };
  }
}

/**
 * Shrub clusters and young trees on the near bank and mature trees behind, per stretch, with view gaps along the bank
 * and open stretches where a road runs beside the water. The waterline's own reeds are the shore's (shore.ts).
 */
function plantBank(
  bank: Bank,
  { roads }: VegetationInput,
  out: Candidate[],
  areaKindsAt: (x: number, z: number) => number,
) {
  // view gaps: GAP_EVERY_M apart, each GAP_LENGTH_M long, as distances along the bank
  const gaps: [number, number][] = [];
  const length = bank.stations.length * BANK_STRETCH_M;
  for (let n = 0, s = hash01(bank.key, 'gap') * GAP_EVERY_M[1]; s < length; n++) {
    const len = GAP_LENGTH_M[0] + hash01(bank.key, 'gap-length', n) * (GAP_LENGTH_M[1] - GAP_LENGTH_M[0]);
    gaps.push([s, s + len]);
    s += len + GAP_EVERY_M[0] + hash01(bank.key, 'gap-every', n) * (GAP_EVERY_M[1] - GAP_EVERY_M[0]);
  }
  bank.stations.forEach((st, n) => {
    const mid = (n + 0.5) * BANK_STRETCH_M;
    if (gaps.some(([a, b]) => mid >= a && mid <= b)) return;
    const key = `gen:${VegetationContext.RIVERSIDE}:${bank.key}:${n}`;
    const edgeX = st.x + st.nx * st.half;
    const edgeZ = st.z + st.nz * st.half;
    let roadFacing = false;
    roads.forEachSegmentNear(edgeX, edgeZ, ROAD_FACING_M, (ax, az, bx, bz) => {
      if (segmentDistance(edgeX, edgeZ, ax, az, bx, bz) < ROAD_FACING_M) roadFacing = true;
    });
    if (roadFacing && hash01(key, 'road-open') < ROAD_FACING_OPEN) return;
    const nearFrom = NEAR_BANK_FROM_M + (hash01(key, 'near-from') - 0.5) * ZONE_JITTER_M;
    const nearTo = NEAR_BANK_TO_M + (hash01(key, 'near-to') - 0.5) * 2 * ZONE_JITTER_M;
    const at = (id: string, from: number, to: number) => {
      const u = (hash01(id, 'along') - 0.5) * BANK_STRETCH_M;
      const a = st.half + from + hash01(id, 'across') * (to - from);
      return [st.x + st.tx * u + st.nx * a, st.z + st.tz * u + st.nz * a] as const;
    };
    const push = (id: string, from: number, to: number, archetype: TreeArchetype | null) => {
      const [x, z] = at(id, from, to);
      const kinds = areaKindsAt(x, z);
      const blocked = (1 << LandUse.FOREST) | (1 << LandUse.PITCH) | (1 << LandUse.CEMETERY);
      if (kinds & blocked) return;
      const buildingM = kinds & (1 << LandUse.RESIDENTIAL) ? RESIDENTIAL_BANK_BUILDING_M : 0;
      out.push(candidate(id, VegetationContext.RIVERSIDE, x, z, archetype, buildingM));
    };
    if (hash01(key, 'near') < NEAR_SHRUBS) {
      push(`${key}:s0`, nearFrom, nearTo, null);
      if (hash01(key, 'near-2') < NEAR_SECOND_SHRUBS) push(`${key}:s1`, nearFrom, nearTo, null);
      if (hash01(key, 'young') < NEAR_YOUNG_TREE)
        push(`${key}:y`, (nearFrom + nearTo) / 2, nearTo, TreeArchetype.LIGHT);
    }
    if (hash01(key, 'outer') < OUTER_TREE) {
      const archetype = hash01(key, 'outer-kind') < 0.6 ? TreeArchetype.BROAD : TreeArchetype.DENSE;
      push(`${key}:m`, nearTo + 2, OUTER_BANK_TO_M, archetype);
      if (hash01(key, 'outer-shrubs') < OUTER_SHRUBS) push(`${key}:s2`, nearTo, OUTER_BANK_TO_M, null);
    }
  });
}
