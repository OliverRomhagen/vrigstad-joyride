// Skroten's yard (#76, moved in #421), on the fenced industrial plot by the treatment plant, south-west of the village at the end of
// the small road off Växjövägen: the fence follows the plot, and the plant's long hall, cut short, is the workshop. The fence, the gate,
// the hut, the containers, the cars and the scrap heaps are laid out once from their own random stream. The workshop is hollow, with a
// garage door wide enough to drive a car in. Plain data: render/skroten.ts draws it, and main.ts adds the outlines to the buildings so
// cars and people collide with them. No three.js or DOM here.
import { pointInPolygon } from '#world/polygon';
import { makeRnd } from '#world/random';
import { FRESH_COLOURS } from './sim/paint-jobs';

/**
 * The yard is laid out in its own frame: u runs along the road (south-westwards, to its end), v from the road into the yard
 * (north-westwards), in metres, with (0, 0) in the middle of the gate. The frame's axes are the plot's edges, so the plot is the
 * rectangle the fence follows (YARD); the gate stands in the plot's road side, 20 m from its east corner, about 4.5 m from the road's
 * middle line.
 */
export const YARD_GATE = { x: -444.96, z: 1026.31 } as const;
const ALONG = { x: -0.7881, z: 0.6156 }, // the road's direction along the yard, as a unit vector
  INTO = { x: -0.6156, z: -0.7881 }; // and the way into the yard, at right angles to it
/** The yard frame's turn about y, for three.js: local x is u, local z is v. */
export const YARD_TURN = -Math.atan2(ALONG.z, ALONG.x);
/** The heading (Car.h: rad, 0 is north) of a car standing in the yard at `turn`: a model's nose, local -z, turned by YARD_TURN + turn. */
export const yardHeading = (turn: number) => -(YARD_TURN + turn);
/** A point inside the plant's hall, whose front becomes Skroten's workshop, to find its outline among the buildings. */
export const SKROT_HALL = { x: -484, z: 1017 } as const;
/**
 * The workshop is the hall's front, the end facing the road, this deep (m): the real hall runs 44 m back, longer than a workshop
 * needs, and the rest of it becomes yard.
 */
const WORKSHOP_DEPTH_M = 25;

/** The fence follows the plot: from its east corner (uMin) to its south one (uMax), and back to its far side; the gate is 12 m wide, room to swing a car in. */
export const YARD = { uMin: -20, uMax: 39, depth: 62, gateHalf: 6 } as const;
const { uMin: U_MIN, uMax: U_MAX, depth: DEPTH_M, gateHalf: GATE_HALF_M } = YARD;
/** The gate's leaf runs this far in from the fence's line (m), so it slides clear of the sheets and the gate's post. */
export const LEAF_V_M = 0.35;
const FENCE_THICK_M = 0.3; // what you collide with; the panels themselves are thinner
const WALL_THICK_M = 0.3; // the workshop's walls, the same
/** The fence is drawn in sheets this long, between posts (m). */
export const FENCE_PANEL_M = 3;
/** The workshop's walls stand this tall over the floor at its door, and at least HALL_MIN_H_M over the floor where it is highest, to one level top (m). */
const HALL_H_M = 6,
  HALL_MIN_H_M = 3.8;
// How tall each of the rest stands above the ground, as drawn by render/skroten.ts, for what has height, such as a shot in Rapier's world (m)
const FENCE_H_M = 2.9, // to the top wire
  HUT_H_M = 2.85,
  CONTAINERS_H_M = 5.2, // two side by side and a third across them
  WRECK_H_M = 1.5,
  STACKED_WRECKS_H_M = 2.7,
  TRACTOR_H_M = 2.8,
  LOOSE_WHEEL_H_M = 0.5,
  HEAP_H_PER_R = 0.65, // a heap's height, per metre of its radius
  TYRE_H_M = 0.24; // one tyre, of a stack of n
/** A heap is laid out as two squares this wide per metre of its radius, one turned 45°. */
export const HEAP_SIDE_PER_R = 1.6;
/** The workshop's garage door: wide and tall enough to drive in, in the middle of its end towards the road. */
export const WORKSHOP_DOOR = { w: 6.5, h: 3.8 } as const;
/**
 * The arrow signs on Växjövägen, 35 m either side of where the yard's road turns off it to the west, 6 m off its middle line on that
 * side; each faces `from`, a point up the road the drivers it is for come from (world metres).
 */
const SIGNS_XZ = [
  { x: -218.1, z: 1109.5, from: { x: -197.6, z: 1053.1 }, facing: 1 }, // for those coming south from the village
  { x: -236, z: 1177.3, from: { x: -247.3, z: 1250 }, facing: -1 }, // and north, from Växjö
] as const;

