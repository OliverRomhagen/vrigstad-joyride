// The petrol stations (#798), one for each mapped as amenity=fuel. OSM says nothing of a canopy or pumps. Where someone
// who knows the place has said where they are, it's in SURVEYED; else they go on the free ground beside the shop, by
// rule, with the forecourt and the price sign. Pure: no three.js.
// src/game/render/petrol-stations.ts draws them.

import type { StandingSolid } from './buildings';
import {
  type ParkingArea,
  ParkingKind,
  type Poi,
  PoiKind,
  PoiMatch,
  ROAD_WIDTH_M,
  RoadClass,
  RoadUse,
  Surface,
  type WorldData,
} from './data';
import { lampPoolAcrossM } from './furniture/placement';
import { outlineDistance } from './plots';
import { polygonBounds, segmentDistance } from './polygon';
import { TradeWord } from './sign-names';
import { stationNames } from './signage';

/** The canopy's roof, where nobody has said how big it is: half its length and depth; and its underside and its top over the forecourt (m) */
export const CANOPY = { halfU: 6, halfV: 3.5, underM: 4.7, topM: 5.65 } as const;
/** A pumps' island under it, which two posts stand on too: half its length and depth, and its height (m) */
export const ISLAND = { halfU: 3.75, halfV: 0.45, heightM: 0.16 } as const;
/** How far from the canopy's middle the posts and the pumps stand along the island (m) */
export const POST_U_M = 3.4;
export const PUMP_U_M = 2;
/** How tall the pumps stand (m) */
export const PUMP_H_M = 1.95;
/** The price sign: half its width and depth, and its height (m) */
export const PRICE_SIGN = { halfW: 1.15, halfD: 0.16, heightM: 7.6 } as const;

/** a surveyed station's shop has one floor under a flat roof (m), low enough that the signs on its wall hang clear below the canopy: the ground rises to the shop */
const SHOP_H_M = 3.8;
/** the forecourt under the canopy reaches this much past the roof (m) */
const APRON_M = 0.5;
/** the apron keeps this far from walls and from the road's edge (m): room for a car to pass on each side of the island */
const WALL_GAP_M = 1.2,
  ROAD_GAP_M = 0.8;
/** a canopy is looked for this far round the shop, at spots this far apart (m) */
const SEARCH_M = 24,
  SEARCH_STEP_M = 0.5;
/** roads and houses farther than this from the shop don't matter to where things stand (m) */
const NEAR_M = 60;
/** the forecourt grows out to a road's edge or a wall this near the apron (m), and laps the road by a little, so no grass shows between */
const GROW_MAX_M = 10,
  GROW_STEP_M = 0.25,
  ROAD_LAP_M = 0.4;
/** a car at a pump stands this far from the island's middle (m) */
const PUMP_LANE_M = 2;
/** the price sign stands this far from the road's edge (m) */
const PRICE_SIGN_ROAD_GAP_M = 1.5;

export interface PetrolStation {
  /** its index in WorldData.poi */
  poi: number;
  /** the invented name on its shop's sign */
  name: string;
  /** the canopy's middle (m), and the unit direction of its long side, u; v is at right angles to it, (-uz, ux) */
  x: number;
  z: number;
  ux: number;
  uz: number;
  /** half the roof's length (along u) and depth (along v) (m) */
  halfU: number;
  halfV: number;
  /** each pump island's middle across the canopy (v, m) */
  islands: readonly number[];
  /** the concrete you drive on */
  forecourt: number[];
  /** the price sign's middle, and the unit normal of its face, along the main road */
  sign: { x: number; z: number; nx: number; nz: number } | null;
  /** what you collide with, each an outline and how tall it stands: the islands with their posts and pumps first, then the price sign */
  solids: StandingSolid[];
}

/** A road's piece near the shop, and half its road's width. */
interface Piece {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  half: number;
  c: RoadClass;
}

type Spot = Pick<PetrolStation, 'x' | 'z' | 'ux' | 'uz'>;
type Layout = Spot & Pick<PetrolStation, 'halfU' | 'halfV' | 'islands' | 'forecourt' | 'sign'>;

/** The OSM id of the station on Jönköpingsvägen, the village's main one: `go macken`, and a free EPA at its pump. */
const MAIN_STATION_ID = 289806669;

/**
 * Stations laid out from local knowledge, by their POI's OSM id. The one on Jönköpingsvägen: its mapped building is the
 * shop and, at its south end, the roof over the pumps; `shop` is the building without it.
 */
