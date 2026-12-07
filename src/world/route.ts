// Routes along the roads (#waypoints): the shortest way over the road network from one spot to another, so the minimap can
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
}

/** The graph of `lines` for one way of travelling. Vertices at the same spot (junctions) are one node. */
export function buildRoadGraph(lines: readonly RoadLine[], mode: RouteMode): RoadGraph {
  const index = new Map<string, number>();
  const pos: Point[] = [];
  const adj: { to: number; w: number }[][] = [];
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
      const w = Math.hypot(pos[b][0] - pos[a][0], pos[b][1] - pos[a][1]);
      // a one-way road runs in the order its vertices are listed; walkers ignore it
      if (mode === RouteMode.WALK || r.ow !== OneWay.BACKWARD) adj[a].push({ to: b, w });
      if (mode === RouteMode.WALK || r.ow !== OneWay.FORWARD) adj[b].push({ to: a, w });
    }
  }
  return { pos, adj };
}

/** The node nearest `p` (straight line), or -1 when the graph is empty. */
function nearestNode(g: RoadGraph, p: Point): number {
  let best = -1,
    bd = Infinity;
  for (let i = 0; i < g.pos.length; i++) {
    const d = Math.hypot(g.pos[i][0] - p[0], g.pos[i][1] - p[1]);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

/**
 * The shortest way along the roads from `from` to `to`, as the road vertices in order, starting at the node nearest `from`
 * and ending at the node nearest `to`. Null when no road connects them. Dijkstra over the junction graph.
 */
export function planRoute(g: RoadGraph, from: Point, to: Point): Point[] | null {
  const s = nearestNode(g, from),
    t = nearestNode(g, to);
  if (s < 0) return null;
  const n = g.pos.length,
    dist = new Float64Array(n).fill(Infinity),
    prev = new Int32Array(n).fill(-1),
    heap: [number, number][] = [];
  dist[s] = 0;
  heap.push([0, s]);
  while (heap.length) {
    const [d, u] = popMin(heap);
    if (d > dist[u]) continue;
    if (u === t) break;
    for (const e of g.adj[u]) {
      const nd = d + e.w;
      if (nd < dist[e.to]) {
        dist[e.to] = nd;
        prev[e.to] = u;
        pushHeap(heap, [nd, e.to]);
      }
    }
  }
  if (dist[t] === Infinity) return null;
  const path: Point[] = [];
  for (let v = t; v !== -1; v = prev[v]) path.push(g.pos[v]);
  return path.reverse();
}

// a binary min-heap on the distance; the entries are [distance, node]
function pushHeap(h: [number, number][], x: [number, number]): void {
  h.push(x);
  let i = h.length - 1;
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (h[up][0] <= h[i][0]) break;
    [h[up], h[i]] = [h[i], h[up]];
    i = up;
  }
}

function popMin(h: [number, number][]): [number, number] {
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
