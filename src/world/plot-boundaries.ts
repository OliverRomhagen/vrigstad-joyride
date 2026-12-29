// What stands on the plots' edges (#401): a clipped hedge, a picket fence, a board fence, a low stone wall or nothing.
// Pure: no three.js. Artistic rules, not a survey of Vrigstad. A plot is fenced in on every edge or on none. Half the
// plots take their street's style (whether they are fenced in, and their street edge's kind) and half choose their
// own, so a street has a character without being uniform. Between neighbours and at the back, hedges and board fences
// give shelter, each edge chosen on its own. Each plot has its own boundaries on its own side of
// the line, so a hedge and a fence can stand side by side between two houses. A boundary leaves a gap at the driveway
// and a garden gate opposite the house, and keeps off its house's walls. Every choice hashes the street or the plot's
// key, never data order.

import { LandUse, ROAD_WIDTH_M, type RoadClass, RoadUse, Surface, type WorldData } from './data';
import type { Driveway, Plot } from './plots';
import { type Bounds, pointInPolygon, polygonBounds, segmentDistance, vertexCentre } from './polygon';
import { hash01 } from './random';
import type { Profile } from './streetscape-rules';

/**
 * MESH is the tall chain-link fence (nätstängsel) round industrial land; FIELD_WALL and ROUNDPOLE, a dry stone wall and a
 * roundpole fence (gärdsgård), stand along the fields (field-boundaries.ts)
 */
export const BoundaryKind = {
  HEDGE: 0,
  PICKET: 1,
  BOARD: 2,
  WALL: 3,
  MESH: 4,
  FIELD_WALL: 5,
  ROUNDPOLE: 6,
} as const;
export type BoundaryKind = (typeof BoundaryKind)[keyof typeof BoundaryKind];

/** The edges of a plot; the values are hashed into the rolls, so they stay as they are. */
const PlotEdge = { FRONT: 'front', BACK: 'back', RIGHT: 'right', LEFT: 'left' } as const;
type PlotEdge = (typeof PlotEdge)[keyof typeof PlotEdge];

type Shares = readonly (readonly [BoundaryKind, number])[];

/**
 * the share of plots that are fenced in, by the street's profile; a plot that is has something on every edge, one that
 * isn't on none. The centre's older villas mostly are, farms often not.
 */
const ENCLOSED_SHARE: Record<Profile, number> = { centre: 0.85, residential: 0.8, outskirts: 0.5 };
/**
 * how a fenced-in plot's street edge is closed, as shares of each kind, by the street's profile: the centre's hedges,
 * picket fences and the odd stone wall, the suburbs a bit of everything, farms stone walls
 */
const FRONT_MIX: Record<Profile, Shares> = {
  centre: [
    [BoundaryKind.HEDGE, 0.4],
    [BoundaryKind.PICKET, 0.35],
    [BoundaryKind.WALL, 0.18],
    [BoundaryKind.BOARD, 0.07],
  ],
  residential: [
    [BoundaryKind.HEDGE, 0.45],
    [BoundaryKind.PICKET, 0.3],
    [BoundaryKind.BOARD, 0.18],
    [BoundaryKind.WALL, 0.07],
  ],
  outskirts: [
    [BoundaryKind.WALL, 0.55],
    [BoundaryKind.PICKET, 0.2],
    [BoundaryKind.HEDGE, 0.2],
    [BoundaryKind.BOARD, 0.05],
  ],
};
/** ... and its sides and back, each chosen on its own: shelter from the neighbours */
const SIDE_MIX: Record<Profile, Shares> = {
  centre: [
    [BoundaryKind.HEDGE, 0.6],
    [BoundaryKind.BOARD, 0.25],
    [BoundaryKind.PICKET, 0.15],
  ],
  residential: [
    [BoundaryKind.HEDGE, 0.55],
    [BoundaryKind.BOARD, 0.3],
    [BoundaryKind.PICKET, 0.15],
  ],
  outskirts: [
    [BoundaryKind.HEDGE, 0.6],
    [BoundaryKind.WALL, 0.4],
  ],
};
/** the share of generated driveways that are asphalt rather than gravel, by the street's profile */
const ASPHALT_SHARE: Record<Profile, number> = { centre: 0.6, residential: 0.5, outskirts: 0.15 };
/** a plot takes its street's style (whether it is fenced in, and its street edge's kind) with this chance, else its own */
const STREET_STYLE_SHARE = 0.5;
/** a hedge is between these heights (m), by edge; the other kinds have one height each (m) */
const HEDGE_MIN_M = 0.9;
const HEDGE_SPREAD_M = 0.7;
export const HEIGHT_M: Record<BoundaryKind, number> = {
  [BoundaryKind.HEDGE]: 0,
  [BoundaryKind.PICKET]: 0.9,
  [BoundaryKind.BOARD]: 1.4,
  [BoundaryKind.WALL]: 0.6,
  [BoundaryKind.MESH]: 2.5,
  [BoundaryKind.FIELD_WALL]: 0.9,
  [BoundaryKind.ROUNDPOLE]: 1.25,
};
/** a picket or board fence is white or grey (variant 0) or falu red (1), falu red with this chance, by plot */
const FALU_SHARE: Record<BoundaryKind, number> = {
  [BoundaryKind.HEDGE]: 0,
  [BoundaryKind.PICKET]: 0.3,
  [BoundaryKind.BOARD]: 0.6,
  [BoundaryKind.WALL]: 0,
  [BoundaryKind.MESH]: 0,
  [BoundaryKind.FIELD_WALL]: 0,
  [BoundaryKind.ROUNDPOLE]: 0,
};
/**
 * a boundary stands inside its plot from its line, as thick as it is; it is left out where its house's wall is nearer
 * the line than this (m): a hedge needs room, a fence can stand close
 */
export const WALL_CLEAR_M: Record<BoundaryKind, number> = {
  [BoundaryKind.HEDGE]: 0.8,
  [BoundaryKind.PICKET]: 0.15,
  [BoundaryKind.BOARD]: 0.15,
  [BoundaryKind.WALL]: 0.6,
  [BoundaryKind.MESH]: 0.3,
  [BoundaryKind.FIELD_WALL]: 1.5,
  [BoundaryKind.ROUNDPOLE]: 1.5,
};
/** the gap at a driveway is its width and this much either side (m); the garden gate is this wide (m) */
const DRIVEWAY_SPARE_M = 0.3;
const GATE_M = 1;
/** no gate within this of the driveway's gap (m): the driveway is the way in */
const GATE_DRIVEWAY_M = 2;
/** a piece of boundary shorter than this between gaps (m) is left out */
const MIN_RUN_M = 0.5;
/** a boundary is tested this often along its line (m) for where it comes too near a wall, which is cut out */
const CLEAR_STEP_M = 0.25;
/**
 * a boundary is cut where it stands on a driveway, more than this inside its edge (m): one on the edge itself, as a
 * plot's side beside its own driveway, stays
 */
const DRIVEWAY_EDGE_M = 0.1;
/**
 * a boundary that runs along any driveway but its own plot's, their directions' cosine at least this, is moved off it
 * to its edge on the house's side, DRIVEWAY_SPARE_M clear, rather than left out: the front plot keeps its hedge, beside
 * the back house's driveway
 */
