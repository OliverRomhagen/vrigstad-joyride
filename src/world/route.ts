// Routes along the roads (#1232): the shortest way over the road network from one spot to another, so the minimap can
// lead you along the streets instead of a straight line through houses. Walkers use every road and path, both ways. Drivers
// use the streets and bigger, and keep to one-way roads, as traffic does. Plain data and functions; the graph is built once.
import { OneWay, RoadClass } from './data';
import { nodeKey, type Point, type RoadLine } from './roads';

export const RouteMode = { WALK: 'walk', DRIVE: 'drive' } as const;
export type RouteMode = (typeof RouteMode)[keyof typeof RouteMode];

/** Junctions and road vertices as nodes, with the way out of each: `to` is a node index, `w` the length in metres. */
export interface RoadGraph {
  readonly pos: readonly Point[];
  readonly adj: readonly (readonly { to: number; w: number }[])[];
  /** Every road piece between two nodes, so a spot can snap to the road beside it, not only to a vertex. */
  readonly segs: readonly { a: number; b: number }[];
}

/** The graph of `lines` for one way of travelling. Vertices at the same spot (junctions) are one node. */
export function buildRoadGraph(lines: readonly RoadLine[], mode: RouteMode): RoadGraph {
  const index = new Map<string, number>();
  const pos: Point[] = [];
  const adj: { to: number; w: number }[][] = [];
  const segs: { a: number; b: number }[] = [];
  const node = (p: Point): number => {
    const k = nodeKey(p);
    let i = index.get(k);
    if (i === undefined) {
      i = pos.length;
      index.set(k, i);
      pos.push(p);
      adj.push([]);
    }
    return i;
  };
  for (const r of lines) {
    if (r.p.length < 2) continue;
    if (mode === RouteMode.DRIVE && r.c > RoadClass.STREET) continue;
    for (let i = 1; i < r.p.length; i++) {
      const a = node(r.p[i - 1]),
        b = node(r.p[i]);
      if (a === b) continue;
      segs.push({ a, b });
      const w = Math.hypot(pos[b][0] - pos[a][0], pos[b][1] - pos[a][1]);
      // a one-way road runs in the order its vertices are listed; walkers ignore it
      if (mode === RouteMode.WALK || r.ow !== OneWay.BACKWARD) adj[a].push({ to: b, w });
      if (mode === RouteMode.WALK || r.ow !== OneWay.FORWARD) adj[b].push({ to: a, w });
    }
  }
  return { pos, adj, segs };
}

/** Pieces this much (m) farther than the nearest count as just as near. */
const SNAP_TIE_M = 0.01;

/** A spot this close (m) to a road vertex is on it. */
const ON_NODE_M = 0.01;

/**
 * When no road reaches the spot, the way to where the roads end and straight on from there may be this many times the
 * straight line, or the straight line is the better guide. On the real map half of these ways are under 1.3 times it, and
 * about one in thirty is over 3.
 */
const MAX_DETOUR = 3;

/** A way onto or off the roads at a spot: a node of the road piece beside it, and the metres to it along that piece. */
interface Access {
  node: number;
  cost: number;
}

/**
 * The nodes at the two ends of the road piece nearest `p`, with the metres along the piece to each. `entering` is for a
 * start (the piece must run from the spot towards the node), else for an end (from the node towards the spot), so a
 * one-way piece is only used the way it runs. Empty when the graph has no pieces.
 */
function accessAt(g: RoadGraph, p: Point, entering: boolean): Access[] {
  const out: Access[] = [];
  for (const { a, b, t } of nearPieces(g, p)) {
    const len = Math.hypot(g.pos[b][0] - g.pos[a][0], g.pos[b][1] - g.pos[a][1]);
    // from the spot towards a: the piece runs b to a; from a towards the spot: it runs a to b
    // a spot on the node itself needs no way along the piece
    const ca = t * len,
      cb = (1 - t) * len;
    if (ca < ON_NODE_M || (entering ? runs(g, b, a) : runs(g, a, b))) out.push({ node: a, cost: ca });
    if (cb < ON_NODE_M || (entering ? runs(g, a, b) : runs(g, b, a))) out.push({ node: b, cost: cb });
  }
  return out;
}

const runs = (g: RoadGraph, from: number, to: number): boolean => g.adj[from].some(e => e.to === to);

/** The point on the roads nearest `p`, the road piece it lies on (its nodes `a` and `b`) and how far along it from `a`
 * (`t`, 0 to 1): where a walker from `p` steps onto the paths. Null when the graph has no pieces. */
export function nearestOnGraph(
  g: RoadGraph,
  p: Point,
): { x: number; z: number; a: number; b: number; t: number } | null {
  const [n] = nearPieces(g, p);
  if (!n) return null;
  const [ax, az] = g.pos[n.a],
    [bx, bz] = g.pos[n.b];
  return { x: ax + (bx - ax) * n.t, z: az + (bz - az) * n.t, a: n.a, b: n.b, t: n.t };
}