const SURVEYED: Readonly<Record<number, Layout & { shop: number[] }>> = {
  [MAIN_STATION_ID]: {
    shop: [-151.4, -43.3, -148.5, -66.7, -155.3, -67.6, -155, -70, -164.7, -71.2, -168, -45.4, -163.2, -44.8],
    x: -158,
    z: -38.7,
    ux: 0.992,
    uz: 0.126,
    halfU: 5.9,
    halfV: 5.35,
    islands: [-1.4, 2.6], // a car's lane by the shop's wall, one between them, and one towards the road
    // from the shop's walls to the road by its south side and Gerda Wigströms väg
    forecourt: [
      -171.5, -34.6, -141.6, -30.4, -139.4, -44.2, -151.3, -44, -151.4, -43.3, -163.2, -44.8, -168, -45.4, -173, -46,
    ],
    sign: { x: -136.4, z: -26.6, nx: 0.99, nz: 0.12 },
  },
};

/** The world with the surveyed stations' roofs cut off their shops, before any builder edits are applied to it. */
export function withShopsCut(data: WorldData): WorldData {
  const b = [...data.b];
  for (const p of data.poi ?? []) {
    const shop = p.b !== undefined && SURVEYED[p.i]?.shop;
    if (shop) b[p.b!] = { p: shop, h: SHOP_H_M, k: b[p.b!].k };
  }
  return { ...data, b };
}

/** The rectangle round (x, z), from u0 to u1 along (ux, uz) and from v0 to v1 across it, as a ring. */
function rect(x: number, z: number, ux: number, uz: number, u0: number, u1: number, v0: number, v1: number) {
  const at = (u: number, v: number) => [x + ux * u - uz * v, z + uz * u + ux * v];
  return [...at(u0, v0), ...at(u1, v0), ...at(u1, v1), ...at(u0, v1)];
}

const roadGap = (pieces: readonly Piece[], x: number, z: number) =>
  pieces.reduce((d, p) => Math.min(d, segmentDistance(x, z, p.ax, p.az, p.bx, p.bz) - p.half), Infinity);
const wallGap = (walls: readonly number[][], x: number, z: number) =>
  walls.reduce((d, p) => Math.min(d, outlineDistance(p, x, z)), Infinity);
const nearest = (pieces: readonly Piece[], x: number, z: number) =>
  pieces.reduce<{ piece: Piece; d: number } | null>((best, piece) => {
    const d = segmentDistance(x, z, piece.ax, piece.az, piece.bx, piece.bz) - piece.half;
    return best && best.d <= d ? best : { piece, d };
  }, null);

/**
 * The stations of the POIs that are surely in a building, each where its canopy has room; a shop with no room beside it
 * gets none. The main one is first, wherever it is among the POIs.
 */
export function planPetrolStations(data: Pick<WorldData, 'b' | 'r' | 'poi'>): PetrolStation[] {
  const names = stationNames(data.poi ?? []),
    rank = (s: PetrolStation) => (data.poi![s.poi].i === MAIN_STATION_ID ? 0 : 1);
  const stations = (data.poi ?? []).flatMap((p, poi): PetrolStation[] => {
    if (p.k !== PoiKind.FUEL || p.b === undefined || p.m === PoiMatch.NEAREST) return [];
    const layout = SURVEYED[p.i] ?? layoutByRule(p, data);
    if (!layout) return [];
    const { x, z, ux, uz, halfU, halfV, islands, forecourt, sign } = layout;
    return [
      {
        ...{ poi, name: names.get(p.i)?.text ?? TradeWord.FUEL, x, z, ux, uz, halfU, halfV, islands, forecourt, sign },
        solids: [
          ...islands.map(v => ({
            p: rect(x, z, ux, uz, -ISLAND.halfU, ISLAND.halfU, v - ISLAND.halfV, v + ISLAND.halfV),
            heightM: PUMP_H_M,
          })),
          ...(sign
            ? [
                {
                  p: rect(
                    sign.x,
                    sign.z,
                    -sign.nz,
                    sign.nx,
                    -PRICE_SIGN.halfW,
                    PRICE_SIGN.halfW,
                    -PRICE_SIGN.halfD,
                    PRICE_SIGN.halfD,
                  ),
                  heightM: PRICE_SIGN.heightM,
                },
              ]
            : []),
        ],
      },
    ];
  });
  return stations.sort((a, b) => rank(a) - rank(b));
}

const APRON_U_M = CANOPY.halfU + APRON_M,
  APRON_V_M = CANOPY.halfV + APRON_M;

