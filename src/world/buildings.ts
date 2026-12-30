import type { Building, WorldData } from './data';
import type { Heightfield } from './heightfield';
import {
  type Bounds,
  crossesOutline,
  pointInPolygon,
  polygonBounds,
  segmentMeetsPolygon,
  segmentParam,
  signedPolygonArea,
} from './polygon';

export interface PointXZ {
  x: number;
  z: number;
}

/** roof rise per metre of the ridge's half width, and the most a roof rises (m) */
export const ROOF_PITCH = 0.7;
const MAX_ROOF_RISE_M = 5;
/** walls start this far below the lowest corner, so no gap shows under them on a slope (m) */
const WALL_FOOT_BELOW_GROUND_M = 1;

export interface RoofParts {
  /** the outline, with a corner added wherever it crosses the ridge */
  ring: PointXZ[];
  /** height of the wall top, which is the roof's edge, at a point on the ring (m) */
  yAt: (v: PointXZ) => number;
  /** height of the roof's plane at any point, also past the walls, where `yAt` stops at the wall top (m) */
  roofY: (v: PointXZ) => number;
  /** the roof's faces: the flat roof, or the two halves either side of the ridge */
  sides: PointXZ[][];
}

/**
 * Walls and roof halves of an outline. A pitched roof (`ridge`, over the bounding rectangle) is cut to the outline,
 * which gets a corner wherever it crosses the ridge.
 */
export function roofParts(outline: PointXZ[], ridge: Building['g'], top: number): RoofParts {
  if (!ridge) return { ring: outline, yAt: () => top, roofY: () => top, sides: [outline] };
  const [ax, az, bx, bz, halfWidth] = ridge;
  const length = Math.hypot(bx - ax, bz - az);
  const nx = (az - bz) / length;
  const nz = (bx - ax) / length;
  const rise = Math.min(halfWidth * ROOF_PITCH, MAX_ROOF_RISE_M);
  const offset = (v: PointXZ) => (v.x - ax) * nx + (v.z - az) * nz;
  // a corner on the ridge line comes out a rounding error off it, which would add a crossing point on top of the corner
  const sideOf = (v: PointXZ) => {
    const o = offset(v);
    return Math.abs(o) < 1e-6 ? 0 : o;
  };
  const roofY = (v: PointXZ) => top + rise * (1 - Math.abs(offset(v)) / halfWidth);
  const yAt = (v: PointXZ) => Math.max(top, roofY(v));
  const ring: PointXZ[] = [];
  const offsets: number[] = [];
  outline.forEach((a, i) => {
    const d = outline[(i + 1) % outline.length];
    const oa = sideOf(a);
    const od = sideOf(d);
    ring.push(a);
    offsets.push(oa);
    if (oa * od < 0) {
      const t = oa / (oa - od);
      ring.push({ x: a.x + (d.x - a.x) * t, z: a.z + (d.z - a.z) * t });
      offsets.push(0);
    }
  });
  const sides = [1, -1].map(s => ring.filter((_, i) => s * offsets[i] >= 0)).filter(side => side.length > 2);
  return { ring, yAt, roofY, sides };
}

/** One building as the meshes need it: its outline on the terrain, wall heights and roof. */
export interface BuildingShape extends RoofParts {
  building: Building;
  /** the footprint's corners, in data order */
  outline: PointXZ[];
  /** lowest and highest ground under the corners (m) */
  lo: number;
  hi: number;
  /** foot and top of the walls (m) */
  base: number;
  top: number;
  /** footprint area (m²) */
  area: number;
  /** +1 when the outline runs clockwise on a north-up map (x east, z south), -1 when counter-clockwise */
  winding: number;
  /** the middle of the footprint's bounds: the chunk it falls in is the building's (world/chunks.ts) */
  centre: PointXZ;
}

/**
 * Calls `visit` once per building, in `data.b` order, so a caller that rolls dice per building rolls them in that order,
 * with the building's index in `data.b`. With `indices`, only those buildings, in the order listed.
 */
