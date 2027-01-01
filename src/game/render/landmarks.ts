// The village's landmarks, hand-built from photos of them on the masses in world/landmarks.ts: the church, the inn, the
// houses round Torget, Gamla Bankgården and the sawmill. No real shop's name or logo is on them: the signs are the
// invented ones every shop here gets (world/signage.ts). Built from landmark-kit.ts's parts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Grave } from '#world/churchyard';
import type { Heightfield } from '#world/heightfield';
import {
  ANTIQUES,
  BANK_HOUSE,
  BOLLARD_LAMP_M,
  CARE_HOME,
  CARE_HOME_WEST,
  CHURCH,
  CHURCH_LANTERN_M,
  CHURCH_LANTERNS,
  CLUB_CABIN,
  CLUB_DECK,
  CLUB_HOUSE,
  FOUNDRY,
  FOUNDRY_LAMP_M,
  FOUNDRY_LAMPS,
  GRILL_KIOSK,
  HEALTH_CENTRE,
  INN,
  INN_POOL,
  INN_TABLES,
  type Landmark,
  type LandmarkMass,
  landmarkPoint,
  MILL_DRYING,
  MILL_HALL,
  MILL_HOUSE,
  MILL_PLANER,
  MILL_SILO,
  MILL_SOUTH,
  MILL_STACKS,
  MILL_STORE,
  MILL_TANK,
  massRoofAt,
  OLD_WORKS,
  PIZZERIA,
  PLANING_WORKS,
  SCHOOL,
  SCHOOL_BOLLARDS,
  SIGN_WORKS,
  SLATTSJON_SHED,
  SPORTS_HALL,
  TORGET_1,
  TORGET_3,
  TORGET_3_WALL,
  TORGET_5,
  TORGET_8,
  TORGET_9,
  TORGET_9_TABLES,
  TROLLEY_SHED,
  WAREHOUSE,
  WallSide,
  WOOD_WORKS,
  YARD_STACKS,
} from '#world/landmarks';
import { SALON_DOOR, SALON_STEP_DOWN_M, SALON_U0_M, SALON_WINDOW, salonRoom } from '#world/salon';
import { col } from '#world/three-legacy';
import { drawChurchyard } from './churchyard';
import { HOUSE_SHELLS_MATERIAL } from './house-materials';
import { boardSeamMaterial, HOUSE_WHITE } from './house-meshes';
import { bakeInkEdges } from './ink-edges';
import { INK_ANY_DISTANCE_FLAG, INK_FLAG, INK_NO_FEET_FLAG } from './ink-flag';
import { type FreeChurchModels, freeChurches } from './landmark-glb';
import { LandmarkModel, type MassLook, type Paint, type PaneLook, type Wall } from './landmark-kit';
import {
  flagpole,
  gate,
  outBy,
  parasol,
  RUST,
  roofPatch,
  SHEET_BLACK,
  SHEET_RED,
  solarPanels,
  spread,
  stacks,
  TIMBER,
  table,
} from './landmark-parts';
import { antiques, careHome, careHomeWest, oldWorks, planingWorks, slattsjonShed } from './landmarks-blocks';
import { healthCentre, pizzeria, sportsHall } from './landmarks-civic';
import { clubCabin, clubDeck, clubhouse } from './landmarks-tallasen';
import { foundry, grillKiosk, school, signWorks, warehouse, woodWorks } from './landmarks-works';
import type { LitWindows } from './lit-windows';
import type { Corner } from './shell-face';
import { INK_CREASE_DEG } from './toon-style';
import type { WindowSpill } from './window-spill';

const { NORTH, SOUTH, WEST, EAST } = WallSide;

/** The inn's solar panels, a darker blue than the health centre's. */
const INN_PANELS = '#2b3442';

/** A small gabled front on a wall: `w` wide round `s`, standing `out` m from it, from `y0` to its own eave and ridge. */
function gablet(
  m: LandmarkModel,
  wall: Wall,
  { s, w, y0, eave, rise, out }: { s: number; w: number; y0: number; eave: number; rise: number; out: number },
  k: Paint,
  roof: Paint,
) {
  m.board(k, wall, s - w / 2, s + w / 2, y0, eave, out);
  const gable = (o: number): Corner[] => [
    wall.at(s - w / 2, eave, o),
    wall.at(s + w / 2, eave, o),
    wall.at(s, eave + rise, o),
    wall.at(s, eave + rise, o),
  ];
  m.hull(k, gable(0), gable(out));
  for (const e of [-1, 1]) {
    const half = w / 2 + 0.3,
      low = eave - (0.3 * rise) / (w / 2),
      ring = (up: number): Corner[] => [
        wall.at(s + e * half, low + up, -0.4),
        wall.at(s, eave + rise + up, -0.4),
        wall.at(s, eave + rise + up, out + 0.25),
        wall.at(s + e * half, low + up, out + 0.25),
      ];
    m.hull(roof, ring(0), ring(0.16));
  }
}

/** A cross standing at (u, v) from height `y`. */
function cross(m: LandmarkModel, u: number, v: number, y: number, h: number, k: Paint) {
  const t = h * 0.09;
  m.box(k, u - t, u + t, y, y + h, v - t, v + t);
  m.box(k, u - h * 0.3, u + h * 0.3, y + h * 0.6, y + h * 0.6 + 2 * t, v - t, v + t);
}

/** A dormer with a shed roof along a slope: its front `inM` in from the wall and up to `top` m, from `s0` to `s1`. Its front wall. */
function shedDormer(
  m: LandmarkModel,
  mass: LandmarkMass,
  side: WallSide,
  { s0, s1, inM, top }: { s0: number; s1: number; inM: number; top: number },
  look: { wall: Paint; roof: Paint },
): Wall {
  const wall = outBy(m.wall(mass, side), -inM),
    base = m.base(mass),
    roofAt = (inwards: number) => {
      const [u, , v] = wall.at((s0 + s1) / 2, 0, -inwards);
      return base + massRoofAt(mass, u, v);
    },
    slope = 0.28,
    y = base + top,
    // how far in the dormer's roof meets the house's
    back = (y - roofAt(0)) / (roofAt(1) - roofAt(0) - slope),
    // the wall's own thickness goes in under the roof
    ring = (h: (inwards: number) => number, o = 0): Corner[] => [
      wall.at(s0 - o, h(-o), o),
      wall.at(s1 + o, h(-o), o),
      wall.at(s1 + o, h(back), -back),
      wall.at(s0 - o, h(back), -back),
    ],
    slab = (inwards: number) => y + slope * inwards;
  m.hull(look.wall, ring(roofAt), ring(slab));
  m.hull(
    HOUSE_WHITE,
    ring(slab, 0.4),
    ring(i => slab(i) + 0.2, 0.4),
    look.roof,
  );
  return wall;
}

