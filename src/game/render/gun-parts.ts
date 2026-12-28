// The shapes and paints the guns in the hand are built from (#1105, gun-models.ts), brought over from the drafts
// (docs/plans/paintball-pistol/pickadoll-model.ts). A gun is modelled with its muzzle towards -z and its top towards +y,
// in metres, with the hand's grip at the origin. The paints are sRGB strings, as mergeGeo takes them.
import * as THREE from 'three';

/** One part of a gun: a geometry and its sRGB colour. */
export type GunPart = [geometry: THREE.BufferGeometry, colour: string];
export type Point = readonly [x: number, y: number, z: number];

// The makers: each family of weapons is made by someone in the village, known by one colour and one shape. Kiosken
// (the pistols): red plastic, kiosk-yellow trim. Skroten (the sprayer): rust primer welded to a grey-blue sheet.
// Jaktlaget (the rifles): wood, hunter green and orange baler twine. Smedjan (the shotgun): black iron and pale ash.
// EPA-gänget (the semi-auto shotgun): matte black plastic, the gang's green on its trim and vents, and the slow-vehicle
// triangle. Förrådet (the minigun and the carbine): worn gunmetal and army olive. Gold leaf only on a legendary. Deeper and grittier than the drafts' paints, which washed out at the chase camera.
export const STEEL = '#2f363c', // barrels, grips and the fittings' dark parts
  STEEL_LIGHT = '#59636b',
  BARE_STEEL = '#aeb7bd',
  BRASS = '#a9803a', // aged, so it never passes for a legendary's gold leaf
  HOSE_DARK = '#23282c',
  WOOD = '#8a5a34',
  BORE = '#0c0e10',
  FIRE_RED = '#c8261c', // a jam jar's lid
  GASOL_BLUE = '#3e6680', // the one power in a strong colour: it is the strong one
  GAS_STEEL = '#868e94', // a gas cartridge: darker than bare steel, which stood out as the lightest colour on a gun
  GAS_GREEN = '#355e52', // a gas bottle's, dark enough that it never reads as gegga's green
  LENS = '#7fd6ff', // a scope's lens
  KIOSK_RED = '#9e2219',
  KIOSK_YELLOW = '#d6a21e',
  KIOSK_TRIM = '#d6a21e', // Kiosken's fittings and mounts
  SKROT_TRIM = '#a8481f', // Skroten's, rust-red
  RUST = '#d2692f',
  SHEET = '#56616a',
  WELD = '#3a3a36',
  HUNTER_GREEN = '#2f4a2e',
  TWINE = '#d9561a', // baler twine, Jaktlaget's thread
  BEECH = '#a87a45',
  WALNUT = '#6b3f22',
  IRON = '#26282a', // Smedjan's black iron, and the minigun's gunmetal
  ASH = '#c9b48a', // Smedjan's pale ash
  LEATHER = '#16181b', // Smedjan's sling
  GOLD_LEAF = '#d4a52a',
  TAPE = '#8c8f8a', // gaffer tape, grey and dull
  ARMY = '#4b5134', // the minigun's ammo can, olive
  GUN_GLASS = '#cfe9f2',
  JAR_BOTTOM = '#9cc4d0', // a jam jar's thick glass bottom, opaque so it takes ink
  EPA_BLACK = '#1d1f22', // EPA-gänget's matte black plastic
  // the gang's green (cast/epa-gang.ts): only on trim and vents, never by a glass, whose balls it would pass for
  EPA_GREEN = '#3fd14a',
  LGF_RED = '#d42a1e', // the slow-vehicle triangle's border
  LGF_ORANGE = '#ff6a2a', // and its middle
  // a slide or receiver: a shade lighter than the barrels, so the two read apart, as on the minigun's receiver
  GUNMETAL = '#3d454c';

export const BALL_R_M = 0.016; // a paintball in the glass
// Thin parts flicker at the chase camera's distance: no hose, sling or string is thinner than these (m), and they get
// six sides, which the ink outlines as a hexagon rather than a smear of facets
export const HOSE_R_M = 0.012,
  THIN_R_M = 0.01;
const HOSE_SIDES = 6;

// a side profile (z, y) extruded across the gun, with rounded edges
export function slab(
  points: readonly (readonly [number, number])[],
  halfWidthM: number,
  bevelM: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (const [z, y] of points.slice(1)) shape.lineTo(z, y);
  const depth = (halfWidthM - bevelM) * 2,
    g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevelM,
      bevelSize: bevelM,
      bevelSegments: 1, // one 45-degree chamfer: two ink lines along an edge, where two steps drew three
      curveSegments: 4,
    });
  // the shape's x becomes the gun's z, and the extrusion its width
  return g.rotateY(-Math.PI / 2).translate(depth / 2, 0, 0);
}

// a thin rod under 2 cm across is a few pixels wide in play: 8 sides there, 12 on anything thicker
const SMALL_TUBE_R_M = 0.01;
const sidesFor = (r0: number, r1: number) => (Math.max(r0, r1) < SMALL_TUBE_R_M ? 8 : 12);

