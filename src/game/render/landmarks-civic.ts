// The health centre, the sports hall and the pizzeria, drawn on their masses (world/landmarks.ts) as landmarks.ts draws
// the rest, which lists them. Plans and roofs are off the orthophoto and the walls off photos, but
// for the sides no photo showed: the sports hall's changing rooms and way in, and the pizzeria's yard side.
import { HEALTH_CENTRE, type LandmarkMass, PIZZERIA, PIZZERIA_BENCHES, SPORTS_HALL, WallSide } from '#world/landmarks';
import {
  PIZZERIA_DOOR,
  PIZZERIA_SIDE_LIGHT_HEAD_M,
  PIZZERIA_SIDE_LIGHTS,
  PIZZERIA_STEP_DOWN_M,
  PIZZERIA_V0_M,
  PIZZERIA_WINDOW_HEAD_OVER_BASE_M,
  PIZZERIA_WINDOW_SILL_OVER_BASE_M,
  PIZZERIA_WINDOWS,
  pizzeriaRoom,
} from '#world/pizzeria';
import { HOUSE_WHITE } from './house-meshes';
import type { LandmarkModel, MassLook, Paint, PaneLook, Wall } from './landmark-kit';
import { flagpole, gate, groundBy, outBy, SHEET_BLACK, solarPanels, spread } from './landmark-parts';
import type { Corner } from './shell-face';

const { NORTH, SOUTH, WEST, EAST } = WallSide;
type Pt = readonly [number, number];
const GREY = '#8d9291',
  PANEL_BLUE = '#27466f';
/** How far the sports hall's brick stands out from its sheet walls (m). */
const BRICK_OUT_M = 0.07;

/** A hood or a roof light on a flat roof. */
const boxOn = (m: LandmarkModel, mass: LandmarkMass, k: Paint, u: number, v: number, half: number, up: number) => {
  const y = m.base(mass) + mass.eaveM;
  m.box(k, u - half, u + half, y, y + 0.22 + up, v - half, v + half);
};

/** A white board with a scalloped lower edge along a wall, from one point of it (along, height) to another. */
function scalloped(m: LandmarkModel, w: Wall, [s0, y0]: Pt, [s1, y1]: Pt, out: number) {
  const n = Math.round(Math.abs(s1 - s0) / 0.42),
    at = (t: number, drop: number, o = out + 0.06) => w.at(s0 + (s1 - s0) * t, y0 + (y1 - y0) * t - drop, o),
    ring = (o: number) => [at(0, 0.2, o), at(1, 0.2, o), at(1, 0, o), at(0, 0, o)];
  m.hull(HOUSE_WHITE, ring(out), ring(out + 0.06));
  for (let i = 0; i < n; i++)
    m.quad(
      HOUSE_WHITE,
      w.normal,
      at(i / n, 0.18),
      at((i + 0.25) / n, 0.36),
      at((i + 0.75) / n, 0.36),
      at((i + 1) / n, 0.18),
    );
}

/** How far up a gable's slopes its hipped top cuts them. */
const CLIP = 0.56;
const OVER_M = 0.55;

/**
 * The roof of a gabled mass whose tops are hipped back, with white scalloped boards round it, seen from `ends`: one of
 * them where the other end runs into another roof. With one end, the slopes run `reachM` back from it (m), by default to
 * the mass's far end: past it, under the roof it runs into, so no gap opens between the two.
 */
