// The road ahead of you (#2764): spots along the roads in the direction you're going, the way you'd most likely carry on,
// for the police to set something there (a roadblock, later a spike strip, #2765). From the road piece nearest you it
// walks on in your direction, straight on at each junction, and notes a spot every so many metres. Plain data, metres;
// the spots are written into a list the caller keeps, so the spots themselves are made only once.
import { nearPieces, type RoadGraph } from '#world/route';

/** One spot on the road ahead. `h` is the way the road runs there (rad, 0 north, as a car's heading). */
export interface RoadSpot {
  x: number;
  z: number;
  h: number;
  /** metres along the road from where the walk joined it */
  alongM: number;
  /** metres along the road to the nearest junction the walk passed, before or after this spot; Infinity if none */
  junctionM: number;
}

export const newRoadSpot = (): RoadSpot => ({ x: 0, z: 0, h: 0, alongM: 0, junctionM: Infinity });

// a way out of the piece you're on with less than this left of it is no way out: you're on its end node, where the
// pieces out of that node, tied as near, are the ways on
const ON_NODE_M = 0.01;

// a node where at least this many roads meet is a junction; two is just a bend in one road
const JUNCTION_ROADS = 3;

// how much in line with your heading a road must be to count as your way: the cosine of 60°
const MIN_ALIGN = 0.5;

// how far past `maxM` the walk still looks for junctions, so the last spots know of one just ahead
const JUNCTION_LOOK_M = 50;

// the number of roads meeting at each node, counted both ways so a one-way street counts at both its ends
const roadsAtNode = new WeakMap<RoadGraph, Uint8Array>();
function roadsAt(g: RoadGraph): Uint8Array {
  let n = roadsAtNode.get(g);
  if (!n) {
    n = new Uint8Array(g.pos.length);
    for (const s of g.segs) {
      n[s.a]++;
      n[s.b]++;
    }
    roadsAtNode.set(g, n);
  }
  return n;
}

// where junctions were passed (alongM), reused between walks
const junctionsAlong: number[] = [];

/**
 * Walks the roads from the piece nearest (x, z) in the direction (dirX, dirZ), up to `maxM` along them, and writes a
 * spot every `stepM` into `out` (from `stepM` on), growing it if it is short. At a junction it goes straight on: the way
 * out closest to the way it came, never back. It keeps to one-way roads, so against one it finds nothing, and it stops at
 * a dead end or where it would come back to a node it passed. Returns how many spots it wrote; 0 when no road runs your
 * way (you cross it, or the graph is empty), or when the nearest road is more than `maxOffM` from you (across a field).
 * At a node, at a junction or a bend, it picks the first piece out by your heading among every piece that meets there.
 * It looks at every road piece, so call it now and then, not every frame.
 */
export function roadAhead(
  g: RoadGraph,
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  maxM: number,
  stepM: number,
  out: RoadSpot[],
  maxOffM = Infinity,
): number {
  if (stepM <= 0) return 0;
  // of the nearest pieces (several when you're on a node), the end of the one most your way, if the road runs that way
  let from = -1,
    to = -1,
    best = MIN_ALIGN,
    px = 0,
    pz = 0;
  const dirLen = Math.hypot(dirX, dirZ) || 1,
    ux = dirX / dirLen,
    uz = dirZ / dirLen;
  for (const { a: pa, b: pb, t } of nearPieces(g, [x, z])) {
    const [ax, az] = g.pos[pa],
      [bx, bz] = g.pos[pb],
      nx = ax + (bx - ax) * t,
      nz = az + (bz - az) * t;
    if (Math.hypot(nx - x, nz - z) > maxOffM) return 0;
    for (const [a, b] of [
      [pa, pb],
      [pb, pa],
    ] as const) {
      if (!g.adj[a].some(e => e.to === b)) continue;
      if (Math.hypot(g.pos[b][0] - nx, g.pos[b][1] - nz) < ON_NODE_M) continue;
      const dx = g.pos[b][0] - g.pos[a][0],
        dz = g.pos[b][1] - g.pos[a][1],
        dot = (dx * ux + dz * uz) / (Math.hypot(dx, dz) || 1);
      if (dot > best) {
        best = dot;
        from = a;
        to = b;
        px = nx;
        pz = nz;
      }
    }
  }
  if (to < 0) return 0;
  const roads = roadsAt(g);
  junctionsAlong.length = 0;
  if (roads[from] >= JUNCTION_ROADS) junctionsAlong.push(-Math.hypot(px - g.pos[from][0], pz - g.pos[from][1]));
  let along = 0,
    next = stepM, // alongM of the next spot to write
    n = 0;
  const seen = new Set<number>([from]);
  while (along < maxM + JUNCTION_LOOK_M) {
    const [tx, tz] = g.pos[to],
      dx = tx - px,
      dz = tz - pz,
      len = Math.hypot(dx, dz);
    for (; len > 0 && next <= along + len && next <= maxM; next += stepM) {
      const t = (next - along) / len;
      if (n >= out.length) out.push(newRoadSpot());
      const s = out[n++];
      s.x = px + dx * t;
      s.z = pz + dz * t;
      s.h = Math.atan2(dx, -dz);
      s.alongM = next;
    }
    along += len;
    if (roads[to] >= JUNCTION_ROADS) junctionsAlong.push(along);
    seen.add(to);
    // straight on: the way out most in line with the piece just driven, not back where it came from
    const inX = tx - g.pos[from][0],
      inZ = tz - g.pos[from][1],
      inLen = Math.hypot(inX, inZ) || 1;
    let nextTo = -1,
      bestDot = -Infinity;
    for (const e of g.adj[to]) {
      if (e.to === from || e.w <= 0) continue;
      const dot = ((g.pos[e.to][0] - tx) * inX + (g.pos[e.to][1] - tz) * inZ) / (e.w * inLen);
      if (dot > bestDot) {
        bestDot = dot;
        nextTo = e.to;
      }
    }
    if (nextTo < 0 || seen.has(nextTo)) break;
    from = to;
    to = nextTo;
    px = tx;
    pz = tz;
  }
  for (let i = 0; i < n; i++) {
    let d = Infinity;
    for (const j of junctionsAlong) d = Math.min(d, Math.abs(out[i].alongM - j));
    out[i].junctionM = d;
  }
  return n;
}
