// A sketch of a course for a setup's card (mode-setup.ts SetupSketch): its marks over the streets, buildings and lakes
// round it, north up, cut from the world's own data, so a card's picture follows the course wherever it is moved. The
// box is fitted round the marks (and a signal's reach) with a margin, then widened to the cards' shape. No three.js, no
// DOM.
import type { WorldData } from '#world/data';
import { type SetupSketch, type SketchMark, SketchRoute } from './mode-setup';

/** What a sketch is cut from: the world's buildings, roads and lakes. */
export type SketchWorld = Pick<WorldData, 'b' | 'r' | 'w'>;

/** across over down of a card's picture: the cards draw it at this shape */
export const SKETCH_ASPECT = 16 / 10;
/** m round the marks the box leaves, at least, and as a share of its size */
const MARGIN_M = 12,
  MARGIN_SHARE = 0.12;
/** m a sketch's coordinates are rounded to: finer than a line's width at the cards' size, and a smaller page */
const ROUND_M = 0.5;

const round = (v: number) => Math.round(v / ROUND_M) * ROUND_M;

/** Whether a line or outline of points x, z, … has any point in `box`, or crosses it (by its bounds). */
function overlaps(p: readonly number[], box: readonly [number, number, number, number]): boolean {
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity;
  for (let i = 0; i + 1 < p.length; i += 2) {
    const x = p[i]!,
      z = p[i + 1]!;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return x1 >= box[0] && x0 <= box[2] && z1 >= box[1] && z0 <= box[3];
}

/**
 * The sketch of `marks`, joined by `route`, with a signal's `reach` if it has one: the box round them, widened to
 * SKETCH_ASPECT, and what of `world` is in it.
 */
export function sketchCourse(
  world: SketchWorld,
  label: string,
  marks: readonly SketchMark[],
  route: SketchRoute = SketchRoute.NONE,
  reach?: { readonly x: number; readonly z: number; readonly r: number },
): SetupSketch {
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity;
  const take = (x: number, z: number, r = 0) => {
    x0 = Math.min(x0, x - r);
    x1 = Math.max(x1, x + r);
    z0 = Math.min(z0, z - r);
    z1 = Math.max(z1, z + r);
  };
  for (const m of marks) take(m.x, m.z, m.radius ?? 0);
  if (reach) take(reach.x, reach.z, reach.r);
  if (!Number.isFinite(x0)) take(0, 0);
  const pad = Math.max(MARGIN_M, MARGIN_SHARE * Math.max(x1 - x0, z1 - z0));
  let w = x1 - x0 + 2 * pad,
    h = z1 - z0 + 2 * pad;
  // widened, never cut, to the cards' shape, about the marks' middle
  if (w / h < SKETCH_ASPECT) w = h * SKETCH_ASPECT;
  else h = w / SKETCH_ASPECT;
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    box = [round(cx - w / 2), round(cz - h / 2), round(cx + w / 2), round(cz + h / 2)] as const;
  const cut = (lines: readonly (readonly number[])[]) => lines.filter(p => overlaps(p, box)).map(p => p.map(round));
  return {
    label,
    box,
    streets: cut(world.r.map(r => r.p)),
    blocks: cut(world.b.map(b => b.p)),
    water: cut(world.w.map(rings => rings[0] ?? [])),
    marks: marks.map(m => ({ ...m, x: round(m.x), z: round(m.z) })),
    route,
    ...(reach ? { reach } : {}),
  };
}