// ---------- the church ----------
function church(m: LandmarkModel) {
  const { nave, chancel, tower } = CHURCH.masses,
    white = '#efece3',
    roof = '#4a423d',
    eaveLine = '#8a4a36',
    dark = '#2a2421',
    gold = '#d9ab3c',
    stone = '#8b8a84',
    y = m.base(nave),
    glass: PaneLook = { arched: true, panes: [2, 5], bars: '#5c5a55', frame: '#f7f5ee', frameM: 0.14 };
  m.mass(nave, { wall: white, roof, trim: eaveLine, plinth: stone });
  m.mass(chancel, { wall: white, roof, trim: eaveLine, plinth: stone });
  m.mass(tower, { wall: white, roof, trim: dark, plinth: stone, overhangM: 0.2 });

  /** two narrow arched windows under one wall's stretch */
  const pair = (w: Wall, s: number, foot: number, width: number, h: number, look = glass) =>
    m.windowsAt(w, [s - width * 0.62, s + width * 0.62], foot, width, h, look);
  for (const { mass, wall, s, out, y: up, w } of CHURCH.doors ?? []) {
    const of = CHURCH.masses[mass];
    m.door(outBy(m.wall(of, wall), out), s, m.base(of) + up, w, dark, {
      h: mass === 'tower' ? 3.1 : 2.9,
      frame: '#dedacf',
    });
  }
  for (const side of [WEST, EAST]) {
    const w = m.wall(nave, side);
    for (const s of [-34.5, -28, -15.6, -9]) pair(w, s, y + 2.1, 1.15, 3.7);
    // the side door, under its own gable
    gablet(m, w, { s: -21.8, w: 3.6, y0: y - 1, eave: y + 6.3, rise: 2.3, out: 0.5 }, white, eaveLine);
    const front = outBy(w, 0.5);
    pair(front, -21.8, y + 4.3, 0.75, 1.7, { ...glass, panes: [1, 3] });
  }
  for (const s of [3.3, 17.8]) m.window(m.wall(nave, NORTH), s, y + 2.4, 1.3, 3.6, glass);
  for (const s of [2.4, 18.7]) m.window(m.wall(nave, SOUTH), s, y + 2.4, 1, 3, glass);
  m.chimney(nave, 10.55, -6.3, 0.9, 1.3, dark);

  // the chancel: a big pair of windows to each side, and crosses on its gables
  const c = m.base(chancel);
  pair(m.wall(chancel, SOUTH), 10.55, c + 1.7, 1.7, 4.6);
  for (const side of [WEST, EAST]) {
    const w = m.wall(chancel, side);
    gablet(m, w, { s: -2.3, w: 3.9, y0: c - 1, eave: c + 5.4, rise: 1.9, out: 0.25 }, white, eaveLine);
    pair(outBy(w, 0.25), -2.3, c + 1.7, 1.25, 3.8);
  }
  cross(m, 10.55, 0.35, c + 8.9, 1.4, dark);

  // the tower: a string course, the belfry's louvres, the frieze, a clock under a gable on every side
  const t = m.base(tower),
    { u0, u1, v0, v1 } = tower,
    um = (u0 + u1) / 2,
    vm = (v0 + v1) / 2,
    eave = t + tower.eaveM;
  const around = (k: Paint, y0: number, y1: number, out: number) =>
    m.box(k, u0 - out, u1 + out, t + y0, t + y1, v0 - out, v1 + out);
  around(dark, 15.4, 15.75, 0.18);
  around(white, 21.7, 21.95, 0.12);
  around(white, 22.7, 23.3, 0.22);
  for (const side of Object.values(WallSide)) {
    const w = m.wall(tower, side),
      s = side === NORTH || side === SOUTH ? um : vm;
    pair(w, s, t + 16.1, 1.25, 4.3, {
      arched: true,
      glass: '#1f1b1a',
      frame: dark,
      frameM: 0.08,
      bars: '#4c3d33',
      panes: [1, 12],
      dark: true,
    });
    for (const at of spread(s - 4.2, s + 4.2, 11)) m.board(white, w, at - 0.17, at + 0.17, t + 21.95, t + 22.7, 0.2);
    gablet(m, w, { s, w: 2.7, y0: eave - 0.9, eave: eave + 1.1, rise: 1.5, out: 0.3 }, white, dark);
    clock(m, outBy(w, 0.3), s, eave + 0.75, 1.02, dark, gold);
    if (side !== SOUTH && side !== NORTH) {
      m.window(w, s, t + 2.6, 1.3, 3.4, glass);
      m.window(w, s, t + 9.2, 0.9, 1.7, { ...glass, panes: [2, 3] });
    }
  }
  for (const u of [u0 + 0.25, u1 - 0.25])
    for (const v of [v0 + 0.25, v1 - 0.25]) {
      m.box(white, u - 0.42, u + 0.42, eave - 0.6, eave + 1.2, v - 0.42, v + 0.42);
      m.solid(dark, new THREE.ConeGeometry(0.72, 1.3, 4).rotateY(Math.PI / 4), u, eave + 1.85, v);
      m.solid(gold, new THREE.SphereGeometry(0.13, 8, 6), u, eave + 2.55, v);
    }
  const top = eave + (tower.roof?.riseM ?? 0);
  m.solid(gold, new THREE.SphereGeometry(0.32, 10, 8), um, top + 0.25, vm);
  cross(m, um, vm, top + 0.4, 2.4, gold);

  // the west-work's portal, which faces the road to the north
  const n = m.wall(tower, NORTH),
    p = outBy(n, 0.7);
  gablet(m, n, { s: um, w: 5, y0: t - 1, eave: t + 6.1, rise: 2.5, out: 0.7 }, white, dark);
  pair(p, um, t + 4.1, 1.15, 2, { ...glass, panes: [2, 3] });
  cross(m, um, v0 - 0.6, t + 8.7, 1, dark);
  gablet(m, n, { s: um, w: 1.9, y0: t + 10.2, eave: t + 12.5, rise: 0.9, out: 0.2 }, white, dark);
  m.window(outBy(n, 0.2), um, t + 10.4, 0.9, 2, { ...glass, panes: [2, 3] });
  for (const { u, v } of CHURCH_LANTERNS) {
    const g = m.ground(u, v);
    m.cylinder(dark, u, v, g - 0.2, g + 2.7, 0.06, 0.05, 6);
    m.box(dark, u - 0.19, u + 0.19, g + CHURCH_LANTERN_M + 0.2, g + CHURCH_LANTERN_M + 0.26, v - 0.19, v + 0.19);
  }
}

/** A clock on a wall: a dark face in a gold ring, gold marks at the hours, at five past ten. */
function clock(m: LandmarkModel, w: Wall, s: number, y: number, r: number, dark: Paint, gold: Paint) {
  const SIDES = 20,
    disc = (k: Paint, radius: number, out: number) => {
      const at = (i: number) => {
        const a = (i / SIDES) * 2 * Math.PI;
        return w.at(s + radius * Math.cos(a), y + radius * Math.sin(a), out);
      };
      for (let i = 0; i < SIDES; i += 2) m.quad(k, w.normal, w.at(s, y, out), at(i), at(i + 1), at(i + 2));
    },
    // a bar from the middle outwards, turned `turn` of a whole one clockwise from noon, as seen from outside the wall
    right = w.normal[0] * w.along[2] - w.normal[2] * w.along[0] > 0 ? -1 : 1,
    hand = (turn: number, from: number, to: number, half: number, out: number) => {
      const a = turn * 2 * Math.PI,
        [cu, cy] = [Math.sin(a) * right, Math.cos(a)],
        at = (along: number, side: number) =>
          w.at(s + cu * along + cy * side * right, y + cy * along - cu * side * right, out);
      m.quad(gold, w.normal, at(from, -half), at(to, -half), at(to, half), at(from, half));
    };
  disc(gold, r, 0.05);
  disc(dark, r * 0.88, 0.08);
  for (let i = 0; i < 12; i++) hand(i / 12, r * 0.68, r * 0.82, r * (i % 3 ? 0.03 : 0.055), 0.1);
  hand(10 / 12 + 5 / 720, 0, r * 0.45, r * 0.05, 0.12);
  hand(5 / 60, 0, r * 0.66, r * 0.035, 0.12);
}

