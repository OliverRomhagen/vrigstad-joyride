// The body kit (#457): bumpers, an älgfångare, side skirts, a rear diffuser and a hood, each drawn on its anchors in the model's `kit`
// (nose, tail, side, hood: see VehicleKit). Painted parts are in the car's colour, black parts are plastic, the bars are chrome. The
// wide arches are in arches.ts. A part is laid over the stock one where there is one (a bumper over the old bumper), a little proud of it.

import { extrude } from '#game/render/extrude';
import type { VehicleKit } from '#game/render/vehicle-registry';
import { BUMPERS, DIFFUSERS, HOODS, MOOSE_BARS, SKIRTS } from '#game/sim/parts/body-kit';
import { type BoltOnDesigner, BoltOnMaterial, boltOnDrawer } from './bolt-ons';
import { box, rodAcross } from './shapes';

type Bumper = (typeof BUMPERS)[keyof typeof BUMPERS];
type Skirt = (typeof SKIRTS)[keyof typeof SKIRTS];

const BUMPER_OVERHANG_M = 0.02; // a bumper is this much wider than the car where it sits, each side
const SKIRT_MIN_LENGTH_M = 0.3;
const SKIRT_WHEEL_GAP_M = 0.12; // a skirt stops this far short of each wheel's arch
const FACE = 0.05; // how far a bumper's face stands ahead of the car's foremost point (m)
const BAR_STAND_OFF_M = 0.22; // the älgfångare stands this far ahead of the nose
const BAR_TOP_M = 0.48;
const BAR_BOTTOM_M = -0.08;

/** A bumper at an end of the car: `dir` -1 for the front (the nose faces -z), +1 for the rear. A mirror of one design. */
const bumperAt =
  (end: keyof Pick<VehicleKit, 'nose' | 'tail'>, style: Bumper): BoltOnDesigner =>
  kit => {
    const { z, y, halfWidth } = kit[end],
      dir = end === 'nose' ? -1 : 1,
      half = halfWidth + BUMPER_OVERHANG_M;
    const seat = { x: 0, y, z, rotX: 0 };
    if (style === BUMPERS.CHROME)
      return {
        seat,
        shapes: {
          [BoltOnMaterial.CHROME]: [
            box(half * 2, 0.12, 0.08, 0, 0, dir * FACE), // the bar
            box(0.07, 0.2, 0.09, -half * 0.55, 0, dir * (FACE + 0.04)), // the overriders
            box(0.07, 0.2, 0.09, half * 0.55, 0, dir * (FACE + 0.04)),
            box(0.07, 0.12, 0.3, -half + 0.035, 0, dir * (FACE - 0.14)), // the ends wrapping round the corners
            box(0.07, 0.12, 0.3, half - 0.035, 0, dir * (FACE - 0.14)),
          ],
          [BoltOnMaterial.PLASTIC]: [box(half * 1.5, 0.035, 0.012, 0, 0, dir * (FACE + 0.046))], // the rubber strip
        },
      };
    // racing: painted, with a black lip low down (at the front, a splitter with fins)
    return {
      seat,
      shapes: {
        [BoltOnMaterial.PAINT]: [box(half * 2, 0.16, 0.1, 0, 0.02, dir * FACE)],
        [BoltOnMaterial.PLASTIC]:
          dir < 0
            ? [
                box(half * 2 + 0.04, 0.02, 0.28, 0, -0.1, dir * (FACE + 0.08)), // the splitter
                box(0.015, 0.08, 0.12, -half * 0.85, -0.07, dir * (FACE + 0.18)), // its fins
                box(0.015, 0.08, 0.12, half * 0.85, -0.07, dir * (FACE + 0.18)),
                box(half * 1.2, 0.05, 0.012, 0, 0.02, dir * (FACE + 0.05)), // the intake
              ]
            : [box(half * 2, 0.05, 0.14, 0, -0.1, dir * (FACE - 0.04))],
      },
    };
  };

const mooseBar: BoltOnDesigner = kit => {
  const { z, y, halfWidth } = kit.nose,
    half = halfWidth * 0.85,
    out = -BAR_STAND_OFF_M,
    mid = (BAR_TOP_M + BAR_BOTTOM_M) / 2,
    legs = [-half, half];
  return {
    seat: { x: 0, y, z, rotX: 0 },
    shapes: {
      [BoltOnMaterial.CHROME]: [
        rodAcross(0.022, half * 2, 0, BAR_TOP_M, out),
        rodAcross(0.022, half * 2, 0, 0.18, out),
        rodAcross(0.018, half * 2, 0, BAR_BOTTOM_M, out),
        ...[-half, -half * 0.35, half * 0.35, half].map(x => box(0.04, BAR_TOP_M - BAR_BOTTOM_M, 0.04, x, mid, out)),
        ...legs.map(x => box(0.035, 0.035, BAR_STAND_OFF_M + 0.1, x, 0.18, out / 2 + 0.05)), // back to the car
      ],
    },
  };
};

