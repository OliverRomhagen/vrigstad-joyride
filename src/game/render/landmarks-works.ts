// The school and the industrial estate along Källebergsvägen, drawn on their masses
// (world/landmarks.ts) as landmarks.ts draws the rest, which lists them.
import * as THREE from 'three';
import {
  FOUNDRY,
  FOUNDRY_INGOTS,
  FOUNDRY_SKIPS,
  type LandmarkMass,
  massRoofAt,
  SCHOOL,
  SCHOOL_HALL,
  SCHOOL_HOOPS,
  SCHOOL_SLIDE,
  SCHOOL_TABLES,
  SIGN_WORKS,
  WAREHOUSE,
  WOOD_STACKS,
  WOOD_WORKS,
} from '#world/landmarks';
import { HOUSE_WHITE } from './house-meshes';
import { type LandmarkModel, type Paint, type PaneLook, Side, type Wall } from './landmark-kit';
import { flagpole, gate, outBy, roofPatch, SHEET_BLACK, SHEET_RED, spread, stacks } from './landmark-parts';

const { NORTH, SOUTH, WEST, EAST } = Side;
const GREY = '#8d9291',
  PALE_SHEET = '#c6cac8',
  DARK_SHEET = '#454b50',
  STEEL = '#aeb6b7';

/** A block with any outline (u and v in turn), from `y0` to `y1`; `out` m larger all round its middle. */
function prism(m: LandmarkModel, k: Paint, outline: readonly number[], y0: number, y1: number, out = 0) {
  const n = outline.length / 2,
    mid = [0, 1].map(o => outline.reduce((t, c, i) => (i % 2 === o ? t + c : t), 0) / n),
    points = Array.from({ length: n }, (_, i) => {
      const p = new THREE.Vector2(outline[2 * i] - mid[0], outline[2 * i + 1] - mid[1]);
      return p.setLength(p.length() + out);
    }),
    g = new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(Math.PI / 2); // its depth hangs down from y1
  m.solid(k, g, mid[0], y1, mid[1]);
}

/** A fan or a steel chimney through a roof: a pipe `up` m over it with a cap. */
function vent(m: LandmarkModel, mass: LandmarkMass, u: number, v: number, r: number, up: number, k: Paint = STEEL) {
  const y = m.base(mass) + massRoofAt(mass, u, v);
  m.cylinder(k, u, v, y - 0.5, y + up, r, r, 14);
  m.cylinder(DARK_SHEET, u, v, y + up + 0.12, y + up + 0.3, r * 1.4, r * 0.6, 14);
  m.cylinder(DARK_SHEET, u, v, y + up, y + up + 0.12, r * 0.6, r * 0.6, 14);
}

/** A round-tipped lamp post, knee high, as those by the school's path. */
function bollardLamp(m: LandmarkModel, u: number, v: number) {
  const y = m.ground(u, v);
  m.cylinder('#5d6163', u, v, y - 0.3, y + 0.85, 0.11, 0.11, 10);
  m.cylinder('#e9e4cf', u, v, y + 0.85, y + 1.02, 0.1, 0.1, 10);
  m.cylinder('#5d6163', u, v, y + 1.02, y + 1.16, 0.13, 0.05, 10);
}

/** Louvred sun shades on arms over a row of windows. */
function sunShade(m: LandmarkModel, w: Wall, s0: number, s1: number, y: number) {
  for (let i = 0; i < 4; i++)
    m.board(HOUSE_WHITE, w, s0, s1, y - i * 0.05, y - i * 0.05 + 0.04, 0.3 + i * 0.22, 0.16 + i * 0.22);
}