// ---------- the inn ----------
function inn(m: LandmarkModel) {
  const { house, veranda, terrace, kitchen, corridor, north, porch, pavilion, link, west, neck, south } = INN.masses,
    red = '#8a2622',
    tile = '#c2552f',
    oldTile = '#a4543c',
    white = HOUSE_WHITE,
    wood = '#b58a5c',
    brick = '#9b4633',
    y = m.base(house),
    wall: MassLook = { wall: red, roof: tile, corners: white, boards: true },
    wing: MassLook = { ...wall, roof: oldTile };
  m.mass(house, { ...wall, corners: undefined });
  for (const side of [NORTH, SOUTH]) {
    const w = m.wall(house, side),
      s = (house.u0 + house.u1) / 2;
    m.bargeboards(house, side, white, 0.3, 26);
    // the gable's own windows: the triangle at the top, a double one, a small one and one to each side
    const peak = (half: number, foot: number, top: number, out: number): Corner[] => [
      w.at(s - half, y + foot, out),
      w.at(s + half, y + foot, out),
      w.at(s, y + top, out),
      w.at(s, y + top, out),
    ];
    m.hull(white, peak(1.75, 8.6, 10.6, 0), peak(1.75, 8.6, 10.6, 0.08));
    const [a, b, c, d] = peak(1.3, 8.78, 10.28, 0.1);
    m.quad('#26323a', w.normal, a, b, c, d);
    m.board(white, w, s - 0.04, s + 0.04, y + 8.7, y + 10.3, 0.12);
    m.window(w, s, y + 6.9, 2.2, 1.25, { panes: [4, 2] });
    m.window(w, s, y + 4.9, 1.5, 0.85, { panes: [2, 1] });
    m.windowsAt(w, [s - 4.1, s + 4.1], y + 4.2, 1.35, 1.75, { panes: [2, 2] });
  }
  // the veranda, all glazed doors, round the north gable
  m.mass(veranda, { ...wall, boards: false });
  const v = m.base(veranda),
    doors: PaneLook = { panes: [2, 2], frameM: 0.14, shop: true };
  for (const s of spread(veranda.u0 + 0.3, veranda.u1 - 0.3, 5))
    m.window(m.wall(veranda, NORTH), s, v + 0.2, 2.4, 2.2, doors);
  for (const side of [WEST, EAST]) m.window(m.wall(veranda, side), -58.6, v + 0.2, 2.4, 2.2, doors);

  // to the east, towards the church: a long dormer over a terrace with parasols
  const front = shedDormer(m, house, EAST, { s0: -52.5, s1: -35.5, inM: 1.7, top: 6.7 }, { wall: red, roof: tile });
  for (const s of [-51, -48.4, -38.2, -36.4]) m.window(front, s, y + 4.95, 1.25, 1.35, { panes: [2, 2] });
  for (const s of [-45, -41.8]) m.window(front, s, y + 4.5, 1.9, 1.95, { panes: [2, 2], frameM: 0.12 });
  m.mass(terrace, { wall: red, roof: wood, trim: white, overhangM: 0.1, boards: true });
  const deck = m.base(terrace) + terrace.eaveM + 0.24,
    e = m.wall(terrace, EAST);
  m.railing(
    wood,
    [
      [47, terrace.v0],
      [terrace.u1, terrace.v0],
      [terrace.u1, terrace.v1],
      [47, terrace.v1],
    ],
    deck,
  );
  for (const s of spread(terrace.v0, terrace.v1, 4)) m.window(e, s, m.base(terrace) + 0.25, 2, 2.2, doors);
  for (const s of [-46.8, -43.4, -40]) parasol(m, 48.7, s, deck, '#efe6cf');
  // and to the west, a longer dormer with a row of rooms' windows
  const rooms = shedDormer(m, house, WEST, { s0: -53, s1: -33.5, inM: 2, top: 6.5 }, { wall: red, roof: tile });
  m.windowsAt(rooms, spread(-53, -33.5, 8), y + 5.1, 1.1, 1.15, { panes: [2, 2] });
  for (const s of [-50, -47.6, -36]) m.chimney(house, 38.85 + (s < -40 ? -0.8 : 0), s, 0.95, 1.1, brick, '#6e3527');
  for (const s of [-54.6, -36.1, -33]) m.window(m.wall(house, EAST), s, y + 0.8, 1.3, 1.4, { panes: [2, 2] });
  m.mass(kitchen, { ...wall, roof: '#6d6a66', trim: white });
  m.door(m.wall(kitchen, WEST), -45, m.base(kitchen) + 0.35, 1.1, red);

  // the hotel's low wings, a window to each room
  for (const mass of [corridor, north, porch, link, west, neck, south]) {
    m.mass(mass, wing);
    const b = m.base(mass);
    for (const side of Object.values(WallSide)) {
      const alongU = side === NORTH || side === SOUTH,
        [s0, s1] = alongU ? [mass.u0, mass.u1] : [mass.v0, mass.v1];
      if (s1 - s0 < 6) continue;
      m.windowsAt(m.wall(mass, side), spread(s0, s1, Math.round((s1 - s0) / 3.6)), b + 0.95, 1.35, 1.25);
      const isGable =
        !!mass.roof && (alongU ? mass.u1 - mass.u0 < mass.v1 - mass.v0 : mass.u1 - mass.u0 > mass.v1 - mass.v0);
      if (isGable) {
        m.bargeboards(mass, side, white, 0.22, 22);
        m.window(m.wall(mass, side), (s0 + s1) / 2, b + 3.5, 1.5, 0.9, { arched: true });
      }
    }
  }
  m.door(m.wall(porch, NORTH), 0.3, m.base(porch) + 0.35, 1.9, white, { glazed: true });
  // three rows of panels about 1.15 m wide
  solarPanels(m, link, WEST, [-30, -17.5, 11], [1.2, 6.6, 3], INN_PANELS, 0.12); // facing the pool
  solarPanels(m, west, NORTH, [-22, -5, 15], [1.2, 6.6, 3], INN_PANELS, 0.12);

  // the glazed pavilion by the pool
  const g = m.base(pavilion);
  m.mass(pavilion, { wall: '#3b2f2b', roof: oldTile });
  for (const side of [NORTH, SOUTH, WEST]) {
    const [s0, s1] = side === WEST ? [pavilion.v0, pavilion.v1] : [pavilion.u0, pavilion.u1];
    m.windowsAt(m.wall(pavilion, side), spread(s0 + 0.3, s1 - 0.3, 3), g + 0.4, 2, 2.1, { panes: [2, 2] });
  }
  const pu = (pavilion.u0 + pavilion.u1) / 2,
    pv = (pavilion.v0 + pavilion.v1) / 2;
  m.solid('#dfe6e8', new THREE.ConeGeometry(0.8, 0.6, 4).rotateY(Math.PI / 4), pu, g + 5.95, pv);
  pool(m, INN_POOL);
  for (const { u, v } of INN_TABLES) table(m, u, v, '#efe6cf');
  flagpole(m, 54.6, -57, 9.5);
  flagpole(m, 54.6, -32, 9.5);
}

/** The pool behind the inn: a dark deck, a white edge and the water, level over the paving at its highest corner. */
function pool(m: LandmarkModel, { u0, u1, v0, v1 }: typeof INN_POOL) {
  const y = Math.max(m.ground(u0, v0), m.ground(u1, v0), m.ground(u0, v1), m.ground(u1, v1)) + 0.15;
  m.box('#4b4a4a', u0, u1, y - 1.5, y, v0, v1);
  m.box('#e8e6de', u0 + 3, u1 - 3, y, y + 0.06, v0 + 1.6, v1 - 1.6);
  m.quad(
    '#3fb2d6',
    [0, 1, 0],
    [u0 + 3.35, y + 0.09, v0 + 1.95],
    [u1 - 3.35, y + 0.09, v0 + 1.95],
    [u1 - 3.35, y + 0.09, v1 - 1.95],
    [u0 + 3.35, y + 0.09, v1 - 1.95],
  );
}

