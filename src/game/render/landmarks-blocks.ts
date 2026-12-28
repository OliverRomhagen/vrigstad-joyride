// The village's big blocks, drawn on their masses (world/landmarks.ts) as landmarks.ts draws the rest, which lists them:
// the care home, the antique shop, the old works on Stockarydsvägen and the planing works. Plans and roofs are off the
// orthophoto. The walls are off photos of the shop's front, the works and the planing works from the air, and the care
// home's garden; the windows and gates on the sides no photo showed are guesses.
import * as THREE from 'three';
import {
  ANTIQUES,
  ANTIQUES_TABLES,
  CARE_HOME,
  CARE_HOME_WEST,
  type LandmarkMass,
  massRoofAt,
  OLD_WORKS,
  PLANING_HEAP,
  PLANING_STACKS,
  PLANING_WORKS,
  SLATTSJON_BIN,
  SLATTSJON_SHED,
  SLATTSJON_TABLES,
  WallSide,
  WORKS_CHIMNEY,
} from '#world/landmarks';
import { HOUSE_WHITE } from './house-meshes';
import type { LandmarkModel, MassLook, Paint, PaneLook } from './landmark-kit';
import {
  gateIn,
  groundBy,
  Heading,
  outBy,
  picnicTable,
  RUST,
  roofLights,
  SHEET_BLACK,
  spread,
  stacks,
} from './landmark-parts';
import type { Corner } from './shell-face';

const { NORTH, SOUTH, WEST, EAST } = WallSide;
const YELLOW_BRICK = '#cfae72',
  RED_BRICK = '#a85c46',
  TILES_BROWN = '#7d4b3b',
  TILES_RED = '#b5493a',
  TIN = '#b7bec0',
  STEEL = '#c3cacc',
  WOOD_GREY = '#7a7063';

/** A flat-topped dormer with a window, `w` wide round `s`, its front `inM` in from the wall. */
function dormer(m: LandmarkModel, mass: LandmarkMass, side: WallSide, s: number, w: number, inM: number, k: Paint) {
  const wall = m.wall(mass, side),
    at = (d: number): Corner => wall.at(s, 0, -d),
    y = (d: number) => m.base(mass) + massRoofAt(mass, at(d)[0], at(d)[2]),
    foot = y(inM) - 0.2,
    top = foot + 1.75;
  m.board(k, wall, s - w / 2, s + w / 2, foot, top, -inM, -inM - 2.6);
  m.board(TILES_RED, wall, s - w / 2 - 0.15, s + w / 2 + 0.15, top, top + 0.14, -inM + 0.25, -inM - 2.7);
  m.window({ ...wall, at: (a, b, out) => wall.at(a, b, out - inM) }, s, foot + 0.45, w - 0.6, 1.1, { panes: [2, 1] });
}

/** A row of balconies along a wall under an eave: white slabs and railings, a post at each end. */
function balcony(m: LandmarkModel, mass: LandmarkMass, side: WallSide, s0: number, s1: number, y: number) {
  const w = m.wall(mass, side),
    g = groundBy(m, w, (s0 + s1) / 2) - 0.6;
  m.board(HOUSE_WHITE, w, s0, s1, y - 0.2, y, 1.5);
  m.board('#e4ddcb', w, s0, s1, y + 0.1, y + 1, 1.5, 1.42);
  for (const s of [s0 + 0.1, (s0 + s1) / 2, s1 - 0.1])
    m.board(HOUSE_WHITE, w, s - 0.08, s + 0.08, g, m.base(mass) + mass.eaveM, 1.52, 1.34); // past the railing's face, not in it
}

