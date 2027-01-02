// The village's landmarks, measured off photos: the church, the inn, the houses round Torget, Gamla Bankgården, the
// sawmill, the school, the industrial estate, the health centre, the sports hall, the pizzeria, the care home, the
// antique shop, the works on Stockarydsvägen and the clubhouse at Tallåsen. OSM gives each one outline and a guessed height; here each is split into the masses it is built of, with their
// own eaves and roofs. Pure: no three.js. src/game/render/landmarks.ts draws them, on these masses.
import type { StandingSolid } from './buildings';
import { withChurchyard } from './churchyard';
import { type Building, LandUse, ParkingKind, Surface, type WorldData } from './data';
import { HALO_DROP_M } from './furniture/definitions';
import { lampPoolAcrossM } from './furniture/placement';
import type { Heightfield } from './heightfield';
import { fromFrame, inFrame, pointInPolygon } from './polygon';
import { SignFace, SignLayout, type SignLook } from './signage';
import { BIN, PICNIC_TABLES } from './slattsjon';
import { withTorgetGround } from './torget-ground';

export const RoofKind = {
  /** two slopes, with its ridge along the longer side and a gable wall at each end */
  GABLE: 'gable',
  /** a slope up from every side: a pyramid over a square */
  HIP: 'hip',
} as const;
export type RoofKind = (typeof RoofKind)[keyof typeof RoofKind];

/** One box of a landmark, in its frame: u runs along its x axis (east, turned by the frame's angle) and v along its z axis (south) (m). */
export interface LandmarkMass {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
  /** the walls' top over the highest ground at the mass's corners, as a building's height is (m) */
  eaveM: number;
  /** flat without one; `riseM` is from the eave to the ridge */
  roof?: { kind: RoofKind; riseM: number };
}

/** one of a mass's four walls, in the landmark's own frame: north is v0, west is u0. A door or sign is on one, and the drawing (`render/landmark-kit.ts`) builds each */
export const WallSide = { NORTH: 'north', SOUTH: 'south', WEST: 'west', EAST: 'east' } as const;
export type WallSide = (typeof WallSide)[keyof typeof WallSide];

/** A door on a mass's wall: its middle `s` along the wall (the frame's u or v), the wall's own front `out` from the mass, and its foot `y` over the mass's base (m). */
export interface LandmarkDoor<Name extends string = string> {
  mass: Name;
  wall: WallSide;
  s: number;
  out: number;
  y: number;
  w: number;
}

/** A sign on a landmark: its middle `s` along the wall in the frame and `y` over the mass's base, `out` m from the wall. */
export interface LandmarkSign<Name extends string = string> {
  text: string;
  small?: string;
  look: SignLook;
  mass: Name;
  wall: WallSide;
  s: number;
  y: number;
  w: number;
  h: number;
  out?: number;
}

export interface Landmark<Name extends string = string> {
  /** a point inside each of the buildings in `data.b` it is: their indices change when the map is refreshed */
  at: readonly { x: number; z: number }[];
  /** the frame's origin (m), and its turn from the world's axes (radians, clockwise on the map) */
  x: number;
  z: number;
  angle: number;
  masses: Readonly<Record<Name, LandmarkMass>>;
  /** the mass whose eave is the building's own height, which the signs on its wall are placed by */
  main: NoInfer<Name>;
  /** the footprint of the first of its buildings, where OSM's is too rough: u and v in turn, in the frame */
  outline?: readonly number[];
  /** a point of the frame (u, v): every mass counts its heights from the ground there, not from its own highest corner. For a building modelled in one piece, with one floor on sloping ground */
  floor?: readonly [number, number];
  /** nobody lives there: no garden, hedge or fence round it, as a house on its street gets (plots.ts) */
  noPlot?: true;
  /** the ground it stands on, where it is laid: outlines in the frame. The streetscape paves them, as car parks with no stalls; grass is land */
  grounds?: readonly { sf: Surface; p: readonly number[] }[];
  /** the ways in from the street, down the middle: the fence round industrial land leaves a gap for each (plot-boundaries.ts) */
  waysIn?: readonly { p: readonly number[]; widthM: number }[];
  /** doors with steps you can climb down to the ground: what the drawing and the feet both go by (landmarkSteps) */
  doors?: readonly LandmarkDoor<NoInfer<Name>>[];
  /** trees that stand by it: u and v in turn. They grow as the mapped ones do */
  trees?: readonly number[];
  /** things beside it that stop you, as outlines in the frame */
  solids?: readonly (readonly number[])[];
  /** its own signs, which take the place of the ones its businesses would have (landmark-signs.ts) */
  signs?: readonly LandmarkSign<NoInfer<Name>>[];
}

const landmark = <Name extends string>(l: Landmark<Name>) => l;
const box = (
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  eaveM: number,
  kind?: RoofKind,
  riseM = 0,
): LandmarkMass => ({ u0, u1, v0, v1, eaveM, roof: kind && { kind, riseM } });
const { GABLE, HIP } = RoofKind;
const rect = (u0: number, u1: number, v0: number, v1: number) => [u0, v0, u1, v0, u1, v1, u0, v1];
const round = ({ u, v, r }: { u: number; v: number; r: number }) =>
  Array.from({ length: 8 }, (_, i) => [
    u + r * Math.cos((i * Math.PI) / 4),
    v + r * Math.sin((i * Math.PI) / 4),
  ]).flat();

const board = (colour: number, text: number, layout: SignLayout = SignLayout.FRAME): SignLook => ({
  board: colour,
  text,
  layout,
  face: SignFace.HEAVY,
  mark: null,
  stripes: [],
});
const PALE = 0xfff6e2;

/** The lanterns on their posts, one to each side of the church's portal. */
export const CHURCH_LANTERNS = [
  { u: 7.8, v: -48.2 },
  { u: 13.8, v: -48.2 },
] as const;
/** how high the middle of a lantern's glass is over the ground (m), and how its light falls: a soft pool round the post */
export const CHURCH_LANTERN_M = 2.92;
const LANTERN_CONE_DEG = 120,
  LANTERN_RANGE_M = 9,
  BOLLARD_RANGE_M = 4;
/** The knee-high lamps by the school's path, and the lamps on the foundry's lawn, in their frames. */
export const SCHOOL_BOLLARDS = [
  { u: 12.6, v: 46 },
  { u: 18, v: 46.6 },
  { u: 12.9, v: 51 },
  { u: 17.5, v: 51 },
] as const;
export const FOUNDRY_LAMPS = [
  { u: -7, v: 18 },
  { u: -7, v: 36 },
  { u: -7, v: 64 },
] as const;
/** how high the middle of each one's glass is over the ground (m) */
export const BOLLARD_LAMP_M = 0.935,
  FOUNDRY_LAMP_M = 3.175;

/** The church (Scholander, 1865): the tower stands at the nave's north end, the chancel at its south. */
export const CHURCH = landmark({
  at: [
    { x: -355.5, z: 3 },
    { x: -353, z: -19 },
  ],
  x: -368,
  z: 21.8,
  angle: 0.0971,
  main: 'nave',
  masses: {
    nave: box(0, 21.1, -39.2, -5, 7.6, GABLE, 6.4),
    // the chancel runs on inside the nave, so its ridge follows the nave's
    chancel: box(4.6, 16.5, -12, 0.1, 5.4, GABLE, 3.4),
    tower: box(6.6, 15, -45.8, -37.4, 23.4, HIP, 13),
  },
  // OSM has the nave as wide all the way to the south
  outline: [0, -39.2, 21.1, -39.2, 21.1, -5, 16.5, -5, 16.5, 0.1, 4.6, 0.1, 4.6, -5, 0, -5],
  // the side doors' feet are low enough for their steps to end by the path along the wall
  doors: [
    { mass: 'tower', wall: WallSide.NORTH, s: 10.8, out: 0.7, y: 0.35, w: 2.6 },
    { mass: 'nave', wall: WallSide.WEST, s: -21.8, out: 0.5, y: -0.2, w: 1.7 },
    { mass: 'nave', wall: WallSide.EAST, s: -21.8, out: 0.5, y: 0.2, w: 1.7 },
  ],
  solids: [
    // the portals, which stand out from the walls
    rect(8.3, 13.3, -46.5, -45.8),
    rect(-0.5, 0, -23.6, -20),
    rect(21.15, 21.6, -23.6, -20),
    ...CHURCH_LANTERNS.map(({ u, v }) => round({ u, v, r: 0.15 })),
  ],
});

/** The tables under parasols on the ground, `r` wide with their chairs (m), in each landmark's frame. The chairs of `render/landmark-parts.ts` `table` reach 1.08 m out, and an octagon of 1.2 is the smallest that holds their corners. */
export const INN_TABLES = [
  { u: 52.6, v: -46.5, r: 1.2 },
  { u: 53, v: -42, r: 1.2 },
  { u: 52.4, v: -37.6, r: 1.2 },
  { u: -22.5, v: -29, r: 1.2 },
  { u: -6, v: -27, r: 1.2 },
];
/** by the west gable: the street runs too close to the front for them */
export const TORGET_9_TABLES = [
  { u: -1.8, v: 7.4, r: 1.2 },
  { u: -1.9, v: 11, r: 1.2 },
];

/** The deck round the inn's pool, from its low end 0.5 m over the courtyard: too high to step up on. */
export const INN_POOL = { u0: -21, u1: -9.5, v0: -30, v1: -18 };

/**
 * The inn: the big house with the steep roof is the block by the church's car park, its veranda to the north and its
 * balcony to the east; the rest are the hotel's low wings.
 */