// ---------- the school ----------
export function school(m: LandmarkModel) {
  const { house, wing, entrance, hall } = SCHOOL.masses,
    brick = '#97432f',
    tiles = '#d9683c',
    orange = '#d5552b',
    white = '#ecebe4',
    y = m.base(house),
    row: PaneLook = { panes: [2, 1], frame: '#f1f0ea' };
  m.mass(house, { wall: brick, roof: tiles, trim: '#b8482b', plinth: '#8b8c86' });
  m.mass(wing, { wall: brick, roof: tiles, trim: '#b8482b', plinth: '#8b8c86' });
  for (const h of [0.95, 4.05]) {
    m.windowsAt(m.wall(house, WEST), spread(1, 37, 13), y + h, 1.9, 1.45, row);
    m.windowsAt(m.wall(house, EAST), spread(6, 23, 6), y + h, 1.9, 1.45, row);
    m.windowsAt(m.wall(house, SOUTH), spread(0.8, 11.3, 4), y + h, 1.6, 1.45, row);
    sunShade(m, m.wall(house, SOUTH), 0.9, 11.2, y + h + 1.75);
    m.windowsAt(m.wall(wing, NORTH), spread(12.5, 37, 9), m.base(wing) + h, 1.8, 1.4, row);
    m.windowsAt(m.wall(wing, SOUTH), spread(15.5, 36.5, 8), m.base(wing) + h, 1.8, 1.4, row);
  }
  m.window(m.wall(wing, EAST), 2.6, m.base(wing) + 0.95, 1.6, 1.3, row);
  m.door(m.wall(wing, SOUTH), 13.8, m.base(wing) + 0.35, 1.1, '#b8482b', { glazed: true });
  // ivy up the gable by the entrance
  const gable = m.wall(house, SOUTH);
  for (const [s, w, h] of [
    [11.3, 0.8, 6.1],
    [10.4, 0.5, 3.6],
    [5.95, 0.45, 4.6],
  ])
    m.board('#4f7a3d', gable, s - w / 2, s + w / 2, y, y + h, 0.12);
  for (const [u, v] of [
    [6, 6],
    [6, 20],
    [6, 33],
  ])
    m.chimney(house, u, v, 0.8, 0.6, GREY);
  m.chimney(wing, 14.5, -0.75, 1, 0.9, GREY);

  // the entrance, set back between the brick gable and the hall, under a white roof on posts
  const e = m.base(entrance),
    front: LandmarkMass = { ...entrance, u0: 12.1, u1: 19.8, v1: 39.5 },
    w = m.wall(front, SOUTH);
  m.box(orange, front.u0, front.u1, e - 2, e + 5.2, front.v0, front.v1);
  m.box(GREY, front.u0 - 0.1, front.u1 + 0.15, e + 5.2, e + 5.42, front.v0, front.v1 + 0.15);
  m.board('#a8301f', w, 12.2, 19.7, e, e + 2.95, 0.04);
  for (const s of [13.7, 16.2, 18.5]) m.door(w, s, e + 0.12, 1.7, '#dfe2e0', { h: 2.4, glazed: true });
  m.box(white, 9.6, 20.4, e + 3.1, e + 3.45, 39.5, 43.2);
  m.box(GREY, 9.5, 20.5, e + 3.45, e + 3.55, 39.5, 43.3);
  for (const u of [10, 14.9, 19.9]) m.cylinder(HOUSE_WHITE, u, 42.9, m.ground(u, 42.9) - 0.3, e + 3.1, 0.07, 0.07, 8);

  // the low hall: its half circle has the higher middle, with a row of windows to the north
  const h = m.base(hall),
    top = h + hall.eaveM,
    p = SCHOOL_HALL,
    n = p.length / 2;
  prism(m, white, p, h - 3, top);
  prism(m, GREY, p, top, top + 0.22, 0.45);
  const arc = [
    30.5,
    27.5,
    ...Array.from({ length: 13 }, (_, i) => (Math.PI * i) / 12)
      .reverse()
      .flatMap(a => [41.5 + 11 * Math.cos(a), 27.5 + 11 * Math.sin(a)]),
  ].slice(2);
  prism(m, white, arc, top, top + 1);
  prism(m, '#9aa09f', arc, top + 1, top + 1.18, 0.3);
  m.windowsAt(m.wallThrough(52.5, 27.5, 30.5, 27.5), spread(1, 21, 12), top + 0.3, 1.5, 0.62, {
    panes: [1, 1],
    frame: brick,
  });
  for (const [u, v] of [
    [26, 22],
    [36, 21],
    [50, 22],
    [35, 32],
    [46, 33],
  ])
    m.cylinder(STEEL, u, v, top, top + (v > 28 ? 1.8 : 0.8), 0.3, 0.3, 10);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      [ua, va, ub, vb] = [p[2 * j], p[2 * j + 1], p[2 * i], p[2 * i + 1]],
      len = Math.hypot(ub - ua, vb - va);
    if (len < 6 || i >= n - 1) continue;
    const side = m.wallThrough(ua, va, ub, vb);
    if (i === 0) {
      // towards the yard: red panels between the windows, and two ways in
      m.board('#a3412d', side, 0.4, len - 0.4, h + 0.35, top - 0.5, 0.05);
      m.windowsAt(outBy(side, 0.05), spread(1, len - 1, 14), h + 1, 1.9, 1.35, row);
      continue;
    }
    const count = Math.max(1, Math.floor(len / 2.9));
    m.windowsAt(side, spread(0.5, len - 0.5, count), h + 0.95, 1.8, 1.45, row);
    sunShade(m, side, 0.5, len - 0.5, h + 2.75);
  }

  // the path, the yard and the ball court
  for (const [u, v] of [
    [12.6, 46],
    [18, 46.6],
    [12.9, 51],
    [17.5, 51],
  ])
    bollardLamp(m, u, v);
  for (const { u, v } of SCHOOL_TABLES) picnicTable(m, u, v);
  for (const { u, v } of SCHOOL_HOOPS) {
    const g = m.ground(u, v);
    m.cylinder('#7d8285', u, v, g - 0.3, g + 3, 0.07, 0.07, 8);
    m.box(HOUSE_WHITE, u - 0.6, u + 0.6, g + 2.7, g + 3.5, v - 0.45, v - 0.4);
    m.box('#d8432e', u - 0.24, u + 0.24, g + 2.82, g + 2.87, v - 0.95, v - 0.47);
  }
  playTower(m, SCHOOL_SLIDE.u, SCHOOL_SLIDE.v);
}

