// Drafts of the Pickadoll's model (#17, lab: pickadoll), built from code like the people and the cats. Not in the
// game yet: preview.html beside it draws them. The one agreed on moves to src/game/render/.
// A gun is modelled with its muzzle towards -z and its top towards +y, in metres, with the hand's grip at the origin.
import * as THREE from 'three';
import { mergeGeo, paintMat } from '../../../src/game/render/models';

/** One part of a model: a geometry and its sRGB colour. */
type Part = [geometry: THREE.BufferGeometry, colour: string];
type Point = readonly [x: number, y: number, z: number];
/** A draft: its opaque parts, and the glass its paintballs lie in. */
interface Draft {
  name: string;
  parts: Part[];
  glass: THREE.BufferGeometry;
}

const STEEL = '#2f363c', // barrels, grips and the fittings' dark parts
  STEEL_LIGHT = '#59636b',
  BARE_STEEL = '#aeb7bd', // a gas cartridge, a lid
  BRASS = '#d9a441',
  HOSE_DARK = '#23282c',
  WOOD = '#8a5a34', // the grip's cheeks
  BORE = '#0c0e10',
  GLASS = '#cfe9f2';
// the paintballs in the glass: gegga's colours (src/game/sim/ammo.ts), bright, so nobody reads them as anything else
const BALL_COLOURS = ['#ff3b6b', '#ffd400', '#22d3a0', '#2e9bff', '#b45cff', '#ff7a1a'];
const BALL_R_M = 0.016,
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
function tubeZ(z0: number, z1: number, r0: number, r1: number, y: number, sides = 12): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(r1, r0, Math.abs(z1 - z0), sides)
    .rotateX(z1 < z0 ? -Math.PI / 2 : Math.PI / 2)
    .translate(0, y, (z0 + z1) / 2);
}

const tubeY = (y0: number, y1: number, r0: number, r1: number, z: number, sides = 12) =>
  new THREE.CylinderGeometry(r1, r0, y1 - y0, sides).translate(0, (y0 + y1) / 2, z);

const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number) =>
  new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);

// a hose through these points
function hose(points: readonly Point[], radiusM = HOSE_R_M): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curve, points.length * 5, radiusM, 12);
}

const balls = (spots: readonly Point[]): Part[] =>
  spots.map(([x, y, z], i) => [
    new THREE.IcosahedronGeometry(BALL_R_M, 1).translate(x, y, z),
    BALL_COLOURS[i % BALL_COLOURS.length],
  ]);

