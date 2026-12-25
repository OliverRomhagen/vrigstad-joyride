// What stands along the fields' edges (#305): dry stone walls, roundpole fences (gärdsgårdar) on some sides, and a few
// sides left open. Pure: no three.js. Artistic rules, not a survey: OSM maps none here. Each side of a field, from one
// sharp corner to the next, is one kind all along, so the lines are long. They stand on the field's side of its edge,
// step in from a road the edge runs along, and stop where a road, a track or a path crosses. Every choice hashes where
// the side starts, never data order.

import { insideBounds } from './bounds';
import { LandUse, ROAD_WIDTH_M, type WorldData } from './data';
import { BoundaryKind, type BoundaryRun, distanceToLine, HEIGHT_M, lineLength, WALL_CLEAR_M } from './plot-boundaries';
import { outlineDistance, type Plot } from './plots';
import {
  type Bounds,
  pointInPolygon,
  polygonArea,
  polygonBounds,
  segmentDistance,
  signedPolygonArea,
  vertexCentre,
} from './polygon';
import { hash01 } from './random';
import type { RoadNetwork } from './roads';

/** a field smaller than this gets nothing (m²): the slivers a field leaves where the world's edge cuts it */
const FIELD_MIN_M2 = 5_000;
/** the share of sides left open, and of the rest, the share with a roundpole fence: more of them near a building */
const OPEN_SHARE = 0.12;
const ROUNDPOLE_SHARE = 0.2;
const ROUNDPOLE_SHARE_NEAR_HOUSE = 0.65;
/** a side whose middle is within this of a building (m) is near it */
const NEAR_HOUSE_M = 70;
/** a turn sharper than this starts a new side (degrees), once the side is at least this long (m) */
const CORNER_DEG = 40;
const SIDE_MIN_M = 40;
/** a side is tested, and its line drawn, this often (m) */
const STEP_M = 2.5;
/** a stretch shorter than this between gaps (m) is left out */
const RUN_MIN_M = 10;
/** along a road, a line stands at least this far from the carriageway's edge (m): past the roadside posts and the poles */
const ROADSIDE_M = 3.8;
/** ... stepping in from the field's edge by up to this to get there (m), in steps of this (m) */
const INSET_MAX_M = 12;
const INSET_STEP_M = 0.5;
/** a road crosses the edge, rather than running along it, when the cosine of its angle to the way into the field is over this */
const CROSSING_COS = 0.6;
/** an opening reaches this far past the edge of the road, track or path that crosses (m) */
const OPENING_M = 1.2;
/** the step in is evened out over this many points either side, so the line bends rather than jogs */
const EVEN_POINTS = 4;
/** it keeps this far from the plots, their boundaries, the world's edge, and what stands in the field beyond its own radius (m) */
const PLOT_KEEP_M = 1;
const EDGE_KEEP_M = 3;
const STANDING_KEEP_M = 1.2;
/** a line runs through woodland where the ground this far into the field from it (m) is still forest: left out there */
const FOREST_IN_M = 4;

export interface FieldBoundaryInputs {
  data: Pick<WorldData, 'l' | 'bounds'>;
  roads: Pick<RoadNetwork, 'lines' | 'forEachSegmentNear'>;
  buildings: { readonly footprints: readonly (Bounds & { p: number[] })[] };
  /** the houses' plots, with their own boundaries, and the industrial fences: a field's line stops short of them */
  plots?: readonly Pick<Plot, 'outline'>[];
  runs?: readonly Pick<BoundaryRun, 'p'>[];
  /** what stands on the ground, with its radius (m): the poles, the posts, the bales, the places */
  standing?: readonly { x: number; z: number; r: number }[];
  inWater?(x: number, z: number): boolean;
}

interface EdgePoint {
  x: number;
  z: number;
  /** the way into the field */
  nx: number;
  nz: number;
}