function picnicTable(m: LandmarkModel, u: number, v: number) {
  const y = m.ground(u, v),
    k = '#8a6a48';
  m.box(k, u - 0.9, u + 0.9, y + 0.7, y + 0.76, v - 0.38, v + 0.38);
  for (const e of [-1, 1]) {
    m.box(k, u - 0.9, u + 0.9, y + 0.42, y + 0.47, v + e * 0.7 - 0.13, v + e * 0.7 + 0.13);
    m.beam('#3f4547', [u + e * 0.65, y, v - 0.68], [u + e * 0.65, y + 0.7, v + 0.1], 0.07);
    m.beam('#3f4547', [u + e * 0.65, y, v + 0.68], [u + e * 0.65, y + 0.7, v - 0.1], 0.07);
  }
}

/** The climbing tower with its red slide and blue sides. */
function playTower(m: LandmarkModel, u: number, v: number) {
  const y = m.ground(u, v);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) m.box('#4a3b30', u + a - 0.08, u + a + 0.08, y - 0.3, y + 2.7, v + b - 0.08, v + b + 0.08);
  m.box('#5b4a3c', u - 1, u + 1, y + 1.3, y + 1.4, v - 1, v + 1);
  for (const b of [-1, 1]) m.box('#2f62a8', u - 1, u + 1, y + 1.4, y + 2.1, v + b - 0.04, v + b + 0.04);
  m.hull(
    '#c93a32',
    [
      [u - 1.15, y + 2.65, v - 1.15],
      [u + 1.15, y + 2.65, v - 1.15],
      [u + 1.15, y + 2.65, v + 1.15],
      [u - 1.15, y + 2.65, v + 1.15],
    ],
    [
      [u - 0.05, y + 3.4, v - 1.15],
      [u + 0.05, y + 3.4, v - 1.15],
      [u + 0.05, y + 3.4, v + 1.15],
      [u - 0.05, y + 3.4, v + 1.15],
    ],
  );
  const slide = (up: number, half: number) =>
    [
      [u + 1, y + 1.35 + up, v - half],
      [u + 3.4, y + 0.15 + up, v - half],
      [u + 3.4, y + 0.15 + up, v + half],
      [u + 1, y + 1.35 + up, v + half],
    ] as [number, number, number][];
  m.hull('#d8564e', slide(0, 0.4), slide(0.08, 0.4));
}

// ---------- the industrial estate ----------
/** The ground in front of a wall: the halls are long and the ground falls along them, so each way in is at its own height. */
const groundBy = (m: LandmarkModel, w: Wall, s: number) => {
  const [u, , v] = w.at(s, 0, 1);
  return m.ground(u, v) + 0.06;
};
const gateIn = (m: LandmarkModel, w: Wall, s: number, wide: number, h: number, k: Paint) =>
  gate(m, w, s, groundBy(m, w, s), wide, h, k);

