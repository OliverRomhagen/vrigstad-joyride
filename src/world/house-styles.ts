import { BuildingFamily } from './building-families';
import { type BuildingShape, TIMBER_MAX_M2 } from './buildings';
import { RoadClass, type WorldData } from './data';
import type { FurnitureInput } from './furniture/placer';
import { pointInPolygon, segmentDistance } from './polygon';
import { hash01 } from './random';

/** What age and kind of house one is, which the canopy over its door follows (#1651). */
export const HouseStyle = {
  /** an old village villa, with a porch */
  TRADITIONAL: 'traditional',
  /** a later villa, or a block of flats */
  SUBURBAN: 'suburban',
  /** a farm's house */
  RURAL: 'rural',
  /** a house on a street in the middle of the village */
  CENTRE: 'centre',
} as const;
export type HouseStyle = (typeof HouseStyle)[keyof typeof HouseStyle];

/** the centre: this near Torget, and this near a street (m) */
const CENTRE_M = 250,
  CENTRE_STREET_M = 25;
/** the share of traditional houses at Torget; it falls to none this much further out (m), but stays within the least and the most */
const TRADITIONAL_AT_TORGET = 0.75,
  TRADITIONAL_FALLS_OVER_M = 1200,
  TRADITIONAL_LEAST = 0.15,
  TRADITIONAL_MOST = 0.85;
/** a neighbourhood was built at one time, so its share differs from the next one's by up to this, half of it each way */
const NEIGHBOURHOOD_SPREAD = 0.4;
/** outside the mapped land, a neighbourhood is a square this wide (m) */
const NEIGHBOURHOOD_CELL_M = 300;

/** Says a house's style by its shape and its index in `families` (buildingFamilies), from where it stands: #225 §4.3's rule for a house's era. */
export function houseStyles(
  data: Pick<WorldData, 'l' | 'labels'>,
  roads: Pick<FurnitureInput['roads'], 'lines' | 'forEachSegmentNear'>,
  families: readonly BuildingFamily[],
) {
  const torget = data.labels.find(l => l.t === 'Torget') ?? { x: 0, z: 0 };
  return ({ centre: { x, z }, area }: Pick<BuildingShape, 'centre' | 'area'>, index: number): HouseStyle => {
    if (families[index] === BuildingFamily.FARMHOUSE) return HouseStyle.RURAL;
    const torgetM = Math.hypot(x - torget.x, z - torget.z);
    let byStreet = false;
    roads.forEachSegmentNear(x, z, CENTRE_STREET_M, (ax, az, bx, bz, ri) => {
      byStreet ||= roads.lines[ri].c <= RoadClass.STREET && segmentDistance(x, z, ax, az, bx, bz) <= CENTRE_STREET_M;
    });
    if (torgetM < CENTRE_M && byStreet) return HouseStyle.CENTRE;
    if (area > TIMBER_MAX_M2) return HouseStyle.SUBURBAN;
    const land = data.l.find(l => pointInPolygon(l.p, x, z)),
      [kx, kz, size] = land ? [land.p[0], land.p[1], 1] : [x, z, NEIGHBOURHOOD_CELL_M],
      neighbourhood = hash01('neighbourhood', Math.round(kx / size), Math.round(kz / size)),
      share = TRADITIONAL_AT_TORGET - torgetM / TRADITIONAL_FALLS_OVER_M + (neighbourhood - 0.5) * NEIGHBOURHOOD_SPREAD;
    return hash01('house-style', Math.round(x), Math.round(z)) <
      Math.min(TRADITIONAL_MOST, Math.max(TRADITIONAL_LEAST, share))
      ? HouseStyle.TRADITIONAL
      : HouseStyle.SUBURBAN;
  };
}

/** A house's style by its shape and index (houseStyles), which the caller works out once and passes to the meshes and the signs. */
export type HouseStyleAt = ReturnType<typeof houseStyles>;
