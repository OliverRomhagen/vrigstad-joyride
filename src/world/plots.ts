// Which ground belongs to which house (#401): a plot per house, from its street back, and the driveway onto it. Pure:
// no three.js. Property boundaries aren't in OSM, so every plot is inferred: it is the rectangle, in the street's own
// coordinates, that a house can grow before an edge reaches ground nearer another building than the house, or meets
// another road, a parking lot, water or the edge of its residential area. So neighbours meet halfway between their
// walls, on curves too. Every choice follows the house's key (houses.ts), never data order. What the plots will carry
// (hedges, fences, walls) is #401's next step; this is the layout they and #145, #305 and #344 read.

import { HOUSE_MIN_M2 } from './buildings';
import { LandUse, ROAD_WIDTH_M, RoadClass, RoadUse, type WorldData } from './data';
import { HOUSE_LINE_M, HOUSE_PAST_SIDEWALK_M } from './furniture/homes';
import { type HouseFront, project } from './furniture/houses';
import { type Bounds, pointInPolygon, polygonArea, polygonBounds, segmentDistance, segmentParam } from './polygon';
import { arcLengths } from './polyline';
import { hash01 } from './random';
import type { Point, RoadLine, RoadNetwork } from './roads';
import { sidewalkCentreM } from './streetscape';
import type { SideSpec } from './streetscape-rules';

/** side of the cells that road segments and buildings are filed in, to find the ones near a plot (m) */
const CELL_M = 32;
/** a plot reaches at most this far back from its front edge (m) */
const MAX_DEPTH_M = 40;
/** ... and at most this far past the side of its house, along the street (m) */
const SIDE_REACH_M = 12;
/** a plot stops this far short of another road's edge (m) */
const ROAD_CLEARANCE_M = 0.5;
/** how far the edges grow at a time before the last step is halved down to FINE_M (m) */
const GROW_STEP_M = 8;
const FINE_M = 0.25;
/** the front and back edges follow the street with a point every this many metres, and are tested piece by piece */
const EDGE_POINT_M = 4;
/** how far apart water is tested along a piece of edge (m): under a stream's width (2.2 m), so a piece can't step over one */
const WATER_STEP_M = 1;
/** a generated driveway's width (m), and its gap from the house's wall (m) */
const DRIVEWAY_WIDTH_M = 3.2;
/**
 * a gravel track's width (m): what a house past its street's end gets where a driveway would have to bend round to it,
 * on along where the street would run and then in, as a farm track does
 */
const TRACK_WIDTH_M = 2.2;
/**
 * a track joins the nearest road, path or laid driveway within this of the house's end of it (m), the street past its
 * end among them
 */
const TRACK_REACH_M = 30;
/** a track carrying on from a driveway laid along the street's line looks for its edge in steps this long (m) */
const JOIN_STEP_M = 0.05;
const DRIVEWAY_WALL_GAP_M = 0.4;
/**
 * an outbuilding a generated driveway can lead to is at least this wide along the street and this deep (m): a car's
 * width with room for its doors, and its length; a garden shed is smaller, and the driveway goes beside the house
 */
const GARAGE_MIN_WIDTH_M = 2.5;
const GARAGE_MIN_DEPTH_M = 4.5;
/** a driveway shorter than this (m) is none: the house stands at the carriageway's edge */
const MIN_DRIVEWAY_M = 1;
/** drivewayCrossesRoad tests a driveway's centre line this often (m) */
const SAMPLE_M = 0.5;
/**
 * a driveway's start further than this from its street's carriageway edge (m) is past the street's end, where
 * layoutPlots carries the street on straight: it starts at the nearest edge of the street as mapped instead
 */
const OFF_STREET_M = 0.25;
/**
 * a generated driveway's edge starts at least this far from another street's carriageway (m), so none starts in a
 * junction's corner
 */
const JUNCTION_CLEAR_M = 5;
/** the widest road's width (m), how far beyond a driveway's own half width a road it crosses can stand */
const WIDEST_ROAD_M = Math.max(...ROAD_WIDTH_M);
/**
 * the direction out from a street at a point is that of the chord between the points this far (m) back and ahead along
 * it, or as far as the offset, if that's further: the chord's direction is the street's own averaged over the window, so
 * it turns smoothly however short the segments, and no faster than about 1/L a metre, so an edge `v` ≤ L out on the
 * inside of a bend never doubles back
 */
const BEND_BLEND_M = 6;
/** a street turning more than this at a vertex (rad) is a corner, which no plot reaches round */
const SHARP_TURN_RAD = (30 * Math.PI) / 180;
/** buildings smaller than this (m²) are sheds, which join the plot they stand on rather than claim ground */
const CLAIM_MIN_M2 = HOUSE_MIN_M2;
/**
 * ... and so are garages and bigger sheds, under OUTBUILDING_MAX_M2 (m²), within OUTBUILDING_REACH_M (m) of a building
 * at least OUTBUILDING_RATIO times their size; OSM tags nearly every building just building=yes, so size and
 * closeness are all there is to go on
 */
const OUTBUILDING_MAX_M2 = 70;
const OUTBUILDING_REACH_M = 8;
const OUTBUILDING_RATIO = 2;

/** Where a driveway came from: mapped in OSM, or generated here. */
export const DrivewaySource = { MAPPED: 'mapped', INFERRED: 'inferred' } as const;
export type DrivewaySource = (typeof DrivewaySource)[keyof typeof DrivewaySource];

export interface Driveway {
  /**
   * centre line from the carriageway's edge to the house, flat [x, z, ...]: a generated one in one piece, a track in one
   * or two, from its street's edge, another road's or path's, or another plot's driveway's
   */
  p: number[];
  widthM: number;
  source: DrivewaySource;
  /** a narrow gravel track, not a paved or gravelled driveway its width: past a street's end, round to the house */
  isTrack?: true;
  /**
   * the road a generated driveway or track starts on, when that isn't its plot's own piece of street (another piece of
   * the same street past its end, or another road or path): its curb is lowered there, not the plot's piece's
   */
  fromRi?: number;
  /** a track that starts on another plot's driveway, which it joins: it lowers no curb of its own */
  joinsDriveway?: true;
}

/**
 * Whether generated driveway `d` crosses a road or path that isn't its own street (`ownStreet`, every piece of it): comes
 * within the sum of the two half widths of its centre line, every SAMPLE_M along it. A mapped one is a road of its own.
 */