function halfHipped(
  m: LandmarkModel,
  mass: LandmarkMass,
  ends: readonly WallSide[],
  wall: Paint,
  tiles: Paint,
  reachM?: number,
) {
  const across = ends[0] === NORTH || ends[0] === SOUTH,
    [s0, s1, len] = across ? [mass.u0, mass.u1, mass.v1 - mass.v0] : [mass.v0, mass.v1, mass.u1 - mass.u0],
    [mid, half] = [(s0 + s1) / 2, (s1 - s0) / 2],
    eave = m.base(mass) + mass.eaveM,
    y = (t: number) => eave + (mass.roof?.riseM ?? 0) * t, // `t` up a slope: 0 at the eave, 1 at the ridge
    s = (e: number, t: number) => mid + e * half * (1 - t),
    low = -OVER_M / half,
    setback = half * (1 - CLIP), // as steep as the slopes
    near = m.wall(mass, ends[0]),
    [back, ridgeBack] = ends.length > 1 ? [-len - OVER_M, setback - len] : [-(reachM ?? len), -(reachM ?? len)],
    // one face, not a slab: the ink would draw the slabs' ends as folds across the slope
    face = (...ring: [Corner, Corner, Corner, Corner]) => {
      const [a, b, c, d] = ring.map(([u, h, v]): Corner => [u, h + 0.16, v]);
      m.quad(tiles, [0, 1, 0], a, b, c, d);
    };
  for (const e of [-1, 1]) {
    const at = (t: number, out: number) => near.at(s(e, t), y(t), out);
    face(at(low, back), at(low, OVER_M), at(CLIP, OVER_M), at(CLIP, back));
    face(at(CLIP, back), at(CLIP, OVER_M), at(1, -setback), at(1, ridgeBack));
  }
  for (const side of ends) {
    const w = m.wall(mass, side),
      ring = [
        w.at(s0, eave, 0),
        w.at(s1, eave, 0),
        w.at(s(1, CLIP), y(CLIP), 0),
        w.at(s(-1, CLIP), y(CLIP), 0),
      ] as const;
    m.quad(wall, w.normal, ...ring);
    face(
      w.at(s(-1, CLIP), y(CLIP), OVER_M),
      w.at(s(1, CLIP), y(CLIP), OVER_M),
      w.at(mid, y(1), -setback),
      w.at(mid, y(1), -setback),
    );
    for (const e of [-1, 1]) scalloped(m, w, [s(e, low), y(low) + 0.14], [s(e, CLIP), y(CLIP) + 0.14], OVER_M);
    scalloped(m, w, [s(-1, CLIP), y(CLIP) + 0.12], [s(1, CLIP), y(CLIP) + 0.12], OVER_M);
  }
}

/** The health centre's way in: a wide green glass front with sliding doors in its middle. */
function healthDoors(m: LandmarkModel) {
  const { porch } = HEALTH_CENTRE.masses,
    w = m.wall(porch, EAST),
    mid = (porch.v0 + porch.v1) / 2,
    g = groundBy(m, w, mid),
    green = '#3fa88a';
  for (const e of [-1, 1]) m.board(HOUSE_WHITE, w, mid + e * 2.55 - 0.1, mid + e * 2.55 + 0.1, g - 0.4, g + 2.5, 0.08);
  m.board(HOUSE_WHITE, w, mid - 2.65, mid + 2.65, g + 2.5, g + 2.7, 0.08);
  m.window(w, mid, g, 4.9, 2.5, { panes: [6, 3], frame: green, bars: green, shop: true });
  // crossed, so nobody walks into them
  for (const e of [-1, 1]) {
    m.board(HOUSE_WHITE, w, mid + e * 0.07 - 0.05, mid + e * 0.07 + 0.05, g, g + 2.4, 0.14);
    for (const [a, b] of [
      [1.05, 1.55],
      [1.05, 0.55],
    ])
      m.beam(HOUSE_WHITE, w.at(mid + e * 0.1, g + a, 0.12), w.at(mid + e * 0.8, g + b, 0.12), 0.06);
  }
}

/** A heat pump on its brackets, by a wall. */
function heatPump(m: LandmarkModel, w: Wall, s: number) {
  const y = groundBy(m, w, s) + 0.45;
  m.board('#e6e6e0', w, s - 0.45, s + 0.45, y, y + 0.7, 0.42, 0.08);
  m.cylinderOn({ ...w, at: (a, b, out) => w.at(a, b, out + 0.42) }, s - 0.12, y + 0.35, 0.26, 0.04, SHEET_BLACK);
}

