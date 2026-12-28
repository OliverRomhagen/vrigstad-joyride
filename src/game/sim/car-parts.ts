// Plåt-Pelle's car parts (#454): what a car can be fitted with besides his upgrades and paints (rims first). Plain data and pure rules
// (no three.js, no DOM). A car carries the parts it wears in `parts`: slot -> option id, a missing slot is the stock part.
//
// A new part is one file in sim/parts/ (its shelf: the options, their prices and what he says), one line in PART_SHELVES below and its
// slot in PART_SLOTS, plus one drawer in render/car-parts/ (PART_DRAWERS is a Record over the slots, so the typecheck asks for it).
// The garage, the lift's jobs and the test hook read the catalogue and need no change.
import type { CarParts, PartEffect, PartOption, PartSets, PartShelf, PartSlot } from './car-part-types';
import { BASS_BOX } from './parts/bass-box';
import { BIKE_GRAPHICS } from './parts/bike-graphics';
import { BIKE_NUMBER } from './parts/bike-number';
import { BIKE_PLASTICS } from './parts/bike-plastics';
import { BIKE_RIMS } from './parts/bike-rims';
import { BIKE_SUSPENSION } from './parts/bike-suspension';
import { BIKE_TYRES } from './parts/bike-tyres';
import { BODY_KIT_SHELVES } from './parts/body-kit';
import { BRAKES } from './parts/brakes';
import { DICE } from './parts/epa-dice';
import { LGF } from './parts/epa-lgf';
import { EXHAUST } from './parts/exhaust';
import { FINISH } from './parts/finish';
import { GEARBOX } from './parts/gearbox';
import { HORN } from './parts/horn';
import { HEADLIGHTS, TAIL_LIGHTS } from './parts/lamps';
import { NEON } from './parts/neon';
import { PIPE } from './parts/pipe';
import { RIMS } from './parts/rims';
import { ROOF } from './parts/roof';
import { SMOKE } from './parts/smoke';
import { SPOILER } from './parts/spoiler';
import { SPROCKET } from './parts/sprocket';
import { STICKER } from './parts/sticker';
import { SUSPENSION } from './parts/suspension';
import { TINT } from './parts/tint';
import { TUNE_PRESET } from './parts/tune-presets';
import { TUNE_BRAKES, TUNE_GEARING, TUNE_SPRINGS, TUNE_STEERING } from './parts/tuning';
import { TURBO } from './parts/turbo';
import { TYRES } from './parts/tyres';
import { UNDERHOOD } from './parts/underhood';
import { VINYL } from './parts/vinyl';
import type { CarType } from './vehicle-spec';

/** Every shelf, in the order the garage lists them. */
export const PART_SHELVES: readonly PartShelf[] = [
  RIMS,
  LGF,
  DICE,
  FINISH,
  VINYL,
  STICKER,
  SPOILER,
  ROOF,
  ...BODY_KIT_SHELVES,
  EXHAUST,
  TINT,
  HEADLIGHTS,
  TAIL_LIGHTS,
  TURBO,
  GEARBOX,
  BRAKES,
  TYRES,
  TUNE_SPRINGS,
  TUNE_GEARING,
  TUNE_BRAKES,
  TUNE_STEERING,
  TUNE_PRESET,
  BIKE_SUSPENSION,
  SPROCKET,
  BIKE_TYRES,
  PIPE,
  SMOKE,
  UNDERHOOD,
  SUSPENSION,
  NEON,
  HORN,
  BASS_BOX,
  BIKE_PLASTICS,
  BIKE_GRAPHICS,
  BIKE_NUMBER,
  BIKE_RIMS,
];

export const shelfFor = (slot: string): PartShelf | undefined => PART_SHELVES.find(s => s.slot === slot);
export const isPartSlot = (name: string): name is PartSlot => PART_SHELVES.some(s => s.slot === name);
/** The shelves that fit a car type. */
export const partsFor = (type: CarType): readonly PartShelf[] => PART_SHELVES.filter(s => s.fits(type));
export const optionOf = (shelf: PartShelf, id: string | undefined): PartOption | undefined =>
  id === undefined ? undefined : shelf.options.find(o => o.id === id);
/** The option a car wears in a slot, or undefined for the stock part. */
export const partOf = (c: { parts: CarParts }, slot: PartSlot): PartOption | undefined => {
  const shelf = shelfFor(slot);
  return shelf && optionOf(shelf, c.parts[slot]);
};

/** The product of an effect over the parts worn; `shelves` is there for a test's own. */
export function effectOf(
  parts: CarParts | undefined,
  effect: PartEffect,
  shelves: readonly PartShelf[] = PART_SHELVES,
) {
  let k = 1;
  if (!parts) return k;
  for (const shelf of shelves) k *= optionOf(shelf, parts[shelf.slot])?.effects?.[effect] ?? 1;
  return k;
}

/** `parts` with a preset's slots set (null takes the part off). A new object, as the car's `parts` always is. */
export function withSets(parts: CarParts, sets: PartSets): CarParts {
  const out: CarParts = { ...parts };
  for (const [slot, id] of Object.entries(sets) as [PartSlot, string | null][]) {
    if (id === null) delete out[slot];
    else out[slot] = id;
  }
  return out;
}
/** Whether `parts` already wear everything a preset sets. */
export const hasSets = (parts: CarParts, sets: PartSets) =>
  (Object.entries(sets) as [PartSlot, string | null][]).every(([slot, id]) => (parts[slot] ?? null) === id);
/** How much higher a car's roof is to stand on with its parts fitted (m): the sum of what its options raise it by. */
export function roofRiseOf(parts: CarParts | undefined, shelves: readonly PartShelf[] = PART_SHELVES) {
  let rise = 0;
  if (parts) for (const shelf of shelves) rise += optionOf(shelf, parts[shelf.slot])?.roofRiseM ?? 0;
  return rise;
}
