// Tallåsen's clubhouse with its deck, the cabin and the shed behind it, the entrance and the scoreboard (#2530), drawn on
// their masses (world/landmarks.ts) as landmarks.ts draws the rest, which lists them. Off photos from the pitch and the
// road; the house's south and west sides, and the cabin's back, no photo shows whole.
import * as THREE from 'three';
import {
  CLUB_BOOTH,
  CLUB_CABIN,
  CLUB_DECK,
  CLUB_DECK_M,
  CLUB_GATE,
  CLUB_HOUSE,
  CLUB_PINES,
  CLUB_SCOREBOARD,
  CLUB_SHED,
  CLUB_STAIRS,
  CLUB_TABLES,
  doorSteps,
  type LandmarkMass,
  massRoofAt,
  RoofKind,
  STEPS_GROUND_M,
  WallSide,
} from '#world/landmarks';
import { hashInts } from '#world/random';
import { HOUSE_WHITE } from './house-meshes';
import type { LandmarkModel, Paint, Wall } from './landmark-kit';
import { groundBy, Heading, picnicTable, SHEET_BLACK, spread } from './landmark-parts';
import type { Corner } from './shell-face';

const { NORTH, SOUTH, WEST, EAST } = WallSide;
const RED = '#93332c',
  RED_JOINT = '#74271f',
  PLASTER = '#e9e8e3',
  CONCRETE = '#85898b',
  DOOR_BROWN = '#8d7767',
  OLD_BOARDS = '#4d433b',
  NEW_WOOD = '#d0a86e',
  DECKING = '#b8ab95',
  STEEL = '#aeb3b5';
const PANEL_M = 0.24;

/** The joints between a panel's horizontal boards, from `s0` to `s1` along a wall and `y0` to `y1` up it. */
function joints(m: LandmarkModel, w: Wall, s0: number, s1: number, y0: number, y1: number, k: Paint = RED_JOINT) {
  for (let y = y0 + PANEL_M; y < y1 - 0.05; y += PANEL_M)
    m.quad(k, w.normal, w.at(s0, y, 0.02), w.at(s1, y, 0.02), w.at(s1, y + 0.03, 0.02), w.at(s0, y + 0.03, 0.02));
}

/** The changing rooms' brown door and the small high windows, along a wall of plaster under `top`. */
function changingRooms(m: LandmarkModel, w: Wall, doors: readonly number[], windows: readonly number[], top: number) {
  for (const s of doors) {
    const g = groundBy(m, w, s);
    m.door(w, s, g, 0.9, DOOR_BROWN, { h: Math.min(2.05, top - g - 0.2), frame: '#cfc8bd' });
  }
  m.windowsAt(w, windows, top - 0.85, 0.62, 0.55, { panes: [1, 1], frameM: 0.06, frame: '#d8d6cf' });
}