/** Roof lights in rows along a hall's two slopes. */
function roofLights(m: LandmarkModel, mass: LandmarkMass, sides: readonly Side[], n: number, in0: number, in1: number) {
  const { u0, u1, v0, v1 } = mass;
  for (const side of sides) {
    const [a, b] = side === WEST || side === EAST ? [v0, v1] : [u0, u1];
    for (const s of spread(a + 2, b - 2, n)) roofPatch(m, mass, side, '#c9d2d4', s - 0.6, s + 0.6, in0, in1);
  }
}

/** The pale sheet along the top of a mass's walls. */
function topBand(m: LandmarkModel, mass: LandmarkMass, k: Paint, sides: readonly Side[], tallM: number) {
  const top = m.base(mass) + mass.eaveM;
  for (const side of sides) {
    const [a, b] = side === WEST || side === EAST ? [mass.v0, mass.v1] : [mass.u0, mass.u1];
    m.board(k, m.wall(mass, side), a - 0.05, b + 0.05, top - tallM, top - 0.05, 0.07);
  }
}

export function foundry(m: LandmarkModel) {
  const { offices, hall, casting } = FOUNDRY.masses,
    o = m.base(offices),
    c = m.base(casting),
    step = groundBy(m, m.wall(offices, EAST), 6.5) + 0.3,
    row: PaneLook = { panes: [2, 1], frame: '#d9dbd8' };
  m.mass(offices, { wall: DARK_SHEET, roof: SHEET_BLACK, trim: PALE_SHEET, plinth: '#a3a29c' });
  m.mass(hall, { wall: DARK_SHEET, roof: SHEET_BLACK, trim: PALE_SHEET, plinth: '#a3a29c' });
  m.mass(casting, { wall: DARK_SHEET, roof: SHEET_BLACK, trim: PALE_SHEET, plinth: '#a3a29c' });
  topBand(m, hall, PALE_SHEET, [WEST, EAST], 1.1);
  topBand(m, casting, PALE_SHEET, [WEST, EAST, NORTH, SOUTH], 1.4);
  for (const h of [0.95, 3.75]) {
    m.windowsAt(m.wall(offices, NORTH), spread(1, 41, 14), o + h, 1.9, 1.3, row);
    m.windowsAt(m.wall(offices, WEST), spread(1, 12.5, 4), o + h, 1.9, 1.3, row);
  }
  m.windowsAt(m.wall(offices, EAST), [1.9, 11.2], o + 0.95, 1.9, 1.3, row);
  m.windowsAt(m.wall(offices, EAST), spread(0.6, 12.4, 4), o + 3.05, 1.9, 1.2, row);
  m.door(m.wall(offices, EAST), 6.5, step, 2, '#b3262c', { h: 2.2, glazed: true });
  m.box('#b3262c', 42, 44.4, step + 2.4, step + 2.6, 4.4, 8.6);
  for (const v of [4.6, 8.4]) m.cylinder(HOUSE_WHITE, 44.2, v, m.ground(44.2, v) - 0.3, step + 2.4, 0.06, 0.06, 8);
  for (const s of [20, 38, 52]) gateIn(m, m.wall(hall, EAST), s, 4, 4.2, PALE_SHEET);
  for (const s of [24, 45]) gateIn(m, m.wall(hall, WEST), s, 4, 4.2, PALE_SHEET);
  roofLights(m, hall, [WEST, EAST], 7, 5, 11);
  // the casting hall: an open gate with the furnaces' glow in it, and their chimneys and fans on the roof
  for (const [side, s] of [
    [EAST, 67],
    [WEST, 80],
  ] as const) {
    const w = m.wall(casting, side),
      g = groundBy(m, w, s);
    m.board('#d9dbd8', w, s - 2.4, s + 2.4, g - 1.5, g + 4.7, 0.05);
    m.window(outBy(w, 0.02), s, g, 4.4, 4.4, {
      panes: [1, 1],
      frame: '#5a2a1a',
      frameM: 0.25,
      glass: '#ff8a2a',
      shop: true,
    });
  }
  gateIn(m, m.wall(casting, EAST), 78, 4.4, 4.6, PALE_SHEET);
  m.windowsAt(m.wall(casting, SOUTH), spread(2, 40, 9), c + 6.2, 3, 1.1, { panes: [3, 1], frame: '#d9dbd8' });
  for (const u of [9, 21, 33]) vent(m, casting, u, 70, 0.55, 5.2);
  for (const u of [6, 15, 27, 37]) vent(m, casting, u, 80, 0.45, 1.3);
  for (const v of [18, 28, 38, 48]) vent(m, hall, 21, v, 0.5, 0.9);
  const lid = c + casting.eaveM;
  m.box(PALE_SHEET, 13, 18.5, lid, lid + 2, 73.5, 77);
  m.beam(STEEL, [18.5, lid + 1.2, 75.2], [21, lid + 1.2, 75.2], 0.8);
  m.beam(STEEL, [21, lid + 1.2, 75.2], [21, lid + 1.2, 70], 0.8);

  // aluminium ingots stacked crosswise, and skips of scrap
  for (const { u, v } of FOUNDRY_INGOTS) {
    const g = m.ground(u, v);
    m.box('#8a6a48', u - 0.6, u + 0.6, g, g + 0.14, v - 0.6, v + 0.6);
    for (let l = 0; l < 6; l++)
      for (let i = 0; i < 4; i++) {
        const a = -0.45 + i * 0.3,
          y0 = g + 0.15 + l * 0.15,
          k = (l + i) % 3 ? '#c3cacc' : '#a9b2b5';
        if (l % 2) m.box(k, u + a - 0.12, u + a + 0.12, y0, y0 + 0.13, v - 0.56, v + 0.56);
        else m.box(k, u - 0.56, u + 0.56, y0, y0 + 0.13, v + a - 0.12, v + a + 0.12);
      }
  }
  FOUNDRY_SKIPS.forEach(({ u, v }, i) => {
    const g = m.ground(u, v),
      ring = (h: number, a: number, b: number) =>
        [
          [u - a, g + h, v - b],
          [u + a, g + h, v - b],
          [u + a, g + h, v + b],
          [u - a, g + h, v + b],
        ] as [number, number, number][];
    m.hull(i ? '#2f6a4a' : '#2f5f94', ring(0.12, 1.05, 2), ring(1.5, 1.1, 2.5), '#9aa3a6');
    for (let k = 0; k < 7; k++)
      m.beam(
        k % 2 ? '#c3cacc' : '#8f999c',
        [u - 0.8, g + 1.5 + (k % 3) * 0.12, v - 1.9 + k * 0.6],
        [u + 0.7, g + 1.62 + ((k + 1) % 3) * 0.12, v - 1.5 + k * 0.5],
        0.22,
      );
  });
}

