// Roof parts (#456): a box, a scoop and a bar of rally lights, on the seat of `kit.roof`: the middle of its flat top. The box and
// the bar are black plastic with chrome fittings, the scoop is painted in the car's colour. The bar's lamps light with the car's
// headlamps (night, or lights on).

import { extrude } from '#game/render/extrude';
import { LAMP_GROUPS } from '#game/render/lamp-look';
import type { VehicleKit } from '#game/render/vehicle-registry';
import { ROOF_BOX_HEIGHT_M, ROOF_PARTS } from '#game/sim/parts/roof';
import { type BoltOnDesign, type BoltOnDesigner, BoltOnMaterial, boltOnDrawer } from './bolt-ons';
import { box, discFacingFront, rodAcross } from './shapes';

const ROOF_LENGTH_SHARE = 0.8,
  ROOF_WIDTH_SHARE = 0.8; // how much of the flat roof a box takes
const BOX_MAX_LENGTH_M = 1.5;
const BOX_MAX_HALF_WIDTH_M = 0.5;
const BAR_LAMPS = 4;

const seatOf = (kit: VehicleKit, z = (kit.roof.zFront + kit.roof.zBack) / 2): BoltOnDesign['seat'] => ({
  x: 0,
  y: kit.roof.y,
  z,
  rotX: 0,
});
const roofLength = (kit: VehicleKit) => kit.roof.zBack - kit.roof.zFront;

const roofBox: BoltOnDesigner = kit => {
  const length = Math.min(BOX_MAX_LENGTH_M, roofLength(kit) * ROOF_LENGTH_SHARE),
    half = Math.min(BOX_MAX_HALF_WIDTH_M, kit.roof.halfWidth * ROOF_WIDTH_SHARE),
    barHalf = Math.min(kit.roof.halfWidth, half + 0.08),
    bottom = 0.04,
    top = ROOF_BOX_HEIGHT_M;
  return {
    seat: seatOf(kit),
    shapes: {
      [BoltOnMaterial.PLASTIC]: [
        box(half * 2, top - bottom - 0.03, length, 0, (bottom + top - 0.03) / 2, 0), // the box
        box(half * 2 - 0.1, 0.03, length - 0.14, 0, top - 0.015, 0), // its lid, a step in from the sides
        box(half * 2 - 0.02, 0.1, 0.1, 0, 0.14, -length / 2 + 0.02, -0.4), // the nose, raked down
      ],
      [BoltOnMaterial.CHROME]: [
        rodAcross(0.014, barHalf * 2, 0, 0.02, -length * 0.32), // the crossbars under it
        rodAcross(0.014, barHalf * 2, 0, 0.02, length * 0.32),
      ],
    },
  };
};

const SCOOP_LENGTH_M = 0.52;
const SCOOP_HEIGHT_M = 0.13;
const scoop: BoltOnDesigner = kit => {
  const width = Math.min(0.5, kit.roof.halfWidth * 2 * 0.7),
    ahead = Math.min(0.4, roofLength(kit) * 0.4), // from the roof's front edge to the scoop's middle
    half = SCOOP_LENGTH_M / 2;
  return {
    seat: seatOf(kit, kit.roof.zFront + ahead),
    shapes: {
      // side profile (z, y; the front is -z): tall at the mouth, falling away to the roof behind it
      [BoltOnMaterial.PAINT]: [
        extrude(
          [
            [-half, -0.01],
            [-half, SCOOP_HEIGHT_M],
            [half, 0.03],
            [half, -0.01],
          ],
          width,
          0.01,
        ),
      ],
      [BoltOnMaterial.PLASTIC]: [box(width * 0.8, SCOOP_HEIGHT_M * 0.6, 0.02, 0, SCOOP_HEIGHT_M * 0.45, -half - 0.005)], // the dark intake
    },
  };
};

const lightBar: BoltOnDesigner = kit => {
  const barWidth = Math.min(kit.roof.halfWidth * 2 * 0.9, 1.2),
    spacing = barWidth / (BAR_LAMPS + 0.5),
    housing = { h: 0.07, d: 0.09 },
    y = 0.05 + housing.h / 2,
    lampX = (i: number) => (i - (BAR_LAMPS - 1) / 2) * spacing;
  const lamps = Array.from({ length: BAR_LAMPS }, (_, i) => i);
  return {
    seat: seatOf(kit, kit.roof.zFront + 0.14),
    lampGroup: LAMP_GROUPS.HEAD,
    shapes: {
      [BoltOnMaterial.PLASTIC]: [
        box(barWidth, housing.h, housing.d, 0, y, 0),
        box(0.05, 0.05, 0.07, -barWidth * 0.36, 0.025, 0), // the feet
        box(0.05, 0.05, 0.07, barWidth * 0.36, 0.025, 0),
      ],
      [BoltOnMaterial.CHROME]: lamps.map(i => discFacingFront(0.05, 0.02, lampX(i), y, -housing.d / 2)), // the rims
      [BoltOnMaterial.LENS]: lamps.map(i => discFacingFront(0.04, 0.022, lampX(i), y, -housing.d / 2 - 0.008)),
    },
  };
};

export const ROOF_DRAWER = boltOnDrawer({
  [ROOF_PARTS.BOX]: roofBox,
  [ROOF_PARTS.SCOOP]: scoop,
  [ROOF_PARTS.LIGHT_BAR]: lightBar,
});