export function drivewayCrossesRoad(
  d: Driveway,
  ownStreet: (ri: number) => boolean,
  roads: { readonly lines: readonly { readonly c: RoadClass }[] } & Pick<RoadNetwork, 'forEachSegmentNear'>,
) {
  if (d.source !== DrivewaySource.INFERRED) return false;
  // the other roads' segments within reach of any of it, from one query round its middle, as ax, az, bx, bz, how near
  // is on it (m)
  const box = polygonBounds(d.p);
  const [mx, mz] = [(box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2];
  const near: number[] = [];
  roads.forEachSegmentNear(mx, mz, Math.hypot(box.x1 - mx, box.z1 - mz) + d.widthM / 2 + WIDEST_ROAD_M / 2, (...s) => {
    if (!ownStreet(s[4])) near.push(s[0], s[1], s[2], s[3], d.widthM / 2 + ROAD_WIDTH_M[roads.lines[s[4]].c] / 2);
  });
  if (!near.length) return false;
  for (let j = 2; j < d.p.length; j += 2) {
    const [cx, cz, dx, dz] = [d.p[j - 2], d.p[j - 1], d.p[j], d.p[j + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(dx - cx, dz - cz) / SAMPLE_M));
    for (let k = 0; k <= n; k++) {
      const [x, z] = [cx + ((dx - cx) * k) / n, cz + ((dz - cz) * k) / n];
      for (let i = 0; i < near.length; i += 5)
        if (segmentDistance(x, z, near[i], near[i + 1], near[i + 2], near[i + 3]) < near[i + 4]) return true;
    }
  }
  return false;
}

export interface Plot {
  /** the house's key (HouseFront.key) */
  key: string;
  /** the street it fronts, and its side of it (-1 left, +1 right of the street's direction) */
  ri: number;
  side: -1 | 1;
  /**
   * the outline, flat [x, z, ...], either winding: the front edge along the street from one side to the other, then
   * the back edge returning, with as many points as the front; the sides are the pieces that close it, from the
   * front's last point to the back's first and from the back's last point to the front's first
   */
  outline: number[];
  /** the house's outline, flat [x, z, ...] */
  house: readonly number[];
  /** null where the house stands at the carriageway's edge */
  driveway: Driveway | null;
}

export interface PlotInputs {
  data: WorldData;
  roads: { readonly lines: readonly RoadLine[] };
  /** every building's outline: the houses' own `outline` arrays among them, compared by identity */
  buildings: { readonly footprints: readonly (Bounds & { p: number[] })[] };
  /** the houses that get a plot, with the street each fronts (houseFronts) */
  fronts: readonly HouseFront[];
  /** where a plot starts: its distance from the street's centre line (m), past the sidewalk or verge */
  frontEdgeM(ri: number, side: -1 | 1): number;
  inWater?(x: number, z: number): boolean;
}

/**
 * Where a street's plots begin on one side, out from its centre line (m): the property line, where the mailboxes
 * stand (homes.ts), past the sidewalk where there is one, else past the carriageway's edge.
 */
export function propertyLineM(spec: SideSpec, c: RoadClass) {
  const centreM = sidewalkCentreM(spec, c);
  return centreM === null ? ROAD_WIDTH_M[c] / 2 + HOUSE_LINE_M : centreM + spec.widthM / 2 + HOUSE_PAST_SIDEWALK_M;
}

interface Pt {
  x: number;
  z: number;
}
/** scratch points for the edges being tested */
const _a: Pt = { x: 0, z: 0 };
const _b: Pt = { x: 0, z: 0 };

/** > 0 when c is left of the line from a to b, < 0 right of it (x east, z south). */
const turnOf = (ax: number, az: number, bx: number, bz: number, cx: number, cz: number) =>
  (bx - ax) * (cz - az) - (bz - az) * (cx - ax);

/** True when segment a–b crosses segment c–d. */
function segmentsCross(a: Pt, b: Pt, cx: number, cz: number, dx: number, dz: number) {
  return (
    turnOf(a.x, a.z, b.x, b.z, cx, cz) * turnOf(a.x, a.z, b.x, b.z, dx, dz) < 0 &&
    turnOf(cx, cz, dx, dz, a.x, a.z) * turnOf(cx, cz, dx, dz, b.x, b.z) < 0
  );
}

/** Distance between segment a–b and segment c–d (m), 0 where they cross. */
function segmentsDistance(a: Pt, b: Pt, cx: number, cz: number, dx: number, dz: number) {
  if (segmentsCross(a, b, cx, cz, dx, dz)) return 0;
  return Math.min(
    segmentDistance(a.x, a.z, cx, cz, dx, dz),
    segmentDistance(b.x, b.z, cx, cz, dx, dz),
    segmentDistance(cx, cz, a.x, a.z, b.x, b.z),
    segmentDistance(dx, dz, a.x, a.z, b.x, b.z),
  );
}

/** Distance from (x, z) to a polygon's outline, 0 inside it. */
export function outlineDistance(p: readonly number[], x: number, z: number) {
  if (pointInPolygon(p as number[], x, z)) return 0;
  let d = Infinity;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    d = Math.min(d, segmentDistance(x, z, p[j], p[j + 1], p[i], p[i + 1]));
  return d;
}

/** Orders two boxes by their west, then north edge: a tie-break that follows where they are, not the data's order. */
const byCorner = (a: Bounds, b: Bounds) => a.x0 - b.x0 || a.z0 - b.z0;

/** True when segment a–b crosses the polygon's outline, flat [x, z, ...]. */
function crossesOutline(p: readonly number[], a: Pt, b: Pt) {
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (segmentsCross(a, b, p[j], p[j + 1], p[i], p[i + 1])) return true;
  return false;
}

/** The furthest an edge can move out, up to maxM, while `free` says the ground at that distance is free (m). */
function reach(maxM: number, free: (m: number) => boolean) {
  let good = 0;
  while (good < maxM) {
    const next = Math.min(good + GROW_STEP_M, maxM);
    if (free(next)) {
      good = next;
      continue;
    }
    let bad = next;
    while (bad - good > FINE_M) {
      const mid = (good + bad) / 2;
      if (free(mid)) good = mid;
      else bad = mid;
    }
    break;
  }
  return good;
}

/** how far a side may move out to take in a corner of its house (m): more than the bend at a gentle turn bulges */
const SIDE_HOLD_MAX_M = 6;
/** a corner further past a side than this counts as outside it (m): nearer, it is a wall the side stopped against */
const SIDE_HOLD_TOLERANCE_M = 0.01;

/**
 * The least distance, to FINE_M, up to SIDE_HOLD_MAX_M, at which `holds` is true; 0 when it already is, or when even
 * SIDE_HOLD_MAX_M doesn't help, so a side never moves for nothing (m).
 */
function reachOut(holds: (m: number) => boolean) {
  if (holds(0) || !holds(SIDE_HOLD_MAX_M)) return 0;
  let [bad, good] = [0, SIDE_HOLD_MAX_M];
  while (good - bad > FINE_M) {
    const mid = (good + bad) / 2;
    if (holds(mid)) good = mid;
    else bad = mid;
  }
  return good;
}

/** Evenly spaced values from a to b, both included, at most stepM apart. */
function samples(a: number, b: number, stepM: number) {
  const n = Math.max(1, Math.ceil(Math.abs(b - a) / stepM));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}

/** The point `s` metres along the polyline, clamped to its ends; written into `out`. */
function pointAlong(q: readonly Point[], arcs: readonly number[], s: number, out: Pt): Pt {
  let i = 1;
  while (i < q.length - 1 && arcs[i] < s) i++;
  const segmentM = arcs[i] - arcs[i - 1] || 1;
  const t = Math.max(0, Math.min(1, (s - arcs[i - 1]) / segmentM));
  out.x = q[i - 1][0] + (q[i][0] - q[i - 1][0]) * t;
  out.z = q[i - 1][1] + (q[i][1] - q[i - 1][1]) * t;
  return out;
}
const _back: Pt = { x: 0, z: 0 };
const _ahead: Pt = { x: 0, z: 0 };

/**
 * The point `s` metres along the polyline and `rightM` out to its right (negative: left), out along the normal of the
 * chord from BEND_BLEND_M (or |rightM|, if further) back to as far ahead, so offset edges round the bends instead of
 * spiking or doubling back on their insides.
 */
function offsetPoint(
  q: readonly Point[],
  arcs: readonly number[],
  s: number,
  rightM: number,
  out: Pt = { x: 0, z: 0 },
) {
  const windowM = Math.max(BEND_BLEND_M, Math.abs(rightM));
  pointAlong(q, arcs, s - windowM, _back);
  pointAlong(q, arcs, s + windowM, _ahead);
  const tx = _ahead.x - _back.x;
  const tz = _ahead.z - _back.z;
  const length = Math.hypot(tx, tz) || 1;
  const { x, z } = pointAlong(q, arcs, s, out);
  out.x = x - (tz / length) * rightM;
  out.z = z + (tx / length) * rightM;
  return out;
}

const _here: Pt = { x: 0, z: 0 };
const _alongS: Pt = { x: 0, z: 0 };
const _alongV: Pt = { x: 0, z: 0 };
/** how far apart the points are that the slope of offsetPoint is taken between (m) */
const SLOPE_M = 0.01;
/** a point found by streetCoords is within this of the one asked for (m) */
const COORDS_TOLERANCE_M = 1e-3;

/**
 * The street coordinates (s, v) that offsetPoint maps to (x, z), with v out on side `side`: its inverse, so a footprint
 * measured in them lies inside an outline drawn with it. The nearest point on the line is a first guess, exact on a
 * straight stretch; near a bend, where offsetPoint turns its direction out over a chord, a few Newton steps correct it.
 */
function streetCoords(q: readonly Point[], arcs: readonly number[], side: -1 | 1, x: number, z: number) {
  const m = project(q, x, z);
  let s = m.s;
  let v = m.side === side ? m.d : -m.d;
  for (let k = 0; k < 8; k++) {
    const p = offsetPoint(q, arcs, s, v * side, _here);
    const ex = x - p.x;
    const ez = z - p.z;
    if (Math.hypot(ex, ez) < COORDS_TOLERANCE_M) break;
    const ps = offsetPoint(q, arcs, s + SLOPE_M, v * side, _alongS);
    const pv = offsetPoint(q, arcs, s, (v + SLOPE_M) * side, _alongV);
    const [ax, az] = [(ps.x - p.x) / SLOPE_M, (ps.z - p.z) / SLOPE_M];
    const [bx, bz] = [(pv.x - p.x) / SLOPE_M, (pv.z - p.z) / SLOPE_M];
    const det = ax * bz - az * bx;
    if (Math.abs(det) < 1e-9) break;
    s += (ex * bz - ez * bx) / det;
    v += (ax * ez - az * ex) / det;
  }
  return { s, v };
}

/** A footprint's extent in street coordinates (streetCoords): along the street, and out from its centre line (m). */
function spanOf(p: readonly number[], q: readonly Point[], arcs: readonly number[], side: -1 | 1): Span {
  const span = { s0: Infinity, s1: -Infinity, v0: Infinity, v1: -Infinity };
  for (let i = 0; i < p.length; i += 2) {
    const { s, v } = streetCoords(q, arcs, side, p[i], p[i + 1]);
    span.s0 = Math.min(span.s0, s);
    span.s1 = Math.max(span.s1, s);
    span.v0 = Math.min(span.v0, v);
    span.v1 = Math.max(span.v1, v);
  }
  return span;
}

/**
 * The outlines of sheds and garages: buildings under OUTBUILDING_MAX_M2 within OUTBUILDING_REACH_M of a building at
 * least OUTBUILDING_RATIO times their size. They join the plot they stand on, rather than get or claim one. `areas` is
 * each footprint's area (m²), in the same order.
 */
function outbuildings(footprints: readonly (Bounds & { p: number[] })[], areas: readonly number[]) {
  const sheds = new Set<readonly number[]>();
  footprints.forEach((f, i) => {
    if (areas[i] >= OUTBUILDING_MAX_M2) return;
    const r = OUTBUILDING_REACH_M;
    const big = footprints.some(
      (g, j) =>
        areas[j] >= OUTBUILDING_RATIO * areas[i] &&
        g.x0 < f.x1 + r &&
        g.x1 > f.x0 - r &&
        g.z0 < f.z1 + r &&
        g.z1 > f.z0 - r &&
        outlinesDistance(f.p, g.p) < r,
    );
    if (big) sheds.add(f.p);
  });
  return sheds;
}

/** The nearest two outlines come to each other (m), from each one's corners to the other's sides. */
function outlinesDistance(a: number[], b: number[]) {
  let d = Infinity;
  for (const [p, q] of [
    [a, b],
    [b, a],
  ])
    for (let i = 0; i < p.length; i += 2)
      for (let k = 0, j = q.length - 2; k < q.length; j = k, k += 2)
        d = Math.min(d, segmentDistance(p[i], p[i + 1], q[j], q[j + 1], q[k], q[k + 1]));
  return d;
}

/** The polyline carried on straight past both its ends by `byM`: a house past the end of a dead end faces its line. */
function extendEnds(q: readonly Point[], byM: number): Point[] {
  const out = (a: Point, b: Point): Point => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [b[0] + ((b[0] - a[0]) / length) * byM, b[1] + ((b[1] - a[1]) / length) * byM];
  };
  return [out(q[1], q[0]), ...q, out(q[q.length - 2], q[q.length - 1])];
}