export function forEachBuilding(
  data: Pick<WorldData, 'b'>,
  heightfield: Pick<Heightfield, 'heightAt'>,
  visit: (shape: BuildingShape, index: number) => void,
  indices?: readonly number[],
) {
  for (const index of indices ?? data.b.keys()) {
    const building = data.b[index];
    const p = building.p;
    const n = p.length / 2;
    const outline: PointXZ[] = [];
    let lo = 1e9;
    let hi = -1e9;
    let x0 = 1e9;
    let x1 = -1e9;
    let z0 = 1e9;
    let z1 = -1e9;
    for (let i = 0; i < n; i++) {
      const x = p[i * 2];
      const z = p[i * 2 + 1];
      const h = heightfield.heightAt(x, z);
      outline.push({ x, z });
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
    const base = lo - WALL_FOOT_BELOW_GROUND_M;
    const top = hi + building.h;
    const signedArea = signedPolygonArea(p);
    visit(
      {
        building,
        outline,
        lo,
        hi,
        base,
        top,
        area: Math.abs(signedArea),
        winding: Math.sign(signedArea),
        centre: { x: (x0 + x1) / 2, z: (z0 + z1) / 2 },
        ...roofParts(outline, building.g, top),
      },
      index,
    );
  }
}

/**
 * Something on the ground that stops you and is no building, for BuildingIndex.addSolid and the physics world: its
 * outline (flat [x, z, …]) and how tall it stands over the ground (m), which the physics world stands it up to.
 */
export interface StandingSolid {
  p: number[];
  heightM: number;
}

export interface Footprint extends Bounds {
  p: number[];
}

/** storey height, which the window tile is spaced by (m) */
export const STOREY_M = 2.8;
/** the painted window's height and how high its sill is up a storey (m) */
export const WINDOW_H_M = 1.25,
  WINDOW_SILL_M = 0.9;
/** the wall's windows start this far above the highest ground under it, and the eave takes the top of the wall (m) */
const WINDOW_BASE_ABOVE_GROUND_M = 0.2;
export const WALL_EAVE_M = 0.25;
/** how far a gabled roof runs on past the walls, and the depth of the board at its edge (m) */
export const ROOF_OVERHANG_M = 0.35,
  FASCIA_M = 0.15;

/**
 * The ground floor's window tile: it runs from `yb` to `yt` (m, world height) in `rows` whole storeys, stretched to fill the
 * wall. The painted windows, their frames, the lit panes and the shop signs all place themselves by it.
 */
export function groundWindowRows(hi: number, top: number) {
  const yb = hi + WINDOW_BASE_ABOVE_GROUND_M;
  const yt = top - WALL_EAVE_M;
  return { yb, yt, rows: Math.max(1, Math.round((yt - yb) / STOREY_M)) };
}

/** Where the windows of a house's ground floor end (m, world height): a low wall's end lower than a tall one's. */
export function groundWindowTopY(hi: number, top: number): number {
  const { yb, yt, rows } = groundWindowRows(hi, top);
  return yb + (((yt - yb) / rows) * (WINDOW_SILL_M + WINDOW_H_M)) / STOREY_M;
}

/** The window tile's width (m): a 1.0 m window centred in it, so along a wall the windows stand about this far apart. */
export const WINDOW_TILE_M = 3.2;
// a house: no windows on a wall shorter than this, and none closer to a corner; a big building (an apartment block) has
// a regular grid closer to its corners
const HOUSE_WALL_MIN_M = 3,
  HOUSE_CORNER_M = 0.9,
  BLOCK_WALL_MIN_M = 1.6,
  BLOCK_CORNER_M = 0.4;

/**
 * Where a wall `len` metres long gets its windows (#413): `count` tiles `tile` metres wide from `start` metres along it,
 * centred, so the corners are clear; null for a wall too short for one. A short wall gets one window in its middle. The
 * tile keeps within 0.9 to 1.15 of WINDOW_TILE_M, so a window keeps about its size.
 */
export function windowRun(len: number, isBlock: boolean): { count: number; start: number; tile: number } | null {
  if (len < (isBlock ? BLOCK_WALL_MIN_M : HOUSE_WALL_MIN_M)) return null;
  const free = len - 2 * (isBlock ? BLOCK_CORNER_M : HOUSE_CORNER_M),
    count = Math.max(1, Math.round(free / WINDOW_TILE_M)),
    tile = Math.min(Math.max(free / count, 0.9 * WINDOW_TILE_M), 1.15 * WINDOW_TILE_M, len / count);
  return { count, start: (len - count * tile) / 2, tile };
}

/** how high the plinth's top stands over the highest ground under a house (m): a front door's sill */
export const PLINTH_TOP_M = 0.45;
/** a house bigger than this (m²) is an apartment block: plaster colours, no board seams and a block's window grid */
export const TIMBER_MAX_M2 = 450;

/** side of a collision cell (m) */
export const BUILDING_CELL_M = 40;
/** footprints in this range (m²) count as homes and shops: the game gives them lawns and house details */
export const HOUSE_MIN_M2 = 40,
  HOUSE_MAX_M2 = 1500;

/** Building footprints, a grid over them, and collision against them. */
export class BuildingIndex {
  readonly footprints: Footprint[] = [];
  /** each cell lists the indices of the footprints whose bounding box touches it, by cellKey */
  private readonly grid = new Map<string, number[]>();
  private readonly barriers: { collide(o: { x: number; z: number }, r: number): boolean }[] = [];
  /** outlines you collide with that are no buildings (addSolid), and their grid */
  readonly solids: Footprint[] = [];
  private readonly solidGrid = new Map<string, number[]>();
  /** by footprint index, where inside it `collide` lets a circle's centre stand (letThrough): rooms' insides and their doorways */
  private readonly openings: (Openings | undefined)[] = [];
  /** the footprints that have openings, which every collide looks for near the circle while there are any */
  private readonly opened: number[] = [];
  /** where each circle stood after its last collide near a footprint with openings; dropped once it collides away from them */
  private readonly lastNearOpening = new WeakMap<PointXZ, PointXZ>();
  private heldBack = false; // keepToDoorways put the circle back in this collide
  /** `grid` keyed by number (`cellNumber`), for `crossings`, which runs every step; rebuilt once `grid` changes */
  private numberGrid: Map<number, number[]> | null = null;
  /** per footprint, the `crossings` call that last counted it, so one met in two cells counts once */
  private countedAt = new Uint32Array(0);
  private crossingsCall = 0;

  constructor(data: Pick<WorldData, 'b'>) {
    for (const b of data.b) this.addFootprint(b.p);
  }

  /**
   * Adds something else that `collide` pushes out from, without a footprint: a bridge's railings (#238), which
   * people, cats and the streetscape must not take for a house, or Skroten's gate (#688), which moves. Every collide asks it, so it
   * rules out what is far from it first.
   */
  addBarrier(barrier: { collide(o: { x: number; z: number }, r: number): boolean }) {
    this.barriers.push(barrier);
  }

  /** Adds an outline that things collide with; returns its index in `footprints`. */
  addFootprint(p: number[]) {
    this.numberGrid = null;
    return addTo(this.footprints, this.grid, p);
  }

  /**
   * Adds an outline that things collide with but that is no building: a fence, a wall, a heap of scrap. It stays out of `footprints`, so
   * what reads the buildings there (how busy the streets are, where cats sit) doesn't count it.
   */
  addSolid(p: number[]) {
    addTo(this.solids, this.solidGrid, p);
  }

  /**
   * Pushes the circle `o` (radius r, m) out of any footprint it overlaps. True on contact. `over` lets it pass over the
   * footprints it says are under it, such as a house whose roof you walk on (Roofs.under); solids and barriers stop it still.
   */
  collide(o: { x: number; z: number }, r: number, over?: PassesOver) {
    this.heldBack = false;
    const last = this.opened.length ? this.keepToDoorways(o, r) : null;
    let hit = this.heldBack;
    if (pushOut(o, r, this.footprints, this.grid, over, this.openings)) hit = true;
    if (pushOut(o, r, this.solids, this.solidGrid)) hit = true;
    for (const b of this.barriers) if (b.collide(o, r)) hit = true;
    if (last) {
      last.x = o.x;
      last.z = o.z;
    }
    return hit;
  }

  /**
   * A room's walls are thin (rooms.ts ROOM_WALL_M), and a shove, a knockback or a thrown body moves further than that in
   * one step: its centre would land on the other side, where the house no longer holds it back, and stay there. Every
   * caller of `collide` hands it only where the circle is now, so the index remembers where each one stood after its last
   * collide near a room's house, and puts it back there when it went into or out of a room's inside other than through a
   * doorway. Kept by the circle itself (a WeakMap), so no caller passes anything more, nothing is made per step but the
   * first within ROOM_JUMP_M of a room's house, and it is forgotten once the circle collides further from every one. A move longer than
   * ROOM_JUMP_M is a respawn or a teleport, not a step, and goes where it was sent. A scratch point that callers reuse
   * as a probe (a cat's way ahead) can be held back once by where the previous probe stood: as if that way were blocked.
   * Sets `heldBack` when it moved `o`; returns where `o` stood last, for collide to update, or null away from every room.
   */
  private keepToDoorways(o: PointXZ, r: number): PointXZ | null {
    const last = this.lastNearOpening.get(o);
    let open: Openings | undefined;
    for (const i of this.opened) {
      const b = this.footprints[i]!;
      // as far out as a move that is still a step, so the circle is known before one lands it inside
      if (nearBox(b, o, r + ROOM_JUMP_M)) {
        open = this.openings[i];
        break;
      }
    }
    if (!open) {
      if (last) this.lastNearOpening.delete(o);
      return null;
    }
    if (!last) {
      const at = { x: o.x, z: o.z };
      this.lastNearOpening.set(o, at);
      return at;
    }
    const dx = o.x - last.x,
      dz = o.z - last.z;
    if (dx * dx + dz * dz > ROOM_JUMP_M * ROOM_JUMP_M) return last;
    if (insideAt(open, last.x, last.z) === insideAt(open, o.x, o.z)) return last;
    if (inAnyOf(open.doorways, last.x, last.z) || inAnyOf(open.doorways, o.x, o.z)) return last;
    o.x = last.x;
    o.z = last.z;
    this.heldBack = true;
    return last;
  }

  /**
   * The footprints filed in lookup cell (gx, gz), the cell from gx·BUILDING_CELL_M east and gz·BUILDING_CELL_M south, as
   * indices in `footprints`: each whose bounding box touches the cell. Undefined where none does.
   */
  cellAt(gx: number, gz: number): readonly number[] | undefined {
    return this.grid.get(cellKey(gx, gz));
  }

  /** The footprints filed in the lookup cell that (x, z) is in, as cellAt gives them. */
  footprintsAt(x: number, z: number) {
    return this.cellAt(Math.floor(x / BUILDING_CELL_M), Math.floor(z / BUILDING_CELL_M));
  }

  /** Calls `visit` with each lookup cell that lists a footprint. */
  forEachCell(visit: (gx: number, gz: number) => void) {
    for (const k of this.grid.keys()) {
      const comma = k.indexOf(',');
      visit(Number(k.slice(0, comma)), Number(k.slice(comma + 1)));
    }
  }

  /** Whether (x, z) is inside a building's footprint, as `footprints` has them. */
  contains(x: number, z: number) {
    const cell = this.footprintsAt(x, z);
    return !!cell?.some(i => {
      const f = this.footprints[i]!;
      return x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1 && pointInPolygon(f.p, x, z);
    });
  }

  /**
   * Whether nothing solid lies on the straight segment from (ax, az) to (bx, bz): only the footprints and solids whose
   * grid cells the segment's bounds touch are checked (barriers, such as bridge railings, are not).
   */
  clearOf(ax: number, az: number, bx: number, bz: number): boolean {
    _segA.x = ax;
    _segA.z = az;
    _segB.x = bx;
    _segB.z = bz;
    for (
      let gx = Math.floor(Math.min(ax, bx) / BUILDING_CELL_M);
      gx <= Math.floor(Math.max(ax, bx) / BUILDING_CELL_M);
      gx++
    )
      for (
        let gz = Math.floor(Math.min(az, bz) / BUILDING_CELL_M);
        gz <= Math.floor(Math.max(az, bz) / BUILDING_CELL_M);
        gz++
      ) {
        const key = gx + ',' + gz;
        if (!clearIn(this.footprints, this.grid, key) || !clearIn(this.solids, this.solidGrid, key)) return false;
      }
    return true;
  }

  /**
   * Gives the footprint at `index` (as `footprints` numbers them, not `data.b`) a new outline, which collides from now on:
   * also one that `stopColliding` had stopped.
   */
  replaceFootprint(index: number, p: number[]) {
    this.stopColliding(index);
    this.numberGrid = null;
    const { x0, x1, z0, z1 } = polygonBounds(p);
    this.footprints[index] = { p, x0, x1, z0, z1 };
    fileInGrid(this.grid, index, { x0, x1, z0, z1 });
  }

  /**
   * Lets a circle whose centre is inside `inside` or one of `doorways` (outlines, flat [x, z, …]) pass the footprint at
   * `index`, which still stops it everywhere else: a room you walk into, cut out of a building that is otherwise solid
   * (rooms.ts), whose own walls are solids. A centre goes into `inside` and out of it only through a doorway, however
   * far it moves in a step (keepToDoorways). Unlike `stopColliding`, the rest of the building stays as it is, for a room
   * that is only part of its house. Called again for the same footprint, it adds another room.
   */
  letThrough(index: number, inside: readonly number[], doorways: readonly (readonly number[])[]) {
    let open = this.openings[index];
    if (!open) {
      open = { insides: [], doorways: [] };
      this.openings[index] = open;
      this.opened.push(index);
    }
    open.insides.push(inside);
    open.doorways.push(...doorways);
  }

  /** Stops the footprint at `index` from colliding; it stays in `footprints`. For a building the game rebuilds as walls you can pass between. */
  stopColliding(index: number) {
    this.numberGrid = null;
    // a cell left empty is dropped: readers such as the cat spawn take a non-empty list as having a house in it
    for (const [key, list] of this.grid) {
      const i = list.indexOf(index);
      if (i >= 0) list.splice(i, 1);
      if (!list.length) this.grid.delete(key);
    }
  }

  /**
   * How many footprints the segment from (ax, az) to (bx, bz) crosses, or starts or ends in, counting each once and
   * stopping at `max`: how many houses stand between two spots, for what muffles a noise (senses.ts). Allocates nothing.
   */
  crossings(ax: number, az: number, bx: number, bz: number, max = Number.POSITIVE_INFINITY) {
    const grid = this.numberGrid ?? this.numberedGrid();
    if (this.countedAt.length < this.footprints.length) this.countedAt = new Uint32Array(this.footprints.length * 2);
    const call = ++this.crossingsCall,
      x0 = Math.min(ax, bx),
      x1 = Math.max(ax, bx),
      z0 = Math.min(az, bz),
      z1 = Math.max(az, bz);
    let n = 0;
    for (let cx = Math.floor(x0 / BUILDING_CELL_M); cx <= Math.floor(x1 / BUILDING_CELL_M); cx++)
      for (let cz = Math.floor(z0 / BUILDING_CELL_M); cz <= Math.floor(z1 / BUILDING_CELL_M); cz++) {
        const cell = grid.get(cellNumber(cx, cz));
        if (!cell) continue;
        for (const i of cell) {
          if (this.countedAt[i] === call) continue;
          this.countedAt[i] = call;
          const f = this.footprints[i]!;
          if (f.x1 < x0 || f.x0 > x1 || f.z1 < z0 || f.z0 > z1) continue;
          if (segmentMeetsPolygon(f.p, ax, az, bx, bz) && ++n >= max) return n;
        }
      }
    return n;
  }

  private numberedGrid() {
    const grid = new Map<number, number[]>();
    for (const [key, list] of this.grid) {
      const [cx, cz] = key.split(',').map(Number);
      grid.set(cellNumber(cx!, cz!), list);
    }
    this.numberGrid = grid;
    return grid;
  }
}

/** A grid cell's number, for a cell within ±32 768 cells of the origin: far past the village's edges. */
const cellNumber = (cx: number, cz: number) => (cx + 32768) * 65536 + (cz + 32768);
const cellKey = (gx: number, gz: number) => gx + ',' + gz;

// adds outline p to list and to grid's cells under its bounds; returns its index in list
function addTo(list: Footprint[], grid: Map<string, number[]>, p: number[]) {
  const { x0, x1, z0, z1 } = polygonBounds(p);
  const index = list.length;
  list.push({ p, x0, x1, z0, z1 });
  fileInGrid(grid, index, { x0, x1, z0, z1 });
  return index;
}

// lists index in every grid cell the bounds touch
function fileInGrid(grid: Map<string, number[]>, index: number, { x0, x1, z0, z1 }: Bounds) {
  for (let x = Math.floor(x0 / BUILDING_CELL_M); x <= Math.floor(x1 / BUILDING_CELL_M); x++) {
    for (let z = Math.floor(z0 / BUILDING_CELL_M); z <= Math.floor(z1 / BUILDING_CELL_M); z++) {
      const k = cellKey(x, z);
      let cell = grid.get(k);
      if (!cell) {
        cell = [];
        grid.set(k, cell);
      }
      cell.push(index);
    }
  }
}

/** The point on outline p (flat [x, z, ...]) nearest (x, z), written to `out`; returns how far it is (m). */
export function nearestOnOutline(p: number[], x: number, z: number, out: PointXZ) {
  let best = 1e9;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const t = segmentParam(x, z, p[j], p[j + 1], p[i], p[i + 1]);
    const cx = p[j] + (p[i] - p[j]) * t;
    const cz = p[j + 1] + (p[i + 1] - p[j + 1]) * t;
    const d = Math.hypot(x - cx, z - cz);
    if (d < best) {
      best = d;
      out.x = cx;
      out.z = cz;
    }
  }
  return best;
}