// the grip every draft shares: steel, leaning back, with cheeks; and the trigger in its guard
const grip = (cheeks: string): Part[] => [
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
const trigger = (colour: string): Part[] => [
  [new THREE.BoxGeometry(0.012, 0.036, 0.01).rotateX(-0.3).translate(0, 0.008, -0.014), colour],
  [box(0.014, 0.006, 0.076, 0, -0.03, -0.015), STEEL],
  [box(0.014, 0.062, 0.006, 0, -0.002, -0.05), STEEL],
];
// a gas bottle under the barrel, round at the front, with a valve at the back
const bottle = (z0: number, z1: number, r: number, y: number, colour: string, valve: string): Part[] => [
  [tubeZ(z0, z1, r, r, y), colour],
  [new THREE.SphereGeometry(r, 12, 6).translate(0, y, z1), colour],
  [tubeZ(z0, z0 + 0.018, r * 0.6, r * 0.6, y, 8), valve],
];

// The pistol in three tiers: one square barn-red body and grip, and what is bolted on grows. 1 is the plain one: a
// short thin barrel, a row of paintballs in a tube along the top, a bare gas cartridge. 2 has a full barrel with a ring
// at the muzzle, an upright jar, a gas bottle and a steel band bolted along its side. 3 has a glass ball, a bell at the
// muzzle, brass, a second hose and a pressure dial.
function tier(level: 1 | 2 | 3): Draft {
  const enamel = '#c2412d', // the red of a painted barn
    enamelDark = '#8f2d20',
    metal = level === 3 ? BRASS : STEEL_LIGHT,
    w = 0.03,
    by = 0.066,
    r = level === 1 ? 0.015 : 0.019,
    topY = 0.104,
    deckY = topY + 0.008, // the body's real top: the slab's rounded edge grows its outline by that much
    muzzleZ = level === 1 ? -0.225 : -0.29,
    // the gas under the barrel: where it starts and ends, how thick it is and how high it sits
    gas = (
      [
        [-0.118, -0.2, 0.015, 0.03],
        [-0.1, -0.205, 0.02, 0.014],
        [-0.1, -0.215, 0.021, 0.012],
      ] as const
    )[level - 1],
    [gasZ0, gasZ1, gasR, gasY] = gas,
    parts: Part[] = [
      [
        slab(
          [
            [0.08, 0.03],
            [0.086, 0.09],
            [0.07, topY],
            [-0.095, topY],
            [-0.11, 0.09],
            [-0.11, 0.042],
            [-0.08, 0.03],
          ],
          w,
          0.008,
        ),
        enamel,
      ],
      ...grip(level === 1 ? '#3a3f44' : WOOD),
      ...trigger(metal),
      [tubeZ(-0.105, muzzleZ, r, r, by), STEEL],
      [box(0.005, 0.012, 0.012, 0, by + r + (level === 3 ? 0.024 : 0.01), muzzleZ + 0.008), metal],
      ...bottle(gasZ0, gasZ1, gasR, gasY, level === 3 ? '#3fa58e' : BARE_STEEL, level === 3 ? BRASS : STEEL),
      ...(level === 3 ? [-0.135, -0.19] : [-0.16]).map(
        (z): Part => [box(0.01, by - gasY, 0.008, 0, (by + gasY) / 2, z), STEEL_LIGHT],
      ),
      // the gas hose: out of the valve on the right, in a loop under the body, and up into its back
      [
        hose([
          [0.012, gasY, gasZ0 + 0.012],
          [0.045, gasY - 0.01, gasZ0 + 0.03],
          [0.06, 0.02, -0.02],
          [0.058, 0.06, 0.045],
          [0.03, 0.08, 0.092],
          [0.0, 0.076, 0.094],
        ]),
        level === 3 ? '#f2c84b' : HOSE_DARK,
      ],
    ];
  let glass: THREE.BufferGeometry;
  // the muzzle: bare on the first, a ring on the second, a bell on the third
  if (level === 1) parts.push([tubeZ(muzzleZ - 0.0005, muzzleZ - 0.0015, r - 0.004, r - 0.004, by), BORE]);
  else if (level === 3)
    parts.push(
      [tubeZ(muzzleZ + 0.055, muzzleZ, r, r + 0.02, by), STEEL],
      [tubeZ(muzzleZ + 0.006, muzzleZ - 0.006, r + 0.024, r + 0.024, by), BRASS],
      [tubeZ(muzzleZ - 0.0065, muzzleZ - 0.0075, r + 0.012, r + 0.012, by), BORE],
    );
  else
    parts.push(
      [tubeZ(muzzleZ + 0.018, muzzleZ - 0.004, r + 0.006, r + 0.006, by), STEEL_LIGHT],
      [tubeZ(muzzleZ - 0.0045, muzzleZ - 0.0055, r - 0.004, r - 0.004, by), BORE],
    );
  if (level === 1) {
    // a tube of paintballs along the top: a cap at each end, and two saddles under it
    const tubeR = 0.02,
      tubeYM = deckY + tubeR + 0.009;
    glass = tubeZ(0.062, -0.058, tubeR, tubeR, tubeYM);
    parts.push(
      [tubeZ(0.074, 0.06, tubeR + 0.003, tubeR + 0.003, tubeYM), STEEL_LIGHT],
      [tubeZ(-0.056, -0.072, tubeR + 0.003, tubeR + 0.003, tubeYM), STEEL_LIGHT],
      ...[0.035, -0.03].map((z): Part => [box(0.03, 0.016, 0.012, 0, deckY + 0.005, z), STEEL_LIGHT]),
      ...balls([0.04, 0.007, -0.026].map((z): Point => [0, tubeYM - tubeR + BALL_R_M + 0.002, z])),
    );
  } else if (level === 2) {
    // an upright jar, with its foot and its lid
    const jarR = 0.036,
      jarY0 = deckY + 0.008,
      jarY1 = jarY0 + 0.07,
      ring = (y: number, turn: number): Point[] =>
        [0, 1, 2].map((i): Point => {
          const a = turn + (i * Math.PI * 2) / 3;
          return [Math.sin(a) * 0.018, y, Math.cos(a) * 0.018];
        });
    glass = tubeY(jarY0, jarY1, jarR, jarR, 0);
    parts.push(
      [tubeY(deckY - 0.002, jarY0 + 0.006, jarR + 0.004, jarR + 0.004, 0), STEEL_LIGHT],
      [tubeY(jarY1 - 0.004, jarY1 + 0.01, jarR + 0.003, jarR + 0.003, 0), BARE_STEEL],
      ...balls([...ring(jarY0 + 0.022, 0), ...ring(jarY0 + 0.046, Math.PI / 3)]),
      // a steel band along the side, where the two halves are bolted together
      [box(w * 2 + 0.004, 0.012, 0.15, 0, 0.06, -0.012), STEEL_LIGHT],
      ...[-0.07, -0.03, 0.015, 0.055].map((z): Part => [box(w * 2 + 0.01, 0.007, 0.007, 0, 0.06, z), STEEL]),
    );
  } else {
    // a glass ball, with its neck, its collar and its lid
    const hopperR = 0.052,
      hopperY = deckY + 0.062;
    glass = new THREE.SphereGeometry(hopperR, 14, 10).translate(0, hopperY, 0);
    parts.push(
      [tubeY(deckY - 0.002, hopperY - hopperR + 0.012, 0.026, 0.03, 0), STEEL_LIGHT],
      [tubeY(hopperY - hopperR + 0.008, hopperY - hopperR + 0.02, 0.036, 0.036, 0), BRASS],
      [tubeY(hopperY + hopperR - 0.012, hopperY + hopperR + 0.004, 0.03, 0.026, 0), BRASS],
      [tubeY(hopperY + hopperR + 0.004, hopperY + hopperR + 0.018, 0.009, 0.012, 0, 8), BRASS],
      ...balls(
        (
          [
            [-0.02, -0.024, -0.012],
            [0.014, -0.027, -0.018],
            [0.0, -0.028, 0.018],
            [-0.026, -0.012, 0.014],
            [0.028, -0.014, 0.008],
            [0.004, -0.004, -0.004],
            [-0.012, 0.004, -0.028],
            [0.018, 0.008, 0.024],
            [-0.016, 0.014, 0.012],
          ] as Point[]
        ).map(([x, y, z]): Point => [x, hopperY + y, z]),
      ),
      // a darker band along the side, bolted with brass, and a collar where the barrel leaves the body
      [box(w * 2 + 0.004, 0.012, 0.15, 0, 0.06, -0.012), enamelDark],
      ...[-0.07, -0.03, 0.015, 0.055].map((z): Part => [box(w * 2 + 0.01, 0.007, 0.007, 0, 0.06, z), BRASS]),
      [tubeZ(-0.108, -0.13, r + 0.012, r + 0.008, by), BRASS],
      [tubeZ(0.08, 0.1, 0.014, 0.014, 0.076, 8), BRASS],
      // the feed hose: from the glass's collar on the left, forward in a bow, into the breech
      [
        hose(
          [
            [-0.03, hopperY - hopperR + 0.014, 0],
            [-0.06, 0.128, -0.025],
            [-0.064, 0.11, -0.075],
            [-0.044, 0.09, -0.104],
            [-0.02, 0.078, -0.114],
          ],
          HOSE_R_M * 0.85,
        ),
        HOSE_DARK,
      ],
      // a pressure dial on the left side, with a red needle
      [
        new THREE.CylinderGeometry(0.02, 0.02, 0.01, 12).rotateZ(Math.PI / 2).translate(-w - 0.005, 0.084, 0.035),
        BRASS,
      ],
      [
        new THREE.CylinderGeometry(0.016, 0.016, 0.002, 12).rotateZ(Math.PI / 2).translate(-w - 0.011, 0.084, 0.035),
        '#f3ead2',
      ],
      [new THREE.BoxGeometry(0.002, 0.015, 0.003).rotateX(0.7).translate(-w - 0.0125, 0.088, 0.031), '#d8452f'],
    );
  }
  return { name: `Pistol ${level}`, parts, glass };
}

// The air pistol as three tiers too, a sharpshooter's gun: one cream body, a long thin barrel and one glass tube of
// paintballs lying along its right side, level with the barrel. The glass stays small and what grows is the aiming.
// 1 has a plain tube of three and iron sights; 2 a counted tube (a brass ring between each ball, a plunger at its
// front), a longer barrel and a small scope; 3 the same tube in a brass cage, the longest barrel with a weight
// at the muzzle, a full scope, two legs to rest it on, and a second tube of paintballs on the left side.
function airTier(level: 1 | 2 | 3): Draft {
  const enamel = '#e9e2cf',
    metal = level === 1 ? STEEL_LIGHT : BRASS,
    w = 0.024,
    by = 0.078,
    r = 0.012,
    muzzleZ = [-0.34, -0.38, -0.42][level - 1],
    gasY = 0.047,
    gasEndZ = [-0.2, -0.3, -0.34][level - 1],
    glassR = 0.02,
    ballCount = level === 1 ? 3 : 4,
    glassM = ballCount * 0.033 + 0.01,
    footM = 0.012,
    sideX = w + glassR + 0.006,
    // a point t metres along the tube's axis, forward from the middle of its foot, and off metres above it
    along = (t: number, off = 0): Point => [sideX, by + 0.002 + off, 0.04 - t],
    // a disc or a length of the tube, its middle t metres along
    cap = (t: number, lengthM: number, radiusM: number) =>
      new THREE.CylinderGeometry(radiusM, radiusM, lengthM, 12).rotateX(-Math.PI / 2).translate(...along(t)),
    ballAt = (i: number) => footM / 2 + 0.004 + BALL_R_M + i * 0.033,
    topM = footM / 2 + glassM + 0.005,
    glassMidM = footM / 2 + glassM / 2,
    parts: Part[] = [
      [
        slab(
          [
            [0.072, 0.034],
            [0.082, 0.078],
            [0.064, 0.094],
            [-0.08, 0.094],
            [-0.1, 0.082],
            [-0.1, 0.036],
          ],
          w,
          0.007,
        ),
        enamel,
      ],
      ...grip(level === 1 ? '#3a3f44' : WOOD),
      ...trigger(level === 3 ? BRASS : STEEL_LIGHT),
      [tubeZ(-0.1, muzzleZ, r, r, by), STEEL],
      [tubeZ(muzzleZ + 0.03, muzzleZ - 0.006, r + 0.007, r + 0.007, by), STEEL],
      [tubeZ(muzzleZ - 0.0065, muzzleZ - 0.0075, r - 0.003, r - 0.003, by), BORE],
      [box(0.005, 0.012, 0.012, 0, by + r + 0.011, muzzleZ + 0.01), STEEL_LIGHT],
      // the gas tube, with a cap to unscrew at the front
      [tubeZ(-0.1, gasEndZ, 0.016, 0.016, gasY), STEEL_LIGHT],
      [tubeZ(gasEndZ, gasEndZ - 0.018, 0.018, 0.018, gasY), metal],
      [box(0.008, 0.04, 0.008, 0, (by + gasY) / 2, gasEndZ + 0.05), STEEL],
      // the hose: from the back of the body, low along the left side, into the gas tube
      [
        hose(
          [
            [0.0, 0.062, 0.084],
            [-w - 0.008, 0.054, 0.055],
            [-w - 0.008, 0.046, -0.03],
            [-w - 0.006, 0.044, -0.1],
            [-0.014, gasY, -0.13],
          ],
          HOSE_R_M * 0.85,
        ),
        '#a8402f',
      ],
    ];
  // the tube of paintballs on the right side, with a foot at the back and a cap at the front
  const tube: Part[] = [
      [cap(0, footM, glassR + 0.004), STEEL_LIGHT],
      [cap(topM, 0.012, glassR + 0.003), metal],
      ...balls(Array.from({ length: ballCount }, (_, i) => along(ballAt(i)))),
    ],
    glasses = [cap(glassMidM, glassM, glassR)];
  if (level >= 2)
    tube.push(
      // a counted magazine: a brass ring between each ball, and a plunger to press them down
      ...Array.from({ length: ballCount - 1 }, (_, i): Part => [cap(ballAt(i + 0.5), 0.004, glassR + 0.002), BRASS]),
      [cap(topM + 0.02, 0.03, 0.004), STEEL_LIGHT],
      [cap(topM + 0.038, 0.008, 0.01), BRASS],
    );
  if (level === 3)
    tube.push(
      // a brass cage round the glass: a rail over it and one under
      ...[-1, 1].map(
        (side): Part => [
          new THREE.BoxGeometry(0.004, 0.006, glassM).translate(...along(glassMidM, side * (glassR + 0.003))),
          BRASS,
        ],
      ),
    );
  // two brackets on the body's side hold it; the third tier has the same tube again on the left side
  for (const side of level === 3 ? [1, -1] : [1]) {
    const acrossM = side === 1 ? 0 : -2 * sideX;
    parts.push(
      ...[0.015, -0.06].map((z): Part => [box(0.02, 0.016, 0.014, side * (w + 0.006), by + 0.002, z), STEEL]),
      ...tube.map(
        ([geometry, colour]): Part => [side === 1 ? geometry : geometry.clone().translate(acrossM, 0, 0), colour],
      ),
    );
    if (side === -1) glasses.push(glasses[0].clone().translate(acrossM, 0, 0));
  }
  if (level === 2) {
    const scopeY = by + r + 0.021,
      scopeR = 0.009;
    parts.push(
      // a small scope: a brass lens at each end, on two feet
      [tubeZ(-0.075, -0.19, scopeR, scopeR, scopeY), STEEL],
      [tubeZ(-0.19, -0.21, scopeR, scopeR + 0.005, scopeY), BRASS],
      [tubeZ(-0.075, -0.06, scopeR, scopeR + 0.003, scopeY), BRASS],
      ...[-0.1, -0.17].map((z): Part => [box(0.006, 0.016, 0.01, 0, by + r + 0.006, z), STEEL_LIGHT]),
    );
  }
  if (level === 3) {
    const scopeY = by + r + 0.03,
      scopeR = 0.013,
      legZ = gasEndZ + 0.04;
    parts.push(
      // a weight at the muzzle, to hold the barrel still
      [tubeZ(muzzleZ + 0.07, muzzleZ + 0.03, r + 0.01, r + 0.01, by), STEEL_LIGHT],
      [tubeZ(muzzleZ + 0.076, muzzleZ + 0.07, r + 0.012, r + 0.012, by), BRASS],
      // the scope: a wide lens at each end, a knob to set it, two feet
      [tubeZ(-0.04, -0.25, scopeR, scopeR, scopeY), STEEL],
      [tubeZ(-0.25, -0.285, scopeR, scopeR + 0.008, scopeY), BRASS],
      [tubeZ(-0.04, -0.018, scopeR, scopeR + 0.005, scopeY), BRASS],
      [tubeY(scopeY + scopeR - 0.002, scopeY + scopeR + 0.012, 0.008, 0.008, -0.13, 8), BRASS],
      ...[-0.075, -0.21].map((z): Part => [box(0.008, 0.022, 0.012, 0, by + r + 0.008, z), STEEL_LIGHT]),
      // two legs under the gas tube, to rest the gun on
      ...[-1, 1].map(
        (side): Part => [
          hose(
            [
              [side * 0.008, gasY - 0.012, legZ],
              [side * 0.055, gasY - 0.11, legZ - 0.03],
            ],
            0.004,
          ),
          STEEL,
        ],
      ),
      [box(0.03, 0.012, 0.014, 0, gasY - 0.014, legZ), BRASS],
    );
  }
  // one mesh for the glass, whose colour is its material's
  return { name: `Air pistol ${level}`, parts, glass: mergeGeo(glasses.map((g): Part => [g, GLASS])) };
}

// The third gun, a short boxy one that sprays, the size of a machine pistol: the grip stands straight under the
// middle of the body, and a long glass magazine of paintballs hangs out of it, below the fist. The gas lies along its
// top on every tier, and each tier adds a barrel: 1 has one and a short magazine; 2 two side by side and a longer
// magazine; 3 three in a bundle, a magazine that curves forward, a grip under the front, brass and a second hose.
function sprayTier(level: 1 | 2 | 3): Draft {
  const enamel = '#2f7f78',
    metal = level === 3 ? BRASS : STEEL_LIGHT,
    w = 0.028,
    by = 0.068,
    deckY = 0.106, // the body's real top, its rounded edge counted
    frontZ = -0.121,
    muzzleZ = level === 3 ? -0.215 : -0.2,
    // each barrel's radius, and where it sits across the gun (x) and over the middle one's height (y)
    barrelR = [0.015, 0.012, 0.011][level - 1],
    barrels = (
      [
        [[0, 0]],
        [
          [-0.013, 0],
          [0.013, 0],
        ],
        [
          [0, 0.013],
          [-0.012, -0.008],
          [0.012, -0.008],
        ],
      ] as const
    )[level - 1],
    gasR = [0.013, 0.016, 0.018][level - 1],
    gasY = deckY + gasR + 0.007,
    magZ = 0.045,
    magTopY = -0.1,
    magR = 0.02,
    ballCount = [3, 5, 7][level - 1],
    magM = ballCount * 0.033 + 0.012,
    bendM = level === 3 ? 0.07 : 0, // how far forward the magazine's end has curved
    // the magazine's middle line, t from 0 at the grip to 1 at its end
    magAt = (t: number): Point => [0, magTopY - magM * t, magZ - bendM * t * t],
    magCurve = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(t => new THREE.Vector3(...magAt(t)))),
    endLean = Math.atan2(2 * bendM, magM), // the curved end points this far forward (rad)
    parts: Part[] = [
      [
        slab(
          [
            [0.085, 0.036],
            [0.091, 0.09],
            [0.081, 0.1],
            [-0.105, 0.1],
            [-0.115, 0.09],
            [-0.115, 0.036],
          ],
          w,
          0.006,
        ),
        enamel,
      ],
      // the grip, straight down, and the collar the magazine goes into
      [box(0.044, 0.14, 0.052, 0, -0.035, magZ), STEEL],
      [box(0.05, 0.07, 0.04, 0, -0.04, magZ), level === 1 ? '#3a3f44' : WOOD],
      [tubeY(magTopY - 0.012, magTopY + 0.004, magR + 0.005, magR + 0.005, magZ), metal],
      ...trigger(metal),
      ...barrels.flatMap(([x, y]): Part[] => [
        [tubeZ(frontZ + 0.01, muzzleZ, barrelR, barrelR, by + y).translate(x, 0, 0), STEEL],
        [tubeZ(muzzleZ - 0.0005, muzzleZ - 0.0015, barrelR - 0.004, barrelR - 0.004, by + y).translate(x, 0, 0), BORE],
      ]),
      // the knob to cock it, and the front sight
      [box(0.016, 0.014, 0.024, w + 0.006, 0.082, -0.03), metal],
      [box(0.006, 0.014, 0.008, 0, deckY + 0.007, -0.105), STEEL],
      // the magazine's end cap
      [
        new THREE.CylinderGeometry(magR + 0.003, magR + 0.003, 0.012, 12).rotateX(endLean).translate(...magAt(1)),
        metal,
      ],
      ...balls(Array.from({ length: ballCount }, (_, i) => magAt((0.01 + BALL_R_M + i * 0.033) / magM))),
      // the gas along the top, in two saddles, and its hose into the body's back
      ...bottle(0.045, -0.06, gasR, gasY, level === 3 ? '#d8452f' : BARE_STEEL, level === 3 ? BRASS : STEEL),
      ...[0.02, -0.045].map((z): Part => [box(0.026, 0.014, 0.01, 0, deckY + 0.004, z), STEEL_LIGHT]),
      [
        hose([
          [0, gasY, 0.051],
          [0.012, gasY + 0.004, 0.078],
          [0.016, 0.09, 0.103],
          [0, 0.07, 0.093],
        ]),
        level === 3 ? '#f2c84b' : HOSE_DARK,
      ],
    ];
  // a band that holds the barrels together at the muzzle
  if (level === 2) parts.push([box(0.058, 0.03, 0.01, 0, by, muzzleZ + 0.016), metal]);
  if (level === 3)
    parts.push(
      [tubeZ(muzzleZ + 0.022, muzzleZ + 0.01, 0.03, 0.03, by + 0.001), BRASS],
      [tubeZ(frontZ + 0.012, frontZ, 0.03, 0.03, by + 0.001), BRASS],
      // a grip under the front
      [tubeY(-0.05, 0.036, 0.015, 0.013, -0.09), WOOD],
      [tubeY(-0.058, -0.05, 0.017, 0.017, -0.09), BRASS],
      // a second hose, on the left, from the body to the barrels
      [
        hose(
          [
            [-w, 0.08, 0.0],
            [-w - 0.02, 0.09, -0.04],
            [-w - 0.018, 0.094, -0.1],
            [-0.022, 0.086, -0.14],
          ],
          HOSE_R_M * 0.85,
        ),
        HOSE_DARK,
      ],
    );
  return { name: `Sprayer ${level}`, parts, glass: new THREE.TubeGeometry(magCurve, 16, magR, 12) };
}

