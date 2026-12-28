// Tallåsen's clubhouse with its kiosk, the store, the scoreboard and the portal by the road (#2530), drawn on their masses
// (world/landmarks.ts) as landmarks.ts draws the rest, which lists them. Only the plans and the roofs' tones are the real
// ones, off the map and an aerial: the red panel, the rooms and everything on the walls are made up.
import * as THREE from 'three';
import {
  CLUB_HATCH,
  CLUB_HOUSE,
  CLUB_LINE,
  CLUB_LINER,
  CLUB_MOWER,
  CLUB_PORTAL,
  CLUB_SCOREBOARD,
  CLUB_STORE,
  CLUB_TABLES,
  CLUB_VERANDA,
  WallSide,
} from '#world/landmarks';
import { HOUSE_WHITE } from './house-meshes';
import type { LandmarkModel, Paint, Wall } from './landmark-kit';
import { flagpole, groundBy, Heading, outBy, picnicTable, SHEET_BLACK, spread } from './landmark-parts';
import type { Corner } from './shell-face';

const { NORTH, SOUTH, WEST, EAST } = WallSide;
const FALU = '#8b2f24',
  CLUB_GREEN = '#1f4a34',
  DOOR_GREEN = '#2f7d52',
  WOOD = '#8a6846',
  STEEL = '#aeb3b5',
  INSIDE = '#d8c79c';

export function clubhouse(m: LandmarkModel) {
  const { house, kiosk } = CLUB_HOUSE.masses,
    y = m.base(house),
    front = m.wall(house, EAST);
  m.mass(house, { wall: FALU, roof: SHEET_BLACK, corners: HOUSE_WHITE, boards: true, plinth: '#8f908b' });
  for (const s of [9.9, 13.6]) m.door(front, s, y + 0.05, 0.95, DOOR_GREEN);
  m.door(front, 16.1, y + 0.05, 0.95, '#d9b03c');
  m.door(front, 21.2, y + 0.05, 1.6, DOOR_GREEN, { glazed: true });
  m.window(front, 11.75, y + 1.5, 1.3, 0.6, { panes: [2, 1] });
  m.windowsAt(front, [18.7, 23.7], y + 0.85, 1.7, 1.3, { panes: [3, 1], shop: true });
  // the changing rooms' windows sit high, the club's room has ones to look out of
  m.windowsAt(m.wall(house, WEST), [10, 12.4, 14.8], y + 1.75, 1.1, 0.55);
  m.windowsAt(m.wall(house, WEST), [18.4, 21.2, 24], y + 1, 1.2, 1.2, { panes: [2, 2] });
  m.windowsAt(m.wall(house, SOUTH), [1.4, 5.5], y + 1, 1.3, 1.25, { panes: [2, 2] });
  m.window(m.wall(house, SOUTH), 3.45, y + 3.35, 0.9, 0.9, { panes: [2, 2] });
  m.chimney(house, 3.1, 20, 0.6, 1.1, '#8c4a38', '#5b5552');
  veranda(m, y, front);
  kioskHouse(m);
  shirts(m);
  for (const { u, v } of CLUB_TABLES) picnicTable(m, u, v, Heading.U, WOOD);
  flagpole(m, -1.2, -6.6, 8);
  scoreboard(m, m.base(kiosk));
  portal(m, m.base(kiosk));
}

