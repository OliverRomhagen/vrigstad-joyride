// A draft of the Pickadoll's model (#17, lab: pickadoll), built from code like the people and the cats. Not in the
// game yet: preview.html beside it draws it. Once agreed on, it moves to src/game/render/.
// A gun is modelled with its muzzle towards -z and its top towards +y, in metres, with the hand's grip at the origin.
import * as THREE from 'three';
import { mergeGeo, paintMat } from '../../../src/game/render/models';

/** One part of a model: a geometry and its sRGB colour. */
type Part = [geometry: THREE.BufferGeometry, colour: string];

// the Pickadoll: a village-built paintball pistol. Enamel body, a glass ball of paintballs on top, a gas bottle under
// the barrel and two hoses between them
const ENAMEL = '#c2412d', // the body: the red of a painted barn
  ENAMEL_DARK = '#8f2d20',
  STEEL = '#2f363c', // the barrel, the grip and the fittings' dark parts
  STEEL_LIGHT = '#59636b',
  BRASS = '#d9a441',
  BOTTLE = '#3fa58e', // the gas bottle
  HOSE_YELLOW = '#f2c84b',
  NEEDLE = '#d8452f',
  HOSE_DARK = '#23282c',
  DIAL = '#f3ead2',
  WOOD = '#8a5a34', // the grip's cheeks
  GLASS = '#cfe9f2';
// the paintballs in the glass: gegga's colours (../sim/ammo.ts), bright, so nobody reads them as anything else
const BALL_COLOURS = ['#ff3b6b', '#ffd400', '#22d3a0', '#2e9bff', '#b45cff', '#ff7a1a'];
const BODY_HALF_W_M = 0.034,
  BARREL_R_M = 0.02,
  BARREL_Y_M = 0.062, // the bore's height over the hand
  MUZZLE_Z_M = -0.3,
  HOPPER_R_M = 0.052,
  HOPPER_Y_M = 0.168,
  HOPPER_Z_M = 0.005,
  BALL_R_M = 0.016,
  BOTTLE_R_M = 0.021,
  BOTTLE_Y_M = 0.012,
  HOSE_R_M = 0.0065;
const GLASS_OPACITY = 0.28;

// a side profile (z, y) extruded across the gun, with rounded edges
function slab(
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
      bevelSegments: 2,
      curveSegments: 4,
    });
  // the shape's x becomes the gun's z, and the extrusion its width
  return g.rotateY(-Math.PI / 2).translate(depth / 2, 0, 0);
}

// a tube along the barrel's direction, from z0 to z1 (m), its radius r0 at z0 and r1 at z1
function tubeZ(z0: number, z1: number, r0: number, r1: number, y: number, sides = 12, x = 0): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(r1, r0, Math.abs(z1 - z0), sides)
    .rotateX(z1 < z0 ? -Math.PI / 2 : Math.PI / 2)
    .translate(x, y, (z0 + z1) / 2);
}

const tubeY = (y0: number, y1: number, r0: number, r1: number, x: number, z: number, sides = 12) =>
  new THREE.CylinderGeometry(r1, r0, y1 - y0, sides).translate(x, (y0 + y1) / 2, z);

const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number) =>
  new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);

// a hose through these points (x, y, z)
function hose(points: readonly (readonly [number, number, number])[], radiusM = HOSE_R_M): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curve, points.length * 5, radiusM, 12);
}

// the paintballs: a heap in the bottom of the glass, the same every time
function hopperBalls(): Part[] {
  const spots: readonly (readonly [number, number, number])[] = [
    [-0.02, -0.024, -0.012],
    [0.014, -0.027, -0.018],
    [0.0, -0.028, 0.018],
    [-0.026, -0.012, 0.014],
    [0.028, -0.014, 0.008],
    [0.004, -0.004, -0.004],
    [-0.012, 0.004, -0.028],
    [0.018, 0.008, 0.024],
    [-0.016, 0.014, 0.012],
  ];
  return spots.map(([x, y, z], i) => [
    new THREE.IcosahedronGeometry(BALL_R_M, 1).translate(x, HOPPER_Y_M + y, HOPPER_Z_M + z),
    BALL_COLOURS[i % BALL_COLOURS.length],
  ]);
}

