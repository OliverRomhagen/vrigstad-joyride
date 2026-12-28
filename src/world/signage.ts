// Generic shop signs for the buildings that hold a mapped business or service (#798). Pure: no three.js. Where a sign
// goes is decided here; src/game/render/signs.ts draws it. What it says is an invented name for its trade
// (sign-names.ts) or a generic Swedish word, and never a name or a brand from the data (docs/plans/style-and-tone.md).

import {
  CANOPY_W_M,
  DOOR_FRAME_TOP_M,
  DOOR_FRAME_W_M,
  DOOR_H_M,
  doorCanopy,
  doorRoll,
  doorStreets,
  frontDoor,
  hasHouseTrim,
} from '#world/building-doors';
import { buildingFamilies } from '#world/building-families';
import {
  type BuildingShape,
  forEachBuilding,
  groundWindowRows,
  groundWindowTopY,
  HOUSE_MIN_M2,
  PLINTH_TOP_M,
  type PointXZ,
  STOREY_M,
  WALL_EAVE_M,
  WINDOW_SILL_M,
} from '#world/buildings';
import { BuildingKind, type Poi, PoiKind, PoiMatch, RoadClass, RoadUse, type WorldData } from '#world/data';
import type { FurnitureInput } from '#world/furniture/placer';
import type { Heightfield } from '#world/heightfield';
import { type HouseStyle, type HouseStyleAt, houseStyles } from '#world/house-styles';
import {
  OUTBUILDING_FRAME_M,
  type OutbuildingDoor,
  type OutbuildingDoorsAt,
  outbuildingDoors,
} from '#world/outbuilding-doors';
import { segmentDistance, segmentParam } from '#world/polygon';
import { hash01, hashInts } from '#world/random';
import type { RoadNetwork } from '#world/roads';
import { type SignName, signNames, TradeWord } from '#world/sign-names';

/** a facade shorter than this (m) gets no sign */
const MIN_FACADE_M = 3.5;
/** a facade counts as facing a street within this (m) of its middle */
const STREET_REACH_M = 40;
/** the facade's normal must point this much towards the street (cosine of the angle): 0.5 is within 60 degrees */
const MIN_FACING = 0.5;
/** the sign's bottom stands this far above the ground floor's windows (m) */
const SIGN_ABOVE_WINDOWS_M = 0.05;
const SIGN_MAX_H_M = 0.7;
/** below this a sign is too small to read, so the building gets none (m) */
const SIGN_MIN_H_M = 0.45;
/** what rounding may take off a room made exactly as tall as a sign, as a shopfront's glass leaves under the next storey (m) */
const ROUNDING_M = 1e-6;
/** a sign is a box this deep on the wall (m): past a shopfront's frame, which stands out 0.09 */
export const SIGN_DEPTH_M = 0.16;
const SIGN_MARGIN_M = 0.4;
/** a sign is at least this wide (m) */
const SIGN_MIN_W_M = 1.4;
/** what a sign's width needs, in heights of it: a letter, the margins, and the trade's mark or the turn of the stripes beside them */
const SIGN_LETTER_H = 0.62,
  // and a letter of the big and of the small line, where a sign has both
  SIGN_BIG_LETTER_H = 0.5,
  SIGN_SMALL_LETTER_H = 0.27,
  SIGN_PAD_H = 0.9,
  SIGN_BESIDE_H = 1.1;
/** a shopfront's glass leaves this much room for the sign over it (m), where the wall has it */
const SHOP_SIGN_H_M = 0.6;
/** two signs on one facade each get at least this much of it (m) */
const MIN_SLOT_M = 2.2;
/** wall top above the ground floor windows: where the wall ends, the eave takes over (m) */
const WALL_TOP_MARGIN_M = 0.05;
/** a sign keeps this far clear of a front door's frame, along the wall and above it (m) */
const SIGN_DOOR_GAP_M = 0.1;

/** The colours of a sign: its plastic and its letters, sRGB. Apart for each sort of place */
export interface SignStyle {
  board: number;
  text: number;
}

