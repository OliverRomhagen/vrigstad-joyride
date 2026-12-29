// Where a vehicle's lamps sit. The glow round them (car-glow.ts), the light they throw on the road (car-beams.ts) and the
// player's headlight (car-headlight.ts) all place them from here, so the three can't drift apart: a car has a pair at
// each end, and a moped such as the MCB 1189 one lamp in the middle, at its body's own ends.
import type { VehicleSpec } from '#game/sim/vehicle-spec';

/** a pair of lamps sits this high over the car's ground (m), and this far in from its sides */
const LAMP_Y_M = 0.72,
  LAMP_IN_M = 0.3;

/**
 * Where a vehicle's lamps are, in its frame (m): `y` over its ground, `side` out from its middle to each lamp of a pair
 * (0 for one lamp in the middle), and `front` and `back` along its heading from its middle (`back` below zero).
 */
export type LampLayout = { y: number; side: number; front: number; back: number };

/** A layout for `lampLayout` to write into: each caller keeps one at module level, so no frame allocates. */
export const newLampLayout = (): LampLayout => ({ y: 0, side: 0, front: 0, back: 0 });

/** Writes where `T`'s lamps are into `out` and returns it: a scratch object, as the callers run each frame. */
export function lampLayout(
  T: Pick<VehicleSpec, 'lengthM' | 'widthM' | 'oneLampY' | 'bodyAheadM'>,
  out: LampLayout,
): LampLayout {
  const half = T.lengthM / 2;
  if (T.oneLampY != null) {
    const shift = T.bodyAheadM ?? 0; // a single lamp sits on the body's own end, which is shifted from the car's middle
    out.y = T.oneLampY;
    out.side = 0;
    out.front = half + shift;
    out.back = shift - half;
  } else {
    out.y = LAMP_Y_M;
    out.side = Math.max(0.2, T.widthM / 2 - LAMP_IN_M);
    out.front = half;
    out.back = -half;
  }
  return out;
}
