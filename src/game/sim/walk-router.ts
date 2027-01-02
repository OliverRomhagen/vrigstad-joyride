// Walks on foot between two spots along the paths and streets (#1232's walking routes), for anyone who goes somewhere on
// purpose: a route over the walk graph, weighed by what each way costs the walker, moved to the walking line the crowd
// keeps, and walked from its first metre to its last. Plain data and functions, no three.js or DOM. Knallen's round is the
// first to walk them (knallen-round.ts); a day timeline (day-timeline.ts) strings them together.

import { RoadClass } from '#world/data';
import { nodeKey, type Point, type RoadLine } from '#world/roads';
import { buildRoadGraph, nearestOnGraph, planRoute, type RoadGraph, RouteMode } from '#world/route';

/** A spot on the ground (m). */
export type Spot = { x: number; z: number };

/** A walk: its points from where it leaves to where it arrives, and the distance along them to each (m). */
export interface Walk {
  pts: Point[];
  cum: number[];
  len: number;
}

/** A walk through `pts`, in order. */
export function walkThrough(pts: Point[]): Walk {
  const cum = [0];
  for (let i = 1; i < pts.length; i++)
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}

/** The point `s` metres along `walk`, and the heading there (rad: 0 looks north, −z), into `out`. On a walk of one
 * point, or where two points are the same, the heading is left as it was. */
export function pointAlong(walk: Walk, s: number, out: { x: number; z: number; h: number }) {
  const { pts, cum } = walk;
  let i = 1;
  while (i < pts.length - 1 && cum[i] < s) i++;
  const [ax, az] = pts[i - 1],
    [bx, bz] = pts[Math.min(i, pts.length - 1)],
    seg = cum[i] - cum[i - 1],
    t = seg > 0 ? Math.min(1, Math.max(0, (s - cum[i - 1]) / seg)) : 1;
  out.x = ax + (bx - ax) * t;
  out.z = az + (bz - az) * t;
  if (bx !== ax || bz !== az) out.h = Math.atan2(bx - ax, -(bz - az));
  return out;
}

/** What the router reads from the world, and what the walker makes of it. */
export interface WalkRouterDeps {
  lines: readonly RoadLine[];
  /** how far from the centreline of road `ri` (an index into `lines`) a walker keeps on its `side` (−1 left, 1 right of
   * the way it's drawn): the pavement's middle where there is one, as the crowd walks (m) */
  walkOffset(ri: number, side: -1 | 1): number;
  /** what a metre of a way of class `c` costs this walker, whose middle is at (x, z), as they choose their route: 1 is
   * plain, more is a way they'd rather not take. Their pace on it is the same: only the choice changes */
  costOf(c: RoadClass, x: number, z: number): number;
}

const SAME_POINT_M = 0.05; // a point this close to the one before it on a walk is the same point (m)
const MITRE_MIN_COS = 0.5; // a corner's offset grows by 1 / cos(half its turn), up to twice the walking line at a hairpin

/** The key of the road piece from `from` to `to`, as roadPiecesOf files it: the one place its format is written. */
const pieceKey = (from: Point, to: Point) => `${nodeKey(from)}|${nodeKey(to)}`;

/** A road piece as a walk runs along it: its class, its road (an index into the lines) and whether the walk runs the way
 * the road is drawn. */
export interface RoadPiece {
  c: RoadClass;
  ri: number;
  forward: boolean;
}

/** A way on the paths before it's moved to the walking line, with the road piece each segment of it runs on. */
interface Way {
  pts: Point[];
  pieces: (RoadPiece | undefined)[];
}

/** Each road piece, by the keys of its two ends, both ways round: which road a route's segment runs on, and which way. */
function roadPiecesOf(lines: readonly RoadLine[]): Map<string, RoadPiece> {
  const out = new Map<string, RoadPiece>();
  lines.forEach((r, ri) => {
    for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i - 1],
        b = r.p[i],
        known = out.get(pieceKey(a, b));
      // a piece two roads share takes the bigger (a lower class), whose pavement is the further out
      if (known && known.c <= r.c) continue;
      out.set(pieceKey(a, b), { c: r.c, ri, forward: true });
      out.set(pieceKey(b, a), { c: r.c, ri, forward: false });
    }
  });
  return out;
}

