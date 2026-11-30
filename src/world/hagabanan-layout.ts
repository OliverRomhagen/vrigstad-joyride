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
}

export const CLUB_BUILDINGS: readonly ClubBuilding[] = [
  { name: 'Klubbstuga', x: 1339, z: 409, heightM: 5.5, mapNumber: 1 },
  { name: 'Tvättball', x: 1378, z: 350, heightM: 6.5, mapNumber: 3 },
  { name: 'Raceoffice', x: 1390, z: 511, heightM: 5.5, mapNumber: 4 },
  { name: 'Maskinhall', x: 1388, z: 528, heightM: 5.5, mapNumber: 5 },
];