const skirts =
  (style: Skirt): BoltOnDesigner =>
  kit => {
    const { wheels, side } = kit,
      half = Math.max(SKIRT_MIN_LENGTH_M / 2, (wheels.rear.z - wheels.front.z) / 2 - wheels.radius - SKIRT_WHEEL_GAP_M),
      sides = [-1, 1];
    const painted =
      style === SKIRTS.PAINTED
        ? sides.map(s => box(0.06, 0.18, half * 2, s * side.x, side.y + 0.01, 0))
        : sides.map(s => box(0.05, 0.12, half * 2, s * side.x, side.y + 0.04, 0));
    return {
      seat: { x: 0, y: 0, z: side.z, rotX: 0 },
      shapes: {
        [BoltOnMaterial.PAINT]: painted,
        [BoltOnMaterial.PLASTIC]:
          style === SKIRTS.RACING
            ? sides.map(s => box(0.09, 0.025, half * 2, s * (side.x + 0.02), side.y - 0.04, 0))
            : [],
      },
    };
  };

const FIN_COUNT = 5;
const DIFFUSER_LIFT = -0.2; // its rear edge up (rotX, as the deck's)
const diffuser: BoltOnDesigner = kit => {
  const { z, y, halfWidth } = kit.tail,
    half = halfWidth * 0.8,
    fins = Array.from({ length: FIN_COUNT }, (_, i) => (i / (FIN_COUNT - 1) - 0.5) * 2 * half);
  return {
    seat: { x: 0, y: y - 0.17, z: z - 0.1, rotX: 0 },
    shapes: {
      [BoltOnMaterial.PLASTIC]: [
        box(half * 2, 0.02, 0.42, 0, 0, 0, DIFFUSER_LIFT),
        ...fins.map(x => box(0.015, 0.1, 0.42, x, 0.04, 0, DIFFUSER_LIFT)),
      ],
    },
  };
};

const hoodSeat = (kit: VehicleKit, share = 0.5) => ({
  x: 0,
  y: kit.hood.y,
  z: kit.hood.zFront + (kit.hood.zBack - kit.hood.zFront) * share,
  rotX: kit.hood.pitchRad,
});
const HOOD_SHARE = 0.96; // of the hood's flat middle
const SCOOP_LENGTH_M = 0.5;
const SCOOP_HEIGHT_M = 0.11;
const hoodScoop: BoltOnDesigner = kit => {
  // no longer than the bonnet's flat, past which it falls away to the nose or rises to the windscreen (the XC70's is 37 cm)
  const width = Math.min(0.5, kit.hood.halfWidth * 2 * 0.6),
    half = Math.min(SCOOP_LENGTH_M, kit.hood.zBack - kit.hood.zFront) / 2;
  return {
    seat: hoodSeat(kit, 0.5),
    shapes: {
      // side profile (z, y; the front is -z): the mouth at the front, falling away to the hood behind it
      [BoltOnMaterial.PAINT]: [
        extrude(
          [
            [-half, -0.01],
            [-half, SCOOP_HEIGHT_M],
            [half, 0.02],
            [half, -0.01],
          ],
          width,
          0.01,
        ),
      ],
      [BoltOnMaterial.PLASTIC]: [box(width * 0.8, SCOOP_HEIGHT_M * 0.6, 0.02, 0, SCOOP_HEIGHT_M * 0.45, -half - 0.005)],
    },
  };
};
const hoodMatt: BoltOnDesigner = kit => ({
  seat: hoodSeat(kit, 0.5),
  shapes: {
    // matt black, a skin laid on the hood, a little in from its edges; a hair of it in the paint, so it stands on a curved hood
    [BoltOnMaterial.PLASTIC]: [
      box(kit.hood.halfWidth * 2 * HOOD_SHARE, 0.03, (kit.hood.zBack - kit.hood.zFront) * HOOD_SHARE, 0, 0.004, 0),
    ],
  },
});

export const FRONT_BUMPER_DRAWER = boltOnDrawer({
  [BUMPERS.CHROME]: bumperAt('nose', BUMPERS.CHROME),
  [BUMPERS.RACING]: bumperAt('nose', BUMPERS.RACING),
});
export const REAR_BUMPER_DRAWER = boltOnDrawer({
  [BUMPERS.CHROME]: bumperAt('tail', BUMPERS.CHROME),
  [BUMPERS.RACING]: bumperAt('tail', BUMPERS.RACING),
});
export const MOOSE_BAR_DRAWER = boltOnDrawer({ [MOOSE_BARS.MOOSE_BAR]: mooseBar });
export const SKIRTS_DRAWER = boltOnDrawer({
  [SKIRTS.PAINTED]: skirts(SKIRTS.PAINTED),
  [SKIRTS.RACING]: skirts(SKIRTS.RACING),
});
export const DIFFUSER_DRAWER = boltOnDrawer({ [DIFFUSERS.DIFFUSER]: diffuser });
export const HOOD_DRAWER = boltOnDrawer({ [HOODS.SCOOP]: hoodScoop, [HOODS.MATT]: hoodMatt });
