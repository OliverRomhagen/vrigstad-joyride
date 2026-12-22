// Spoilers (#456): a lip on the boot lid, a wing welded up in the shed and a big wing, on the seat of `kit.deck`. The blade is
// painted in the car's colour, the rest is black plastic and steel.

import type { VehicleKit } from '#game/render/vehicle-registry';
import { SPOILERS } from '#game/sim/parts/spoiler';
import { type BoltOnDesign, type BoltOnDesigner, BoltOnMaterial, boltOnDrawer } from './bolt-ons';
import { box } from './shapes';

const MAX_HALF_SPAN_M = 0.85; // a wing is never wider than this across, on the widest car (the Impala's boot is its whole width)
const SPAN_SHARE = 0.9; // of the deck's half width
const SINK_M = 0.05; // the posts reach this far into the body, so they stand on a curved or sloping deck
const WING_LEAN = 0.5; // a wing stands up straighter than the deck falls away: the share of its pitch it follows

const halfSpan = (kit: VehicleKit) => Math.min(kit.deck.halfWidth * SPAN_SHARE, MAX_HALF_SPAN_M);
const seatAt = (kit: VehicleKit, lean: number): BoltOnDesign['seat'] => ({
  x: 0,
  y: kit.deck.y,
  z: kit.deck.z,
  rotX: kit.deck.pitchRad * lean,
});

const lip: BoltOnDesigner = kit => {
  const half = halfSpan(kit);
  return {
    seat: seatAt(kit, 1),
    shapes: {
      [BoltOnMaterial.PAINT]: [
        box(half * 2, 0.025, 0.14, 0, 0.04, 0, -0.18), // the blade, its trailing edge up
        box(0.02, 0.06, 0.14, -half, 0.035, 0),
        box(0.02, 0.06, 0.14, half, 0.035, 0),
      ],
      [BoltOnMaterial.PLASTIC]: [box(half * 1.8, 0.03, 0.09, 0, 0.012, 0.01)],
    },
  };
};

const weldedWing: BoltOnDesigner = kit => {
  const half = halfSpan(kit),
    post = half * 0.62;
  return {
    seat: seatAt(kit, WING_LEAN),
    shapes: {
      [BoltOnMaterial.PAINT]: [box(half * 2, 0.035, 0.26, 0, 0.18, 0.03, -0.12)],
      [BoltOnMaterial.PLASTIC]: [
        box(0.035, 0.18 + SINK_M, 0.035, -post, (0.18 - SINK_M) / 2, 0),
        box(0.035, 0.18 + SINK_M, 0.035, post, (0.18 - SINK_M) / 2, 0),
      ],
      // raw steel: a cross brace between the posts, the shed's weld work
      [BoltOnMaterial.CHROME]: [box(post * 2, 0.02, 0.02, 0, 0.09, 0)],
    },
  };
};

const bigWing: BoltOnDesigner = kit => {
  const half = halfSpan(kit),
    post = half * 0.5;
  return {
    seat: seatAt(kit, WING_LEAN),
    shapes: {
      [BoltOnMaterial.PAINT]: [
        box(half * 2, 0.045, 0.34, 0, 0.31, 0.05, -0.14), // the blade
        box(0.02, 0.13, 0.4, -half, 0.31, 0.05), // the end plates
        box(0.02, 0.13, 0.4, half, 0.31, 0.05),
      ],
      [BoltOnMaterial.PLASTIC]: [
        box(0.04, 0.3 + SINK_M, 0.07, -post, (0.3 - SINK_M) / 2, 0.01),
        box(0.04, 0.3 + SINK_M, 0.07, post, (0.3 - SINK_M) / 2, 0.01),
        box(half * 2, 0.03, 0.03, 0, 0.35, 0.22), // the gurney flap on the trailing edge
      ],
    },
  };
};

export const SPOILER_DRAWER = boltOnDrawer({
  [SPOILERS.LIP]: lip,
  [SPOILERS.WELDED_WING]: weldedWing,
  [SPOILERS.BIG_WING]: bigWing,
});
