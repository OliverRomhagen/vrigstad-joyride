// The school, the industrial estate along Källebergsvägen and the old grill kiosk, drawn on their masses
// (world/landmarks.ts) as landmarks.ts draws the rest, which lists them.
import * as THREE from 'three';
import { KIOSK } from '#game/places';
import {
  FOUNDRY,
  FOUNDRY_BUSHES,
  FOUNDRY_CANOPY,
  FOUNDRY_CONIFERS,
  FOUNDRY_FILTERS,
  FOUNDRY_PYLON,
  FOUNDRY_SKIPS,
  GRILL_BINS,
  GRILL_CANOPY_M,
  GRILL_KIOSK,
  GRILL_TABLES,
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
import { flagpole, gate, outBy, roofPatch, SHEET_BLACK, SHEET_RED, spread, stacks, table } from './landmark-parts';
import { KIOSK_BACK_HATCH, KIOSK_HATCH } from './places';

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

/** A round-backed roof light across a flat roof, from `u0` to `u1` and `r` to each side of `v`. */
function barrel(m: LandmarkModel, k: Paint, u0: number, u1: number, v: number, y: number, r: number, rise: number) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape().absellipse(0, 0, r, rise, 0, Math.PI, false, 0), {
    depth: u1 - u0,
    bevelEnabled: false,
    curveSegments: 5,
  });
  g.rotateY(Math.PI / 2);
  m.solid(k, g, u0, y, v);
}

/** A slim evergreen, `r` wide at its middle and `h` tall. */
function conifer(m: LandmarkModel, u: number, v: number, r: number, h: number, k: Paint = '#3f6b35') {
  const g = m.ground(u, v);
  m.cylinder(k, u, v, g - 0.2, g + h * 0.3, r * 0.68, r, 9);
  m.cylinder(k, u, v, g + h * 0.3, g + h, r, 0.06, 9);
}

/** A low fence of brown boards with crosses on it, from `s0` to `s1` along a wall's line and `out` m from it. */
function crossedFence(m: LandmarkModel, w: Wall, s0: number, s1: number, out: number, h: number) {
  const bays = Math.max(1, Math.round((s1 - s0) / 2.6)),
    wide = (s1 - s0) / bays;
  for (let i = 0; i < bays; i++) {
    const [a, b] = [s0 + i * wide + 0.05, s0 + (i + 1) * wide - 0.05],
      y = groundBy(m, w, (a + b) / 2);
    m.board('#4a3527', w, a, b, y - 0.4, y + h, out, out - 0.08);
    for (const at of [0.08, h - 0.2]) m.board('#6b4c35', w, a, b, y + at, y + at + 0.14, out + 0.05, out);
    for (const [y0, y1] of [
      [0.2, h - 0.15],
      [h - 0.15, 0.2],
    ])
      m.beam('#6b4c35', w.at(a + 0.1, y + y0, out + 0.03), w.at(b - 0.1, y + y1, out + 0.03), 0.1);
  }
}