/** The drafts, by what the preview's `?model=` takes: `2`, `l2` and `s2` are tiers of the three guns. */
const DRAFTS = {
  1: () => tier(1),
  2: () => tier(2),
  3: () => tier(3),
  l1: () => airTier(1),
  l2: () => airTier(2),
  l3: () => airTier(3),
  s1: () => sprayTier(1),
  s2: () => sprayTier(2),
  s3: () => sprayTier(3),
} as const;

const glassMat = new THREE.MeshLambertMaterial({
  color: new THREE.Color(GLASS).convertSRGBToLinear(),
  transparent: true,
  opacity: GLASS_OPACITY,
  depthWrite: false,
});

/** A draft's model, the gun and its glass, and its name; the first draft when there is none by that id. */
export function draftModel(id: string): { name: string; model: THREE.Group } {
  // hasOwn, so an id such as `constructor` doesn't find a member of every object
  const draft = (Object.hasOwn(DRAFTS, id) ? DRAFTS[id as keyof typeof DRAFTS] : DRAFTS[1])(),
    model = new THREE.Group(),
    gun = new THREE.Mesh(mergeGeo(draft.parts), paintMat);
  gun.castShadow = true;
  model.add(gun, new THREE.Mesh(draft.glass, glassMat));
  return { name: draft.name, model };
}