/** The ring you drive onto to sell a car, just inside the gate, and where Plåt-Pelle stands beside it. */
export const RING_UV = { u: 0, v: 10 } as const;
export const OWNER_UV = { u: -7.5, v: 9 } as const;
/** The hut by the gate: its middle and its size along u and v (m). Its door is on the end towards the ring. */
export const HUT = { u: -13, v: 7, w: 7, d: 3 } as const;
/** Two containers side by side, and one on top across them, in the corner past the workshop's door. */
export const CONTAINERS = { u: 35.4, v: 4.6, w: 6.1, d: 2.45 } as const;

/** The cars' models: the game's cars by id (render/vehicle-registry.ts), and the tractor by its type, which picks its model (its wreck keeps the simple shape). */
export const YARD_CAR_MODELS = ['volvo240', 'saab900', 'xc70', 'impala1970', 'micra-k11', 'duett-epa'] as const;
export type YardCarModel = (typeof YARD_CAR_MODELS)[number] | 'traktor';
export interface YardCar {
  u: number;
  v: number;
  turn: number; // radians about y, in the yard's frame
  tilt: number; // radians about its length: a wreck leaning on flat tyres
  pitch: number; // radians about its width: nose or tail down
  model: YardCarModel;
  colour: string; // sRGB: faded or rusting on a wreck, fresh on a car for sale
  stack: 0 | 1 | 2; // 0 alone, 1 with another car on it (squashed a little), 2 lying on the car below
}
export interface Heap {
  u: number;
  v: number;
  r: number; // m
}
export interface Tyres {
  u: number;
  v: number;
  n: number; // tyres in the stack
}
/** A straight run of fence, from (u0, v0) to (u1, v1). */
export interface FenceRun {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}
/** A wall of an outline: its first corner, its direction and length, and its outward normal; all in world metres. */
export interface Wall {
  x0: number;
  z0: number;
  ux: number;
  uz: number;
  len: number;
  nx: number;
  nz: number;
}
/** What a workshop prop is: the bench, a shelf, the tyre rack, a lift post, an oil drum or a loose stack of tyres. */
export const WorkshopPropKind = {
  BENCH: 'bench',
  SHELF: 'shelf',
  RACK: 'rack',
  POST: 'post',
  DRUM: 'drum',
  STACK: 'stack',
} as const;
export type WorkshopPropKind = (typeof WorkshopPropKind)[keyof typeof WorkshopPropKind];
/** Things inside the workshop, in the yard's frame: what each is, where its middle stands, and its turn. */
export interface WorkshopProp {
  kind: WorkshopPropKind;
  u: number;
  v: number;
  turn: number;
}
/**
 * A building with an even floor: its outline, the floor (h = a + bx·x + cz·z, fitted to the ground under it and lifted just clear of
 * it), and the stretch of one wall, from `from` to `to` metres along it, where a ramp runs down from the floor to the yard.
 */
export interface FloorArea {
  outline: readonly number[];
  floor: { a: number; bx: number; cz: number };
  ramp: { wall: Wall; from: number; to: number };
  /** The outline's bounds and the ramp's: outside them there is no floor. */
  bounds: { x0: number; x1: number; z0: number; z1: number };
}
/**
 * The workshop: its outline, its walls, the one with the garage door, and where along that wall the door begins and ends (m). The bay is
 * the spot between the lift's posts where a car parks to be worked on; `in` points from the door towards it.
 */
export interface Workshop extends FloorArea {
  walls: Wall[];
  doorWall: Wall;
  doorFrom: number;
  doorTo: number;
  /** The middle of the door for people, this far along doorWall (m): beside the garage door, on the gate's side. */
  peopleDoor: number;
  bay: { x: number; z: number; inX: number; inZ: number };
  props: WorkshopProp[];
}
/** The props' size along their turn and across it (m), and height. */
export const PROP_SIZE: Readonly<Record<WorkshopPropKind, { w: number; d: number; h: number }>> = {
  [WorkshopPropKind.BENCH]: { w: 3, d: 0.8, h: 0.9 },
  [WorkshopPropKind.SHELF]: { w: 2.4, d: 0.6, h: 2.2 },
  [WorkshopPropKind.RACK]: { w: 3.5, d: 0.7, h: 1.8 },
  [WorkshopPropKind.POST]: { w: 0.35, d: 0.35, h: 3.2 },
  [WorkshopPropKind.DRUM]: { w: 0.6, d: 0.6, h: 0.9 }, // an oil drum, round: w and d are its diameter
  [WorkshopPropKind.STACK]: { w: 0.75, d: 0.75, h: 1.0 }, // four tyres, round: w and d are their diameter
};
/** A ramp from the workshop's door down to the yard, this long (m). */
export const RAMP_M = 2.5;
const FLOOR_STEP_M = 1, // the floor is fitted to the ground sampled this far apart
  FLOOR_CLEAR_M = 0.05; // and stands this far above its highest point
