// Raggarpoäng (#464): how much of a raggare's car it is, 0 to 10, from its looks. Plain data and pure rules (no three.js, no DOM).
// The points live in two places and nowhere else: each part option's own `raggar` (sim/parts/), and the paint and decal table below.
// #441's upgrades (engine, springs, body) are about driving, not looks, so they give none.
import type { CarParts, PartShelf } from './car-part-types';
import { optionOf, PART_SHELVES } from './car-parts';
import { DECALS, type Decal, FRESH_COLOURS, isMetallicPaint, takesDecal } from './paint-jobs';
import { type CarType, specFor } from './vehicle-spec';

/** The style points of Plåt-Pelle's paint and decals, the same way every part option has its own. */
export const PAINT_POINTS = {
  /** a colour no car of the type is born in (its own, or his lot's): one of his special paints, or one he mixes to order */
  WORKSHOP: 1,
  /** his metallic one, which shines */
  METALLIC: 2,
  /** by decal */
  DECAL: { [DECALS.FLAMES]: 3, [DECALS.STRIPES]: 2, [DECALS.RALLY_NUMBER]: 2 } satisfies Readonly<
    Record<Decal, number>
  >,
} as const;

export const RAGGAR_MAX = 10;

/** How far from the car a standing pedestrian glances at it (m), at 0 and then up to this much more at 10. */
export const GLANCE_BASE_M = 8;
export const GLANCE_RAGGAR_M = 12;
/** A police car's suspicion fills this much faster, at a full 10 (a share: 0.3 is 30 % faster; sight time falls by its inverse). */
const RECOGNITION_RAGGAR_GAIN = 0.43;

type Styled = { type: CarType; color: string; decal: Decal | null; parts: CarParts };

/** The points of a car's paint and decal: a colour the car can't be born in, its type's own or his lot's, is his work, listed or mixed. */
function paintPoints(type: CarType, color: string, decal: Decal | null): number {
  let n = 0;
  if (!specFor(type).cols.includes(color) && !FRESH_COLOURS.includes(color))
    n += isMetallicPaint(color) ? PAINT_POINTS.METALLIC : PAINT_POINTS.WORKSHOP;
  if (decal) n += PAINT_POINTS.DECAL[decal];
  return n;
}

/** The points of the parts worn on the shelves that fit the car. */
function partPoints(type: CarType, parts: CarParts, shelves: readonly PartShelf[]): number {
  let n = 0;
  for (const shelf of shelves) if (shelf.fits(type)) n += optionOf(shelf, parts[shelf.slot])?.raggar ?? 0;
  return n;
}

const loudestDecal = Math.max(...Object.values(PAINT_POINTS.DECAL));
// the full marks worked out so far, by shelf list and car type: the catalogue doesn't change while the game runs
const fullPointsByShelves = new WeakMap<readonly PartShelf[], Map<CarType, number>>();

/**
 * The points that rate a car of this type a full 10: the loudest option of every shelf that fits it, his metallic paint, and the
 * loudest decal where he paints one. Taken from the catalogue, so every type can reach 10 and a new shelf moves only the types it fits.
 */
export function fullPointsFor(type: CarType, shelves: readonly PartShelf[] = PART_SHELVES): number {
  let byType = fullPointsByShelves.get(shelves);
  if (!byType) {
    byType = new Map();
    fullPointsByShelves.set(shelves, byType);
  }
  let n = byType.get(type);
  if (n === undefined) {
    n = PAINT_POINTS.METALLIC + (takesDecal(type) ? loudestDecal : 0);
    for (const shelf of shelves) if (shelf.fits(type)) n += Math.max(0, ...shelf.options.map(o => o.raggar));
    byType.set(type, n);
  }
  return n;
}

/** The Raggarpoäng, 0 to 10 in tenths: the points of the parts, the paint and the decal, scaled so the type's full points are 10. `shelves` is there for a test's own. */
export function raggarOf(car: Styled, shelves: readonly PartShelf[] = PART_SHELVES): number {
  const sum = partPoints(car.type, car.parts, shelves) + paintPoints(car.type, car.color, car.decal);
  return Math.min(RAGGAR_MAX, Math.round((sum / fullPointsFor(car.type, shelves)) * RAGGAR_MAX * 10) / 10);
}

/** How far a standing pedestrian glances at a car rated `raggar` (m). */
export const glanceRangeM = (raggar: number) => GLANCE_BASE_M + (GLANCE_RAGGAR_M * clampRating(raggar)) / RAGGAR_MAX;

/** What a police car's suspicion fills by, times, for a car rated `raggar`: 1 at 0. */
export const recognitionK = (raggar: number) => 1 + (RECOGNITION_RAGGAR_GAIN * clampRating(raggar)) / RAGGAR_MAX;

const clampRating = (r: number) => Math.max(0, Math.min(RAGGAR_MAX, r));