const ALONG_DRIVEWAY_COS = 0.9;
/**
 * ... when it runs along it for at least this (m), as a side hedge down a back house's driveway does; a shorter stretch,
 * such as where a side meets the street beside one, is left out, as moved it would only be a stub
 */
const ALONG_DRIVEWAY_MIN_M = 10;
/**
 * ... and comes no nearer to or further from its centre line over that stretch than this share of its width: one that
 * crosses it at a shallow angle is left out, not moved into a slanting hedge across the yard
 */
const ALONG_DRIVEWAY_DRIFT = 0.5;
/**
 * a plot's own boundary running along an industrial chain-link fence is left out within this of its line (m), as the
 * fence already stands there; one meeting or crossing it, within FENCE_CLEAR_M of it (m)
 */
const BESIDE_FENCE_M = 2;
const FENCE_CLEAR_M = 0.3;
/** a boundary keeps this far out of a road or path (m), past its half width: a gap where one crosses, none in a lane */
const ROAD_CLEAR_M = 0.2;
/** a building this near a plot's box (m) can be within a boundary's clearance of its edges: the most any is tested at */
const WALLS_NEAR_M = Math.max(...Object.values(WALL_CLEAR_M)) + CLEAR_STEP_M;
/** a hedge or wall within this of a mailbox (m), along its line, is half as thick, and a fence leaves a gap, cut back from the street side to make room */
const MAILBOX_ROOM_M = 0.5;
/** ... where the mailbox stands within this of the hedge's line (m) */
const MAILBOX_NEAR_M = 0.8;
/** a mailbox within this of the house's middle (m), either way, can stand at its plot's edges: more than a plot reaches */
const MAILBOX_SEARCH_M = 60;
/** an industrial fence is cut into pieces this long (m) to test, and leaves out a piece this close to a road's edge (m) */
const INDUSTRIAL_PIECE_M = 2.5;
const INDUSTRIAL_ROAD_CLEAR_M = 1;
/** the buildings, roads and driveways within this of an industrial area's box are the ones its fence keeps clear of (m) */
const INDUSTRIAL_NEAR_M = 10;
/** where the edge runs along a road, the fence stands back from it by the first of these that clears it (m) */
const INDUSTRIAL_INSETS_M = [1, 2, 3, 4, 6, 8];
/** a road within reach of a piece runs along it when their directions' cosine is at least this; else it crosses */
const INDUSTRIAL_ALONG_COS = 0.85;
/** ... or to a place with a fence of its own (m): Skroten's yard, whose fence and gate stand back from the road */
const INDUSTRIAL_KEEP_OUT_M = 15;

export interface BoundaryRun {
  kind: BoundaryKind;
  /** the line it stands on, flat [x, z, ...] */
  p: number[];
  heightM: number;
  /** a fence's paint: 0 white or grey, 1 falu red */
  variant: 0 | 1;
  /** the plot it belongs to (Plot.key) */
  key: string;
  /** the plot lies to the right (1) or the left (-1) of the line's direction: the side it stands on */
  inward: -1 | 1;
  /** half as thick, cut back from the line to make room for a mailbox; its far side stays where it was */
  slim?: true;
  /** a roundpole run drawn as single posts and two level rails, as along Slättsjön's bathing place (#2602) */
  twoRail?: true;
}

/** where two boundaries of different kinds overlap, the one that yields is tested this often along its middle (m) */
const OVERLAP_STEP_M = 0.25;
/** the boundaries, and where they overlap, are found by a grid of cells this size (m) */
const CELL_M = 8;
/** a cell's number from its column and row, without a string per lookup (touching runs every physics step): fits ±1024 cells */
const cellKey = (c: number, r: number) => (c + 1024) * 2048 + r + 1024;
/** how far a boundary reaches from its line, into its plot (m): about as thick as it is drawn, a hedge's 0.7 m and a little */
const REACH_M: Record<BoundaryKind, number> = {
  [BoundaryKind.HEDGE]: 0.75,
  [BoundaryKind.PICKET]: 0.1,
  [BoundaryKind.BOARD]: 0.1,
  [BoundaryKind.WALL]: 0.55,
  [BoundaryKind.MESH]: 0.1,
  [BoundaryKind.FIELD_WALL]: 0.9,
  [BoundaryKind.ROUNDPOLE]: 0.3,
};
/** how far in from its line a body's cross-section starts, so two bodies back to back on one line don't overlap (m) */
const TOUCH_M = 0.001;

/**
 * The runs, cut back where one of a different kind's body overlaps them, as where a side's board fence starts inside the
 * front hedge at a corner. A body is the band REACH_M into its plot from its line. Of two, a plot's front yields to
 * nothing of its own, its back only to its front, and its sides to both (by `rankByRun`); between two plots, the one
 * with the greater key yields, so the data's order picks nothing.
 */
function yieldOverlaps(runs: readonly BoundaryRun[], rankByRun: readonly number[]): BoundaryRun[] {
  // each run's body, piece by piece, as a quad [ax, az, bx, bz, bx', bz', ax', az'] filed by the cells its box touches
  const quads: { run: number; q: number[] }[] = [];
  const cells = new Map<number, number[]>();
  const margin = OVERLAP_STEP_M / 2 + Math.max(...Object.values(REACH_M));
  runs.forEach((run, ri) => {
    const width = REACH_M[run.kind] * run.inward;
    for (let i = 2; i < run.p.length; i += 2) {
      const [ax, az, bx, bz] = [run.p[i - 2], run.p[i - 1], run.p[i], run.p[i + 1]];
      const length = Math.hypot(bx - ax, bz - az) || 1;
      const [nx, nz] = [(-(bz - az) / length) * width, ((bx - ax) / length) * width];
      const q = [ax, az, bx, bz, bx + nx, bz + nz, ax + nx, az + nz];
      const n = quads.push({ run: ri, q }) - 1;
      // filed by its box grown by half a step and the thickest body, as far as a test's cross-section reaches from it
      const [x0, x1] = [Math.min(q[0], q[2], q[4], q[6]) - margin, Math.max(q[0], q[2], q[4], q[6]) + margin];
      const [z0, z1] = [Math.min(q[1], q[3], q[5], q[7]) - margin, Math.max(q[1], q[3], q[5], q[7]) + margin];
      for (let c = Math.floor(x0 / CELL_M); c <= Math.floor(x1 / CELL_M); c++)
        for (let r = Math.floor(z0 / CELL_M); r <= Math.floor(z1 / CELL_M); r++) {
          const key = cellKey(c, r);
          const cell = cells.get(key);
          if (cell) cell.push(n);
          else cells.set(key, [n]);
        }
    }
  });
  const yieldsTo = (a: number, b: number) =>
    runs[a].key === runs[b].key ? rankByRun[a] > rankByRun[b] : runs[a].key > runs[b].key;
  const out: BoundaryRun[] = [];
  runs.forEach((run, ri) => {
    const reach = REACH_M[run.kind] * run.inward;
    const gaps: [number, number][] = [];
    let along = 0;
    for (let i = 2; i < run.p.length; i += 2) {
      const [ax, az, bx, bz] = [run.p[i - 2], run.p[i - 1], run.p[i], run.p[i + 1]];
      const length = Math.hypot(bx - ax, bz - az);
      const [ux, uz] = [-(bz - az) / (length || 1), (bx - ax) / (length || 1)];
      const n = Math.max(1, Math.ceil(length / OVERLAP_STEP_M));
      for (let k = 0; k <= n; k++) {
        // a cross-section of its body: its line point, the middle and the far side
        const [lx, lz] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
        const [x, z] = [lx + (ux * reach) / 2, lz + (uz * reach) / 2];
        const [x0, z0] = [lx + ux * TOUCH_M * run.inward, lz + uz * TOUCH_M * run.inward];
        const [x1, z1] = [lx + ux * reach, lz + uz * reach];
        const cell = cells.get(cellKey(Math.floor(x / CELL_M), Math.floor(z / CELL_M))) ?? [];
        const inside = cell.some(qi => {
          const other = quads[qi].run;
          return (
            other !== ri &&
            runs[other].kind !== run.kind &&
            yieldsTo(ri, other) &&
            // its middle inside the other's body, or the other's crossing its cross-section, as a thin fence inside a
            // hedge does; or, at its own plot's corners, within half a step of it, as a thin fence's body can lie between
            // two tests. Two plots' boundaries stand back to back on their shared line, touching, and only a true overlap
            // counts, so the cross-section starts TOUCH_M in from the line
            (pointInPolygon(quads[qi].q, x, z) ||
              crossesRing(quads[qi].q, x0, z0, x1, z1) ||
              (runs[other].key === run.key && distanceToRing(quads[qi].q, x, z) < OVERLAP_STEP_M / 2))
          );
        });
        if (!inside) continue;
        const s = along + (length * k) / n;
        gaps.push([s - OVERLAP_STEP_M, s + OVERLAP_STEP_M]);
      }
      along += length;
    }
    if (!gaps.length) out.push(run);
    else for (const piece of cut(run.p, gaps)) out.push({ ...run, p: piece });
  });
  return out;
}