/**
 * Whether the circle at `o` passes over footprint `index` rather than into its wall: `near` is the outline's point nearest
 * `o`, and `inside` whether `o` is within the outline. Roofs.under gives one for feet up on a roof.
 */
export type PassesOver = (index: number, o: PointXZ, near: PointXZ, inside: boolean) => boolean;

const _near: PointXZ = { x: 0, z: 0 };
/** the segment `clearOf` is testing, reused so it allocates nothing */
const _segA: PointXZ = { x: 0, z: 0 };
const _segB: PointXZ = { x: 0, z: 0 };

// whether the segment _segA–_segB crosses any outline listed in grid's cell `key`
function clearIn(list: Footprint[], grid: Map<string, number[]>, key: string): boolean {
  const cell = grid.get(key);
  if (!cell) return true;
  for (const i of cell) {
    const f = list[i]!;
    if (
      Math.max(_segA.x, _segB.x) < f.x0 ||
      Math.min(_segA.x, _segB.x) > f.x1 ||
      Math.max(_segA.z, _segB.z) < f.z0 ||
      Math.min(_segA.z, _segB.z) > f.z1
    )
      continue;
    if (crossesOutline(f.p, _segA, _segB)) return false;
  }
  return true;
}

/** A footprint's openings (BuildingIndex.letThrough): the rooms' insides, and the doorways into them. */
interface Openings {
  insides: (readonly number[])[];
  doorways: (readonly number[])[];
}