export const INN = landmark({
  at: [{ x: -487.7, z: -11.3 }],
  x: -495.4,
  z: 1.4,
  angle: 0.1138,
  main: 'house',
  masses: {
    house: box(30.4, 47.3, -56.5, -30.1, 2.9, GABLE, 8.8),
    veranda: box(31.9, 46.1, -60.4, -52, 2.7, HIP, 1.7),
    terrace: box(44, 50.2, -48.7, -38, 2.9),
    kitchen: box(27.7, 32, -56.5, -41.9, 2.7),
    corridor: box(13, 30.5, -41.9, -37.2, 2.6, GABLE, 1.2),
    north: box(-18, 15, -55.6, -39.5, 2.8, GABLE, 3.4),
    porch: box(-5.2, 5.9, -61.1, -53, 2.7, GABLE, 2),
    pavilion: box(-10, -2.4, -39.6, -31.9, 2.9, HIP, 2.8),
    link: box(-2.5, 13.6, -42, -13, 2.8, GABLE, 3.2),
    west: box(-24.3, 18.2, -15.6, 0.2, 2.8, GABLE, 3.4),
    neck: box(-3.6, 0, 0, 5, 2.4),
    south: box(-10.4, 6.2, 4.5, 60.9, 2.8, GABLE, 3.4),
  },
  outline: [
    18.2, 0.2, 0, 0.2, 0, 4.5, 6.2, 4.5, 6.2, 60.9, -10.4, 60.9, -10.4, 4.5, -3.6, 4.5, -3.6, 0.2, -24.3, 0.2, -24.3,
    -15.6, -2.5, -15.6, -2.5, -31.9, -10, -31.9, -10, -39.5, -18, -39.5, -18, -55.6, -5.2, -55.6, -5.2, -61.1, 5.9,
    -61.1, 5.9, -55.6, 15, -55.6, 15, -41.9, 27.7, -41.9, 27.7, -56.5, 31.9, -56.5, 31.9, -60.4, 46.1, -60.4, 46.1,
    -56.5, 47.3, -56.5, 47.3, -48.7, 50.2, -48.7, 50.2, -38, 47.3, -38, 47.3, -30.1, 30.4, -30.1, 30.4, -37.2, 13.6,
    -37.2, 13.6, -15.6, 18.2, -15.6,
  ],
  grounds: [
    // the terrace towards the church, out to the car park, and the way round to the veranda
    { sf: Surface.PAVING, p: rect(47, 55.5, -59, -30) },
    // the courtyard with the pool, and the way in to the rooms from the car park
    { sf: Surface.PAVING, p: rect(-23.5, -2.6, -31.5, -15.8) },
    { sf: Surface.PAVING, p: rect(13.8, 21, -37, -15) },
  ],
  solids: [...INN_TABLES.map(round), rect(INN_POOL.u0, INN_POOL.u1, INN_POOL.v0, INN_POOL.v1)],
});

export const TORGET_3_WALL = [
  [-8.6, -20, -11.6, -26.5],
  [-5.6, -11, -7.9, -18],
] as const;
/** Torget 3, the sports shop and the florist: a two-storey house along the street and the low shop hall behind it. */
export const TORGET_3 = landmark({
  at: [{ x: 32.8, z: 4 }],
  x: 27.5,
  z: 31.8,
  angle: 0.0948,
  main: 'house',
  masses: {
    house: box(0, 11, -33.8, -9.3, 6, GABLE, 2.8),
    back: box(10, 17.6, -33.8, -16, 3.4),
    hall: box(0, 61.3, -9.5, 0, 4.1, HIP, 1),
    store: box(10, 61.3, -16.7, -9, 3.6),
  },
  grounds: [{ sf: Surface.PAVING, p: [-4.3, 0.3, 0.3, 0.3, 0.3, -34, -13, -34, -14, -30, -9.3, -20, -5.9, -10] }],
  // the low granite wall between the shops and the street
  solids: TORGET_3_WALL.map(([ua, va, ub, vb]) => [ua, va, ub, vb, ub + 0.4, vb, ua + 0.4, va]),
});

/** Torget 1, the yellow house across the street, north of the square. */
export const TORGET_1 = landmark({
  at: [{ x: 6.1, z: -27.8 }],
  x: -2.8,
  z: -35.1,
  angle: 0.1112,
  main: 'house',
  masses: { house: box(0, 19.8, 0, 11.6, 6, GABLE, 3.8) },
  grounds: [{ sf: Surface.PAVING, p: rect(-2.6, 22, 11.4, 16.6) }],
});

/** the shed for the supermarket's trolleys, by its entrance */
export const TROLLEY_SHED = { u0: -28.2, u1: -25.4, v0: 15.9, v1: 18 };
/** the pantmaskin by the supermarket's door, against the entrance's gable west of it: its footprint, its face to +v */
export const PANTMASKIN = { u0: -38.75, u1: -37.85, v0: 15.4, v1: 16.02 };
/** Torget 5, the supermarket: an old two-storey corner house, the entrance built on to its south, and the store behind. */
export const TORGET_5 = landmark({
  at: [{ x: 54, z: 44.5 }],
  x: 64.1,
  z: 53,
  angle: 0.0823,
  main: 'house',
  masses: {
    house: box(-38.9, -26, -14.3, 4.5, 6, HIP, 3),
    entrance: box(-38.9, -28.5, 4, 15.3, 3.3, GABLE, 2),
    store: box(-29.5, 0.1, -14.3, 15.3, 4),
    stock: box(-0.5, 7.1, 0, 10.2, 3.4),
  },
  grounds: [{ sf: Surface.PAVING, p: [-41.6, -14.5, -38.7, -14.5, -38.7, 15, -24, 15, -24, 18.6, -42, 18.6] }],
  solids: [
    rect(TROLLEY_SHED.u0, TROLLEY_SHED.u1, TROLLEY_SHED.v0, TROLLEY_SHED.v1),
    rect(PANTMASKIN.u0, PANTMASKIN.u1, PANTMASKIN.v0, PANTMASKIN.v1),
  ],
});

/** Torget 8, the brick corner house with the pizzeria. */
export const TORGET_8 = landmark({
  at: [{ x: 26.8, z: 104.7 }],
  x: 27.6,
  z: 130.6,
  angle: 0.0596,
  main: 'corner',
  masses: {
    corner: box(-11, 7.1, -28.5, -15, 6.2, HIP, 2.2),
    wing: box(-11, 0, -26, 0.1, 6.2, HIP, 1.8),
  },
  // its corner to the crossing is cut off, with a door in it
  outline: [0, 0.1, 0, -15, 7.1, -15, 7.1, -28.5, -8.5, -28.5, -11, -26, -11, 0.1],
  grounds: [{ sf: Surface.PAVING, p: [-15.6, 0, -10.8, 0, -10.8, -28.3, 7, -28.3, 7, -32.6, -15.6, -32.6] }],
  // the planned signs all hang on the wall to the street: the pizzeria is round the corner, across from the supermarket
  signs: [
    {
      text: 'La Gondola',
      small: 'Pizzeria',
      look: {
        ...board(0x5e6e1e, 0xfff0c0, SignLayout.STRIPES),
        face: SignFace.ROUND,
        stripes: [0xc8501a, 0xf0a020, 0xfff0c0],
      },
      mass: 'corner',
      wall: WallSide.NORTH,
      s: -0.7,
      y: 3.35,
      w: 3.6,
      h: 0.7,
    },
    {
      text: 'Hårresande',
      small: 'Frisering',
      look: { ...board(0x0f7f86, PALE), face: SignFace.WRITTEN },
      mass: 'wing',
      wall: WallSide.WEST,
      s: -7.1,
      y: 3.35,
      w: 4.1,
      h: 0.7,
    },
  ],
});

/** Torget 9 and 11, south of the square: Torget 9's long white panelled house and the lower beige one, Torget 11, where the salon is. */
export const TORGET_9 = landmark({
  at: [{ x: -7.4, z: 75.8 }],
  x: -41.8,
  z: 68.1,
  angle: 0.1225,
  main: 'white',
  masses: {
    beige: box(0, 16, 0, 13, 5.7, GABLE, 2.4),
    white: box(15.4, 53.2, -0.1, 13, 6.3, GABLE, 3.4),
  },
  // the square's own paving, from its car park up to the shops
  // the square's own setts run up to its front (torget-ground.ts)
  grounds: [{ sf: Surface.PAVING, p: [-1.5, 0.2, 0.2, 0.2, 0.2, 13, -3.6, 13, -3.6, 5.4] }],
  solids: TORGET_9_TABLES.map(round),
});

/** Gamla Bankgården on Jönköpingsvägen, with a low wing at each end. */
export const BANK_HOUSE = landmark({
  at: [{ x: -67, z: -25 }],
  x: -91.7,
  z: -33.1,
  angle: 0.076,
  main: 'house',
  masses: {
    // the wings run on inside the house, so their ridges follow the street as its own does
    west: box(0, 18, 0, 11.7, 3.1, GABLE, 2.8),
    house: box(6.5, 24.7, 0, 11.7, 6, GABLE, 3.6),
    east: box(12.3, 30.3, 0, 11.7, 3.1, GABLE, 2.8),
  },
  grounds: [{ sf: Surface.PAVING, p: rect(-1, 31.5, 11.5, 14.4) }],
});

/** Stacks of wrapped timber on the yard, in the hall's frame: where the first package's middle is, and how many rows, columns and packages high. */
export const YARD_STACKS = [
  { u: -7, v: 38, rows: 12, cols: 1, high: 4 },
  { u: 28, v: 43, rows: 10, cols: 2, high: 4 },
  { u: 46, v: 43, rows: 7, cols: 1, high: 3 },
  { u: 60, v: 40, rows: 14, cols: 1, high: 4 },
  { u: 60, v: 5, rows: 12, cols: 2, high: 4 },
  { u: 92, v: 0, rows: 26, cols: 1, high: 3 },
  { u: 92, v: 48, rows: 18, cols: 1, high: 4 },
] as const;
/** A package's length and width with the gap to the next one (m) */
export const PACKAGE = { lengthM: 5.1, widthM: 1.32 } as const;
const stackOutline = ({ u, v, rows, cols }: { u: number; v: number; rows: number; cols: number }) =>
  rect(
    u - PACKAGE.lengthM / 2,
    u + (cols - 0.5) * PACKAGE.lengthM,
    v - PACKAGE.widthM / 2,
    v + (rows - 0.5) * PACKAGE.widthM,
  );