/** How a sign's face is laid out (render/signs.ts draws them) */
export const SignLayout = {
  /** letters on the coloured plastic, in a line that runs round it */
  FRAME: 'frame',
  /** coloured letters on white, with a coloured edge along the foot */
  FOOT: 'foot',
  /** the trade's mark on a coloured square, and coloured letters on white beside it */
  MARK: 'mark',
  /** the 70s: fat letters, and three stripes that turn up at the end */
  STRIPES: 'stripes',
} as const;
export type SignLayout = (typeof SignLayout)[keyof typeof SignLayout];

/** The lettering a sign maker had on the shelf: the typefaces, by their family's name (src/fonts/signs.ts) */
export const SignFace = {
  PLAIN: 'Arimo',
  HEAVY: 'Archivo Black',
  ROUND: 'Caprasimo',
  WRITTEN: 'Lobster',
} as const;
export type SignFace = (typeof SignFace)[keyof typeof SignFace];

/** What a trade hangs out */
export const TradeMark = {
  CROSS: 'cross',
  SCISSORS: 'scissors',
  FLOWER: 'flower',
  CUP: 'cup',
  CUTLERY: 'cutlery',
} as const;
export type TradeMark = (typeof TradeMark)[keyof typeof TradeMark];

/** The whole look of a sign */
export interface SignLook extends SignStyle {
  layout: SignLayout;
  face: SignFace;
  /** the mark of SignLayout.MARK */
  mark: TradeMark | null;
  /** the three stripes of SignLayout.STRIPES, sRGB; empty for the others */
  stripes: readonly number[];
}

export interface Sign {
  /** index in WorldData.poi, and in WorldData.b of the building it is on */
  poi: number;
  building: number;
  text: string;
  /** a second line in small letters, or none */
  small: string | null;
  look: SignLook;
  /** the middle of its face, SIGN_DEPTH_M off the wall (m) */
  x: number;
  y: number;
  z: number;
  /** the wall's outward normal (unit, in the ground plane) */
  nx: number;
  nz: number;
  /** board size (m) */
  w: number;
  h: number;
}

const PALE = 0xfff6e2,
  DARK = 0x1c1a1c;
const STYLES = {
  fuel: { board: 0xf2bc18, text: DARK },
  food: { board: 0x1d7a3c, text: PALE },
  pharmacy: { board: 0x0f7f6a, text: PALE },
  eat: { board: 0xb8301c, text: PALE },
  bank: { board: 0x1f5fb0, text: PALE },
  public: { board: 0x34466e, text: PALE },
  health: { board: 0x2f8296, text: PALE },
  stay: { board: 0x6a4228, text: PALE },
  shop: { board: 0xe05a14, text: PALE },
  service: { board: 0x173a78, text: PALE },
} as const satisfies Record<string, SignStyle>;
/** the plastic of the small shops, which have no colour of their trade's */
const SHOP_BOARDS = [STYLES.shop.board, 0x8a1f4a, 0x5a2c14, 0x1f6fd0, 0x0f7f86];
/** the 70s signs: the plastic, the letters and the three stripes */
const SEVENTIES = [
  { board: 0x6a2c10, text: 0xffe6b0, stripes: [0xf07020, 0xffb03a, 0xffe6b0] },
  { board: 0xe86414, text: 0xfff0c8, stripes: [0x7a2c10, 0xffc030, 0xfff0c8] },
  { board: 0xf0a818, text: 0x5a2408, stripes: [0x5a2408, 0xe05a18, 0xfff0c8] },
  { board: 0x5e6e1e, text: 0xfff0c0, stripes: [0xc8501a, 0xf0a020, 0xfff0c0] },
];

