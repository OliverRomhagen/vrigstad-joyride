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
// Gold leaf only on a legendary. Deeper and grittier than the drafts' paints, which washed out at the chase camera.
export const STEEL = '#2f363c', // barrels, grips and the fittings' dark parts
  STEEL_LIGHT = '#59636b',
  BARE_STEEL = '#aeb7bd', // a gas cartridge
  BRASS = '#a9803a', // aged, so it never passes for a legendary's gold leaf
  HOSE_DARK = '#23282c',
  WOOD = '#8a5a34',
  BORE = '#0c0e10',
  FIRE_RED = '#c8261c', // a jam jar's lid
  GASOL_BLUE = '#5d7487',
  GAS_GREEN = '#355e52', // a gas bottle's, dark enough that it never reads as gegga's green
  LENS = '#7fd6ff', // a scope's lens
  GOLD_PEA = '#f5c842', // the pea on the super scope's aerial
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
  GUN_GLASS = '#cfe9f2';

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

/** The grip every gun shares: steel, leaning back, with cheeks. The drafts' trigger is left out: it flickers in play. */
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
