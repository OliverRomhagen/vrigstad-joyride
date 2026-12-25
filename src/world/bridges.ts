// The mapped bridges (#238): which road pieces cross on one, what kind of structure each is, and the height of its
// deck. Pure: no three.js. One deck height serves the ribbon, the ground query and the mesh, so they agree.
import { ROAD_WIDTH_M, RoadClass, type WorldData } from './data';
import type { Heightfield } from './heightfield';
import { segmentParam } from './polygon';
import { arcLengths } from './polyline';
import { nodeKey, type Point, ribbonLiftM, roadLiftM } from './roads';
import type { Source } from './streetscape-rules';

export type BridgeArchetype = 'road-slab' | 'path-steel' | 'path-timber';

export interface Bridge {
  /** 'b' and the lowest OSM way id in it, or its rounded start point where the data has no ids (fixtures) */
  key: string;
  /** indices into data.r, in order along the bridge */
  roads: number[];
  archetype: BridgeArchetype;
  /** the carriageway's height above the terrain (m): on a road slab its seed piece's ribbon's (ribbonLiftM), else the class lift */
  liftM: number;
  /** the centre line from end to end, and the arc length at each of its vertices (m) */
  p: Point[];
  arcs: number[];
  spanM: number;
  /** the carriageway or path the road ribbon draws (m) */
  carriageM: number;
  /** each walkway, curb top included, beside the carriageway (m); 0 on footbridges */
  walkwayM: number;
  /** from the centre line to the deck's outer edge (m) */
  halfWidthM: number;
  /** from the centre line to the middle of each railing (m): where BridgeMesh draws it and what collides with it */
  railingM: number;
  /** the crest of the deck above its ends (m) */
  riseM: number;
  /** whether a pavement carries on from each walkway, [start, end] × [left, right]; a walkway that meets none ramps down */
  pavementOn: [[boolean, boolean], [boolean, boolean]];
  /** evidence for the inferred parts, in #187's words: heights, structure and railings are always inferred */
  source: { width: Source; structure: Source };
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

// ---------- archetypes (game-design values: OSM maps no structure, material, width or railing here) ----------
/** how high each archetype's deck rises in the middle, and the steepest grade at its ends */
const RISE_M: Record<BridgeArchetype, number> = { 'road-slab': 0.3, 'path-steel': 0.35, 'path-timber': 0.25 };
const MAX_GRADE_ROAD = 0.05;
const MAX_GRADE_PATH = 0.08;
/** a road bridge's walkway each side: the centre profile's 2 m pavement plus its 0.15 m curb top, so it continues it (m) */
const WALKWAY_M = 2.15;
/** a road bridge's raised edge beam, outside the walkway (m) */
const EDGE_BEAM_M = 0.4;
/** the walkway's curb above the carriageway: the centre profile's, as on the approach pavements (m) */
export const WALKWAY_CURB_M = 0.12;
/** a walkway that meets no pavement ramps down to a lowered curb over this, as the streetscape's strips end (m) */
const WALKWAY_RAMP_M = 1.5;
const WALKWAY_LOWERED_M = 0.02;
/** a footbridge's deck: path width plus this, at least the minimum (m) */
const STEEL_EXTRA_M = 1;
const STEEL_MIN_M = 2.5;
const STEEL_CYCLE_MIN_M = 3;
const TIMBER_EXTRA_M = 0.6;
const TIMBER_MIN_M = 1.8;
/** a path longer than this is a steel footbridge even without bicycle=designated (m) */
const STEEL_SPAN_M = 10;
/** each archetype's railing stands this far in from the deck's edge: on the edge beam, on the girder, on the boards (m) */
const RAILING_IN_M: Record<BridgeArchetype, number> = {
  'road-slab': EDGE_BEAM_M / 2,
  'path-steel': 0.075,
  'path-timber': 0.05,
};
/** a deck eases from the approaches' ground onto the uncut ground over this much of each end (m) */
const JOIN_M = 1;
/** railings start and end this far inside the deck's ends, so they never reach across an approach (m) */
export const RAILING_INSET_M = 0.3;
/** a railing's walls in a physics world: each this long at most, so their tops follow the deck's crest (m) */
const RAILING_WALL_M = 4;
/** and this thick, this far above the deck (the drawn railings are 1 to 1.3 m), and reaching this far below it (m) */
const RAILING_WALL_THICK_M = 0.2,
  RAILING_WALL_TOP_M = 1.1,
  RAILING_WALL_FOOT_M = 0.5;

/** One railing beside one centre-line segment, from (x0, z0) to (x1, z1), with (nx, nz) the way out from the deck. */
interface RailingLine {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  nx: number;
  nz: number;
}

/** The archetype: a road on a concrete slab, a cycle or long path on a steel footbridge, a short footway on timber. */
export function archetypeOf(c: RoadClass, cycle: boolean, spanM: number): BridgeArchetype {
  if (c <= RoadClass.SERVICE) return 'road-slab';
  return cycle || spanM > STEEL_SPAN_M ? 'path-steel' : 'path-timber';
}

/** The crest of a deck at arc position t (0 to 1): zero at both ends, so the deck meets its approaches exactly. */
export const crest = (riseM: number, t: number) => (t <= 0 || t >= 1 ? 0 : riseM * 4 * t * (1 - t));

/** Where a point lies against a bridge: arc length along it and distance across, signed to the right (m). */
export interface DeckPoint {
  s: number;
  d: number;
}

/**
 * The bridges, found from OSM's bridge tags only (never from river crossings), and their deck heights. The deck
 * follows `base` (the terrain before anything is cut into it) plus the road lift and the crest.
 */
export class BridgeIndex {
  readonly bridges: Bridge[] = [];
  private readonly byRoad = new Map<number, Bridge>();
  private readonly base: Pick<Heightfield, 'heightAt'>;
  private readonly ground: Pick<Heightfield, 'heightAt'>;
  private readonly at: DeckPoint = { s: 0, d: 0 };
  private railingLines: RailingLine[][] | null = null;