/** The generic word for a POI's trade and its sign's colours, or null where a building needs no sign (a church, a market square, an office). */
export function signFor(poi: Pick<Poi, 'k' | 's' | 't'>): { text: TradeWord; style: SignStyle } | null {
  const s = poi.s;
  const pick = (text: TradeWord, style: SignStyle) => ({ text, style });
  switch (poi.k) {
    case PoiKind.FUEL:
      return pick(TradeWord.FUEL, STYLES.fuel);
    case PoiKind.FOOD_SHOP:
      return pick({ bakery: TradeWord.BAKERY, kiosk: TradeWord.KIOSK }[s] ?? TradeWord.GROCERY, STYLES.food);
    case PoiKind.SHOP:
      return pick(
        {
          hairdresser: TradeWord.HAIRDRESSER,
          florist: TradeWord.FLORIST,
          antiques: TradeWord.ANTIQUES,
          charity: TradeWord.SECOND_HAND,
          second_hand: TradeWord.SECOND_HAND,
          fabric: TradeWord.FABRIC,
          sports: TradeWord.SPORTS,
          clothes: TradeWord.CLOTHES,
        }[s] ?? TradeWord.SHOP,
        STYLES.shop,
      );
    case PoiKind.PHARMACY:
      return pick(TradeWord.PHARMACY, STYLES.pharmacy);
    case PoiKind.RESTAURANT:
      return pick(
        s === 'pub' || s === 'bar'
          ? TradeWord.PUB
          : poi.t?.cuisine?.split(';').includes('pizza') || /^pizza/.test(poi.t?.cuisine ?? '')
            ? TradeWord.PIZZERIA
            : s === 'fast_food'
              ? TradeWord.FAST_FOOD
              : TradeWord.RESTAURANT,
        STYLES.eat,
      );
    case PoiKind.CAFE:
      return pick(s === 'ice_cream' ? TradeWord.ICE_CREAM : TradeWord.CAFE, STYLES.eat);
    case PoiKind.BANK:
      return pick(s === 'atm' ? TradeWord.ATM : TradeWord.BANK, STYLES.bank);
    case PoiKind.POST:
      return pick(TradeWord.POST, STYLES.public);
    case PoiKind.LIBRARY:
      return pick(TradeWord.LIBRARY, STYLES.public);
    case PoiKind.SCHOOL:
      return pick(s === 'kindergarten' ? TradeWord.PRESCHOOL : TradeWord.SCHOOL, STYLES.public);
    case PoiKind.HEALTH:
      return pick(
        { dentist: TradeWord.DENTIST, veterinary: TradeWord.VET, hospital: TradeWord.HOSPITAL }[s] ??
          TradeWord.HEALTH_CENTRE,
        STYLES.health,
      );
    case PoiKind.LODGING:
      return pick(s === 'hotel' ? TradeWord.HOTEL : TradeWord.LODGING, STYLES.stay);
    case PoiKind.CULTURE:
      return s === 'museum'
        ? pick(TradeWord.MUSEUM, STYLES.public)
        : s === 'gallery'
          ? pick(TradeWord.GALLERY, STYLES.public)
          : null;
    case PoiKind.CIVIC:
      return s === 'police' ? pick(TradeWord.POLICE, STYLES.public) : null;
    case PoiKind.SERVICE:
      return s === 'car_wash' ? pick(TradeWord.CAR_WASH, STYLES.service) : null;
    case PoiKind.STATION:
      return pick(TradeWord.STATION, STYLES.public);
    default:
      return null; // worship
  }
}

/** What each petrol station in a building is called, by OSM id: on its canopy and its sign by the road, and on the shop's wall. */
export const stationNames = (pois: readonly Poi[]) =>
  signNames(
    pois.flatMap(p => {
      const word = p.k !== PoiKind.FUEL || p.b === undefined || p.m === PoiMatch.NEAREST ? undefined : signFor(p)?.text;
      return word ? [{ id: p.i, word }] : [];
    }),
  );

/** The places signed soberly: no stripes and no written hand. */
const SOBER: readonly PoiKind[] = [
  PoiKind.PHARMACY,
  PoiKind.HEALTH,
  PoiKind.BANK,
  PoiKind.POST,
  PoiKind.LIBRARY,
  PoiKind.SCHOOL,
  PoiKind.CULTURE,
  PoiKind.CIVIC,
  PoiKind.STATION,
];
/** the trades that like a soft letter or a written hand, as OSM names them */
const SOFT = ['hairdresser', 'florist', 'fabric', 'antiques', 'bakery', 'cafe', 'ice_cream', 'pub', 'restaurant'];