/** The roof on posts along the front, with the benches under it where the teams tie their boots. */
function veranda(m: LandmarkModel, y: number, front: Wall) {
  const { v0, v1, depthM, posts } = CLUB_VERANDA,
    ring = (up: number): Corner[] => [
      front.at(v0, y + 3 + up, 0),
      front.at(v1, y + 3 + up, 0),
      front.at(v1, y + 2.45 + up, depthM + 0.25),
      front.at(v0, y + 2.45 + up, depthM + 0.25),
    ];
  m.hull(HOUSE_WHITE, ring(0), ring(0.14), SHEET_BLACK);
  m.board(HOUSE_WHITE, front, v0, v1, y + 2.25, y + 2.45, depthM, depthM - 0.14);
  for (const s of posts) {
    const [u, , v] = front.at(s, 0, depthM - 0.12);
    m.box(HOUSE_WHITE, u - 0.07, u + 0.07, m.ground(u, v) - 0.3, y + 2.3, v - 0.07, v + 0.07);
    for (const e of [-1, 1]) {
      if (s + e * 0.6 < v0 || s + e * 0.6 > v1) continue;
      m.beam(HOUSE_WHITE, front.at(s, y + 1.75, depthM - 0.12), front.at(s + e * 0.55, y + 2.3, depthM - 0.12), 0.08);
    }
  }
  for (const s of [11.75, 18.7, 23.7]) {
    const g = groundBy(m, front, s);
    m.board(WOOD, front, s - 0.75, s + 0.75, g + 0.42, g + 0.48, 0.45, 0.08);
    for (const e of [-0.6, 0.6]) m.board(SHEET_BLACK, front, s + e - 0.04, s + e + 0.04, g - 0.1, g + 0.42, 0.42, 0.1);
  }
}

function kioskHouse(m: LandmarkModel) {
  const { kiosk } = CLUB_HOUSE.masses,
    { v0, v1, bottomM, topM, counterM } = CLUB_HATCH,
    y = m.base(kiosk),
    front = m.wall(kiosk, EAST),
    [lo, hi] = [y + bottomM, y + topM];
  m.mass(kiosk, {
    wall: FALU,
    roof: '#b9b8b0',
    corners: HOUSE_WHITE,
    boards: true,
    plinth: '#8f908b',
    hatches: [{ side: EAST, s0: v0, s1: v1, y0: bottomM, y1: topM }],
  });
  // inside the hatch: a room 1.2 m deep, with shelves, the coffee urn and the sweets
  const deep = -1.2,
    inner = (out: Corner, a: readonly [number, number], b: readonly [number, number]) =>
      m.quad(INSIDE, out, front.at(...a, 0), front.at(...b, 0), front.at(...b, deep), front.at(...a, deep));
  inner([0, 1, 0], [v0, lo], [v1, lo]);
  inner([0, -1, 0], [v0, hi], [v1, hi]);
  inner([0, 0, 1], [v0, lo], [v0, hi]);
  inner([0, 0, -1], [v1, lo], [v1, hi]);
  const back = outBy(front, deep);
  // the back wall is a pane in the wall's own colour, so the room is lit in the evening as a shop's window is
  m.window(back, (v0 + v1) / 2, lo, v1 - v0, topM - bottomM, {
    panes: [1, 1],
    frame: INSIDE,
    frameM: 0.02,
    glass: INSIDE,
    shop: true,
  });
  for (const up of [0.35, 0.75]) {
    m.board(WOOD, back, v0, v1, lo + up, lo + up + 0.04, 0.3);
    spread(v0 + 0.1, v1 - 0.1, 11).forEach((s, i) => {
      const k = ['#d23a34', '#f2c230', '#3d9ad1', '#f1efe7', '#4f8f4a'][(i * 3 + (up > 0.5 ? 1 : 0)) % 5];
      m.board(k, back, s - 0.12, s + 0.12, lo + up + 0.04, lo + up + 0.2 + (i % 3) * 0.05, 0.24, 0.04);
    });
  }
  const [cu, , cv] = front.at(v0 + 0.6, 0, -0.45);
  m.cylinder(STEEL, cu, cv, lo, lo + 0.5, 0.16, 0.16, 12);
  m.cylinder(SHEET_BLACK, cu, cv, lo + 0.5, lo + 0.56, 0.17, 0.1, 12);
  // the counter, the frame, and the shutter held up as a roof over those who queue
  m.board(WOOD, front, v0 - 0.2, v1 + 0.2, lo - 0.08, lo, counterM);
  for (const s of [v0 + 0.3, (v0 + v1) / 2, v1 - 0.3])
    m.beam(HOUSE_WHITE, front.at(s, lo - 0.5, 0.03), front.at(s, lo - 0.08, counterM - 0.1), 0.07);
  for (const s of [v0 - 0.06, v1 + 0.06]) m.board(HOUSE_WHITE, front, s - 0.07, s + 0.07, lo, hi + 0.1, 0.06);
  m.board(HOUSE_WHITE, front, v0 - 0.13, v1 + 0.13, hi, hi + 0.12, 0.06);
  const flap = (up: number): Corner[] => [
    front.at(v0, hi + 0.12 + up, 0.05),
    front.at(v1, hi + 0.12 + up, 0.05),
    front.at(v1, hi + 0.42 + up, 1.15),
    front.at(v0, hi + 0.42 + up, 1.15),
  ];
  m.hull(HOUSE_WHITE, flap(0), flap(0.06), CLUB_GREEN);
  for (const s of [v0 + 0.05, v1 - 0.05])
    m.beam(STEEL, front.at(s, lo + 0.55, 0.06), front.at(s, hi + 0.4, 1.05), 0.04);
  // the menu beside it: chalk on a black board
  m.board(WOOD, front, 6.55, 7.6, y + 0.95, y + 2.25, 0.05);
  m.board('#22282a', front, 6.62, 7.53, y + 1.02, y + 2.18, 0.07);
  m.board('#e9e4d2', front, 6.85, 7.3, y + 1.98, y + 2.06, 0.08);
  for (let i = 0; i < 5; i++) {
    const at = y + 1.78 - i * 0.16;
    m.board('#e9e4d2', front, 6.72, 7.02 + ((i * 7) % 4) * 0.05, at, at + 0.04, 0.08);
    m.board('#f2c230', front, 7.32, 7.44, at, at + 0.04, 0.08);
  }
  m.window(front, 0.95, y + 1.05, 0.9, 1.05, { panes: [1, 2], shop: true });
  m.door(m.wall(kiosk, NORTH), 7.4, y + 0.05, 0.95, DOOR_GREEN);
  m.windowsAt(m.wall(kiosk, NORTH), [2, 4.8], y + 1.05, 1.4, 1.1, { panes: [2, 1], shop: true });
  m.windowsAt(m.wall(kiosk, WEST), [2.2, 5.6], y + 1.05, 1.2, 1.1, { panes: [2, 1] });
}