/** The kind `roll` (in [0, 1)) picks from `shares`, which add up to 1. */
function pick(shares: Shares, roll: number): BoundaryKind {
  for (const [kind, share] of shares) {
    if (roll < share) return kind;
    roll -= share;
  }
  return shares[shares.length - 1][0];
}

/** The gap between two flat [x, z, ...] point lists' bounding boxes (m), 0 where they overlap. */
function boxGapM(p: readonly number[], q: readonly number[]) {
  const [a, b] = [polygonBounds(p as number[]), polygonBounds(q as number[])];
  return Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1));
}

/** Where along polyline `p` (m) segment a–b crosses it, or null. */
function crossingAlong(p: readonly number[], ax: number, az: number, bx: number, bz: number) {
  let along = 0;
  for (let i = 2; i < p.length; i += 2) {
    const [cx, cz, dx, dz] = [p[i - 2], p[i - 1], p[i], p[i + 1]];
    const length = Math.hypot(dx - cx, dz - cz);
    const denominator = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
    if (denominator !== 0) {
      const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / denominator; // along a–b
      const u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / denominator; // along c–d
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return along + u * length;
    }
    along += length;
  }
  return null;
}

/** Where along polyline `p` (m) the point nearest (x, z) is. */
function nearestAlong(p: readonly number[], x: number, z: number) {
  let best = { along: 0, d: Infinity };
  let along = 0;
  for (let i = 2; i < p.length; i += 2) {
    const [cx, cz, dx, dz] = [p[i - 2], p[i - 1], p[i], p[i + 1]];
    const length = Math.hypot(dx - cx, dz - cz);
    const d = segmentDistance(x, z, cx, cz, dx, dz);
    if (d < best.d) {
      const t = length ? Math.max(0, Math.min(1, ((x - cx) * (dx - cx) + (z - cz) * (dz - cz)) / length ** 2)) : 0;
      best = { along: along + t * length, d };
    }
    along += length;
  }
  return best.along;
}

/** Length of polyline `p` (m). */
export function lineLength(p: readonly number[]) {
  let length = 0;
  for (let i = 2; i < p.length; i += 2) length += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return length;
}

/** Distance from (x, z) to polyline `p` (m). */
export function distanceToLine(p: readonly number[], x: number, z: number) {
  let d = Infinity;
  for (let i = 2; i < p.length; i += 2) d = Math.min(d, segmentDistance(x, z, p[i - 2], p[i - 1], p[i], p[i + 1]));
  return d;
}

/**
 * The stretches of polyline `p`, [from, to] metres along it, within `clearM` of any of the outlines (or inside one),
 * tested every CLEAR_STEP_M and widened by a step either side, as gaps for `cut`.
 */
function nearGaps(p: readonly number[], outlines: readonly (readonly number[])[], clearM: number) {
  const near = outlines.filter(q => boxGapM(p, q) < clearM + CLEAR_STEP_M);
  const gaps: [number, number][] = [];
  if (!near.length) return gaps;
  let along = 0;
  for (let i = 2; i < p.length; i += 2) {
    const [ax, az, bx, bz] = [p[i - 2], p[i - 1], p[i], p[i + 1]];
    const length = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(length / CLEAR_STEP_M));
    for (let k = 0; k <= n; k++) {
      const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      // half a step more: a point between two samples is at most that much nearer than the nearer sample
      const reachM = clearM + CLEAR_STEP_M / 2;
      if (!near.some(q => pointInPolygon(q as number[], x, z) || distanceToRing(q, x, z) < reachM)) continue;
      const s = along + (length * k) / n;
      gaps.push([s - CLEAR_STEP_M, s + CLEAR_STEP_M]);
    }
    along += length;
  }
  return gaps;
}

/** Distance from (x, z) to a polygon's outline, flat [x, z, ...], closed from its last corner to its first (m). */
function distanceToRing(q: readonly number[], x: number, z: number) {
  let d = Infinity;
  for (let k = 0, j = q.length - 2; k < q.length; j = k, k += 2)
    d = Math.min(d, segmentDistance(x, z, q[j], q[j + 1], q[k], q[k + 1]));
  return d;
}

/** Whether the segment a–b crosses an edge of the ring q, not only touching it. */
function crossesRing(q: readonly number[], ax: number, az: number, bx: number, bz: number) {
  const side = (px: number, pz: number, qx: number, qz: number, x: number, z: number) =>
    (qx - px) * (z - pz) - (qz - pz) * (x - px);
  for (let k = 0, j = q.length - 2; k < q.length; j = k, k += 2) {
    const [cx, cz, dx, dz] = [q[j], q[j + 1], q[k], q[k + 1]];
    if (
      side(ax, az, bx, bz, cx, cz) * side(ax, az, bx, bz, dx, dz) < 0 &&
      side(cx, cz, dx, dz, ax, az) * side(cx, cz, dx, dz, bx, bz) < 0
    )
      return true;
  }
  return false;
}