/** The vertices that bound the stretch of `line` around `s` (m along it) with no turn sharper than SHARP_TURN_RAD. */
function straightRun(line: readonly Point[], s: number, arcs: readonly number[]) {
  const turn = (i: number) => {
    const [a, b, c] = [line[i - 1], line[i], line[i + 1]];
    const t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
    return Math.abs(Math.atan2(Math.sin(t), Math.cos(t)));
  };
  let first = 0;
  let last = line.length - 1;
  for (let i = 1; i < line.length - 1; i++) {
    if (turn(i) <= SHARP_TURN_RAD) continue;
    if (arcs[i] <= s) first = i;
    else {
      last = i;
      break;
    }
  }
  return [first, last];
}

/** Indices of things by the CELL_M cells their bounds touch, to find the ones near a box without looking at all. */
class Cells {
  private readonly cells = new Map<number, number[]>();
  /** the query each index was last met in, so one met in several cells is visited once */
  private readonly metIn: Int32Array;
  private query = 0;

  constructor(count: number, boundsOf: (i: number) => Bounds) {
    this.metIn = new Int32Array(count);
    for (let i = 0; i < count; i++)
      this.forEachCell(boundsOf(i), key => {
        const list = this.cells.get(key);
        if (list) list.push(i);
        else this.cells.set(key, [i]);
      });
  }