// ---------- the houses round Torget ----------
function torget3(m: LandmarkModel) {
  const { house, back, hall, store } = TORGET_3.masses,
    brick = '#96402f',
    white = '#ebe8e0',
    grey = '#6f7375',
    black = '#26282a',
    blue = '#2f568f',
    y = m.base(house),
    w = m.wall(house, WEST),
    shop: PaneLook = { panes: [1, 1], frame: '#d8d6d0', shop: true };
  for (const low of [back, store]) m.mass(low, { wall: brick, roof: grey });
  m.mass(house, { wall: brick, roof: grey, trim: '#d9d7d0' });
  m.mass(hall, { wall: brick, roof: grey, trim: '#d9d7d0' });
  // the white middle of the front, with the shops under a black band
  m.board(white, w, -31.4, -15.9, y + 0.35, y + 5.95, 0.06);
  const front = outBy(w, 0.06);
  for (const s of [-29.4, -25.5, -21.6, -17.7]) {
    m.window(front, s, y + 4, 1.7, 1.35);
    m.awning(front, s, y + 5.55, 1.9, '#8d9396', 0.45, 0.25);
  }
  m.board(white, front, -31.4, -25.4, y + 2.75, y + 3.4, 0.14);
  m.board(black, front, -25.4, -15.9, y + 2.75, y + 3.4, 0.14);
  m.windowsAt(front, [-29.9, -26.9, -20.6, -17.5], y + 0.6, 2.5, 2.05, shop);
  m.door(front, -23.9, y + 0.35, 1.7, black, { h: 2.25, frame: '#d8d6d0', glazed: true });
  // the brick end: a bay window over a shop window with a blue awning
  m.board(white, w, -14, -10.9, y + 3.75, y + 5.65, 0.6);
  m.window(outBy(w, 0.6), -12.45, y + 3.95, 2.6, 1.5, { panes: [2, 1] });
  m.window(w, -12.45, y + 0.6, 3.6, 2.05, shop);
  m.awning(w, -12.45, y + 3.4, 3.8, blue);
  // the hall, one floor, on along the street
  const h = m.base(hall);
  for (const s of [-7.2, -2.7]) {
    m.window(m.wall(hall, WEST), s, h + 0.6, 3.4, 1.75, shop);
    m.awning(m.wall(hall, WEST), s, h + 2.95, 3.6, blue, 0.8, 0.45);
  }
  m.windowsAt(m.wall(hall, SOUTH), spread(4, 58, 9), h + 1.7, 1.8, 0.8, { panes: [3, 1] });
  m.windowsAt(m.wall(store, NORTH), spread(20, 58, 6), h + 1.7, 1.8, 0.8, { panes: [3, 1] });
  m.door(m.wall(hall, SOUTH), 30, h + 0.3, 2.6, '#5f6466', { h: 2.4 });
  for (const s of [-28.5, -21.6, -13.2]) m.window(m.wall(house, EAST), s, y + 4, 1.4, 1.3);
  for (const s of [3, 8]) m.window(m.wall(house, NORTH), s, y + 4, 1.3, 1.3);
  for (const s of [3, 8]) m.window(m.wall(house, NORTH), s, y + 0.9, 1.3, 1.3);
  m.window(m.wall(house, SOUTH), 5.5, y + 6.4, 1.2, 1);
  m.chimney(house, 5.5, -17, 1, 1.1, white, grey);
  for (const [ua, va, ub, vb] of TORGET_3_WALL) {
    const low = m.wallThrough(ub, vb, ua, va),
      len = Math.hypot(ub - ua, vb - va),
      top = Math.max(m.ground(ua, va), m.ground(ub, vb)) + 0.55;
    for (let i = 0; i < 8; i++)
      m.board(i % 2 ? '#a3a29c' : '#95958f', low, (len * i) / 8, (len * (i + 1)) / 8 - 0.02, top - 1.5, top, 0.4);
  }
}

function torget1(m: LandmarkModel) {
  const { house } = TORGET_1.masses,
    yellow = '#e6b85a',
    red = '#9c3524',
    y = m.base(house),
    s = m.wall(house, SOUTH),
    n = m.wall(house, NORTH),
    w = m.wall(house, WEST),
    shop: PaneLook = { frame: '#f1efe8', panes: [2, 1], shop: true };
  m.mass(house, { wall: yellow, roof: '#b84f2c', trim: red, corners: red });
  /** a white window with the red board under and over it */
  const win = (wall: Wall, at: number, foot: number, width: number, h: number, look?: PaneLook) => {
    m.window(wall, at, foot, width, h, look);
    m.board(red, wall, at - width / 2 - 0.1, at + width / 2 + 0.1, foot - 0.12, foot, 0.14);
    m.board(red, wall, at - width / 2 - 0.1, at + width / 2 + 0.1, foot + h, foot + h + 0.09, 0.11);
  };
  win(s, 4.2, y + 3.9, 2.3, 1.35, { panes: [4, 2] });
  for (const at of [10.6, 13.9, 17.6]) win(s, at, y + 3.9, 1.2, 1.35, { panes: [2, 2] });
  win(s, 4.2, y + 0.8, 2.3, 1.7, shop);
  win(s, 10.1, y + 0.8, 1.9, 1.7, shop);
  win(s, 14.5, y + 0.8, 1.9, 1.7, shop);
  win(s, 17.8, y + 1, 1.1, 1.3, { panes: [2, 2] });
  m.door(s, 12.35, y + 0.35, 1, red, { frame: yellow, h: 2.1 });
  for (const at of spread(0, 19.8, 5)) {
    win(n, at, y + 3.9, 1.2, 1.35, { panes: [2, 2] });
    win(n, at, y + 0.95, 1.2, 1.35, { panes: [2, 2] });
  }
  for (const at of [3, 8.6]) win(m.wall(house, EAST), at, y + 3.9, 1.2, 1.35, { panes: [2, 2] });
  win(m.wall(house, EAST), 5.8, y + 7, 1, 1, { panes: [2, 1] });
  // the porch on the west gable, with a balcony on top
  m.door(w, 5.8, y + 0.35, 1.1, red);
  m.door(w, 5.8, y + 3.35, 0.9, HOUSE_WHITE, { h: 2 });
  m.box(red, -2.2, 0, y + 3, y + 3.2, 3.6, 8);
  for (const v of [3.8, 7.8]) m.box(red, -2.1, -1.9, m.ground(-2, v) - 0.3, y + 3, v - 0.1, v + 0.1);
  m.railing(
    red,
    [
      [0, 3.7],
      [-2.1, 3.7],
      [-2.1, 7.9],
      [0, 7.9],
    ],
    y + 3.2,
  );
  m.chimney(house, 8.4, 5.8, 1.1, 1.2, red, '#7c2a1d');
}