/** The stretches of [0, total] (m) that the intervals leave out, as gaps for `cut`: what is not in them. */
function between(intervals: readonly (readonly [number, number])[], total: number): [number, number][] {
  const out: [number, number][] = [];
  let from = 0;
  for (const [a, b] of [...intervals].sort((x, y) => x[0] - y[0])) {
    if (a > from) out.push([from, a]);
    from = Math.max(from, b);
  }
  out.push([from, total]);
  return out;
}

/** The pieces of polyline `p` outside the gaps, each [from, to] metres along it. */
function cut(p: readonly number[], gaps: readonly (readonly [number, number])[]) {
  const arcs = [0];
  for (let i = 2; i < p.length; i += 2)
    arcs.push(arcs[arcs.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
  const total = arcs[arcs.length - 1];
  const pointAt = (s: number) => {
    let i = 1;
    while (i < arcs.length - 1 && arcs[i] < s) i++;
    const t = (s - arcs[i - 1]) / (arcs[i] - arcs[i - 1] || 1);
    const k = (i - 1) * 2;
    return [p[k] + (p[k + 2] - p[k]) * t, p[k + 1] + (p[k + 3] - p[k + 1]) * t];
  };
  const pieces: number[][] = [];
  let from = 0;
  for (const [g0, g1] of [...gaps].sort((a, b) => a[0] - b[0]).concat([[total, total]])) {
    const to = Math.min(g0, total);
    if (to - from >= MIN_RUN_M) {
      const piece = [...pointAt(from)];
      arcs.forEach((s, i) => {
        if (s > from && s < to) piece.push(p[i * 2], p[i * 2 + 1]);
      });
      piece.push(...pointAt(to));
      pieces.push(piece);
    }
    from = Math.max(from, g1);
  }
  return pieces;
}

/** What else the plots' boundaries make room for. */
export interface BoundarySurroundings {
  /** where the mailboxes stand, which hedges, walls and fences make room for */
  mailboxes?: readonly { x: number; z: number }[];
  /** every building's outline: a boundary keeps as clear of a shed, a garage or a neighbour's house as of its own */
  buildings?: readonly (Bounds & { p: readonly number[] })[];
  /**
   * the roads and paths, with their use, which a boundary leaves a gap for where one crosses it, and keeps out of where a
   * plot reaches in; but for sidewalks mapped on their own, which run along the plots' fronts as in plots.ts, and
   * driveways, which leave a gap of their own width where they cross
   */
  roads?: readonly { p: readonly (readonly [number, number])[]; c: RoadClass; use?: RoadUse; widthM?: number }[];
  /** the chain-link fences round industrial land (industrialFences): a plot leaves its own boundary out beside one */
  fences?: readonly Pick<BoundaryRun, 'p'>[];
}

/**
 * The stretches of polyline `p`, [from, to] metres along it, that run along a chain-link segment of `fences` (flat [ax,
 * az, bx, bz, ...]) within BESIDE_FENCE_M of it, their directions' cosine at least INDUSTRIAL_ALONG_COS, or come within
 * FENCE_CLEAR_M of one at any angle; tested every CLEAR_STEP_M, half a step further, and widened by a step either side.
 */
function besideFenceGaps(p: readonly number[], fences: readonly number[]) {
  const gaps: [number, number][] = [];
  if (!fences.length) return gaps;
  const reach = BESIDE_FENCE_M + CLEAR_STEP_M / 2;
  let along = 0;
  for (let i = 2; i < p.length; i += 2) {
    const [ax, az, bx, bz] = [p[i - 2], p[i - 1], p[i], p[i + 1]];
    const length = Math.hypot(bx - ax, bz - az);
    // the fence segments this piece runs along, and all of them for the clearance at any angle
    const parallel: number[] = [];
    const all: number[] = [];
    for (let j = 0; j < fences.length; j += 4) {
      const [cx, cz, dx, dz] = [fences[j], fences[j + 1], fences[j + 2], fences[j + 3]];
      if (Math.min(cx, dx) > Math.max(ax, bx) + reach || Math.max(cx, dx) < Math.min(ax, bx) - reach) continue;
      if (Math.min(cz, dz) > Math.max(az, bz) + reach || Math.max(cz, dz) < Math.min(az, bz) - reach) continue;
      all.push(cx, cz, dx, dz);
      const cos =
        Math.abs((bx - ax) * (dx - cx) + (bz - az) * (dz - cz)) / ((length || 1) * (Math.hypot(dx - cx, dz - cz) || 1));
      if (cos >= INDUSTRIAL_ALONG_COS) parallel.push(cx, cz, dx, dz);
    }
    if (all.length) {
      const n = Math.max(1, Math.ceil(length / CLEAR_STEP_M));
      for (let k = 0; k <= n; k++) {
        const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
        const near = (segments: number[], m: number) => {
          for (let j = 0; j < segments.length; j += 4)
            if (segmentDistance(x, z, segments[j], segments[j + 1], segments[j + 2], segments[j + 3]) < m) return true;
          return false;
        };
        if (!near(parallel, reach) && !near(all, FENCE_CLEAR_M + CLEAR_STEP_M / 2)) continue;
        const s = along + (length * k) / n;
        gaps.push([s - CLEAR_STEP_M, s + CLEAR_STEP_M]);
      }
    }
    along += length;
  }
  return gaps;
}

/** a driveway crossing a boundary at a slant cuts a longer gap, as if it crossed at no less than this sine of its angle */
const MIN_CROSSING_SIN = 0.3;

/**
 * Where each driveway crosses polyline `p`: a gap, [from, to] metres along it, of its width and DRIVEWAY_SPARE_M either
 * side, the longer the more it slants across.
 */
function crossingGaps(p: readonly number[], driveways: readonly { p: readonly number[]; widthM: number }[]) {
  const gaps: [number, number][] = [];
  for (const d of driveways)
    for (let j = 2; j < d.p.length; j += 2) {
      const [ax, az, bx, bz] = [d.p[j - 2], d.p[j - 1], d.p[j], d.p[j + 1]];
      const driveLength = Math.hypot(bx - ax, bz - az) || 1;
      let along = 0;
      for (let i = 2; i < p.length; i += 2) {
        const [cx, cz, dx, dz] = [p[i - 2], p[i - 1], p[i], p[i + 1]];
        const length = Math.hypot(dx - cx, dz - cz);
        const at = crossingAlong([cx, cz, dx, dz], ax, az, bx, bz);
        if (at !== null) {
          const sin = Math.abs((bx - ax) * (dz - cz) - (bz - az) * (dx - cx)) / (driveLength * (length || 1));
          const half = (d.widthM / 2 + DRIVEWAY_SPARE_M) / Math.max(sin, MIN_CROSSING_SIN);
          gaps.push([along + at - half, along + at + half]);
        }
        along += length;
      }
    }
  return gaps;
}

/**
 * The stretches of polyline `p`, [from, to] metres along it, that stand on a driveway: within its half width less
 * DRIVEWAY_EDGE_M of its centre line, tested every CLEAR_STEP_M and widened by a step either side. A house behind
 * another has its driveway through the front plot, often along its side, where the side's hedge would stand on it.
 */
function onDrivewayGaps(p: readonly number[], driveways: readonly { p: readonly number[]; widthM: number }[]) {
  const gaps: [number, number][] = [];
  if (!driveways.length) return gaps;
  let along = 0;
  for (let i = 2; i < p.length; i += 2) {
    const [ax, az, bx, bz] = [p[i - 2], p[i - 1], p[i], p[i + 1]];
    const length = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(length / CLEAR_STEP_M));
    for (let k = 0; k <= n; k++) {
      const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      const on = driveways.some(d => {
        for (let j = 2; j < d.p.length; j += 2)
          if (segmentDistance(x, z, d.p[j - 2], d.p[j - 1], d.p[j], d.p[j + 1]) < d.widthM / 2 - DRIVEWAY_EDGE_M)
            return true;
        return false;
      });
      if (!on) continue;
      const s = along + (length * k) / n;
      gaps.push([s - CLEAR_STEP_M, s + CLEAR_STEP_M]);
    }
    along += length;
  }
  return gaps;
}

/**
 * The stretches of polyline `p` that run along one of `driveways` and stand on it (onDrivewayGaps) for at least
 * ALONG_DRIVEWAY_MIN_M, moved off it to its edge on the side (hx, hz) is on, DRIVEWAY_SPARE_M clear: each a straight
 * piece, flat [x, z, x, z], along the driveway's side.
 */
function movedOffDriveways(
  p: readonly number[],
  driveways: readonly { p: readonly number[]; widthM: number }[],
  hx: number,
  hz: number,
) {
  const moved: number[][] = [];
  for (let i = 2; i < p.length; i += 2) {
    const [ax, az, bx, bz] = [p[i - 2], p[i - 1], p[i], p[i + 1]];
    const length = Math.hypot(bx - ax, bz - az);
    if (!length) continue;
    const n = Math.max(1, Math.ceil(length / CLEAR_STEP_M));
    for (const d of driveways)
      for (let j = 2; j < d.p.length; j += 2) {
        const [cx, cz, dx, dz] = [d.p[j - 2], d.p[j - 1], d.p[j], d.p[j + 1]];
        const driveLength = Math.hypot(dx - cx, dz - cz);
        if (!driveLength) continue;
        const [ux, uz] = [(dx - cx) / driveLength, (dz - cz) / driveLength];
        if (Math.abs(((bx - ax) * ux + (bz - az) * uz) / length) < ALONG_DRIVEWAY_COS) continue;
        // the house's side of the driveway, and the line along its edge there
        const side = Math.sign(ux * (hz - cz) - uz * (hx - cx)) || 1;
        const offsetM = (d.widthM / 2 + DRIVEWAY_SPARE_M) * side;
        const toEdge = (x: number, z: number) => {
          const t = (x - cx) * ux + (z - cz) * uz;
          return [cx + ux * t - uz * offsetM, cz + uz * t + ux * offsetM];
        };
        // each run of points on it, from its first to its last
        let first = -1;
        for (let k = 0; k <= n + 1; k++) {
          const on =
            k <= n &&
            segmentDistance(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, cx, cz, dx, dz) <
              d.widthM / 2 - DRIVEWAY_EDGE_M;
          if (on && first < 0) first = k;
          if (on || first < 0) continue;
          const last = k - 1;
          const [fx, fz] = [ax + ((bx - ax) * first) / n, az + ((bz - az) * first) / n];
          const [lx, lz] = [ax + ((bx - ax) * last) / n, az + ((bz - az) * last) / n];
          // how far it moves across the driveway over the run
          const driftM = Math.abs(ux * (lz - fz) - uz * (lx - fx));
          if (((last - first) / n) * length >= ALONG_DRIVEWAY_MIN_M && driftM < ALONG_DRIVEWAY_DRIFT * d.widthM)
            moved.push([...toEdge(fx, fz), ...toEdge(lx, lz)]);
          first = -1;
        }
      }
  }
  return moved;
}

/** The road segments within reach of the box, flat [ax, az, bx, bz, how near is in the road (m), ...]. */
function roadSegmentsNear(segments: readonly (Bounds & { s: readonly number[] })[], box: Bounds) {
  const out: number[] = [];
  for (const g of segments) if (g.x0 < box.x1 && g.x1 > box.x0 && g.z0 < box.z1 && g.z1 > box.z0) out.push(...g.s);
  return out;
}

/**
 * The stretches of polyline `p`, [from, to] metres along it, within a road: nearer a segment of `segments` (as from
 * roadSegmentsNear) than its distance, tested every CLEAR_STEP_M and widened by a step either side, as gaps for `cut`.
 */
function roadGaps(p: readonly number[], segments: readonly number[]) {
  const gaps: [number, number][] = [];
  if (!segments.length) return gaps;
  let along = 0;
  for (let i = 2; i < p.length; i += 2) {
    const [ax, az, bx, bz] = [p[i - 2], p[i - 1], p[i], p[i + 1]];
    const length = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(length / CLEAR_STEP_M));
    for (let k = 0; k <= n; k++) {
      const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      let inRoad = false;
      for (let j = 0; j < segments.length && !inRoad; j += 5)
        inRoad =
          segmentDistance(x, z, segments[j], segments[j + 1], segments[j + 2], segments[j + 3]) < segments[j + 4];
      if (!inRoad) continue;
      const s = along + (length * k) / n;
      gaps.push([s - CLEAR_STEP_M, s + CLEAR_STEP_M]);
    }
    along += length;
  }
  return gaps;
}