function markOf({ k, s }: Pick<Poi, 'k' | 's'>): TradeMark | null {
  if (k === PoiKind.PHARMACY) return TradeMark.CROSS;
  if (k === PoiKind.CAFE || s === 'bakery') return TradeMark.CUP;
  if (k === PoiKind.RESTAURANT) return TradeMark.CUTLERY;
  return s === 'hairdresser' ? TradeMark.SCISSORS : s === 'florist' ? TradeMark.FLOWER : null;
}

/** The look of a POI's sign, from a hash of its OSM id, so it is the same on every visit; `style` is signFor's. */
export function signLook(poi: Pick<Poi, 'i' | 'k' | 's'>, style: SignStyle): SignLook {
  const pick = <T>(what: string, from: readonly T[]) => from[Math.floor(hash01(poi.i, what) * from.length)],
    isSober = SOBER.includes(poi.k),
    mark = markOf(poi),
    layout = pick('sign-layout', [
      SignLayout.FRAME,
      SignLayout.FOOT,
      ...(mark ? [SignLayout.MARK, SignLayout.MARK] : []),
      ...(isSober ? [] : [SignLayout.STRIPES]),
    ]);
  if (layout === SignLayout.STRIPES)
    return { ...pick('sign-stripes', SEVENTIES), layout, face: SignFace.ROUND, mark: null };
  const board = poi.k === PoiKind.SHOP ? pick('sign-vinyl', SHOP_BOARDS) : style.board,
    face = isSober
      ? SignFace.PLAIN
      : pick(
          'sign-face',
          SOFT.includes(poi.s)
            ? [SignFace.WRITTEN, SignFace.WRITTEN, SignFace.ROUND, SignFace.PLAIN]
            : [SignFace.PLAIN, SignFace.HEAVY],
        );
  return { board, text: style.text, layout, face, mark: layout === SignLayout.MARK ? mark : null, stripes: [] };
}

/** Which POI keeps its sign where a facade can't take them all, first first. */
const PRIORITY: readonly PoiKind[] = [
  PoiKind.FUEL,
  PoiKind.PHARMACY,
  PoiKind.FOOD_SHOP,
  PoiKind.RESTAURANT,
  PoiKind.CAFE,
  PoiKind.BANK,
  PoiKind.POST,
  PoiKind.HEALTH,
  PoiKind.LIBRARY,
  PoiKind.LODGING,
  PoiKind.SCHOOL,
  PoiKind.CULTURE,
  PoiKind.SHOP,
  PoiKind.SERVICE,
  PoiKind.CIVIC,
  PoiKind.STATION,
];

/**
 * Not a church, not a shed. A house-sized building's walls get window tiles (world-meshes.ts `trimmed`), whose ground
 * floor ends below the sign's band; a bigger one has plain walls, so the band is free there too.
 */
const signable = (s: BuildingShape) => s.building.k !== BuildingKind.CHURCH && s.area >= HOUSE_MIN_M2;

/** The kinds of POI whose building gets a glazed shopfront: places you walk into to buy something (#1342). */
const SHOP_KINDS: readonly PoiKind[] = [
  PoiKind.FUEL,
  PoiKind.SHOP,
  PoiKind.FOOD_SHOP,
  PoiKind.PHARMACY,
  PoiKind.CAFE,
  PoiKind.RESTAURANT,
];
/** a shopfront's glazing stands this tall over the plinth where the wall has room for a sign above it (m) */
export const SHOPFRONT_H_M = 2.6;
/** its entrance is this tall, a single door this wide, a double one this wide (m); the glass over it keeps a transom */
const ENTRANCE_H_M = 2.3,
  ENTRANCE_W_M = 1.2,
  DOUBLE_ENTRANCE_W_M = 1.6,
  TRANSOM_M = 0.15;