export function foundry(m: LandmarkModel) {
  const { hall, offices, low, south } = FOUNDRY.masses,
    red = '#ae4d38',
    dark = '#974130', // the joints between the wall's panels
    strip = '#cdc8bd',
    fascia = '#4b3a33',
    seam = '#9ba1a3',
    [y, o, l, s] = [hall, offices, low, south].map(x => m.base(x)),
    top = y + hall.eaveM,
    lid = o + offices.eaveM,
    lowTop = l + low.eaveM,
    /** the red panels' joints and the pale strips that part them */
    panels = (w: Wall, a: number, b: number, y1: number, every: number, trim: Paint = strip) => {
      const foot = Math.min(groundBy(m, w, a), groundBy(m, w, b)) - 0.4;
      for (let h = y1 - 0.8; h > foot; h -= 0.8)
        m.quad(dark, w.normal, w.at(a, h, 0.02), w.at(b, h, 0.02), w.at(b, h + 0.05, 0.02), w.at(a, h + 0.05, 0.02));
      const n = Math.round((b - a) / every);
      for (let i = 0; i <= n; i++) {
        const at = a + 0.1 + ((b - a - 0.2) * i) / n;
        m.board(trim, w, at - 0.1, at + 0.1, foot, y1, 0.09);
      }
    },
    row: PaneLook = { panes: [1, 1], frame: '#e8e8e2' };
  for (const mass of [hall, offices, low, south])
    m.mass(mass, { wall: red, roof: SHEET_BLACK, trim: mass === offices ? seam : SHEET_BLACK, plinth: null });

  // the offices: a deep band of grey seamed sheet over small windows with red blinds
  const west = m.wall(offices, WEST),
    north = m.wall(offices, NORTH);
  panels(west, 0, 22, lid - 0.9, 11);
  panels(m.wall(offices, EAST), 0, 6.5, lid - 0.9, 6.5);
  m.board(seam, m.wall(offices, EAST), -0.14, 6.5, lid - 0.95, lid + 0.24, 0.16);
  panels(north, 0, 42, lid - 0.9, 7);
  for (const [w, a, b] of [
    [west, -0.14, 22],
    [north, -0.14, 42.14],
  ] as const) {
    m.board(seam, w, a, b, lid - 0.95, lid + 0.24, 0.16);
    for (let at = a + 0.5; at < b; at += 0.5) m.board('#7f8688', w, at, at + 0.04, lid - 0.95, lid + 0.24, 0.2);
  }
  const blind = (w: Wall, at: number) => {
    const g = groundBy(m, w, at) + 0.85;
    m.window(w, at, g, 1.25, 1.3, row);
    m.board('#7d3327', w, at - 0.8, at + 0.8, g + 1.34, g + 1.46, 0.5);
  };
  for (const at of [1.9, 4.6, 7.3, 10, 17, 20]) blind(west, at);
  for (const at of [19, 23, 27, 31, 38]) blind(north, at);
  // the way in on the lawn, set behind a brown pergola
  const step = groundBy(m, west, 13.6);
  m.door(west, 13.6, step + 0.1, 1, '#e8e8e2', { glazed: true });
  m.box('#3c2c25', -1.9, 0, step + 2.35, step + 2.5, 11.8, 15.6);
  for (const v of [11.9, 13.7, 15.5])
    m.box('#3c2c25', -1.85, -1.7, m.ground(-1.8, v) - 0.3, step + 2.35, v - 0.08, v + 0.08);
  // fans and boxes on their roof
  for (const [u, v, w, h] of [
    [6, 7, 2, 0.6],
    [7, 11, 1.4, 0.9],
    [9, 15, 2.2, 1.3],
    [24, 3.5, 1.6, 0.7],
  ])
    m.box(STEEL, u - w / 2, u + w / 2, lid, lid + 0.24 + h, v - w / 2, v + w / 2);

  // the low hall along the road: a brown board on top, and a strip of pale glass in each bay
  const road = m.wall(low, WEST);
  panels(road, 22, 68, lowTop - 0.95, 46 / 6);
  m.board(fascia, road, 21.9, 68.1, lowTop - 1, lowTop + 0.24, 0.18);
  for (let at = 22.4; at < 68; at += 0.4) m.board('#3b2d27', road, at, at + 0.05, lowTop - 1, lowTop + 0.24, 0.21);
  for (let bay = 0; bay < 6; bay++) {
    const [a, b] = [22 + (46 / 6) * bay + 0.75, 22 + (46 / 6) * (bay + 1) - 0.75];
    m.board('#b9c0ba', road, a, b, lowTop - 1.95, lowTop - 1.2, 0.07);
    for (let i = 1; i < 7; i++)
      m.board(
        '#8b938f',
        road,
        a + ((b - a) * i) / 7 - 0.02,
        a + ((b - a) * i) / 7 + 0.02,
        lowTop - 1.95,
        lowTop - 1.2,
        0.09,
      );
  }

  // the tall hall behind them, with round roof lights in a row, and the south one with its own
  const [hw, hn, he, hs] = [WEST, NORTH, EAST, SOUTH].map(side => m.wall(hall, side));
  panels(hn, 14, 42, top - 0.1, 7);
  panels(he, 6.5, 85.8, top - 0.1, 79.3 / 14);
  panels(hs, 14.3, 42, top - 0.1, 7);
  m.board(strip, hn, 13.9, 42.1, top - 0.1, top + 0.25, 0.17);
  m.windowsAt(hw, [10, 17], lid + 0.75, 2.6, 0.8, { panes: [2, 1], frame: '#e8e8e2' });
  m.window(hn, 17.5, lid + 0.6, 1.2, 1.9, row);
  m.windowsAt(hn, [37.8, 39.3, 40.8], m.base(hall) - 0.4, 0.8, 1.3, row);
  for (const v of [12, 21, 30, 39, 48, 57, 66, 76]) barrel(m, DARK_SHEET, 17, 27, v, top + 0.2, 1.9, 1);
  for (const v of [16, 34, 52, 70]) vent(m, hall, 34, v, 0.45, 1);
  const tower = s + south.eaveM;
  panels(m.wall(south, WEST), 68, 85.8, tower - 0.1, 17.6);
  panels(m.wall(south, SOUTH), 0, 14.3, tower - 0.1, 7);
  panels(m.wall(south, NORTH), 0, 14.3, tower - 0.1, 14);
  m.window(m.wall(south, NORTH), 1.7, lowTop + 0.6, 1.1, 1.5, row);
  barrel(m, '#3d463b', 3, 11, 77, tower + 0.2, 2.6, 1.7);
  for (let u = 3.4; u < 11; u += 0.8) barrel(m, '#59634f', u, u + 0.12, 77, tower + 0.2, 2.66, 1.76);

  // the duct from the low hall's roof, down its wall and into the filters under their lean-to
  const f = FOUNDRY_FILTERS,
    g = groundBy(m, road, 68),
    pipe = (a: [number, number, number], b: [number, number, number]) => {
      const way = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        tube = new THREE.CylinderGeometry(0.32, 0.32, way.length() + 0.3, 12);
      tube.applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()),
      );
      m.solid(STEEL, tube, a[0] + way.x / 2, a[1] + way.y / 2, a[2] + way.z / 2);
    };
  pipe([1.2, lowTop + 0.75, 66.6], [-0.65, lowTop + 0.75, 66.6]);
  pipe([-0.65, lowTop + 0.75, 66.6], [-0.65, g + 1.9, 66.6]);
  pipe([-0.65, g + 1.9, 66.6], [-0.65, g + 1.9, 74.4]);
  m.cylinder('#8d9291', -1.1, 73, g + 1.2, g + 1.75, 0.2, 0.55, 10);
  m.cylinder('#8d9291', -1.1, 73, g + 1.75, g + 2.4, 0.55, 0.3, 10);
  const floor = m.ground(-1.8, 76);
  for (let i = 0; i < 4; i++) {
    m.box('#aab3ab', -2.6, -0.5, floor - 0.6, floor + 2.6, 75.6 + i * 1.25, 76.75 + i * 1.25);
    m.box('#6d7670', -2.66, -2.6, floor + 1.7, floor + 2.3, 75.8 + i * 1.25, 76.55 + i * 1.25);
  }
  const roofRing = (d: number): [number, number, number][] => [
    [f.u0 - 0.5, floor + 3 + d, f.v0 - 0.3],
    [0, floor + 3.5 + d, f.v0 - 0.3],
    [0, floor + 3.5 + d, f.v1 + 0.5],
    [f.u0 - 0.5, floor + 3 + d, f.v1 + 0.5],
  ];
  m.hull('#33302e', roofRing(0), roofRing(0.16));
  for (const v of [f.v0 + 0.2, (f.v0 + f.v1) / 2, f.v1 - 0.2])
    m.box('#5e4030', f.u0 + 0.1, f.u0 + 0.32, m.ground(f.u0, v) - 0.3, floor + 3.05, v - 0.11, v + 0.11);
  crossedFence(m, road, f.v0, f.v1, -f.u0, 1.8);
  for (const v of [f.v0, f.v1]) m.box('#4a3527', f.u0, 0, floor - 0.8, floor + 1.7, v - 0.05, v + 0.05);

  // the yard side: tall windows, a sliding door, and the dust collector behind its brown gates
  const glass: PaneLook = { panes: [2, 4], frame: '#e8e8e2' };
  for (const at of [24, 30.4, 36.8, 43.2, 49.6]) m.window(he, at, groundBy(m, he, at) + 1.4, 1.9, 4.3, glass);
  m.board('#d5d8d6', he, 13.2, 18.6, groundBy(m, he, 16) - 0.3, groundBy(m, he, 16) + 3.9, 0.3);
  for (let at = 13.6; at < 18.6; at += 0.45)
    m.board('#aeb4b2', he, at, at + 0.05, groundBy(m, he, 16), groundBy(m, he, 16) + 3.9, 0.33);
  gateIn(m, hs, 30, 4.4, 4.2, PALE_SHEET);
  const c = FOUNDRY_CANOPY,
    yard = m.ground(44, 72);
  m.box(DARK_SHEET, c.u0, c.u1 + 0.5, yard + 5.2, yard + 5.5, c.v0 - 0.4, c.v1 + 0.4);
  m.box(STEEL, c.u1 + 0.4, c.u1 + 0.56, yard + 5.15, yard + 5.55, c.v0 - 0.4, c.v1 + 0.4);
  for (const v of [c.v0, (c.v0 + c.v1) / 2, c.v1]) {
    m.box(DARK_SHEET, c.u1 - 0.2, c.u1, m.ground(c.u1, v) - 0.3, yard + 5.2, v - 0.1, v + 0.1);
    m.beam(DARK_SHEET, [c.u1 - 0.1, yard + 4.2, v], [c.u1 - 1.4, yard + 5.2, v], 0.12);
  }
  crossedFence(m, he, c.v0, c.v1, c.u1 - c.u0, 2.1);
  m.box('#31557c', 42.9, 45.2, yard - 0.5, yard + 3.5, 66, 69.4);
  m.box('#3d6690', 43.2, 45, yard - 0.5, yard + 2, 69.4, 71.4);
  m.cylinder(STEEL, 44, 70.4, yard + 2, yard + 4.4, 0.3, 0.3, 12);
  m.cylinder('#c23b2c', 44, 70.4, yard + 3.2, yard + 3.7, 0.36, 0.36, 12);
  m.box('#39423f', 42.8, 45, yard - 0.5, yard + 3, 76, 80);

  FOUNDRY_SKIPS.forEach(({ u, v }, i) => {
    const at = m.ground(u, v),
      ring = (h: number, a: number, b: number): [number, number, number][] => [
        [u - a, at + h, v - b],
        [u + a, at + h, v - b],
        [u + a, at + h, v + b],
        [u - a, at + h, v + b],
      ];
    m.hull(i ? '#2f5f94' : '#a5352c', ring(0.1, 0.95, 1.5), ring(1.4, 1, 2), '#5d6163');
    for (let k = 0; k < 6; k++)
      m.beam(
        k % 2 ? '#c3cacc' : '#8f999c',
        [u - 0.7, at + 1.4 + (k % 3) * 0.1, v - 1.5 + k * 0.5],
        [u + 0.6, at + 1.5 + ((k + 1) % 3) * 0.1, v - 1.2 + k * 0.45],
        0.2,
      );
  });

  // the sign by the road, the evergreens by the offices and the lamps on the lawn
  const p = FOUNDRY_PYLON,
    foot = m.ground(p.u, p.v),
    mid = o + p.upM - 1;
  for (const u of [-0.75, 0, 0.75])
    m.box('#a9b1b0', p.u + u - 0.24, p.u + u + 0.24, foot - 0.4, mid + p.h / 2 + 0.5 + u * 0.2, p.v - 0.08, p.v + 0.08);
  m.box(
    '#eceeed',
    p.u - p.w / 2 - 0.1,
    p.u + p.w / 2 + 0.1,
    mid - p.h / 2 - 0.1,
    mid + p.h / 2 + 0.1,
    p.v - 0.1,
    p.v + 0.1,
  );
  for (const e of [-1, 1]) {
    // a plum field where the letters end, on its right as you read it
    const at = p.u + e * (p.w / 2 - 0.95);
    m.box('#6e3547', at - 0.55, at + 0.55, mid - p.h / 2, mid + p.h / 2, p.v + e * 0.1, p.v + e * 0.27);
  }
  for (const [i, { u, v, r, h }] of FOUNDRY_CONIFERS.entries()) conifer(m, u, v, r, h, i ? '#3f6b35' : '#5b3a3e');
  for (const { u, v, r } of FOUNDRY_BUSHES)
    m.solid('#567a38', new THREE.IcosahedronGeometry(r * 1.1, 1), u, m.ground(u, v) + r * 0.75, v);
  for (const v of [18, 36, 64]) {
    const at = m.ground(-7, v);
    m.cylinder('#a9b1b0', -7, v, at - 0.3, at + 3, 0.07, 0.05, 8);
    m.cylinder('#eceade', -7, v, at + 3, at + 3.35, 0.14, 0.2, 10);
  }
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
  for (const v of [6.4, 11.8, 17.2, 22.8, 28.2, 34, 42.6]) conifer(m, -0.9, v, 0.62, 3.3);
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