  /** Calls `visit` once with every index whose bounds share a cell with `b`. */
  near(b: Bounds, visit: (i: number) => void) {
    this.query++;
    this.forEachCell(b, key => {
      for (const i of this.cells.get(key) ?? []) {
        if (this.metIn[i] === this.query) continue;
        this.metIn[i] = this.query;
        visit(i);
      }
    });
  }

  private forEachCell(b: Bounds, visit: (key: number) => void) {
    for (let x = Math.floor(b.x0 / CELL_M); x <= Math.floor(b.x1 / CELL_M); x++)
      for (let z = Math.floor(b.z0 / CELL_M); z <= Math.floor(b.z1 / CELL_M); z++) visit(x * 65536 + z);
  }
}

/** A plot for each house in `fronts` that has room for one, in the order of `fronts`. */
export function layoutPlots(inp: PlotInputs): Plot[] {
  const { data, roads, buildings, fronts } = inp;
  // the ground other buildings claim: big enough to be a house, a block or a barn
  const areas = buildings.footprints.map(f => polygonArea(f.p));
  const sheds = outbuildings(buildings.footprints, areas);
  const claimants = buildings.footprints.filter((f, i) => areas[i] >= CLAIM_MIN_M2 && !sheds.has(f.p));
  const shedFootprints = buildings.footprints.filter(f => sheds.has(f.p));
  const residential = data.l
    .filter(a => a.k === LandUse.RESIDENTIAL)
    .map(a => ({ p: a.p, areaM2: polygonArea(a.p), ...polygonBounds(a.p) }));
  const parking = (data.pa ?? []).map(a => ({ p: a.p, ...polygonBounds(a.p) }));
  // every road segment that can stop a plot, as ax, az, bx, bz, road index: driveways belong to plots, and a sidewalk
  // mapped on its own runs along the front of them
  const segments: number[] = [];
  // where each road's segments start in `segments` (in segments, not numbers); -1 for a road left out
  const firstSegment = roads.lines.map(({ p }, ri) => {
    const use = data.r[ri].s;
    if (use === RoadUse.DRIVEWAY || use === RoadUse.SIDEWALK) return -1;
    const start = segments.length / 5;
    for (let i = 1; i < p.length; i++) segments.push(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], ri);
    return start;
  });
  const segmentCells = new Cells(segments.length / 5, i => {
    const [ax, az, bx, bz] = segments.slice(i * 5, i * 5 + 4);
    return { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) };
  });
  // every piece of each street, by name: past the end of the piece a house fronts, its driveway starts at the street
  const piecesByName = new Map<string, number[]>();
  roads.lines.forEach((_l, ri) => {
    const name = data.r[ri].n;
    // the carriageway only, as in `segments`: a sidewalk or driveway mapped with the street's name isn't a piece of it
    const use = data.r[ri].s;
    if (name && use !== RoadUse.DRIVEWAY && use !== RoadUse.SIDEWALK)
      piecesByName.set(name, [...(piecesByName.get(name) ?? []), ri]);
  });
  const streetSegments = { segments, cells: segmentCells };
  const claimantCells = new Cells(claimants.length, i => claimants[i]);
  const footprints = buildings.footprints;
  const footprintCells = new Cells(footprints.length, i => footprints[i]);
  const plots: Plot[] = [];
  // each plot's gravel track, for one past its street's end with no driveway, laid once every driveway is
  const tracksLater: { plot: Plot; track: (laid: readonly Driveway[]) => Driveway | null }[] = [];

  for (const f of fronts) {
    if (sheds.has(f.outline)) continue;
    // street coordinates: s metres along the stretch of street between its sharp bends either side of the house,
    // carried on straight past them, so a house on the outside of a corner or past a dead end still faces it; v metres
    // out from its centre line on the house's side
    const street = roads.lines[f.ri].p;
    const [first, last] = straightRun(street, project(street, f.x, f.z).s, arcLengths(street));
    const line = extendEnds(street.slice(first, last + 1), MAX_DEPTH_M + SIDE_REACH_M);
    const arcs = arcLengths(line);
    const toWorld = (s: number, v: number) => offsetPoint(line, arcs, s, v * f.side);
    // the house's extent in the coordinates the outline is drawn in, so every corner of it lies inside its plot
    const { s0: sMin, s1: sMax, v0: vMin, v1: vMax } = spanOf(f.outline, line, arcs, f.side);
    if (vMin <= 0) continue; // over the street's centre line: no front to measure from

    // the smallest residential area the house stands in, where two overlap: by its size, not the data's order
    let land: (typeof residential)[number] | undefined;
    for (const a of residential)
      if (
        pointInPolygon(a.p, f.x, f.z) &&
        (!land || a.areaM2 < land.areaM2 || (a.areaM2 === land.areaM2 && byCorner(a, land) < 0))
      )
        land = a;
    // the property line, or the house's front wall where it stands on it
    const vLine = Math.min(inp.frontEdgeM(f.ri, f.side), vMin);
    // what can stop this plot's edges, gathered once: within its furthest reach of the house's middle
    const reachM = MAX_DEPTH_M + SIDE_REACH_M + Math.hypot(sMax - sMin, vMax - vMin);
    const reachBox: Bounds = { x0: f.x - reachM, x1: f.x + reachM, z0: f.z - reachM, z1: f.z + reachM };
    const near = (b: Bounds) => b.x0 < reachBox.x1 && b.x1 > reachBox.x0 && b.z0 < reachBox.z1 && b.z1 > reachBox.z0;
    const claims: (Bounds & { p: number[] })[] = [];
    claimantCells.near(reachBox, i => {
      if (claimants[i].p !== f.outline && near(claimants[i])) claims.push(claimants[i]);
    });
    const lots = parking.filter(near);
    // road segments as ax, az, bx, bz and how far off the plot keeps (m): the rest of its own street as far as its
    // front edge, so the inside of a bend doesn't reach the street's other leg
    const keepOff: number[] = [];
    segmentCells.near(reachBox, k => {
      // the plot's own stretch of street: its edges are as far from it as the front edge by construction
      // (a street left out of the segments has none of its own to skip)
      if (firstSegment[f.ri] >= 0 && k >= firstSegment[f.ri] + first && k < firstSegment[f.ri] + last) return;
      const i = k * 5;
      const ri = segments[i + 4];
      const keepM = ri === f.ri ? vLine - 1e-6 : ROAD_WIDTH_M[roads.lines[ri].c] / 2 + ROAD_CLEARANCE_M;
      keepOff.push(segments[i], segments[i + 1], segments[i + 2], segments[i + 3], keepM);
    });
    // the point is nearer this house than any other building
    const owned = (p: Pt) => {
      const own = outlineDistance(f.outline, p.x, p.z);
      for (const c of claims) {
        // nearer than its bounding box can be: skipped without the square root, as most are
        const dx = Math.max(c.x0 - p.x, 0, p.x - c.x1);
        const dz = Math.max(c.z0 - p.z, 0, p.z - c.z1);
        if (dx * dx + dz * dz < own * own && outlineDistance(c.p, p.x, p.z) < own) return false;
      }
      return true;
    };
    // the straight piece of edge from a to b crosses no road, lot, water or residential edge
    const pieceFree = (a: Pt, b: Pt) => {
      if (inp.inWater) {
        const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / WATER_STEP_M));
        for (let k = 0; k <= n; k++)
          if (inp.inWater(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n)) return false;
      }
      if (land && (!pointInPolygon(land.p, a.x, a.z) || crossesOutline(land.p, a, b))) return false;
      for (const l of lots) if (pointInPolygon(l.p, a.x, a.z) || crossesOutline(l.p, a, b)) return false;
      for (let i = 0; i < keepOff.length; i += 5) {
        const k = keepOff[i + 4];
        if (Math.min(a.x, b.x) - k > Math.max(keepOff[i], keepOff[i + 2])) continue;
        if (Math.max(a.x, b.x) + k < Math.min(keepOff[i], keepOff[i + 2])) continue;
        if (Math.min(a.z, b.z) - k > Math.max(keepOff[i + 1], keepOff[i + 3])) continue;
        if (Math.max(a.z, b.z) + k < Math.min(keepOff[i + 1], keepOff[i + 3])) continue;
        if (segmentsDistance(a, b, keepOff[i], keepOff[i + 1], keepOff[i + 2], keepOff[i + 3]) < k) return false;
      }
      return true;
    };
    // the edge through the points at (s, v) from (s0, v0) to (s1, v1), at most EDGE_POINT_M apart, is free: every point
    // owned, every piece between them free; written into two scratch points, as this runs some 50 000 times
    const edgeFree = (s0: number, v0: number, s1: number, v1: number) => {
      const n = Math.max(1, Math.ceil((Math.abs(s1 - s0) + Math.abs(v1 - v0)) / EDGE_POINT_M));
      for (let k = 0; k <= n; k++) {
        const p = offsetPoint(
          line,
          arcs,
          s0 + ((s1 - s0) * k) / n,
          (v0 + ((v1 - v0) * k) / n) * f.side,
          k % 2 ? _b : _a,
        );
        if (!owned(p) || (k > 0 && !pieceFree(k % 2 ? _a : _b, p))) return false;
      }
      return true;
    };
    // an edge from (s0, v) to (s1, v) that has moved out from v = from is free, and so is the ground it swept over:
    // the swept band's two ends are tested too, so a road or path running along the edge can't fall between two steps
    const rowFree = (s0: number, s1: number, v: number, from: number) =>
      edgeFree(s0, v, s1, v) && edgeFree(s0, from, s0, v) && edgeFree(s1, from, s1, v);
    const columnFree = (s: number, from: number, v0: number, v1: number) =>
      edgeFree(s, v0, s, v1) && edgeFree(from, v0, s, v0) && edgeFree(from, v1, s, v1);
    // the front edge comes forward from the house to the property line, or stops behind a path along the street
    const vFront = vMin - reach(vMin - vLine, m => rowFree(sMin, sMax, vMin - m, vMin));
    const sLeft = sMin - reach(SIDE_REACH_M, m => columnFree(sMin - m, sMin, vFront, vMax));
    const sRight = sMax + reach(SIDE_REACH_M, m => columnFree(sMax + m, sMax, vFront, vMax));
    // the front edge again, now across the whole width: its corners may reach a bend's other leg
    const vFrontWide = vMin - reach(vMin - vFront, m => rowFree(sLeft, sRight, vMin - m, vMin));
    const depthM = Math.max(0, vFrontWide + MAX_DEPTH_M - vMax);
    const vBack = vMax + reach(depthM, m => rowFree(sLeft, sRight, vMax + m, vMax));
    // the sides are straight from the front edge to the back, but a line of one s bends where the direction out turns
    // with depth (offsetPoint), so near a bend a corner of the house can lie past a side: move it out until none does.
    // The ground it moves over isn't tested again: a plot keeps its whole house, as it never shrinks below it, even
    // where that takes it past the halfway line to a neighbour (on the real map by up to about 1 m)
    const inside = toWorld((sMin + sMax) / 2, (vMin + vMax) / 2);
    const sideHolds = (s: number) => {
      const a = toWorld(s, vFrontWide);
      const b = toWorld(s, vBack);
      const lengthM = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      // signed distance from the side's line (m), > 0 on the side the plot's middle is on
      const want = Math.sign(turnOf(a.x, a.z, b.x, b.z, inside.x, inside.z));
      for (let i = 0; i < f.outline.length; i += 2)
        if ((want * turnOf(a.x, a.z, b.x, b.z, f.outline[i], f.outline[i + 1])) / lengthM < -SIDE_HOLD_TOLERANCE_M)
          return false;
      return true;
    };
    const sLeftHeld = sLeft - reachOut(m => sideHolds(sLeft - m));
    const sRightHeld = sRight + reachOut(m => sideHolds(sRight + m));

    // the front and back edges follow the street's bends
    const along = samples(sLeftHeld, sRightHeld, EDGE_POINT_M);
    const outline: number[] = [];
    for (const s of along) {
      const { x, z } = toWorld(s, vFrontWide);
      outline.push(x, z);
    }
    for (let i = along.length - 1; i >= 0; i--) {
      const { x, z } = toWorld(along[i], vBack);
      outline.push(x, z);
    }
    // the sheds and garages that joined this plot, in street coordinates: a driveway leads to one beside the house
    const garages: (Span & { p: readonly number[] })[] = [];
    const plotBox = polygonBounds(outline);
    for (const g of shedFootprints) {
      if (g.x1 < plotBox.x0 || g.x0 > plotBox.x1 || g.z1 < plotBox.z0 || g.z0 > plotBox.z1) continue;
      const span = spanOf(g.p, line, arcs, f.side);
      const [s, v] = [(span.s0 + span.s1) / 2, (span.v0 + span.v1) / 2];
      if (s > sLeft && s < sRight && v > vFrontWide && v < vBack) garages.push({ ...span, p: g.p });
    }
    // every building a generated driveway could run into: the house, its neighbours, and sheds and garages anywhere;
    // none to gather where the house has a mapped one
    const obstacles: (Bounds & { p: readonly number[] })[] = [
      { ...polygonBounds(f.outline as number[]), p: f.outline },
    ];
    if (f.drivewayRi === undefined)
      footprintCells.near(reachBox, i => {
        if (footprints[i].p !== f.outline && near(footprints[i])) obstacles.push(footprints[i]);
      });
    const { full, track } = driveway(f, inp, toWorld, { sMin, sMax, vMin, vMax, sLeft, sRight }, garages, obstacles, {
      pieces: piecesByName.get(data.r[f.ri].n ?? '') ?? [f.ri],
      ...streetSegments,
      buildingsNear: (box, visit) => footprintCells.near(box, i => visit(footprints[i])),
    });
    const plot: Plot = { key: f.key, ri: f.ri, side: f.side, outline, house: f.outline, driveway: full };
    plots.push(plot);
    tracksLater.push({ plot, track });
  }
  // a mapped driveway to a garage is the driveway of the plot the garage stands on, or beside
  // by key, and ties between plots broken by theirs, so the data's order picks nothing
  const garageFronts = fronts.filter(f => sheds.has(f.outline) && f.drivewayRi !== undefined);
  for (const f of garageFronts.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))) {
    if (f.drivewayRi === undefined) continue;
    let nearest: Plot | null = null;
    let nearestM = OUTBUILDING_REACH_M;
    for (const p of plots) {
      const d = outlineDistance(p.outline, f.x, f.z);
      if (d < nearestM || (d === nearestM && nearest !== null && p.key < nearest.key)) [nearest, nearestM] = [p, d];
    }
    // the nearest plot is the garage's; one that already has a mapped driveway keeps it
    if (nearest && nearest.driveway?.source !== DrivewaySource.MAPPED)
      nearest.driveway = mappedDriveway(f.drivewayRi, f.ri, inp);
  }
  // a house that shares the longer driveway keeps sharing it rather than getting a track of its own
  const sharing = new Set(shareDriveways(plots));
  // the tracks last, by key, so the data's order picks nothing: each keeps off the driveways laid before it, or joins one
  const laid = plots.flatMap(p => (p.driveway ? [p.driveway] : []));
  for (const { plot, track } of tracksLater.sort((a, b) =>
    a.plot.key < b.plot.key ? -1 : a.plot.key > b.plot.key ? 1 : 0,
  )) {
    if (plot.driveway || sharing.has(plot)) continue;
    plot.driveway = track(laid);
    if (plot.driveway) laid.push(plot.driveway);
  }
  return plots;
}