function torget5(m: LandmarkModel) {
  const { house, entrance, store, stock } = TORGET_5.masses,
    cream = '#e8dcbc',
    tile = '#c65c33',
    red = '#b3262a',
    tan = '#c49a63',
    y = m.base(house),
    w = m.wall(house, WEST),
    shop: PaneLook = { panes: [1, 1], shop: true };
  m.mass(store, { wall: cream, roof: '#8a8580' });
  m.mass(stock, { wall: cream, roof: '#8a8580', trim: tan });
  // the store's tan edge leans out from the wall's top
  const s = m.base(store),
    { u0, u1, v0, v1 } = store,
    ring = (o: number, h: number): Corner[] => [
      [u0 - o, s + h, v0 - o],
      [u1 + o, s + h, v0 - o],
      [u1 + o, s + h, v1 + o],
      [u0 - o, s + h, v1 + o],
    ];
  m.hull(tan, ring(0.55, 3.1), ring(0.1, 4.4), '#8a8580');
  m.mass(house, { wall: cream, roof: tile, trim: '#f1ead6' });
  m.mass(entrance, { wall: cream, roof: tile, trim: '#f1ead6' });
  m.windowsAt(w, spread(-14, 4, 6), y + 4, 1.35, 1.35);
  m.board(HOUSE_WHITE, w, -14.1, 3.9, y + 2.75, y + 3.45, 0.12);
  m.board(red, w, -14.1, 3.9, y + 2.95, y + 3.25, 0.15);
  // the ground floor's windows are pasted over with pictures of fruit and greens
  for (const [i, at] of spread(-14, 3.6, 5).entries()) {
    m.board(HOUSE_WHITE, w, at - 1.25, at + 1.25, y + 0.7, y + 2.5, 0.08);
    m.board(
      ['#6c9b4a', '#d6d2c2', '#c9572f', '#4f8f5a', '#e0b64a'][i],
      w,
      at - 1.1,
      at + 1.1,
      y + 0.85,
      y + 2.35,
      0.11,
    );
    m.cylinderOn(
      w,
      at + (i % 2 ? 0.35 : -0.3),
      y + 1.55,
      0.5,
      0.14,
      ['#c8392f', '#7fae4c', '#e8c04c', '#d9702e', '#5d8f3c'][i],
    );
  }
  for (const at of spread(-38.9, -26, 4)) m.window(m.wall(house, NORTH), at, y + 4, 1.35, 1.35);
  for (const at of spread(-38.9, -26, 3)) m.window(m.wall(house, NORTH), at, y + 0.95, 1.35, 1.35);
  for (const at of [-11, -3]) m.window(m.wall(house, EAST), at, y + 4.5, 1.2, 1);
  m.chimney(house, -32.4, -6, 1, 1.1, '#9c4a35');
  const e = m.base(entrance),
    gable = m.wall(entrance, SOUTH);
  m.windowsAt(m.wall(entrance, WEST), [6.9, 11.6], e + 0.7, 2.9, 1.9, { ...shop, panes: [3, 1], frame: '#4d3b30' });
  m.door(gable, -33.7, e + 0.2, 2.6, '#d9dadb', { h: 2.35, glazed: true });
  m.windowsAt(gable, [-36.9, -30.5], e + 0.7, 1.9, 1.9, { ...shop, frame: '#4d3b30' });
  m.board(HOUSE_WHITE, gable, -35.8, -31.6, e + 3.25, e + 4.05, 0.12);
  m.board(red, gable, -35.5, -31.9, e + 3.5, e + 3.8, 0.15);
  m.windowsAt(m.wall(store, SOUTH), spread(-26, -4, 4), s + 0.7, 2.6, 1.6, { ...shop, panes: [2, 1] });
  m.door(m.wall(stock, EAST), 5, m.base(stock) + 0.3, 2.6, '#6d7072', { h: 2.6 });
  // the trolleys' shed, red with a black roof
  const shed = TROLLEY_SHED,
    g = m.ground(-27, 17);
  m.box('#8a2622', shed.u0, shed.u1, g - 0.5, g + 2.2, shed.v0, shed.v1);
  m.box('#35312f', shed.u0 - 0.3, shed.u1 + 0.3, g + 2.2, g + 2.4, shed.v0 - 0.2, shed.v1 + 0.3);
}

function torget8(m: LandmarkModel) {
  const { corner, wing } = TORGET_8.masses,
    yellow = '#c8a964',
    brown = '#6e4334',
    roof = '#33373a',
    dark = '#25282b',
    y = m.base(corner),
    look: MassLook = { wall: yellow, roof, trim: dark, plinth: '#77726a' },
    shop: PaneLook = { panes: [1, 1], shop: true };
  m.mass(corner, { ...look, open: [NORTH, WEST] });
  m.mass(wing, { ...look, wall: yellow, open: [NORTH] });
  // the corner is cut, with the entrance in it, and the walls start on either side
  const n = m.wall(corner, NORTH),
    w = m.wall(wing, WEST),
    cut = m.wallThrough(-8.5, -28.5, -11, -26),
    cutLen = Math.hypot(2.5, 2.5),
    foot = y - 3,
    eave = y + corner.eaveM;
  for (const [wall, s0, s1, k] of [
    [n, -8.5, 7.1, yellow],
    [cut, 0, cutLen, brown],
  ] as const) {
    m.quad(k, wall.normal, wall.at(s0, foot, 0), wall.at(s1, foot, 0), wall.at(s1, eave, 0), wall.at(s0, eave, 0));
    m.board('#77726a', wall, s0, s1, foot, y + 0.35, 0.05);
  }
  m.quad(dark, [0, -1, 0], [-11, eave, -28.5], [-8.5, eave, -28.5], [-8.5, eave, -26], [-11, eave, -26]);
  // brown brick between yellow piers over the shops, two windows to a panel
  for (const [wall, a, b, panels] of [
    [n, -8.4, 7, 3],
    [w, -25.9, 0, 5],
  ] as const) {
    const wide = (b - a) / panels;
    for (const [i, s] of spread(a, b, panels).entries()) {
      m.board(brown, wall, s - wide / 2 + 0.25, s + wide / 2 - 0.25, y + 3.2, y + 5.95, 0.05);
      m.windowsAt(outBy(wall, 0.05), [s - wide / 4, s + wide / 4], y + 4.1, 1.2, 1.35, { panes: [1, 1] });
      if (i === panels - 1 && wall === w) m.door(wall, s, y + 0.4, 1.1, '#e9e7e1', { glazed: true });
      else m.window(wall, s - wide / 5, y + 0.75, wide * 0.42, 1.85, shop);
      if (i === 1 && wall === n)
        m.door(wall, s + wide / 3.4, y + 0.4, 1.1, '#e9e7e1', { glazed: true }); // the pizzeria's
      else if (i < panels - 1 || wall === n) m.window(wall, s + wide / 3.4, y + 0.75, wide * 0.3, 1.85, shop);
    }
  }
  m.door(cut, cutLen / 2, y + 0.55, 1.3, '#e9e7e1', { glazed: true, h: 2.2 });
  m.window(cut, cutLen / 2, y + 3.5, 1.5, 2, { panes: [2, 1] });
  // the balcony round the corner, and the small one down the street, between the shops' signs
  balcony(m, dark, y + 3.05, [
    [-6.2, -28.5],
    [-6.2, -29.6],
    [-9.3, -30.2],
    [-12, -29.5],
    [-12.7, -26.8],
    [-12.1, -23.7],
    [-11, -23.7],
  ]);
  balcony(m, dark, y + 3.05, [
    [-11, -15],
    [-12.3, -15],
    [-12.3, -11],
    [-11, -11],
  ]);
  for (const v of [-12, -4]) m.window(m.wall(wing, EAST), v, y + 4, 1.3, 1.3);
  for (const v of [-12, -4]) m.window(m.wall(wing, EAST), v, y + 1, 1.3, 1.3);
  for (const s of [-8, -3]) m.window(m.wall(wing, SOUTH), s, y + 4, 1.3, 1.3);
  for (const s of [-24.6, -18.8]) m.window(m.wall(corner, EAST), s, y + 4, 1.3, 1.3);
  m.chimney(corner, 1.5, -21.8, 1.5, 0.9, dark);
  m.chimney(corner, -4.4, -21.8, 0.7, 0.6, dark);
}

/** A balcony with a closed front, its floor's edge through `points`, which start and end at the wall. */
function balcony(m: LandmarkModel, k: Paint, y: number, points: [number, number][]) {
  for (const [out, h] of [
    [[0, -1, 0], y - 0.18],
    [[0, 1, 0], y],
  ] as const) {
    const [a, ...rest] = points.map(([u, v]): Corner => [u, h, v]);
    for (let i = 1; i < rest.length; i++) m.quad(k, [...out], a, rest[i - 1], rest[i], rest[i]);
  }
  m.railing(k, points, y - 0.18, 1.2, true);
}

