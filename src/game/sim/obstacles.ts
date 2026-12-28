// Obstacles placed while you play: the arena's straw bales and plank walls, boxes turned any way on the ground. One list,
// which BuildingIndex asks as a barrier (addBarrier), so you, the crowd, cars and the shots' probes are pushed out of
// them as out of a house; the arena gives each a box in the physics world too, for the shots it casts, and plans its
// fighters' paths round them (nav-grid.ts). Plain data and rules: no three.js, no DOM.

/** What an obstacle is: each kind has its size (OBSTACLE_SIZE) and its look (render/arena-obstacles.ts). */
export const ObstacleKind = {
  /** a big square straw bale on its side: low cover, to crouch behind later and shoot over */
  BALE: 'bale',
  /** a plank wall on two posts, taller than a man: full cover */
  WALL: 'wall',
  /**
   * the gun club's trestle table behind the arena's start, with what it lends lying on it: a fixture of the grounds the
   * arena puts there itself, never spawned (arena.ts ARENA_RACK; render/arena-rack.ts draws it)
   */
  RACK: 'rack',
} as const;
export type ObstacleKind = (typeof ObstacleKind)[keyof typeof ObstacleKind];

/** each kind's half length along its own x, half depth along its own z, and height (m) */
export const OBSTACLE_SIZE: Record<ObstacleKind, { hx: number; hz: number; topM: number }> = {
  // a big square bale, 2.4 × 1.2 × 0.9 m: as the farms round Vrigstad stack them
  [ObstacleKind.BALE]: { hx: 1.2, hz: 0.6, topM: 0.9 },
  [ObstacleKind.WALL]: { hx: 1.5, hz: 0.06, topM: 1.9 },
  // ten places 0.7 m apart, and 0.7 m past the end ones, room for the shovel lying flat: 7.7 × 0.56 m, at table height
  [ObstacleKind.RACK]: { hx: 3.85, hz: 0.28, topM: 0.8 },
};

/** One obstacle: plain data, so it can be copied, saved in a macro's words and compared in tests. */
export interface Obstacle {
  readonly kind: ObstacleKind;
  /** the middle of its foot (world, m) */
  readonly x: number;
  readonly z: number;
  /** its turn about the vertical (rad): its own x axis runs towards (cos yaw, sin yaw) in world x and z */
  readonly yaw: number;
  readonly hx: number;
  readonly hz: number;
  readonly topM: number;
  /** the ground's height under its middle, which it stands on (world, m) */
  readonly baseY: number;
}

/** The obstacles in play, and pushing a circle out of them. */
export class Obstacles {
  private readonly list: Obstacle[] = [];
  private changes = 0;

  /** every obstacle, in the order placed */
  get items(): readonly Obstacle[] {
    return this.list;
  }

  /** goes up by one on every change, so what is built from the list (a path grid, the meshes) knows to build again */
  get version() {
    return this.changes;
  }

  add(kind: ObstacleKind, x: number, z: number, yaw: number, baseY = 0): Obstacle {
    const o: Obstacle = { kind, x, z, yaw, ...OBSTACLE_SIZE[kind], baseY };
    this.list.push(o);
    this.changes++;
    return o;
  }

  clear() {
    if (!this.list.length) return;
    this.list.length = 0;
    this.changes++;
  }

  /**
   * Whether the straight line from (x0, y0, z0) to (x1, y1, z1) passes through an obstacle: whether someone at one end
   * sees the other over the bales and past the walls.
   */
  blocksLine(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
    for (const b of this.list) {
      const c = Math.cos(b.yaw),
        s = Math.sin(b.yaw);
      // into the box's own frame, where it spans -hx..hx, baseY..baseY + topM and -hz..hz: the slabs' overlap along the line
      const u0 = (x0 - b.x) * c + (z0 - b.z) * s,
        v0 = -(x0 - b.x) * s + (z0 - b.z) * c,
        u1 = (x1 - b.x) * c + (z1 - b.z) * s,
        v1 = -(x1 - b.x) * s + (z1 - b.z) * c;
      _span.t0 = 0;
      _span.t1 = 1;
      if (
        clip(_span, u0, u1 - u0, -b.hx, b.hx) &&
        clip(_span, y0, y1 - y0, b.baseY, b.baseY + b.topM) &&
        clip(_span, v0, v1 - v0, -b.hz, b.hz)
      )
        return true;
    }
    return false;
  }

  /** Pushes the circle `o` (radius r, m) out of every obstacle it overlaps, as BuildingIndex's barriers do. True on contact. */
  collide(o: { x: number; z: number }, r: number): boolean {
    let hit = false;
    for (const b of this.list) {
      const dx = o.x - b.x,
        dz = o.z - b.z,
        reach = Math.max(b.hx, b.hz) * Math.SQRT2 + r;
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue; // far off: most calls, from all over the village
      const c = Math.cos(b.yaw),
        s = Math.sin(b.yaw);
      let u = dx * c + dz * s,
        v = -dx * s + dz * c;
      const cu = Math.max(-b.hx, Math.min(b.hx, u)),
        cv = Math.max(-b.hz, Math.min(b.hz, v)),
        du = u - cu,
        dv = v - cv,
        d2 = du * du + dv * dv;
      if (d2 >= r * r) continue;
      if (d2 > 1e-12) {
        const d = Math.sqrt(d2);
        u = cu + (du / d) * r;
        v = cv + (dv / d) * r;
      } else if (b.hx - Math.abs(u) < b.hz - Math.abs(v))
        u = (u < 0 ? -1 : 1) * (b.hx + r); // inside: out the nearest side
      else v = (v < 0 ? -1 : 1) * (b.hz + r);
      o.x = b.x + u * c - v * s;
      o.z = b.z + u * s + v * c;
      hit = true;
    }
    return hit;
  }
}

// the share of a line still inside every slab clipped so far, from t0 to t1 (blocksLine), reused: it runs every step
const _span = { t0: 0, t1: 1 };

/** Narrows `span` to where the line a + d·t lies within lo..hi; false once nothing of it is left. */
function clip(span: { t0: number; t1: number }, a: number, d: number, lo: number, hi: number): boolean {
  if (Math.abs(d) < 1e-12) return a >= lo && a <= hi; // alongside the slab: all of it inside, or none
  const ta = (lo - a) / d,
    tb = (hi - a) / d;
  span.t0 = Math.max(span.t0, Math.min(ta, tb));
  span.t1 = Math.min(span.t1, Math.max(ta, tb));
  return span.t0 <= span.t1;
}