  /** `ground` is what the approach roads stand on, when it differs from `base`: the ground with the channels cut in */
  constructor(data: WorldData, base: Pick<Heightfield, 'heightAt'>, ground = base) {
    this.base = base;
    this.ground = ground;
    const pts = (ri: number): Point[] => {
      const p: Point[] = [];
      for (let i = 0; i < data.r[ri].p.length; i += 2) p.push([data.r[ri].p[i], data.r[ri].p[i + 1]]);
      return p;
    };
    const free = new Set(data.r.flatMap((r, ri) => (r.br && r.p.length >= 4 ? [ri] : [])));
    const same = (a: number, b: number) => data.r[a].c === data.r[b].c && data.r[a].br?.l === data.r[b].br?.l;
    for (const first of [...free]) {
      if (!free.has(first)) continue;
      free.delete(first);
      const roads = [first];
      let p = pts(first);
      // grow the chain at either end with free pieces that share that end node, the same class and layer
      for (let grown = true; grown; ) {
        grown = false;
        for (const ri of free) {
          if (!same(first, ri)) continue;
          const q = pts(ri);
          const [a, b] = [nodeKey(q[0]), nodeKey(q[q.length - 1])];
          const [head, tail] = [nodeKey(p[0]), nodeKey(p[p.length - 1])];
          if (a === tail || b === tail) {
            p = p.concat((a === tail ? q : q.reverse()).slice(1));
            roads.push(ri);
          } else if (a === head || b === head) {
            p = (b === head ? q : q.reverse()).slice(0, -1).concat(p);
            roads.unshift(ri);
          } else continue;
          free.delete(ri);
          grown = true;
        }
      }
      const r = data.r[first];
      const c = r.c;
      const arcs = arcLengths(p);
      const spanM = arcs[arcs.length - 1];
      const archetype = archetypeOf(
        c,
        roads.some(ri => data.r[ri].br?.cy),
        spanM,
      );
      const carriageM = r.w ?? ROAD_WIDTH_M[c];
      const walkwayM = archetype === 'road-slab' ? WALKWAY_M : 0;
      const deckM =
        archetype === 'road-slab'
          ? carriageM + 2 * (WALKWAY_M + EDGE_BEAM_M)
          : archetype === 'path-steel'
            ? Math.max(carriageM + STEEL_EXTRA_M, r.br?.cy ? STEEL_CYCLE_MIN_M : STEEL_MIN_M)
            : Math.max(carriageM + TIMBER_EXTRA_M, TIMBER_MIN_M);
      const grade = archetype === 'road-slab' ? MAX_GRADE_ROAD : MAX_GRADE_PATH;
      const ids = roads.map(ri => data.r[ri].i).filter(i => i !== undefined);
      const half = deckM / 2;
      const bridge: Bridge = {
        key: ids.length ? 'b' + Math.min(...ids) : 'b' + Math.round(p[0][0]) + ',' + Math.round(p[0][1]),
        roads,
        archetype,
        // a footbridge's deck is its own walking surface, with no ribbon on it, so it keeps the class lift its approaches meet.
        // shortcut: a road slab takes the surface of its seed piece (r, the first in data order), so another piece mapped on a
        // different surface draws its ribbon up to 18 mm off the deck; none in the data. Splitting the chain by surface
        // instead would give one deck two crests
        liftM: archetype === 'road-slab' ? ribbonLiftM(r) : roadLiftM(c),
        p,
        arcs,
        spanM,
        carriageM,
        walkwayM,
        halfWidthM: half,
        railingM: half - RAILING_IN_M[archetype],
        riseM: Math.min(RISE_M[archetype], (grade * spanM) / 4),
        pavementOn: [
          [true, true],
          [true, true],
        ],
        source: { width: r.w ? 'mapped' : 'derived', structure: 'inferred' },
        x0: Math.min(...p.map(q => q[0])) - half,
        x1: Math.max(...p.map(q => q[0])) + half,
        z0: Math.min(...p.map(q => q[1])) - half,
        z1: Math.max(...p.map(q => q[1])) + half,
      };
      this.bridges.push(bridge);
      for (const ri of roads) this.byRoad.set(ri, bridge);
    }
    this.bridges.sort((a, b) => (a.key < b.key ? -1 : 1));
  }