/** A tube along the barrel's direction, from z0 to z1 (m), its radius r0 at z0 and r1 at z1, its axis at height y. */
export function tubeZ(z0: number, z1: number, r0: number, r1: number, y: number, sides = sidesFor(r0, r1)) {
  return new THREE.CylinderGeometry(r1, r0, Math.abs(z1 - z0), sides)
    .rotateX(z1 < z0 ? -Math.PI / 2 : Math.PI / 2)
    .translate(0, y, (z0 + z1) / 2);
}

/** An upright tube from y0 to y1 (m), its radius r0 at y0 and r1 at y1, standing at z. */
export const tubeY = (y0: number, y1: number, r0: number, r1: number, z: number, sides = sidesFor(r0, r1)) =>
  new THREE.CylinderGeometry(r1, r0, y1 - y0, sides).translate(0, (y0 + y1) / 2, z);

export const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number) =>
  new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);

/** A hose, sling or string through these points, never thinner than THIN_R_M. */
export function hose(points: readonly Point[], radiusM: number): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  // three steps between points bend it under the ink's 34 degrees
  return new THREE.TubeGeometry(curve, points.length * 3, Math.max(radiusM, THIN_R_M), HOSE_SIDES);
}

/** Paintballs at these spots: 20 faces, each inked, so a ball reads as a die, this world's ammo. */
export const balls = (spots: readonly Point[], colour: string, radiusM = BALL_R_M): GunPart[] =>
  spots.map(([x, y, z]): GunPart => [new THREE.IcosahedronGeometry(radiusM, 0).translate(x, y, z), colour]);

/** The minigun's grip: steel, leaning back, with cheeks. The other guns take pistolGrip and triggerGuard below. */
export const grip = (cheeks: string): GunPart[] => [
  [
    slab(
      [
        [0.012, 0.035],
        [0.07, 0.035],
        [0.1, -0.085],
        [0.085, -0.1],
        [0.045, -0.1],
        [0.034, -0.085],
      ],
      0.024,
      0.006,
    ),
    STEEL,
  ],
  [
    slab(
      [
        [0.03, 0.01],
        [0.064, 0.01],
        [0.084, -0.074],
        [0.05, -0.074],
      ],
      0.029,
      0.004,
    ),
    cheeks,
  ],
];

// The realistic guns' small parts (the minigun's kin: slim, bolted, gunmetal): the trigger and its guard, sight posts and
// bolt heads, 4–8 mm thick, which the hand's scale (1.3–1.5) brings to 5–12 mm. Thinner than the hoses above, and the
// old models left such parts out as they flickered at the chase camera's distance: these aren't looked at there yet
// (#2400)

/**
 * A pistol grip at a pistol's rake (about 18°), slimmer than the minigun's, with cheek panels and a magazine's base
 * plate under it; its top at `topY`, where the frame or the stock above it ends.
 */
export function pistolGrip(frame: string, cheeks: string, base: string, topY = 0.035): GunPart[] {
  const dy = topY - 0.035;
  return [
    [
      slab(
        [
          [0.018, 0.035],
          [0.068, 0.035],
          [0.104, -0.085],
          [0.058, -0.085],
        ],
        0.015,
        0.004,
      ).translate(0, dy, 0),
      frame,
    ],
    [
      slab(
        [
          [0.03, 0.02],
          [0.062, 0.02],
          [0.092, -0.072],
          [0.06, -0.072],
        ],
        0.0175,
        0.003,
      ).translate(0, dy, 0),
      cheeks,
    ],
    [box(0.034, 0.008, 0.052, 0, -0.089 + dy, 0.081), base],
  ];
}

/** A trigger guard hanging from `topY` in front of the pistol grip, its front at `frontZ`, and the trigger in it. */
export function triggerGuard(frontZ: number, topY: number, colour: string): GunPart[] {
  const bottom = topY - 0.034,
    backZ = 0.03; // where the grip's front edge is, at the guard's bottom
  return [
    [box(0.008, 0.034, 0.007, 0, topY - 0.017, frontZ), colour],
    [box(0.008, 0.007, backZ - frontZ, 0, bottom + 0.0035, (frontZ + backZ) / 2), colour],
    [new THREE.BoxGeometry(0.006, 0.022, 0.006).rotateX(-0.3).translate(0, topY - 0.012, (frontZ + backZ) / 2), colour],
  ];
}

/** Six-sided bolt heads on a side at these spots, facing out along x; give each spot on both sides with `bothSides`. */
export const bolts = (spots: readonly Point[], colour: string): GunPart[] =>
  spots.map(
    ([x, y, z]): GunPart => [
      new THREE.CylinderGeometry(0.0045, 0.0045, 0.004, 6).rotateZ(Math.PI / 2).translate(x, y, z),
      colour,
    ],
  );

/** Each spot (at +x) and its mirror on the left. */
export const bothSides = (spots: readonly Point[]): Point[] =>
  spots.flatMap(([x, y, z]): Point[] => [
    [x, y, z],
    [-x, y, z],
  ]);

/** A rod across the gun, from x0 to x1 at (y, z): a bolt handle's arm or a charging handle. */
export const rodX = (x0: number, x1: number, r: number, y: number, z: number) =>
  new THREE.CylinderGeometry(r, r, Math.abs(x1 - x0), 6).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y, z);