export function woodWorks(m: LandmarkModel) {
  const { west, east } = WOOD_WORKS.masses,
    red = '#6f2d29';
  for (const [mass, side] of [
    [west, WEST],
    [east, EAST],
  ] as const) {
    const y = m.base(mass),
      w = m.wall(mass, side);
    m.mass(mass, { wall: red, roof: SHEET_BLACK, trim: SHEET_BLACK, plinth: '#a3a29c', boards: true });
    roofLights(m, mass, [WEST, EAST], 6, 3, 7);
    for (const s of [14, 50]) gateIn(m, w, s, 4.2, 4.2, '#d3d5d0');
    m.windowsAt(w, [22, 27, 36, 41], y + 1.6, 2.4, 1.2, { panes: [3, 1] });
    for (const end of [NORTH, SOUTH]) gateIn(m, m.wall(mass, end), (mass.u0 + mass.u1) / 2, 4.6, 4.4, '#d3d5d0');
  }
  m.door(m.wall(east, EAST), 31.7, groundBy(m, m.wall(east, EAST), 31.7) + 0.15, 1.1, '#d3d5d0');
  // the chip silo's pipe from the ridge, between the halls
  vent(m, west, 11, 20, 0.6, 1.2);
  vent(m, east, 32.6, 42, 0.6, 1.2);
  for (const { u, v, rows, cols, high } of WOOD_STACKS) stacks(m, u, v, rows, cols, high);
}

export function warehouse(m: LandmarkModel) {
  const { hall } = WAREHOUSE.masses,
    y = m.base(hall),
    dark = '#4a5159';
  m.mass(hall, { wall: dark, roof: SHEET_BLACK, trim: dark, plinth: '#a3a29c' });
  roofLights(m, hall, [WEST, EAST], 10, 5, 11);
  for (const s of [14, 42, 70, 98]) gateIn(m, m.wall(hall, EAST), s, 4.4, 4.8, '#8d9499');
  for (const s of [28, 84]) gateIn(m, m.wall(hall, WEST), s, 4.4, 4.8, '#8d9499');
  for (const s of [20, 56, 92]) m.door(m.wall(hall, EAST), s, groundBy(m, m.wall(hall, EAST), s) + 0.15, 1, '#d9dbd8');
  gateIn(m, m.wall(hall, NORTH), 18.7, 5, 5, '#8d9499');
  // rain pipes, which part the long walls
  for (const side of [WEST, EAST])
    for (let s = 7; s < 112; s += 14) m.board('#3a4047', m.wall(hall, side), s - 0.08, s + 0.08, y, y + 7.9, 0.14);
}