/**
 * Where two generated driveways overlap, as when a house's runs beside it on the side the house behind it also takes,
 * the shorter is dropped and the house shares the longer, which runs past it: two strips in one place flicker. The
 * longest first, a tie by key, so the data's order picks nothing. Tracks come after, round what is kept. Returns the
 * plots whose driveway was dropped.
 */
function shareDriveways(plots: Plot[]) {
  // only full driveways reach here, each in one piece
  const lengthOf = (d: Driveway) => Math.hypot(d.p[2] - d.p[0], d.p[3] - d.p[1]);
  const generated = plots
    .filter(p => p.driveway?.source === DrivewaySource.INFERRED)
    .map(p => ({ plot: p, d: p.driveway as Driveway }))
    .sort((a, b) => lengthOf(b.d) - lengthOf(a.d) || (a.plot.key < b.plot.key ? -1 : a.plot.key > b.plot.key ? 1 : 0));
  const kept: (Bounds & { p: number[] })[] = [];
  const dropped: Plot[] = [];
  for (const { plot, d } of generated) {
    const [a, b] = [
      { x: d.p[0], z: d.p[1] },
      { x: d.p[2], z: d.p[3] },
    ];
    const box = polygonBounds(d.p);
    const r = d.widthM / 2;
    const overlaps = kept.some(
      k =>
        k.x0 < box.x1 + r &&
        k.x1 > box.x0 - r &&
        k.z0 < box.z1 + r &&
        k.z1 > box.z0 - r &&
        stripHits(k.p, a, b, d.widthM),
    );
    const outline = stripOutline(a, b, d.widthM);
    if (overlaps) {
      plot.driveway = null;
      dropped.push(plot);
    } else kept.push({ ...polygonBounds(outline), p: outline });
  }
  return dropped;
}

