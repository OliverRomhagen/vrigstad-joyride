// Generic shop signs for the buildings that hold a mapped business or service (#798). Pure: no three.js. Where a sign
// goes is decided here; src/game/render/signs.ts draws it. The words are Swedish, generic and never a name or a brand
// from the data (docs/plans/style-and-tone.md): `Livs`, not the supermarket's chain.

import { type BuildingShape, forEachBuilding, groundWindowTopY, HOUSE_MIN_M2, WALL_EAVE_M } from '#world/buildings';
import { BuildingKind, type Poi, PoiKind, PoiMatch, RoadClass, RoadUse, type WorldData } from '#world/data';
import type { Heightfield } from '#world/heightfield';
import { segmentDistance, segmentParam } from '#world/polygon';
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
function streetFacade(
  shape: BuildingShape,
  data: Pick<WorldData, 'r'>,
  roads: Pick<RoadNetwork, 'forEachSegmentNear' | 'lines'>,
): Facade | null {
  const { ring, winding } = shape;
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

/**
 * One sign for each POI that is surely in its building (the same OSM element, or inside its footprint: not the nearest-
 * building guess), on the building's facade towards the street, above the ground floor's windows. Several on one
 * facade share it side by side, the ones that don't fit are left out; the same word twice on one building is one sign.
 */
export function planSigns(
  data: WorldData,
  heightfield: Pick<Heightfield, 'heightAt'>,
  roads: Pick<RoadNetwork, 'forEachSegmentNear' | 'lines'>,
): Sign[] {
  const pois = data.poi ?? [];
  const byBuilding = new Map<number, number[]>();
  pois.forEach((p, pi) => {
    if (p.b === undefined || p.m === PoiMatch.NEAREST || !signFor(p)) return;
    byBuilding.set(p.b, [...(byBuilding.get(p.b) ?? []), pi]);
  });
  const signs: Sign[] = [];
  let bi = -1;
  forEachBuilding(data, heightfield, shape => {
    bi++;
    const list = byBuilding.get(bi);
    if (!list || !signable(shape)) return;
    const bottom = groundWindowTopY(shape.hi, shape.top) + SIGN_ABOVE_WINDOWS_M;
    const room = shape.top - WALL_EAVE_M - WALL_TOP_MARGIN_M - bottom;
    const h = Math.min(SIGN_MAX_H_M, room);
    if (h < SIGN_MIN_H_M) return;
    const facade = streetFacade(shape, data, roads);
    if (!facade) return;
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
      const along = slot * (k + 0.5);
      signs.push({
        poi: c.pi,
        building: bi,
        text: c.sign.text,
        style: c.sign.style,
        x: facade.ax + facade.ux * along + facade.nx * SIGN_OFF_M,
        y: bottom + h / 2,
        z: facade.az + facade.uz * along + facade.nz * SIGN_OFF_M,
        nx: facade.nx,
        nz: facade.nz,
        w,
        h,
      });
    });
  });
  return signs;
}
