// The shape of data/vrigstad.json, written by tools/process.py. Coordinates are metres, x east and z south;
// polylines and polygons are flat [x, z, x, z, ...] arrays.

export interface Building {
  p: number[];
  /** wall height above the highest ground under the footprint (m) */
  h: number;
  k: BuildingKind;
  /** ridge of a pitched roof over the bounding rectangle: [ax, az, bx, bz, half width] */
  g?: [number, number, number, number, number];
  /** spire height above the walls (m) */
  s?: number;
  /** a builder edit's wall colour (edits.ts); never in the data file */
  colour?: string;
}

/** Which way vehicles drive a one-way road: oneway=* or junction=roundabout. The value is the step from vertex to vertex. */
export const OneWay = { FORWARD: 1, BACKWARD: -1 } as const;
export type OneWay = (typeof OneWay)[keyof typeof OneWay];

export interface Road {
  c: RoadClass;
  /** street name, '' when unnamed */
  n: string;
  p: number[];
  /** OSM way id (absent only in hand-made test fixtures) */
  i?: number;
  /** piece number when clipping at the world edge split the way, so `i:j` is unique */
  j?: number;
  /** service=* or footway=* subtype */
  s?: RoadUse;
  /** surface=* */
  sf?: Surface;
  /** width=* (m), when mapped */
  w?: number;
  /** sidewalk on the [left, right] of the way's own direction (OSM left and right, never driving direction) */
  sw?: [SideState, SideState];
  /** sidewalk widths [left, right] (m), 0 when not mapped */
  sww?: [number, number];
  /** sidewalk surfaces [left, right], 0 when not mapped */
  ssf?: [Surface, Surface];
  /** street parking [left, right]: where the parked cars stand */
  pk?: [StreetParking, StreetParking];
  /** street parking orientation [left, right] */
  po?: [ParkingOrientation, ParkingOrientation];
  /** lit=yes (1) or lit=no (2); absent when not mapped */
  lt?: 1 | 2;
  /** one-way for vehicles; absent when they drive both ways */
  ow?: OneWay;
  /** bridge=* other than no: the road crosses on a bridge (#238) */
  br?: BridgeTags;
  /** it runs over ground laid for a square (torget-ground.ts), so no ribbon or verge is drawn along it */
  laid?: true;
}

export interface BridgeTags {
  /** layer=*: confirms grade separation, never an elevation */
  l?: number;
  /** bicycle=designated: a cycle bridge, with a wider deck and a higher railing */
  cy?: 1;
}

/** amenity=parking on the ground; underground, multi-storey and rooftop parking are dropped by tools/process.py */
export interface ParkingArea {
  /** OSM id of the way or relation */
  i: number;
  /** outer ring */
  p: number[];
  /** inner rings */
  h?: number[][];
  sf?: Surface;
  k: ParkingKind;
  /** capacity=* */
  cap?: number;
  /** a petrol station's forecourt or the ground laid round a landmark, added by petrol-stations.ts, landmarks.ts and torget-ground.ts: paved as a car park, with no stalls */
  forecourt?: true;
}

/** amenity=parking_space mapped as a polygon */
export interface ParkingSpace {
  i: number;
  p: number[];
}

/** a crossing node; `r` and `v` are the road index and vertex it sits on, absent when it is on no carriageway */
export interface Crossing {
  i: number;
  x: number;
  z: number;
  k: CrossingKind;
  kb?: Kerb;
  r?: number;
  v?: number;
}

/** a kerb=* or barrier=kerb node that is not a crossing */
export interface KerbPoint {
  i: number;
  x: number;
  z: number;
  kb: Kerb;
}

/** a mapped street lamp, bench, waste basket, bus stop (#144) or street cabinet (#305); way-mapped ones are their middle */
export interface FurniturePoint {
  /** OSM id: nodes and ways number separately, so it is unique only with `e` */
  i: number;
  /** the OSM element: 'w' for a way, left out for a node */
  e?: 'w';
  k: FurnitureCode;
  x: number;
  z: number;
  /** a bench's direction=*: the way a seated person faces, degrees clockwise from north */
  d?: number;
}
export interface Waterway {
  k: WaterwayKind;
  p: number[];
}

export interface LandArea {
  k: LandUse;
  p: number[];
  /** a pitch's sport, when it is one and mapped (LandUse.PITCH only); codes as tools/process.py assigns them */
  sp?: PitchSport;
  /** a pitch's surface, when it is one and mapped (LandUse.PITCH only); codes as tools/process.py assigns them */
  sf?: PitchSurface;
}

export interface Label {
  t: string;
  x: number;
  z: number;
  /** 'p' a place, 'w' water */
  k: string;
}

/**
 * Torget's label, where the village's centre is, or undefined in a world without one. Then nothing is near the centre:
 * what needs Torget is left out, and what goes by the distance to it counts as far away.
 */