export function signWorks(m: LandmarkModel) {
  const { factory, south, store, office, fans } = SIGN_WORKS.masses,
    white = '#e6e6e0',
    pink = '#d2447f',
    y = m.base(factory),
    tall: PaneLook = { panes: [1, 2], frame: '#3a3f42' };
  m.mass(factory, { wall: white, roof: SHEET_BLACK, trim: pink, corners: pink, overhangM: 0.2 });
  m.mass(south, { wall: white, roof: SHEET_BLACK, trim: pink });
  m.mass(store, { wall: white, roof: SHEET_BLACK, trim: SHEET_BLACK });
  // the front's narrow upright windows, with a thuja between each two
  const front = m.wall(factory, WEST),
    low = m.wall(south, WEST);
  m.windowsAt(front, [9, 14.5, 20, 25.5, 31], y + 0.7, 0.75, 2.3, tall);
  m.windowsAt(low, [36, 44.5], m.base(south) + 0.7, 0.75, 2.3, tall);
  for (const v of [6.4, 11.8, 17.2, 22.8, 28.2, 34, 42.6]) {
    const g = m.ground(-0.9, v);
    m.cylinder('#3f6b35', -0.9, v, g - 0.2, g + 1, 0.42, 0.62, 9);
    m.cylinder('#477a3b', -0.9, v, g + 1, g + 3.3, 0.62, 0.06, 9);
  }
  // the way in by the corner, under a curved black roof
  m.door(front, 2.6, y + 0.35, 1.8, '#3a3f42', { glazed: true });
  for (let i = 0; i < 6; i++) {
    const at = (t: number) => 2.6 - 1.7 * Math.cos(Math.PI * t),
      up = (t: number) => y + 2.75 + 0.6 * Math.sin(Math.PI * t),
      [a, b] = [i / 6, (i + 1) / 6],
      ring = (d: number) =>
        [
          [-2.4, up(a) + d, at(a)],
          [0, up(a) + d, at(a)],
          [0, up(b) + d, at(b)],
          [-2.4, up(b) + d, at(b)],
        ] as [number, number, number][];
    m.hull(SHEET_BLACK, ring(0), ring(0.07));
  }
  for (const v of [1, 4.2]) m.box(pink, -2.35, -2.2, m.ground(-2.3, v) - 0.3, y + 2.75, v - 0.07, v + 0.07);
  roofLights(m, factory, [NORTH, SOUTH], 6, 4, 6.4);
  for (const u of [8, 20, 47, 55]) vent(m, factory, u, 9, 0.35, 0.5);
  gateIn(m, m.wall(factory, EAST), 12, 4, 3.6, '#cfd2cf');
  gateIn(m, m.wall(factory, EAST), 25, 4, 3.6, '#cfd2cf');
  gateIn(m, m.wall(south, SOUTH), 19, 4, 3.4, '#cfd2cf');

  // the office on the north side, in yellow brick with blue round its windows
  const f = m.base(office);
  m.mass(office, { wall: '#d3b25e', roof: SHEET_BLACK, trim: '#2f6f8f', overhangM: 0.5 });
  m.windowsAt(m.wall(office, NORTH), spread(13.2, 35.4, 7), f + 0.95, 2, 1.3, { frame: '#2f6f8f', frameM: 0.16 });
  m.windowsAt(m.wall(office, WEST), [-7, -3.4], f + 0.95, 2, 1.3, { frame: '#2f6f8f', frameM: 0.16 });
  // the fan room over the roof, and its thin chimney
  m.mass(fans, { wall: '#c3c8c8', roof: SHEET_BLACK, trim: '#8d9291' });
  m.window(m.wall(fans, WEST), 28.5, m.base(fans) + 6.2, 0.9, 1.2, { frame: '#8e2f2a', panes: [1, 1], dark: true });
  const lid = m.base(fans) + 4;
  m.cylinder(SHEET_RED, 41, 28.5, lid, lid + 10.5, 0.3, 0.26, 12);
  flagpole(m, -14.6, 6, 8);
}