export function clubhouse(m: LandmarkModel) {
  const { house, porch } = CLUB_HOUSE.masses,
    y = m.base(house),
    eave = y + house.eaveM,
    floor = m.base(CLUB_DECK.masses.deck) + CLUB_DECK_M,
    front = m.wall(house, EAST);
  m.mass(house, { wall: RED, roof: SHEET_BLACK, corners: HOUSE_WHITE, plinth: null });
  for (const [side, s0, s1] of [
    [EAST, house.v0, house.v1],
    [WEST, house.v0, house.v1],
    [SOUTH, house.u0, house.u1],
  ] as const) {
    const w = m.wall(house, side);
    m.board(PLASTER, w, s0 - 0.08, s1 + 0.08, y - 3, floor, 0.08);
    joints(m, w, s0, s1, floor, eave);
  }
  // the gable over the deck: the joints end at the roof's slopes
  const gable = m.wall(house, NORTH),
    mid = (house.u0 + house.u1) / 2,
    rise = house.roof?.riseM ?? 0;
  joints(m, gable, house.u0, house.u1, floor, eave);
  for (let up = PANEL_M; up < rise - 0.1; up += PANEL_M) {
    const half = ((house.u1 - house.u0) / 2) * (1 - up / rise) - 0.05;
    joints(m, gable, mid - half, mid + half, eave + up - PANEL_M, eave + up + 0.06);
  }
  changingRooms(m, front, [22.4, 17.4, 11.9], [24.8, 23.7, 21.2, 19.7, 15.7, 13.5, 10.6, 9], floor);
  // the white band round the upper floor's windows: low by the four small ones, deep by the club room's
  m.board(HOUSE_WHITE, front, 17.6, house.v1 - 0.18, eave - 0.95, eave - 0.2, 0.06);
  m.board(HOUSE_WHITE, front, 8.05, 17.6, eave - 1.75, eave - 0.2, 0.06);
  const proud: Wall = { ...front, at: (s, h, out) => front.at(s, h, out + 0.06) };
  m.windowsAt(proud, [22.6, 21.3, 20, 18.7], eave - 0.82, 0.62, 0.5, { panes: [1, 1], frameM: 0.05 });
  m.windowsAt(proud, [16.8, 15.5, 14.2, 12.9, 11.6, 10.3, 9], eave - 1.62, 0.8, 1.28, { panes: [1, 1], frameM: 0.07 });
  m.windowsAt(m.wall(house, WEST), [12, 16, 20], eave - 1.6, 1.2, 1.1);
  m.windowsAt(m.wall(house, SOUTH), [1.6, 5.4], eave - 1.6, 1.2, 1.1);
  m.chimney(house, 2.7, 19.6, 0.5, 0.75, SHEET_BLACK);
  m.chimney(house, 2.7, 13.8, 0.62, 0.95, SHEET_BLACK);
  // the porch: white and glazed, its roof out over the deck on a post
  const roof = m.base(porch) + porch.eaveM,
    { u0, u1, v0, v1 } = porch,
    glassed = { panes: [1, 1] as const, frameM: 0.08 };
  m.box(HOUSE_WHITE, u0, u1, floor, roof - 0.12, v0, v1);
  m.window(m.wall(porch, EAST), (v0 + v1) / 2, floor + 0.95, 1.1, 1.05, glassed);
  m.window(m.wall(porch, NORTH), u0 + 0.55, floor + 0.1, 0.85, 1.95, { ...glassed, panes: [1, 2] });
  m.window(m.wall(porch, NORTH), u1 - 0.6, floor + 0.95, 0.85, 1.05, glassed);
  m.box(HOUSE_WHITE, u0 - 0.2, u1 + 0.25, roof - 0.12, roof + 0.06, v0 - 1.8, v1);
  m.box(SHEET_BLACK, u0 - 0.16, u1 + 0.21, roof + 0.06, roof + 0.1, v0 - 1.76, v1);
  for (const u of [u0 - 0.05, u1 + 0.1]) m.box(HOUSE_WHITE, u - 0.06, u + 0.06, floor, roof - 0.1, v0 - 1.7, v0 - 1.58);
}