function torget9(m: LandmarkModel) {
  const { beige, white } = TORGET_9.masses,
    pale = '#e3e4de',
    sand = '#c9ae8b',
    grey = '#5c6266',
    y = m.base(white),
    n = m.wall(white, NORTH),
    old: PaneLook = { panes: [2, 3], frame: '#f4f3ee' },
    shop: PaneLook = { panes: [2, 1], frame: '#f4f3ee', shop: true };
  m.mass(white, { wall: pale, roof: '#7d3d2e', corners: '#f4f3ee', boards: true });
  m.windowsAt(n, spread(16, 52.8, 10), y + 3.95, 1.15, 1.75, old);
  // the shops, from the beige house to the ramp at the far end
  m.windowsAt(n, [19.6, 26, 29.4, 34.6, 42], y + 0.85, 2.1, 1.75, shop);
  m.windowsAt(n, [46, 51], y + 0.95, 1.2, 1.55, old);
  m.door(n, 17, y + 0.35, 1, '#cfc9bb');
  m.door(n, 22.9, y + 0.35, 1.1, grey, { glazed: true });
  m.door(n, 38.4, y + 0.35, 1.2, '#4a3a34', { glazed: true });
  m.board('#9a9c98', n, 38.4, 45.4, y - 1, y + 0.33, 1.9, 0.76); // the ramp's landing up to that door, along the wall
  m.railing(
    grey,
    [
      [39.4, -2],
      [45.4, -2],
    ],
    y + 0.33,
    0.95,
  );
  m.windowsAt(m.wall(white, SOUTH), spread(16, 52.8, 10), y + 3.95, 1.15, 1.6, old);
  m.windowsAt(m.wall(white, SOUTH), spread(16, 52.8, 7), y + 0.95, 1.15, 1.6, old);
  for (const at of [3.4, 9.5]) m.window(m.wall(white, EAST), at, y + 3.95, 1.15, 1.6, old);
  for (const at of [3.4, 9.5]) m.window(m.wall(white, EAST), at, y + 0.95, 1.15, 1.6, old);
  m.window(m.wall(white, EAST), 6.45, y + 7.1, 1, 1.1, old);
  m.chimney(white, 38, 6.45, 1.1, 1.1, '#a8402f', '#7d2f23');
  m.chimney(white, 23, 6.45, 0.7, 0.8, '#a8402f', '#7d2f23');

  const b = m.base(beige);
  // the hair salon's shop window and open door are holes in its front (#2924): render/salon.ts draws their frames,
  // the glass and the room behind them
  m.mass(beige, {
    wall: sand,
    roof: '#59443a',
    trim: '#8c7a66',
    hatches: salonHatches(salonRoom(m.heightfield).floorY - b),
  });
  const f = m.wall(beige, NORTH);
  m.windowsAt(f, spread(0.4, 15.2, 3), b + 3.75, 1.45, 1.45);
  m.window(f, 2.7, b + 0.8, 1.9, 1.65, shop);
  for (const at of [3.4, 9.5]) m.window(m.wall(beige, WEST), at, b + 3.75, 1.3, 1.3);
  for (const at of [3.4, 9.5]) m.window(m.wall(beige, WEST), at, b + 0.95, 1.3, 1.3);
  m.windowsAt(m.wall(beige, SOUTH), spread(0.4, 15.2, 3), b + 3.75, 1.3, 1.3);
  m.windowsAt(m.wall(beige, SOUTH), spread(0.4, 15.2, 3), b + 0.95, 1.3, 1.3);
  for (const { u, v } of TORGET_9_TABLES) table(m, u, v, '#c8342c');
}

/** The holes in the beige house's front for the salon's window and door (m, over the house's base, which its floor is `floorM` over). */
function salonHatches(floorM: number): NonNullable<MassLook['hatches']> {
  const { fromM, toM, sillM, headM } = SALON_WINDOW;
  return [
    { side: NORTH, s0: SALON_U0_M + fromM, s1: SALON_U0_M + toM, y0: floorM + sillM, y1: floorM + headM },
    // down into the ground: the salon's step closes it under the floor
    {
      side: NORTH,
      s0: SALON_U0_M + SALON_DOOR.fromM,
      s1: SALON_U0_M + SALON_DOOR.toM,
      y0: floorM - SALON_STEP_DOWN_M,
      y1: floorM + SALON_DOOR.headM,
      doorway: true,
    },
  ];
}

function bankHouse(m: LandmarkModel) {
  const { west, house, east } = BANK_HOUSE.masses,
    yellow = '#e6cd88',
    grey = '#cfd1cc',
    wine = '#6b2a2c',
    tile = '#7a2f28',
    y = m.base(house),
    look: MassLook = { wall: yellow, roof: tile, trim: grey, corners: grey, plinth: '#8b8579', boards: true };
  /** wine-red sashes in a pale grey casing */
  const win = (w: Wall, s: number, foot: number, width: number, h: number, panes: [number, number]) => {
    m.board(grey, w, s - width / 2 - 0.13, s + width / 2 + 0.13, foot - 0.13, foot + h + 0.13, 0.05);
    m.window(outBy(w, 0.02), s, foot, width, h, { panes, frame: wine, frameM: 0.09 });
  };
  for (const mass of [west, house, east]) m.mass(mass, look);
  for (const side of [NORTH, SOUTH])
    for (const s of spread(6.9, 24.3, 5)) {
      win(m.wall(house, side), s, y + 0.9, 1.15, 1.85, [2, 3]);
      win(m.wall(house, side), s, y + 3.7, 1.15, 1.75, [2, 3]);
    }
  for (const side of [WEST, EAST]) {
    const w = m.wall(house, side);
    m.bargeboards(house, side, grey, 0.3);
    win(w, side === EAST ? 9.4 : 2.3, y + 4.3, 1.5, 1.2, [3, 2]);
    win(w, side === EAST ? 7.4 : 4.4, y + 6.9, 0.8, 1, [2, 2]);
  }
  for (const [mass, side, s, d] of [
    [east, EAST, 26, 28.4],
    [west, WEST, 4.6, 2],
  ] as const) {
    const b = m.base(mass),
      front = m.wall(mass, SOUTH),
      gable = m.wall(mass, side);
    win(front, s, b + 1.05, 1.5, 1.4, [3, 2]);
    m.door(front, d, b + 0.35, 1.45, wine, { frame: grey, h: 2.2 });
    win(m.wall(mass, NORTH), (s + d) / 2, b + 1.05, 1.5, 1.4, [3, 2]);
    m.bargeboards(mass, side, grey, 0.26);
    win(gable, 5.85, b + 3.4, 2.4, 1, [8, 1]);
    for (const at of [3, 8.7]) win(gable, at, b + 1.05, 1.5, 1.4, [3, 2]);
  }
  for (const u of [10.5, 17.2, 23.6]) m.chimney(house, u, 5.85, 1.1, 1.7, '#a9a9a2', '#bcbcb5');
}

// ---------- the sawmill ----------

function millHall(m: LandmarkModel) {
  const { hall, office } = MILL_HALL.masses,
    y = m.base(hall),
    o = m.base(office);
  m.mass(office, { wall: '#d9d7cf', roof: SHEET_BLACK, trim: SHEET_BLACK });
  m.mass(hall, { wall: SHEET_RED, roof: SHEET_BLACK, trim: SHEET_BLACK, plinth: '#a3a29c' });
  for (const side of [WEST, EAST])
    for (const s of spread(3, 57, 6)) roofPatch(m, hall, side, '#c9d2d4', s - 0.55, s + 0.55, 3.5, 8);
  gate(m, m.wall(hall, SOUTH), 11, y, 4.6, 4.4, '#7d8285');
  gate(m, m.wall(hall, NORTH), 11, y, 4.6, 4.4, '#7d8285');
  for (const s of [9, 34]) gate(m, m.wall(hall, WEST), s, y, 4, 4.2, '#7d8285');
  m.windowsAt(m.wall(office, SOUTH), spread(23, 38, 5), o + 1.1, 1.6, 1.2);
  m.door(m.wall(office, SOUTH), 40, o + 0.35, 1, SHEET_BLACK);
  gate(m, m.wall(office, SOUTH), 44.5, o, 3.6, 3, '#565b5e');
  m.windowsAt(m.wall(office, NORTH), spread(23, 47, 6), o + 1.1, 1.6, 1.2);
  for (const { u, v, rows, cols, high } of YARD_STACKS) stacks(m, u, v, rows, cols, high);
}

