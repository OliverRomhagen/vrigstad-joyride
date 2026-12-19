// How lit a spot is, for the rules (#1723): a guard who sees only in the light, a player who hides in the dark. Plain
// numbers from the same lamps the player sees lit (StreetLamps), and the dark that lights them (car-lamps.ts's lightLevel).
// Lit windows aren't counted yet: where each window is exists only inside the house meshes (render/house-meshes.ts).
import type { StreetLamps } from './street-lamps';

/**
 * How much the moon lights a spot no lamp reaches, as a share of full dark: in full dark the open ground is this lit. A
 * first guess, for systems-designer to tune, as are the lamps' reach (LAMP_REACH_M, street-lamps.ts).
 */
export const MOON_LIGHT = 0.12;

/**
 * How lit the ground at (x, z) (m) is, from 0 (black) to 1 (broad day), at darkness `dark` (lightLevel's, 0 day … 1 full
 * dark): the brightest of the day, the moon and the lamps, as the lamps stood at their last step.
 */
export function lightAt(x: number, z: number, dark: number, lamps: Pick<StreetLamps, 'lampLightAt'>): number {
  return Math.max(1 - dark, MOON_LIGHT * dark, lamps.lampLightAt(x, z));
}