export function clubDeck(m: LandmarkModel) {
  const { deck } = CLUB_DECK.masses,
    y = m.base(deck),
    floor = y + CLUB_DECK_M,
    [north, east, west] = [NORTH, EAST, WEST].map(side => m.wall(deck, side));
  m.mass(deck, { wall: PLASTER, plinth: null });
  m.quad(
    DECKING,
    [0, 1, 0],
    [deck.u0, floor, deck.v0],
    [deck.u1, floor, deck.v0],
    [deck.u1, floor, deck.v1],
    [deck.u0, floor, deck.v1],
  );
  for (let v = 0.4; v < deck.v1; v += 0.4)
    m.quad(
      '#95886f',
      [0, 1, 0],
      [0, floor + 0.01, v],
      [9, floor + 0.01, v],
      [9, floor + 0.01, v + 0.03],
      [0, floor + 0.01, v + 0.03],
    );
  // plaster to the pitch and round the corner, bare concrete under the rest
  m.board(CONCRETE, north, 0, 4.6, y - 1, floor - 0.12, 0.03);
  m.board(CONCRETE, west, 0, deck.v1, y - 1, floor - 0.12, 0.03);
  changingRooms(m, east, [7.3, 4], [6.3, 5.2, 2.95], floor);
  m.window(east, 1.4, y + 0.95, 1, 1.15, { panes: [2, 1] });
  m.window(north, 7.9, y + 1.05, 0.85, 1, { panes: [1, 2] });
  m.door(north, 6, groundBy(m, north, 6), 0.95, '#6d5a4c', { h: 2.05 });
  // its edge, and the railing: boards with names on towards the pitches, old dark ones round the rest
  for (const [w, s1] of [
    [north, deck.u1],
    [east, deck.v1],
    [west, deck.v1],
  ] as const)
    m.board(SHEET_BLACK, w, -0.05, s1 + 0.05, floor - 0.2, floor + 0.02, 0.06);
  for (const [w, s0, s1] of [
    [north, 2.3, deck.u1 + 0.12],
    [east, -0.12, deck.v1],
  ] as const) {
    m.board('#f3f3f0', w, s0, s1, floor - 0.08, floor + 0.92, 0.12, 0.05);
    for (const s of spread(s0, s1, 5)) m.board(OLD_BOARDS, w, s - 0.05, s + 0.05, floor, floor + 0.9, 0.05, -0.05);
  }
  const { s: at, w } = CLUB_STAIRS,
    half = w / 2 + 0.35;
  oldFence(m, north, 0, 2.3, floor);
  oldFence(m, west, 0, at - half, floor);
  oldFence(m, m.wall(deck, SOUTH), CLUB_HOUSE.masses.house.u1, deck.u1, floor);
  // the stairs in pale new wood, with a rail on the side away from the house
  const [gu, , gv] = west.at(at, 0, STEPS_GROUND_M),
    ground = m.ground(gu, gv),
    { treads } = doorSteps(floor, ground, w);
  treads.forEach((t, i) => {
    const from = i ? treads[i - 1].outM - 0.06 : 0;
    m.board(NEW_WOOD, west, at - half, at + half, t.y - 0.06, t.y, t.outM, from);
  });
  const last = treads[treads.length - 1];
  for (const s of [at - half + 0.12, at, at + half - 0.12])
    m.beam('#a98450', west.at(s, floor - 0.2, 0.5), west.at(s, ground - 0.05, last.outM - 0.05), 0.1);
  const rail = at - half + 0.06,
    post = (out: number, foot: number) =>
      m.board(NEW_WOOD, west, rail - 0.05, rail + 0.05, foot - 0.3, foot + 0.95, out + 0.05, out - 0.05);
  post(0.1, floor);
  for (const t of treads.filter((_, i) => i % 4 === 3)) post(t.outM - 0.15, t.y);
  m.beam(NEW_WOOD, west.at(rail, floor + 0.95, 0.05), west.at(rail, floor + 0.95, 0.6), 0.09);
  m.beam(NEW_WOOD, west.at(rail, floor + 0.95, 0.6), west.at(rail, last.y + 0.95, last.outM), 0.09);
  for (const { u, v } of CLUB_TABLES) picnicTable(m, u, v, Heading.U, '#a9a49a');
  entrance(m);
  scoreboard(m);
}

/** A close fence of old upright boards along the deck's edge. */
function oldFence(m: LandmarkModel, w: Wall, s0: number, s1: number, floor: number) {
  m.board(OLD_BOARDS, w, s0, s1, floor - 0.05, floor + 0.95, 0.09, 0.03);
  for (let s = s0 + 0.16; s < s1 - 0.05; s += 0.16) {
    const at = (a: number, up: number) => w.at(a, floor + up, 0.1);
    m.quad('#372f29', w.normal, at(s, -0.03), at(s + 0.025, -0.03), at(s + 0.025, 0.93), at(s, 0.93));
  }
  m.beam('#2f2a27', w.at(s0, floor + 1.12, 0.04), w.at(s1, floor + 1.12, 0.04), 0.06);
  for (const s of spread(s0, s1, 3)) m.board('#2f2a27', w, s - 0.03, s + 0.03, floor + 0.9, floor + 1.12, 0.07, 0.01);
}