/** The hedges, fences and walls on the plots' edges; `profileOf` gives a street's profile (StreetSides.profile). */
export function layoutBoundaries(
  plots: readonly Plot[],
  profileOf: (ri: number) => Profile,
  { mailboxes = [], buildings = [], roads = [], fences = [] }: BoundarySurroundings = {},
): BoundaryRun[] {
  const runs: BoundaryRun[] = [];
  // each run's edge, by rank: its plot's front (0), back (1) or a side (2), for which yields where two overlap
  const rankByRun: number[] = [];
  // what a boundary is cut for, with how near is in it: a road or path's half width and the clearance, and half a step
  // more, as a point between two tests is at most that much nearer
  const lines: { p: readonly (readonly [number, number])[]; nearM: number }[] = [];
  // ... and the driveways, any plot's and every mapped one, each flat [x, z, ...] with its width: these cut a boundary
  // where it crosses one (a corner plot's side included) or stands on one, more than DRIVEWAY_EDGE_M inside its edge,
  // so a plot's side right beside its own driveway stays
  const driveways: { p: readonly number[]; widthM: number }[] = [];
  for (const { p, c, use, widthM } of roads) {
    if (use === RoadUse.SIDEWALK) continue;
    if (use === RoadUse.DRIVEWAY) driveways.push({ p: p.flat(), widthM: widthM ?? ROAD_WIDTH_M[c] });
    else lines.push({ p, nearM: ROAD_WIDTH_M[c] / 2 + ROAD_CLEAR_M + CLEAR_STEP_M / 2 });
  }
  for (const { driveway: d } of plots) if (d) driveways.push(d);
  // ... and the chain-link's segments, flat [ax, az, bx, bz, ...], which a plot's own boundary would only stand beside
  const fenceSegments: number[] = [];
  for (const { p } of fences)
    for (let i = 2; i < p.length; i += 2) fenceSegments.push(p[i - 2], p[i - 1], p[i], p[i + 1]);
  // each of their segments with its box, grown by that distance
  const segments: (Bounds & { s: number[] })[] = [];
  for (const { p, nearM } of lines) {
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]];
      segments.push({
        x0: Math.min(a[0], b[0]) - nearM,
        x1: Math.max(a[0], b[0]) + nearM,
        z0: Math.min(a[1], b[1]) - nearM,
        z1: Math.max(a[1], b[1]) + nearM,
        s: [a[0], a[1], b[0], b[1], nearM],
      });
    }
  }
  for (const plot of plots) {
    const profile = profileOf(plot.ri);
    const { x: hx, z: hz } = vertexCentre(plot.house);
    // the walls a boundary keeps clear of: its house's, and any other building's near the plot
    const box = polygonBounds(plot.outline);
    const walls = [plot.house];
    for (const b of buildings)
      if (
        b.p !== plot.house &&
        b.x0 < box.x1 + WALLS_NEAR_M &&
        b.x1 > box.x0 - WALLS_NEAR_M &&
        b.z0 < box.z1 + WALLS_NEAR_M &&
        b.z1 > box.z0 - WALLS_NEAR_M
      )
        walls.push(b.p);
    const roadsNear = roadSegmentsNear(segments, box);
    // by its centre line, so within half its width as well
    const drivewaysNear = driveways.filter(d => boxGapM(d.p, plot.outline) < 1 + d.widthM / 2);
    // any but its own plot's, another plot's or a mapped one, which a boundary along it moves off rather than leaving out
    const othersNear = drivewaysNear.filter(d => d !== plot.driveway);
    // edge is the edge's name, for the rolls; the stretches too near a wall, in a road, across a driveway or on one are
    // left out, and those along any driveway but its own plot's stand again beside it
    const add = (line: number[], kind: BoundaryKind, edge: PlotEdge) => {
      addClear(line, kind, edge);
      for (const moved of movedOffDriveways(line, othersNear, hx, hz)) addClear(moved, kind, edge);
    };
    const addClear = (line: number[], kind: BoundaryKind, edge: PlotEdge) => {
      const gaps = [
        ...nearGaps(line, walls, WALL_CLEAR_M[kind]),
        ...roadGaps(line, roadsNear),
        ...crossingGaps(line, drivewaysNear),
        ...onDrivewayGaps(line, drivewaysNear),
        ...besideFenceGaps(line, fenceSegments),
      ];
      for (const p of cut(line, gaps)) addPiece(p, kind, edge);
    };
    const addPiece = (p: number[], kind: BoundaryKind, edge: PlotEdge) => {
      const heightM =
        kind === BoundaryKind.HEDGE ? HEDGE_MIN_M + hash01(plot.key, edge, 'height') * HEDGE_SPREAD_M : HEIGHT_M[kind];
      const variant: 0 | 1 = hash01(plot.key, kind, 'paint') < FALU_SHARE[kind] ? 1 : 0;
      // > 0: the house's middle is right of the line's first piece (x east, z south)
      const cross = (p[2] - p[0]) * (hz - p[1]) - (p[3] - p[1]) * (hx - p[0]);
      const run = { kind, heightM, variant, key: plot.key, inward: cross > 0 ? (1 as const) : (-1 as const) };
      // room for the mailboxes that stand at it: a hedge or a wall is half as thick there, a fence leaves a gap
      const room: [number, number][] = [];
      for (const m of mailboxes)
        if (
          Math.abs(m.x - hx) < MAILBOX_SEARCH_M &&
          Math.abs(m.z - hz) < MAILBOX_SEARCH_M &&
          distanceToLine(p, m.x, m.z) < MAILBOX_NEAR_M
        ) {
          const at = nearestAlong(p, m.x, m.z);
          room.push([at - MAILBOX_ROOM_M, at + MAILBOX_ROOM_M]);
        }
      const rank = edge === PlotEdge.FRONT ? 0 : edge === PlotEdge.BACK ? 1 : 2;
      const push = (piece: number[], slim?: true) => {
        runs.push(slim ? { ...run, p: piece, slim } : { ...run, p: piece });
        rankByRun.push(rank);
      };
      for (const piece of cut(p, room)) push(piece);
      if (kind === BoundaryKind.HEDGE || kind === BoundaryKind.WALL)
        for (const piece of cut(p, between(room, lineLength(p)))) push(piece, true);
    };
    const o = plot.outline;
    const n = o.length / 4;

    // fenced in on every edge, or on none
    const ownStyle = hash01(plot.key, 'own') >= STREET_STYLE_SHARE;
    const roll = (what: string) => (ownStyle ? hash01(plot.key, what) : hash01(plot.ri, plot.side, what));
    if (roll('enclosed') >= ENCLOSED_SHARE[profile]) continue;

    // the street edge, with gaps at the driveway and the gate
    const front = pick(FRONT_MIX[profile], roll(PlotEdge.FRONT));
    const frontLine = o.slice(0, 2 * n);
    const gaps: [number, number][] = [];
    const d = plot.driveway;
    if (d)
      for (let i = 2; i < d.p.length; i += 2) {
        const at = crossingAlong(frontLine, d.p[i - 2], d.p[i - 1], d.p[i], d.p[i + 1]);
        if (at === null) continue;
        const half = d.widthM / 2 + DRIVEWAY_SPARE_M;
        gaps.push([at - half, at + half]);
        break;
      }
    const gate = nearestAlong(frontLine, hx, hz);
    if (gaps.every(([g0, g1]) => gate < g0 - GATE_DRIVEWAY_M || gate > g1 + GATE_DRIVEWAY_M))
      gaps.push([gate - GATE_M / 2, gate + GATE_M / 2]);
    for (const piece of cut(frontLine, gaps)) add(piece, front, PlotEdge.FRONT);

    // the sides and the back, each on its own; a neighbour's boundary on the same line stands on its own side of it
    const edges: [PlotEdge, number[]][] = [
      [PlotEdge.RIGHT, [o[2 * n - 2], o[2 * n - 1], o[2 * n], o[2 * n + 1]]],
      [PlotEdge.BACK, o.slice(2 * n)],
      [PlotEdge.LEFT, [o[4 * n - 2], o[4 * n - 1], o[0], o[1]]],
    ];
    for (const [edge, line] of edges) add(line, pick(SIDE_MIX[profile], hash01(plot.key, edge)), edge);
  }
  return yieldOverlaps(runs, rankByRun);
}

