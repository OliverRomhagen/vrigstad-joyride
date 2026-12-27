import { BUILDING_CELL_M, type BuildingIndex, forEachBuilding, nearestOnOutline, type PointXZ } from './buildings';
import type { Building, WorldData } from './data';
import type { Heightfield } from './heightfield';
import { pointInPolygon } from './polygon';

/** feet this little under a roof's edge still count as over it: a rounding error, or the last step of a landing (m) */
const OVER_M = 0.05;
/**
 * over a roof, feet this far under it still stand on it (m): a step up a pitch (0.7 m a metre), or the ground falling away
 * under a flat roof. The player walks up it and hop() pulls you onto it from the air, so its walls let you pass.
 */
export const ROOF_STEP_M = 0.3;

/** The edge of a roof nearest a point beside its building (Roofs.edgeNear). */
export interface RoofEdge {
  /** the point on the wall's foot nearest yours */
  x: number;
  z: number;
  /** unit vector from your point towards the wall, into the building */
  nx: number;
  nz: number;
  /** how high the roof's edge is there, in the terrain's heights (m) */
  y: number;
  /** how far your point is from it (m) */
  d: number;
}

const _v: PointXZ = { x: 0, z: 0 },
  _q = { x: 0, z: 0 };

/**
 * The buildings' roofs as something to stand on (#1526): how high the roof over a point is, the edge to pull yourself up by,
 * and which walls are under your feet, so you walk over them. Heights are the terrain's, as the building meshes are drawn
 * (forEachBuilding), so you stand on the roof you see. Only the buildings in `data` have roofs: the footprints added after
 * them (the kiosk) and those that stopped colliding (Skroten's workshop) have none, until `setRoof` gives one its roof, as
 * the builder's preview does for a house it moves, reshapes or adds.
 */
export class Roofs {
  /** each building's roof height at a point inside it, by its index in `data.b`, which is its footprint's in `index` */
  private readonly heightAt: ((v: PointXZ) => number)[] = [];
  private feet = -Infinity;

  constructor(
    data: WorldData,
    private readonly heightfield: Pick<Heightfield, 'heightAt'>,
    private readonly index: Pick<BuildingIndex, 'footprints' | 'grid'>,
  ) {
    forEachBuilding(data, heightfield, ({ yAt }) => {
      this.heightAt.push(yAt);
    });
  }

  /** Gives the footprint at `index` the roof of `building`: one the builder moved, reshaped or added (#779). */
  setRoof(index: number, building: Building) {
    forEachBuilding({ b: [building] }, this.heightfield, ({ yAt }) => {
      this.heightAt[index] = yAt;
    });
  }

  /** Gives the footprint at `index` a roof of its own shape: a landmark's (landmarks.ts), built of several masses. */
  setHeight(index: number, heightAt: (v: PointXZ) => number) {
    this.heightAt[index] = heightAt;
  }

  /** The highest roof over (x, z), in the terrain's heights (m); -Infinity where no roof is. */
  topAt(x: number, z: number) {
    const cell = this.index.grid.get(Math.floor(x / BUILDING_CELL_M) + ',' + Math.floor(z / BUILDING_CELL_M));
    let top = -Infinity;
    if (cell)
      for (const i of cell) {
        const roof = this.heightAt[i],
          f = this.index.footprints[i]!;
        if (!roof || x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1 || !pointInPolygon(f.p, x, z)) continue;
        _v.x = x;
        _v.z = z;
        top = Math.max(top, roof(_v));
      }
    return top;
  }

  /**
   * The roof edge nearest (x, z) within `reach` (m), from outside its building, written to `out`: the wall you'd pull
   * yourself up by. Null when no roofed wall is that near, or (x, z) is over a roof.
   */
  edgeNear(x: number, z: number, reach: number, out: RoofEdge): RoofEdge | null {
    let found = false;
    out.d = reach;
    for (let gx = Math.floor((x - reach) / BUILDING_CELL_M); gx <= Math.floor((x + reach) / BUILDING_CELL_M); gx++)
      for (let gz = Math.floor((z - reach) / BUILDING_CELL_M); gz <= Math.floor((z + reach) / BUILDING_CELL_M); gz++) {
        const cell = this.index.grid.get(gx + ',' + gz);
        if (!cell) continue;
        for (const i of cell) {
          const roof = this.heightAt[i],
            f = this.index.footprints[i]!;
          if (!roof || x < f.x0 - reach || x > f.x1 + reach || z < f.z0 - reach || z > f.z1 + reach) continue;
          if (pointInPolygon(f.p, x, z)) return null;
          const d = nearestOnOutline(f.p, x, z, _q);
          if (d >= out.d) continue;
          _v.x = _q.x;
          _v.z = _q.z;
          found = true;
          out.x = _q.x;
          out.z = _q.z;
          out.d = d;
          out.nx = d > 1e-6 ? (_q.x - x) / d : 0;
          out.nz = d > 1e-6 ? (_q.z - z) / d : 0;
          out.y = roof(_v);
        }
      }
    return found ? out : null;
  }

  /**
   * For BuildingIndex.collide: which walls feet at `feet` (m, the terrain's heights) pass over, rather than walk into. A
   * wall is under you when your feet are up at its roof: over the roof at your own spot when you stand inside the outline,
   * at the roof's edge nearest you when you're beside it, or up to ROOF_STEP_M below that edge when you already stand
   * on another roof (within ROOF_STEP_M of it, not in the air above it), so you walk up onto a joined neighbour's a step higher, as the player steps up onto it. From the
   * ground or the air beside a house, only feet up at the edge pass. Returns the one test, so a frame makes no new function.
   */
  under(feet: number) {
    this.feet = feet;
    return this.isUnder;
  }

  private readonly isUnder = (i: number, o: PointXZ, q: PointXZ, inside: boolean) => {
    const roof = this.heightAt[i];
    if (!roof) return false;
    if (inside) return this.feet >= roof(o) - ROOF_STEP_M;
    const edge = roof(q);
    if (this.feet >= edge - OVER_M) return true;
    if (this.feet < edge - ROOF_STEP_M) return false;
    const below = this.topAt(o.x, o.z); // the roof you stand over, if any: -Infinity on the ground or in the air beside a house
    return below > -Infinity && this.feet >= below - ROOF_STEP_M && this.feet <= below + ROOF_STEP_M; // on that roof, not in the air above it
  };
}
