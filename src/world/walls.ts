// How near the houses are on either side of where you stand: what sound comes back off (the game's sound,
// docs/plans/audio.md). A query over the building index, pure.
import { BUILDING_CELL_M, type BuildingIndex } from './buildings';
import { segmentParam } from './polygon';

/** The nearest building wall to the left and to the right, in metres; Infinity when none is in range. */
export interface WallsBeside {
  leftM: number;
  rightM: number;
}

/**
 * Finds the nearest wall on each side of the line through (x, z) along (forwardX, forwardZ), a unit vector, among
 * the buildings within `rangeM`, and writes the two distances into `out` (given, so nothing is made per call). Left
 * and right are as seen looking along forward, on a map with x east and z south: right is (−forwardZ, forwardX).
 * A building counts once, by the point of its outline nearest to (x, z); standing inside one, its walls count too.
 */
export function wallsBeside(
  buildings: Pick<BuildingIndex, 'footprints' | 'grid'>,
  x: number,
  z: number,
  forwardX: number,
  forwardZ: number,
  rangeM: number,
  out: WallsBeside,
): WallsBeside {
  out.leftM = Number.POSITIVE_INFINITY;
  out.rightM = Number.POSITIVE_INFINITY;
  for (let gx = Math.floor((x - rangeM) / BUILDING_CELL_M); gx <= Math.floor((x + rangeM) / BUILDING_CELL_M); gx++) {
    for (let gz = Math.floor((z - rangeM) / BUILDING_CELL_M); gz <= Math.floor((z + rangeM) / BUILDING_CELL_M); gz++) {
      const cell = buildings.grid.get(gx + ',' + gz);
      if (!cell) continue;
      // a building that spans two cells is met twice, which finds the same nearest point twice
      for (const index of cell) {
        const b = buildings.footprints[index];
        if (x < b.x0 - rangeM || x > b.x1 + rangeM || z < b.z0 - rangeM || z > b.z1 + rangeM) continue;
        const { p } = b;
        let nearestM = rangeM;
        let side = 0;
        for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
          const t = segmentParam(x, z, p[j], p[j + 1], p[i], p[i + 1]);
          const dx = p[j] + (p[i] - p[j]) * t - x;
          const dz = p[j + 1] + (p[i + 1] - p[j + 1]) * t - z;
          const d = Math.hypot(dx, dz);
          if (d >= nearestM) continue;
          nearestM = d;
          side = dx * -forwardZ + dz * forwardX; // how far to the right the point is: negative is left
        }
        if (nearestM >= rangeM) continue;
        if (side >= 0) out.rightM = Math.min(out.rightM, nearestM);
        else out.leftM = Math.min(out.leftM, nearestM);
      }
    }
  }
  return out;
}