/** One island under a canopy on the free ground beside the shop, or null where there is no room. */
function layoutByRule(p: Poi, data: Pick<WorldData, 'b' | 'r'>): Layout | null {
  const near = (ring: number[]) => {
    const b = polygonBounds(ring);
    return b.x1 > p.x - NEAR_M && b.x0 < p.x + NEAR_M && b.z1 > p.z - NEAR_M && b.z0 < p.z + NEAR_M;
  };
  const walls = data.b.map(b => b.p).filter(near),
    pieces: Piece[] = [];
  for (const r of data.r) {
    if (r.c > RoadClass.SERVICE || r.s === RoadUse.SIDEWALK || r.s === RoadUse.CROSSING || !near(r.p)) continue;
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i, i + 4);
      if (segmentDistance(p.x, p.z, ax, az, bx, bz) < NEAR_M)
        pieces.push({ ax, az, bx, bz, half: ROAD_WIDTH_M[r.c] / 2, c: r.c });
    }
  }
  const spot = canopySpot(p, data.b[p.b!].p, walls, pieces);
  if (!spot) return null;
  const { x, z, ux, uz } = spot,
    [v0, v1] = [-grow(spot, -1, walls, pieces), grow(spot, 1, walls, pieces)];
  return {
    ...spot,
    ...{ halfU: CANOPY.halfU, halfV: CANOPY.halfV, islands: [0] },
    forecourt: rect(x, z, ux, uz, -APRON_U_M, APRON_U_M, v0, v1),
    sign: priceSignSpot(spot, walls, pieces),
  };
}

/** The free spot nearest to where the shop is mapped, its long side along the road nearest to it. */
function canopySpot(p: { x: number; z: number }, shop: number[], walls: number[][], pieces: Piece[]): Spot | null {
  const reach = Math.round(SEARCH_M / SEARCH_STEP_M),
    offsets: [number, number][] = [];
  for (let i = -reach; i <= reach; i++)
    for (let j = -reach; j <= reach; j++) offsets.push([i * SEARCH_STEP_M, j * SEARCH_STEP_M]);
  offsets.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || a[0] - b[0] || a[1] - b[1]);
  for (const [dx, dz] of offsets) {
    const x = p.x + dx,
      z = p.z + dz;
    if (outlineDistance(shop, x, z) < APRON_V_M + WALL_GAP_M) continue;
    const road = nearest(pieces, x, z);
    if (!road || road.d < APRON_V_M + ROAD_GAP_M) continue;
    const { ax, az, bx, bz } = road.piece,
      l = Math.hypot(bx - ax, bz - az) || 1,
      spot = { x, z, ux: (bx - ax) / l, uz: (bz - az) / l };
    if (rimSpots(spot).every(([a, b]) => wallGap(walls, a, b) >= WALL_GAP_M && roadGap(pieces, a, b) >= ROAD_GAP_M))
      return spot;
  }
  return null;
}

/** Points round the apron's edge, about a metre apart: a wall or a road that enters it passes one. */
function rimSpots({ x, z, ux, uz }: Spot) {
  const out: [number, number][] = [],
    at = (u: number, v: number) => out.push([x + ux * u - uz * v, z + uz * u + ux * v]);
  for (let k = 0; k <= 13; k++) for (const v of [-APRON_V_M, APRON_V_M]) at((k / 6.5 - 1) * APRON_U_M, v);
  for (let k = 1; k < 8; k++) for (const u of [-APRON_U_M, APRON_U_M]) at(u, (k / 4 - 1) * APRON_V_M);
  return out;
}

/** How far the concrete goes from the canopy's middle on one side: out to the road's edge or up to the wall there, else the apron's own edge. */
function grow({ x, z, ux, uz }: Spot, side: 1 | -1, walls: number[][], pieces: Piece[]) {
  for (let v = APRON_V_M; v <= APRON_V_M + GROW_MAX_M; v += GROW_STEP_M) {
    let toWall = Infinity,
      toRoad = -Infinity;
    for (let k = 0; k <= 13; k++) {
      const u = (k / 6.5 - 1) * APRON_U_M,
        a = x + ux * u - uz * v * side,
        b = z + uz * u + ux * v * side;
      toWall = Math.min(toWall, wallGap(walls, a, b));
      toRoad = Math.max(toRoad, roadGap(pieces, a, b));
    }
    // against the wall, or all of this edge over the road's: the road's own edge need not be quite parallel
    if (toWall < GROW_STEP_M || toRoad < -ROAD_LAP_M) return v;
  }
  return APRON_V_M;
}

