// What kind of building each one is, as far as its doors need it (#1341): OSM tags nearly every building just
// building=yes, so its size, its neighbours and the land it stands on are all there is to go on. The first few steps of
// #225's classification (§4.2, §4.3), with its thresholds: that takes this file's place when it lands.
import { BuildingKind, LandUse, type WorldData } from './data';
import { pointInPolygon, polygonArea, polygonBounds, segmentDistance, vertexCentre } from './polygon';

export const BuildingFamily = {
  /** a home, a shop, an apartment block or a landmark: everything the rules below don't pick out */
  HOUSE: 'house',
  /** a home on a farm */
  FARMHOUSE: 'farmhouse',
  /** a garage or a shed */
  OUTBUILDING: 'outbuilding',
  BARN: 'barn',
  /** a factory or a workshop on industrial land */
  INDUSTRIAL: 'industrial',
} as const;
export type BuildingFamily = (typeof BuildingFamily)[keyof typeof BuildingFamily];

/** Whether a building of this family is a home, with a front door; one the map doesn't have (undefined) is. */
export const isHome = (family: BuildingFamily | undefined) =>
  family === undefined || family === BuildingFamily.HOUSE || family === BuildingFamily.FARMHOUSE;

/** under this it is an outbuilding wherever it stands; up to the next, one when it stands by a building twice its size (m²) */
const HUT_MAX_M2 = 30,
  OUTBUILDING_MAX_M2 = 60;
/** how near that main building stands, middle to middle (m), and how many times bigger it is */
const MAIN_NEIGHBOUR_M = 25,
  MAIN_NEIGHBOUR_RATIO = 2;
/** a farm building stands this near farmland (m), or this far from Torget with few buildings around it, but never this near homes' land */
const FARMLAND_NEAR_M = 150,
  FAR_FROM_TORGET_M = 600, // #225 says 400, which takes in the care homes and blocks west of the village
  FARM_CLUSTER_M = 60,
  FARM_NEIGHBOURS_MAX = 5,
  RESIDENTIAL_NEAR_M = 40;
/** a farmhouse is this big (m²); of a farm's other buildings, those from BARN_MIN_M2 are barns, those under the farmhouse's size outbuildings */
const FARMHOUSE_MIN_M2 = 80,
  FARMHOUSE_USUAL_M2 = 140,
  FARMHOUSE_MAX_M2 = 250,
  BARN_MIN_M2 = 120;

interface Site {
  area: number;
  x: number;
  z: number;
}

/** Whether (x, z) is in the area `p` or within `reachM` of its edge. */
function isNearArea(p: number[], x: number, z: number, reachM: number) {
  if (pointInPolygon(p, x, z)) return true;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (segmentDistance(x, z, p[j], p[j + 1], p[i], p[i + 1]) <= reachM) return true;
  return false;
}

/**
 * Each building's family, by its index in `data.b`. A building with a shop or another place mapped in it is a house,
 * unless it stands on industrial land. Of a farm's buildings the one a farmhouse's size nearest a home's usual size is
 * the house. When in doubt it is a house, which looks as it always has.
 */
export function buildingFamilies(data: Pick<WorldData, 'b' | 'l' | 'labels' | 'poi'>): BuildingFamily[] {
  const sites: Site[] = data.b.map(b => ({ area: polygonArea(b.p), ...vertexCentre(b.p) }));
  const torget = data.labels.find(l => l.t === 'Torget');
  const places = new Set((data.poi ?? []).map(p => p.b));
  const land = data.l.map(({ k, p }) => ({ k, p, ...polygonBounds(p) }));
  const nearLand = (kind: LandUse, { x, z }: Site, r: number) =>
    land.some(
      l => l.k === kind && x >= l.x0 - r && x <= l.x1 + r && z >= l.z0 - r && z <= l.z1 + r && isNearArea(l.p, x, z, r),
    );
  /** how far a building's size is from a farmhouse's usual one (m²); infinite outside a farmhouse's range */
  const offFarmhouse = ({ area }: Site) =>
    area >= FARMHOUSE_MIN_M2 && area <= FARMHOUSE_MAX_M2 ? Math.abs(area - FARMHOUSE_USUAL_M2) : Infinity;

  return data.b.map((b, i) => {
    if (b.k !== BuildingKind.OTHER) return BuildingFamily.HOUSE;
    const s = sites[i];
    const around = sites.filter((o, j) => j !== i && (o.x - s.x) ** 2 + (o.z - s.z) ** 2 <= FARM_CLUSTER_M ** 2);
    const hasMain = around.some(
      o => o.area >= MAIN_NEIGHBOUR_RATIO * s.area && Math.hypot(o.x - s.x, o.z - s.z) <= MAIN_NEIGHBOUR_M,
    );
    const isIndustrial = nearLand(LandUse.INDUSTRIAL, s, 0);
    if (places.has(i) && !isIndustrial) return BuildingFamily.HOUSE;
    if (s.area < HUT_MAX_M2 || (s.area < OUTBUILDING_MAX_M2 && hasMain)) return BuildingFamily.OUTBUILDING;
    if (isIndustrial) return BuildingFamily.INDUSTRIAL;
    const isFar = !!torget && Math.hypot(s.x - torget.x, s.z - torget.z) > FAR_FROM_TORGET_M;
    const isRural =
      !nearLand(LandUse.RESIDENTIAL, s, RESIDENTIAL_NEAR_M) &&
      ((isFar && around.length <= FARM_NEIGHBOURS_MAX) || nearLand(LandUse.FARMLAND, s, FARMLAND_NEAR_M));
    const isFarmhouse = offFarmhouse(s) < Infinity && around.every(o => offFarmhouse(o) >= offFarmhouse(s));
    if (!isRural) return BuildingFamily.HOUSE;
    if (isFarmhouse) return BuildingFamily.FARMHOUSE;
    if (s.area >= BARN_MIN_M2) return BuildingFamily.BARN;
    return s.area < FARMHOUSE_MIN_M2 ? BuildingFamily.OUTBUILDING : BuildingFamily.FARMHOUSE;
  });
}