/** an entrance lower than this under the glass's top and its transom is no door to walk through, so the wall gets no shopfront (m) */
const ENTRANCE_MIN_H_M = 1.9;
/** the share of shops with double doors */
const DOUBLE_ENTRANCE_SHARE = 0.4;
/** the glazing starts this far from the facade's corners, and at least this much of it is on each side of the entrance (m) */
export const SHOP_MARGIN_M = 0.5;
const SHOP_MIN_GLASS_M = 0.8;
/** moves the shopfront's rolls off the door's, which hashes the same two numbers */
const ENTRANCE_ROLL_SALT = 4423,
  DOUBLE_ROLL_SALT = 6007;

/** A shop's glazed front on its street wall, in place of the ground floor's windows there (#1342). */
export interface Shopfront {
  /** its building's index in `WorldData.b` */
  building: number;
  /** the wall's start corner, unit direction along it, outward normal, and length (m) */
  ax: number;
  az: number;
  ux: number;
  uz: number;
  nx: number;
  nz: number;
  len: number;
  /** the glazing's foot (the plinth's top) and top (m) */
  y0: number;
  y1: number;
  /** the entrance's middle along the wall, its width and its height (m) */
  entranceAt: number;
  entranceW: number;
  entranceH: number;
  /** whether the entrance is a double door, with a meeting stile down its middle */
  doubleEntrance: boolean;
}

/** How high a sign on the wall may reach (m): under the eave, and under the next storey's windows where there is one. */
function signCeiling(shape: BuildingShape) {
  const { yb, yt, rows } = groundWindowRows(shape.hi, shape.top);
  return Math.min(
    shape.top - WALL_EAVE_M - WALL_TOP_MARGIN_M,
    rows > 1 ? yb + ((yt - yb) / rows) * (1 + WINDOW_SILL_M / STOREY_M) - SIGN_ABOVE_WINDOWS_M : Infinity,
  );
}

/**
 * The top of a shopfront's glazing: SHOPFRONT_H_M over the plinth where a sign still fits above it, under the eave and
 * the next storey's windows, else no lower than the windows it replaces.
 */
function shopfrontTopY(shape: BuildingShape) {
  const room = signCeiling(shape) - SHOP_SIGN_H_M - SIGN_ABOVE_WINDOWS_M;
  return Math.max(groundWindowTopY(shape.hi, shape.top), Math.min(shape.hi + PLINTH_TOP_M + SHOPFRONT_H_M, room));
}

/** A shop building's shopfront on its facade, or null when the wall is too short or too low for an entrance and glass either side. */
function shopfrontOf(building: number, shape: BuildingShape, f: Facade): Shopfront | null {
  const y0 = shape.hi + PLINTH_TOP_M,
    y1 = shopfrontTopY(shape),
    entranceH = Math.min(ENTRANCE_H_M, y1 - y0 - TRANSOM_M),
    cx = Math.round(shape.centre.x * 10),
    cz = Math.round(shape.centre.z * 10),
    doubleEntrance = hashInts(cx + DOUBLE_ROLL_SALT, cz) < DOUBLE_ENTRANCE_SHARE,
    entranceW = doubleEntrance ? DOUBLE_ENTRANCE_W_M : ENTRANCE_W_M,
    spare = f.len - 2 * SHOP_MARGIN_M - entranceW - 2 * SHOP_MIN_GLASS_M; // what the entrance can move along
  if (entranceH < ENTRANCE_MIN_H_M || spare < 0) return null;
  const entranceAt = SHOP_MARGIN_M + SHOP_MIN_GLASS_M + entranceW / 2 + hashInts(cx + ENTRANCE_ROLL_SALT, cz) * spare;
  return { building, ...f, y0, y1, entranceAt, entranceW, entranceH, doubleEntrance };
}

/** The indices of the buildings that hold a mapped shop, surely (the same OSM element, or inside the footprint). */
const shopBuildings = (pois: readonly Poi[]) =>
  new Set(pois.flatMap(p => (p.b !== undefined && p.m !== PoiMatch.NEAREST && SHOP_KINDS.includes(p.k) ? [p.b] : [])));

interface Facade {
  /** wall index, its start corner, unit direction along it, outward normal, length (m) */
  i: number;
  ax: number;
  az: number;
  ux: number;
  uz: number;
  nx: number;
  nz: number;
  len: number;
}

