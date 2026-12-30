// A way round what stands between two spots close together (#2393): A* over a grid of the ground about them, each step
// between neighbouring cells allowed only where the walker can go straight, then pulled tight. For a cat after your cat
// wand's feather round a fence, the railings of a footbridge or a stream; who walks decides what blocks them. Plain data
// and functions, no three.js or DOM.

import type { PointXZ as Point } from '#world/buildings';
import { popMin, pushHeap } from '#world/route';

/** Whether a walker at `a` can go straight to `b`. */
export type ClearStep = (a: Point, b: Point) => boolean;

const CELL_M = 1, // the grid's cells (m): a step between neighbours is checked along its length, so a thin railing still stops it
  MARGIN_M = 25, // the grid reaches this far past both spots (m): room to go round a house or to a footbridge's end
  MOST_CELLS = 121, // and is at most this many cells across, whatever the spots: odd, with a middle cell
  MOST_OPENED = 3000, // cells looked at before it gives up, so a search costs about 5 ms, at most 10, on a laptop
  PULL_LOOK = 16; // pulling it tight, how many points ahead it looks for one in a straight line

// the eight neighbours, and what a step to each costs (in cells)
const STEPS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
] as const;

// the search's buffers, made once for the largest grid and reused, as a cat may look for its way every second
const COST = new Float64Array(MOST_CELLS * MOST_CELLS),
  PREV = new Int32Array(MOST_CELLS * MOST_CELLS),
  DONE = new Uint8Array(MOST_CELLS * MOST_CELLS),
  _here: Point = { x: 0, z: 0 },
  _there: Point = { x: 0, z: 0 };

/**
 * The way from `from` towards `to` round what `clear` says is in the way, as the points to go through after `from`,
 * the last of them `to`, or the nearest spot to it that can be reached where `to` can't (it stands in the water, say,
 * or just past a railing in the cell it is in). Null when no step from `from` can be made, the search ran out before it
 * got anywhere nearer, or `to` is in the cell `from` is in, with no straight way to it.
 */
export function gridPath(from: Point, to: Point, clear: ClearStep): Point[] | null {
  const half = Math.min(
      (Math.max(Math.abs(to.x - from.x), Math.abs(to.z - from.z)) / 2 + MARGIN_M) / CELL_M,
      (MOST_CELLS - 1) / 2,
    ),
    side = Math.ceil(half) * 2 + 1,
    mx = (from.x + to.x) / 2,
    mz = (from.z + to.z) / 2,
    x0 = mx - Math.floor(side / 2) * CELL_M,
    z0 = mz - Math.floor(side / 2) * CELL_M,
    cellOf = (p: Point) => {
      const i = Math.round((p.x - x0) / CELL_M),
        j = Math.round((p.z - z0) / CELL_M);
      return i < 0 || j < 0 || i >= side || j >= side ? -1 : j * side + i;
    },
    at = (c: number, out: Point = { x: 0, z: 0 }): Point => {
      out.x = x0 + (c % side) * CELL_M;
      out.z = z0 + Math.floor(c / side) * CELL_M;
      return out;
    },
    start = cellOf(from),
    goal = cellOf(to);
  if (start < 0 || goal < 0) return null;
  const n = side * side,
    cost = COST.fill(Infinity, 0, n),
    prev = PREV.fill(-1, 0, n),
    done = DONE.fill(0, 0, n),
    gi = goal % side,
    gj = Math.floor(goal / side),
    // the octile distance to the goal (cells): never more than the way there
    left = (c: number) => {
      const di = Math.abs((c % side) - gi),
        dj = Math.abs(Math.floor(c / side) - gj);
      return Math.max(di, dj) + (Math.SQRT2 - 1) * Math.min(di, dj);
    },
    heap: [number, number][] = []; // [score, cell]
  cost[start] = 0;
  pushHeap(heap, [left(start), start]);
  let best = start,
    bestLeft = left(start),
    opened = 0;
  while (heap.length && opened < MOST_OPENED) {
    const [, c] = popMin(heap);
    if (done[c]) continue;
    done[c] = 1;
    opened++;
    const l = left(c);
    if (l < bestLeft) {
      best = c;
      bestLeft = l;
    }
    if (c === goal) break;
    const ci = c % side,
      cj = Math.floor(c / side),
      // the first step goes from where the walker stands, not the middle of its cell
      here = c === start ? from : at(c, _here);
    for (const [di, dj, w] of STEPS) {
      const i = ci + di,
        j = cj + dj;
      if (i < 0 || j < 0 || i >= side || j >= side) continue;
      const d = j * side + i,
        k = cost[c] + w;
      if (done[d] || k >= cost[d] || !clear(here, at(d, _there))) continue;
      cost[d] = k;
      prev[d] = c;
      pushHeap(heap, [k + left(d), d]);
    }
  }
  if (best === start) return null;
  const cells: Point[] = [];
  for (let c = best; c !== start; c = prev[c]) cells.push(at(c));
  cells.reverse();
  // the last step goes to the spot itself, not the middle of its cell, where it can go there straight
  if (best === goal && clear(cells[cells.length - 2] ?? from, to)) cells[cells.length - 1] = { x: to.x, z: to.z };
  return pullTight(from, cells, clear);
}

// the points of a way through the cells, each one the furthest ahead in a straight line from the one before, so it
// goes straight across the open and turns only at the corners
function pullTight(from: Point, pts: Point[], clear: ClearStep): Point[] {
  const out: Point[] = [];
  let here = from,
    i = -1;
  while (i < pts.length - 1) {
    let j = Math.min(pts.length - 1, i + PULL_LOOK);
    while (j > i + 1 && !clear(here, pts[j])) j--;
    here = pts[j];
    out.push(here);
    i = j;
  }
  return out;
}
