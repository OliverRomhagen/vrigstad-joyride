// How each part looks on a car's loaded model (#454). A drawer restyles the model for an option id, or puts the stock part back for null.
// PART_DRAWERS is a Record over every slot, so a new slot in sim/car-part-types.ts doesn't typecheck until it has its drawer.
import type * as THREE from 'three';
import { PART_SLOTS, type PartSlot } from '#game/sim/car-part-types';
import { BIKE_GRAPHICS_DRAWER, BIKE_NUMBER_DRAWER, BIKE_PLASTICS_DRAWER, BIKE_RIMS_DRAWER } from './bike-drawers';
import { NEON_DRAWER } from './neon';
import { RIMS_DRAWER } from './rims';

/** What a drawer works on: the model, and the car's own materials, which the car frees when it goes (clone before changing a shared one). */
export interface PartTarget {
  root: THREE.Object3D;
  materials: Set<THREE.Material>;
}
export interface PartDrawer {
  /** Draws option `id` of the slot on the model, or the stock part when null. Called again whenever the id changes, never every frame. */
  apply(target: PartTarget, id: string | null): void;
}

/** For the parts that change no mesh: Pelle's performance parts (the drivetrain is under the car, no model has a part to show), and the
 * suspension, whose ride height and hop are BodyMotion's (render/body-motion.ts), set from the car's parts by CarMeshes. */
const UNDRAWN: PartDrawer = { apply() {} };

export const PART_DRAWERS: Readonly<Record<PartSlot, PartDrawer>> = {
  [PART_SLOTS.RIMS]: RIMS_DRAWER,
  [PART_SLOTS.TURBO]: UNDRAWN,
  [PART_SLOTS.GEARBOX]: UNDRAWN,
  [PART_SLOTS.BRAKES]: UNDRAWN,
  [PART_SLOTS.TYRES]: UNDRAWN,
  [PART_SLOTS.TUNE_SPRINGS]: UNDRAWN, // the bench's settings are numbers, nothing on the car shows them
  [PART_SLOTS.TUNE_GEARING]: UNDRAWN,
  [PART_SLOTS.TUNE_BRAKES]: UNDRAWN,
  [PART_SLOTS.TUNE_STEERING]: UNDRAWN,
  [PART_SLOTS.TUNE_PRESET]: UNDRAWN,
  [PART_SLOTS.SUSPENSION]: UNDRAWN,
  [PART_SLOTS.BIKE_PLASTICS]: BIKE_PLASTICS_DRAWER,
  [PART_SLOTS.BIKE_GRAPHICS]: BIKE_GRAPHICS_DRAWER,
  [PART_SLOTS.BIKE_NUMBER]: BIKE_NUMBER_DRAWER,
  [PART_SLOTS.BIKE_RIMS]: BIKE_RIMS_DRAWER,
  [PART_SLOTS.NEON]: NEON_DRAWER,
};