/** The price sign beside one end of the forecourt, by the biggest road near it, its faces up and down that road. */
function priceSignSpot(spot: Spot, walls: number[][], pieces: Piece[]): PetrolStation['sign'] {
  const biggest = Math.min(...pieces.map(p => p.c)),
    main = pieces.filter(p => p.c === biggest),
    room = PRICE_SIGN.halfW + PRICE_SIGN_ROAD_GAP_M;
  let best: (NonNullable<PetrolStation['sign']> & { away: number }) | null = null;
  for (const { ax, az, bx, bz, half } of main) {
    const l = Math.hypot(bx - ax, bz - az) || 1,
      nx = (bx - ax) / l,
      nz = (bz - az) / l;
    for (let s = 0; s <= l; s++)
      for (const side of [-1, 1]) {
        const x = ax + nx * s - nz * side * (half + room),
          z = az + nz * s + nx * side * (half + room),
          away = Math.hypot(x - spot.x, z - spot.z),
          // in the canopy's frame: clear of the forecourt's ends, which the cars drive over
          u = Math.abs((x - spot.x) * spot.ux + (z - spot.z) * spot.uz);
        if (best && away >= best.away) continue;
        if (u < APRON_U_M + PRICE_SIGN.halfW + 0.5) continue;
        if (roadGap(pieces, x, z) < room - 0.01 || wallGap(walls, x, z) < room) continue;
        best = { x, z, nx, nz, away };
      }
  }
  return best && { x: best.x, z: best.z, nx: best.nx, nz: best.nz };
}

const LAMP_CONE_DEG = 120,
  LAMP_RANGE_M = 15;
/** The light under a station's canopy, as one more of the street's lamps (furniture/placement.ts `lampEmitters`). */
export const stationLamp = ({ poi, x, z }: PetrolStation) => ({
  id: 'petrol-station:' + poi,
  x,
  y: CANOPY.topM, // inside the roof, which hides the halo a street lamp has: the canopy's own lamps are drawn
  z,
  footX: x,
  footZ: z,
  direction: [0, -1, 0] as const,
  coneDeg: LAMP_CONE_DEG,
  rangeM: LAMP_RANGE_M,
  poolAcrossM: lampPoolAcrossM({ coneDeg: LAMP_CONE_DEG, y: CANOPY.underM, rangeM: LAMP_RANGE_M }),
});

/** how far the way in reaches on each side of the canopy's middle (m): past a fence between the forecourt and its road */
const WAY_IN_M = 13;
/** The way in across the forecourt, as a driveway: an industrial area's fence leaves a gap for it. */
export const wayIn = ({ x, z, ux, uz, halfU }: PetrolStation) => ({
  p: [x + uz * WAY_IN_M, z - ux * WAY_IN_M, x - uz * WAY_IN_M, z + ux * WAY_IN_M],
  widthM: 2 * (halfU + APRON_M),
});

/** how far off the canopy's middle you arrive with `go` (m) */
const ARRIVE_M = 11;
/** Where `go` takes you: off the end of the canopy by the price sign, looking at the pumps. */
export function stationSpot({ x, z, ux, uz, sign }: PetrolStation) {
  const end = sign && (sign.x - x) * ux + (sign.z - z) * uz < 0 ? -1 : 1;
  return { x: x + ux * end * ARRIVE_M, z: z + uz * end * ARRIVE_M, h: Math.atan2(-ux * end, uz * end) };
}

/** Where a car stands at a pump: in the lane past the first island, by the pump farther from the price sign, along the island. */
export function pumpSpot(station: PetrolStation) {
  const { x, z, ux, uz, islands } = station,
    v = islands[0] + PUMP_LANE_M,
    { x: ex, z: ez, h } = stationSpot(station),
    u = ((ex - x) * ux + (ez - z) * uz > 0 ? -1 : 1) * PUMP_U_M;
  return { x: x + ux * u - uz * v, z: z + uz * u + ux * v, h };
}

/** The station whose canopy is over (x, z), or null. */
export function underCanopy(stations: readonly PetrolStation[], x: number, z: number) {
  for (const s of stations) {
    const u = (x - s.x) * s.ux + (z - s.z) * s.uz,
      v = (z - s.z) * s.ux - (x - s.x) * s.uz;
    if (Math.abs(u) < s.halfU + 0.3 && Math.abs(v) < s.halfV + 0.3) return s;
  }
  return null;
}

/** The world with the stations' forecourts among its car parks: the streetscape paves them, and trees, furniture and plots keep off. */
export function withForecourts(data: WorldData): { data: WorldData; stations: PetrolStation[] } {
  const stations = planPetrolStations(data);
  const forecourts = stations.map(
    (s): ParkingArea => ({
      i: data.poi![s.poi].i,
      p: s.forecourt,
      sf: Surface.CONCRETE,
      k: ParkingKind.SURFACE,
      forecourt: true,
    }),
  );
  return { data: { ...data, pa: [...(data.pa ?? []), ...forecourts] }, stations };
}