/** The sawmill's yard (V-Timber's planing mill), as its buildings stand in a drone photo from 2025. */
export const MILL_HALL = landmark({
  at: [{ x: 765, z: 105 }],
  x: 762,
  z: 85.8,
  angle: 0.2442,
  main: 'hall',
  masses: {
    hall: box(0, 22.1, 0, 59.6, 6, GABLE, 2.6),
    office: box(21.8, 48.5, 22.2, 37.3, 3.4, GABLE, 1.6),
  },
  // the whole yard is asphalt, from the road in the west to the last stacks
  grounds: [{ sf: Surface.ASPHALT, p: [-15.5, -42, 98, -38, 98, 160, 40, 214, -14.5, 214] }],
  solids: YARD_STACKS.map(stackOutline),
});
export const MILL_STORE = landmark({
  at: [{ x: 820, z: 67 }],
  x: 785.3,
  z: 66.8,
  angle: 0.2834,
  main: 'shed',
  masses: { shed: box(0, 70.1, -18.2, 0, 4.8, GABLE, 2) },
  outline: rect(0, 70.1, -18.2, 0),
});
export const MILL_PLANER = landmark({
  at: [{ x: 820, z: 185 }],
  x: 797,
  z: 203.6,
  angle: 0.2697,
  main: 'bay',
  masses: {
    line: box(11.5, 23, -60.9, -12, 5, GABLE, 1.8),
    bay: box(0, 23, -12.7, 0, 5.6, GABLE, 1.6),
  },
});
export const MILL_DRYING = landmark({
  at: [{ x: 771, z: 201 }],
  x: 755.3,
  z: 217.2,
  angle: 0.2822,
  main: 'shed',
  masses: { shed: box(0, 22.4, -38.4, 0, 5.4, GABLE, 2.6) },
});
/** The round tank and the silver silo beside the sawmill's office. */
export const MILL_TANK = { u: 18, v: -17, r: 4.6 };
export const MILL_SILO = { u: 11.6, v: -13, r: 1.4 };
export const MILL_HOUSE = landmark({
  at: [{ x: 744.6, z: 172.8 }],
  x: 738.6,
  z: 178.6,
  angle: 0.245,
  main: 'house',
  masses: { house: box(0, 8.9, -14.1, 0, 3.4, GABLE, 2) },
  solids: [round(MILL_TANK), round(MILL_SILO)],
});
export const MILL_SOUTH = landmark({
  at: [{ x: 725.7, z: 265.6 }],
  x: 705.5,
  z: 290.9,
  angle: 0.2707,
  main: 'hall',
  masses: { hall: box(0, 25.4, -59.5, 0, 5.6, GABLE, 2.6) },
});
/** OSM still has a shed here; in the photo it is open yard, where the wrapped timber stands. */
export const MILL_STACKS = landmark({
  at: [{ x: 745, z: 200 }],
  x: 734.5,
  z: 215.5,
  angle: 0.2416,
  main: 'stacks',
  masses: { stacks: box(0, 12.9, -35.5, 0, 2.5) },
});

// ---------- the school ----------
/** The low hall's outline, from the entrance round the point and the arc to the yard: u and v in turn. */
export const SCHOOL_HALL = [
  16.8, 16.7, 58.9, 16.2, 59.1, 27.3, 57.6, 34.8, 55.6, 38.5, 47.9, 43.3, 39.2, 44.3, 32.2, 41.3, 28.6, 48.4, 19.8,
  39.9, 16.8, 36,
];
/** The things on the yard and by the ball court. */
export const SCHOOL_HOOPS = [
  { u: 66, v: 6 },
  { u: 66, v: 26 },
];
export const SCHOOL_TABLES = [
  { u: 30, v: 9.4, r: 0.9 },
  { u: 42, v: 9.4, r: 0.9 },
  { u: 52, v: 9.4, r: 0.9 },
];
export const SCHOOL_SLIDE = { u: 47, v: -4, r: 1.2 };
/**
 * The school: the long brick house of two storeys along Slättsjövägen, its wing towards the yard, and the low white hall
 * that ends in a half circle towards the church, with the orange entrance between them.
 */
export const SCHOOL = landmark({
  at: [{ x: -340, z: -95 }],
  x: -345.6,
  z: -111.8,
  angle: 0.1419,
  main: 'house',
  masses: {
    house: box(0, 12.1, 0, 37.8, 6.3, GABLE, 2.7),
    wing: box(11.3, 37.5, -6.5, 5, 6.1, GABLE, 2.5),
    entrance: box(9.4, 20, 23.8, 42.3, 5.2),
    hall: box(16.7, 59.1, 16.2, 48.4, 3.6),
  },
  // the entrance's doors stand back under its canopy
  outline: [
    0, 0, 0, 37.8, 12.1, 37.8, 12.1, 39.5, 19.8, 39.5, 19.8, 39.9, 28.6, 48.4, 32.2, 41.3, 39.2, 44.3, 47.9, 43.3, 55.6,
    38.5, 57.6, 34.8, 59.1, 27.3, 58.9, 16.2, 16.8, 16.7, 16.8, 23.8, 12.1, 23.8, 12.1, 5, 37.5, 5, 37.5, -6.5, 11.3,
    -6.5, 11.3, 0,
  ],
  grounds: [
    { sf: Surface.ASPHALT, p: [12.2, 5.1, 37.6, 5.1, 37.6, -3, 82, -3, 82, 30, 59.4, 30, 59, 16.1, 12.2, 16.6] },
    // the ball court, and the path from the street to the entrance
    { sf: Surface.GRAVEL, p: rect(63, 82, 31, 45) },
    { sf: Surface.PAVING, p: [11.5, 39.4, 19.9, 39.4, 17.6, 45, 16.6, 52, 13.6, 52, 13.4, 45] },
  ],
  solids: [...SCHOOL_TABLES.map(round), round(SCHOOL_SLIDE), ...SCHOOL_HOOPS.map(h => round({ ...h, r: 0.15 }))],
  signs: [
    {
      text: 'Håltimmen',
      small: 'Skola',
      look: board(0xd5552b, PALE),
      mass: 'entrance',
      wall: WallSide.SOUTH,
      s: 15.4,
      y: 4.5,
      w: 3.4,
      h: 0.95,
      out: -2.8,
    },
  ],
});

// ---------- the industrial estate along Källebergsvägen ----------
/** The foundry's sign by the main road: three posts through a board that faces both ways along it. */
export const FOUNDRY_PYLON = { u: -8.5, v: 6, w: 7, h: 2, upM: 6.2 } as const;
/** The evergreens in front of its offices, slim ones and round ones. */
export const FOUNDRY_CONIFERS = [
  { u: -0.9, v: -1.4, r: 0.9, h: 5.6 },
  { u: 4.6, v: -1.6, r: 0.85, h: 5 },
  { u: 14, v: -1.5, r: 0.6, h: 3 },
  { u: 15.6, v: -1.5, r: 0.6, h: 3 },
];
export const FOUNDRY_BUSHES = [
  { u: 1.8, v: -1.5, r: 0.95 },
  { u: 8.2, v: -1.6, r: 1.25 },
  { u: 10.9, v: -1.6, r: 1.25 },
];
/** The fenced filters under a lean-to on the road side, and the dust collector under a canopy on the yard side. */
export const FOUNDRY_FILTERS = { u0: -3.6, u1: 0, v0: 69.6, v1: 82 } as const;
export const FOUNDRY_CANOPY = { u0: 42, u1: 46.2, v0: 63, v1: 84 } as const;
/** Skips on the yard: 2 by 4 m, their middles. */
export const FOUNDRY_SKIPS = [
  { u: 44.4, v: 12.4 },
  { u: 44.4, v: 7.4 },
];
/**
 * The die-casting foundry: a tall red hall with a lower one along the main road in front of it, the offices round its
 * north-west corner and a tower of a hall at the south end.
 */
export const FOUNDRY = landmark({
  at: [{ x: -119, z: 931 }],
  x: -133.3,
  z: 883.1,
  angle: 0.2485,
  main: 'hall',
  masses: {
    hall: box(14, 42, 6.5, 85.8, 6.9),
    // round the hall's corner: it runs on inside it
    offices: box(0, 42, 0, 22, 3.3),
    low: box(0, 14.3, 21.8, 68.2, 3.7),
    south: box(0, 14.3, 68, 85.8, 7.6),
  },
  grounds: [
    // the way in from the main road, and round to the yard on the east side
    {
      sf: Surface.ASPHALT,
      p: [-12.5, -16, 53, -16, 53, 15, 48.8, 45, 46.6, 60, 48.5, 92, 38, 92, 38, -0.1, -12.5, -0.1],
    },
    { sf: Surface.GRASS, p: rect(-13, 1, -0.1, 88) },
  ],
  trees: [-9.5, 25, -8, 33, -9.5, 58],
  solids: [
    ...[...FOUNDRY_CONIFERS, ...FOUNDRY_BUSHES].map(round),
    ...FOUNDRY_SKIPS.map(({ u, v }) => rect(u - 1, u + 1, v - 2, v + 2)),
    ...[FOUNDRY_FILTERS, FOUNDRY_CANOPY].map(({ u0, u1, v0, v1 }) => rect(u0, u1, v0, v1)),
    rect(FOUNDRY_PYLON.u - 0.9, FOUNDRY_PYLON.u + 0.9, FOUNDRY_PYLON.v - 0.2, FOUNDRY_PYLON.v + 0.2),
  ],
  signs: [
    {
      text: 'Under Press',
      small: 'Gjuteri',
      look: board(0xae4d38, 0xf0dfb4, SignLayout.STRIPES),
      mass: 'low',
      wall: WallSide.WEST,
      s: 48.8,
      y: 0.9,
      w: 6.4,
      h: 0.8,
    },
    // along the board by the road, from its left end as you read it
    ...([WallSide.NORTH, WallSide.SOUTH] as const).map(
      (wall): LandmarkSign<'offices'> => ({
        text: 'Under Press',
        small: 'Gjuteri',
        look: board(0xeceeed, 0x2d3033, SignLayout.STRIPES),
        mass: 'offices',
        wall,
        s: FOUNDRY_PYLON.u + (wall === WallSide.NORTH ? 0.45 : -0.45),
        y: FOUNDRY_PYLON.upM - 1,
        w: 5.9,
        h: 0.95,
        out: wall === WallSide.NORTH ? -FOUNDRY_PYLON.v : FOUNDRY_PYLON.v - 22,
      }),
    ),
  ],
});