function pickadollParts(): Part[] {
  const w = BODY_HALF_W_M,
    by = BARREL_Y_M;
  return [
    // the body: a fat teardrop, deepest at the back where the valve sits
    [
      slab(
        [
          [0.075, 0.03],
          [0.085, 0.07],
          [0.07, 0.102],
          [0.02, 0.112],
          [-0.085, 0.1],
          [-0.11, 0.086],
          [-0.11, 0.04],
          [-0.07, 0.026],
        ],
        w,
        0.012,
      ),
      ENAMEL,
    ],
    // a darker band along its side, where the two halves are bolted together
    [box(w * 2 + 0.004, 0.012, 0.15, 0, 0.058, -0.015), ENAMEL_DARK],
    ...[-0.075, -0.03, 0.015, 0.055].map((z): Part => [box(w * 2 + 0.01, 0.007, 0.007, 0, 0.058, z), BRASS]),
    // the grip: steel, leaning back, with wooden cheeks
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
      WOOD,
    ],
    // the trigger and its guard
    [new THREE.BoxGeometry(0.012, 0.036, 0.01).rotateX(-0.3).translate(0, 0.008, -0.014), BRASS],
    [box(0.014, 0.006, 0.076, 0, -0.03, -0.015), STEEL],
    [box(0.014, 0.062, 0.006, 0, -0.002, -0.05), STEEL],
    // the barrel, with a collar where it leaves the body and a bell at the muzzle
    [tubeZ(-0.1, MUZZLE_Z_M + 0.05, BARREL_R_M, BARREL_R_M, by), STEEL],
    [tubeZ(-0.105, -0.128, BARREL_R_M + 0.012, BARREL_R_M + 0.008, by), BRASS],
    [tubeZ(MUZZLE_Z_M + 0.055, MUZZLE_Z_M, BARREL_R_M, BARREL_R_M + 0.02, by), STEEL],
    [tubeZ(MUZZLE_Z_M + 0.006, MUZZLE_Z_M - 0.006, BARREL_R_M + 0.024, BARREL_R_M + 0.024, by, 12), BRASS],
    [tubeZ(MUZZLE_Z_M - 0.0065, MUZZLE_Z_M - 0.0075, BARREL_R_M + 0.012, BARREL_R_M + 0.012, by, 12), '#0c0e10'],
    // the front sight
    [box(0.006, 0.02, 0.014, 0, by + BARREL_R_M + 0.024, MUZZLE_Z_M + 0.012), BRASS],
    // the glass's neck, its collar and its lid
    [tubeY(0.104, HOPPER_Y_M - HOPPER_R_M + 0.012, 0.026, 0.03, 0, HOPPER_Z_M), STEEL_LIGHT],
    [tubeY(HOPPER_Y_M - HOPPER_R_M + 0.008, HOPPER_Y_M - HOPPER_R_M + 0.02, 0.036, 0.036, 0, HOPPER_Z_M, 12), BRASS],
    [tubeY(HOPPER_Y_M + HOPPER_R_M - 0.012, HOPPER_Y_M + HOPPER_R_M + 0.004, 0.03, 0.026, 0, HOPPER_Z_M, 12), BRASS],
    [tubeY(HOPPER_Y_M + HOPPER_R_M + 0.004, HOPPER_Y_M + HOPPER_R_M + 0.018, 0.009, 0.012, 0, HOPPER_Z_M, 8), BRASS],
    ...hopperBalls(),
    // the gas bottle under the barrel, round at the front, with a brass valve at the back
    [tubeZ(-0.1, -0.215, BOTTLE_R_M, BOTTLE_R_M, BOTTLE_Y_M), BOTTLE],
    [new THREE.SphereGeometry(BOTTLE_R_M, 12, 6).translate(0, BOTTLE_Y_M, -0.215), BOTTLE],
    [tubeZ(-0.1, -0.082, BOTTLE_R_M * 0.6, BOTTLE_R_M * 0.6, BOTTLE_Y_M, 8), BRASS],
    // two clamps hold it to the barrel
    ...[-0.135, -0.19].map((z): Part => [box(0.012, 0.062, 0.008, 0, (by + BOTTLE_Y_M) / 2, z), STEEL_LIGHT]),
    // the gas hose: out of the bottle's valve on the right, in a loop under the body, and up into its back
    [
      hose([
        [0.012, BOTTLE_Y_M, -0.088],
        [0.05, 0.0, -0.07],
        [0.07, 0.016, -0.02],
        [0.066, 0.06, 0.045],
        [0.036, 0.084, 0.098],
        [0.0, 0.078, 0.1],
      ]),
      HOSE_YELLOW,
    ],
    [tubeZ(0.08, 0.104, 0.014, 0.014, 0.078, 8), BRASS],
    // the feed hose: from the glass's collar on the left, forward in a bow, into the breech
    [
      hose(
        [
          [-0.03, HOPPER_Y_M - HOPPER_R_M + 0.014, HOPPER_Z_M],
          [-0.062, 0.128, -0.02],
          [-0.066, 0.11, -0.07],
          [-0.046, 0.088, -0.1],
          [-0.02, 0.074, -0.112],
        ],
        HOSE_R_M * 0.85,
      ),
      HOSE_DARK,
    ],
    // a pressure dial on the left side, with a red needle
    [new THREE.CylinderGeometry(0.02, 0.02, 0.01, 12).rotateZ(Math.PI / 2).translate(-w - 0.005, 0.082, 0.035), BRASS],
    [
      new THREE.CylinderGeometry(0.016, 0.016, 0.002, 12).rotateZ(Math.PI / 2).translate(-w - 0.011, 0.082, 0.035),
      DIAL,
    ],
    [new THREE.BoxGeometry(0.002, 0.015, 0.003).rotateX(0.7).translate(-w - 0.0125, 0.086, 0.031), NEEDLE],
  ];
}

const glassMat = new THREE.MeshLambertMaterial({
  color: new THREE.Color(GLASS).convertSRGBToLinear(),
  transparent: true,
  opacity: GLASS_OPACITY,
  depthWrite: false,
});

/** The Pickadoll's model: the gun, and the glass ball its paintballs lie in. */
export function pickadollModel(): THREE.Group {
  const model = new THREE.Group(),
    gun = new THREE.Mesh(mergeGeo(pickadollParts()), paintMat),
    glass = new THREE.Mesh(new THREE.SphereGeometry(HOPPER_R_M, 14, 10).translate(0, HOPPER_Y_M, HOPPER_Z_M), glassMat);
  gun.castShadow = true;
  model.add(gun, glass);
  return model;
}