/** The last match's shirts, out to dry. */
function shirts(m: LandmarkModel) {
  const { u, v0, v1 } = CLUB_LINE,
    top = Math.max(m.ground(u, v0), m.ground(u, v1)) + 2;
  for (const v of [v0, v1]) {
    m.cylinder(STEEL, u, v, m.ground(u, v) - 0.3, top + 0.05, 0.05, 0.05, 8);
    m.box(STEEL, u - 0.5, u + 0.5, top - 0.03, top + 0.03, v - 0.03, v + 0.03);
  }
  for (const [side, us] of [-0.4, 0.4].entries()) {
    m.beam('#e8e8e4', [u + us, top, v0], [u + us, top, v1], 0.02);
    for (const [i, v] of spread(v0 + 0.3, v1 - 0.3, 8).entries()) {
      if ((i + side * 3) % 7 === 5) continue; // one has been taken in
      const k = side ? '#f1efe7' : CLUB_GREEN,
        piece = (a: number, b: number, lo: number, hi: number, c: Paint, t = 0.02) =>
          m.box(c, u + us - t, u + us + t, top - hi, top - lo, v + a, v + b);
      piece(-0.24, 0.24, 0.02, 0.7, k);
      piece(-0.4, 0.4, 0.02, 0.26, k);
      piece(-0.07, 0.07, 0.24, 0.52, side ? CLUB_GREEN : '#f1efe7', 0.03);
    }
  }
}

/** Which of a digit's seven bars are up: top, upper left, upper right, middle, lower left, lower right, bottom. */
const DIGITS = { 1: '0010010', 3: '1011011' } as const;

