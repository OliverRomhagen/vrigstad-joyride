// The churchyard round the church: its stone wall with the gates, its graves and the big trees along the wall. OSM has
// only the paths, which the wall and the graves' quarters are drawn from. Pure: no three.js.
// src/game/render/churchyard.ts draws it.
import type { StandingSolid } from './buildings';
import { LandUse, type WorldData } from './data';
import { pointInPolygon, segmentDistance } from './polygon';
import { hashInts } from './random';

/** how thick the wall is, and how tall (m) */
export const YARD_WALL = { thickM: 0.8, heightM: 0.95 } as const;
/** The wall's stretches between its gates, each flat [x, z, …]; the first gate is the one before the portal. */
export const YARD_WALLS: readonly (readonly number[])[] = [
  [-352.9, -41.3, -396.5, -47.5, -400.2, -8, -403.8, 20, -408.6, 66.2],
  [-408.9, 73.6, -411.3, 91],
  [
    -348.7, -40.7, -310.5, -35.2, -314.6, 5.2, -316.8, 35, -319.4, 63, -321.3, 80.5, -323.8, 111, -379.8, 106.8, -379,
    96.8,
  ],
];
const YARD = [
  -396.5, -47.5, -310.5, -35.2, -314.6, 5.2, -319.4, 63, -323.8, 111, -379.8, 106.8, -379, 96.8, -411.8, 93.5, -408.8,
  70, -403.8, 20, -400.2, -8,
];
/** The quarters between the paths, where the graves lie. */
const QUARTERS: readonly (readonly number[])[] = [
  [-386, -36, -364, -32.5, -367.4, -19, -369.8, -1.5, -389.6, -3.6],
  [-391.5, -1.9, -368, 0.5, -371.2, 29.1, -395, 26.3],
  [-395, 26.3, -371.2, 29.1, -373.8, 56.8, -398.3, 53.3],
  [-371.2, 29.1, -321.8, 34.7, -324.4, 62.3, -373.8, 56.8],
  [-373.8, 56.8, -324.4, 62.3, -326.3, 79.9, -375.8, 74.2],
  [-341, -30.5, -315.7, -28.6, -319.6, 4.8, -340.6, 2.4],
  [-342, 2.4, -319.6, 4.8, -321.8, 34.7, -343, 31],
  [-404.8, 70.7, -326.3, 79.9, -329, 106.3, -375.4, 102, -374.5, 93.2, -407.4, 90.5],
];

/** the graves' rows run along the church, this far apart, with a grave every so often in a row (m) */
const ROW_M = 4.4,
  GRAVE_M = 2.5;
/** the rows' turn from north to south, as the church's (radians) */
export const ROW_ANGLE = 0.0971;
/** a grave keeps this far from its quarter's paths (m) */
const PATH_GAP_M = 2;
/** the share of the places in the rows with a stone on them */
const TAKEN_SHARE = 0.62;
/** half a gravestone's width and depth, for what bumps into it (m) */
const STONE_HALF = { u: 0.15, v: 0.42 };

export interface Grave {
  x: number;
  z: number;
  /** 0 to 1, the same at every visit: what its stone looks like is taken from it */
  roll: number;
}

const edgeGap = (p: readonly number[], x: number, z: number) => {
  let gap = Infinity;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    gap = Math.min(gap, segmentDistance(x, z, p[j], p[j + 1], p[i], p[i + 1]));
  return gap;
};

/** Where the gravestones stand: rows over the whole yard, kept where a quarter has room and the place is taken. */
export function layoutGraves(): Grave[] {
  const c = Math.cos(ROW_ANGLE),
    s = Math.sin(ROW_ANGLE),
    graves: Grave[] = [];
  for (let row = -12; row <= 14; row++)
    for (let n = -20; n <= 48; n++) {
      const u = row * ROW_M,
        v = n * GRAVE_M,
        x = -360 + u * c - v * s,
        z = u * s + v * c;
      if (hashInts(row, n) >= TAKEN_SHARE) continue;
      if (QUARTERS.some(q => pointInPolygon(q as number[], x, z) && edgeGap(q, x, z) > PATH_GAP_M))
        graves.push({ x, z, roll: hashInts(n + 311, row) });
    }
  return graves;
}