/** m: a circle that moves further than this between two collides near a room jumped there (a respawn, a teleport), rather than stepped; more than any shove or throw moves in a step */
const ROOM_JUMP_M = 4;

// whether (x, z) is inside any of the outlines; a loop, as pushOut runs every step
function inAnyOf(outlines: readonly (readonly number[])[], x: number, z: number) {
  for (const p of outlines) if (pointInPolygon(p, x, z)) return true;
  return false;
}

// which of the openings' insides (x, z) is in, by index, or -1 in none
function insideAt(open: Openings, x: number, z: number) {
  for (let i = 0; i < open.insides.length; i++) if (pointInPolygon(open.insides[i]!, x, z)) return i;
  return -1;
}

// whether a circle at o (radius r) reaches the footprint's bounding box
function nearBox(b: Footprint, o: PointXZ, r: number) {
  return o.x >= b.x0 - r && o.x <= b.x1 + r && o.z >= b.z0 - r && o.z <= b.z1 + r;
}

// pushes the circle o (radius r) out of any outline in list it overlaps, looked up through grid, but for those `over` passes
// and those with an opening in `open` (by index) that o's centre is in; true on contact
function pushOut(
  o: PointXZ,
  r: number,
  list: Footprint[],
  grid: Map<string, number[]>,
  over?: PassesOver,
  open?: readonly (Openings | undefined)[],
) {
  let hit = false;
  for (let gx = Math.floor((o.x - r) / BUILDING_CELL_M); gx <= Math.floor((o.x + r) / BUILDING_CELL_M); gx++) {
    for (let gz = Math.floor((o.z - r) / BUILDING_CELL_M); gz <= Math.floor((o.z + r) / BUILDING_CELL_M); gz++) {
      const cell = grid.get(cellKey(gx, gz));
      if (!cell) continue;
      for (const bi of cell) {
        const b = list[bi]!;
        if (o.x < b.x0 - r || o.x > b.x1 + r || o.z < b.z0 - r || o.z > b.z1 + r) continue;
        const holes = open?.[bi];
        if (holes && (inAnyOf(holes.insides, o.x, o.z) || inAnyOf(holes.doorways, o.x, o.z))) continue;
        const best = nearestOnOutline(b.p, o.x, o.z, _near);
        const inside = pointInPolygon(b.p, o.x, o.z);
        if (!inside && best >= r) continue;
        if (over?.(bi, o, _near, inside)) continue;
        const qx = _near.x;
        const qz = _near.z;
        let nx = o.x - qx;
        let nz = o.z - qz;
        const length = Math.hypot(nx, nz) || 1;
        nx /= length;
        nz /= length;
        if (inside) {
          nx = -nx;
          nz = -nz;
        }
        o.x = qx + nx * r;
        o.z = qz + nz * r;
        hit = true;
      }
    }
  }
  return hit;
}