export interface IndustrialFenceInputs {
  data: WorldData;
  roads: { readonly lines: readonly { p: readonly (readonly [number, number])[]; c: RoadClass }[] };
  /** every building's outline: the fence leaves out what runs along or through one */
  buildings: { readonly footprints: readonly (Bounds & { p: number[] })[] };
  /**
   * the outlines of a place with a fence of its own (Skroten's yard: its fence, buildings and heaps): the fence keeps
   * out of their bounding box, and INDUSTRIAL_KEEP_OUT_M round it
   */
  keepOut?: readonly number[][];
  /** the plots' driveways, which the fence leaves a gap for where one crosses it, as at a road */
  driveways?: readonly { p: readonly number[]; widthM: number }[];
  inWater?(x: number, z: number): boolean;
}

/**
 * A tall chain-link fence round each industrial area (land use), on its edge: left out within reach of a road (a gap
 * where a road or an entrance crosses), along or through a building, near something with a fence of its own, and in
 * water. Each run stands on the area's side of the edge.
 */
export function industrialFences({
  data,
  roads,
  buildings,
  keepOut = [],
  driveways = [],
  inWater,
}: IndustrialFenceInputs): BoundaryRun[] {
  const runs: BoundaryRun[] = [];
  data.l.forEach((area, ai) => {
    if (area.k !== LandUse.INDUSTRIAL) return;
    const box = polygonBounds(area.p);
    const near = (b: Bounds) =>
      b.x0 < box.x1 + INDUSTRIAL_NEAR_M &&
      b.x1 > box.x0 - INDUSTRIAL_NEAR_M &&
      b.z0 < box.z1 + INDUSTRIAL_NEAR_M &&
      b.z1 > box.z0 - INDUSTRIAL_NEAR_M;
    // each nearby building's outline closed (its first corner again at the end), for distanceToLine
    const footprints = buildings.footprints.filter(near).map(f => ({ ...f, ring: [...f.p, f.p[0], f.p[1]] }));
    const keepOutBox = keepOut.length
      ? keepOut.reduce((b, q) => polygonBounds(q, b), { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity })
      : null;
    const segments: number[] = []; // ax, az, bx, bz, half width plus clearance
    for (const { p, c } of roads.lines)
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]];
        const bounds = {
          x0: Math.min(a[0], b[0]),
          x1: Math.max(a[0], b[0]),
          z0: Math.min(a[1], b[1]),
          z1: Math.max(a[1], b[1]),
        };
        if (near(bounds)) segments.push(a[0], a[1], b[0], b[1], ROAD_WIDTH_M[c] / 2 + INDUSTRIAL_ROAD_CLEAR_M);
      }
    // a mapped driveway is in roads.lines too, at its road class's width: both are kept clear, so the wider one counts
    for (const { p, widthM } of driveways)
      for (let i = 2; i < p.length; i += 2) {
        const bounds = {
          x0: Math.min(p[i - 2], p[i]),
          x1: Math.max(p[i - 2], p[i]),
          z0: Math.min(p[i - 1], p[i + 1]),
          z1: Math.max(p[i - 1], p[i + 1]),
        };
        if (near(bounds)) segments.push(p[i - 2], p[i - 1], p[i], p[i + 1], widthM / 2 + DRIVEWAY_SPARE_M);
      }
    const free = (ax: number, az: number, bx: number, bz: number) => {
      const [mx, mz] = [(ax + bx) / 2, (az + bz) / 2];
      const [x0, x1, z0, z1] = [Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz)];
      for (let i = 0; i < segments.length; i += 5) {
        const k = segments[i + 4];
        if (Math.min(segments[i], segments[i + 2]) > x1 + k || Math.max(segments[i], segments[i + 2]) < x0 - k)
          continue;
        if (Math.min(segments[i + 1], segments[i + 3]) > z1 + k || Math.max(segments[i + 1], segments[i + 3]) < z0 - k)
          continue;
        for (const [x, z] of [
          [ax, az],
          [mx, mz],
          [bx, bz],
        ])
          if (segmentDistance(x, z, segments[i], segments[i + 1], segments[i + 2], segments[i + 3]) < k) return false;
      }
      const clearM = WALL_CLEAR_M[BoundaryKind.MESH];
      for (const f of footprints) {
        if (mx < f.x0 - clearM || mx > f.x1 + clearM || mz < f.z0 - clearM || mz > f.z1 + clearM) continue;
        if (pointInPolygon(f.p, mx, mz) || distanceToLine(f.ring, mx, mz) < clearM) return false;
      }
      const k = INDUSTRIAL_KEEP_OUT_M;
      if (
        keepOutBox &&
        mx > keepOutBox.x0 - k &&
        mx < keepOutBox.x1 + k &&
        mz > keepOutBox.z0 - k &&
        mz < keepOutBox.z1 + k
      )
        return false;
      return !inWater?.(mx, mz);
    };
    // the edge in pieces, round the ring from a vertex; the kept ones joined into runs
    const ring = [...area.p, area.p[0], area.p[1]];
    let run: number[] = [];
    let index = 0;
    const flush = () => {
      if (run.length >= 4 && lineLength(run) >= MIN_RUN_M) {
        // the area's side: a point just right of the run's first piece is inside it, or not
        const [ax, az, bx, bz] = run;
        const length = Math.hypot(bx - ax, bz - az) || 1;
        const [rx, rz] = [(ax + bx) / 2 - (bz - az) / length, (az + bz) / 2 + (bx - ax) / length];
        runs.push({
          kind: BoundaryKind.MESH,
          p: run,
          heightM: HEIGHT_M[BoundaryKind.MESH],
          variant: 0,
          key: `industry${ai}:${index++}`,
          inward: pointInPolygon(area.p, rx, rz) ? 1 : -1,
        });
      }
      run = [];
    };
    // a road that crosses a piece, rather than running along it, is an entrance: the fence leaves a gap there
    const crossedByRoad = (ax: number, az: number, bx: number, bz: number) => {
      const length = Math.hypot(bx - ax, bz - az) || 1;
      for (let i = 0; i < segments.length; i += 5) {
        const [cx, cz, dx, dz] = [segments[i], segments[i + 1], segments[i + 2], segments[i + 3]];
        const near = Math.min(
          segmentDistance(ax, az, cx, cz, dx, dz),
          segmentDistance((ax + bx) / 2, (az + bz) / 2, cx, cz, dx, dz),
          segmentDistance(bx, bz, cx, cz, dx, dz),
        );
        if (near >= segments[i + 4]) continue;
        const cos =
          Math.abs((bx - ax) * (dx - cx) + (bz - az) * (dz - cz)) / (length * (Math.hypot(dx - cx, dz - cz) || 1));
        if (cos < INDUSTRIAL_ALONG_COS) return true;
      }
      return false;
    };
    for (let i = 2; i < ring.length; i += 2) {
      const [ax, az, bx, bz] = [ring[i - 2], ring[i - 1], ring[i], ring[i + 1]];
      const length = Math.hypot(bx - ax, bz - az) || 1;
      // into the area from this edge: right of its direction, or left
      const [rx, rz] = [-(bz - az) / length, (bx - ax) / length];
      const inward = pointInPolygon(area.p, (ax + bx) / 2 + rx * 0.5, (az + bz) / 2 + rz * 0.5) ? 1 : -1;
      const n = Math.max(1, Math.ceil(length / INDUSTRIAL_PIECE_M));
      for (let k = 0; k < n; k++) {
        let [x0, z0] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
        // the last piece ends exactly on the edge's end, which the next edge's first piece starts on
        let [x1, z1] = k + 1 === n ? [bx, bz] : [ax + ((bx - ax) * (k + 1)) / n, az + ((bz - az) * (k + 1)) / n];
        if (!free(x0, z0, x1, z1)) {
          // the edge runs along a road: the fence stands back from it, inside the area, as far as it must
          const inset = crossedByRoad(x0, z0, x1, z1)
            ? undefined
            : INDUSTRIAL_INSETS_M.find(m =>
                free(x0 + rx * inward * m, z0 + rz * inward * m, x1 + rx * inward * m, z1 + rz * inward * m),
              );
          if (inset === undefined) {
            flush();
            continue;
          }
          [x0, z0, x1, z1] = [
            x0 + rx * inward * inset,
            z0 + rz * inward * inset,
            x1 + rx * inward * inset,
            z1 + rz * inward * inset,
          ];
        }
        // a step in or out from the piece before joins on with a short piece of its own
        if (!run.length || run[run.length - 2] !== x0 || run[run.length - 1] !== z0) {
          if (
            run.length &&
            Math.hypot(run[run.length - 2] - x0, run[run.length - 1] - z0) > INDUSTRIAL_INSETS_M.at(-1)! + 1
          )
            flush();
          run.push(x0, z0);
        }
        run.push(x1, z1);
      }
    }
    flush();
  });
  return runs;
}