export function careHome(m: LandmarkModel) {
  const { south, mid, bay, east, link, north, old } = CARE_HOME.masses,
    brick: MassLook = { wall: YELLOW_BRICK, trim: HOUSE_WHITE, plinth: '#a59c8c' },
    pane: PaneLook = { panes: [2, 1], frame: '#f4f1e6', frameM: 0.1 };
  for (const mass of [south, mid]) m.mass(mass, { ...brick, roof: TILES_BROWN });
  m.mass(old, { ...brick, roof: TILES_BROWN, gable: '#e7d9b5' });
  for (const mass of [bay, east]) m.mass(mass, { ...brick, roof: TILES_RED });
  for (const mass of [link, north]) m.mass(mass, { ...brick, wall: '#8c3a30', roof: TILES_RED, boards: true });
  const y = m.base(south),
    rows = (mass: LandmarkMass, side: WallSide, at: readonly number[], floors = 2) => {
      for (let f = 0; f < floors; f++)
        m.windowsAt(m.wall(mass, side), at, m.base(mass) + 0.8 + f * 2.45, 1.5, 1.25, pane);
    };
  // the wing along the main road, and the one between it and the street
  rows(south, SOUTH, spread(1, 37.6, 11));
  rows(south, NORTH, spread(1, 25.4, 7));
  rows(south, WEST, [50.4, 55.4, 60.4]);
  rows(south, EAST, [51.4, 55.4]);
  for (const s of [12.8, 21]) dormer(m, south, SOUTH, s, 3.4, 0.6, HOUSE_WHITE);
  m.window(m.wall(south, WEST), 55.4, y + 5.5, 1.5, 1.3, pane);
  m.window(m.wall(south, EAST), 55.4, y + 5.5, 1.5, 1.3, pane);
  balcony(m, south, EAST, 57.4, 63.4, y + 2.55);
  rows(mid, WEST, spread(22, 46, 7));
  rows(mid, EAST, [19, 22, ...spread(34.6, 46, 4)]);
  balcony(m, mid, EAST, 34.4, 46, m.base(mid) + 2.55);
  rows(bay, EAST, [26.4, 28.8, 31.2], 1);
  // the red-roofed wing to the east, its porch at the end
  rows(east, NORTH, spread(44, 75, 9), 1);
  rows(east, SOUTH, spread(46, 75, 9), 1);
  rows(east, EAST, [4.4, 13], 1);
  dormer(m, east, NORTH, 58, 3.6, 0.5, HOUSE_WHITE);
  const end = m.wall(east, EAST);
  m.door(end, 8.7, groundBy(m, end, 8.7), 1.1, '#6d4a36', { glazed: true });
  // the oldest house, with dormers to both sides and a glass roof over the patio behind it
  rows(old, NORTH, [10.4, 13.6], 2);
  rows(old, WEST, [11, 14.6, 18.2]);
  for (const s of [12, 16, 20]) for (const side of [NORTH, SOUTH]) dormer(m, old, side, s, 2.2, 1.6, TILES_RED);
  const patio = m.wall(old, SOUTH),
    p = m.base(old);
  m.windowsAt(patio, spread(9.4, 23, 4), p + 0.5, 2.4, 1.9, { ...pane, panes: [3, 1], shop: true });
  const glass = (d: number): Corner[] => [
    patio.at(8.6, p + 2.9 + d, 0),
    patio.at(23.4, p + 2.9 + d, 0),
    patio.at(23.4, p + 2.45 + d, 4.4),
    patio.at(8.6, p + 2.45 + d, 4.4),
  ];
  m.hull('#dfe8ea', glass(0), glass(0.08));
  for (const s of [8.8, 13.6, 18.4, 23.2]) m.board(HOUSE_WHITE, patio, s - 0.06, s + 0.06, p - 1.5, p + 2.5, 4.3, 4.18);
  // the way in from the street
  const way = m.wall(link, NORTH);
  m.door(way, 36.6, groundBy(m, way, 36.6), 1.8, '#e8ebe8', { glazed: true });
  m.board(TILES_RED, way, 34.8, 38.4, m.base(link) + 2.75, m.base(link) + 2.9, 1.8);
  for (const s of [35, 38.2])
    m.board(HOUSE_WHITE, way, s - 0.07, s + 0.07, m.base(link) - 1.5, m.base(link) + 2.75, 1.7, 1.56);
  rows(north, NORTH, [19.6, 22.6], 1);
  rows(north, WEST, [4.6], 1);
  // planters in grey brick in the garden, and a bench by each
  for (const [u, v] of [
    [16, 40],
    [11, 30],
  ]) {
    const g = m.ground(u, v);
    m.box('#9b9a95', u - 1.5, u + 1.5, g - 0.4, g + 0.6, v - 0.8, v + 0.8);
    m.box('#5d7a3f', u - 1.35, u + 1.35, g + 0.55, g + 0.85, v - 0.65, v + 0.65);
    m.box(WOOD_GREY, u - 0.9, u + 0.9, g + 0.4, g + 0.47, v + 1.3, v + 1.75);
    for (const e of [-0.7, 0.7]) m.box(SHEET_BLACK, u + e - 0.04, u + e + 0.04, g - 0.2, g + 0.4, v + 1.35, v + 1.7);
  }
  for (const u of [6, 18, 30]) m.chimney(south, u, 53, 0.8, 0.7, '#6f5a50');
  m.chimney(mid, 33, 27, 0.9, 0.8, '#6f5a50');
}