/** The road pieces nearest `p` (all that tie), each with `t`, how far along it from `a` to `b` the spot projects (0 to 1). */
export function nearPieces(g: RoadGraph, p: Point): { a: number; b: number; t: number }[] {
  const near: { a: number; b: number; t: number; d: number }[] = [];
  let bd = Infinity;
  for (const s of g.segs) {
    const [ax, az] = g.pos[s.a],
      dx = g.pos[s.b][0] - ax,
      dz = g.pos[s.b][1] - az,
      t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz))),
      d = Math.hypot(p[0] - ax - dx * t, p[1] - az - dz * t);
    near.push({ a: s.a, b: s.b, t, d });
    bd = Math.min(bd, d);
  }
  // every piece as near as the nearest, so a spot at a junction gets all the ways out of it
  return near.filter(n => n.d <= bd + SNAP_TIE_M);
}

/**
 * The shortest way along the roads from `from` to `to`, as the road vertices in order. It starts at an end of the road piece
 * nearest `from` and ends at an end of the one nearest `to`, whichever makes the way shorter, so from the middle of a long road
 * it doesn't lead back to a vertex behind you. Two spots on one road piece, with the piece running from the first towards the
 * second, need no vertex: the route is empty and the caller draws the straight line. When no road reaches `to`, it ends at
 * the reachable vertex nearest `to`, if that is nearer `to` than `from` is. Null when `from` has no way onto the roads, no
 * reachable vertex is nearer `to`, or the way to it is over `maxDetour` times the straight line (walkers take any: a
 * straight line would lead them through houses). Dijkstra over the junction graph.
 */
export function planRoute(g: RoadGraph, from: Point, to: Point, maxDetour = MAX_DETOUR): Point[] | null {
  const starts = accessAt(g, from, true),
    ends = accessAt(g, to, false);
  if (!starts.length || !ends.length) return null;
  const heads = nearPieces(g, to);
  for (const f of nearPieces(g, from))
    for (const h of heads)
      if (f.a === h.a && f.b === h.b && (h.t >= f.t ? runs(g, f.a, f.b) : runs(g, f.b, f.a))) return [];
  const n = g.pos.length,
    dist = new Float64Array(n).fill(Infinity),
    prev = new Int32Array(n).fill(-1),
    heap: [number, number][] = [];
  const seeded = new Uint8Array(n);
  for (const s of starts) {
    dist[s.node] = Math.min(dist[s.node], s.cost);
    seeded[s.node] = 1;
    pushHeap(heap, [s.cost, s.node]);
  }
  while (heap.length) {
    const [d, u] = popMin(heap);
    if (d > dist[u]) continue;
    for (const e of g.adj[u]) {
      const nd = d + e.w;
      // a tie with a start's own cost goes to the way through the node nearer the spot, so the route keeps its first vertex
      if (nd < dist[e.to] || (seeded[e.to] && prev[e.to] === -1 && nd <= dist[e.to] + 1e-9)) {
        dist[e.to] = Math.min(nd, dist[e.to]);
        prev[e.to] = u;
        pushHeap(heap, [nd, e.to]);
      }
    }
  }
  // the shortest way; on a tie, the end nearest the spot, so a waypoint on a vertex ends on it
  let t = -1,
    reached = true,
    total = Infinity,
    tail = Infinity;
  for (const e of ends) {
    const sum = dist[e.node] + e.cost;
    if (sum < total - 1e-9 || (sum < total + 1e-9 && e.cost < tail)) {
      total = Math.min(sum, total);
      tail = e.cost;
      t = e.node;
    }
  }
  if (t < 0) {
    // no road reaches the spot: go as far as the roads do, to the reachable node nearest it (#1234), and the caller draws the rest
    // only when that node is nearer the spot than `from` is: a route that leads away from it is worse than the straight line
    reached = false;
    let best = Math.hypot(from[0] - to[0], from[1] - to[1]);
    for (let v = 0; v < n; v++) {
      if (dist[v] === Infinity) continue;
      const d = Math.hypot(g.pos[v][0] - to[0], g.pos[v][1] - to[1]);
      if (d < best) {
        best = d;
        t = v;
      }
    }
    if (t < 0) return null;
  }
  const path: Point[] = [];
  for (let v = t; v !== -1; v = prev[v]) path.push(g.pos[v]);
  path.reverse();
  if (!reached) {
    // in metres from the points, as a graph's weights needn't be (walk-router.ts)
    const way = [from, ...path, to];
    let lengthM = 0;
    for (let i = 1; i < way.length; i++) lengthM += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
    if (lengthM > maxDetour * Math.hypot(from[0] - to[0], from[1] - to[1])) return null;
  }
  return path;
}

/** A binary min-heap on the distance; the entries are [distance, node]. Adds `x`. */
export function pushHeap(h: [number, number][], x: [number, number]): void {
  h.push(x);
  let i = h.length - 1;
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (h[up][0] <= h[i][0]) break;
    [h[up], h[i]] = [h[i], h[up]];
    i = up;
  }
}

/** Takes the entry with the least distance off heap `h` (pushHeap's). */
export function popMin(h: [number, number][]): [number, number] {
  const top = h[0],
    last = h.pop() as [number, number];
  if (h.length) {
    h[0] = last;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1,
        r = l + 1;
      let m = i;
      if (l < h.length && h[l][0] < h[m][0]) m = l;
      if (r < h.length && h[r][0] < h[m][0]) m = r;
      if (m === i) break;
      [h[m], h[i]] = [h[i], h[m]];
      i = m;
    }
  }
  return top;
}
