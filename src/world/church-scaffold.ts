// The scaffold up the church tower's west face: a railed platform of planks just under the eaves, looking west over
// the churchyard to the inn, and a ladder up to it from the churchyard. The gun club's marksman lies there in the
// prickskytt mode (game/sniper.ts); it stands there whether or not anyone plays it. Plain data in the church's frame
// (CHURCH: u east, v south), placed once, in the diving tower's shape (diving-tower.ts): a floor you stand on as on a
// roof, railings that stop you, and a ladder the loop climbs. Pure: no three.js.

import type { Ladder } from './diving-tower';
import type { Heightfield } from './heightfield';
import { CHURCH, landmarkPoint, massBase } from './landmarks';

/**
 * The platform in the church's frame (m): out from the tower's west wall (u 6.6) to u0, along it between v0 and v1,
 * north of the nave's roof (which starts at v -39.2), and `aboveM` over the tower's base, a man's height under its
 * eaves (23.4 m), so you stand on it with your head under them. The ladder comes up through the north rail's gap.
 */
export const CHURCH_SCAFFOLD = {
  u0: 4.3,
  u1: 6.55,
  v0: -45.5,
  v1: -39.6,
  aboveM: 19.5,
  ladder: { u: 5.45, halfW: 0.3, runM: 0.5 },
} as const;

/** how high its railings stand over the planks (m): chest high, so you shoot over them standing and hide crouched */
export const SCAFFOLD_RAIL_M = 1.1;
/** how far a railing's keep-out reaches out past the planks' edge (m) */
const RAIL_REACH_M = 0.4;
/** how far under the planks a railing still stops you (m): climbing out over the edge from the ladder */
const RAIL_UNDER_M = 0.35;
/** how far round the platform its queries look at all (m) */
const NEAR_M = 3;
/** how far from the ladder's line its landings are (m), as the diving tower's */
const LANDING_M = 0.45;

interface Strip {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

const S = CHURCH_SCAFFOLD,
  gap0 = S.ladder.u - S.ladder.halfW,
  gap1 = S.ladder.u + S.ladder.halfW;
/** the railings' keep-out: the west side, the south end, and the north end either side of the ladder's gap */
const RAILS: readonly Strip[] = [
  { u0: S.u0 - RAIL_REACH_M, u1: S.u0, v0: S.v0 - RAIL_REACH_M, v1: S.v1 + RAIL_REACH_M },
  { u0: S.u0 - RAIL_REACH_M, u1: S.u1, v0: S.v1, v1: S.v1 + RAIL_REACH_M },
  { u0: S.u0 - RAIL_REACH_M, u1: gap0, v0: S.v0 - RAIL_REACH_M, v1: S.v0 },
  { u0: gap1, u1: S.u1, v0: S.v0 - RAIL_REACH_M, v1: S.v0 },
];

const inside = (r: Strip, u: number, v: number) => u >= r.u0 && u <= r.u1 && v >= r.v0 && v <= r.v1;

/** The scaffold, placed: its floor's height, its railings and its ladder. Each query returns at once away from it. */
export class ChurchScaffold {
  /** its planks' top (world m) */
  readonly floorY: number;
  /** its one ladder, from the churchyard up to the planks */
  readonly ladders: readonly Ladder[];
  private readonly cos = Math.cos(CHURCH.angle);
  private readonly sin = Math.sin(CHURCH.angle);
  private readonly x0: number;
  private readonly x1: number;
  private readonly z0: number;
  private readonly z1: number;

  constructor(heightfield: Pick<Heightfield, 'heightAt'>) {
    this.floorY = massBase(CHURCH, CHURCH.masses.tower, heightfield) + S.aboveM;
    const corners = [
      landmarkPoint(CHURCH, S.u0 - RAIL_REACH_M, S.v0 - S.ladder.runM - LANDING_M),
      landmarkPoint(CHURCH, S.u1, S.v1 + RAIL_REACH_M),
      landmarkPoint(CHURCH, S.u0 - RAIL_REACH_M, S.v1 + RAIL_REACH_M),
      landmarkPoint(CHURCH, S.u1, S.v0 - S.ladder.runM - LANDING_M),
    ];
    this.x0 = Math.min(...corners.map(c => c.x));
    this.x1 = Math.max(...corners.map(c => c.x));
    this.z0 = Math.min(...corners.map(c => c.z));
    this.z1 = Math.max(...corners.map(c => c.z));
    this.ladders = [this.ladder(heightfield)];
  }