export const torgetLabel = ({ labels }: Pick<WorldData, 'labels'>): Label | undefined =>
  labels.find(l => l.t === 'Torget');

/** How far (x, z) is from Torget (m): Infinity in a world without it. */
export function torgetDistance(data: Pick<WorldData, 'labels'>, x: number, z: number): number {
  const torget = torgetLabel(data);
  return torget ? Math.hypot(x - torget.x, z - torget.z) : Infinity;
}

/** world bounds [x0, z0, x1, z1] (m): west, north, east and south edges; the origin is at Torget, not the middle */
export type WorldBounds = [number, number, number, number];

export interface WorldData {
  bounds: WorldBounds;
  /** elevation samples along x (west to east) and along z (north to south), on square cells from edge to edge */
  nx: number;
  nz: number;
  /** row-major heights in decimetres: nz rows of nx, from the north-west corner */
  elev: number[];
  b: Building[];
  r: Road[];
  /** lakes: each a list of rings, the first the outline and the rest islands */
  w: number[][][];
  ww: Waterway[];
  l: LandArea[];
  labels: Label[];
  /** parking areas */
  pa?: ParkingArea[];
  /** parking spaces mapped as polygons */
  ps?: ParkingSpace[];
  /** crossing nodes */
  x?: Crossing[];
  /** kerb nodes */
  kb?: KerbPoint[];
  /** mapped trees, flat [x, z, ...]; tree rows sampled every 8 m */
  t?: number[];
  /** big old trees placed by hand, flat [x, z, ...] (torget-ground.ts): drawn as the town's, which make room for them */
  bt?: number[];
  /** mapped street furniture and bus stops, sorted by code and id */
  fu?: FurniturePoint[];
  /** motocross tracks (highway=raceway) inside the world, never roads */
  rc?: RaceTrack[];
  /** mapped businesses, services and destinations (#798), sorted by kind, element type and id */
  poi?: Poi[];
}

/** A raceway's racing line, smoothed through its OSM nodes (tools/process.py, race_tracks) */
export interface RaceTrack {
  /** OSM way id */
  i: number;
  /** the closed loop's centre line, resampled every 2 m, flat [x, z, …]; its first point is the lap line */
  loop: number[];
  /** the start straight, from the gate to the lap line, flat [x, z, …] */
  start?: number[];
}

/** What a point of interest is, as tools/process.py assigns it. The exact OSM value is in Poi.s */
export const PoiKind = {
  FUEL: 0,
  FOOD_SHOP: 1,
  SHOP: 2,
  PHARMACY: 3,
  RESTAURANT: 4,
  CAFE: 5,
  BANK: 6,
  POST: 7,
  LIBRARY: 8,
  SCHOOL: 9,
  HEALTH: 10,
  LODGING: 11,
  CULTURE: 12,
  CIVIC: 13,
  WORSHIP: 14,
  SERVICE: 15,
  STATION: 16,
} as const;
export type PoiKind = (typeof PoiKind)[keyof typeof PoiKind];

/** How a POI was tied to its building. A POI with no `b` was left unmatched, never forced */
export const PoiMatch = {
  /** the POI and the building are the same OSM way */
  SAME_ELEMENT: 1,
  /** the node lies inside the footprint (the smallest one, when footprints overlap) */
  INSIDE: 2,
  /** the node is within a few metres of one building and clearly farther from every other */
  NEAREST: 3,
} as const;
export type PoiMatch = (typeof PoiMatch)[keyof typeof PoiMatch];

/** A business, service or destination from OSM. Names, brands and operators are data only: the game never draws them (docs/plans/style-and-tone.md) */
export interface Poi {
  /** OSM id; nodes and ways number separately */
  i: number;
  /** 'w' for a way; absent for a node */
  e?: 'w';
  k: PoiKind;
  /** the OSM value of its main tag: fuel, supermarket, hairdresser, ... */
  s: string;
  /** metres; a way's is its building's centre when it is one, else its middle */
  x: number;
  z: number;
  n?: string;
  /** brand=* */
  br?: string;
  /** operator=* */
  op?: string;
  /** a few more tags: address, cuisine, opening hours, building */
  t?: Record<string, string>;
  /** index in WorldData.b of the building it is in */
  b?: number;
  m?: PoiMatch;
}

// Class codes, as tools/process.py assigns them
export const RoadClass = { PRIMARY: 0, SECONDARY: 1, STREET: 2, SERVICE: 3, TRACK: 4, PATH: 5 } as const;
export type RoadClass = (typeof RoadClass)[keyof typeof RoadClass];

export const LandUse = {
  RESIDENTIAL: 0,
  FARMLAND: 1,
  INDUSTRIAL: 2,
  GRASS: 3,
  CEMETERY: 4,
  FOREST: 5,
  PITCH: 6,
} as const;
export type LandUse = (typeof LandUse)[keyof typeof LandUse];

