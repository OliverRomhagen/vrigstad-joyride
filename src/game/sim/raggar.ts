// Raggarpoäng (#464): how much of a raggare's car it is, 0 to 10, from its looks. Plain data and pure rules (no three.js, no DOM).
// The points live in two places and nowhere else: each part option's own `raggar` (sim/parts/), and the paint and decal table below.
// #441's upgrades (engine, springs, body) are about driving, not looks, so they give none.
import type { CarParts, PartShelf } from './car-part-types';
import { optionOf, PART_SHELVES } from './car-parts';
import { DECALS, type Decal, isMetallicPaint, WORKSHOP_PAINTS } from './paint-jobs';

/** The style points of Plåt-Pelle's paint and decals, the same way every part option has its own. */
export const PAINT_POINTS = {
  /** one of his special paints (a colour no car is born with) */
  WORKSHOP: 1,
  /** his metallic one, which shines */
  METALLIC: 2,
  /** by decal */
  DECAL: { [DECALS.FLAMES]: 3, [DECALS.STRIPES]: 2, [DECALS.RALLY_NUMBER]: 2 } as Readonly<Record<Decal, number>>,
} as const;

/** The sum of points that rates a full 10: the rest is clamped. About a car with every shelf fitted with the loud option. */
export const RAGGAR_FULL_POINTS = 15;
export const RAGGAR_MAX = 10;

/** How far from the car a standing pedestrian glances at it (m), at 0 and then up to this much more at 10. */
export const GLANCE_BASE_M = 8;
export const GLANCE_RAGGAR_M = 12;
/** A police car's suspicion fills this much faster, at a full 10 (a share: 0.3 is 30 % faster; sight time falls by its inverse). */
const RECOGNITION_RAGGAR_GAIN = 0.43;

type Styled = { color: string; decal: Decal | null; parts: CarParts };

/** The points of a car's paint and decal. */
function paintPoints(color: string, decal: Decal | null): number {
  let n = 0;
  if (WORKSHOP_PAINTS.some(p => p.paint === color))
    n += isMetallicPaint(color) ? PAINT_POINTS.METALLIC : PAINT_POINTS.WORKSHOP;
  if (decal) n += PAINT_POINTS.DECAL[decal];
  return n;
}

/** The points of the parts worn; `shelves` is there for a test's own. */
function partPoints(parts: CarParts, shelves: readonly PartShelf[] = PART_SHELVES): number {
  let n = 0;
  for (const shelf of shelves) n += optionOf(shelf, parts[shelf.slot])?.raggar ?? 0;
  return n;
}

/** The Raggarpoäng, 0 to 10 in tenths: the points of the parts, the paint and the decal, scaled so RAGGAR_FULL_POINTS is 10. */
export function raggarOf(car: Styled, shelves: readonly PartShelf[] = PART_SHELVES): number {
  const sum = partPoints(car.parts, shelves) + paintPoints(car.color, car.decal);
  return Math.min(RAGGAR_MAX, Math.round((sum / RAGGAR_FULL_POINTS) * RAGGAR_MAX * 10) / 10);
}

/** How far a standing pedestrian glances at a car rated `raggar` (m). */
export const glanceRangeM = (raggar: number) => GLANCE_BASE_M + (GLANCE_RAGGAR_M * clampRating(raggar)) / RAGGAR_MAX;

/** What a police car's suspicion fills by, times, for a car rated `raggar`: 1 at 0. */
export const recognitionK = (raggar: number) => 1 + (RECOGNITION_RAGGAR_GAIN * clampRating(raggar)) / RAGGAR_MAX;

const clampRating = (r: number) => Math.max(0, Math.min(RAGGAR_MAX, r));