function millStore(m: LandmarkModel) {
  const { shed } = MILL_STORE.masses,
    y = m.base(shed);
  m.mass(shed, { wall: '#5c4a3a', roof: RUST, trim: '#6f4636', open: [SOUTH], plinth: '#a3a29c' });
  // open to the yard: posts, dark bays and timber in most of them
  const bays = 10,
    wide = (shed.u1 - shed.u0) / bays;
  m.box('#8f8d86', shed.u0, shed.u1, y - 3, y + 0.04, shed.v0, shed.v1);
  for (let i = 0; i <= bays; i++) {
    const u = Math.min(Math.max(shed.u0 + i * wide, 0.2), shed.u1 - 0.2);
    m.box('#b9b3a6', u - 0.15, u + 0.15, y, y + shed.eaveM, shed.v1 - 0.3, shed.v1);
    m.box('#3d332b', u - 0.08, u + 0.08, y, y + shed.eaveM + 0.4, shed.v0 + 0.2, shed.v1 - 0.3);
  }
  m.box('#6f4636', shed.u0, shed.u1, y + shed.eaveM - 0.5, y + shed.eaveM, shed.v1 - 0.2, shed.v1);
  for (const i of [0, 1, 3, 4, 5, 7, 9]) stacks(m, shed.u0 + (i + 0.5) * wide, -9, 6, 1, 5, y + 0.04);
}

function millPlaner(m: LandmarkModel) {
  const { line, bay } = MILL_PLANER.masses,
    y = m.base(bay),
    l = m.base(line);
  m.mass(line, { wall: SHEET_RED, roof: SHEET_BLACK, trim: SHEET_BLACK, plinth: '#a3a29c' });
  m.mass(bay, { wall: SHEET_RED, roof: SHEET_BLACK, trim: SHEET_BLACK, open: [SOUTH], plinth: '#a3a29c' });
  // the loading bay: half the front is a gate in the sheet, half is open with timber on the rollers
  const s = m.wall(bay, SOUTH);
  m.box('#8f8d86', bay.u0, bay.u1, y - 3, y + 0.05, bay.v0, bay.v1);
  m.board(SHEET_RED, s, 0, 11.5, y - 2, y + bay.eaveM, 0, -0.2);
  gate(m, s, 6, y, 4.4, 4.2, '#3a3d3f');
  m.board(SHEET_RED, s, 11.5, 23, y + 4.4, y + bay.eaveM, 0, -0.2);
  m.board(SHEET_RED, s, 22.4, 23, y, y + 4.4, 0, -0.2);
  m.quad('#3b2b27', [0, 0, 1], [11.5, y, -11], [23, y, -11], [23, y + 5.6, -11], [11.5, y + 5.6, -11]);
  stacks(m, 14.4, -6, 4, 2, 4, y + 0.05);
  gate(m, m.wall(bay, WEST), -6.4, y, 4, 4.2, '#7d8285');
  for (const v of [-50, -36, -22]) gate(m, m.wall(line, WEST), v, l, 3.6, 3.6, '#7d8285');
  m.windowsAt(m.wall(line, EAST), spread(-58, -4, 9), l + 2.6, 2, 0.9, { panes: [3, 1] });
}

function millDrying(m: LandmarkModel) {
  const { shed } = MILL_DRYING.masses,
    y = m.base(shed),
    { u0, u1, v0, v1 } = shed,
    white = '#dfe3e2';
  m.mass(shed, { wall: '#7d6a55', gable: TIMBER, roof: RUST, trim: '#6f4636', open: [EAST, WEST], plinth: '#a3a29c' });
  roofPatch(m, shed, WEST, '#b5ada2', -30, -12, 1, 7); // the sheets that aren't rusty yet
  roofPatch(m, shed, EAST, '#a87a62', -20, -4, 3, 10);
  m.box('#8f8d86', u0, u1, y - 3, y + 0.05, v0, v1);
  for (let i = 0; i <= 6; i++) {
    const v = Math.min(Math.max(v0 + (i * (v1 - v0)) / 6, v0 + 0.2), v1 - 0.2);
    for (const u of [u0 + 0.15, u1 - 0.15]) m.box('#5e4d3d', u - 0.15, u + 0.15, y, y + shed.eaveM, v - 0.15, v + 0.15);
  }
  for (const v of [-35, -28.6, -22.2, -15.8, -9.4]) stacks(m, 3.4, v, 4, 4, 5, y + 0.05);
  // the frame of planks round the chip bins at the south end
  const s = m.wall(shed, SOUTH);
  for (const at of spread(u0, u1, 9)) m.board('#5e4d3d', s, at - 0.12, at + 0.12, y - 2, y + shed.eaveM, 0.12);
  for (const h of [1.6, 3.4, 5.2]) m.board('#5e4d3d', s, u0, u1, y + h, y + h + 0.2, 0.16);

  // the chip extraction: two cyclones on a frame over the gable, and the white ducts to and from them
  const cyclone = (u: number, v: number, r: number, foot: number) => {
    m.cylinder(white, u, v, y + foot + 2.2, y + foot + 4.6, r, r);
    m.cylinder(white, u, v, y + foot, y + foot + 2.2, 0.25, r);
    m.cylinder('#b9bfbf', u, v, y + foot + 4.6, y + foot + 5, r * 1.1, r * 0.4);
    for (const [du, dv] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      m.box(
        '#6b6f70',
        u + du * r - 0.07,
        u + du * r + 0.07,
        y + 4.5,
        y + foot + 2.6,
        v + dv * r - 0.07,
        v + dv * r + 0.07,
      );
  };
  cyclone(5, -2.4, 1.15, 7.4);
  cyclone(8.6, -2.2, 0.85, 7.6);
  const duct = (points: Corner[], r: number) =>
    m.solid(
      white,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          points.map(p => new THREE.Vector3(...p)),
          false,
          'catmullrom',
          0.25,
        ),
        points.length * 7,
        r,
        10,
      ),
      0,
      0,
      0,
    );
  duct(
    [
      [8.6, y + 11.6, -2.2],
      [8.6, y + 13.4, -2.2],
      [7.8, y + 13.9, -1],
      [7, y + 13.4, 0.9],
      [7, y + 6, 1.2],
      [7, y + 0.5, 1.2],
    ],
    0.32,
  );
  // over the yard to the hall in the south-west, on two trestles
  duct(
    [
      [5, y + 11.8, -2.4],
      [5, y + 13.2, -2.4],
      [3.6, y + 13.6, -1.2],
      [2.6, y + 11, 1.6],
      [1, y + 8.6, 4],
      [-6, y + 7.9, 13],
      [-13, y + 7.6, 22.5],
      [-15.6, y + 7.2, 26.5],
    ],
    0.38,
  );
  for (const [u, v] of [
    [-2.4, 8.4],
    [-9.5, 17.6],
  ]) {
    const g = m.ground(u, v);
    m.beam('#6b6f70', [u - 0.9, g, v + 0.6], [u, y + 7.8, v], 0.14);
    m.beam('#6b6f70', [u + 0.9, g, v - 0.6], [u, y + 7.8, v], 0.14);
  }
}