/** A walk's points moved to the right of the way they're walked, to the walking line the crowd keeps on a street or a
 * service road (`walkOffset`), along the mitre of each corner's two right-hand normals, as far as keeps both segments
 * that far off their centrelines, and no more than twice that at a hairpin; on a track or a path, its middle.
 * `pieces[i]` is the road segment i runs on (roadPiecesOf's), undefined off the roads. A corner whose offset would
 * double back on a tight bend is dropped. */
export function toVerge(
  route: readonly Point[],
  pieces: readonly (RoadPiece | undefined)[],
  walkOffset: WalkRouterDeps['walkOffset'],
): Point[] {
  const segs = route.slice(1).map((p, i) => {
    const q = route[i],
      dx = p[0] - q[0],
      dz = p[1] - q[1],
      len = Math.hypot(dx, dz) || 1,
      piece = pieces[i];
    // right of the way walked: with x east and z south, (−dz, dx) turns a heading a quarter clockwise; on the road's
    // own sides that's its right when the walk runs the way it's drawn, its left when not
    return {
      nx: -dz / len,
      nz: dx / len,
      m: piece && piece.c <= RoadClass.SERVICE ? walkOffset(piece.ri, piece.forward ? 1 : -1) : 0,
    };
  });
  const moved = route.map((p, i): Point => {
    const a = segs[i - 1] ?? segs[i],
      b = segs[i] ?? segs[i - 1];
    if (!a || !b) return p;
    const m = Math.max(a.m, b.m),
      bx = a.nx + b.nx,
      bz = a.nz + b.nz,
      bl = Math.hypot(bx, bz);
    if (!m || bl < 1e-6) return p;
    // the mitre: along the bisector, m / cos(half the turn), which is bl / 2
    const k = m / Math.max(bl / 2, MITRE_MIN_COS) / bl;
    return [p[0] + bx * k, p[1] + bz * k];
  });
  // a corner whose moved segment runs against the road's own: the offset line looping back on a tight bend
  const out: Point[] = moved.slice(0, 1);
  for (let i = 1; i < moved.length; i++) {
    const last = out[out.length - 1],
      along =
        (moved[i][0] - last[0]) * (route[i][0] - route[i - 1][0]) +
        (moved[i][1] - last[1]) * (route[i][1] - route[i - 1][1]);
    if (along > 0) out.push(moved[i]);
  }
  return out;
}

/** Plans walks between spots for one walker, and keeps each, so a walk is routed once whatever the day. */
export class WalkRouter {
  private readonly g: WalkRouterDeps;
  private graph: RoadGraph | null = null; // built the first time a walk is routed
  private readonly walks = new Map<string, Walk>(); // a walk between two spots
  private readonly ways = new Map<string, Way>(); // a way on the paths between two spots, routed one way round only
  private pieces: Map<string, RoadPiece> | null = null; // each road piece, by its two ends: made with the graph

  constructor(g: WalkRouterDeps) {
    this.g = g;
  }

  /** The way from `a` to `b` along the paths, kept to the walking line: from `a` to the nearest point on the paths,
   * along them, and off them at the point nearest `b`, so only the first and last steps leave the paths, and the walk
   * meets both spots exactly. Straight from one to the other where no path leads there. */
  walkBetween(a: Spot, b: Spot): Walk {
    const k = `${a.x},${a.z}>${b.x},${b.z}`,
      known = this.walks.get(k);
    if (known) return known;
    const way = this.wayBetween(a, b),
      walk = walkThrough([[a.x, a.z], ...toVerge(way.pts, way.pieces, this.g.walkOffset), [b.x, b.z]]);
    this.walks.set(k, walk);
    return walk;
  }