/** The timber on the wood works' yard, as YARD_STACKS. */
export const WOOD_STACKS = [
  { u: -6.4, v: 6, rows: 12, cols: 1, high: 3 },
  { u: -6.4, v: 34, rows: 16, cols: 1, high: 4 },
  // up against the foundry's end, in sight from the main road
  { u: 3.5, v: -18.5, rows: 9, cols: 3, high: 4 },
] as const;
/** The wood works next door: two dark red halls side by side. */
export const WOOD_WORKS = landmark({
  at: [{ x: -147, z: 1025 }],
  x: -160.3,
  z: 989.4,
  angle: 0.2372,
  main: 'west',
  masses: {
    west: box(0, 22, 0, 63.4, 5.8, GABLE, 2.8),
    east: box(21.8, 43.4, 0, 63.4, 5.8, GABLE, 2.8),
  },
  grounds: [{ sf: Surface.ASPHALT, p: [-12, -20.5, 47, -20.5, 52, -8, 57, 70, -12, 70] }],
  solids: WOOD_STACKS.map(stackOutline),
  signs: [
    {
      text: 'Spånskallen',
      small: 'Hyvel & list',
      look: board(0x2b2f31, PALE),
      mass: 'east',
      wall: WallSide.EAST,
      s: 31.7,
      y: 4.8,
      w: 6,
      h: 0.9,
    },
  ],
});

/** The long dark warehouse south of them. */
export const WAREHOUSE = landmark({
  at: [{ x: -180, z: 1152 }],
  x: -184.8,
  z: 1093.2,
  angle: 0.2372,
  main: 'hall',
  masses: { hall: box(0, 37.4, 0, 112.3, 8, GABLE, 3.2) },
  grounds: [{ sf: Surface.ASPHALT, p: [-12, -4, 48, -4, 54, 118, -12, 118] }],
});

/** The sign works: a low white factory edged in pink with black roofing, a yellow brick office on its north side. */
export const SIGN_WORKS = landmark({
  at: [{ x: -79, z: 1214 }],
  x: -106.2,
  z: 1191,
  angle: 0.1185,
  main: 'factory',
  masses: {
    factory: box(0, 60.9, 0, 33.4, 4.4, GABLE, 1.3),
    south: box(0, 26.5, 33.2, 48, 4.2),
    store: box(26.3, 44.2, 33.2, 43.7, 4),
    office: box(12.7, 35.9, -9.4, 0.4, 3.1),
    fans: box(30, 38, 25, 32, 8.2),
  },
  outline: [
    0, 0, 12.7, 0, 12.7, -9.4, 35.9, -9.4, 35.9, 0, 60.9, 0, 60.9, 33.4, 44.2, 33.4, 44.2, 43.7, 26.5, 43.7, 26.5, 48,
    0, 48,
  ],
  grounds: [{ sf: Surface.ASPHALT, p: rect(-16, -1.8, -4, 49) }],
  signs: [
    {
      text: 'Skylt Saknas',
      small: 'Dekor & ljus',
      look: board(0xc4202b, PALE),
      mass: 'factory',
      wall: WallSide.WEST,
      s: 17,
      y: 4.6,
      w: 4.4,
      h: 0.85,
    },
    {
      text: 'Jäst i Landet',
      small: 'Bageri',
      look: board(0x1d7a3c, PALE),
      mass: 'south',
      wall: WallSide.WEST,
      s: 41,
      y: 3.5,
      w: 3,
      h: 0.7,
    },
  ],
});

// ---------- the old grill kiosk on the square ----------
/** how far its roof and sign band reach out over the hatches (m) */
export const GRILL_CANOPY_M = 1.1;
/** The tables on the paving by its north end, `r` wide as `INN_TABLES` are, and its bins. */
export const GRILL_TABLES = [
  { u: 2.4, v: -3, r: 1.2 },
  { u: 6.2, v: -3.2, r: 1.2 },
];
export const GRILL_BINS = [
  { u: 9.4, v: -0.4, r: 0.28 },
  { u: 9.6, v: 9.4, r: 0.28 },
];
/**
 * Torggrillen, the old grill kiosk: a long, low, pale yellow house with a white sign band, the only house that stands
 * free on the square, its front to the east. The kiosk you shop at is in it (KIOSK in src/game/places.ts).
 */
export const GRILL_KIOSK = landmark({
  at: [{ x: -20.6, z: 52.5 }],
  x: -23.5,
  z: 46.8,
  angle: 0.1924,
  main: 'hall',
  masses: { hall: box(0, 7.8, 0, 10, 3.35) },
  noPlot: true,
  grounds: [{ sf: Surface.PAVING, p: [-0.6, -5, 11.4, -5, 11.4, 5, 9.4, 10, 7.6, 10, 7.6, 0.2, -0.6, 0.2] }],
  solids: [...GRILL_TABLES, ...GRILL_BINS].map(round),
  signs: (
    [
      ['Torggrillen', 6.7, 4.4],
      ['Kaffe', 3.3, 1.9],
    ] as const
  )
    .map(
      ([text, s, w]): LandmarkSign<'hall'> => ({
        text,
        look: board(0xf6f4ec, 0x1c1a1c),
        mass: 'hall',
        wall: WallSide.EAST,
        s,
        y: 2.85,
        w,
        h: 0.66,
        out: GRILL_CANOPY_M,
      }),
    )
    .concat({
      text: 'Extra Mos',
      small: 'Kiosk',
      look: board(0xc8252c, PALE, SignLayout.FOOT),
      mass: 'hall',
      wall: WallSide.EAST,
      s: 1,
      y: 2.92,
      w: 2,
      h: 0.95,
      out: GRILL_CANOPY_M,
    }),
});

// ---------- along Jönköpingsvägen and Värdshusvägen: plans and roofs off Lantmäteriet's orthophoto; the health centre's and the pizzeria's walls off photos ----------
/**
 * The health centre, with the chemist's and a gym in the same house: a long red panelled wing under brown tiles, a flat
 * back, and a wider house across its end with the way in, towards the car park.
 */
export const HEALTH_CENTRE = landmark({
  at: [{ x: -582, z: -90 }],
  x: -615.1,
  z: -119,
  angle: 0.4021,
  main: 'front',
  masses: {
    front: box(0, 50, 3, 19, 3.1, GABLE, 3.6),
    back: box(0, 50, 18.8, 37.1, 3.4),
    wing: box(47.3, 66.3, 0, 37.1, 3.1, GABLE, 4),
    porch: box(58, 67.8, 4.5, 12.1, 3, GABLE, 2.3),
  },
  outline: [0, 3, 47.3, 3, 47.3, 0, 66.3, 0, 66.3, 4.5, 67.8, 4.5, 67.8, 12.1, 66.3, 12.1, 66.3, 37.1, 0, 37.1],
  grounds: [
    // the busstation's forecourt (#3057), off an aerial photo: asphalt from the front wall out to the trees along
    // Jönköpingsvägen, with Värdshusvägen's bus loop across it; first, so what is laid after lies on it. It reaches the
    // front mass, set back to v = 3, as far as the wing, which stands on v = 0
    { sf: Surface.ASPHALT, p: [-4, -22, 67.7, -22, 67.7, 0, 47.3, 0, 47.3, 3, -4, 3] },
    { sf: Surface.PAVING, p: rect(67.7, 71.6, 4.3, 12.3) }, // red bricks before the doors
    { sf: Surface.ASPHALT, p: rect(68, 71.6, 12.3, 36.5) },
    { sf: Surface.ASPHALT, p: rect(68, 71.6, 0.5, 4.3) },
    // the walk along the street, round the wing's corner rather than under it
    { sf: Surface.ASPHALT, p: [27, -1.6, 60, -1.6, 60, 0, 47.3, 0, 47.3, 3, 27, 3] },
  ],
  // the row along Jönköpingsvägen at the forecourt's edge, off the aerial photo (#3057): about 6.5 m apart, with a gap
  // where the shelter stands (u 35 to 40), and on past the forecourt's east end along the verge
  trees: [
    ...[-1, 5, 11, 17, 23, 29].flatMap(u => [u, -23.5]),
    ...[46, 52.5, 59, 65.5, 72, 78.5, 85, 91.5, 98].flatMap(u => [u, -23.5]),
  ],
  signs: [
    {
      text: 'Krya På Dig',
      small: 'Vårdcentral',
      look: board(0xf3f3ee, 0x26323a),
      mass: 'porch',
      wall: WallSide.EAST,
      s: 8.7,
      y: 3.45,
      w: 3.1,
      h: 0.85,
    },
    {
      text: 'Apotek',
      look: board(0xf3f3ee, 0x1f8f5c),
      mass: 'porch',
      wall: WallSide.EAST,
      s: 6.2,
      y: 3.35,
      w: 1.3,
      h: 0.7,
    },
    {
      text: 'Två Om Dagen',
      small: 'Apotek',
      look: board(0x8c2f2a, 0x5fe06a),
      mass: 'wing',
      wall: WallSide.NORTH,
      s: 54.6,
      y: 3,
      w: 2.6,
      h: 0.6,
    },
    {
      text: 'Nyårslöftet',
      small: 'Gym',
      look: board(0xf3f3ee, 0x5d8a1f),
      mass: 'front',
      wall: WallSide.NORTH,
      s: 9,
      y: 1.7,
      w: 3,
      h: 1.2,
    },
  ],
});