function millHouse(m: LandmarkModel) {
  const { house } = MILL_HOUSE.masses,
    y = m.base(house),
    tank = MILL_TANK,
    silo = MILL_SILO;
  m.mass(house, { wall: '#cfcabd', roof: SHEET_BLACK, trim: HOUSE_WHITE, corners: HOUSE_WHITE });
  m.windowsAt(m.wall(house, WEST), spread(-13.5, -4, 3), y + 1.1, 1.2, 1.2);
  m.windowsAt(m.wall(house, EAST), spread(-13.5, -0.5, 4), y + 1.1, 1.2, 1.2);
  m.window(m.wall(house, SOUTH), 4.45, y + 1.1, 1.4, 1.2);
  m.door(m.wall(house, WEST), -2, y + 0.35, 1, '#5b5f61');
  const t = m.ground(tank.u, tank.v),
    s = m.ground(silo.u, silo.v);
  m.cylinder('#8d9698', tank.u, tank.v, t - 1, t + 4.2, tank.r, tank.r, 28);
  m.cylinder('#aeb6b7', tank.u, tank.v, t + 4.2, t + 5, tank.r + 0.12, 0.6, 28);
  m.cylinder('#6e7678', tank.u, tank.v, t + 2, t + 2.12, tank.r + 0.05, tank.r + 0.05, 28);
  m.cylinder('#b9c1c3', silo.u, silo.v, s - 1, s + 9.6, silo.r, silo.r, 18);
  m.cylinder('#a4adaf', silo.u, silo.v, s + 9.6, s + 10.8, silo.r + 0.05, 0.25, 18);
  for (const h of [2.4, 4.8, 7.2])
    m.cylinder('#929b9d', silo.u, silo.v, s + h, s + h + 0.1, silo.r + 0.05, silo.r + 0.05, 18);
}

function millSouth(m: LandmarkModel) {
  const { hall } = MILL_SOUTH.masses,
    y = m.base(hall);
  m.mass(hall, { wall: SHEET_RED, roof: SHEET_BLACK, trim: HOUSE_WHITE, corners: HOUSE_WHITE, plinth: '#a3a29c' });
  for (const side of [WEST, EAST]) {
    for (const s of [-48, -30, -12]) gate(m, m.wall(hall, side), s, y, 4, 4, '#e2e2dc');
    m.windowsAt(m.wall(hall, side), [-55, -41, -36, -22, -18, -4], y + 1.6, 1.8, 1.2, { panes: [3, 1] });
  }
  for (const side of [NORTH, SOUTH]) gate(m, m.wall(hall, side), 12.7, y, 4.6, 4.2, '#e2e2dc');
}

const models: readonly (readonly [Landmark, (m: LandmarkModel) => void])[] = [
  [CHURCH, church],
  [INN, inn],
  [TORGET_3, torget3],
  [TORGET_1, torget1],
  [TORGET_5, torget5],
  [TORGET_8, torget8],
  [TORGET_9, torget9],
  [BANK_HOUSE, bankHouse],
  [MILL_HALL, millHall],
  [MILL_STORE, millStore],
  [MILL_PLANER, millPlaner],
  [MILL_DRYING, millDrying],
  [MILL_HOUSE, millHouse],
  [MILL_SOUTH, millSouth],
  [MILL_STACKS, m => stacks(m, 3.4, -34.4, 26, 2, 4)],
  [SCHOOL, school],
  [FOUNDRY, foundry],
  [WOOD_WORKS, woodWorks],
  [WAREHOUSE, warehouse],
  [SIGN_WORKS, signWorks],
  [GRILL_KIOSK, grillKiosk],
  [HEALTH_CENTRE, healthCentre],
  [SPORTS_HALL, sportsHall],
  [PIZZERIA, pizzeria],
  [CARE_HOME, careHome],
  [CARE_HOME_WEST, careHomeWest],
  [ANTIQUES, antiques],
  [OLD_WORKS, oldWorks],
  [PLANING_WORKS, planingWorks],
  [CLUB_DECK, clubDeck],
  [CLUB_HOUSE, clubhouse],
  [CLUB_CABIN, clubCabin],
  [SLATTSJON_SHED, slattsjonShed],
];

export interface LandmarkDeps {
  heightfield: Pick<Heightfield, 'heightAt'>;
  /** before the houses are built, which make the lit panes' mesh */
  litWindows: Pick<LitWindows, 'add'>;
  windowSpill: Pick<WindowSpill, 'add'>;
  /** the seams between the boards on panelled walls, for the toon style; none without it */
  boardSeams: boolean;
  graves: readonly Grave[];
  /** the churches modelled in Blender (loadFreeChurches) */
  freeChurchModels: FreeChurchModels;
  /** the street lamps' glass, which the night lights (street-lights.ts) */
  lampGlass: THREE.Material;
  maxAnisotropy: number;
}

/** Adds the landmarks to the scene, one mesh each, so the ones out of view are culled. */
export function addLandmarks(
  scene: THREE.Scene,
  {
    heightfield,
    litWindows,
    windowSpill,
    boardSeams,
    graves,
    freeChurchModels,
    lampGlass,
    maxAnisotropy,
  }: LandmarkDeps,
) {
  const material = new THREE.MeshLambertMaterial({
      name: HOUSE_SHELLS_MATERIAL, // the toon style's house ramp
      vertexColors: true,
      side: THREE.DoubleSide,
    }),
    seamMaterial = boardSeams ? boardSeamMaterial(maxAnisotropy) : null;
  // the churchyard has no frame of its own: it is drawn in the world's
  const yard: Landmark = { at: [], x: 0, z: 0, angle: 0, main: '', masses: {} };
  for (const [landmark, build] of [
    ...models,
    ...freeChurches(freeChurchModels),
    [yard, (m: LandmarkModel) => drawChurchyard(m, graves)] as const,
  ]) {
    const m = new LandmarkModel(landmark, heightfield, { litWindows, windowSpill });
    build(m);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(m.colours, 3));
    g.computeVertexNormals();
    bakeInkEdges(g, INK_CREASE_DEG, { noFeet: true }); // while loading: left to the first frame it shows, it is a hitch
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    for (const flag of [INK_FLAG, INK_NO_FEET_FLAG, INK_ANY_DISTANCE_FLAG]) mesh.userData[flag] = true;
    scene.add(mesh);
    if (!seamMaterial || !m.seams.length) continue;
    const s = new THREE.BufferGeometry();
    s.setAttribute('position', new THREE.Float32BufferAttribute(m.seams, 3));
    s.setAttribute('uv', new THREE.Float32BufferAttribute(m.seamUvs, 2));
    const seams = new THREE.Mesh(s, seamMaterial);
    seams.renderOrder = -2; // first among the transparent things, as the houses' own seams
    scene.add(seams);
  }
  const lampColour = col('#e9d9a8').toArray(),
    lamps = [
      { l: CHURCH, at: CHURCH_LANTERNS, y: CHURCH_LANTERN_M, glass: new THREE.BoxGeometry(0.32, 0.4, 0.32) },
      { l: SCHOOL, at: SCHOOL_BOLLARDS, y: BOLLARD_LAMP_M, glass: new THREE.CylinderGeometry(0.1, 0.1, 0.17, 10) },
      { l: FOUNDRY, at: FOUNDRY_LAMPS, y: FOUNDRY_LAMP_M, glass: new THREE.CylinderGeometry(0.2, 0.14, 0.35, 10) },
    ];
  // every lamp's glass in one mesh, one draw call
  const glasses = lamps.flatMap(({ l, at, y, glass }) => {
    glass.rotateY(-l.angle);
    const colours = Array.from({ length: glass.getAttribute('position').count }, () => lampColour).flat();
    glass.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    return at.map(({ u, v }) => {
      const { x, z } = landmarkPoint(l, u, v);
      return glass.clone().translate(x, heightfield.heightAt(x, z) + y, z);
    });
  });
  scene.add(new THREE.Mesh(mergeGeometries(glasses), lampGlass));
}
