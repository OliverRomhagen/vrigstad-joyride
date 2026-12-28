// The signs the landmarks wear, in place of the ones signage.ts plans for the businesses in them. Pure: no three.js.
// They say what the place is, or an invented name: never a real company's.
import type { Heightfield } from './heightfield';
import { landmarkPoint, landmarksByBuilding, massBase, SignWall } from './landmarks';
import { SIGN_DEPTH_M, type Sign } from './signage';

/** `planned` without the signs on the buildings of landmarks that have their own, and with those. */
export function withLandmarkSigns(
  planned: readonly Sign[],
  buildings: Parameters<typeof landmarksByBuilding>[0],
  heightfield: Pick<Heightfield, 'heightAt'>,
): Sign[] {
  const landmarkOf = landmarksByBuilding(buildings),
    signs = planned.filter(s => !landmarkOf.get(s.building)?.signs);
  for (const l of new Set(landmarkOf.values()))
    for (const { text, small = null, look, mass, wall, s, y, w, h, out = 0 } of l.signs ?? []) {
      const m = l.masses[mass],
        o = out + SIGN_DEPTH_M,
        [u, v, nu, nv] = {
          [SignWall.NORTH]: [s, m.v0 - o, 0, -1],
          [SignWall.SOUTH]: [s, m.v1 + o, 0, 1],
          [SignWall.WEST]: [m.u0 - o, s, -1, 0],
          [SignWall.EAST]: [m.u1 + o, s, 1, 0],
        }[wall],
        c = Math.cos(l.angle),
        n = Math.sin(l.angle);
      signs.push({
        poi: -1,
        building: -1,
        text,
        small,
        look,
        ...landmarkPoint(l, u, v),
        y: massBase(l, m, heightfield) + y,
        nx: nu * c - nv * n,
        nz: nu * n + nv * c,
        w,
        h,
      });
    }
  return signs;
}