/** A field's outline as sides, each from one sharp corner to the next, in points STEP_M apart at most. */
function sidesOf(outline: readonly number[]): EdgePoint[][] {
  const n = outline.length / 2,
    inward = signedPolygonArea(outline as number[]) > 0 ? 1 : -1;
  const edges = Array.from({ length: n }, (_, i) => {
    const j = (i + 1) % n,
      [ax, az, bx, bz] = [outline[2 * i], outline[2 * i + 1], outline[2 * j], outline[2 * j + 1]],
      length = Math.hypot(bx - ax, bz - az);
    return { ax, az, bx, bz, length, tx: (bx - ax) / length, tz: (bz - az) / length };
  }).filter(e => e.length > 0);
  const cornerCos = Math.cos((CORNER_DEG * Math.PI) / 180),
    isCorner = (i: number) => {
      const [a, b] = [edges[(i + edges.length - 1) % edges.length], edges[i]];
      return a.tx * b.tx + a.tz * b.tz < cornerCos;
    };
  const first = Math.max(
    0,
    edges.findIndex((_, i) => isCorner(i)),
  );
  const sides: EdgePoint[][] = [];
  let side: EdgePoint[] = [];
  let sideM = 0;
  for (let k = 0; k < edges.length; k++) {
    const i = (first + k) % edges.length,
      e = edges[i];
    if (k > 0 && sideM >= SIDE_MIN_M && isCorner(i)) {
      sides.push(side);
      side = [];
      sideM = 0;
    }
    const steps = Math.max(1, Math.ceil(e.length / STEP_M));
    for (let s = side.length ? 1 : 0; s <= steps; s++)
      side.push({
        x: e.ax + ((e.bx - e.ax) * s) / steps,
        z: e.az + ((e.bz - e.az) * s) / steps,
        nx: -e.tz * inward,
        nz: e.tx * inward,
      });
    sideM += e.length;
  }
  sides.push(side);
  return sides;
}

