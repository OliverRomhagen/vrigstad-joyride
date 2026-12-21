// How each part looks on a car's loaded model (#454). A drawer restyles the model for an option id, or puts the stock part back for null.
// PART_DRAWERS is a Record over every slot, so a new slot in sim/car-part-types.ts doesn't typecheck until it has its drawer.
import type * as THREE from 'three';
import type { Lamp } from '#game/render/lamp-look';
import { PART_SLOTS, type PartSlot } from '#game/sim/car-part-types';
import { BIKE_GRAPHICS_DRAWER, BIKE_NUMBER_DRAWER, BIKE_PLASTICS_DRAWER, BIKE_RIMS_DRAWER } from './bike-drawers';
import { FINISH_DRAWER } from './finish';
import { HEADLIGHTS_DRAWER, TAIL_LIGHTS_DRAWER } from './lamps';
import { NEON_DRAWER } from './neon';
import { RIMS_DRAWER } from './rims';
import { STICKER_DRAWER } from './sticker';
import { TINT_DRAWER } from './tint';
import { VINYL_DRAWER } from './vinyl';

/** What a drawer works on: the model, and the car's own materials, which the car frees when it goes (clone before changing a shared one). */
export interface PartTarget {
  root: THREE.Object3D;
  materials: Set<THREE.Material>;
  /** The model's lamps as the vehicle visuals light them (#460): a drawer may swap a record's `off` and `lit` materials, then set its `look` to off and the mesh's material to `off`. */
  lamps: Lamp[];
  /** The lit variants of a lamp's `off` material, made once and kept (never dispose them); `colour` overrides the group's usual glow, `intensityScale` dims its running look only (a brake light stays full). Cached by `off` alone: the first colour and scale asked for a material stay, so give each restyled material its own. */
  lit(lamp: Lamp, off: THREE.Material, colour?: number, intensityScale?: number): Lamp['lit'];
}
export interface PartDrawer {
  /** Draws option `id` of the slot on the model, or the stock part when null. Called again whenever the id changes, never every frame. */
  apply(target: PartTarget, id: string | null): void;
  /** Frees what the drawer made for this model that the car's materials don't own (geometry), when the car goes. */
  release?(root: THREE.Object3D): void;
}

/** For the parts that change no mesh: Pelle's performance parts (the drivetrain is under the car, no model has a part to show), and the
 * suspension, whose ride height and hop are BodyMotion's (render/body-motion.ts), set from the car's parts by CarMeshes. */
const UNDRAWN: PartDrawer = { apply() {} };

export const PART_DRAWERS: Readonly<Record<PartSlot, PartDrawer>> = {
  [PART_SLOTS.RIMS]: RIMS_DRAWER,
  [PART_SLOTS.FINISH]: FINISH_DRAWER,
  [PART_SLOTS.VINYL]: VINYL_DRAWER,
  [PART_SLOTS.STICKER]: STICKER_DRAWER,
  [PART_SLOTS.TINT]: TINT_DRAWER,
  [PART_SLOTS.HEADLIGHTS]: HEADLIGHTS_DRAWER,
  [PART_SLOTS.TAIL_LIGHTS]: TAIL_LIGHTS_DRAWER,
  [PART_SLOTS.TURBO]: UNDRAWN,
  [PART_SLOTS.GEARBOX]: UNDRAWN,
  [PART_SLOTS.BRAKES]: UNDRAWN,
  [PART_SLOTS.TYRES]: UNDRAWN,
  [PART_SLOTS.SUSPENSION]: UNDRAWN,
  [PART_SLOTS.BIKE_PLASTICS]: BIKE_PLASTICS_DRAWER,
  [PART_SLOTS.BIKE_GRAPHICS]: BIKE_GRAPHICS_DRAWER,
  [PART_SLOTS.BIKE_NUMBER]: BIKE_NUMBER_DRAWER,
  [PART_SLOTS.BIKE_RIMS]: BIKE_RIMS_DRAWER,
  [PART_SLOTS.NEON]: NEON_DRAWER,
};