/** The sports hall behind the petrol station: one tall pale hall, with the changing rooms in a low house along it and a porch. */
export const SPORTS_HALL = landmark({
  at: [{ x: -179, z: -175 }],
  x: -194.6,
  z: -203.4,
  angle: -0.0371,
  main: 'hall',
  masses: {
    hall: box(7.8, 36, 0, 48.5, 8.2, GABLE, 1.5),
    low: box(0, 8, 0, 37, 3.3),
    porch: box(-2.8, 2.2, 20.6, 25.6, 3, HIP, 1.7),
  },
  outline: [0, 0, 36, 0, 36, 48.5, 7.8, 48.5, 7.8, 37, 0, 37, 0, 25.6, -2.8, 25.6, -2.8, 20.6, 0, 20.6],
  grounds: [
    {
      sf: Surface.ASPHALT,
      p: [-6, 17, 0.1, 17, 0.1, 36.9, 7.9, 36.9, 7.9, 48.4, 21, 48.4, 21, 53, -9.5, 53, -9.5, 42, -6, 36],
    },
  ],
  signs: [
    {
      text: 'Glömt Skorna',
      small: 'Sporthall',
      look: board(0x1f4f86, PALE),
      mass: 'hall',
      wall: WallSide.WEST,
      s: 23.1,
      y: 6.1,
      w: 7,
      h: 1.3,
    },
  ],
});

/** The benches by the pizzeria's windows: the middle of each along its wall. */
export const PIZZERIA_BENCHES = [14.4, 17.2];
/**
 * The pizzeria by the main road: a yellow brick house, and before it a low front whose steep grey sheet roof comes down
 * over red panels and the way in, between two plastered corners.
 */
export const PIZZERIA = landmark({
  at: [{ x: -115, z: -42 }],
  x: -126.2,
  z: -54.1,
  angle: -0.1596,
  main: 'front',
  masses: {
    front: box(1.3, 8.2, 0.05, 26.45, 3.5),
    hall: box(8, 22.8, 0, 26.5, 6, GABLE, 1.5),
    north: box(0, 8, 0, 4.6, 3.5),
    south: box(0, 2.8, 22.9, 26.5, 3.5),
  },
  outline: [0, 0, 22.8, 0, 22.8, 26.5, 0, 26.5, 0, 22.9, 1.3, 22.9, 1.3, 4.6, 0, 4.6],
  grounds: [
    { sf: Surface.ASPHALT, p: [-9.2, 0, -0.1, 0, -0.1, 4.7, 1.4, 4.7, 1.4, 13, -12.4, 13] },
    { sf: Surface.PAVING, p: [-12.4, 13, 1.4, 13, 1.4, 22.8, -0.1, 22.8, -0.1, 27.5, -4, 27.5, -14.8, 22.5] },
  ],
  solids: PIZZERIA_BENCHES.map(v => rect(0.55, 1.2, v - 1.1, v + 1.1)),
  signs: [
    {
      text: 'Nya Gondola',
      small: 'Pizzeria',
      look: board(0x27324a, 0xf3efe6),
      mass: 'front',
      wall: WallSide.WEST,
      s: 20.4,
      y: 3.6,
      w: 4.6,
      h: 1.25,
      out: 1.15,
    },
  ],
});

// ---------- the big blocks: plans and roofs off Lantmäteriet's orthophoto, walls off what photos there are ----------
/**
 * The care home on Göransgatan: wings in yellow brick round a garden, each from its own time. Its west wing stands at
 * an angle to the rest, so it is a landmark of its own.
 */
export const CARE_HOME = landmark({
  at: [{ x: -472.9, z: -138.8 }],
  x: -491.8,
  z: -183.7,
  angle: 0.368,
  main: 'south',
  masses: {
    south: box(0, 38.6, 46.9, 64, 5, GABLE, 3.8),
    mid: box(26.4, 39.7, 17, 50, 5, GABLE, 3),
    bay: box(33, 45.6, 24, 33.6, 3.2, GABLE, 1.8),
    east: box(42.6, 76, 1.6, 15.8, 4, GABLE, 3),
    link: box(31, 44, 4.6, 17.2, 3.2, GABLE, 1.9),
    north: box(17.6, 33, 2, 17, 3.6, GABLE, 2.4),
    old: box(8.5, 23.6, 7.9, 21.3, 5.4, GABLE, 3.6),
  },
  outline: [
    0, 46.9, 26.4, 46.9, 26.4, 17, 23.6, 17, 23.6, 21.3, 8.5, 21.3, 8.5, 7.9, 17.6, 7.9, 17.6, 2, 33, 2, 33, 4.6, 42.6,
    4.6, 42.6, 1.6, 76, 1.6, 76, 15.8, 44, 15.8, 44, 17.2, 39.7, 17.2, 39.7, 24, 45.6, 24, 45.6, 33.6, 39.7, 33.6, 39.7,
    50, 38.6, 50, 38.6, 64, 0, 64,
  ],
  noPlot: true,
  grounds: [
    { sf: Surface.PAVING, p: [8.4, 21.2, 23.5, 21.2, 23.5, 16.9, 26.5, 16.9, 26.5, 47, 21, 47, 21, 27, 8.4, 27] }, // round the garden in the yard, and into the corner between the wings
    { sf: Surface.ASPHALT, p: rect(34.6, 38.6, -2.4, 4.7) }, // the way in from the street
  ],
  trees: [2, 68.6, 14.6, 68.6, 27, 68.6, 36.4, 69, 14.4, 33.6, 9.6, 39],
  signs: [
    {
      text: 'Kaffestunden',
      small: 'Äldreboende',
      look: board(0xf3f3ee, 0x26323a),
      mass: 'north',
      wall: WallSide.NORTH,
      s: 28.6,
      y: 2.9,
      w: 4.4,
      h: 0.75,
    },
  ],
});
export const CARE_HOME_WEST = landmark({
  at: [{ x: -505.7, z: -162.2 }],
  x: -506.2,
  z: -179.6,
  angle: 0.49,
  main: 'wing',
  masses: { wing: box(0, 17.5, 0, 31.4, 4, GABLE, 3.6) },
  outline: rect(0, 17.5, 0, 31.4),
  noPlot: true,
});

/** The picnic tables in front of the antique shop. */
export const ANTIQUES_TABLES = [
  { u: -1.7, v: 14.4 },
  { u: -1.7, v: 23.6 },
] as const;
/** The antique shop: a long low factory in red brick under black roofing, its front to the street in the west, and a tin hall beside it. */
export const ANTIQUES = landmark({
  at: [{ x: 126, z: -297 }],
  x: 77.5,
  z: -308.9,
  angle: 0.0512,
  main: 'hall',
  masses: {
    front: box(0, 5.3, 0, 25, 3.1),
    hall: box(5.1, 99.8, 0, 18.7, 4.2, GABLE, 0.8),
    south: box(5.1, 43, 18.5, 31.3, 3.7),
    kitchen: box(42.8, 52.4, 18.5, 27.4, 3.2),
    lantern: box(30, 34.6, 20.4, 30, 5.6),
    store: box(79.1, 94.1, 18.7, 44.9, 4.9, GABLE, 1.7),
    shed: box(84, 91.6, 44.7, 48.6, 2.5),
  },
  outline: [
    0, 0, 99.8, 0, 99.8, 18.7, 94.1, 18.7, 94.1, 44.9, 91.6, 44.9, 91.6, 48.6, 84, 48.6, 84, 44.9, 79.1, 44.9, 79.1,
    18.7, 52.4, 18.7, 52.4, 27.4, 43, 27.4, 43, 31.3, 5.1, 31.3, 5.1, 25, 0, 25,
  ],
  grounds: [
    { sf: Surface.ASPHALT, p: rect(55, 65.4, -4, 0.1) }, // to the gate towards the street in the north
    { sf: Surface.GRASS, p: rect(0, 55, -3.6, 0.1) },
    { sf: Surface.GRASS, p: rect(65.4, 96, -3.6, 0.1) },
    { sf: Surface.GRASS, p: [43, 27.3, 52.3, 27.3, 52.3, 18.6, 79.2, 18.6, 79.2, 46, 58, 44, 43, 33] },
  ],
  // open to the street along the front and the long north side
  waysIn: [
    { p: [-6, -4, -6, 38], widthM: 18 },
    { p: [-6, -4, 102, -4], widthM: 12 },
  ],
  solids: ANTIQUES_TABLES.map(({ u, v }) => rect(u - 0.8, u + 0.8, v - 0.95, v + 0.95)),
  signs: [
    {
      text: 'Prutat & Klart',
      small: 'Antikt',
      look: board(0xf3f3ee, 0x26323a),
      mass: 'front',
      wall: WallSide.WEST,
      s: 17.35,
      y: 1.75,
      w: 2.6,
      h: 0.9,
    },
  ],
});

/** The works' brick chimney, at the corner of its boiler room. */
export const WORKS_CHIMNEY = { u: 45.4, v: 53.6, r: 0.75 };
/**
 * The old works on Stockarydsvägen: a long white hall, a brick front with a tall chimney towards the road, and a third hall
 * round the yard between them. OSM has the yard as house.
 */