/** The ring round the lift's bay: its outer radius (m), inside the posts. A car whose middle is inside it stands on the lift. */
export const LIFT_RING_M = 1.85;
const BAY_IN_M = 8, // the bay's middle, this far in from the door
  LIFT_HALF_M = 2.1; // the lift's posts, this far either side of the bay's middle: a car's 1.5 m collision radius passes between
/** Something with height in the yard: a convex outline, how high its top stands over each corner, and where its bottom is. */
export interface YardSolid {
  /** a world outline, flat [x, z, ...] */
  p: number[];
  /** the height of its top over each corner of `p`, in order (m) */
  topY: number[];
  /** the height of its bottom, for one that stands clear of the ground, the wall over the workshop's door; else it reaches into the ground (m) */
  bottomY?: number;
}
export interface YardLayout {
  fence: FenceRun[];
  /** The ground the fence closes in with its gate, as a world outline; the workshop stands inside it. */
  grounds: number[];
  yardCars: YardCar[];
  /** The cars for sale: real cars that main.ts parks in the fleet, so they are neither drawn nor solid here. */
  forSale: YardCar[];
  /** The wheel off the broken tractor, lying beside it. */
  looseWheel: { u: number; v: number } | null;
  heaps: Heap[];
  tyres: Tyres[];
  /**
   * Arrow signs by the road, in world metres: where they stand, their turn about y (their front, +z, faces the drivers they are for), and
   * whether the yard is to the driver's right as they pass it.
   */
  signs: { x: number; z: number; turn: number; facing: 1 | -1 }[];
  workshop: Workshop | null;
  /**
   * The TILL SALU board, flat on the workshop's wall that faces the cars for sale, halfway along it: where it meets the wall's middle
   * line, in the yard's frame, and its turn about y, its front (+z) out from the wall. Null with no workshop.
   */
  saleSign: { u: number; v: number; turn: number } | null;
  /** The index among the footprints of the hall the workshop is cut from, which stops colliding as a block; its walls are in `outlines`. */
  passable: number[];
  /** World outlines (flat [x, z, ...]) that cars and people collide with. */
  outlines: number[][];
  /**
   * What has height, for Rapier's world, where a shot passes over what is low: the outlines, with the fence cut into pieces a
   * panel long so its top follows the ground, and the wall over the workshop's door, which stands clear of the ground and no car meets.
   */
  solids: YardSolid[];
}

/** A point of the yard's frame in world coordinates. */
export function yardToWorld(u: number, v: number, out = { x: 0, z: 0 }) {
  out.x = YARD_GATE.x + u * ALONG.x + v * INTO.x;
  out.z = YARD_GATE.z + u * ALONG.z + v * INTO.z;
  return out;
}

/** A world point in the yard's frame. */
export function worldToYard(x: number, z: number, out = { u: 0, v: 0 }) {
  const dx = x - YARD_GATE.x,
    dz = z - YARD_GATE.z;
  out.u = dx * ALONG.x + dz * ALONG.z;
  out.v = dx * INTO.x + dz * INTO.z;
  return out;
}

// a rectangle of the yard's frame, centred on (u, v) and turned by `turn`, as a world outline
function rect(u: number, v: number, w: number, d: number, turn = 0) {
  const c = Math.cos(turn),
    s = Math.sin(turn),
    out: number[] = [];
  for (const [a, b] of [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [w / 2, d / 2],
    [-w / 2, d / 2],
  ]) {
    const p = yardToWorld(u + a * c + b * s, v - a * s + b * c);
    out.push(p.x, p.z);
  }
  return out;
}

// a thin world rectangle along a wall from `s0` to `s1` metres, centred on the wall's line
function wallStrip(w: Wall, s0: number, s1: number, thick: number) {
  const h = thick / 2,
    ax = w.x0 + w.ux * s0,
    az = w.z0 + w.uz * s0,
    bx = w.x0 + w.ux * s1,
    bz = w.z0 + w.uz * s1;
  return [
    ax + w.nx * h,
    az + w.nz * h,
    bx + w.nx * h,
    bz + w.nz * h,
    bx - w.nx * h,
    bz - w.nz * h,
    ax - w.nx * h,
    az - w.nz * h,
  ];
}