/** The scoreboard behind the north goal: the home side leads. */
function scoreboard(m: LandmarkModel, base: number) {
  const { u, v, w, h, y } = CLUB_SCOREBOARD,
    foot = base + y,
    ground = m.ground(u, v),
    face: Wall = { at: (s, up, out) => [u + s, up, v + 0.1 + out], normal: [0, 0, 1], along: [1, 0, 0] };
  for (const e of [-1.9, 1.9]) m.box('#e9e7de', u + e - 0.09, u + e + 0.09, ground - 0.4, foot + h, v - 0.2, v - 0.02);
  m.box(HOUSE_WHITE, u - w / 2 - 0.1, u + w / 2 + 0.1, foot - 0.1, foot + h + 0.1, v - 0.03, v + 0.08);
  m.board('#1b2420', face, -w / 2, w / 2, foot, foot + h, 0);
  const DH = 1.2,
    DW = 0.62,
    T = 0.19;
  for (const [n, at] of [
    [3, -1.35],
    [1, 1.35],
  ] as const) {
    const lo = foot + 0.2,
      bars = [
        [-DW / 2, DW / 2, DH - T, DH],
        [-DW / 2, -DW / 2 + T, DH / 2, DH],
        [DW / 2 - T, DW / 2, DH / 2, DH],
        [-DW / 2, DW / 2, DH / 2 - T / 2, DH / 2 + T / 2],
        [-DW / 2, -DW / 2 + T, 0, DH / 2],
        [DW / 2 - T, DW / 2, 0, DH / 2],
        [-DW / 2, DW / 2, 0, T],
      ];
    bars.forEach(([a, b, c, d], i) => {
      if (DIGITS[n][i] === '1') m.board('#ffd23e', face, at + a, at + b, lo + c, lo + d, 0.04);
    });
  }
  for (const up of [0.55, 0.95]) m.board('#ffd23e', face, -0.08, 0.08, foot + up, foot + up + 0.16, 0.04);
}

/** Two timber posts and a beam over the path, with the name on both sides and a ball on top. */
function portal(m: LandmarkModel, base: number) {
  const { u, v, w, y, h } = CLUB_PORTAL,
    foot = base + y;
  for (const e of [-1, 1]) {
    const pu = u + (e * w) / 2,
      g = m.ground(pu, v);
    m.box(FALU, pu - 0.17, pu + 0.17, g - 0.4, foot + h + 0.1, v - 0.17, v + 0.17);
    m.box('#8f908b', pu - 0.25, pu + 0.25, g - 0.4, g + 0.35, v - 0.25, v + 0.25);
    m.beam(FALU, [pu, foot - 0.8, v], [pu - e * 0.8, foot + 0.05, v], 0.14);
  }
  m.box(HOUSE_WHITE, u - w / 2 + 0.17, u + w / 2 - 0.17, foot, foot + h, v - 0.1, v + 0.1);
  // a little roof over the sign
  const eave = foot + h + 0.1,
    out = w / 2 + 0.45;
  for (const e of [-1, 1]) {
    const ring = (up: number): Corner[] => [
      [u - out, eave + up, v + e * 0.55],
      [u + out, eave + up, v + e * 0.55],
      [u + out, eave + 0.4 + up, v],
      [u - out, eave + 0.4 + up, v],
    ];
    m.hull(HOUSE_WHITE, ring(0), ring(0.1), SHEET_BLACK);
  }
  m.solid('#f4f4f0', new THREE.IcosahedronGeometry(0.4, 1), u, eave + 0.8, v);
  for (const [a, b, c] of [
    [0, 0, 1],
    [0, 0, -1],
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
  ])
    m.solid(
      '#22282a',
      new THREE.CylinderGeometry(0.13, 0.13, 0.05, 5).applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(a, b, c)),
      ),
      u + a * 0.38,
      eave + 0.8 + b * 0.38,
      v + c * 0.38,
    );
}