/**
 * What a plot's driveway is laid with: asphalt or gravel, more often asphalt in the centre and gravel on farms; a track
 * is always gravel.
 */
export function drivewaySurface(
  plot: Pick<Plot, 'key'> & { driveway?: Pick<Driveway, 'isTrack'> | null },
  profile: Profile,
): typeof Surface.ASPHALT | typeof Surface.GRAVEL {
  if (plot.driveway?.isTrack) return Surface.GRAVEL;
  return hash01(plot.key, 'driveway-surface') < ASPHALT_SHARE[profile] ? Surface.ASPHALT : Surface.GRAVEL;
}

const NO_PIECES: readonly number[] = [];
/** a knocked-off panel's span stops this short of each end (m), where the posts stand, which still count */
const POST_CLEAR_M = 0.1;
/**
 * a fence's piece within this of a knocked-off panel's span (m) is the one it stood on: both lie a few centimetres into
 * the plot from its line, while a neighbour's fence back to back on the same line stands about 0.1 m from it
 */
const KNOCKED_OFF_NEAR_M = 0.05;

/** The hedges, fences and walls by where they stand, for what a car drives into. */
export class BoundaryIndex {
  /**
   * each piece: its kind, its two ends and how far it reaches either side of them, flat [kind, ax, az, bx, bz, half, ...],
   * moved to the middle of its body: half its reach into its plot, or three quarters for a slim one (drawn half as thick,
   * on the plot's side)
   */
  private readonly pieces: number[] = [];
  /** the pieces in each cell, by index into `pieces` / 6 */
  private readonly cells = new Map<number, number[]>();
  /** the spans of the fence panels knocked off their line, by panel, [ax, az, bx, bz] less a post at each end */
  private readonly knockedOff = new Map<number, readonly number[]>();
  /** the same spans flat, four numbers per panel, for `whereKnockedOff` to loop over without allocating */
  private knockedSpans: number[] = [];

