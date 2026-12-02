/**
 * The club's buildings at Hagabanan (#117 section 4.3). Each is one of the six OSM buildings in the club box, matched to a
 * place on the club map by position and footprint. The match is a guess until someone checks it against the drone photo:
 * OSM doesn't name them. Positions are the buildings' centres in world metres (x east, z south).
 */
export interface ClubBuilding {
  name: string;
  /** centre of the building's footprint, from data/vrigstad.json's polygon */
  x: number;
  z: number;
  /** eave height (m) as processed from the OSM data */
  heightM: number;
  /** the club map's number for it, and the way it sits */
  mapNumber: number;
  /** false until someone has checked the match against the site or a top-down view; the drone photo doesn't settle it */
  confirmed: false;
}

/**
 * The depå's gravel, roughly: a box round the club's buildings, from the OSM view and the club map. OSM doesn't map the
 * gravel itself, so this is a first version to tune in play (#117 section 4.3). World metres: [x0, z0, x1, z1].
 */
export const DEPA_GRAVEL = [1325, 340, 1405, 545] as const;

export const CLUB_BUILDINGS: readonly ClubBuilding[] = [
  { name: 'Klubbstuga', x: 1339, z: 409, heightM: 5.5, mapNumber: 1, confirmed: false },
  { name: 'Tvättball', x: 1378, z: 350, heightM: 6.5, mapNumber: 3, confirmed: false },
  { name: 'Raceoffice', x: 1390, z: 511, heightM: 5.5, mapNumber: 4, confirmed: false },
  { name: 'Maskinhall', x: 1388, z: 528, heightM: 5.5, mapNumber: 5, confirmed: false },
];