  /** The bridge road ri crosses on, if any. */
  bridgeOf(ri: number) {
    return this.byRoad.get(ri);
  }

  /**
   * Where (x, z) lies along and across a bridge, written into `out`, or null past its ends. The arc length is the
   * projection on the nearest segment; past the first or last vertex the point is off the deck.
   */
  locate(b: Bridge, x: number, z: number, out: DeckPoint = this.at): DeckPoint | null {
    let best = Infinity;
    for (let i = 1; i < b.p.length; i++) {
      const [ax, az] = b.p[i - 1];
      const dx = b.p[i][0] - ax;
      const dz = b.p[i][1] - az;
      const len2 = dx * dx + dz * dz || 1;
      const u = ((x - ax) * dx + (z - az) * dz) / len2;
      if ((u < 0 && i === 1) || (u > 1 && i === b.p.length - 1)) continue;
      const cu = Math.max(0, Math.min(1, u));
      const px = x - ax - dx * cu;
      const pz = z - az - dz * cu;
      const dist = Math.hypot(px, pz);
      if (dist < best) {
        best = dist;
        out.s = b.arcs[i - 1] + cu * Math.sqrt(len2);
        // right of the direction (dx, dz) is (-dz, dx)
        out.d = Math.sign(-dz * px + dx * pz) * dist;
      }
    }
    return best < Infinity ? out : null;
  }

  /** The driving surface at (x, z) on bridge b, `s` metres along it: the base terrain, the road lift and the crest. */
  surfaceAt(b: Bridge, x: number, z: number, s: number) {
    return this.terrainAt(b, x, z, s) + b.liftM + crest(b.riseM, s / b.spanM);
  }

  /** What people and cars stand on at (x, z) within a deck: the carriageway, or the walkway's curb; else null. */
  deckAt(x: number, z: number) {
    // shortcut: six bridges, so a bounds check each rather than a grid; file them in cells if there are ever dozens
    for (const b of this.bridges) {
      if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
      const at = this.locate(b, x, z);
      if (!at || Math.abs(at.d) > b.halfWidthM) continue;
      const walkway = b.walkwayM > 0 && Math.abs(at.d) > b.carriageM / 2;
      return this.surfaceAt(b, x, z, at.s) + (walkway ? this.curbAt(b, at.s, at.d < 0 ? -1 : 1) : 0);
    }
    return null;
  }

