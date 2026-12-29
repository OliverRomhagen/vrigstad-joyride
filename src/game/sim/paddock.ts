// The horses' paddock (hästhage, #97, lab horses): a fenced field south of the gravel track by Månsagården, where three
// farm horses graze. Its fence is a gärdsgård, with a tube gate in its north side, towards the track; a bathtub
// trough stands inside. Laid out with the level-designer agent on the open field the user picked: flat enough (it falls
// about 2.5 m to the south-west over 60 m) and clear of trees and buildings. Plain data: the herd (sim/horses.ts) keeps
// inside it, and render/horse-meshes.ts draws its fence, gate and trough.

/** The paddock's corners, clockwise seen from above (north-east, south-east, south-west, north-west): flat [x, z, ...] (m). */
export const PADDOCK_CORNERS: readonly number[] = [-445, 393, -443, 450, -497, 452, -495, 393];

/** The gate's two posts on the north side, west then east (m): a gap of 4 m in the fence, where the tube gate hangs. */
export const PADDOCK_GATE = { x0: -472, x1: -468, z: 393 } as const;

/** The trough, an old bathtub, just inside the east fence near the gate: its middle and the way its length runs (rad). */
export const PADDOCK_TROUGH = { x: -449, z: 402, h: 0 } as const;

/** Where the paddock's gateway stands: outside the gate, by the track, facing it (rad: 0 north, π/2 east). */
export const PADDOCK_GATEWAY_AT = { x: -462, z: 391, h: Math.PI } as const;

/** The fence's height (m): a gärdsgård's, as the fields' (plot-boundaries.ts's HEIGHT_M for ROUNDPOLE). */
export const PADDOCK_FENCE_M = 1.25;

/**
 * The fence's runs, each one side of the paddock, clockwise so the paddock lies to their right (inward 1, as
 * plot-boundaries.ts reads it): from the gate's east post round to its west post, the gate left open between them.
 */
export function paddockFenceLines(): number[][] {
  const [nex, nez, sex, sez, swx, swz, nwx, nwz] = PADDOCK_CORNERS,
    { x0, x1, z } = PADDOCK_GATE;
  return [
    [x1, z, nex, nez],
    [nex, nez, sex, sez],
    [sex, sez, swx, swz],
    [swx, swz, nwx, nwz],
    [nwx, nwz, x0, z],
  ];
}