// ---------- the old grill kiosk on the square ----------
const BOOTH = '#b9ad97'; // the house's inside, as far as it shows

/** The inside of a hatch in a wall: its back, floor, ceiling and sides, in from the wall. */
function booth(
  m: LandmarkModel,
  w: Wall,
  base: number,
  hatch: { w: number; bottomM: number; topM: number; depthM: number },
) {
  const [s0, s1] = [KIOSK.hatchV - hatch.w / 2, KIOSK.hatchV + hatch.w / 2],
    [y0, y1] = [base + hatch.bottomM, base + hatch.topM],
    along = w.along,
    back = along.map(a => -a) as typeof along,
    piece = (out: typeof along, a: readonly [number, number], b: readonly [number, number]) =>
      m.quad(BOOTH, out, w.at(...a, 0), w.at(...b, 0), w.at(...b, -hatch.depthM), w.at(...a, -hatch.depthM));
  piece([0, 1, 0], [s0, y0], [s1, y0]);
  piece([0, -1, 0], [s0, y1], [s1, y1]);
  piece(along, [s0, y0], [s0, y1]);
  piece(back, [s1, y0], [s1, y1]);
  const at = (s: number, h: number) => w.at(s, h, -hatch.depthM);
  m.quad(BOOTH, w.normal, at(s0, y0), at(s1, y0), at(s1, y1), at(s0, y1));
}