  constructor(runs: readonly Pick<BoundaryRun, 'kind' | 'p' | 'inward' | 'slim'>[]) {
    for (const run of runs)
      for (let i = 0; i + 3 < run.p.length; i += 2) {
        const reach = REACH_M[run.kind],
          half = reach / (run.slim ? 4 : 2),
          n = this.pieces.length / 6,
          length = Math.hypot(run.p[i + 2] - run.p[i], run.p[i + 3] - run.p[i + 1]) || 1,
          // to the middle of its body, on the plot's side, which is right of the piece's direction when inward is 1 (x east, z south)
          shift = run.inward * (reach - half),
          [sx, sz] = [(-(run.p[i + 3] - run.p[i + 1]) / length) * shift, ((run.p[i + 2] - run.p[i]) / length) * shift],
          [ax, az, bx, bz] = [run.p[i] + sx, run.p[i + 1] + sz, run.p[i + 2] + sx, run.p[i + 3] + sz];
        this.pieces.push(run.kind, ax, az, bx, bz, half);
        for (
          let c = Math.floor((Math.min(ax, bx) - reach) / CELL_M);
          c <= Math.floor((Math.max(ax, bx) + reach) / CELL_M);
          c++
        )
          for (
            let r = Math.floor((Math.min(az, bz) - reach) / CELL_M);
            r <= Math.floor((Math.max(az, bz) + reach) / CELL_M);
            r++
          ) {
            const key = cellKey(c, r),
              cell = this.cells.get(key);
            if (cell) cell.push(n);
            else this.cells.set(key, [n]);
          }
      }
  }

  /**
   * Stops counting fence panel `id` where it stood, knocked off its line by a car in the physics world, which moves cars
   * where the game puts them and doesn't stop them itself; the posts either side still count.
   */
  knockOff(id: number, panel: { x: number; z: number; rotationY: number; lengthM: number }) {
    // three.js turns the panel's length, along its own x, to (cos, -sin) of its rotation across the ground
    const half = Math.max(0, panel.lengthM / 2 - POST_CLEAR_M);
    const [dx, dz] = [Math.cos(panel.rotationY) * half, -Math.sin(panel.rotationY) * half];
    this.knockedOff.set(id, [panel.x - dx, panel.z - dz, panel.x + dx, panel.z + dz]);
    this.knockedSpans = [...this.knockedOff.values()].flat();
  }

  /** Counts fence panel `id` again, back on its line. */
  putBack(id: number) {
    this.knockedOff.delete(id);
    this.knockedSpans = [...this.knockedOff.values()].flat();
  }

  /**
   * The kinds a circle at (x, z) of radius `r` touches, as bits: 1 << BoundaryKind. A boundary stands on its plot's side
   * of its line, so a circle on the other side touches it only once it reaches the line.
   */
  touching(x: number, z: number, r: number) {
    let kinds = 0;
    for (let c = Math.floor((x - r) / CELL_M); c <= Math.floor((x + r) / CELL_M); c++)
      for (let row = Math.floor((z - r) / CELL_M); row <= Math.floor((z + r) / CELL_M); row++)
        for (const n of this.cells.get(cellKey(c, row)) ?? NO_PIECES) {
          const k = n * 6,
            p = this.pieces,
            kind = p[k] as BoundaryKind;
          if (kinds & (1 << kind)) continue;
          if (segmentDistance(x, z, p[k + 1], p[k + 2], p[k + 3], p[k + 4]) >= r + p[k + 5]) continue;
          if (this.knockedOff.size && this.whereKnockedOff(x, z, k)) continue;
          kinds |= 1 << kind;
        }
    return kinds;
  }

  /** True when the nearest point of piece `k` (into `pieces`) to (x, z) is where a knocked-off panel stood. */
  private whereKnockedOff(x: number, z: number, k: number) {
    const p = this.pieces;
    const ax = p[k + 1],
      az = p[k + 2],
      bx = p[k + 3],
      bz = p[k + 4];
    const lengthSq = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / lengthSq));
    const nx = ax + (bx - ax) * t,
      nz = az + (bz - az) * t;
    const q = this.knockedSpans;
    for (let i = 0; i < q.length; i += 4)
      if (segmentDistance(nx, nz, q[i], q[i + 1], q[i + 2], q[i + 3]) < KNOCKED_OFF_NEAR_M) return true;
    return false;
  }
}