export function healthCentre(m: LandmarkModel) {
  const { front, back, wing, porch } = HEALTH_CENTRE.masses,
    red = '#8c2f2a',
    tiles = '#523830',
    y = m.base(front),
    [yWing, yBack, yPorch] = [m.base(wing), m.base(back), m.base(porch)], // each part on its own ground, as its walls are
    look: MassLook = { wall: red, corners: HOUSE_WHITE, boards: true, plinth: null },
    row: PaneLook = { panes: [4, 3], frame: '#f1f0ea', frameM: 0.14 },
    pair: PaneLook = { ...row, panes: [2, 3] };
  m.mass(back, { ...look, roof: '#3b3d3e', trim: red });
  for (const mass of [front, wing, porch]) m.mass({ ...mass, roof: undefined }, look);
  halfHipped(m, front, [WEST], red, tiles, (wing.u0 + wing.u1) / 2 - front.u0); // to the wing's ridge, under its roof
  halfHipped(m, wing, [NORTH, SOUTH], red, tiles);
  halfHipped(m, porch, [EAST], red, tiles);
  healthDoors(m);
  const north = m.wall(front, NORTH),
    end = m.wall(wing, NORTH),
    east = m.wall(wing, EAST),
    [lip, wingLip] = [y + 3.05, yWing + 3.05];
  scalloped(m, north, [-0.5, lip], [47, lip], OVER_M);
  for (const [a, b] of [
    [-0.5, 4.2],
    [12.4, 37.6],
  ])
    scalloped(m, east, [a, wingLip], [b, wingLip], OVER_M);

  // along the street: the gym furthest off, then the clinic's rooms, and the chemist's in the gable
  m.windowsAt(north, [3, 14.6, 28.5, 36.5], y + 0.85, 2.3, 1.35, row);
  m.windowsAt(north, [39.8, 45.4], y + 0.85, 1.5, 1.35, pair);
  for (const s of [17.6, 38.2]) m.door(north, s, groundBy(m, north, s), 1, '#eceae2');
  m.door(north, 42.6, groundBy(m, north, 42.6), 1.6, '#eceae2', { glazed: true });
  for (const s of [12, 24, 33]) m.board(HOUSE_WHITE, north, s - 0.05, s + 0.05, y - 1, lip - 0.1, 0.12, 0.02);
  heatPump(m, north, 12.6);
  m.door(end, 50, groundBy(m, end, 50), 1, '#eceae2');
  m.window(end, 54.2, yWing + 0.85, 2.9, 1.35, row);
  heatPump(m, end, 57);
  m.window(end, 60.6, yWing + 0.85, 1.4, 1.35, pair);
  m.door(end, 62.3, groundBy(m, end, 62.3), 1, '#eceae2');

  // towards the car park
  m.window(east, 1.9, yWing + 0.75, 1.5, 1.45, pair);
  m.window(m.wall(porch, NORTH), 67.1, yPorch + 0.55, 0.9, 1.7, { ...pair, panes: [1, 1] });
  m.windowsAt(east, [14.2, 20.4, 23.6, 26.8, 30, 33.8], yWing + 0.75, 1.5, 1.45, pair);
  m.door(east, 17.4, groundBy(m, east, 17.4), 1, '#eceae2');
  // planters and boulders in the gravel along the wall
  for (const [v, planter] of [
    [1.4, 0],
    [2.4, 1],
    [3.6, 0],
    [14, 1],
    [19, 0],
    [22, 1],
    [25, 0],
    [28.4, 1],
    [32, 0],
    [35, 1],
  ]) {
    const [u, , at] = east.at(v, 0, 0.9),
      g = m.ground(u, at);
    if (planter) {
      m.cylinder('#8b867b', u, at, g - 0.3, g + 0.45, 0.42, 0.5, 10);
      m.cylinder('#5d7a3f', u, at, g + 0.45, g + 0.7, 0.44, 0.2, 9);
    } else m.cylinder('#8f8e88', u, at, g - 0.2, g + 0.32, 0.42, 0.22, 6);
  }

  // the rooms at the back and to the south
  m.windowsAt(m.wall(front, WEST), [7, 11, 15], y + 0.85, 1.5, 1.35, pair);
  m.windowsAt(m.wall(back, WEST), [22, 27, 32], yBack + 0.85, 1.5, 1.35, pair);
  m.windowsAt(m.wall(back, SOUTH), spread(1, 34, 8), yBack + 0.85, 1.5, 1.35, pair);
  m.windowsAt(m.wall(wing, SOUTH), spread(52, 65.3, 4), yWing + 0.85, 1.5, 1.35, pair);

  // round the back: the delivery door under a red roof
  const s = m.wall(back, SOUTH),
    dock = groundBy(m, s, 39.5);
  gate(m, s, 39.5, dock, 3, 2.5, HOUSE_WHITE);
  m.board('#c65a3e', s, 36, 47.2, yBack + 2.9, yBack + 3.1, 2.4);
  for (const at of [36.3, 46.9]) m.board(HOUSE_WHITE, s, at - 0.08, at + 0.08, dock - 0.5, yBack + 2.9, 2.3, 2.14);

  // the roofs
  for (const [mass, side, along, up] of [
    [front, SOUTH, [2, 43, 27], [0.8, 6.6, 4]],
    [wing, EAST, [13, 28, 9], [3, 8.4, 5]],
    [wing, WEST, [22, 30, 6], [2.5, 6, 3]],
  ] as const)
    solarPanels(m, mass, side, along, up, PANEL_BLUE, 0.1);
  for (const [u, v] of [
    [6, 25],
    [13, 31],
    [22, 32],
    [28, 33],
    [34, 33],
  ])
    boxOn(m, back, '#d9dedf', u, v, 0.5, 0.2);
  boxOn(m, back, SHEET_BLACK, 37, 22.5, 2, 1.9);
  boxOn(m, back, '#b9bfc0', 41, 24.5, 0.9, 0.9);
  m.chimney(wing, 56.8, 7, 0.8, 0.7, GREY);
}