/** The walls of an outline (flat [x, z, ...]), each with its outward normal. */
function outlineWalls(p: readonly number[]): Wall[] {
  const walls: Wall[] = [];
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ex = p[i]! - p[j]!,
      ez = p[i + 1]! - p[j + 1]!,
      len = Math.hypot(ex, ez);
    if (len < 0.01) continue;
    const mx = (p[i]! + p[j]!) / 2,
      mz = (p[i + 1]! + p[j + 1]!) / 2;
    let nx = ez / len,
      nz = -ex / len;
    if (pointInPolygon(p as number[], mx + nx * 0.3, mz + nz * 0.3)) {
      nx = -nx;
      nz = -nz;
    }
    walls.push({ x0: p[j]!, z0: p[j + 1]!, ux: ex / len, uz: ez / len, len, nx, nz });
  }
  return walls;
}

/** The longest wall whose outward normal points along (dx, dz), within about 25°. */
function wallFacing(walls: readonly Wall[], dx: number, dz: number) {
  let best: Wall | null = null;
  for (const w of walls) if (w.nx * dx + w.nz * dz > 0.9 && (!best || w.len > best.len)) best = w;
  return best;
}

// where the TILL SALU board hangs: halfway along the workshop's wall that faces down the yard, towards the cars for sale, so it
// stands in nobody's way
function saleSignOn(walls: readonly Wall[]) {
  const w = wallFacing(walls, -ALONG.x, -ALONG.z);
  if (!w) return null;
  const { u, v } = worldToYard(w.x0 + (w.ux * w.len) / 2, w.z0 + (w.uz * w.len) / 2);
  return { u, v, turn: Math.atan2(w.nx * ALONG.x + w.nz * ALONG.z, w.nx * INTO.x + w.nz * INTO.z) };
}

/** How high a floor's plane stands at (x, z) (m). */
export const floorLevel = (area: Pick<FloorArea, 'floor'>, x: number, z: number) =>
  area.floor.a + area.floor.bx * x + area.floor.cz * z;

/** The workshop's floor at its door, the top of the door, and its walls' level top, as drawn and as solid (m). */
export function hallLevels(ws: Pick<Workshop, 'outline' | 'floor' | 'doorWall' | 'doorFrom' | 'doorTo'>) {
  const { doorWall: dw, doorFrom, doorTo, outline: p } = ws,
    doorMid = (doorFrom + doorTo) / 2,
    doorFoot = floorLevel(ws, dw.x0 + dw.ux * doorMid, dw.z0 + dw.uz * doorMid);
  let highest = -Infinity;
  for (let i = 0; i < p.length; i += 2) highest = Math.max(highest, floorLevel(ws, p[i]!, p[i + 1]!));
  return { doorFoot, doorTop: doorFoot + WORKSHOP_DOOR.h, top: Math.max(doorFoot + HALL_H_M, highest + HALL_MIN_H_M) };
}

// the height `at` gives over each corner of the outline p
function cornerTops(p: readonly number[], at: (x: number, z: number) => number) {
  const tops: number[] = [];
  for (let i = 0; i < p.length; i += 2) tops.push(at(p[i]!, p[i + 1]!));
  return tops;
}

// the least-squares plane through the ground under an outline, lifted so it stands clear of every sample: the workshop's floor. The
// ground there is the coarse elevation grid, which slopes under a building; a level floor would have to be dug out of it.
function fitFloor(p: readonly number[], heightAt: (x: number, z: number) => number) {
  const pts: [number, number, number][] = [],
    xs = p.filter((_, i) => i % 2 === 0),
    zs = p.filter((_, i) => i % 2 === 1);
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += FLOOR_STEP_M)
    for (let z = Math.min(...zs); z <= Math.max(...zs); z += FLOOR_STEP_M)
      if (pointInPolygon(p as number[], x, z)) pts.push([x, z, heightAt(x, z)]);
  for (let i = 0; i < p.length; i += 2) pts.push([p[i]!, p[i + 1]!, heightAt(p[i]!, p[i + 1]!)]);
  const n = pts.length,
    m = pts.reduce((s, [x, z, h]) => [s[0]! + x / n, s[1]! + z / n, s[2]! + h / n], [0, 0, 0]),
    [mx, mz, mh] = m as [number, number, number];
  let xx = 0,
    zz = 0,
    xz = 0,
    xh = 0,
    zh = 0;
  for (const [x, z, h] of pts) {
    const dx = x - mx,
      dz = z - mz,
      dh = h - mh;
    xx += dx * dx;
    zz += dz * dz;
    xz += dx * dz;
    xh += dx * dh;
    zh += dz * dh;
  }
  const det = xx * zz - xz * xz || 1,
    bx = (xh * zz - zh * xz) / det,
    cz = (zh * xx - xh * xz) / det;
  let lift = -Infinity;
  for (const [x, z, h] of pts) lift = Math.max(lift, h - (mh + bx * (x - mx) + cz * (z - mz)));
  return { a: mh - bx * mx - cz * mz + lift + FLOOR_CLEAR_M, bx, cz };
}

