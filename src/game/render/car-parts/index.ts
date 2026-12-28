// How each part looks on a car's loaded model (#454). A drawer restyles the model for an option id, or puts the stock part back for null.
// PART_DRAWERS is a Record over every slot, so a new slot in sim/car-part-types.ts doesn't typecheck until it has its drawer.
import type * as THREE from 'three';
import type { Lamp } from '#game/render/lamp-look';
import type { VehicleKit, VehicleLamps } from '#game/render/vehicle-registry';
import { PART_SLOTS, type PartSlot } from '#game/sim/car-part-types';
import { ARCHES_DRAWER } from './arches';
import { BASS_BOX_DRAWER } from './bass-box';
import { BIKE_GRAPHICS_DRAWER, BIKE_NUMBER_DRAWER, BIKE_PLASTICS_DRAWER, BIKE_RIMS_DRAWER } from './bike-drawers';
import {
  DIFFUSER_DRAWER,
  FRONT_BUMPER_DRAWER,
  HOOD_DRAWER,
  MOOSE_BAR_DRAWER,
  REAR_BUMPER_DRAWER,
  SKIRTS_DRAWER,
} from './body-kit';
import { DICE_DRAWER } from './epa-dice';
import { LGF_DRAWER } from './epa-lgf';
import { EXHAUST_DRAWER } from './exhaust';
import { FINISH_DRAWER } from './finish';
import { HEADLIGHTS_DRAWER, TAIL_LIGHTS_DRAWER } from './lamps';
import { NEON_DRAWER } from './neon';
import { RIMS_DRAWER } from './rims';
import { ROOF_DRAWER } from './roof';
import { SMOKE_DRAWER } from './smoke';
import { SPOILER_DRAWER } from './spoiler';
import { STICKER_DRAWER } from './sticker';
import { TINT_DRAWER } from './tint';
import { UNDERHOOD_DRAWER } from './underhood';
import { VINYL_DRAWER } from './vinyl';

/** What a drawer works on: the model, and the car's own materials, which the car frees when it goes (clone before changing a shared one). */
export interface PartTarget {
  root: THREE.Object3D;
  materials: Set<THREE.Material>;
  /** The model's lamps as the vehicle visuals light them (#460): a drawer may swap a record's `off` and `lit` materials, then set its `look` to off and the mesh's material to `off`. */
  lamps: Lamp[];
  /** The lit variants of a lamp's `off` material, made once and kept (never dispose them); `colour` overrides the group's usual glow, `intensityScale` dims its running look only (a brake light stays full). Cached by `off`, colour and scale, for the page's life. */
  lit(lamp: Lamp, off: THREE.Material, colour?: number, intensityScale?: number): Lamp['lit'];
  // for the bolt-on parts (bolt-ons.ts, #456), which are built on the model rather than recolouring it:
  modelId: string; // the model's registry id: what a built part is cached by
  kit: VehicleKit | undefined; // its anchors, undefined for a model that takes none
  body: THREE.Object3D | undefined; // its body node, which rolls with the springs and which the respray reaches: a part hangs on it
  rideOffsetM: number; // the body's height from its stock one, set by the suspension part (m, below zero lowers: sim/parts/suspension.ts); BodyMotion moves the sprung group the body hangs in by it
  /** Makes a mesh cast and receive shadows as the model's own parts do. */
  shade(mesh: THREE.Mesh): void;
  /** Lights a mesh with the car's lamps of `group` and makes the lamp's material of the mesh's own; returns what takes it off again. */
  lamp(mesh: THREE.Mesh, group: keyof VehicleLamps): () => void;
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
  /** Frees what the drawer made for this model that the car's materials don't own (geometry), when the car goes. */
  release?(root: THREE.Object3D): void;
}

/** For the parts that change no mesh: Pelle's performance parts (the drivetrain is under the car, no model has a part to show), and the
 * suspension, whose ride height and hop are BodyMotion's (render/body-motion.ts), set from the car's parts by CarMeshes. */
const UNDRAWN: PartDrawer = { apply() {} };

export const PART_DRAWERS: Readonly<Record<PartSlot, PartDrawer>> = {
  [PART_SLOTS.RIMS]: RIMS_DRAWER,
  [PART_SLOTS.LGF]: LGF_DRAWER,
  [PART_SLOTS.DICE]: DICE_DRAWER,
  // the bolt-on parts before the finish, which restyles their paint too when they're fitted in the same pass, and before the
  // lamp parts, which restyle a light bar's lens with the car's headlamps
  [PART_SLOTS.SPOILER]: SPOILER_DRAWER,
  [PART_SLOTS.ROOF]: ROOF_DRAWER,
  [PART_SLOTS.FRONT_BUMPER]: FRONT_BUMPER_DRAWER,
  [PART_SLOTS.REAR_BUMPER]: REAR_BUMPER_DRAWER,
  [PART_SLOTS.MOOSE_BAR]: MOOSE_BAR_DRAWER,
  [PART_SLOTS.SKIRTS]: SKIRTS_DRAWER,
  [PART_SLOTS.DIFFUSER]: DIFFUSER_DRAWER,
  [PART_SLOTS.HOOD]: HOOD_DRAWER,
  [PART_SLOTS.ARCHES]: ARCHES_DRAWER,
  [PART_SLOTS.EXHAUST]: EXHAUST_DRAWER,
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
  [PART_SLOTS.TUNE_SPRINGS]: UNDRAWN, // the bench's settings are numbers, nothing on the car shows them
  [PART_SLOTS.TUNE_GEARING]: UNDRAWN,
  [PART_SLOTS.TUNE_BRAKES]: UNDRAWN,
  [PART_SLOTS.TUNE_STEERING]: UNDRAWN,
  [PART_SLOTS.TUNE_PRESET]: UNDRAWN,
  [PART_SLOTS.BIKE_SUSPENSION]: UNDRAWN, // the fork and shock (#1438) are a follow-up
  [PART_SLOTS.SPROCKET]: UNDRAWN,
  [PART_SLOTS.BIKE_TYRES]: UNDRAWN,
  [PART_SLOTS.PIPE]: UNDRAWN,
  [PART_SLOTS.SMOKE]: SMOKE_DRAWER,
  [PART_SLOTS.UNDERHOOD]: UNDERHOOD_DRAWER,
  [PART_SLOTS.SUSPENSION]: UNDRAWN,
  [PART_SLOTS.BIKE_PLASTICS]: BIKE_PLASTICS_DRAWER,
  [PART_SLOTS.BIKE_GRAPHICS]: BIKE_GRAPHICS_DRAWER,
  [PART_SLOTS.BIKE_NUMBER]: BIKE_NUMBER_DRAWER,
  [PART_SLOTS.BIKE_RIMS]: BIKE_RIMS_DRAWER,
  [PART_SLOTS.NEON]: NEON_DRAWER,
  [PART_SLOTS.HORN]: UNDRAWN, // a horn is heard, not seen (sim/sounds/horns.ts)
  [PART_SLOTS.BASS_BOX]: BASS_BOX_DRAWER,
};