/**
 * The wall of the building that faces its nearest street the best: the longest wall whose outward normal points at a
 * street within STREET_REACH_M. Null when no wall does: a building too far from a street, or on a lane too small to count.
 * It doesn't look for buildings in between, so a shop set back behind another house can still get a board (#1370).
 */
function streetFacade(shape: BuildingShape, data: Pick<WorldData, 'r'>, roads: FurnitureInput['roads']): Facade | null {
  // the footprint's walls: the roof's ring (roofParts) splits a gabled house's end wall at the ridge
  const { outline: ring, winding } = shape;
  let best: (Facade & { score: number }) | null = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const d = ring[(i + 1) % ring.length];
    const len = Math.hypot(d.x - a.x, d.z - a.z);
    if (len < MIN_FACADE_M) continue;
    const ux = (d.x - a.x) / len;
    const uz = (d.z - a.z) / len;
    const nx = winding * uz;
    const nz = -winding * ux;
    const mx = (a.x + d.x) / 2;
    const mz = (a.z + d.z) / 2;
    let near = Infinity;
    let facing = 0;
    roads.forEachSegmentNear(mx, mz, STREET_REACH_M, (ax, az, bx, bz, ri) => {
      const use = data.r[ri].s;
      if (roads.lines[ri].c > RoadClass.STREET || use === RoadUse.SIDEWALK || use === RoadUse.CROSSING) return;
      const dist = segmentDistance(mx, mz, ax, az, bx, bz);
      if (dist >= near) return;
      // the point of the segment nearest the wall's middle
      const t = segmentParam(mx, mz, ax, az, bx, bz);
      const px = ax + t * (bx - ax) - mx;
      const pz = az + t * (bz - az) - mz;
      near = dist;
      facing = dist < 1e-6 ? 0 : (nx * px + nz * pz) / dist;
    });
    if (near > STREET_REACH_M || facing < MIN_FACING) continue;
    const score = len * facing; // ties go to the lower wall index
    if (!best || score > best.score) best = { i, ax: a.x, az: a.z, ux, uz, nx, nz, len, score };
  }
  return best;
}

/** How far along the facade the door's middle is (m), or null when the door is on another wall. */
function doorOnFacade(door: { x: number; z: number }, facade: Facade): number | null {
  const rx = door.x - facade.ax;
  const rz = door.z - facade.az;
  const along = rx * facade.ux + rz * facade.uz;
  const off = rx * facade.nx + rz * facade.nz;
  return Math.abs(off) < 0.01 && along >= 0 && along <= facade.len ? along : null;
}

/** A door on a facade, for its signs to keep clear of: its middle along it, its width with its frame or canopy, and its top's height (m). */
interface DoorSpan {
  at: number;
  width: number;
  top: number;
}

/** The doors of a building on this facade: its front door, or an outbuilding's own (`own`; null for a house). */
function doorSpans(
  shape: BuildingShape,
  facade: Facade,
  street: PointXZ | null,
  own: readonly OutbuildingDoor[] | null,
  style: HouseStyle,
): DoorSpan[] {
  const span = (door: { x: number; z: number }, width: number, top: number): DoorSpan[] => {
    const at = doorOnFacade(door, facade);
    return at === null ? [] : [{ at, width, top }];
  };
  if (own)
    return own.flatMap(d => span(d, d.widthM + 2 * OUTBUILDING_FRAME_M, shape.hi + d.heightM + OUTBUILDING_FRAME_M));
  const door = hasHouseTrim(shape) ? frontDoor(shape, street, doorRoll(shape)) : null;
  if (!door) return [];
  const canopy = doorCanopy(shape, door, style); // over the door, so a sign goes over that, and clears its width
  return span(
    door,
    canopy ? Math.max(DOOR_FRAME_W_M, CANOPY_W_M) : DOOR_FRAME_W_M,
    Math.max(shape.hi + PLINTH_TOP_M + DOOR_H_M + DOOR_FRAME_TOP_M, canopy?.top ?? 0),
  );
}

