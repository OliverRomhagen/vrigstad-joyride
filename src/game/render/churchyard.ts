// Draws the churchyard (world/churchyard.ts): the wall of rough granite, laid stone by stone, and the gravestones.
import {
  type Grave,
  gravestoneHeightM,
  isLowStone,
  isTallStone,
  ROW_ANGLE,
  YARD_WALL,
  YARD_WALLS,
} from '#world/churchyard';
import { hashInts } from '#world/random';
import type { LandmarkModel, Paint, Wall } from './landmark-kit';
import type { Corner } from './shell-face';

const GRANITE: readonly Paint[] = ['#8f918c', '#a3a49d', '#7d807d', '#989389', '#86837a'],
  STONES: readonly Paint[] = ['#8d8f8f', '#a7a5a0', '#5d6062', '#97837a', '#3e4144', '#b3b0a8'],
  FLOWERS: readonly Paint[] = ['#d8453f', '#f0c84a', '#e9e4ee', '#b45aa8'];

/** The model's frame has to be the world's own: the wall and the graves are placed in metres on the map. */
export function drawChurchyard(m: LandmarkModel, graves: readonly Grave[]) {
  for (const [w, p] of YARD_WALLS.entries()) {
    for (let i = 2; i < p.length; i += 2) {
      const [ax, az, bx, bz] = p.slice(i - 2, i + 2),
        len = Math.hypot(bx - ax, bz - az),
        wall = m.wallThrough(ax, az, bx, bz);
      stones(m, wall, len, w * 31 + i, 0, YARD_WALL.heightM * 0.58, 1.25, YARD_WALL.thickM);
      stones(
        m,
        wall,
        len,
        w * 31 + i + 500,
        YARD_WALL.heightM * 0.52,
        YARD_WALL.heightM,
        0.95,
        YARD_WALL.thickM - 0.16,
      );
    }
    // a taller post at each end, by the gates
    for (const e of [0, p.length - 2]) {
      const y = m.ground(p[e], p[e + 1]);
      m.box('#a3a49d', p[e] - 0.35, p[e] + 0.35, y - 0.4, y + 1.55, p[e + 1] - 0.35, p[e + 1] + 0.35);
      m.box('#86837a', p[e] - 0.42, p[e] + 0.42, y + 1.55, y + 1.7, p[e + 1] - 0.42, p[e + 1] + 0.42);
    }
  }
  for (const g of graves) gravestone(m, g);
}

/** One course of the wall: stones of uneven length, height and shade, each on the ground under it. */
function stones(
  m: LandmarkModel,
  wall: Wall,
  len: number,
  seed: number,
  y0: number,
  y1: number,
  stoneM: number,
  thick: number,
) {
  const n = Math.max(1, Math.round(len / stoneM));
  for (let k = 0; k < n; k++) {
    const roll = hashInts(seed, k),
      s0 = (len * k) / n,
      s1 = (len * (k + 1)) / n - 0.03,
      [x, , z] = wall.at((s0 + s1) / 2, 0, 0),
      g = m.ground(x, z),
      half = (thick / 2) * (0.88 + 0.24 * ((roll * 100) % 1)),
      top = g + y1 + (roll - 0.5) * 0.16,
      ring = (y: number, inset: number): Corner[] => [
        wall.at(s0 + inset, y, -half + inset),
        wall.at(s1 - inset, y, -half + inset),
        wall.at(s1 - inset, y, half - inset),
        wall.at(s0 + inset, y, half - inset),
      ];
    m.hull(GRANITE[Math.floor(roll * GRANITE.length)], ring(g + (y0 || -0.6), 0), ring(top, 0.07));
  }
}

/** A gravestone facing east or west along its row: mostly an upright slab, some low and wide, a few tall. */
function gravestone(m: LandmarkModel, { x, z, roll }: Grave) {
  const y = m.ground(x, z),
    part = (n: number) => (roll * 10 ** n) % 1,
    k = STONES[Math.floor(part(1) * STONES.length)],
    [c, s] = [Math.cos(ROW_ANGLE), Math.sin(ROW_ANGLE)],
    // along the row it runs `v`, through its thickness `u`
    ring = (h: number, u: number, v: number, off = 0): Corner[] =>
      [
        [-u, -v],
        [u, -v],
        [u, v],
        [-u, v],
      ].map(([a, b]) => [x + (a + off) * c - b * s, y + h, z + (a + off) * s + b * c]),
    low = isLowStone(roll),
    tall = isTallStone(roll),
    w = low ? 0.42 + part(2) * 0.14 : tall ? 0.2 : 0.28 + part(2) * 0.12,
    h = gravestoneHeightM(roll);
  m.hull('#77776f', ring(-0.2, 0.2, w + 0.08), ring(0.1, 0.2, w + 0.08));
  m.hull(k, ring(0.1, 0.09, w), ring(h, tall ? 0.05 : 0.09, tall ? 0.1 : low ? w : w * 0.86));
  if (part(4) < 0.45)
    m.hull(FLOWERS[Math.floor(part(5) * FLOWERS.length)], ring(0, 0.11, 0.16, 0.42), ring(0.22, 0.14, 0.2, 0.42));
}