/** Whether a grave's stone is a low, wide one, from its `roll`: its height here and its shape in render/churchyard.ts agree on it. */
export function isLowStone(roll: number): boolean {
  return roll < 0.28;
}

/** Whether a grave's stone is a tall, narrow one, from its `roll`, as isLowStone is. */
export function isTallStone(roll: number): boolean {
  return roll > 0.94;
}

/** How tall a gravestone stands over the ground (m), from its grave's `roll`: mostly 0.8 to 1.15, a low one 0.5 to 0.65, a tall one 1.5 to 2. */
export function gravestoneHeightM(roll: number): number {
  const part = (roll * 1000) % 1; // the third of the roll's digits, which render/churchyard.ts takes nothing else from
  return isLowStone(roll) ? 0.5 + part * 0.15 : isTallStone(roll) ? 1.5 + part * 0.5 : 0.8 + part * 0.35;
}

/** What stops you in the churchyard: the wall and the gravestones. */
export function churchyardSolids(graves: readonly Grave[]): StandingSolid[] {
  const solids: StandingSolid[] = [];
  for (const p of YARD_WALLS)
    for (let i = 2; i < p.length; i += 2) {
      const [ax, az, bx, bz] = p.slice(i - 2, i + 2),
        k = YARD_WALL.thickM / 2 / Math.hypot(bx - ax, bz - az),
        nx = -(bz - az) * k,
        nz = (bx - ax) * k;
      solids.push({
        p: [ax + nx, az + nz, bx + nx, bz + nz, bx - nx, bz - nz, ax - nx, az - nz],
        heightM: YARD_WALL.heightM,
      });
    }
  const c = Math.cos(ROW_ANGLE),
    s = Math.sin(ROW_ANGLE);
  for (const { x, z, roll } of graves)
    solids.push({
      p: [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].flatMap(([a, b]) => {
        const u = a * STONE_HALF.u,
          v = b * STONE_HALF.v;
        return [x + u * c - v * s, z + u * s + v * c];
      }),
      heightM: gravestoneHeightM(roll),
    });
  return solids;
}

/** a tree this often along the wall, and this far in from it; the share of them that are left (m) */
const TREE_STEP_M = 13,
  TREE_IN_M = 3.6,
  TREE_SHARE = 0.8;

/** The old trees just inside the wall, flat [x, z, …]. */
function churchyardTrees(): number[] {
  const trees: number[] = [];
  for (const [w, p] of YARD_WALLS.entries())
    for (let i = 2; i < p.length; i += 2) {
      const [ax, az, bx, bz] = p.slice(i - 2, i + 2),
        len = Math.hypot(bx - ax, bz - az),
        n = Math.floor(len / TREE_STEP_M);
      for (let k = 0; k < n; k++) {
        if (hashInts(w * 97 + i, k) >= TREE_SHARE) continue;
        const t = (k + 0.5) / n,
          x = ax + (bx - ax) * t,
          z = az + (bz - az) * t,
          nx = -(bz - az) / len,
          nz = (bx - ax) / len,
          side = pointInPolygon(YARD, x + nx * TREE_IN_M, z + nz * TREE_IN_M) ? 1 : -1;
        trees.push(x + nx * TREE_IN_M * side, z + nz * TREE_IN_M * side);
      }
    }
  return trees;
}

/** The world with the churchyard's ground and trees among its land and its mapped trees. */
export const withChurchyard = (data: WorldData): WorldData => ({
  ...data,
  l: [...data.l, { k: LandUse.CEMETERY, p: YARD }],
  t: [...(data.t ?? []), ...churchyardTrees()],
});