  /** The walkway's top above the driving surface `s` metres along b, on its left (-1) or right (1). */
  curbAt(b: Bridge, s: number, side: -1 | 1) {
    const end = s < b.spanM / 2 ? 0 : 1;
    const fromEnd = end ? b.spanM - s : s;
    if (b.pavementOn[end][side < 0 ? 0 : 1] || fromEnd >= WALKWAY_RAMP_M) return WALKWAY_CURB_M;
    return WALKWAY_LOWERED_M + ((WALKWAY_CURB_M - WALKWAY_LOWERED_M) * Math.max(0, fromEnd)) / WALKWAY_RAMP_M;
  }

  /**
   * Notes which walkway ends meet a pavement, from the streetscape: `hasPavement(ri, side)` for each road that ends at
   * a bridge, on its own left (-1) or right (1). A bridge end with no road at it meets none.
   */
  fitWalkways(lines: readonly { readonly p: readonly Point[] }[], hasPavement: (ri: number, side: -1 | 1) => boolean) {
    for (const b of this.bridges) {
      if (!b.walkwayM) continue;
      for (const end of [0, 1] as const) {
        const key = nodeKey(end ? b.p[b.p.length - 1] : b.p[0]);
        const found: [boolean, boolean] = [false, false];
        lines.forEach((r, ri) => {
          if (this.byRoad.has(ri) || r.p.length < 2) return;
          const atStart = nodeKey(r.p[0]) === key;
          if (!atStart && nodeKey(r.p[r.p.length - 1]) !== key) return;
          // a road running on in the bridge's own direction has the same left and right; one running back, the other
          const same = end === 0 ? !atStart : atStart;
          for (const k of [0, 1] as const) if (hasPavement(ri, (k === 0) === same ? -1 : 1)) found[k] = true;
        });
        b.pavementOn[end] = found;
      }
    }
  }

  onDeck(x: number, z: number) {
    return this.deckAt(x, z) !== null;
  }

  /** Height of a ribbon vertex `lift` above the deck's terrain on bridge road ri, or undefined off the bridges. */
  ribbonHeight(ri: number, x: number, z: number, lift: number) {
    const b = this.byRoad.get(ri);
    if (!b) return undefined;
    const s = this.locate(b, x, z)?.s ?? 0;
    return this.terrainAt(b, x, z, s) + lift + crest(b.riseM, s / b.spanM);
  }

  /**
   * The terrain a deck follows `s` metres along b: `base`, eased onto `ground` over the last JOIN_M at each end, so the
   * deck meets the approach ribbon exactly across its whole width, where the cut leaves the ground a few cm off `base`.
   */
  private terrainAt(b: Bridge, x: number, z: number, s: number) {
    const h = this.base.heightAt(x, z);
    const fromEnd = Math.min(s, b.spanM - s);
    if (this.ground === this.base || fromEnd >= JOIN_M) return h;
    const g = this.ground.heightAt(x, z);
    const t = Math.max(0, fromEnd / JOIN_M);
    return g + (h - g) * t * t * (3 - 2 * t);
  }

  /** How far from the centre line people walk on road bridge ri: the walkway's middle. Pedestrians walk paths on their centre line. */
  walkOffsetM(ri: number) {
    const b = this.byRoad.get(ri);
    if (!b) return undefined;
    return b.walkwayM > 0 ? b.carriageM / 2 + b.walkwayM / 2 : undefined;
  }

  /**
   * Pushes `o` out to `r` from every railing it is within `r` of, as BuildingIndex.collide does from walls, so cars,
   * people and cats stop at them; true on a hit. A car (r 1.5) fits between a road bridge's railings but not a
   * footbridge's, so it stops at the end of one.
   */
  collide(o: { x: number; z: number }, r: number) {
    let hit = false;
    const railings = this.railings();
    for (let k = 0; k < this.bridges.length; k++) {
      const b = this.bridges[k];
      if (o.x < b.x0 - r || o.x > b.x1 + r || o.z < b.z0 - r || o.z > b.z1 + r) continue;
      for (const { x0, z0, x1, z1, nx, nz } of railings[k]) {
        const t = segmentParam(o.x, o.z, x0, z0, x1, z1);
        const qx = x0 + (x1 - x0) * t;
        const qz = z0 + (z1 - z0) * t;
        const d = Math.hypot(o.x - qx, o.z - qz);
        if (d >= r) continue;
        // on the railing itself, push towards the deck's middle
        const [ux, uz] = d > 1e-9 ? [(o.x - qx) / d, (o.z - qz) / d] : [-nx, -nz];
        o.x = qx + ux * r;
        o.z = qz + uz * r;
        hit = true;
      }
    }
    return hit;
  }

