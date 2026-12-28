import { type OneWay, ROAD_WIDTH_M, RoadClass, Surface, surfaceOf, type WorldData } from './data';
import type { Heightfield } from './heightfield';
import { segmentDistance } from './polygon';

export type Point = [x: number, z: number];

export interface RoadLine {
  p: Point[];
  c: RoadClass;
  n: string;
  /** surface=*, when mapped: read it through surfaceOf (#399) */
  sf?: Surface;
  /** one-way for vehicles, walkers go both ways; absent when vehicles do too */
  ow?: OneWay;
  /** drawn as laid ground, not as a ribbon (Road.laid) */
  laid?: true;
}

export interface NearestRoad {
  /** distance to the road's edge (m), negative when on it */
  d: number;
  /** index into `lines`, -1 when no road is near */
  ri: number;
}

/** side of a lookup cell (m) */
export const ROAD_CELL_M = 50;
/** how far past a segment's bounding box it is still filed in a cell (m) */
const CELL_MARGIN_M = 14;

/** how high the primary road's ribbon sits above the terrain (m) */
const ROAD_LIFT_M = 0.25;
/** how much lower each smaller class's ribbon sits than the one above it (m) */
const ROAD_LIFT_STEP_M = 0.03;

/** Height of each road class's ribbon above the terrain (m); groundAt puts people and cars on top of it. */
export const roadLiftM = (c: RoadClass) => ROAD_LIFT_M - c * ROAD_LIFT_STEP_M;

/**
 * how soft each surface is: the softer of two roads that meet sits lower, so the harder one draws on top, and fades in
 * from the harder one's colour (RoadRibbons); equal ones don't fade. The ground texture paints in the same order
 */
export const SOFTNESS: Readonly<Record<Surface, number>> = {
  [Surface.UNKNOWN]: 0,
  [Surface.ASPHALT]: 0,
  [Surface.CONCRETE]: 0,
  [Surface.PAVING]: 1,
  [Surface.SETTS]: 1,
  [Surface.GRAVEL]: 2,
  [Surface.UNPAVED]: 3,
  [Surface.GRASS]: 3,
};
/**
 * each step of SOFTNESS lowers a ribbon this far below its class's lift (m): roads of one class share a mesh and a
 * polygon offset, so without it two surfaces meeting at a node fight where their ends overlap. 3 steps stay under the
 * 3 cm between classes, so a bigger class still draws on top
 */
const SURFACE_LIFT_STEP_M = 0.006;

/**
 * Height of a road's ribbon above the terrain (m): its class's lift, less a little for a softer surface. Everything that
 * meets the ribbon (the streetscape, groundAt) uses it, so they stay level with it
 */
export const ribbonLiftM = (road: Pick<RoadLine, 'c' | 'sf'>) =>
  roadLiftM(road.c) - SOFTNESS[surfaceOf(road)] * SURFACE_LIFT_STEP_M;

/** Key of a junction: road vertices within half a metre of each other share one. */
export const nodeKey = (p: Point) => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2);

const cellKey = (gx: number, gz: number) => gx + ',' + gz;

/** The road network, a lookup grid over it and the junction graph that traffic drives. */
export class RoadNetwork {
  readonly lines: RoadLine[];
  /** each cell lists the segments near it, five numbers a segment: ax, az, bx, bz, road index; by cellKey */
  private readonly grid = new Map<string, number[]>();
  /** junctions as [road, vertex, road, vertex, ...], by nodeKey */
  readonly junctions = new Map<string, number[]>();
  /** indices of the roads traffic drives on: streets and bigger */
  readonly driveable: number[] = [];
  private readonly heightfield: Pick<Heightfield, 'heightAt'>;
  private readonly near: NearestRoad = { d: 1e9, ri: -1 };
  private readonly bridges: { deckAt(x: number, z: number): number | null } | null;

  /** with `bridges`, a deck is the ground within its footprint (#238): there is nothing under a bridge to stand on */
  constructor(
    data: WorldData,
    heightfield: Pick<Heightfield, 'heightAt'>,
    bridges: { deckAt(x: number, z: number): number | null } | null = null,
  ) {
    this.heightfield = heightfield;
    this.bridges = bridges;
    this.lines = data.r.map(r => {
      const p: Point[] = [];
      for (let i = 0; i < r.p.length; i += 2) p.push([r.p[i], r.p[i + 1]]);
      const line: RoadLine = { p, c: r.c, n: r.n };
      if (r.sf) line.sf = r.sf;
      if (r.ow) line.ow = r.ow;
      if (r.laid) line.laid = true;
      return line;
    });

    this.lines.forEach((r, ri) => {
      for (let i = 1; i < r.p.length; i++) {
        const a = r.p[i - 1];
        const b = r.p[i];
        const x0 = Math.floor((Math.min(a[0], b[0]) - CELL_MARGIN_M) / ROAD_CELL_M);
        const x1 = Math.floor((Math.max(a[0], b[0]) + CELL_MARGIN_M) / ROAD_CELL_M);
        const z0 = Math.floor((Math.min(a[1], b[1]) - CELL_MARGIN_M) / ROAD_CELL_M);
        const z1 = Math.floor((Math.max(a[1], b[1]) + CELL_MARGIN_M) / ROAD_CELL_M);
        for (let x = x0; x <= x1; x++) {
          for (let z = z0; z <= z1; z++) {
            const k = cellKey(x, z);
            let list = this.grid.get(k);
            if (!list) {
              list = [];
              this.grid.set(k, list);
            }
            list.push(a[0], a[1], b[0], b[1], ri);
          }
        }
      }
    });

    this.lines.forEach((r, ri) => {
      if (r.c > RoadClass.STREET || r.p.length < 2) return;
      this.driveable.push(ri);
      r.p.forEach((p, vi) => {
        const k = nodeKey(p);
        let list = this.junctions.get(k);
        if (!list) {
          list = [];
          this.junctions.set(k, list);
        }
        list.push(ri, vi);
      });
    });
  }