/** a pitch's sport (#2530), as tools/process.py assigns it; OTHER is every other mapped sport */
export const PitchSport = {
  SOCCER: 0,
  TENNIS: 1,
  BOULES: 2,
  BASKETBALL: 3,
  VOLLEYBALL: 4,
  OTHER: 5,
} as const;
export type PitchSport = (typeof PitchSport)[keyof typeof PitchSport];

/** a pitch's surface (#2530), as tools/process.py assigns it; OTHER is every other mapped surface */
export const PitchSurface = { GRASS: 0, CLAY: 1, SAND: 2, ASPHALT: 3, OTHER: 4 } as const;
export type PitchSurface = (typeof PitchSurface)[keyof typeof PitchSurface];

/** OTHER is every building that is not the church or the hotel: homes, shops, barns, sheds */
export const BuildingKind = { OTHER: 0, CHURCH: 1, HOTEL: 2 } as const;
export type BuildingKind = (typeof BuildingKind)[keyof typeof BuildingKind];

export const WaterwayKind = { RIVER: 0, STREAM: 1 } as const;
export type WaterwayKind = (typeof WaterwayKind)[keyof typeof WaterwayKind];

/** carriageway width of each road class (m), indexed by RoadClass */
export const ROAD_WIDTH_M = [9, 7.5, 5.5, 3.5, 2.6, 1.5] as const satisfies Record<RoadClass, number>;

/**
 * What a road is surfaced with (#399), so its ribbon, the streetscape's patches beside it and the ground texture under it
 * can't disagree: its surface=* tag when mapped, else by class. In Vrigstad an untagged car road is asphalt, an
 * untagged track gravel and an untagged path a sandy unpaved one. Surface is declared below; a const read at call time.
 */
export function surfaceOf(road: Pick<Road, 'c' | 'sf'>): Surface {
  if (road.sf) return road.sf;
  return road.c === RoadClass.TRACK ? Surface.GRAVEL : road.c === RoadClass.PATH ? Surface.UNPAVED : Surface.ASPHALT;
}

// Streetscape codes (#187), as tools/process.py assigns them. 0 is always "not mapped".
export const RoadUse = {
  NONE: 0,
  DRIVEWAY: 1,
  PARKING_AISLE: 2,
  ALLEY: 3,
  SERVICE_OTHER: 4,
  SIDEWALK: 5,
  CROSSING: 6,
} as const;
export type RoadUse = (typeof RoadUse)[keyof typeof RoadUse];

/** UNKNOWN is a missing tag, never "no" */
export const SideState = { UNKNOWN: 0, PRESENT: 1, ABSENT: 2, SEPARATE: 3 } as const;
export type SideState = (typeof SideState)[keyof typeof SideState];

export const Surface = {
  UNKNOWN: 0,
  ASPHALT: 1,
  PAVING: 2,
  CONCRETE: 3,
  GRAVEL: 4,
  UNPAVED: 5,
  GRASS: 6,
  SETTS: 7,
} as const;
export type Surface = (typeof Surface)[keyof typeof Surface];

export const StreetParking = {
  UNKNOWN: 0,
  NONE: 1,
  LANE: 2,
  STREET_SIDE: 3,
  ON_KERB: 4,
  HALF_ON_KERB: 5,
  SHOULDER: 6,
  SEPARATE: 7,
} as const;
export type StreetParking = (typeof StreetParking)[keyof typeof StreetParking];

export const ParkingOrientation = { UNKNOWN: 0, PARALLEL: 1, DIAGONAL: 2, PERPENDICULAR: 3 } as const;
export type ParkingOrientation = (typeof ParkingOrientation)[keyof typeof ParkingOrientation];

export const ParkingKind = { SURFACE: 0, STREET_SIDE: 1, CARPORTS: 2, GARAGE_BOXES: 3 } as const;
export type ParkingKind = (typeof ParkingKind)[keyof typeof ParkingKind];

/** MARKED: crossing=marked|zebra|uncontrolled, or crossing:markings present */
export const CrossingKind = { UNKNOWN: 0, MARKED: 1, UNMARKED: 2, TRAFFIC_SIGNALS: 3 } as const;
export type CrossingKind = (typeof CrossingKind)[keyof typeof CrossingKind];

export const Kerb = { UNKNOWN: 0, RAISED: 1, LOWERED: 2, FLUSH: 3, ROLLED: 4 } as const;
export type Kerb = (typeof Kerb)[keyof typeof Kerb];
/** street furniture codes (#144), as tools/process.py assigns them; bus stops are context for placement, never drawn */
export const FurnitureCode = { STREET_LAMP: 0, BENCH: 1, WASTE_BASKET: 2, BUS_STOP: 3, STREET_CABINET: 4 } as const;
export type FurnitureCode = (typeof FurnitureCode)[keyof typeof FurnitureCode];