/** The entrance: one long mossy roof on white posts, over the ticket booth and the path, whose gates stand open. */
function entrance(m: LandmarkModel) {
  const b = CLUB_BOOTH,
    y = m.base(b),
    beam = y + CLUB_GATE.freeM,
    top = y + b.eaveM,
    [u0, u1] = [CLUB_GATE.u0, b.u1],
    roof: LandmarkMass = {
      u0: u0 - 0.1,
      u1: u1 + 0.1,
      v0: b.v0 - 0.45,
      v1: b.v1 + 0.45,
      eaveM: b.eaveM,
      roof: { kind: RoofKind.GABLE, riseM: 0.95 },
    };
  m.mass(b, { wall: RED, plinth: null });
  for (const [side, s0, s1] of [
    [NORTH, b.u0, b.u1],
    [SOUTH, b.u0, b.u1],
    [EAST, b.v0, b.v1],
    [WEST, b.v0, b.v1],
  ] as const)
    joints(m, m.wall(b, side), s0, s1, y, beam);
  for (const u of [u0, CLUB_GATE.u1, b.u0, b.u1])
    for (const v of [b.v0, b.v1]) {
      const g = m.ground(u, v);
      m.box(HOUSE_WHITE, u - 0.09, u + 0.09, g - 0.3, beam, v - 0.09, v + 0.09);
      m.box(CONCRETE, u - 0.12, u + 0.12, g - 0.3, g + 0.08, v - 0.12, v + 0.12);
    }
  for (const v of [b.v0, b.v1]) m.box(HOUSE_WHITE, u0 - 0.5, u1 + 0.5, beam, top + 0.05, v - 0.08, v + 0.08);
  m.box('#e4e2da', u0 - 0.1, u1 + 0.1, top - 0.02, top + 0.02, b.v0, b.v1); // the boarded ceiling
  // the roof's height counts from the booth's base, as the rest does, not from the ground at its own corners
  const slope = (u: number, v: number, up = 0): Corner => [u, y + massRoofAt(roof, u, v) + up, v],
    ridge = (roof.v0 + roof.v1) / 2,
    [w0, w1] = [roof.u0 - 0.45, roof.u1 + 0.45];
  for (const [e, edge] of [
    [-1, roof.v0 - 0.15],
    [1, roof.v1 + 0.15],
  ] as const) {
    const ring = (up: number) => [slope(w0, edge, up), slope(w1, edge, up), slope(w1, ridge, up), slope(w0, ridge, up)];
    m.hull('#4a3f36', ring(0), ring(0.12), '#6b5b4b');
    m.box(
      SHEET_BLACK,
      w0,
      w1,
      y + massRoofAt(roof, 0, edge) - 0.04,
      y + massRoofAt(roof, 0, edge) + 0.08,
      edge + e * 0.02 - 0.06,
      edge + e * 0.02 + 0.06,
    );
    // tiles in courses, with moss on every other one, thickest towards the eave
    const rows = 7,
      cols = 34;
    for (let r = 0; r < rows; r++) {
      const [a, z] = [r / rows, (r + 0.94) / rows].map(t => edge + (ridge - edge) * t);
      for (let c = 0; c < cols; c++) {
        const [l, rr] = [c / cols, (c + 0.86) / cols].map(t => w0 + (w1 - w0) * t),
          roll = hashInts(c + (e + 1) * 100, r * 7 + 3),
          k = roll < 0.42 - r * 0.03 ? '#7d8442' : roll < 0.6 ? '#8a6f4c' : '#735f4d';
        m.quad(k, [0, 1, 0], slope(l, a, 0.16), slope(rr, a, 0.16), slope(rr, z, 0.13), slope(l, z, 0.13));
      }
    }
  }
  m.beam('#5b4d40', slope(w0, ridge, 0.14), slope(w1, ridge, 0.14), 0.2);
  for (const u of [w0, w1])
    for (const edge of [roof.v0 - 0.15, roof.v1 + 0.15])
      m.beam(HOUSE_WHITE, slope(u, edge, 0.06), slope(u, ridge, 0.06), 0.17);
  // the hatch tickets are sold through, and the notice under it
  const side = m.wall(b, WEST);
  m.window(side, b.v0 + 0.55, y + 1.45, 0.62, 1.15, { panes: [1, 1], frameM: 0.12 });
  m.board('#33383a', side, b.v0 + 1, b.v0 + 1.9, y + 1.55, y + 2.25, 0.04);
  m.board('#e8c53a', side, b.v0 + 0.42, b.v0 + 0.72, y + 0.95, y + 1.3, 0.04);
  const bin = m.ground(b.u0 - 0.1, b.v0 - 0.4);
  m.box('#3a3431', b.u0 - 0.38, b.u0 + 0.08, bin, bin + 1.1, b.v0 - 0.58, b.v0 - 0.18);
  m.box('#26221f', b.u0 - 0.4, b.u0 + 0.1, bin + 1.1, bin + 1.2, b.v0 - 0.6, b.v0 - 0.16);
  for (const u of [CLUB_GATE.u0 + 0.02, CLUB_GATE.u1 - 0.02]) leaf(m, u, b.v0 + 0.12, b.v1 - 0.12);
  // the flagpole behind it, with no flag up on a weekday
  const [pu, pv] = [b.u1 - 0.7, b.v1 + 2.2],
    foot = m.ground(pu, pv);
  m.cylinder('#f0f0ec', pu, pv, foot - 0.3, foot + 9, 0.07, 0.04, 8);
  m.cylinder(STEEL, pu, pv, foot + 9, foot + 9.12, 0.08, 0.08, 8);
}

