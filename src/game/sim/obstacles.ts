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
} as const;
export type ObstacleKind = (typeof ObstacleKind)[keyof typeof ObstacleKind];

/** each kind's half length along its own x, half depth along its own z, and height (m) */
export const OBSTACLE_SIZE: Record<ObstacleKind, { hx: number; hz: number; topM: number }> = {
  // a big square bale, 2.4 × 1.2 × 0.9 m: as the farms round Vrigstad stack them
  [ObstacleKind.BALE]: { hx: 1.2, hz: 0.6, topM: 0.9 },
  [ObstacleKind.WALL]: { hx: 1.5, hz: 0.06, topM: 1.9 },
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

  add(kind: ObstacleKind, x: number, z: number, yaw: number): Obstacle {
    const o: Obstacle = { kind, x, z, yaw, ...OBSTACLE_SIZE[kind] };
    this.list.push(o);
    this.changes++;
    return o;
  }

  clear() {
    if (!this.list.length) return;
    this.list.length = 0;
    this.changes++;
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
