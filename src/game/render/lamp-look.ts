// A car model's lamp, as the vehicle visuals swap its material for the light it shows (#304), and as a car part restyles it (#460).
import type * as THREE from 'three';
import type { VehicleLamps } from './vehicle-registry';

export type LampGroup = keyof VehicleLamps;
/** The groups of a model's lamps, as `VehicleLamps` lists them. */
export const LAMP_GROUPS = {
  HEAD: 'head',
  REAR: 'rear',
  REVERSE: 'reverse',
  HAZARD: 'hazard',
} as const satisfies Record<string, LampGroup>;
/** How a lamp looks: its model's own material, or lit dimly (dipped headlights, rear position lights) or fully. */
export const LampLook = { OFF: 'off', RUN: 'run', FULL: 'full' } as const;
export type LampLook = (typeof LampLook)[keyof typeof LampLook];
export type LitLook = Exclude<LampLook, typeof LampLook.OFF>;
export type Lamp = {
  mesh: THREE.Mesh;
  group: LampGroup;
  off: THREE.Material;
  lit: Record<LitLook, THREE.Material>;
  look: LampLook;
};