export function sportsHall(m: LandmarkModel) {
  const { hall, low, porch } = SPORTS_HALL.masses,
    brick = '#b0624a',
    roof = '#4a5057',
    y = m.base(hall),
    l = m.base(low),
    row: PaneLook = { panes: [2, 1], frame: '#f4f1e6' };
  // corrugated sheet without a window, on brick as high as the changing rooms
  m.mass(hall, { wall: '#cfc1aa', roof, trim: '#2f3a4c', plinth: null, overhangM: 0.2, boards: true });
  m.mass(low, { wall: brick, roof, trim: SHEET_BLACK, plinth: GREY });
  // the north and south boards reach round the corners to the east and west ones, so no notch runs up a corner
  for (const [side, a, b] of [
    [NORTH, 7.8, 36 + BRICK_OUT_M],
    [EAST, 0, 48.5],
    [SOUTH, 7.8 - BRICK_OUT_M, 36 + BRICK_OUT_M],
    [WEST, 37, 48.5],
  ] as const)
    m.board(brick, m.wall(hall, side), a, b, y - 2.5, y + 2.4, BRICK_OUT_M);
  // where the changing rooms' north wall lies in the hall's, the brick goes up to their eave: two walls in one plane flicker
  m.board(brick, m.wall(hall, NORTH), hall.u0, low.u1, y + 2.4, l + low.eaveM, BRICK_OUT_M);
  const back = m.wall(hall, SOUTH);
  m.door(outBy(back, 0.07), 13.6, groundBy(m, back, 13.6), 2, '#eceae2');

  // the changing rooms and the way in
  const w = m.wall(low, WEST);
  m.windowsAt(w, [...spread(1, 19.4, 6), ...spread(26.8, 36, 3)], l + 1.7, 1.8, 0.8, row);
  m.windowsAt(m.wall(low, NORTH), [2.4, 5.4], l + 1.7, 1.5, 0.8, row);
  m.door(m.wall(low, SOUTH), 4, groundBy(m, m.wall(low, SOUTH), 4), 1.1, '#1f4f86');
  m.mass(porch, { wall: brick, roof, trim: HOUSE_WHITE, plinth: GREY, overhangM: 0.7 });
  const f = m.wall(porch, WEST);
  m.door(f, 23.1, groundBy(m, f, 23.1), 2.2, '#1f4f86', { h: 2.3, glazed: true });
  for (const side of [NORTH, SOUTH])
    m.window(m.wall(porch, side), -1.2, m.base(porch) + 0.5, 1.5, 1.8, { ...row, shop: true });
  for (const [u, v] of [
    [4, 6],
    [4.4, 31],
  ])
    boxOn(m, low, '#b9bfc0', u, v, 0.45, 0.5);
}

/** The holes in the pizzeria's low front for its room's windows, door and side lights (m, along the west wall and over
 * the front's base, which the room's floor is `floorM` over). */