  /** Within its box and NEAR_M round it: where its floor and its railings can matter. */
  near(x: number, z: number) {
    return x > this.x0 - NEAR_M && x < this.x1 + NEAR_M && z > this.z0 - NEAR_M && z < this.z1 + NEAR_M;
  }

  /** The planks' height over (x, z), or -Infinity off them. */
  topAt(x: number, z: number) {
    if (x < this.x0 || x > this.x1 || z < this.z0 || z > this.z1) return -Infinity;
    const u = this.u(x, z),
      v = this.v(x, z);
    return u >= S.u0 && u <= S.u1 && v >= S.v0 && v <= S.v1 ? this.floorY : -Infinity;
  }

  /**
   * Keeps `o`, just moved from (x0, z0) with its feet at `feetY` (world m), out of the railings while its feet are
   * level with them, as DivingTower.keepOff does: it slides along the rail it meets, else goes back. True when stopped.
   */
  keepOff(o: { x: number; z: number }, x0: number, z0: number, feetY: number) {
    if (o.x < this.x0 - RAIL_REACH_M || o.x > this.x1 + RAIL_REACH_M) return false;
    if (o.z < this.z0 - RAIL_REACH_M || o.z > this.z1 + RAIL_REACH_M) return false;
    const y = feetY - this.floorY;
    if (y < -RAIL_UNDER_M || y >= SCAFFOLD_RAIL_M) return false;
    const u = this.u(o.x, o.z),
      v = this.v(o.x, o.z);
    if (!this.blocks(u, v)) return false;
    const u0 = this.u(x0, z0),
      v0 = this.v(x0, z0);
    if (this.blocks(u0, v0)) return false; // already inside, as after letting go of the ladder: let out
    if (!this.blocks(u, v0)) this.place(o, u, v0);
    else if (!this.blocks(u0, v)) this.place(o, u0, v);
    else {
      o.x = x0;
      o.z = z0;
    }
    return true;
  }

  /**
   * Whether the planks stand between a camera at (ax, ay, az) and a point on you at (bx, by, bz): the picture sees
   * through them then, as through the diving tower’s. Checked where the line crosses the planks’ height: they are flat.
   */
  hides(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    if (Math.max(ax, bx) < this.x0 || Math.min(ax, bx) > this.x1) return false;
    if (Math.max(az, bz) < this.z0 || Math.min(az, bz) > this.z1) return false;
    if ((ay - this.floorY) * (by - this.floorY) > 0) return false; // both above the planks, or both under
    const t = (this.floorY - ay) / (by - ay);
    return this.topAt(ax + (bx - ax) * t, az + (bz - az) * t) > -Infinity;
  }

  private u(x: number, z: number) {
    return (x - CHURCH.x) * this.cos + (z - CHURCH.z) * this.sin;
  }

  private v(x: number, z: number) {
    return (z - CHURCH.z) * this.cos - (x - CHURCH.x) * this.sin;
  }

  private place(o: { x: number; z: number }, u: number, v: number) {
    o.x = CHURCH.x + u * this.cos - v * this.sin;
    o.z = CHURCH.z + u * this.sin + v * this.cos;
  }

  private blocks(u: number, v: number) {
    for (const r of RAILS) if (inside(r, u, v)) return true;
    return false;
  }

  // up the north end, nearly upright, facing south (+v) as you climb
  private ladder(heightfield: Pick<Heightfield, 'heightAt'>): Ladder {
    const { u, halfW, runM } = S.ladder,
      foot = landmarkPoint(CHURCH, u, S.v0 - runM),
      y = heightfield.heightAt(foot.x, foot.z),
      fx = -this.sin,
      fz = this.cos;
    return {
      ...foot,
      y,
      rise: this.floorY - y,
      run: runM,
      fx,
      fz,
      halfW,
      landings: [
        { ...landmarkPoint(CHURCH, u, S.v0 - runM - LANDING_M), t: 0, wx: -fx, wz: -fz },
        { ...landmarkPoint(CHURCH, u, S.v0 + LANDING_M), t: this.floorY - y, wx: fx, wz: fz },
      ],
    };
  }
}