export function careHomeWest(m: LandmarkModel) {
  const { wing } = CARE_HOME_WEST.masses,
    y = m.base(wing),
    pane: PaneLook = { panes: [2, 1], frame: '#f4f1e6', frameM: 0.1 };
  m.mass(wing, { wall: YELLOW_BRICK, roof: TILES_RED, trim: HOUSE_WHITE, plinth: '#a59c8c' });
  const garden = m.wall(wing, EAST);
  m.windowsAt(garden, spread(9, 30.4, 6), y + 0.8, 1.5, 1.25, pane);
  m.windowsAt(m.wall(wing, WEST), spread(1, 30.4, 9), y + 0.8, 1.5, 1.25, pane);
  for (const side of [NORTH, SOUTH]) {
    m.windowsAt(m.wall(wing, side), [4, 13.5], y + 0.8, 1.5, 1.25, pane);
    m.window(m.wall(wing, side), 8.75, y + 4.7, 1.5, 1.2, pane);
  }
  m.chimney(wing, 8.75, 12, 0.9, 0.7, '#6f5a50');
}

export function antiques(m: LandmarkModel) {
  const { front, hall, south, kitchen, lantern, store, shed } = ANTIQUES.masses,
    brick: MassLook = { wall: RED_BRICK, roof: SHEET_BLACK, trim: SHEET_BLACK, plinth: '#a3a29c', overhangM: 0.25 },
    high: PaneLook = { panes: [4, 1], frame: '#f1f0ea' };
  for (const mass of [front, hall, south, kitchen]) m.mass(mass, brick);
  // the shop's front: a window, and a door of old boards under a white gabled porch
  const w = m.wall(front, WEST),
    y = m.base(front),
    door = groundBy(m, w, 20.2);
  m.window(w, 15, y + 0.85, 1.9, 1.5, { panes: [1, 1], frame: '#f4f3ee', frameM: 0.13, shop: true });
  m.window(w, 7, y + 0.85, 1.9, 1.5, { panes: [1, 1], frame: '#f4f3ee', frameM: 0.13, shop: true });
  m.window(w, 19.6, door, 0.45, 2.1, { panes: [1, 4], frame: '#5c4630', shop: true });
  m.door(w, 20.5, door, 1.1, '#8a6238', { frame: '#5c4630' });
  const porch: [Corner, Corner, Corner, Corner] = [
    w.at(18.95, door + 2.42, 1.45),
    w.at(20.2, door + 3.12, 1.45),
    w.at(20.2, door + 3.12, 1.45),
    w.at(21.45, door + 2.42, 1.45),
  ];
  m.quad(HOUSE_WHITE, w.normal, ...porch);
  for (const [s, e] of [
    [18.85, -1],
    [21.55, 1],
  ]) {
    m.board(HOUSE_WHITE, w, s - 0.06, s + 0.06, door - 0.3, door + 2.4, 1.45, 1.33);
    const slope = (d: number): Corner[] => [
      w.at(s + e * 0.25, door + 2.22 + d, 0),
      w.at(20.2, door + 3.12 + d, 0),
      w.at(20.2, door + 3.12 + d, 1.65),
      w.at(s + e * 0.25, door + 2.22 + d, 1.65),
    ];
    m.hull(HOUSE_WHITE, slope(0), slope(0.1), SHEET_BLACK);
  }
  for (const { u, v } of ANTIQUES_TABLES) picnicTable(m, u, v, Heading.V, WOOD_GREY);
  // the old factory: its windows high up, and gates towards the street
  const street = m.wall(hall, NORTH),
    h = m.base(hall);
  m.windowsAt(street, [...spread(8, 53, 9), 70, 75, 88, 93.6], h + 2.2, 3, 1.1, high);
  for (const s of [60, 81.4]) gateIn(m, street, s, 3.6, 3.4, '#9fa6a6');
  m.windowsAt(m.wall(hall, SOUTH), spread(54, 78, 5), h + 2.2, 3, 1.1, high);
  m.windowsAt(m.wall(hall, EAST), [5, 13.6], h + 2, 2.6, 1.1, high);
  const back = m.wall(south, SOUTH);
  m.windowsAt(back, [15.4, 21, 26.6, 38.6], m.base(south) + 1.7, 3, 1.1, high);
  gateIn(m, back, 32.6, 3, 2.8, '#9fa6a6');
  m.door(back, 11, groundBy(m, back, 11), 1.1, '#6b7173');
  m.windowsAt(m.wall(kitchen, EAST), [21, 24.6], m.base(kitchen) + 1.3, 1.6, 1.1, high);
  // on the roofs: the raised light, and rows of roof lights where the two roofs meet
  m.mass(lantern, { wall: '#c9ced0', roof: SHEET_BLACK, trim: '#e4e8e9', plinth: null });
  m.windowsAt(m.wall(lantern, WEST), spread(20.6, 29.8, 4), m.base(lantern) + 4.3, 1.9, 0.9, high);
  for (const s of [24.8, 34.6, 44.6])
    for (const e of [-1.45, 1.45]) {
      const u = s + e,
        top = m.base(hall) + massRoofAt(hall, u, 15.6);
      m.box('#dfe6e8', u - 1.3, u + 1.3, top, top + 0.55, 14.8, 16.4);
    }
  // the tin hall
  m.mass(store, { wall: '#d8d9d4', roof: '#e3e7e8', trim: '#c4c9ca', plinth: '#a3a29c', boards: true });
  gateIn(m, m.wall(store, EAST), 25, 3.6, 3.8, '#9fa6a6');
  m.door(m.wall(store, EAST), 34, groundBy(m, m.wall(store, EAST), 34), 1, '#6b7173');
  m.windowsAt(m.wall(store, WEST), [26, 32, 38], m.base(store) + 2.6, 2.4, 1, high);
  m.mass(shed, { wall: '#5f5a52', roof: SHEET_BLACK, trim: SHEET_BLACK, plinth: null, boards: true });
}