  /**
   * Each railing as walls for a physics world: a thin outline every RAILING_WALL_M or less along it, from a little below
   * the deck to RAILING_WALL_TOP_M above it at each corner, so the walls follow the deck's crest and leave the channel
   * under the bridge open.
   */
  railingWalls() {
    const walls: { p: number[]; topY: number[]; bottomY: number }[] = [];
    const half = RAILING_WALL_THICK_M / 2;
    for (const lines of this.railings())
      for (const { x0, z0, x1, z1, nx, nz } of lines) {
        const len = Math.hypot(x1 - x0, z1 - z0),
          pieces = Math.max(1, Math.ceil(len / RAILING_WALL_M));
        for (let k = 0; k < pieces; k++) {
          const ax = x0 + ((x1 - x0) * k) / pieces,
            az = z0 + ((z1 - z0) * k) / pieces,
            bx = x0 + ((x1 - x0) * (k + 1)) / pieces,
            bz = z0 + ((z1 - z0) * (k + 1)) / pieces;
          // the deck under each end, read just inside the railing, where the deck surely is
          const deckA = this.deckAt(ax - nx * half * 2, az - nz * half * 2),
            deckB = this.deckAt(bx - nx * half * 2, bz - nz * half * 2);
          if (deckA === null || deckB === null) continue; // no deck to stand it on: better no wall than one at sea level
          walls.push({
            p: [
              ax - nx * half,
              az - nz * half,
              bx - nx * half,
              bz - nz * half,
              bx + nx * half,
              bz + nz * half,
              ax + nx * half,
              az + nz * half,
            ],
            topY: [deckA, deckB, deckB, deckA].map(y => y + RAILING_WALL_TOP_M),
            bottomY: Math.min(deckA, deckB) - RAILING_WALL_FOOT_M,
          });
        }
      }
    return walls;
  }

  /**
   * Each bridge's railings, in the order of `bridges`: a line on each side of each centre-line segment, from
   * RAILING_INSET_M inside the deck's ends, with (nx, nz) pointing out from the deck. Worked out on first use.
   */
  private railings() {
    if (this.railingLines) return this.railingLines;
    this.railingLines = this.bridges.map(b => {
      const lines: RailingLine[] = [];
      // shortcut: each railing runs straight beside its centre-line segment, so a bent bridge would leave gaps at its
      // bends; all six mapped bridges are straight, so mitre them like BridgeMesh if a bent one appears
      for (let i = 1; i < b.p.length; i++) {
        const s0 = Math.max(b.arcs[i - 1], RAILING_INSET_M);
        const s1 = Math.min(b.arcs[i], b.spanM - RAILING_INSET_M);
        if (s1 <= s0) continue;
        const [ax, az] = b.p[i - 1];
        const len = b.arcs[i] - b.arcs[i - 1];
        const tx = (b.p[i][0] - ax) / len;
        const tz = (b.p[i][1] - az) / len;
        for (const side of [-1, 1]) {
          // right of the direction (tx, tz) is (-tz, tx)
          const nx = -tz * side;
          const nz = tx * side;
          lines.push({
            x0: ax + tx * (s0 - b.arcs[i - 1]) + nx * b.railingM,
            z0: az + tz * (s0 - b.arcs[i - 1]) + nz * b.railingM,
            x1: ax + tx * (s1 - b.arcs[i - 1]) + nx * b.railingM,
            z1: az + tz * (s1 - b.arcs[i - 1]) + nz * b.railingM,
            nx,
            nz,
          });
        }
      }
      return lines;
    });
    return this.railingLines;
  }
}