export const OLD_WORKS = landmark({
  at: [{ x: 595.8, z: -84.4 }],
  x: 591.4,
  z: -114.9,
  angle: 0.3173,
  main: 'hall',
  masses: {
    hall: box(0, 15.7, 5.7, 56, 5, GABLE, 1.2),
    office: box(1.8, 15.7, 55.8, 63.1, 3.1),
    front: box(18.9, 44.6, 46, 58, 3.4, GABLE, 1.5),
    store: box(18.9, 32.6, 38.6, 46.2, 3.7),
    link: box(15.5, 19.1, 39, 55, 2.9),
    rust: box(30.5, 39.2, 27, 46.2, 3.4, GABLE, 1.1),
    shed: box(30.5, 39.2, 6.4, 27.2, 4.6, GABLE, 1),
    boiler: box(39, 44.6, 40, 46.2, 3),
  },
  outline: [
    0, 5.7, 15.7, 5.7, 15.7, 38.6, 30.5, 38.6, 30.5, 6.4, 39.2, 6.4, 39.2, 40, 44.6, 40, 44.6, 58, 18.9, 58, 18.9, 55,
    15.7, 55, 15.7, 63.1, 1.8, 63.1, 1.8, 56, 0, 56,
  ],
  noPlot: true,
  grounds: [
    { sf: Surface.ASPHALT, p: [-1, -8, 48, -8, 49, 62, 37, 62, 37, 72, 30, 72, 30, 62, 19, 62, 19, 67, -1, 67] },
  ],
  waysIn: [{ p: [33.5, 60, 33.5, 74], widthM: 7 }],
  solids: [round(WORKS_CHIMNEY)],
});

/** The packages of timber by the planing works, as YARD_STACKS. */
export const PLANING_STACKS = [
  { u: 62, v: -5.8, rows: 3, cols: 2, high: 3 },
  { u: 38.4, v: 53.4, rows: 2, cols: 2, high: 3 },
  { u: 80, v: 3, rows: 8, cols: 1, high: 3 },
  { u: 4, v: 10, rows: 3, cols: 1, high: 2 },
] as const;
/** The heap of shavings under the pipes. */
export const PLANING_HEAP = { u: 40.6, v: 47.4, r: 2.6 };
/** The planing works across the road from the sawmill: dark red halls built on to each other, with pipes for the shavings over their roofs. */
export const PLANING_WORKS = landmark({
  at: [{ x: 635, z: 187 }],
  x: 600.5,
  z: 153.2,
  angle: 0.2133,
  main: 'core',
  masses: {
    west: box(0, 37.4, 17.1, 33.3, 5.8, GABLE, 1.5),
    core: box(35.4, 70.5, 18, 33.5, 5.4, GABLE, 1.6),
    north: box(49, 70.5, 0.1, 18.2, 5.8, GABLE, 1.3),
    tin: box(37.8, 49.2, 0, 14.6, 4, GABLE, 1.2),
    low: box(37.4, 49.2, 14.4, 18.2, 3.2),
    mid: box(18.8, 47.5, 33.3, 45.9, 4.7, GABLE, 1.3),
    lean: box(18.8, 32, 45.7, 51.8, 3.6),
    inner: box(51.7, 70.4, 33.3, 46, 5, GABLE, 1.4),
    south: box(51.7, 70.4, 45.8, 58.1, 5.2, GABLE, 1.4),
    east: box(70.2, 83.5, 19.8, 58.1, 5.6, GABLE, 1.6),
  },
  outline: [
    0, 17.1, 37.4, 17.1, 37.4, 0, 70.5, 0, 70.5, 19.8, 83.5, 19.8, 83.5, 58.1, 51.7, 58.1, 51.7, 33.5, 47.5, 33.5, 47.5,
    45.9, 32, 45.9, 32, 51.8, 18.8, 51.8, 18.8, 33.3, 0, 33.3,
  ],
  grounds: [
    { sf: Surface.ASPHALT, p: [-6, 2, 24, 2, 26, -13, 88, -13, 88, 70, 80, 72, 45, 54, 7, 40, 1, 35, -3, 30, -8, 4] },
  ],
  waysIn: [{ p: [-8, 26, 50, 58], widthM: 30 }], // from the track, over the yard in the south-west
  solids: [...PLANING_STACKS.map(stackOutline), round(PLANING_HEAP)],
});

// ---------- Tallåsen, Vrigstads IF's ground (#2530): plans off the map and Lantmäteriet's orthophoto, the rest off photos ----------
/** How high the clubhouse's ground floor is, and the deck on top of its north part, over the deck's base (m). */
export const CLUB_DECK_M = 2.7;
/** The deck's stairs, by the house on the west side, and how far out they reach on the ground we have (m): the real ones are five steps, up a slope the terrain data doesn't show. */
export const CLUB_STAIRS = { s: 7, w: 0.9, runM: 5.2 } as const;
/** How far the deck's railing stands in the way, just outside its edge (m). */
const DECK_RAIL_M = 0.1;
/** The ticket booth at the entrance on Industrigatan: the roof over it goes on west over the gates. */
export const CLUB_BOOTH: LandmarkMass = { u0: 20.3, u1: 22.3, v0: -79.9, v1: -77.6, eaveM: 3.35 };
/** The gates across the path, standing open: the posts they hang on, and what is free under the beam over them, over the booth's base (m). The real beam is about 2.5 m up; a tractor has to pass here. */
export const CLUB_GATE = { u0: 14.6, u1: 19.1, freeM: 3.2 } as const;
/** The white board behind the A-plan's south goal, its foot `upM` over the ground (m). */
export const CLUB_SCOREBOARD = { u: 48.9, v: 61.9, w: 3, h: 1.5, upM: 1.35 } as const;
export const CLUB_TABLES = [{ u: 5, v: -2.6, r: 1.05 }];
const adBoard = (
  text: string,
  small: string | undefined,
  look: SignLook,
  wall: WallSide,
  s: number,
  w: number,
): LandmarkSign<'deck'> => ({ text, small, look, mass: 'deck', wall, s, y: CLUB_DECK_M + 0.42, w, h: 0.8, out: 0.13 });
/** The clubhouse's north part: a ground floor with a deck on it, which you can stand on. A landmark of its own, so its roof is the deck right up to the house's wall. */
export const CLUB_DECK = landmark({
  at: [{ x: 437.7, z: 214.7 }],
  x: 433.4,
  z: 210.5,
  angle: 0.052,
  main: 'deck',
  masses: { deck: box(0, 9, 0, 8, CLUB_DECK_M) },
  outline: rect(-0.05, 9.05, -0.05, 8.05), // a little past the walls, so no crack opens between the stairs' top step and the deck
  noPlot: true,
  doors: [{ mass: 'deck', wall: WallSide.WEST, s: CLUB_STAIRS.s, out: 0, y: CLUB_DECK_M, w: CLUB_STAIRS.w }],
  solids: [
    ...CLUB_TABLES.map(round),
    // the railing round the deck, which leaves the stairs free, and the stairs' own
    rect(-DECK_RAIL_M, 9 + DECK_RAIL_M, -DECK_RAIL_M, -0.06),
    rect(9.06, 9 + DECK_RAIL_M, -DECK_RAIL_M, 8),
    rect(7.98, 9 + DECK_RAIL_M, 8.06, 8.12), // past the house's corner, which the deck is wider than
    rect(-DECK_RAIL_M, -0.06, -DECK_RAIL_M, 6.1),
    ...[6.1, 7.9].map(v => rect(-CLUB_STAIRS.runM, -0.06, v - 0.05, v + 0.05)),
    rect(CLUB_BOOTH.u0, CLUB_BOOTH.u1, CLUB_BOOTH.v0, CLUB_BOOTH.v1),
    // the gate leaves, open between the front posts and the back ones
    rect(CLUB_GATE.u0 - 0.12, CLUB_GATE.u0 + 0.12, CLUB_BOOTH.v0 - 0.1, CLUB_BOOTH.v1 + 0.1),
    rect(CLUB_GATE.u1 - 0.12, CLUB_GATE.u1 + 0.12, CLUB_BOOTH.v0 - 0.1, CLUB_BOOTH.v1 + 0.1),
    ...[-1.2, 1.2].map(e =>
      rect(CLUB_SCOREBOARD.u + e - 0.1, CLUB_SCOREBOARD.u + e + 0.1, CLUB_SCOREBOARD.v - 0.1, CLUB_SCOREBOARD.v + 0.1),
    ),
  ],
  // the sponsors' boards, which are the deck's railing towards the pitches: invented names, where real ones hang
  signs: [
    adBoard(
      'Bullkalas',
      'Kaffe & kakor',
      { ...board(0xf4f4f2, 0xb3262b), face: SignFace.WRITTEN },
      WallSide.NORTH,
      3.5,
      2,
    ),
    adBoard('Sladdis', 'El på riktigt', board(0x3c3183, 0xffffff), WallSide.NORTH, 5.6, 2),
    adBoard('Grävlings Grus', undefined, board(0xf4f4f2, 0x3b4a5a, SignLayout.FOOT), WallSide.NORTH, 7.8, 2.2),
    adBoard('Spån&Splitter', undefined, board(0xf4f4f2, 0x2c6b45, SignLayout.FOOT), WallSide.EAST, 1.4, 2.3),
    adBoard('Däckarn', 'Hjul & sånt', board(0xe0622a, 0x1f1f1f), WallSide.EAST, 3.9, 2),
    adBoard('Fiket', undefined, { ...board(0xf4f4f2, 0xc9518c), face: SignFace.ROUND }, WallSide.EAST, 6.4, 2),
  ],
});
/** The clubhouse itself, in the deck's frame: changing rooms below, the club's rooms above, and a glazed porch out on the deck. */
export const CLUB_HOUSE = landmark({
  at: [{ x: 435.9, z: 229 }],
  x: CLUB_DECK.x,
  z: CLUB_DECK.z,
  angle: CLUB_DECK.angle,
  main: 'house',
  masses: { house: box(-0.95, 7.9, 8, 25.7, 4.6, GABLE, 1.45), porch: box(5.7, 7.9, 6.4, 8, 4.7) },
  outline: [-0.95, 8, 5.7, 8, 5.7, 6.4, 7.9, 6.4, 7.9, 25.7, -0.95, 25.7], // the map has a gap to the deck, which the orthophoto hasn't
  noPlot: true,
});
/** The small red shed north of the cabin, in its frame. It isn't in OSM: where its roof is in the orthophoto, by the wood's edge, its size from two photos. */
export const CLUB_SHED: LandmarkMass = {
  u0: -0.9,
  u1: 3.3,
  v0: -9.3,
  v1: -6.1,
  eaveM: 2.1,
  roof: { kind: GABLE, riseM: 1.1 },
};
/** The tall pines by the shed and behind the cabin, `h` tall (m): each on a crown at the wood's edge in Lantmäteriet's orthophoto, roughly. */
export const CLUB_PINES = [
  // at the wood's edge north of the shed
  { u: 1.7, v: -16.5, h: 17 },
  { u: -0.8, v: -20.8, h: 15.5 },
  { u: 6.5, v: -24.5, h: 16 },
  // the wood behind, which the map ends south of here
  { u: 6.7, v: -30.0, h: 17 },
  { u: -0.7, v: -27.4, h: 18.5 },
  { u: 3.6, v: -21.9, h: 16 },
  { u: -7.4, v: -22.1, h: 17.5 },
  { u: -3.2, v: -15.5, h: 18 },
  { u: -2.1, v: -9.6, h: 16.5 },
  { u: -10.3, v: -13.4, h: 19 },
  { u: -8.5, v: -5.9, h: 17 },
  { u: -16.6, v: -6.1, h: 18 },
  { u: -9.6, v: 1.7, h: 17.5 },
  { u: -16.6, v: 2.7, h: 18.5 },
  { u: -17.2, v: 17.7, h: 17 },
  { u: -17.8, v: 12.5, h: 18 },
  { u: -10.9, v: 22.9, h: 16.5 },
  { u: -2.1, v: 23.2, h: 18 },
] as const;
/** The red cabin up behind the clubhouse, with an open porch in its long side. */
export const CLUB_CABIN = landmark({
  at: [{ x: 421.9, z: 230.2 }],
  x: 415.8,
  z: 227.1,
  angle: -0.545,
  main: 'cabin',
  masses: { cabin: box(0, 7.13, 0, 11.57, 2.45, GABLE, 1.55) },
  noPlot: true,
  solids: [
    rect(CLUB_SHED.u0, CLUB_SHED.u1, CLUB_SHED.v0, CLUB_SHED.v1),
    ...CLUB_PINES.map(p => round({ ...p, r: 0.3 })),
  ],
});