export function oldWorks(m: LandmarkModel) {
  const { hall, office, front, store, link, rust, shed, boiler } = OLD_WORKS.masses,
    white = '#e9e8e2',
    cream = '#e0c98d',
    y = m.base(hall),
    f = m.base(front),
    band: PaneLook = { panes: [4, 1], frame: '#6d7476' },
    small: PaneLook = { panes: [2, 1], frame: '#f1f0ea' };
  m.mass(hall, { wall: white, roof: SHEET_BLACK, trim: '#5d6365', plinth: '#a3a29c' });
  m.mass(office, { wall: white, roof: SHEET_BLACK, trim: '#5d6365', plinth: '#a3a29c' });
  m.windowsAt(m.wall(hall, EAST), spread(8, 38, 7), y + 2.7, 3.2, 1.1, band);
  m.windowsAt(m.wall(hall, WEST), spread(8, 54, 10), y + 2.7, 3.2, 1.1, band);
  gateIn(m, m.wall(hall, NORTH), 5.4, 4, 3.8, '#9fa6a6');
  m.door(m.wall(hall, NORTH), 11.4, groundBy(m, m.wall(hall, NORTH), 11.4), 1, '#6b7173');
  const road = m.wall(office, SOUTH);
  m.windowsAt(road, [4.4, 9, 13], m.base(office) + 1, 2, 1.2, small);
  m.windowsAt(m.wall(office, WEST), [58, 61], m.base(office) + 1, 1.6, 1.2, small);

  // the brick front, its gable plastered, under a tin roof gone to rust at one end
  m.mass(front, { wall: RED_BRICK, roof: TIN, trim: '#8d9496', plinth: '#a3a29c' });
  const gable = m.wall(front, EAST);
  m.board(cream, gable, 46, 58, f - 1, f + 3.35, 0.04);
  m.quad(
    cream,
    gable.normal,
    gable.at(46, f + 3.35, 0.04),
    gable.at(58, f + 3.35, 0.04),
    gable.at(52, f + 4.86, 0.04),
    gable.at(52, f + 4.86, 0.04),
  );
  m.windowsAt(outBy(gable, 0.04), [48.6], f + 1, 1.8, 1.3, small); // on the plaster's face, not in it
  const brickWall = m.wall(front, SOUTH);
  m.windowsAt(brickWall, [21, 24.4, 27.8, 37.4, 40, 42.8], f + 1, 1.8, 1.3, small);
  m.door(brickWall, 33.4, groundBy(m, brickWall, 33.4), 1.6, '#6b7173', { glazed: true });
  m.board(white, brickWall, 31.6, 35.2, f + 2.6, f + 2.8, 1.6);
  m.mass(store, { wall: white, roof: '#dfe4e5', trim: '#c4c9ca', plinth: '#a3a29c' });
  m.mass(link, { wall: white, roof: RUST, trim: '#8d9496', plinth: '#a3a29c' });
  gateIn(m, m.wall(store, NORTH), 25.6, 3.4, 2.9, '#9fa6a6');

  // round the yard: a shed open to the east under rust, and a black-roofed hall in cream sheet
  m.mass(rust, { wall: cream, roof: '#a4553c', trim: RUST, plinth: '#a3a29c' });
  m.mass(shed, { wall: cream, roof: SHEET_BLACK, trim: '#5d6365', plinth: '#a3a29c', boards: true });
  gateIn(m, m.wall(rust, EAST), 33, 5, 2.9, '#4a4f52');
  gateIn(m, m.wall(shed, EAST), 22.6, 5, 3.9, '#4a4f52');
  gateIn(m, m.wall(shed, WEST), 12, 4, 3.8, '#9fa6a6');
  m.windowsAt(m.wall(shed, WEST), [18, 23], m.base(shed) + 2.4, 2.4, 1, band);
  m.windowsAt(m.wall(rust, WEST), [30, 34.4], m.base(rust) + 1.4, 2.2, 1, band);
  m.mass(boiler, { wall: '#5f5a52', roof: SHEET_BLACK, trim: SHEET_BLACK, plinth: null });
  const { u, v, r } = WORKS_CHIMNEY,
    g = m.ground(u, v);
  m.cylinder('#a4553c', u, v, g - 0.5, g + 12.5, r, r * 0.68, 12);
  m.cylinder('#5b3a30', u, v, g + 12.5, g + 12.9, r * 0.78, r * 0.78, 12);
  m.cylinder(SHEET_BLACK, u, v, g + 7, g + 7.12, r * 0.88, r * 0.88, 12);
  // the fans on the long roof
  for (const [a, b, up] of [
    [11.6, 43.6, 1.1],
    [13.2, 46, 1.5],
    [13.8, 48.6, 1.2],
  ]) {
    const top = y + massRoofAt(hall, a, b);
    m.box(STEEL, a - 0.6, a + 0.6, top - 0.1, top + up, b - 0.7, b + 0.7);
  }
}

