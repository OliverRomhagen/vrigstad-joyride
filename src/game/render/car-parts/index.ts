// How each part looks on a car's loaded model (#454). A drawer restyles the model for an option id, or puts the stock part back for null.
// PART_DRAWERS is a Record over every slot, so a new slot in sim/car-part-types.ts doesn't typecheck until it has its drawer.
import type * as THREE from 'three';
import { PART_SLOTS, type PartSlot } from '#game/sim/car-part-types';
import { BIKE_GRAPHICS_DRAWER, BIKE_NUMBER_DRAWER, BIKE_PLASTICS_DRAWER, BIKE_RIMS_DRAWER } from './bike-drawers';
import { DICE_DRAWER } from './epa-dice';
import { LGF_DRAWER } from './epa-lgf';
import { NEON_DRAWER } from './neon';
import { RIMS_DRAWER } from './rims';

/** What a drawer works on: the model, and the car's own materials, which the car frees when it goes (clone before changing a shared one). */
export interface PartTarget {
  root: THREE.Object3D;
  materials: Set<THREE.Material>;
}
/** What a moving part reads each frame. One object, rewritten before every call (no allocation in the loop). */
export interface PartFrame {
  timeS: number; // the renderer's clock
  dt: number;
  calm: boolean; // reduced motion: a moving part holds still
  longAcc: number; // the car's acceleration along its nose (m/s², forward positive), from its speed
  latAcc: number; // across it (m/s², right positive), from its speed and yaw rate
}
export interface PartDrawer {
  /** Draws option `id` of the slot on the model, or the stock part when null. Called again whenever the id changes, never every frame. */
  apply(target: PartTarget, id: string | null): void;
  /** Every frame for a car that wears option `id` of the slot (one with nothing to animate leaves it out). */
  tick?(target: PartTarget, id: string, frame: PartFrame): void;
}

// The suspension changes no mesh: the body's ride height and its hop are BodyMotion's (render/body-motion.ts), set from the car's parts by CarMeshes
const NO_MESH_DRAWER: PartDrawer = { apply() {} };

export const PART_DRAWERS: Readonly<Record<PartSlot, PartDrawer>> = {
  [PART_SLOTS.RIMS]: RIMS_DRAWER,
  [PART_SLOTS.LGF]: LGF_DRAWER,
  [PART_SLOTS.DICE]: DICE_DRAWER,
  [PART_SLOTS.SUSPENSION]: NO_MESH_DRAWER,
  [PART_SLOTS.BIKE_PLASTICS]: BIKE_PLASTICS_DRAWER,
  [PART_SLOTS.BIKE_GRAPHICS]: BIKE_GRAPHICS_DRAWER,
  [PART_SLOTS.BIKE_NUMBER]: BIKE_NUMBER_DRAWER,
  [PART_SLOTS.BIKE_RIMS]: BIKE_RIMS_DRAWER,
  [PART_SLOTS.NEON]: NEON_DRAWER,
};