/** One black gate leaf, open: bars in a frame with its top corner rounded, from `v0`, where it hangs, to `v1`. */
function leaf(m: LandmarkModel, u: number, v0: number, v1: number) {
  const k = '#1d1f20',
    y = m.ground(u, v0) + 0.1,
    h = 2,
    r = 0.25;
  m.beam(k, [u, y, v0], [u, y + h, v0], 0.07);
  m.beam(k, [u, y + h, v0], [u, y + h, v1 - r], 0.06);
  m.beam(k, [u, y + h, v1 - r], [u, y + h - r, v1], 0.06);
  m.beam(k, [u, y + h - r, v1], [u, y, v1], 0.06);
  for (const up of [0, 0.25]) m.beam(k, [u, y + up, v0], [u, y + up, v1], 0.06);
  for (const v of spread(v0, v1, 13)) m.beam(k, [u, y, v], [u, y + h - (v > v1 - r ? r / 2 : 0), v], 0.03);
}

/** The white board behind the south goal: too far off in the photos to read, so what it says is made up. */
function scoreboard(m: LandmarkModel) {
  const { u, v, w, h, upM } = CLUB_SCOREBOARD,
    foot = m.ground(u, v) + upM;
  for (const e of [-1.2, 1.2]) m.box(STEEL, u + e - 0.06, u + e + 0.06, foot - upM - 0.4, foot + h, v + 0.02, v + 0.14);
  m.box('#f1f3f3', u - w / 2, u + w / 2, foot, foot + h, v - 0.05, v + 0.03);
  m.box('#2c5c9a', u - w / 2 + 0.1, u + w / 2 - 0.1, foot + h - 0.32, foot + h - 0.12, v - 0.07, v - 0.05);
  const plate = (at: number) => m.box('#23282a', u + at - 0.3, u + at + 0.3, foot + 0.15, foot + 1, v - 0.07, v - 0.05),
    bar = (a: number, b: number, lo: number, hi: number) =>
      m.box('#f1f3f3', u + a, u + b, foot + lo, foot + hi, v - 0.09, v - 0.07);
  // 2–1 to the home side, which is on the left as you look south: east
  plate(0.75);
  plate(-0.75);
  for (const lo of [0.25, 0.53, 0.81]) bar(0.58, 0.92, lo, lo + 0.08);
  bar(0.58, 0.66, 0.57, 0.85);
  bar(0.84, 0.92, 0.29, 0.57);
  bar(-0.79, -0.71, 0.25, 0.89);
}

/** A tall pine: a bare trunk, red in its upper half, and a ragged crown at its top. */
function pine(m: LandmarkModel, u: number, v: number, h: number, seed: number) {
  const g = m.ground(u, v),
    roll = (i: number) => hashInts(seed + 11, i);
  m.cylinder('#6f5a4b', u, v, g - 0.4, g + h * 0.35, 0.3, 0.24, 8);
  m.cylinder('#b3683f', u, v, g + h * 0.35, g + h * 0.9, 0.24, 0.1, 8);
  // clumps of needles at the ends of a few crooked branches, widest a little up the crown and flat on top
  for (let i = 0; i < 9; i++) {
    const t = i / 8,
      a = i * 2.4 + roll(i) * 1.4,
      out = i === 8 ? 0 : (2.5 - 1.5 * t) * (0.65 + 0.6 * roll(i + 20)),
      r = (2 - 0.45 * t) * (0.8 + 0.4 * roll(i + 40)),
      [cu, cy, cv] = [u + Math.cos(a) * out, g + h * (0.55 + 0.4 * t), v + Math.sin(a) * out];
    m.beam('#a5603b', [u, cy - 1, v], [cu, cy, cv], 0.13);
    m.solid(
      ['#5b7a48', '#66864f', '#4e6d40'][i % 3],
      new THREE.IcosahedronGeometry(r, 1).scale(1, 0.62, 1).rotateY(a),
      cu,
      cy,
      cv,
    );
  }
}