/**
 * Where a sign `w` wide goes in its slot (from `from` to `to` m along the facade, wanted at `along`, from `bottom` up, `h`
 * tall) so it doesn't cover the building's `doors`, which render/house-meshes.ts draws at the same places. Over the door
 * first, as a shop's sign hangs over its entrance, when the wall has room under its eave and the next storey's windows;
 * else beside it, within the slot; null when neither fits. A building with no door on this facade keeps the sign as asked.
 */
function doorClearance(shape: BuildingShape, doors: readonly DoorSpan[]) {
  const ceiling = signCeiling(shape);
  return (from: number, to: number, along: number, w: number, bottom: number, h: number) => {
    const reach = (d: DoorSpan) => w / 2 + d.width / 2 + SIGN_DOOR_GAP_M;
    const covered = (a: number) =>
      doors.filter(d => bottom < d.top + SIGN_DOOR_GAP_M && Math.abs(a - d.at) < reach(d) - ROUNDING_M);
    const under = covered(along);
    if (!under.length) return { along, y0: bottom, hh: h };
    const over = Math.max(...under.map(d => d.top)) + SIGN_DOOR_GAP_M;
    const overH = Math.min(SIGN_MAX_H_M, ceiling - over);
    if (overH >= SIGN_MIN_H_M) return { along, y0: over, hh: overH };
    const beside = under
      .flatMap(d => [d.at - reach(d), d.at + reach(d)])
      .filter(a => a - w / 2 >= from + SIGN_MARGIN_M / 2 && a + w / 2 <= to - SIGN_MARGIN_M / 2 && !covered(a).length)
      .sort((p, q) => Math.abs(p - along) - Math.abs(q - along));
    return beside.length ? { along: beside[0], y0: bottom, hh: h } : null;
  };
}

/**
 * One sign for each POI that is surely in its building (the same OSM element, or inside its footprint: not the nearest-
 * building guess), on the building's facade towards the street, above the ground floor's windows. Several on one
 * facade share it side by side, the ones that don't fit are left out; the same trade twice on one building is one sign.
 */