/** A pipe through points of the frame, `r` thick, with a bend's joint at each. */
function pipe(m: LandmarkModel, k: Paint, r: number, points: readonly Corner[]) {
  const up = new THREE.Vector3(0, 1, 0),
    a = new THREE.Vector3(),
    b = new THREE.Vector3();
  for (let i = 1; i < points.length; i++) {
    a.set(...points[i - 1]);
    b.set(...points[i]);
    const d = b.clone().sub(a),
      len = d.length(),
      g = new THREE.CylinderGeometry(r, r, len, 10, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize()));
    const c = a.add(b).multiplyScalar(0.5);
    m.solid(k, g, c.x, c.y, c.z);
    m.solid(k, new THREE.SphereGeometry(r * 1.04, 10, 6), ...points[i]);
  }
}

export function planingWorks(m: LandmarkModel) {
  const { west, core, north, tin, low, mid, lean, inner, south, east } = PLANING_WORKS.masses,
    red: MassLook = {
      wall: '#7b302b',
      roof: SHEET_BLACK,
      trim: SHEET_BLACK,
      plinth: '#a3a29c',
      boards: true,
      overhangM: 0.2,
    },
    band: PaneLook = { panes: [3, 1], frame: '#e8e8e2' },
    grey = '#d3d5d0';
  for (const mass of [west, core, north, low, mid, lean, inner, south, east]) m.mass(mass, red);
  m.mass(tin, { ...red, roof: '#a9b2b6', trim: RUST });
  roofLights(m, north, [NORTH, SOUTH], 3, 3.4, 5.4);
  roofLights(m, east, [WEST, EAST], 6, 3.6, 5.2);
  for (const mass of [inner, south]) roofLights(m, mass, [NORTH, SOUTH], 2, 3, 4.6);

  // gates where the trucks load, and windows between them
  const yard = m.wall(west, NORTH),
    b = m.base(west);
  for (const s of [7, 26]) gateIn(m, yard, s, 4.4, 4.4, grey);
  m.windowsAt(yard, [13.4, 17, 20.6], b + 2.4, 2.4, 1.1, band);
  gateIn(m, m.wall(west, WEST), 25.2, 5, 4.6, grey);
  gateIn(m, m.wall(west, SOUTH), 9.4, 4.4, 4.4, grey);
  for (const s of [55, 65]) gateIn(m, m.wall(north, NORTH), s, 4.4, 4.4, grey);
  m.windowsAt(m.wall(north, EAST), [4, 8, 12], m.base(north) + 2.4, 2.4, 1.1, band);
  m.windowsAt(m.wall(tin, NORTH), [40.6, 46.4], m.base(tin) + 1.1, 1.6, 1.2, { ...band, panes: [2, 1] });
  m.door(m.wall(tin, NORTH), 43.5, groundBy(m, m.wall(tin, NORTH), 43.5), 1.1, grey, { glazed: true });
  m.windowsAt(m.wall(tin, WEST), [3.4, 7, 10.6], m.base(tin) + 1.1, 1.8, 1.2, { ...band, panes: [2, 1] });
  const side = m.wall(east, EAST);
  for (const s of [27, 50]) gateIn(m, side, s, 4.4, 4.4, grey);
  m.windowsAt(side, [33, 36.6, 40.2, 43.8], m.base(east) + 2.4, 2.4, 1.1, band);
  gateIn(m, m.wall(east, SOUTH), 76.8, 4.4, 4.4, grey);
  gateIn(m, m.wall(east, NORTH), 77, 4.4, 4.4, grey);
  gateIn(m, m.wall(south, SOUTH), 62.6, 4.4, 4.4, grey);
  m.door(m.wall(south, SOUTH), 56, groundBy(m, m.wall(south, SOUTH), 56), 1.1, grey);
  gateIn(m, m.wall(mid, WEST), 39.6, 4.4, 3.8, grey);
  m.windowsAt(m.wall(lean, SOUTH), spread(19.4, 31.6, 3), m.base(lean) + 1.4, 2.2, 1, band);

  // the shavings: pipes from the halls over the roofs to a blue cyclone, and the heap under it
  const { u, v, r } = PLANING_HEAP,
    g = m.ground(u, v),
    top = m.base(core) + 9.4,
    blue = '#2f5fae',
    cu = 42.6,
    cv = 49.6;
  m.cylinder('#d7b684', u, v, g - 0.3, g + 1.9, r, 0.3, 12);
  m.cylinder(blue, cu, cv, g + 6.4, g + 8.6, 1.1, 1.1, 12);
  m.cylinder(blue, cu, cv, g + 3.9, g + 6.4, 0.3, 1.1, 12);
  for (const [a, c] of [
    [-0.9, -0.9],
    [0.9, -0.9],
    [0.9, 0.9],
    [-0.9, 0.9],
  ])
    m.beam(STEEL, [cu + a, m.ground(cu + a, cv + c) - 0.2, cv + c], [cu + a, g + 7, cv + c], 0.14);
  pipe(m, STEEL, 0.34, [
    [60, m.base(north) + massRoofAt(north, 60, 9) - 0.2, 9],
    [60, top, 9.4],
    [35.6, top, 45],
    [cu, g + 8, cv],
  ]);
  pipe(m, STEEL, 0.28, [
    [66, m.base(south) + massRoofAt(south, 66, 51) - 0.2, 51],
    [66, top - 1, 51],
    [57, top - 1, 42],
    [47, top - 1, 42],
    [cu, g + 7.4, cv],
  ]);
  for (const [a, c] of [
    [52.6, 20.4],
    [45.7, 30.4],
  ])
    m.beam(STEEL, [a, m.base(core) + massRoofAt(core, a, c) - 0.1, c], [a, top, c], 0.12);
  // up out of the lean-to's roof and along it, resting on the lid (eave + 0.24), the pipe's 0.35 and a hair over it
  const onLean = m.base(lean) + lean.eaveM + 0.24 + 0.36;
  pipe(m, blue, 0.35, [
    [23, m.base(lean) + lean.eaveM, 48.8],
    [23, onLean, 48.8],
    [34, onLean, 48.8],
    [cu, g + 7, cv],
  ]);
  for (const { u: a, v: c, rows, cols, high } of PLANING_STACKS) stacks(m, a, c, rows, cols, high);
}

/** Slättsjön's shed: falu-red boards, black corners, grey roofs, a plain door each towards the grass. */
export function slattsjonShed(m: LandmarkModel) {
  for (const shed of Object.values(SLATTSJON_SHED.masses)) {
    m.mass(shed, {
      wall: '#8a2622',
      roof: '#77797a',
      trim: '#2a2726',
      corners: '#1e1c1b',
      plinth: '#8b8c86',
      boards: true,
    });
    const grass = m.wall(shed, NORTH),
      s = (shed.u0 + shed.u1) / 2;
    m.door(grass, s, groundBy(m, grass, s), 1, '#7d2420', { frame: '#1e1c1b' });
  }
  // the picnic tables, orange-brown wood on dark steel, along the shed's frame; and the bin
  for (const { u, v } of SLATTSJON_TABLES) picnicTable(m, u, v, Heading.U, '#a8643a', '#45494b');
  const { u, v } = SLATTSJON_BIN,
    at = m.ground(u, v);
  m.cylinder('#3f6b45', u, v, at - 0.1, at + 0.85, 0.26, 0.3, 12);
  m.cylinder('#2f4f35', u, v, at + 0.85, at + 0.95, 0.32, 0.32, 12);
}
