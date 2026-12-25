// Generic shop signs for the buildings that hold a mapped business or service (#798). Pure: no three.js. Where a sign
// goes is decided here; src/game/render/signs.ts draws it. The words are Swedish, generic and never a name or a brand
// from the data (docs/plans/style-and-tone.md): `Livs`, not the supermarket's chain.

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
import { hashInts } from '#world/random';
import type { RoadNetwork } from '#world/roads';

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
/** what rounding may take off a room made exactly SIGN_MIN_H_M tall, as a shopfront's glass leaves under the next storey (m) */
const ROUNDING_M = 1e-6;
/** the sign stands this far off the wall (m) */
const SIGN_OFF_M = 0.08;
const SIGN_MARGIN_M = 0.4;
/** a sign is at least this wide (m), and no wider than its word needs: about this much per letter */
const SIGN_MIN_W_M = 1.4;
const SIGN_LETTER_M = 0.42;
/** a sign on a long facade grows to at most this many times the width its word needs */
const SIGN_GROWTH = 1.8;
/** two signs on one facade each get at least this much of it (m) */
const MIN_SLOT_M = 2.2;
/** wall top above the ground floor windows: where the wall ends, the eave takes over (m) */
const WALL_TOP_MARGIN_M = 0.05;
/** a sign keeps this far clear of a front door's frame, along the wall and above it (m) */
const SIGN_DOOR_GAP_M = 0.1;

/** The look of a sign: its board and its letters, sRGB. Restrained, and apart for each sort of place */
export interface SignStyle {
  board: number;
  text: number;
}

export interface Sign {
  /** index in WorldData.poi, and in WorldData.b of the building it is on */
  poi: number;
  building: number;
  text: string;
  style: SignStyle;
  /** the middle of the board, on the wall's skin (m) */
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

const STYLES = {
  fuel: { board: 0x3a3f47, text: 0xe6c35a },
  food: { board: 0x4a6b3a, text: 0xf2ecd8 },
  pharmacy: { board: 0x2d6a5e, text: 0xf2f2ea },
  eat: { board: 0x7a3b2e, text: 0xf1e4c8 },
  bank: { board: 0x2e4a6b, text: 0xe8e8e0 },
  public: { board: 0x4a4a6b, text: 0xeeeadf },
  health: { board: 0x3a6b7a, text: 0xf2f2ea },
  stay: { board: 0x5a4632, text: 0xf0e6cc },
  shop: { board: 0x6b5a3a, text: 0xf0e6cc },
  service: { board: 0x4a4f55, text: 0xe8e8e0 },
} as const satisfies Record<string, SignStyle>;

/** The sign's word and look for a POI, or null where a building needs no sign (a church, a market square, an office). */
export function signFor(poi: Pick<Poi, 'k' | 's' | 't'>): { text: string; style: SignStyle } | null {
  const s = poi.s;
  const pick = (text: string, style: SignStyle) => ({ text, style });
  switch (poi.k) {
    case PoiKind.FUEL:
      return pick('Bensin', STYLES.fuel);
    case PoiKind.FOOD_SHOP:
      return pick({ bakery: 'Bageri', kiosk: 'Kiosk' }[s] ?? 'Livs', STYLES.food);
    case PoiKind.SHOP:
      return pick(
        {
          hairdresser: 'Frisör',
          florist: 'Blommor',
          antiques: 'Antik',
          charity: 'Second Hand',
          second_hand: 'Second Hand',
          fabric: 'Tyg',
          sports: 'Sport',
          clothes: 'Kläder',
        }[s] ?? 'Butik',
        STYLES.shop,
      );
    case PoiKind.PHARMACY:
      return pick('Apotek', STYLES.pharmacy);
    case PoiKind.RESTAURANT:
      return pick(
        s === 'pub' || s === 'bar'
          ? 'Pub'
          : poi.t?.cuisine?.split(';').includes('pizza') || /^pizza/.test(poi.t?.cuisine ?? '')
            ? 'Pizzeria'
            : s === 'fast_food'
              ? 'Snabbmat'
              : 'Restaurang',
        STYLES.eat,
      );
    case PoiKind.CAFE:
      return pick(s === 'ice_cream' ? 'Glass' : 'Café', STYLES.eat);
    case PoiKind.BANK:
      return pick(s === 'atm' ? 'Bankomat' : 'Bank', STYLES.bank);
    case PoiKind.POST:
      return pick('Post', STYLES.public);
    case PoiKind.LIBRARY:
      return pick('Bibliotek', STYLES.public);
    case PoiKind.SCHOOL:
      return pick(s === 'kindergarten' ? 'Förskola' : 'Skola', STYLES.public);
    case PoiKind.HEALTH:
      return pick(
        { dentist: 'Tandläkare', veterinary: 'Veterinär', hospital: 'Sjukhus' }[s] ?? 'Vårdcentral',
        STYLES.health,
      );
    case PoiKind.LODGING:
      return pick(s === 'hotel' ? 'Hotell' : 'Logi', STYLES.stay);
    case PoiKind.CULTURE:
      return s === 'museum' ? pick('Museum', STYLES.public) : s === 'gallery' ? pick('Galleri', STYLES.public) : null;
    case PoiKind.CIVIC:
      return s === 'police' ? pick('Polis', STYLES.public) : null;
    case PoiKind.SERVICE:
      return s === 'car_wash' ? pick('Biltvätt', STYLES.service) : null;
    case PoiKind.STATION:
      return pick('Station', STYLES.public);
    default:
      return null; // worship
  }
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
  const room = signCeiling(shape) - SIGN_MIN_H_M - SIGN_ABOVE_WINDOWS_M;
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
 * facade share it side by side, the ones that don't fit are left out; the same word twice on one building is one sign.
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
  const signs: Sign[] = [],
    streetOf = doorStreets(data, roads); // the street each door faces, as the render code asks it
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
    const slot = facade.len / chosen.length;
    chosen.forEach((c, k) => {
      // the word's own width, grown on a long facade (up to SIGN_GROWTH times, to a third of it), never past its slot
      const wanted = c.sign.text.length * SIGN_LETTER_M + 0.6;
      const w = Math.max(
        SIGN_MIN_W_M,
        Math.min(slot - SIGN_MARGIN_M, Math.max(wanted, Math.min(wanted * SIGN_GROWTH, slot / 3))),
      );
      const place = clear(slot * k, slot * (k + 1), slot * (k + 0.5), w, bottom, h);
      if (!place) return;
      const { along, y0, hh } = place;
      signs.push({
        poi: c.pi,
        building: bi,
        text: c.sign.text,
        style: c.sign.style,
        x: facade.ax + facade.ux * along + facade.nx * SIGN_OFF_M,
        y: y0 + hh / 2,
        z: facade.az + facade.uz * along + facade.nz * SIGN_OFF_M,
        nx: facade.nx,
        nz: facade.nz,
        w,
        h: hh,
      });
    });
  });
  return signs;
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
