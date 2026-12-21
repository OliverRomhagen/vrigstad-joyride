// How each part looks on a car's loaded model (#454). A drawer restyles the model for an option id, or puts the stock part back for null.
// PART_DRAWERS is a Record over every slot, so a new slot in sim/car-part-types.ts doesn't typecheck until it has its drawer.
import type * as THREE from 'three';
import type { VehicleKit, VehicleLamps } from '#game/render/vehicle-registry';
import { PART_SLOTS, type PartSlot } from '#game/sim/car-part-types';
import { ARCHES_DRAWER } from './arches';
import { BIKE_GRAPHICS_DRAWER, BIKE_NUMBER_DRAWER, BIKE_PLASTICS_DRAWER, BIKE_RIMS_DRAWER } from './bike-drawers';
import {
  DIFFUSER_DRAWER,
  FRONT_BUMPER_DRAWER,
  HOOD_DRAWER,
  MOOSE_BAR_DRAWER,
  REAR_BUMPER_DRAWER,
  SKIRTS_DRAWER,
} from './body-kit';
import { NEON_DRAWER } from './neon';
import { RIMS_DRAWER } from './rims';
import { ROOF_DRAWER } from './roof';
import { SPOILER_DRAWER } from './spoiler';

/** What a drawer works on: the model, and the car's own materials, which the car frees when it goes (clone before changing a shared one). */
export interface PartTarget {
  root: THREE.Object3D;
  materials: Set<THREE.Material>;
  // for the bolt-on parts (bolt-ons.ts, #456), which are built on the model rather than recolouring it:
  modelId: string; // the model's registry id: what a built part is cached by
  kit: VehicleKit | undefined; // its anchors, undefined for a model that takes none
  body: THREE.Object3D | undefined; // its body node, which rolls with the springs and which the respray reaches: a part hangs on it
  /** Makes a mesh cast and receive shadows as the model's own parts do. */
  shade(mesh: THREE.Mesh): void;
  /** Lights a mesh with the car's lamps of `group` and makes the lamp's material of the mesh's own; returns what takes it off again. */
  lamp(mesh: THREE.Mesh, group: keyof VehicleLamps): () => void;
}
export interface PartDrawer {
  /** Draws option `id` of the slot on the model, or the stock part when null. Called again whenever the id changes, never every frame. */
  apply(target: PartTarget, id: string | null): void;
}

// The suspension changes no mesh: the body's ride height and its hop are BodyMotion's (render/body-motion.ts), set from the car's parts by CarMeshes
const NO_MESH_DRAWER: PartDrawer = { apply() {} };

export const PART_DRAWERS: Readonly<Record<PartSlot, PartDrawer>> = {
  [PART_SLOTS.RIMS]: RIMS_DRAWER,
  [PART_SLOTS.SPOILER]: SPOILER_DRAWER,
  [PART_SLOTS.ROOF]: ROOF_DRAWER,
  [PART_SLOTS.FRONT_BUMPER]: FRONT_BUMPER_DRAWER,
  [PART_SLOTS.REAR_BUMPER]: REAR_BUMPER_DRAWER,
  [PART_SLOTS.MOOSE_BAR]: MOOSE_BAR_DRAWER,
  [PART_SLOTS.SKIRTS]: SKIRTS_DRAWER,
  [PART_SLOTS.DIFFUSER]: DIFFUSER_DRAWER,
  [PART_SLOTS.HOOD]: HOOD_DRAWER,
  [PART_SLOTS.ARCHES]: ARCHES_DRAWER,
  [PART_SLOTS.SUSPENSION]: NO_MESH_DRAWER,
  [PART_SLOTS.BIKE_PLASTICS]: BIKE_PLASTICS_DRAWER,
  [PART_SLOTS.BIKE_GRAPHICS]: BIKE_GRAPHICS_DRAWER,
  [PART_SLOTS.BIKE_NUMBER]: BIKE_NUMBER_DRAWER,
  [PART_SLOTS.BIKE_RIMS]: BIKE_RIMS_DRAWER,
  [PART_SLOTS.NEON]: NEON_DRAWER,
};