function pizzeriaHoles(floorM: number): NonNullable<MassLook['hatches']> {
  const along = ({ fromM, toM }: { fromM: number; toM: number }) => ({
    s0: PIZZERIA_V0_M - toM,
    s1: PIZZERIA_V0_M - fromM,
  });
  return [
    ...PIZZERIA_WINDOWS.map(w => ({
      side: WallSide.WEST,
      ...along(w),
      y0: PIZZERIA_WINDOW_SILL_OVER_BASE_M,
      y1: PIZZERIA_WINDOW_HEAD_OVER_BASE_M,
    })),
    ...PIZZERIA_SIDE_LIGHTS.map(w => ({
      side: WallSide.WEST,
      ...along(w),
      y0: floorM,
      y1: floorM + PIZZERIA_SIDE_LIGHT_HEAD_M,
    })),
    // down into the ground: the room's step closes it under the floor
    {
      side: WallSide.WEST,
      ...along(PIZZERIA_DOOR),
      y0: floorM - PIZZERIA_STEP_DOWN_M,
      y1: floorM + PIZZERIA_DOOR.headM,
      doorway: true,
    },
  ];
}

/** A board from (s0, y0) to (s1, y1) on a wall, as cells round the holes in it (whose heights are over `base`). */
function cellsAround(
  s0: number,
  s1: number,
  y0: number,
  y1: number,
  holes: NonNullable<MassLook['hatches']>,
  base: number,
): [number, number, number, number][] {
  const cuts = (lo: number, hi: number, inner: number[]) =>
      [...new Set([lo, hi, ...inner.map(c => Math.min(hi, Math.max(lo, c)))])].sort((a, b) => a - b),
    ss = cuts(
      s0,
      s1,
      holes.flatMap(h => [h.s0, h.s1]),
    ),
    ys = cuts(
      y0,
      y1,
      holes.flatMap(h => [base + h.y0, base + h.y1]),
    ),
    out: [number, number, number, number][] = [];
  for (let i = 1; i < ss.length; i++)
    for (let j = 1; j < ys.length; j++) {
      const [a, b, c, d] = [ss[i - 1], ss[i], ys[j - 1], ys[j]];
      if (!holes.some(h => h.s0 <= a && b <= h.s1 && base + h.y0 <= c && d <= base + h.y1)) out.push([a, b, c, d]);
    }
  return out;
}