/** Whether (x, z) is on driveway `d`'s strip. */
function onStrip(d: Driveway, x: number, z: number) {
  for (let i = 2; i < d.p.length; i += 2)
    if (segmentDistance(x, z, d.p[i - 2], d.p[i - 1], d.p[i], d.p[i + 1]) < d.widthM / 2) return true;
  return false;
}

/** The nearest point of driveway `d`'s edge to b, square to the piece it's on, and how far it is from b. */
function drivewayEdge(d: Driveway, b: Pt): Pt & { d: number } {
  let best = { x: b.x, z: b.z, d: Infinity };
  const half = d.widthM / 2;
  for (let i = 2; i < d.p.length; i += 2) {
    const [ax, az, bx, bz] = [d.p[i - 2], d.p[i - 1], d.p[i], d.p[i + 1]];
    const gap = segmentDistance(b.x, b.z, ax, az, bx, bz) - half;
    if (gap >= best.d) continue;
    const t = segmentParam(b.x, b.z, ax, az, bx, bz);
    const length = Math.hypot(bx - ax, bz - az) || 1;
    const side = Math.sign((bx - ax) * (b.z - az) - (bz - az) * (b.x - ax)) || 1;
    best = {
      x: ax + (bx - ax) * t + ((az - bz) / length) * side * half,
      z: az + (bz - az) * t + ((bx - ax) / length) * side * half,
      d: gap,
    };
  }
  return best;
}

/** Mapped driveway ri, from the end nearer street `streetRi`. */
function mappedDriveway(ri: number, streetRi: number, { data, roads }: Pick<PlotInputs, 'data' | 'roads'>): Driveway {
  const { p } = roads.lines[ri];
  const street = roads.lines[streetRi].p;
  const fromStreet = project(street, ...p[0]).d <= project(street, ...p[p.length - 1]).d;
  return {
    p: (fromStreet ? p : [...p].reverse()).flat(),
    widthM: data.r[ri].w ?? DRIVEWAY_WIDTH_M,
    source: DrivewaySource.MAPPED,
  };
}

/** Which candidates a pass over a house's driveway takes: those near a junction, and gravel tracks past a street's end. */
interface Pass {
  clearOfJunctions: boolean;
  tracks: boolean;
}

/** A footprint's extent in a plot's street coordinates (m): along the street, and out from its centre line. */
interface Span {
  s0: number;
  s1: number;
  v0: number;
  v1: number;
}

/** a driveway's strip is tested against buildings this far in from its sides and ends (m), so one that only touches a
 * wall, such as the garage door it leads to, isn't counted as running into it */
const STRIP_MARGIN_M = 0.1;

/** The corners of the strip `widthM` wide along a–b, `insetM` in from its sides and ends. */
function stripCorners(a: Pt, b: Pt, widthM: number, insetM = 0): Pt[] {
  const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const [ux, uz] = [(b.x - a.x) / length, (b.z - a.z) / length];
  const half = widthM / 2 - insetM;
  const m = insetM;
  return [
    { x: a.x + ux * m - uz * half, z: a.z + uz * m + ux * half },
    { x: b.x - ux * m - uz * half, z: b.z - uz * m + ux * half },
    { x: b.x - ux * m + uz * half, z: b.z - uz * m - ux * half },
    { x: a.x + ux * m + uz * half, z: a.z + uz * m - ux * half },
  ];
}

/** The outline of the strip `widthM` wide along a–b, flat [x, z, ...]. */
function stripOutline(a: Pt, b: Pt, widthM: number) {
  return stripCorners(a, b, widthM).flatMap(c => [c.x, c.z]);
}

/** True when the strip `widthM` wide along a–b, less STRIP_MARGIN_M all round, overlaps the polygon, flat [x, z, ...]. */
function stripHits(p: readonly number[], a: Pt, b: Pt, widthM: number) {
  const corners = stripCorners(a, b, widthM, STRIP_MARGIN_M);
  const quad = corners.flatMap(c => [c.x, c.z]);
  for (let i = 0; i < p.length; i += 2) if (pointInPolygon(quad, p[i], p[i + 1])) return true;
  return corners.some((c, i) => pointInPolygon(p as number[], c.x, c.z) || crossesOutline(p, c, corners[(i + 1) % 4]));
}