// an outline's bounds, grown by the ramp's length on every side
function floorBounds(p: readonly number[]) {
  const xs = p.filter((_, i) => i % 2 === 0),
    zs = p.filter((_, i) => i % 2 === 1);
  return {
    x0: Math.min(...xs) - RAMP_M,
    x1: Math.max(...xs) + RAMP_M,
    z0: Math.min(...zs) - RAMP_M,
    z1: Math.max(...zs) + RAMP_M,
  };
}

/** The height of a building's floor at (x, z): inside it, and on its ramp down to the yard; null elsewhere, where the ground is the ground. */
export function floorAt(area: FloorArea, x: number, z: number, heightAt: (x: number, z: number) => number) {
  const b = area.bounds;
  if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return null; // most calls, from all over the map, end here
  const { a, bx, cz } = area.floor;
  if (pointInPolygon(area.outline as number[], x, z)) return a + bx * x + cz * z;
  const { wall: w, from, to } = area.ramp,
    s = (x - w.x0) * w.ux + (z - w.z0) * w.uz, // along the wall
    out = (x - w.x0) * w.nx + (z - w.z0) * w.nz; // out from it, into the yard
  if (out < 0 || out > RAMP_M || s < from || s > to) return null;
  const sill = a + bx * (x - w.nx * out) + cz * (z - w.nz * out),
    ground = heightAt(x, z),
    t = out / RAMP_M;
  return sill > ground ? sill + (ground - sill) * t : null;
}

/** The floor under (x, z) in the workshop, or on its ramp; null elsewhere. Everyone stands on it: main.ts reads it in groundAt. */
export function yardFloorAt(
  y: Pick<YardLayout, 'workshop'>,
  x: number,
  z: number,
  heightAt: (x: number, z: number) => number,
) {
  return y.workshop && floorAt(y.workshop, x, z, heightAt);
}

/** Whether (x, z) is in the yard: inside its fence, the workshop included. */
export function inYard({ grounds }: Pick<YardLayout, 'grounds'>, x: number, z: number) {
  return pointInPolygon(grounds, x, z);
}

const _uv = { u: 0, v: 0 };
/** Whether (x, z) is in the yard or less than `withinM` metres outside its fence (a little more at the corners). */
export function nearYard(x: number, z: number, withinM: number) {
  const { u, v } = worldToYard(x, z, _uv);
  return u > U_MIN - withinM && u < U_MAX + withinM && v > -withinM && v < DEPTH_M + withinM;
}

export const WRECK_COLOURS = [
  '#7d3a24',
  '#6b6f5a',
  '#9a8a62',
  '#4f5a63',
  '#8f4f2c',
  '#77797a',
  '#5c4434',
  '#7c6a3a',
  '#3f4f45',
  '#8a2f2a',
  '#5d6b7a',
];
const WRECK_ROWS = [
  // rows of cars parked side by side, noses towards the road or away: from u0 to u1, at v. The wrecks are on the east side and along
  // the back fence, stacked behind the heap; the cars for sale stand in two short rows between the ring and the workshop, back from the
  // way to its door, with room to walk between them.
  { u0: -18, u1: -7.6, v: 22, stacks: false, fresh: false },
  { u0: -18, u1: -7.6, v: 31, stacks: false, fresh: false },
  { u0: -18, u1: 8, v: 58, stacks: true, fresh: false },
  { u0: 21, u1: 36, v: 58, stacks: false, fresh: false }, // behind the workshop
  { u0: 5, u1: 10.8, v: 20, stacks: false, fresh: true },
  { u0: 5, u1: 10.8, v: 26.5, stacks: false, fresh: true },
];
/** The TILL SALU board's width (m): it hangs on the workshop's wall facing the cars for sale (YardLayout.saleSign). */
export const SALE_SIGN_W_M = 5;
const WRECK_GAP_M = 2.6; // between the middles of neighbours in a row
const FRESH_GAP_M = 2.9; // the same for the cars for sale: about a metre between two cars' sides, room to walk in and stand by the one you want
const WRECK_HALF_LEN_M = 2.7; // half the longest car's length, for the row's outline
const WRECK_SPREAD_M = 0.5; // how far a wreck's jitter (±0.4 m, ±0.15 rad) can carry its ends past its row's line
export const TRACTORS = [
  // two old tractors: a broken red one among the wrecks, leaning where its wheel came off, and a green one that still runs, for sale
  // at the workshop's end of the front row of cars, in line with them
  { u: -15, v: 42, turn: 0.4, colour: '#8a2f2a', broken: true },
  { u: 13.9, v: 20, turn: Math.PI, colour: '#367c2b', broken: false }, // the paint the model comes in: the type's first
];