export function clubCabin(m: LandmarkModel) {
  const { cabin } = CLUB_CABIN.masses,
    y = m.base(cabin),
    front = m.wall(cabin, EAST),
    red = '#a83a2c',
    [p0, p1] = [3.1, 8.7],
    [lo, hi] = [y + 0.12, y + 2.2],
    deep = -1.5;
  m.mass(cabin, {
    wall: red,
    roof: SHEET_BLACK,
    corners: HOUSE_WHITE,
    boards: true,
    plinth: CONCRETE,
    hatches: [{ side: EAST, s0: p0, s1: p1, y0: 0.12, y1: 2.2 }],
  });
  // the open porch, white inside, with its door, a window and a low rail
  const inner = (k: Paint, out: Corner, a: readonly [number, number], b: readonly [number, number]) =>
    m.quad(k, out, front.at(...a, 0), front.at(...b, 0), front.at(...b, deep), front.at(...a, deep));
  inner(DECKING, [0, 1, 0], [p0, lo], [p1, lo]);
  inner(HOUSE_WHITE, [0, -1, 0], [p0, hi], [p1, hi]);
  inner(HOUSE_WHITE, [0, 0, 1], [p0, lo], [p0, hi]);
  inner(HOUSE_WHITE, [0, 0, -1], [p1, lo], [p1, hi]);
  const back: Wall = { ...front, at: (s, h, out) => front.at(s, h, out + deep) };
  m.quad('#e6e4dc', front.normal, back.at(p0, lo, 0), back.at(p1, lo, 0), back.at(p1, hi, 0), back.at(p0, hi, 0));
  m.board('#f7f6f1', back, 5.3, 6.3, lo, hi - 0.1, 0.06);
  m.windowsAt(back, [4.2, 7.5], lo + 0.85, 1.1, 1);
  for (const s of [p0, 5.05, 6.55, p1]) m.board(HOUSE_WHITE, front, s - 0.08, s + 0.08, lo, hi, 0.05, -0.1);
  m.board(HOUSE_WHITE, front, p0, p1, hi - 0.04, hi + 0.16, 0.06);
  for (const [a, b] of [
    [p0, 5.05],
    [6.55, p1],
  ])
    for (const up of [0.35, 0.8]) m.board(HOUSE_WHITE, front, a, b, lo + up, lo + up + 0.1, 0.03, -0.04);
  const wide = { panes: [2, 1] as const, frameM: 0.16 };
  m.windowsAt(front, [1.6, 10.15], y + 0.85, 1.35, 1.15, wide);
  m.window(m.wall(cabin, SOUTH), 3.5, y + 0.85, 1.2, 1.15, wide);
  m.windowsAt(m.wall(cabin, WEST), [2.6, 8.8], y + 0.85, 1.2, 1.15, wide);
  shed(m, red);
  for (const [i, { u, v, h }] of CLUB_PINES.entries()) pine(m, u, v, h, i);
}

function shed(m: LandmarkModel, red: Paint) {
  const y = m.base(CLUB_SHED),
    front = m.wall(CLUB_SHED, EAST),
    at = CLUB_SHED.v1 - 1.15;
  // a square house's ridge runs along its longer side, so the gable is the end with the door
  m.mass(CLUB_SHED, { wall: red, roof: SHEET_BLACK, corners: HOUSE_WHITE, boards: true, plinth: CONCRETE });
  m.board(HOUSE_WHITE, front, at - 0.85, at + 0.85, y, y + 2.05, 0.05);
  m.board('#8ba3b5', front, at - 0.75, at + 0.75, y + 0.05, y + 1.95, 0.08);
  m.board('#6f8798', front, at - 0.02, at + 0.02, y + 0.05, y + 1.95, 0.09);
}