/** The dry stone walls and roundpole fences along the fields' edges, for PlotBoundaries to draw and BoundaryIndex to find. */
export function fieldBoundaries({
  data,
  roads,
  buildings,
  plots = [],
  runs = [],
  standing = [],
  inWater,
}: FieldBoundaryInputs): BoundaryRun[] {
  const out: BoundaryRun[] = [];
  const forests = data.l.filter(a => a.k === LandUse.FOREST).map(a => ({ ...polygonBounds(a.p), p: a.p }));
  const plotOutlines = plots.map(({ outline }) => ({ ...polygonBounds(outline), p: outline }));
  // a field's line keeps off the field lines before it as well, as where two fields share an edge
  const lines = runs.map(({ p }) => ({ ...polygonBounds(p), p }));
  /** how far (x, z) is from the nearest carriageway's edge within reach (m), and whether that road runs across the way (nx, nz) rather than along it */
  const nearestRoad = (x: number, z: number, nx = 0, nz = 0) => {
    let gapM = Infinity,
      crosses = false;
    roads.forEachSegmentNear(x, z, ROADSIDE_M, (ax, az, bx, bz, ri) => {
      const m = segmentDistance(x, z, ax, az, bx, bz) - ROAD_WIDTH_M[roads.lines[ri].c] / 2;
      if (m >= gapM) return;
      gapM = m;
      crosses = Math.abs((bx - ax) * nx + (bz - az) * nz) > CROSSING_COS * Math.hypot(bx - ax, bz - az);
    });
    return { gapM, crosses };
  };
  const within = (b: Bounds, x: number, z: number, m: number) =>
    x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m;
  const houseM = WALL_CLEAR_M[BoundaryKind.FIELD_WALL];

  // the first of two fields that share an edge gets the line on it, so they are taken by where they lie, not by data order
  const fields = data.l
    .filter(({ k, p }) => k === LandUse.FARMLAND && polygonArea(p) >= FIELD_MIN_M2)
    .map(({ p }) => ({ p, ...vertexCentre(p) }))
    .sort((a, b) => a.x - b.x || a.z - b.z);
  for (const { p: field } of fields) {
    const inward = signedPolygonArea(field) > 0 ? 1 : -1,
      ring = [...field, field[0], field[1]],
      before = out.length,
      box = polygonBounds(field),
      // what stands near this field, out of the thousands in the village
      standingNear = standing.filter(s => within(box, s.x, s.z, s.r + STANDING_KEEP_M));
    /** whether a line can stand at (x, z), with the roads left to the caller */
    const clear = (x: number, z: number, nx: number, nz: number) =>
      !inWater?.(x, z) &&
      !standingNear.some(s => Math.hypot(s.x - x, s.z - z) < s.r + STANDING_KEEP_M) &&
      !buildings.footprints.some(b => within(b, x, z, houseM) && outlineDistance(b.p, x, z) < houseM) &&
      !plotOutlines.some(b => within(b, x, z, PLOT_KEEP_M) && outlineDistance(b.p, x, z) < PLOT_KEEP_M) &&
      !lines.some(b => within(b, x, z, PLOT_KEEP_M) && distanceToLine(b.p, x, z) < PLOT_KEEP_M) &&
      !forests.some(
        b => within(b, x, z, FOREST_IN_M) && pointInPolygon(b.p, x + nx * FOREST_IN_M, z + nz * FOREST_IN_M),
      );
    /** how far in a point's line stands: clear of a road along the edge; on the edge itself beside one that crosses */
    const insetAt = ({ x, z, nx, nz }: EdgePoint) => {
      if (nearestRoad(x, z, nx, nz).crosses) return 0;
      for (let m = 0; m <= INSET_MAX_M; m += INSET_STEP_M)
        if (nearestRoad(x + nx * m, z + nz * m).gapM >= ROADSIDE_M) return m;
      return 0;
    };
    for (const side of sidesOf(field)) {
      const [start, middle] = [side[0], side[Math.floor(side.length / 2)]],
        key = `field:${Math.round(start.x)}:${Math.round(start.z)}`;
      if (hash01(key, 'open') < OPEN_SHARE) continue;
      const nearHouse = buildings.footprints.some(
        b => within(b, middle.x, middle.z, NEAR_HOUSE_M) && outlineDistance(b.p, middle.x, middle.z) < NEAR_HOUSE_M,
      );
      const kind =
        hash01(key, 'kind') < (nearHouse ? ROUNDPOLE_SHARE_NEAR_HOUSE : ROUNDPOLE_SHARE)
          ? BoundaryKind.ROUNDPOLE
          : BoundaryKind.FIELD_WALL;
      const insets = side.map(insetAt),
        around = (values: readonly number[], i: number) =>
          values.slice(Math.max(0, i - EVEN_POINTS), i + EVEN_POINTS + 1),
        widest = insets.map((_, i) => Math.max(...around(insets, i))),
        even = widest.map((_, i) => {
          const near = around(widest, i);
          return near.reduce((a, b) => a + b, 0) / near.length;
        });
      let line: number[] = [],
        n = 0;
      const flush = () => {
        if (lineLength(line) >= RUN_MIN_M)
          out.push({ kind, p: line, heightM: HEIGHT_M[kind], variant: 0, key: `${key}:${n++}`, inward });
        line = [];
      };
      side.forEach(({ x, z, nx, nz }, i) => {
        const m = even[i],
          [lx, lz] = [x + nx * m, z + nz * m];
        // a point stepped in past a corner lies nearer another edge than its own: the line ends there
        const stays = m === 0 || distanceToLine(ring, lx, lz) > m - INSET_STEP_M;
        // where the world's edge cut the field, there is no field edge, however far in a road would step the line
        const cutHere = !insideBounds(data.bounds, x, z, EDGE_KEEP_M);
        if (stays && !cutHere && nearestRoad(lx, lz).gapM >= OPENING_M && clear(lx, lz, nx, nz)) line.push(lx, lz);
        else flush();
      });
      flush();
    }
    for (const { p } of out.slice(before)) lines.push({ ...polygonBounds(p), p });
  }
  return out;
}