/** The black canopy's piers over Pingstkyrkan's forecourt, and its flower bed. */
const PINGST_PIERS = [1.75, 6.2, 10.7, 15.2, 19.75];
/**
 * Pingstkyrkan on Mejerigatan: a steep nave with its gable to the street, and a low flat part to the east. Modelled in
 * Blender on these masses (tools/buildings/free_churches.py), so a change here is a change there. The canopy is in the
 * model alone, as you walk in under it.
 */
export const PINGSTKYRKAN = landmark({
  at: [{ x: 158, z: 78 }],
  x: 149,
  z: 61.9,
  angle: 0.0593,
  main: 'nave',
  floor: [12, 28],
  noPlot: true,
  masses: {
    nave: box(0.2, 11.8, 0, 28.2, 2.9, GABLE, 8.5),
    low: box(11.5, 19.7, 0, 27, 3.45),
    corner: box(16.3, 19.7, 20, 28.2, 3.45), // beside the way in, which is set back
  },
  outline: [0.2, 0, 19.7, 0, 19.7, 28.2, 16.3, 28.2, 15.3, 27, 11.8, 27, 11.8, 28.2, 0.2, 28.2],
  grounds: [{ sf: Surface.PAVING, p: rect(0.4, 20.6, 28.2, 37.2) }],
  solids: [...PINGST_PIERS.map(u => rect(u - 0.25, u + 0.25, 30.57, 31.07)), rect(4.2, 9.2, 33.6, 35.6)],
  signs: [], // its name is in the model
});

/**
 * Missionskyrkan on Sigfridsvägen: the nave and the lower chapel before it with their gables to the street, a two-storey
 * house across, and low parts round it to the car park. Modelled in Blender on these masses, as Pingstkyrkan is.
 */
export const MISSIONSKYRKAN = landmark({
  at: [{ x: 38, z: 268 }],
  x: 27.1,
  z: 254.3,
  angle: 0.1755,
  main: 'nave',
  floor: [24, 15.5],
  noPlot: true,
  masses: {
    nave: box(0, 12, 5, 20.9, 3.2, GABLE, 7.8),
    chapel: box(0.3, 9.7, 0, 10, 3, GABLE, 5.6),
    house: box(11, 24, 6, 15.5, 5.7, GABLE, 3.6),
    entrance: box(9.6, 21.4, 1.6, 6.2, 3.3),
    annex: box(21.4, 33.8, 3.45, 13.5, 3, HIP, 1.35),
    wing: box(11, 33.8, 12.5, 20.9, 3, GABLE, 2.5),
  },
  outline: [0, 5, 0.3, 5, 0.3, 0, 9.7, 0, 9.7, 1.6, 21.4, 1.6, 21.4, 3.45, 33.8, 3.45, 33.8, 20.9, 0, 20.9],
  grounds: [
    { sf: Surface.ASPHALT, p: [10.4, -3, 35, -3, 35, 21, 33.9, 21, 33.9, 3.3, 21.5, 3.3, 21.5, 1.4, 10.4, 1.4] },
  ],
  solids: [rect(2, 10.2, -2.15, -0.1)], // the ramp up to the chapel, with its railing
  signs: [],
});

// ---------- by Slättsjön (#2602): OSM's outline, the walls and roofs off Lantmäteriet's orthophoto ----------
/**
 * The red shed between Slättsjövägen and the bathing place's grass, OSM way 57935194: two low falu-red wooden sheds end
 * to end under grey roofs, as the photo has them, on OSM's outline. A door each towards the grass (a guess: the photo
 * shows only the roofs). Nothing inside yet; #2605's ice-cream kiosk may open a hatch in it.
 */
const SLATTSJON_FRAME = { x: -624.2, z: -906.7, angle: 1.0249 };
/** The bathing place's picnic tables and its bin, in the shed's frame, which draws them (src/world/slattsjon.ts has where they stand). */
export const SLATTSJON_TABLES = PICNIC_TABLES.map(t => inFrame(SLATTSJON_FRAME, t.x, t.z));
export const SLATTSJON_BIN = inFrame(SLATTSJON_FRAME, BIN.x, BIN.z);
export const SLATTSJON_SHED = landmark({
  at: [{ x: -617.55, z: -900.28 }],
  ...SLATTSJON_FRAME,
  main: 'south',
  noPlot: true,
  masses: {
    north: box(0, 8.9, -4.67, 0, 2.4, GABLE, 0.9),
    south: box(8.9, 17.9, -4.67, 0, 2.4, GABLE, 0.9),
  },
  solids: [...SLATTSJON_TABLES.map(t => ({ ...t, r: 1.2 })), { ...SLATTSJON_BIN, r: 0.3 }].map(round),
});

export const LANDMARKS: readonly Landmark[] = [
  CHURCH,
  INN,
  TORGET_3,
  TORGET_1,
  TORGET_5,
  TORGET_8,
  TORGET_9,
  BANK_HOUSE,
  MILL_HALL,
  MILL_STORE,
  MILL_PLANER,
  MILL_DRYING,
  MILL_HOUSE,
  MILL_SOUTH,
  MILL_STACKS,
  SCHOOL,
  FOUNDRY,
  WOOD_WORKS,
  WAREHOUSE,
  SIGN_WORKS,
  GRILL_KIOSK,
  HEALTH_CENTRE,
  SPORTS_HALL,
  PIZZERIA,
  CARE_HOME,
  CARE_HOME_WEST,
  ANTIQUES,
  OLD_WORKS,
  PLANING_WORKS,
  CLUB_DECK,
  CLUB_HOUSE,
  CLUB_CABIN,
  PINGSTKYRKAN,
  MISSIONSKYRKAN,
  SLATTSJON_SHED,
];

/** The world point at (u, v) in a landmark's frame, or any other frame with an origin and an angle. */
export function landmarkPoint(frame: Pick<Landmark, 'x' | 'z' | 'angle'>, u: number, v: number) {
  return fromFrame(frame, u, v); // a new point each time: callers spread it
}

/** The highest ground at a mass's corners, which its heights count from (m), as BuildingShape's `hi`; or the ground at the landmark's `floor`. */
export function massBase(l: Landmark, m: LandmarkMass, heightfield: Pick<Heightfield, 'heightAt'>) {
  if (l.floor) {
    const p = landmarkPoint(l, ...l.floor);
    return heightfield.heightAt(p.x, p.z);
  }
  let hi = -Infinity;
  for (const u of [m.u0, m.u1])
    for (const v of [m.v0, m.v1]) {
      const p = landmarkPoint(l, u, v);
      hi = Math.max(hi, heightfield.heightAt(p.x, p.z));
    }
  return hi;
}

/** How high a mass's roof is over its own base at (u, v) in the frame (m), carried on past its walls for the overhang. */
export function massRoofAt({ u0, u1, v0, v1, eaveM, roof }: LandmarkMass, u: number, v: number) {
  if (!roof) return eaveM;
  const w = u1 - u0,
    d = v1 - v0,
    half = Math.min(w, d) / 2,
    fromU = Math.min(u - u0, u1 - u),
    fromV = Math.min(v - v0, v1 - v),
    // how far in from the eave: across a gable roof, or from the nearest of a hip roof's four
    inM = roof.kind === HIP ? Math.min(fromU, fromV) : w >= d ? fromV : fromU;
  return eaveM + (roof.riseM * Math.min(inM, half)) / half;
}