export function pizzeria(m: LandmarkModel) {
  const { front, hall, north, south } = PIZZERIA.masses,
    plaster = '#d8ccb2',
    brick = '#b99c6c',
    red = '#8e3b35',
    seamed = '#8d9293',
    copper = '#5f8377',
    brown = '#5b4337',
    dark = '#33302d',
    y = m.base(front),
    h = m.base(hall),
    top = y + 4.3,
    shop: PaneLook = { panes: [1, 1], frame: dark, frameM: 0.07, shop: true };
  m.mass(hall, { wall: brick, roof: '#6fa596', trim: copper, plinth: plaster, overhangM: 0.4 });
  // the room behind the front (#133, world/pizzeria.ts): its windows, door and side lights are holes, which
  // render/pizzeria.ts frames and glazes, with the room behind them
  const holes = pizzeriaHoles(pizzeriaRoom(m.heightfield).floorY - y);
  for (const mass of [front, north, south])
    m.mass(mass, {
      wall: plaster,
      roof: '#75675a',
      trim: '#6f7577',
      plinth: null,
      overhangM: 0.06,
      ...(mass === front && { hatches: holes }),
    });

  // the steep sheet roof along a wall, from `s0` to `s1`: from `up` at the wall down to a lip `out` m from it. It never
  // reaches in past the wall: you stand on the low roof there
  const sheet = (w: Wall, s0: number, s1: number, up: number, out: number) => {
    const ring = (d: number): Corner[] => [
      w.at(s0, y + 2.75 + d, out),
      w.at(s1, y + 2.75 + d, out),
      w.at(s1, up + d, 0),
      w.at(s0, up + d, 0),
    ];
    m.hull(seamed, ring(-0.1), ring(0));
    m.board(seamed, w, s0, s1, y + 2.5, y + 2.78, out + 0.04, out - 0.02);
    for (let s = s0 + 0.6; s < s1; s += 0.6) m.beam('#747a7c', w.at(s, y + 2.76, out), w.at(s, up + 0.01, 0), 0.04);
  };
  const west = m.wall(front, WEST),
    road = m.wall(hall, SOUTH);
  sheet(west, 4.6, 22.9, top, 1.3);
  sheet(road, 2.8, 8, top, 0.9);
  sheet(road, 8, 23.2, h + 3.6, 0.9);

  // the front under it: red boards with a row of windows, narrow and wide by turns, and brown doors
  // the board stops at the room's frames' outer edges (render/pizzeria.ts frontBoxes), not in their faces' planes
  const framed = holes.map(h => ({
    ...h,
    s0: h.s0 - 0.06,
    s1: h.s1 + 0.06,
    y0: h.doorway ? h.y0 : h.y0 - 0.06,
    y1: h.y1 + 0.06,
  }));
  for (const [a, b, c, d] of cellsAround(4.6, 22.9, y - 1.5, y + 2.7, framed, y)) m.board(red, west, a, b, c, d, 0.03);
  for (let at = y - 0.5; at < y + 0.7; at += 0.18) m.board('#7a302b', west, 4.6, 19.5, at, at + 0.03, 0.045);
  // north of the room, the two windows that are still the house's
  m.window(west, 6.2, y + 0.75, 0.95, 1.65, shop);
  m.window(west, 8.3, y + 0.75, 2.1, 1.65, shop);
  for (const v of PIZZERIA_BENCHES) {
    const g = m.ground(0.9, v),
      wood = '#b99a6b';
    m.box(wood, 0.6, 1.1, g + 0.42, g + 0.48, v - 1.1, v + 1.1);
    m.box(wood, 1.1, 1.16, g + 0.5, g + 0.9, v - 1.1, v + 1.1);
    for (const e of [-0.9, 0.9]) m.box(dark, 0.65, 1.12, g - 0.2, g + 0.42, v + e - 0.03, v + e + 0.03);
  }
  const corner = m.wall(south, WEST);
  m.door(corner, 24.4, groundBy(m, corner, 24.4), 1.1, '#e4e6e6');

  // towards the road: the cash machine in the corner, and big windows
  const cash = m.wall(south, SOUTH),
    slot = groundBy(m, cash, 1.5);
  m.board('#3b4247', cash, 0.95, 2.05, slot + 0.7, slot + 2, 0.05);
  m.board('#2f8fc4', cash, 1.15, 1.85, slot + 0.85, slot + 1.9, 0.12);
  m.board(dark, cash, 1.27, 1.73, slot + 1.4, slot + 1.75, 0.14);
  m.windowsAt(road, [4.7, 8.2, 11.6], y + 0.45, 2.7, 1.95, shop);
  m.windowsAt(road, [14.8, 17.6, 20.5], y + 0.45, 1.6, 1.95, shop);
  m.board(plaster, road, 8, 22.8, y - 1.5, y + 2.6, 0.02);
  flagpole(m, 3.4, 29.2, 8);

  // the terrace on the low roof, behind boards and under striped awnings
  const terrace = m.wall(hall, WEST);
  m.windowsAt(terrace, [8, 12, 18, 22], h + 3.75, 1.8, 1.5, { panes: [2, 1], frame: brown });
  for (const s of [6.4, 11, 20]) m.awning(terrace, s, h + 5.6, 4, '#c98f86', 2.2, 0.5);
  m.box(brown, 2.6, 8, y + 3.7, y + 4.75, 26.05, 26.15);

  // the sides nobody sees from the road
  m.windowsAt(m.wall(hall, EAST), spread(1, 25.5, 6), h + 0.9, 1.6, 1.3, { frame: brown });
  m.windowsAt(m.wall(hall, EAST), spread(1, 25.5, 6), h + 3.6, 1.6, 1.3, { frame: brown });
  const yard = m.wall(hall, NORTH);
  gate(m, yard, 12.5, groundBy(m, yard, 12.5), 2.8, 2.6, '#c9cdcb');
  m.door(yard, 17.5, groundBy(m, yard, 17.5), 1.1, brown);

  // on the roofs: the fans' brown housing with a dish on it, chimneys and an aerial
  m.box(brown, 7.2, 10.6, y + 3.5, h + 7.7, 3, 6.6);
  m.cylinderOn(m.wall({ ...hall, u0: 7.2 }, WEST), 5.4, h + 6.8, 0.6, 0.3, '#e8e8e4');
  for (const [u, v] of [
    [11, 10.5],
    [11.5, 17.5],
    [13, 21.5],
  ])
    m.chimney(hall, u, v, 0.8, 0.8, brown);
  const mast = h + 7.2;
  m.cylinder('#7f8486', 12.4, 15, mast - 0.6, mast + 3.4, 0.03, 0.03, 6);
  for (const up of [1.6, 3.2]) m.beam('#7f8486', [11.7, mast + up, 14.5], [13.1, mast + up, 15.5], 0.03);
}