/**
 * The workshop's outline: the hall's end towards the road, carried WORKSHOP_DEPTH_M back into it (less if the hall is shorter), so its
 * door is in the hall's own wall; null without a wall facing the road.
 */
function workshopOutline(hall: readonly number[]) {
  const front = wallFacing(outlineWalls(hall), -INTO.x, -INTO.z);
  if (!front) return null;
  let deep = 0;
  for (let i = 0; i < hall.length; i += 2)
    deep = Math.max(deep, -((hall[i]! - front.x0) * front.nx + (hall[i + 1]! - front.z0) * front.nz));
  const d = Math.min(WORKSHOP_DEPTH_M, deep),
    x1 = front.x0 + front.ux * front.len,
    z1 = front.z0 + front.uz * front.len;
  return [
    front.x0,
    front.z0,
    x1,
    z1,
    x1 - front.nx * d,
    z1 - front.nz * d,
    front.x0 - front.nx * d,
    front.z0 - front.nz * d,
  ];
}

/**
 * The whole yard, around the hall among `footprints` that SKROT_HALL picks (without it, there is no workshop). The layout comes from its
 * own seed, so it is the same on every load and moves no other roll.
 */
export function yardLayout(
  footprints: readonly { p: readonly number[] }[] = [],
  heightAt: (x: number, z: number) => number = () => 0,
  seed = 4120,
): YardLayout {
  const rnd = makeRnd(seed),
    pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!;
  const hallIndex = footprints.findIndex(b => pointInPolygon(b.p as number[], SKROT_HALL.x, SKROT_HALL.z)),
    outline = hallIndex >= 0 ? workshopOutline(footprints[hallIndex]!.p) : null,
    walls = outline ? outlineWalls(outline) : [],
    doorWall = wallFacing(walls, -INTO.x, -INTO.z), // the end facing the road
    outlines: number[][] = [],
    solids: YardSolid[] = [],
    // an outline you collide with, whose top is `at` over each corner
    solidTo = (p: number[], at: (x: number, z: number) => number) => {
      outlines.push(p);
      solids.push({ p, topY: cornerTops(p, at) });
    },
    // one that stands heightM over the ground
    solid = (p: number[], heightM: number) => solidTo(p, (x, z) => heightAt(x, z) + heightM);

  // the fence round the plot, from the gate's east side about the yard and back to its west side
  const fence: FenceRun[] = [
    { u0: GATE_HALF_M, v0: 0, u1: U_MAX, v1: 0 },
    { u0: U_MAX, v0: 0, u1: U_MAX, v1: DEPTH_M },
    { u0: U_MAX, v0: DEPTH_M, u1: U_MIN, v1: DEPTH_M },
    { u0: U_MIN, v0: DEPTH_M, u1: U_MIN, v1: 0 },
    { u0: U_MIN, v0: 0, u1: -GATE_HALF_M, v1: 0 },
  ];
  // the runs go round the yard in order, so their ends are its corners
  const grounds = fence.flatMap(f => [yardToWorld(f.u0, f.v0), yardToWorld(f.u1, f.v1)]).flatMap(p => [p.x, p.z]);
  for (const f of fence) {
    const len = Math.hypot(f.u1 - f.u0, f.v1 - f.v0);
    const turn = -Math.atan2(f.v1 - f.v0, f.u1 - f.u0),
      pieces = Math.max(1, Math.round(len / FENCE_PANEL_M)); // as render/skroten.ts splits it
    outlines.push(rect((f.u0 + f.u1) / 2, (f.v0 + f.v1) / 2, len, FENCE_THICK_M, turn));
    // in Rapier, a panel at a time, as it is drawn, so its top follows the ground along a run of up to 60 m
    for (let k = 0; k < pieces; k++) {
      const t = (k + 0.5) / pieces,
        piece = rect(f.u0 + (f.u1 - f.u0) * t, f.v0 + (f.v1 - f.v0) * t, len / pieces, FENCE_THICK_M, turn);
      solids.push({ p: piece, topY: cornerTops(piece, (x, z) => heightAt(x, z) + FENCE_H_M) });
    }
  }

  // the workshop's walls, with a gap for the garage door
  let workshop: Workshop | null = null;
  if (outline && doorWall) {
    const doorFrom = (doorWall.len - WORKSHOP_DOOR.w) / 2,
      doorTo = doorFrom + WORKSHOP_DOOR.w,
      floor = fitFloor(outline, heightAt),
      { doorTop, top } = hallLevels({ outline, floor, doorWall, doorFrom, doorTo }),
      wallTop = () => top;
    for (const w of walls)
      if (w !== doorWall) solidTo(wallStrip(w, 0, w.len, WALL_THICK_M), wallTop);
      else {
        solidTo(wallStrip(w, 0, doorFrom, WALL_THICK_M), wallTop);
        solidTo(wallStrip(w, doorTo, w.len, WALL_THICK_M), wallTop);
        const over = wallStrip(w, doorFrom, doorTo, WALL_THICK_M); // over the door: no outline, as cars drive in under it
        solids.push({ p: over, topY: cornerTops(over, wallTop), bottomY: doorTop });
      }
    const inX = -doorWall.nx,
      inZ = -doorWall.nz,
      mid = (doorFrom + doorTo) / 2,
      door = { x: doorWall.x0 + doorWall.ux * mid, z: doorWall.z0 + doorWall.uz * mid },
      bay = { x: door.x + inX * BAY_IN_M, z: door.z + inZ * BAY_IN_M, inX, inZ },
      deep = Math.hypot(outline[4]! - outline[2]!, outline[5]! - outline[3]!),
      side = doorWall.len / 2 - WALL_THICK_M / 2 - 0.05, // from the middle line to just inside a side wall
      // the people's door goes on the stretch of the door wall nearer the gate, whichever way the outline runs
      startToGate = Math.hypot(doorWall.x0 - YARD_GATE.x, doorWall.z0 - YARD_GATE.z),
      endToGate = Math.hypot(
        doorWall.x0 + doorWall.ux * doorWall.len - YARD_GATE.x,
        doorWall.z0 + doorWall.uz * doorWall.len - YARD_GATE.z,
      ),
      peopleDoor = startToGate < endToGate ? doorFrom / 2 : (doorTo + doorWall.len) / 2;
    // a prop `inM` in from the door and `across` the middle line (towards the door wall's end), its back to the wall it stands at: along
    // the middle line when it stands at the back wall, else along the side wall
    const prop = (kind: WorkshopPropKind, inM: number, across: number, atBack = false): WorkshopProp => {
      const d = PROP_SIZE[kind].d / 2,
        a = across - Math.sign(across) * d,
        i = atBack ? inM - d : inM,
        p = worldToYard(door.x + inX * i + doorWall.ux * a, door.z + inZ * i + doorWall.uz * a),
        [dx, dz] = atBack ? [-inZ, inX] : [inX, inZ]; // so a bench's back (-z) is towards the back wall, whichever way the outline runs
      return { kind, ...p, turn: -Math.atan2(dx * INTO.x + dz * INTO.z, dx * ALONG.x + dz * ALONG.z) };
    };
    const post = (s: number): WorkshopProp => ({
      kind: WorkshopPropKind.POST,
      ...worldToYard(bay.x + doorWall.ux * s * LIFT_HALF_M, bay.z + doorWall.uz * s * LIFT_HALF_M),
      turn: 0,
    });
    const back = deep - WALL_THICK_M / 2 - 0.05,
      props = [
        prop(WorkshopPropKind.BENCH, back, 0, true), // along the back wall, facing the door
        prop(WorkshopPropKind.SHELF, deep * 0.6, side),
        prop(WorkshopPropKind.SHELF, deep * 0.82, side),
        prop(WorkshopPropKind.RACK, deep * 0.7, -side), // tyres along the other side
        prop(WorkshopPropKind.STACK, deep * 0.4, -side), // a loose stack of tyres short of the rack
        prop(WorkshopPropKind.DRUM, back, -side, true), // an oil drum in the back corner beyond the rack
        post(-1),
        post(1),
      ];
    for (const p of props)
      solidTo(
        rect(p.u, p.v, PROP_SIZE[p.kind].w, PROP_SIZE[p.kind].d, p.turn),
        (x, z) => floorLevel({ floor }, x, z) + PROP_SIZE[p.kind].h,
      );
    workshop = {
      outline,
      walls,
      doorWall,
      doorFrom,
      doorTo,
      peopleDoor,
      bay,
      props,
      floor,
      ramp: { wall: doorWall, from: doorFrom, to: doorTo },
      bounds: floorBounds(outline),
    };
  }

  solid(rect(HUT.u, HUT.v, HUT.w, HUT.d), HUT_H_M);
  solid(rect(CONTAINERS.u, CONTAINERS.v, CONTAINERS.w, CONTAINERS.d * 2), CONTAINERS_H_M);

  const yardCars: YardCar[] = [],
    forSale: YardCar[] = [];
  for (const row of WRECK_ROWS) {
    for (let u = row.u0; u <= row.u1 + 0.01; u += row.fresh ? FRESH_GAP_M : WRECK_GAP_M) {
      if (!row.fresh && rnd() < 0.12) continue; // a gap where one has gone to the crusher
      const below: YardCar = row.fresh
        ? {
            u,
            v: row.v,
            turn: Math.PI,
            tilt: 0,
            pitch: 0,
            model: pick(YARD_CAR_MODELS),
            colour: pick(FRESH_COLOURS),
            stack: 0,
          } // noses to the yard, in a straight line
        : {
            u: u + (rnd() - 0.5) * 0.4,
            v: row.v + (rnd() - 0.5) * 0.8,
            turn: (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 0.3,
            tilt: (rnd() - 0.5) * 0.24,
            pitch: (rnd() - 0.5) * 0.12,
            model: pick(YARD_CAR_MODELS),
            colour: pick(WRECK_COLOURS),
            stack: 0,
          };
      (row.fresh ? forSale : yardCars).push(below);
      if (row.stacks && rnd() < 0.45) {
        below.stack = 1;
        yardCars.push({
          ...below,
          turn: below.turn + (rnd() - 0.5) * 0.4,
          tilt: (rnd() - 0.5) * 0.1,
          pitch: (rnd() - 0.5) * 0.06,
          model: pick(YARD_CAR_MODELS),
          colour: pick(WRECK_COLOURS),
          stack: 2,
        });
      }
    }
    if (!row.fresh)
      solid(
        rect((row.u0 + row.u1) / 2, row.v, row.u1 - row.u0 + 2.2, (WRECK_HALF_LEN_M + WRECK_SPREAD_M) * 2),
        row.stacks ? STACKED_WRECKS_H_M : WRECK_H_M,
      );
  }
  let looseWheel: { u: number; v: number } | null = null;
  for (const { broken, ...t } of TRACTORS) {
    (broken ? yardCars : forSale).push({
      ...t,
      tilt: broken ? 0.16 : 0,
      pitch: broken ? -0.05 : 0,
      model: 'traktor',
      stack: 0,
    });
    if (!broken) continue; // the one for sale is a car you can drive away, with no outline of its own, like the others on the lot
    solid(rect(t.u, t.v, 2.3, 3.6, t.turn), TRACTOR_H_M);
    looseWheel = { u: t.u + 2.4, v: t.v + 0.6 }; // lying on the ground by its side
    solid(rect(looseWheel.u, looseWheel.v, 1.6, 1.6), LOOSE_WHEEL_H_M);
  }

  const heaps: Heap[] = [
    { u: 2, v: 44, r: 5 }, // the big heap at the back of the drive
    { u: -16, v: 14, r: 3 },
    { u: 28, v: 46, r: 4 }, // behind the workshop
  ];
  for (const h of heaps) {
    solid(rect(h.u, h.v, h.r * HEAP_SIDE_PER_R, h.r * HEAP_SIDE_PER_R, Math.PI / 4), h.r * HEAP_H_PER_R);
    solid(rect(h.u, h.v, h.r * HEAP_SIDE_PER_R, h.r * HEAP_SIDE_PER_R), h.r * HEAP_H_PER_R);
  }

  const tyres: Tyres[] = [
    { u: -18.6, v: 3.4, n: 5 },
    { u: -18.4, v: 4.4, n: 3 },
    { u: 34, v: 14, n: 6 },
    { u: -4, v: 30, n: 4 },
  ];
  for (const t of tyres) solid(rect(t.u, t.v, 0.8, 0.8), t.n * TYRE_H_M);

  return {
    fence,
    grounds,
    yardCars,
    forSale,
    looseWheel,
    heaps,
    tyres,
    signs: SIGNS_XZ.map(({ x, z, from, facing }) => ({ x, z, turn: Math.atan2(from.x - x, from.z - z), facing })),
    workshop,
    saleSign: workshop && saleSignOn(workshop.walls),
    passable: workshop ? [hallIndex] : [], // only a hall whose walls were built
    outlines,
    solids,
  };
}