export function clubStore(m: LandmarkModel) {
  const { store } = CLUB_STORE.masses,
    y = m.base(store),
    front = m.wall(store, EAST),
    g = groundBy(m, front, 5.6);
  m.mass(store, { wall: FALU, roof: SHEET_BLACK, corners: HOUSE_WHITE, boards: true, plinth: '#8f908b' });
  // the mower's double gate, boarded, with its cross-braces
  m.board(HOUSE_WHITE, front, 4.05, 7.15, g - 0.3, g + 2.5, 0.06);
  for (const s of [4.85, 6.35]) {
    m.board(DOOR_GREEN, front, s - 0.72, s + 0.72, g, g + 2.38, 0.09);
    for (const up of [0.12, 1.13, 2.14]) m.board(HOUSE_WHITE, front, s - 0.7, s + 0.7, g + up, g + up + 0.12, 0.12);
    for (const up of [0.2, 1.2])
      m.beam(HOUSE_WHITE, front.at(s - 0.6, g + up, 0.1), front.at(s + 0.6, g + up + 0.95, 0.1), 0.07);
  }
  m.window(m.wall(store, NORTH), 3.55, y + 1.1, 1, 0.9, { panes: [2, 2], dark: true });
  m.window(m.wall(store, SOUTH), 3.55, y + 1.1, 1, 0.9, { panes: [2, 2], dark: true });
  m.windowsAt(m.wall(store, WEST), [3, 8.4], y + 1.3, 1, 0.7, { dark: true });
  // nets rolled up on brackets along the wall
  for (const up of [1.1, 1.6]) {
    m.beam('#e8e8e0', front.at(7.9, g + up, 0.2), front.at(11.1, g + up, 0.2), 0.24);
    for (const s of [8.3, 10.7]) m.board(SHEET_BLACK, front, s - 0.03, s + 0.03, g + up - 0.17, g + up - 0.11, 0.36);
  }
  const wheel = (u: number, v: number, r: number, wide: number) =>
    m.solid(SHEET_BLACK, new THREE.CylinderGeometry(r, r, wide, 14).rotateZ(Math.PI / 2), u, m.ground(u, v) + r, v);
  {
    // the machine that chalks the lines: a white tank on wheels, with a handle
    const { u, v } = CLUB_LINER,
      f = m.ground(u, v);
    for (const [du, dv] of [
      [-0.22, 0.3],
      [0.22, 0.3],
      [0, -0.35],
    ])
      wheel(u + du, v + dv, 0.13, 0.06);
    m.box('#f1efe7', u - 0.2, u + 0.2, f + 0.2, f + 0.55, v - 0.35, v + 0.25);
    m.box('#3d9ad1', u - 0.08, u + 0.08, f + 0.55, f + 0.6, v - 0.2, v - 0.04);
    for (const e of [-0.17, 0.17]) m.beam(STEEL, [u + e, f + 0.4, v + 0.25], [u + e, f + 1, v + 0.62], 0.04);
    m.beam(STEEL, [u - 0.2, f + 1, v + 0.62], [u + 0.2, f + 1, v + 0.62], 0.05);
  }
  {
    const { u, v } = CLUB_MOWER,
      f = m.ground(u, v);
    for (const e of [-0.4, 0.4]) {
      wheel(u + e, v + 0.55, 0.28, 0.2);
      wheel(u + e, v - 0.6, 0.19, 0.15);
    }
    m.box('#2f3436', u - 0.6, u + 0.6, f + 0.12, f + 0.26, v - 0.35, v + 0.25);
    m.box('#d8782a', u - 0.3, u + 0.3, f + 0.28, f + 0.78, v - 0.9, v - 0.15);
    m.box('#d8782a', u - 0.42, u + 0.42, f + 0.5, f + 0.62, v + 0.2, v + 0.9);
    m.box(SHEET_BLACK, u - 0.24, u + 0.24, f + 0.62, f + 0.74, v + 0.22, v + 0.65);
    m.box(SHEET_BLACK, u - 0.24, u + 0.24, f + 0.74, f + 1.15, v + 0.6, v + 0.7);
    m.beam(SHEET_BLACK, [u, f + 0.7, v - 0.2], [u, f + 1.05, v], 0.05);
    m.solid(SHEET_BLACK, new THREE.TorusGeometry(0.17, 0.025, 6, 14).rotateX(-1.1), u, f + 1.06, v);
  }
}