/**
 * The house's mapped driveway; else the first of these that runs through no building: to the front of a garage beside
 * the house (one a car fits in), the nearest the street first; along the side of the house with more room, then the
 * other; straight to its front. None when every one is blocked, such as for a house behind another. Past a street's
 * end, where none of those fits from the street's edge, `track` lays a narrow gravel track instead, once every
 * driveway is laid: round them, or onto one.
 */
function driveway(
  f: HouseFront,
  { data, roads }: PlotInputs,
  toWorld: (s: number, v: number) => { x: number; z: number },
  { sMin, sMax, vMin, vMax, sLeft, sRight }: Record<'sMin' | 'sMax' | 'vMin' | 'vMax' | 'sLeft' | 'sRight', number>,
  garages: readonly (Span & { p: readonly number[] })[],
  obstacles: readonly (Bounds & { p: readonly number[] })[],
  // the pieces of its street, by road index (its own among them), every road segment that can stop a plot, as ax, az,
  // bx, bz, road index, with their cells, and every building within a box, for a track, which can reach past `obstacles`
  {
    pieces,
    segments,
    cells,
    buildingsNear,
  }: {
    pieces: readonly number[];
    segments: readonly number[];
    cells: Cells;
    buildingsNear(box: Bounds, visit: (b: Bounds & { p: readonly number[] }) => void): void;
  },
): { full: Driveway | null; track: (laid: readonly Driveway[]) => Driveway | null } {
  if (f.drivewayRi !== undefined)
    return { full: mappedDriveway(f.drivewayRi, f.ri, { data, roads }), track: () => null };
  // the driveways laid before this house's track, which it keeps off or joins
  let laid: readonly Driveway[] = [];
  const vStartM = ROAD_WIDTH_M[roads.lines[f.ri].c] / 2;
  // the street as mapped, every piece of it by name: past the end of the piece the house fronts, carried on straight,
  // it may bend away, and a driveway there starts at its nearest edge instead: square to the piece, as its ribbon
  // ends square at a dead end
  const streetPieces = pieces.includes(f.ri) ? pieces : [...pieces, f.ri];
  // the nearest point of roads `ris`' edges to b, how far it is, and the road it is on
  const nearestEdge = (b: Pt, ris: readonly number[] = streetPieces): Pt & { d: number; ri: number } => {
    let best = { x: b.x, z: b.z, nx: 0, nz: 0, d: Infinity, ri: f.ri };
    for (const ri of ris) {
      const { p, c } = roads.lines[ri];
      const half = ROAD_WIDTH_M[c] / 2;
      for (let i = 1; i < p.length; i++) {
        const [ax, az, bx, bz] = [p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]];
        const d = segmentDistance(b.x, b.z, ax, az, bx, bz) - half;
        if (d >= best.d) continue;
        const t = segmentParam(b.x, b.z, ax, az, bx, bz);
        const length = Math.hypot(bx - ax, bz - az) || 1;
        // out from the centre line at right angles, on the house's side
        const side = Math.sign((bx - ax) * (b.z - az) - (bz - az) * (b.x - ax)) || 1;
        const [nx, nz] = [((az - bz) / length) * side * half, ((bx - ax) / length) * side * half];
        best = { x: ax + (bx - ax) * t, z: az + (bz - az) * t, nx, nz, d, ri };
      }
    }
    return { x: best.x + best.nx, z: best.z + best.nz, d: best.d, ri: best.ri };
  };
  // what a driveway or track that starts on road `ri` says of it: nothing on the plot's own piece, else that road
  const startsOn = (ri: number): Partial<Driveway> => (ri === f.ri ? {} : { fromRi: ri });
  // whether a start is within reach of another street, which a driveway keeps it clear of
  const reachM = WIDEST_ROAD_M / 2 + DRIVEWAY_WIDTH_M / 2 + JUNCTION_CLEAR_M;
  const atJunction = (a: Pt) => {
    let near = false;
    cells.near({ x0: a.x - reachM, x1: a.x + reachM, z0: a.z - reachM, z1: a.z + reachM }, k => {
      const ri = segments[k * 5 + 4];
      const { c } = roads.lines[ri];
      if (near || c > RoadClass.STREET || streetPieces.includes(ri)) return;
      const [ax, az, bx, bz] = [segments[k * 5], segments[k * 5 + 1], segments[k * 5 + 2], segments[k * 5 + 3]];
      near = segmentDistance(a.x, a.z, ax, az, bx, bz) < ROAD_WIDTH_M[c] / 2 + DRIVEWAY_WIDTH_M / 2 + JUNCTION_CLEAR_M;
    });
    return near;
  };
  const offStreet = (a: Pt) => project(roads.lines[f.ri].p, a.x, a.z).d > vStartM + OFF_STREET_M;
  // whether the strip along a–b, a driveway's or a track's, runs through no building but `to`
  const clear = (a: Pt, b: Pt, to?: readonly number[], isTrack = false) => {
    const widthM = isTrack ? TRACK_WIDTH_M : DRIVEWAY_WIDTH_M;
    const r = widthM / 2;
    const [x0, x1, z0, z1] = [
      Math.min(a.x, b.x) - r,
      Math.max(a.x, b.x) + r,
      Math.min(a.z, b.z) - r,
      Math.max(a.z, b.z) + r,
    ];
    const hit = (o: Bounds & { p: readonly number[] }) =>
      o.p !== to && o.x1 > x0 && o.x0 < x1 && o.z1 > z0 && o.z0 < z1 && stripHits(o.p, a, b, widthM);
    if (!isTrack) return !obstacles.some(hit);
    // a track reaches further than the buildings gathered for the plot; and it can come to the garage it leads to at an
    // angle, where its end's corner would run into it, so that counts too, less STRIP_MARGIN_M, as a square end does
    let blocked = false;
    buildingsNear({ x0, x1, z0, z1 }, o => {
      blocked ||= o.x1 > x0 && o.x0 < x1 && o.z1 > z0 && o.z0 < z1 && stripHits(o.p, a, b, widthM);
    });
    // and the driveways laid, which it may start on, by their edge, but not run along or across
    for (const d of laid) {
      const near = polygonBounds(d.p);
      const reachM = d.widthM / 2;
      if (near.x0 - reachM > x1 || near.x1 + reachM < x0 || near.z0 - reachM > z1 || near.z1 + reachM < z0) continue;
      for (let i = 2; i < d.p.length && !blocked; i += 2) {
        const outline = stripOutline({ x: d.p[i - 2], z: d.p[i - 1] }, { x: d.p[i], z: d.p[i + 1] }, d.widthM);
        const o = { ...polygonBounds(outline), p: outline };
        blocked = o.x1 > x0 && o.x0 < x1 && o.z1 > z0 && o.z0 < z1 && stripHits(o.p, a, b, widthM);
      }
    }
    return !blocked;
  };
  const generated = (...points: Pt[]): Driveway => ({
    p: points.flatMap(q => [q.x, q.z]),
    widthM: DRIVEWAY_WIDTH_M,
    source: DrivewaySource.INFERRED,
  });
  // a candidate from the carriageway's edge at s to vEnd out, when long enough and clear of every building but `to`,
  // and, when `clearOfJunctions`, with its start clear of other streets. Past the street's end it starts at the
  // street's edge as mapped, straight to vEnd where that is clear; else, when `tracks`, it is a narrow gravel track:
  // straight from the nearest road, path or laid driveway it reaches clear, or on along where the street would run,
  // and then in
  const route = (
    s: number,
    vEnd: number,
    { clearOfJunctions, tracks }: Pass,
    to?: readonly number[],
  ): Driveway | null => {
    if (vEnd - vStartM < MIN_DRIVEWAY_M) return null;
    const b = toWorld(s, vEnd);
    const onLine = toWorld(s, vStartM);
    if (!offStreet(onLine)) {
      if (tracks || (clearOfJunctions && atJunction(onLine))) return null;
      return clear(onLine, b, to) ? generated(onLine, b) : null;
    }
    const a = nearestEdge(b);
    if (clearOfJunctions && atJunction(a)) return null;
    if (!tracks)
      return Math.hypot(b.x - a.x, b.z - a.z) >= MIN_DRIVEWAY_M && clear(a, b, to)
        ? { ...generated(a, b), ...startsOn(a.ri) }
        : null;
    const track = (...points: Pt[]): Driveway => ({ ...generated(...points), widthM: TRACK_WIDTH_M, isTrack: true });
    // straight from the nearest road or path it reaches clear, an old track among them, which it joins rather than
    // running beside; else round the street's line
    const box = { x0: b.x - TRACK_REACH_M, x1: b.x + TRACK_REACH_M, z0: b.z - TRACK_REACH_M, z1: b.z + TRACK_REACH_M };
    const reached = new Set<number>(streetPieces);
    cells.near(box, k => {
      reached.add(segments[k * 5 + 4]);
    });
    const starts: (Pt & { d: number; from: Partial<Driveway> })[] = [
      ...[...reached].map(ri => ({ ...nearestEdge(b, [ri]), from: startsOn(ri) })),
      ...laid.map(d => ({ ...drivewayEdge(d, b), from: { joinsDriveway: true as const } })),
    ]
      .filter(e => e.d < TRACK_REACH_M && e.d >= MIN_DRIVEWAY_M)
      .sort((e, g) => e.d - g.d || e.x - g.x || e.z - g.z);
    for (const e of starts) if (clear(e, b, to, true)) return { ...track(e, b), ...e.from };
    // round: from the street's edge, or from a driveway laid across the way, on to where the street would run, then in
    if (!clear(onLine, b, to, true)) return null;
    const candidates: (Pt & { d: number; from: Partial<Driveway> })[] = [
      { ...a, d: Math.hypot(onLine.x - a.x, onLine.z - a.z), from: startsOn(a.ri) },
      ...laid.map(d => ({ ...drivewayEdge(d, onLine), from: { joinsDriveway: true as const } })),
    ];
    // and where the street's line leaves a driveway laid on it, such as another track round the same way, which it
    // carries on from
    const lineM = Math.hypot(onLine.x - a.x, onLine.z - a.z);
    const line = polygonBounds([a.x, a.z, onLine.x, onLine.z]);
    const onLineLaid = laid.filter(d => {
      const box = polygonBounds(d.p);
      const r = d.widthM / 2;
      return box.x0 - r < line.x1 && box.x1 + r > line.x0 && box.z0 - r < line.z1 && box.z1 + r > line.z0;
    });
    for (let m = JOIN_STEP_M; onLineLaid.length && m < lineM; m += JOIN_STEP_M) {
      const [x, z] = [onLine.x + ((a.x - onLine.x) * m) / lineM, onLine.z + ((a.z - onLine.z) * m) / lineM];
      if (!onLineLaid.some(d => onStrip(d, x, z))) continue;
      // its edge, between the last step off it and this one, to a micrometre
      let [offM, onM] = [m - JOIN_STEP_M, m];
      while (onM - offM > 1e-6) {
        const mid = (offM + onM) / 2;
        const [mx, mz] = [onLine.x + ((a.x - onLine.x) * mid) / lineM, onLine.z + ((a.z - onLine.z) * mid) / lineM];
        if (onLineLaid.some(d => onStrip(d, mx, mz))) onM = mid;
        else offM = mid;
      }
      const [bx, bz] = [onLine.x + ((a.x - onLine.x) * offM) / lineM, onLine.z + ((a.z - onLine.z) * offM) / lineM];
      candidates.push({ x: bx, z: bz, d: offM, from: { joinsDriveway: true } });
      break;
    }
    const bendStarts = candidates
      // the street's edge however far along its line the bend is; a laid driveway within TRACK_REACH_M of the bend
      .filter(e => e.d >= MIN_DRIVEWAY_M && e.d <= Math.max(TRACK_REACH_M, lineM))
      .sort((e, g) => e.d - g.d || e.x - g.x || e.z - g.z);
    for (const e of bendStarts) if (clear(e, onLine, to, true)) return { ...track(e, onLine, b), ...e.from };
    return null;
  };
  // the candidates clear of junctions first, and only where none is, the first near one: a corner house keeps one;
  // and a track only where no driveway fits, once the others are laid
  return {
    full: pick({ clearOfJunctions: true, tracks: false }) ?? pick({ clearOfJunctions: false, tracks: false }),
    track: before => {
      laid = before;
      return pick({ clearOfJunctions: true, tracks: true }) ?? pick({ clearOfJunctions: false, tracks: true });
    },
  };

  function pick(pass: Pass): Driveway | null {
    // beside the house: clear of its sides, so the driveway doesn't run into its corner
    const beside = garages
      .filter(g => g.s1 - g.s0 >= GARAGE_MIN_WIDTH_M && g.v1 - g.v0 >= GARAGE_MIN_DEPTH_M)
      .filter(g => g.s1 <= sMin - DRIVEWAY_WIDTH_M / 2 || g.s0 >= sMax + DRIVEWAY_WIDTH_M / 2)
      // the nearest the street; a tie by where each stands, so the data's order picks nothing
      .sort((a, b) => a.v0 - b.v0 || a.s0 - b.s0 || a.v1 - b.v1 || a.s1 - b.s1);
    for (const g of beside) {
      const found = route((g.s0 + g.s1) / 2, g.v0, pass, g.p);
      if (found) return found;
    }
    const needM = DRIVEWAY_WIDTH_M + DRIVEWAY_WALL_GAP_M;
    // the room beside the house is the ground the sides grew over, which was tested, not what moving a side out added
    const leftM = sMin - sLeft;
    const rightM = sRight - sMax;
    const toRight = rightM > leftM || (rightM === leftM && hash01(f.key, 'driveway') < 0.5);
    const offsetM = DRIVEWAY_WALL_GAP_M + DRIVEWAY_WIDTH_M / 2;
    const sides = [
      { roomM: rightM, s: sMax + offsetM },
      { roomM: leftM, s: sMin - offsetM },
    ];
    if (!toRight) sides.reverse();
    for (const { roomM, s } of sides) {
      const found = roomM >= needM ? route(s, (vMin + vMax) / 2, pass) : null;
      if (found) return found;
    }
    return route((sMin + sMax) / 2, vMin, pass);
  }
}
