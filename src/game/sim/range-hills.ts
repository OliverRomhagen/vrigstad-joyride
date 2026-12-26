// The shooting range's earth banks as mounds in the ground (src/world/mounds.ts): the backstop at the strip's far end and
// the banks along the lanes. They are part of the terrain, heaped on the water's cut, so a player walks up them, a car or
// a motocross rides up their long ends and jumps off, and the physics world builds its ground from their refined cells
// (`fineGround`), so a shot stops in them. The layout is in shooting-range.ts. Pure: no three.js, no DOM.
import type { TerrainCut } from '#world/heightfield';
import {
  type Mound,
  type MoundFrame,
  moundBox,
  moundFoot,
  moundsAt,
  type Pad,
  padBox,
  withMounds,
  withPads,
} from '#world/mounds';
import { BANK, DOWN, PAVILION, RANGE_X, RANGE_Z, rangeAt, SIDE_BANKS } from './shooting-range';

/** the range's frame as a mound's: from the firing line's middle, down the lanes, across them to the left */
const RANGE_FRAME: MoundFrame = { x: RANGE_X, z: RANGE_Z, down: DOWN };
/** half the side banks' top across the lanes: a ridge, not a flat top (m) */
const RIDGE_HALF_M = 0.5;

export const HILLS: readonly Mound[] = [
  {
    frame: RANGE_FRAME,
    acrossFromM: BANK.acrossM - BANK.widthM / 2,
    acrossToM: BANK.acrossM + BANK.widthM / 2,
    downFromM: BANK.downM - BANK.depthM / 2,
    downToM: BANK.downM + BANK.depthM / 2,
    heightM: BANK.heightM,
    flankAcrossM: BANK.flankAcrossM,
    flankDownM: BANK.flankDownM,
    seed: 0,
  },
  ...SIDE_BANKS.map((b, k) => ({
    frame: RANGE_FRAME,
    acrossFromM: b.acrossM - RIDGE_HALF_M,
    acrossToM: b.acrossM + RIDGE_HALF_M,
    downFromM: b.downFromM,
    downToM: b.downToM,
    heightM: b.heightM,
    flankAcrossM: b.flankAcrossM,
    flankDownM: b.flankDownM,
    seed: k + 1,
  })),
];

/** How far the range's hills stand above the ground at the world point (x, z) (m): 0 off them. */
export function rangeHillAt(x: number, z: number) {
  return moundsAt(HILLS, x, z);
}

/** every hill's foot in the range's frame, as HILLS lists them: nothing it stands on is outside it */
export const HILL_FEET = HILLS.map(moundFoot);

/**
 * each hill's foot as a box in the world (x0, z0, x1, z1): the physics world builds its ground there from the refined
 * cells (`fineGround`)
 */
export const HILL_BOXES = HILLS.map(moundBox);

/** room on the pavilion's pad round its floor: at the sides and back, and in front, where you stand at the bench (m) */
const PAD_ROUND_M = 0.5,
  PAD_FRONT_M = 1.5,
  /** the pad eases back into the slope over this much round it (m) */
  PAD_BLEND_M = 3;

/**
 * The ground levelled under the pavilion, so its floor lies on it instead of a slope poking through: about the floor's
 * middle, at the height the ground has there, which is where the pavilion is drawn.
 */
export const PADS: readonly Pad[] = [
  {
    frame: { ...rangeAt(PAVILION.acrossM, PAVILION.downM + PAD_FRONT_M / 2 - PAD_ROUND_M / 2), down: DOWN },
    halfAcrossM: PAVILION.widthM / 2 + PAD_ROUND_M,
    halfDownM: (PAVILION.depthM + PAD_ROUND_M + PAD_FRONT_M) / 2,
    blendM: PAD_BLEND_M,
  },
];

/**
 * every box in the world (x0, z0, x1, z1) where the range changes the ground, its hills and its pad: the physics world
 * builds its ground there from the refined cells (`fineGround`)
 */
export const RANGE_GROUND_BOXES = [...HILL_BOXES, ...PADS.map(padBox)];

/** `cut` with the range's pad levelled and its hills heaped on what it leaves: the terrain's cut, the water's, with both added. */
export function withRangeHills(cut: TerrainCut): TerrainCut {
  return withMounds(withPads(cut, PADS), HILLS);
}