  /**
   * The segments filed in lookup cell (gx, gz), the cell from gx·ROAD_CELL_M east and gz·ROAD_CELL_M south: five
   * numbers a segment, ax, az, bx, bz and road index. Undefined where no segment is near.
   */
  cellAt(gx: number, gz: number): readonly number[] | undefined {
    return this.grid.get(cellKey(gx, gz));
  }

  /** The segments filed in the lookup cell that (x, z) is in, as cellAt gives them. */
  segmentsAt(x: number, z: number) {
    return this.cellAt(Math.floor(x / ROAD_CELL_M), Math.floor(z / ROAD_CELL_M));
  }

  /** Calls `visit` with each lookup cell that lists a segment. */
  forEachCell(visit: (gx: number, gz: number) => void) {
    for (const k of this.grid.keys()) {
      const comma = k.indexOf(',');
      visit(Number(k.slice(0, comma)), Number(k.slice(comma + 1)));
    }
  }

  /** You're on a road within this distance of its line (m): the street sign and the police radio name it. */
  static readonly ON_ROAD_M = 9;

  /**
   * The nearest road within the cell around (x, z), written into `near`. Without one, every call returns the same
   * object: copy what you keep.
   */
  nearestRoad(x: number, z: number, near = this.near) {
    near.d = 1e9;
    near.ri = -1;
    const list = this.segmentsAt(x, z);
    if (list) {
      for (let i = 0; i < list.length; i += 5) {
        const d =
          segmentDistance(x, z, list[i], list[i + 1], list[i + 2], list[i + 3]) -
          ROAD_WIDTH_M[this.lines[list[i + 4]].c] / 2;
        if (d < near.d) {
          near.d = d;
          near.ri = list[i + 4];
        }
      }
    }
    return near;
  }

  /**
   * Calls `visit` with every road segment filed in a lookup cell within `reachM` of (x, z): the segment's ends and its
   * road. A segment filed in several cells can come more than once; fine for nearest and minimum-distance queries.
   */
  forEachSegmentNear(
    x: number,
    z: number,
    reachM: number,
    visit: (ax: number, az: number, bx: number, bz: number, ri: number) => void,
  ) {
    for (let gx = Math.floor((x - reachM) / ROAD_CELL_M); gx <= Math.floor((x + reachM) / ROAD_CELL_M); gx++)
      for (let gz = Math.floor((z - reachM) / ROAD_CELL_M); gz <= Math.floor((z + reachM) / ROAD_CELL_M); gz++) {
        const list = this.cellAt(gx, gz);
        if (list)
          for (let i = 0; i < list.length; i += 5) visit(list[i], list[i + 1], list[i + 2], list[i + 3], list[i + 4]);
      }
  }

  /**
   * What the ground at (x, z) is laid with: the surface of the road it is on (surfaceOf), or, off every road, the open
   * ground, which in Vrigstad is grass.
   */
  surfaceAt(x: number, z: number): Surface {
    const near = this.nearestRoad(x, z);
    return near.ri >= 0 && near.d <= 0 ? surfaceOf(this.lines[near.ri]) : Surface.GRASS;
  }

  /** A bridge deck, or terrain plus the highest road ribbon at (x, z), eased out over the metre past its edge so nothing snaps at the kerb. */
  groundAt(x: number, z: number) {
    const deck = this.bridges?.deckAt(x, z) ?? null;
    if (deck !== null) return deck;
    let lift = 0;
    const list = this.segmentsAt(x, z);
    if (list) {
      for (let i = 0; i < list.length; i += 5) {
        const road = this.lines[list[i + 4]];
        if (road.laid) continue; // no ribbon: the ground laid there has its own height (StreetscapeIndex)
        const d = segmentDistance(x, z, list[i], list[i + 1], list[i + 2], list[i + 3]) - ROAD_WIDTH_M[road.c] / 2;
        if (d < 1) lift = Math.max(lift, ribbonLiftM(road) * Math.min(1, 1 - d));
      }
    }
    return this.heightfield.heightAt(x, z) + lift;
  }
}