  // the way between two spots, routed always from the one whose key sorts first and reversed for the other way: routing
  // isn't the same both ways round, and which way a walker met a pair first depends on the days it planned before, so a
  // player who started yesterday and one who starts today would see different walks
  private wayBetween(a: Spot, b: Spot): Way {
    const ka = `${a.x},${a.z}`,
      kb = `${b.x},${b.z}`,
      ahead = ka < kb,
      key = ahead ? `${ka}>${kb}` : `${kb}>${ka}`;
    let way = this.ways.get(key);
    if (!way) {
      const [from, to] = ahead ? [a, b] : [b, a];
      way = this.onPaths(from, to);
      // a spot whose paths lead nowhere nearer the other (a stub cut off from the rest) may still be walked to from it
      if (!way.pts.length) way = reversed(this.onPaths(to, from));
      this.ways.set(key, way);
    }
    return ahead ? way : reversed(way);
  }

  // the points of the way from `a` to `b` on the paths, from the foot of `a` to the foot of `b`, and the road piece each
  // segment runs on; empty when no path leads there, and the walk goes straight
  private onPaths(a: Spot, b: Spot): Way {
    this.pieces ??= roadPiecesOf(this.g.lines);
    this.graph ??= weighed(buildRoadGraph(this.g.lines, RouteMode.WALK), this.pieces, this.g.costOf);
    const g = this.graph,
      route = planRoute(g, [a.x, a.z], [b.x, b.z], Infinity), // however long: straight is through houses
      fa = nearestOnGraph(g, [a.x, a.z]),
      fb = nearestOnGraph(g, [b.x, b.z]);
    if (!route || !fa || !fb) return { pts: [], pieces: [] };
    const pieceOf = (p: Point, q: Point) => this.pieces?.get(pieceKey(p, q)),
      // a foot onto the piece it lies on, then along it to the route's first vertex, which is one of its ends
      endOf = (f: typeof fa, v: Point | undefined) =>
        v && nodeKey(v) === nodeKey(g.pos[f.a])
          ? g.pos[f.b]
          : v && nodeKey(v) === nodeKey(g.pos[f.b])
            ? g.pos[f.a]
            : null;
    const pts: Point[] = [],
      pieces: (RoadPiece | undefined)[] = [];
    const add = (p: Point, piece: RoadPiece | undefined) => {
      const last = pts[pts.length - 1];
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < SAME_POINT_M) return;
      if (last) pieces.push(piece);
      pts.push(p);
    };
    if (!route.length) {
      // both on one piece: along it from one foot to the other
      add([fa.x, fa.z], undefined);
      add([fb.x, fb.z], pieceOf(fa.t <= fb.t ? g.pos[fa.a] : g.pos[fa.b], fa.t <= fb.t ? g.pos[fa.b] : g.pos[fa.a]));
      return { pts, pieces };
    }
    const first = route[0],
      last = route[route.length - 1],
      behindFirst = endOf(fa, first), // the far end of a's piece, which the walk along it comes from
      pastLast = endOf(fb, last);
    if (behindFirst) add([fa.x, fa.z], undefined);
    add(first, behindFirst ? pieceOf(behindFirst, first) : undefined);
    for (let i = 1; i < route.length; i++) add(route[i], pieceOf(route[i - 1], route[i]));
    if (pastLast) add([fb.x, fb.z], pieceOf(last, pastLast));
    return { pts, pieces };
  }
}

/** `way` walked the other way round. */
function reversed({ pts, pieces }: Way): Way {
  return { pts: [...pts].reverse(), pieces: [...pieces].reverse().map(p => p && { ...p, forward: !p.forward }) };
}

/** `graph` with each way weighed by what it costs the walker (`costOf`, at its middle). `pieces` is roadPiecesOf's: a
 * way on none of them is a path. */
function weighed(
  graph: RoadGraph,
  pieces: ReadonlyMap<string, RoadPiece>,
  costOf: WalkRouterDeps['costOf'],
): RoadGraph {
  const { pos } = graph,
    adj = graph.adj.map((ways, a) =>
      ways.map(({ to, w }) => {
        const road = pieces.get(pieceKey(pos[a], pos[to]))?.c ?? RoadClass.PATH;
        return { to, w: w * costOf(road, (pos[a][0] + pos[to][0]) / 2, (pos[a][1] + pos[to][1]) / 2) };
      }),
    );
  return { pos, adj, segs: graph.segs };
}