export function grillKiosk(m: LandmarkModel) {
  const { hall } = GRILL_KIOSK.masses,
    white = '#f1efe7',
    edge = '#9c4f3c',
    y = m.base(hall),
    top = y + hall.eaveM,
    soffit = y + 2.35,
    east = m.wall(hall, EAST),
    out = hall.u1 + GRILL_CANOPY_M,
    sill = y + 0.95,
    pane: PaneLook = { panes: [2, 2], frame: '#e9e7de', shop: true };
  // the kiosk's hatch in the front, with the booth and the counter the keeper stands at, and the one in the back wall
  const hatches = [
    [EAST, KIOSK_HATCH],
    [WEST, KIOSK_BACK_HATCH],
  ] as const;
  m.mass(hall, {
    wall: '#ece0a6',
    roof: '#4c4a48',
    trim: edge,
    boards: true,
    plinth: '#8b8c86',
    hatches: hatches.map(([side, { w, bottomM, topM }]) => ({
      side,
      s0: KIOSK.hatchV - w / 2,
      s1: KIOSK.hatchV + w / 2,
      y0: bottomM,
      y1: topM,
    })),
  });
  for (const [side, hatch] of hatches) booth(m, m.wall(hall, side), y, hatch);
  const [h0, h1] = [KIOSK.hatchV - KIOSK_HATCH.w / 2, KIOSK.hatchV + KIOSK_HATCH.w / 2],
    counter = y + KIOSK_HATCH.counterTopM;
  m.board('#7a4a3c', east, h0 - 0.15, h1 + 0.15, counter - 0.1, counter, KIOSK_HATCH.counterFrontZ - KIOSK.d / 2);
  for (const s of [h0 - 0.05, h1 + 0.05]) m.board('#e9e7de', east, s - 0.05, s + 0.05, counter, y + 2.14, 0.05);
  // the white band round the top of the walls, out over the front on posts, with a red-brown edge
  for (const side of [NORTH, SOUTH, WEST]) {
    const [a, b] = side === WEST ? [hall.v0, hall.v1] : [hall.u0, hall.u1];
    m.board(white, m.wall(hall, side), a - 0.06, b + 0.06, soffit, top, 0.06);
  }
  m.box(white, hall.u1, out, soffit, top, hall.v0 - 0.06, hall.v1 + 0.06);
  m.box(edge, hall.u1 - 0.1, out + 0.08, top, top + 0.12, hall.v0 - 0.14, hall.v1 + 0.14);
  for (const v of [hall.v0 + 0.1, hall.v1 - 0.1])
    m.cylinder(edge, out - 0.12, v, m.ground(out, v) - 0.3, soffit, 0.06, 0.06, 8);

  // the row of windows over the white scalloped board
  for (const v of [2.7, 7.5, 9.1]) m.window(east, v, sill, 1.45, 1.3, pane);
  m.box('#e9e7de', hall.u1, hall.u1 + 0.26, sill - 0.08, sill, 1.85, 9.9);
  const bays = 6,
    drop = (t: number) => 0.1 + 0.55 * Math.abs(2 * t - 1) ** 2.4;
  for (let b = 0; b < bays; b++)
    for (let i = 0; i < 8; i++) {
      const at = (t: number, d: number) => east.at(1.9 + ((b + t) * 7.9) / bays, sill - 0.06 - d, 0.06),
        [t0, t1] = [i / 8, (i + 1) / 8];
      m.quad(white, east.normal, at(t0, 0), at(t1, 0), at(t1, drop(t1)), at(t0, drop(t0)));
    }
  m.door(east, 1.1, y + 0.1, 0.95, '#c08a4c', { h: 2 });
  m.windowsAt(m.wall(hall, NORTH), [1.5, 3.7], sill, 1.3, 1.1, { panes: [2, 1] });
  m.windowsAt(m.wall(hall, SOUTH), [2.4, 5.4], sill, 1.3, 1.1, { panes: [2, 1] });
  m.door(m.wall(hall, WEST), 7, y + 0.1, 0.9, '#6f5a41');
  // pennants for ice cream, slanting out from the front
  for (const [v, k] of [
    [8.3, '#3d9ad1'],
    [3.5, white],
    [1.8, '#d23a34'],
  ] as const) {
    const [a, b] = [east.at(v, y + 1.7, 0.05), east.at(v, y + 2.15, 0.6)];
    m.beam('#d23a34', a, b, 0.035);
    for (const e of [-1, 1]) m.quad(k, [0, 0, e], a, b, [b[0], b[1] - 0.62, b[2]], [a[0] + 0.12, a[1] - 0.4, a[2]]);
  }
  // the newspaper rack, and the board with today's offer
  const [ru, rv] = [hall.u1 + 0.5, 8.3],
    g = m.ground(ru, rv);
  m.box('#c8252c', ru - 0.18, ru + 0.18, g, g + 0.75, rv - 0.25, rv + 0.25);
  m.box('#f0dc5a', ru + 0.18, ru + 0.2, g + 0.1, g + 0.65, rv - 0.21, rv + 0.21);
  m.box('#ece9e0', ru - 0.08, ru + 0.02, g + 0.75, g + 1.15, rv - 0.21, rv + 0.21);
  const [bu, bv] = [hall.u1 + 2.2, 0.9], // clear of the counter, and of those who stand round it for het potatis
    f = m.ground(bu, bv);
  for (const e of [-1, 1]) {
    const leaf = (o: number): [number, number, number][] => [
      [bu + e * 0.32 + o, f, bv - 0.35],
      [bu + e * 0.32 + o, f, bv + 0.35],
      [bu + e * 0.04 + o, f + 1.1, bv + 0.35],
      [bu + e * 0.04 + o, f + 1.1, bv - 0.35],
    ];
    m.hull('#d9c79a', leaf(0), leaf(e * 0.04));
  }
  for (const { u, v } of GRILL_TABLES) table(m, u, v, '#cf2f2b');
  for (const { u, v, r } of GRILL_BINS) {
    const at = m.ground(u, v);
    m.cylinder('#cf2f2b', u, v, at - 0.1, at + 0.85, r * 0.85, r, 12);
    m.cylinder('#cf2f2b', u, v, at + 0.85, at + 1.1, r * 1.05, r * 0.4, 12);
  }
}
