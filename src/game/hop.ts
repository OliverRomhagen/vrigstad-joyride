// The hydraulics' hop (#459): J, or the touch Hop button, in a car that wears the hydraulics. The hop is drawn only
// (render/body-motion.ts), so this just decides whether the press does anything.

import type { CarParts } from './sim/car-part-types';
import { hasHydraulics } from './sim/parts/suspension';

/** Hops the car you drive if it has hydraulics; returns whether it did. A car without them, or no car, ignores the press. */
export function hopIfFitted<C extends { parts: CarParts }>(car: C | null, hop: (car: C) => void) {
  if (!car || !hasHydraulics(car.parts)) return false;
  hop(car);
  return true;
}