/** a point on the outline is on the mass beside it, for all the rounding in the map's corners (m) */
const MASS_LAP_M = 0.4;

/** The roof over a landmark, in the terrain's heights: its highest mass at that point. For Roofs.setHeight. */
export function landmarkRoofAt(l: Landmark, heightfield: Pick<Heightfield, 'heightAt'>) {
  const masses = Object.values(l.masses).map(m => ({ m, base: massBase(l, m, heightfield) })),
    lowest = Math.min(...masses.map(({ m, base }) => base + m.eaveM)),
    c = Math.cos(l.angle),
    s = Math.sin(l.angle);
  return ({ x, z }: { x: number; z: number }) => {
    const u = (x - l.x) * c + (z - l.z) * s,
      v = (z - l.z) * c - (x - l.x) * s;
    let top = -Infinity;
    for (const { m, base } of masses)
      if (u > m.u0 - MASS_LAP_M && u < m.u1 + MASS_LAP_M && v > m.v0 - MASS_LAP_M && v < m.v1 + MASS_LAP_M)
        top = Math.max(top, base + massRoofAt(m, u, v));
    return top === -Infinity ? lowest : top; // never lower than a roof: feet over it would walk through the wall
  };
}

/** the steps at a door: about how high each is, how far out the top one reaches and each one below it, and how much wider than the door they are on each side (m) */
const STEP_RISE_M = 0.18,
  TOP_STEP_M = 0.75,
  STEP_M = 0.32,
  STEPS_WIDER_M = 0.35;
/** where in front of a door the ground is measured that its steps come down to (m) */
export const STEPS_GROUND_M = 0.9;

/** The steps from a door's foot at `y` down to `ground`, the top one first: how high each is, how far out from the wall it reaches, and half their width at a door `w` wide (m). */
export function doorSteps(y: number, ground: number, w: number) {
  const n = Math.max(1, Math.round((y - ground) / STEP_RISE_M));
  return {
    halfM: w / 2 + STEPS_WIDER_M,
    treads: Array.from({ length: n }, (_, i) => ({ y: y - (i * (y - ground)) / n, outM: TOP_STEP_M + i * STEP_M })),
  };
}

const _w = { s: 0, out: 0 };
/** How a point of the frame lies to a wall: how far along it, and how far out from it. Written into `_w`, as it runs for every foot and wheel near a door each frame. */
const fromWall = ({ u0, u1, v0, v1 }: LandmarkMass, wall: WallSide, u: number, v: number) => {
  switch (wall) {
    case WallSide.NORTH:
      _w.s = u;
      _w.out = v0 - v;
      break;
    case WallSide.SOUTH:
      _w.s = u;
      _w.out = v - v1;
      break;
    case WallSide.WEST:
      _w.s = v;
      _w.out = u0 - u;
      break;
    case WallSide.EAST:
      _w.s = v;
      _w.out = u - u1;
      break;
  }
  return _w;
};
/** The way back: the point of the frame at `s` along a wall and `out` from it. */
const besideWall = ({ u0, u1, v0, v1 }: LandmarkMass, wall: WallSide, s: number, out: number) => {
  switch (wall) {
    case WallSide.NORTH:
      return [s, v0 - out];
    case WallSide.SOUTH:
      return [s, v1 + out];
    case WallSide.WEST:
      return [u0 - out, s];
    case WallSide.EAST:
      return [u1 + out, s];
  }
};

/** How high the step at (x, z) is at one of the landmarks' `doors`, in the terrain's heights (m); null where there is none, or where it would be no higher than the ground. */
export function landmarkSteps(
  heightfield: Pick<Heightfield, 'heightAt'>,
  /** what a foot stands on without the steps: the terrain, or the path or road laid on it (m) */
  groundAt = (x: number, z: number) => heightfield.heightAt(x, z),
) {
  const stairs = LANDMARKS.flatMap((l: Landmark) =>
    (l.doors ?? []).map(({ mass, wall, s, out, y, w }) => {
      const m = l.masses[mass],
        [u, v] = besideWall(m, wall, s, out + STEPS_GROUND_M),
        foot = landmarkPoint(l, u, v),
        steps = doorSteps(massBase(l, m, heightfield) + y, heightfield.heightAt(foot.x, foot.z), w);
      return { l, m, wall, s, out, foot, ...steps, reachM: steps.halfM + steps.treads[steps.treads.length - 1].outM };
    }),
  );
  return (x: number, z: number) => {
    for (const { l, m, wall, s, out, foot, halfM, treads, reachM } of stairs) {
      if (Math.abs(x - foot.x) > reachM || Math.abs(z - foot.z) > reachM) continue; // nearly every foot and wheel is far away
      const c = Math.cos(l.angle),
        n = Math.sin(l.angle),
        dx = x - l.x,
        dz = z - l.z,
        at = fromWall(m, wall, dx * c + dz * n, dz * c - dx * n),
        o = at.out - out;
      if (o < 0 || Math.abs(at.s - s) > halfM) continue;
      for (const t of treads)
        if (o <= t.outM) {
          // a door whose foot is at or under the ground in front of it has its one tread buried, as the drawing does
          if (t.y > groundAt(x, z)) return t.y;
          break;
        }
    }
    return null;
  };
}

const landmarkLampGroups = () => [
  { name: 'church-lantern', l: CHURCH, at: CHURCH_LANTERNS, y: CHURCH_LANTERN_M, rangeM: LANTERN_RANGE_M },
  { name: 'school-bollard', l: SCHOOL, at: SCHOOL_BOLLARDS, y: BOLLARD_LAMP_M, rangeM: BOLLARD_RANGE_M },
  { name: 'foundry-lamp', l: FOUNDRY, at: FOUNDRY_LAMPS, y: FOUNDRY_LAMP_M, rangeM: LANTERN_RANGE_M },
];

/** The light in the landmarks' own lamps, as more of the street's lamps (furniture/placement.ts `lampEmitters`). */
export const landmarkLamps = () =>
  landmarkLampGroups().flatMap(({ name, l, at, y, rangeM }) =>
    at.map(({ u, v }, i) => {
      const { x, z } = landmarkPoint(l, u, v);
      return {
        id: `${name}:${i}`,
        x,
        y: y + HALO_DROP_M, // its halo belongs in the glass, not under it
        z,
        footX: x,
        footZ: z,
        direction: [0, -1, 0] as const,
        coneDeg: LANTERN_CONE_DEG,
        rangeM,
        poolAcrossM: lampPoolAcrossM({ coneDeg: LANTERN_CONE_DEG, y, rangeM }),
      };
    }),
  );

/** The buildings of `data.b` that are part of a landmark, by index. */
export function landmarksByBuilding(buildings: readonly Building[]) {
  const byBuilding = new Map<number, Landmark>();
  for (const l of LANDMARKS)
    for (const { x, z } of l.at) {
      const i = buildings.findIndex(b => pointInPolygon(b.p, x, z));
      if (i >= 0) byBuilding.set(i, l);
    }
  return byBuilding;
}

/** The house fronts that get a plot: not those of a landmark nobody lives in. A front has its building's own outline. */
export function withoutBareLandmarks<F extends { outline: readonly number[] }>(
  fronts: readonly F[],
  buildings: readonly Building[],
) {
  const bare = new Set([...landmarksByBuilding(buildings)].flatMap(([i, l]) => (l.noPlot ? [buildings[i].p] : [])));
  return fronts.filter(f => !bare.has(f.outline as number[]));
}

const inWorld = (l: Landmark, p: readonly number[]) =>
  p.flatMap((u, k) => (k % 2 ? [] : Object.values(landmarkPoint(l, u, p[k + 1]))));

/**
 * How tall the things beside the landmarks stand in the physics world (m): the café chairs' backs reach 1.08 m, the
 * lowest that fills its outline, and the car's body, from about 0.43 m up, can't ride over it as it could a lower box.
 * The taller ones (the tank, the silo, the stacks) stop a car as well at this height.
 */
const LANDMARK_SOLID_M = 1.1;

/** The things beside the landmarks that stop you. */
export const landmarkSolids = (): StandingSolid[] =>
  LANDMARKS.flatMap(l => (l.solids ?? []).map(p => ({ p: inWorld(l, p), heightM: LANDMARK_SOLID_M })));

/** The landmarks' ways in, for industrialFences. */
export const landmarkWaysIn = () =>
  LANDMARKS.flatMap(l => (l.waysIn ?? []).map(({ p, widthM }) => ({ p: inWorld(l, p), widthM })));

/**
 * The world with each landmark's building as high as its main mass, so the signs on it hang where its storeys leave
 * room, with its own outline where it has one, and with the ground laid round them.
 */
export function withLandmarks(mapped: WorldData): WorldData {
  const data = withTorgetGround(mapped);
  const b = data.b.slice(),
    pa = (data.pa ?? []).slice(),
    land = data.l.slice(),
    t = (data.t ?? []).slice();
  for (const l of LANDMARKS) {
    const i = b.findIndex(o => pointInPolygon(o.p, l.at[0].x, l.at[0].z)); // the church's tower keeps its own
    if (i < 0) continue;
    b[i] = { ...b[i], h: l.masses[l.main].eaveM, ...(l.outline && { p: inWorld(l, l.outline) }) };
    // mown grass, as a pitch: painted over industrial land, and nothing plants its own trees on it, as on GRASS
    for (const { sf, p } of l.grounds ?? [])
      if (sf === Surface.GRASS) land.push({ k: LandUse.PITCH, p: inWorld(l, p) });
      else pa.push({ i: 0, p: inWorld(l, p), sf, k: ParkingKind.SURFACE, forecourt: true });
    t.push(...inWorld(l, l.trees ?? []));
  }
  return withChurchyard({ ...data, b, pa, l: land, t });
}