export function planSigns(
  data: WorldData,
  heightfield: Pick<Heightfield, 'heightAt'>,
  roads: RoadNetwork,
  outbuildingDoorsOf: OutbuildingDoorsAt = outbuildingDoors(data, roads),
  styleOf: HouseStyleAt = houseStyles(data, roads, buildingFamilies(data)),
): Sign[] {
  const pois = data.poi ?? [],
    shops = shopBuildings(pois);
  const byBuilding = new Map<number, number[]>();
  pois.forEach((p, pi) => {
    if (p.b === undefined || p.m === PoiMatch.NEAREST || !signFor(p)) return;
    byBuilding.set(p.b, [...(byBuilding.get(p.b) ?? []), pi]);
  });
  const streetOf = doorStreets(data, roads), // the street each door faces, as the render code asks it
    planned: ((
      names: ReadonlyMap<number, SignName>,
      gone: ReadonlySet<number>,
      signs: Sign[],
      dropped: number[],
    ) => void)[] = [],
    signed: { id: number; word: TradeWord }[] = [];
  let bi = -1;
  forEachBuilding(data, heightfield, shape => {
    bi++;
    const list = byBuilding.get(bi);
    if (!list || !signable(shape)) return;
    const facade = streetFacade(shape, data, roads);
    if (!facade) return;
    // over a shopfront's glass, which has the entrance, so the sign needs no clearance of a house's door
    const front = shops.has(bi) ? shopfrontOf(bi, shape, facade) : null;
    const bottom = (front?.y1 ?? groundWindowTopY(shape.hi, shape.top)) + SIGN_ABOVE_WINDOWS_M;
    const h = Math.min(SIGN_MAX_H_M, signCeiling(shape) - bottom);
    if (h < SIGN_MIN_H_M - ROUNDING_M) return;
    const clear = front
      ? (_from: number, _to: number, along: number, _w: number, y: number, height: number) => ({
          along,
          y0: y,
          hh: height,
        })
      : doorClearance(
          shape,
          doorSpans(shape, facade, streetOf(shape.building.p, bi), outbuildingDoorsOf(shape, bi), styleOf(shape, bi)),
        );
    const seen = new Set<string>();
    const chosen = list
      .map(pi => ({ pi, p: pois[pi], sign: signFor(pois[pi]) as NonNullable<ReturnType<typeof signFor>> }))
      .sort((a, b) => PRIORITY.indexOf(a.p.k) - PRIORITY.indexOf(b.p.k) || a.p.i - b.p.i)
      .filter(c => !seen.has(c.sign.text) && seen.add(c.sign.text))
      .slice(0, Math.max(1, Math.floor(facade.len / MIN_SLOT_M)));
    chosen.sort((a, b) => a.p.i - b.p.i); // left to right in a stable order
    for (const c of chosen) signed.push({ id: c.p.i, word: c.sign.text });
    const slot = facade.len / chosen.length,
      building = bi;
    // placed once every building's signs are chosen: only those take one of their trade's few names (signNames)
    planned.push((names, gone, signs, dropped) =>
      chosen.forEach((c, k) => {
        if (gone.has(c.p.i)) return;
        // what the lettering needs, never past its slot
        const { text, small = null } = names.get(c.p.i) ?? { text: c.sign.text },
          look = signLook(c.p, c.sign.style),
          letters =
            small === null
              ? text.length * SIGN_LETTER_H
              : Math.max(text.length * SIGN_BIG_LETTER_H, small.length * SIGN_SMALL_LETTER_H),
          beside = look.layout === SignLayout.MARK || look.layout === SignLayout.STRIPES ? SIGN_BESIDE_H : 0,
          wanted = (letters + SIGN_PAD_H + beside) * h;
        const w = Math.max(SIGN_MIN_W_M, Math.min(slot - SIGN_MARGIN_M, wanted));
        const place = clear(slot * k, slot * (k + 1), slot * (k + 0.5), w, bottom, h);
        if (!place) {
          dropped.push(c.p.i);
          return;
        }
        const { along, y0, hh } = place;
        signs.push({
          poi: c.pi,
          building,
          text,
          small,
          look,
          x: facade.ax + facade.ux * along + facade.nx * SIGN_DEPTH_M,
          y: y0 + hh / 2,
          z: facade.az + facade.uz * along + facade.nz * SIGN_DEPTH_M,
          nx: facade.nx,
          nz: facade.nz,
          w,
          h: hh,
        });
      }),
    );
  });
  // A sign the door check leaves out (doorClearance) gives its name back: name the rest again and place them again. A
  // new name changes a sign's width, so another may drop; it stays out too, so each round leaves out more and it ends.
  const stations = stationNames(pois), // a station is named whether or not its wall is signed
    gone = new Set<number>();
  for (;;) {
    const names = new Map([...signNames(signed.filter(s => !gone.has(s.id))), ...stations]),
      signs: Sign[] = [],
      dropped: number[] = [];
    for (const place of planned) place(names, gone, signs, dropped);
    if (!dropped.length) return signs;
    for (const id of dropped) gone.add(id);
  }
}

/**
 * The glazed front of each building that holds a mapped shop (#1342), on the wall that faces its street, as the shop's
 * sign is: the ground floor's windows there give way to glass and an entrance. The render code draws them
 * (render/shopfronts.ts) and leaves the house's own door and canopy off these buildings. A shop with no wall that
 * takes one keeps its windows and its door.
 */
export function planShopfronts(
  data: Pick<WorldData, 'b' | 'r' | 'poi'>,
  heightfield: Pick<Heightfield, 'heightAt'>,
  roads: FurnitureInput['roads'],
): Shopfront[] {
  const shops = [...shopBuildings(data.poi ?? [])].filter(bi => bi < data.b.length).sort((a, b) => a - b),
    fronts: Shopfront[] = [];
  forEachBuilding(
    data,
    heightfield,
    (shape, bi) => {
      if (!signable(shape)) return;
      const facade = streetFacade(shape, data, roads),
        front = facade && shopfrontOf(bi, shape, facade);
      if (front) fronts.push(front);
    },
    shops,
  );
  return fronts;
}
