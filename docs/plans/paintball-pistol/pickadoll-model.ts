// Drafts of the Pickadoll's model (#17, lab: pickadoll), built from code like the people and the cats. Not in the
// game yet: preview.html beside it draws them. The one agreed on moves to src/game/render/.
// A gun is modelled with its muzzle towards -z and its top towards +y, in metres, with the hand's grip at the origin.
import * as THREE from 'three';
import { mergeGeo, paintMat } from '../../../src/game/render/models';
import { EPA_GREEN } from '../npc-drafts/people-model';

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
  BRASS = '#a9803a', // aged, so it never passes for a legendary's gold leaf
  HOSE_DARK = '#23282c',
  WOOD = '#8a5a34', // the grip's cheeks
  BORE = '#0c0e10',
  GLASS = '#cfe9f2',
  RUBBER = '#1c1c1c', // valves, end caps and a shovel's grip: black rubber, a shade off BORE
  FUSE = '#5a4a30', // a firecracker's fuse, the brown of tarred cord
  FIRE_RED = '#c8261c', // the fire extinguisher's red, also a jam jar's lid and a record's label
  GASOL_BLUE = '#5d7487', // a gasol bottle's
  OFF_WHITE = '#f4f1ea', // string, dice, cassette reels and stickers
  VINYL = '#0c0e10', // a record's black, the same as BORE
  KIOSK_TRIM = '#e8b21a', // Kiosken's body: its fittings and mounts
  SKROT_TRIM = '#a8481f', // Skroten's body: its fittings and mounts, rust-red
  LIME = '#9be22d', // EPA's fittings, and the lime energy-drink can
  SCUFFED_TAPE = '#3a3d42',
  HEADLIGHT = '#fff3c4', // a headlight's warm glass
  TYRE = '#141414',
  WHITEWALL = '#efe9dc', // a whitewall tyre's band
  HOT_WATER_ORANGE = '#d8642a', // a rubber hot-water bottle
  HOT_WATER_RIBS = '#b04f1f', // its ribs, a shade darker
  LENS = '#7fd6ff', // a scope's lens
  GOLD_PEA = '#f5c842', // a gold shot, and the pea on the super scope's aerial
  PINE_GREEN = '#2f6f34', // the pine-tree charm
  FRESHENER_GREEN = '#2f8f3a', // the pine-tree air freshener
  HOSE_GOLD = '#f2c84b', // a top tier's hose
  OXBLOOD = '#8f2d20', // a darker band than the kiosk's red
  SCRATCH_SILVER = '#c9ced3', // a scratch card's silver field
  ENAMEL = '#e9e2cf', // an air pistol's cream enamel
  GRIP_GREY = '#3a3f44', // a first tier's plain grip
  HOSE_RED = '#a8402f',
  CARPET_BLACK = '#24262a'; // a speaker box's carpet
// the paintballs in the glass are all the loaded ammo's colour, one of gegga's (src/game/sim/ammo.ts), bright, so
// nobody reads them as anything else; the drafts show the pink one
const AMMO = '#ff3b6b';
const BALL_R_M = 0.016,
  HOSE_R_M = 0.0065;
const GLASS_OPACITY = 0.28;
// The makers: each family of weapons is made by someone in the village, known by one colour and one shape. Kiosken
// (the pistol): glossy red plastic, kiosk-yellow trim. Skroten (the sprayer, the fotanglar): rust primer welded to a
// mismatched grey-blue sheet. Jaktlaget (the rifle, Gamla Bettan): wood, hunter green and orange baler twine.
// Smedjan (the shovel, the shotgun): black iron and pale ash. Gold leaf only on a legendary.
// a gas bottle's green, dark enough that it never reads as gegga's
const GAS_GREEN = '#355e52';
const KIOSK_RED = '#b3261e',
  KIOSK_YELLOW = '#f2c230', // the kiosk's own (KIOSK_COLOUR in src/game/render/places.ts)
  RUST = '#d2692f', // Skroten's (MARK_COLOUR's cars)
  SHEET = '#56616a',
  WELD = '#3a3a36',
  HUNTER_GREEN = '#2f4a2e',
  TWINE = '#ff6a13',
  BEECH = '#a87a45',
  WALNUT = '#6b3f22',
  OLD_WALNUT = '#4a2c18',
  HORN = '#efe6d2',
  IRON = '#26282a',
  ASH = '#d9c39a',
  GALVANISED = '#b7c0c4',
  GOLD_LEAF = '#d4a52a';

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
      bevelSegments: 1, // one 45-degree chamfer: two ink lines along an edge, where two steps drew three
      curveSegments: 4,
    });
  // the shape's x becomes the gun's z, and the extrusion its width
  return g.rotateY(-Math.PI / 2).translate(depth / 2, 0, 0);
}

// A thin rod under 2 cm across is a few pixels wide in play: 8 sides there, 12 on anything thicker
const SMALL_TUBE_R_M = 0.01;
const sidesFor = (r0: number, r1: number) => (Math.max(r0, r1) < SMALL_TUBE_R_M ? 8 : 12);

// a tube along the barrel's direction, from z0 to z1 (m), its radius r0 at z0 and r1 at z1
function tubeZ(
  z0: number,
  z1: number,
  r0: number,
  r1: number,
  y: number,
  sides = sidesFor(r0, r1),
): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(r1, r0, Math.abs(z1 - z0), sides)
    .rotateX(z1 < z0 ? -Math.PI / 2 : Math.PI / 2)
    .translate(0, y, (z0 + z1) / 2);
}

const tubeY = (y0: number, y1: number, r0: number, r1: number, z: number, sides = sidesFor(r0, r1)) =>
  new THREE.CylinderGeometry(r1, r0, y1 - y0, sides).translate(0, (y0 + y1) / 2, z);

const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number) =>
  new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);

// a hose through these points
function hose(points: readonly Point[], radiusM = HOSE_R_M): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  // three steps between points bend it under the ink's 34 degrees; twelve sides, as fewer ink every facet
  return new THREE.TubeGeometry(curve, points.length * 3, radiusM, 12);
}

const _up = new THREE.Vector3(0, 1, 0),
  _turn = new THREE.Quaternion();
// a part built along +y, turned to point along `dir` and moved to `at`
const pointAlong = (g: THREE.BufferGeometry, dir: THREE.Vector3, at: THREE.Vector3) =>
  g.applyQuaternion(_turn.setFromUnitVectors(_up, dir.clone().normalize())).translate(at.x, at.y, at.z);

// Every gun's hose has a clamp ring at each end, steel, or brass from the third tier: the thread all the makers share.
function clampedHose(points: readonly Point[], colour: string, clamp: string, radiusM = HOSE_R_M): Part[] {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))),
    ring = (t: number): Part => [
      pointAlong(
        new THREE.CylinderGeometry(radiusM * 1.7, radiusM * 1.7, 0.008, 6),
        curve.getTangentAt(t),
        curve.getPointAt(t),
      ),
      clamp,
    ];
  return [[hose(points, radiusM), colour], ring(0.02), ring(0.98)];
}

const balls = (spots: readonly Point[], colour = AMMO, radiusM = BALL_R_M): Part[] =>
  // 20 faces, each inked, so a ball reads as a die: this world's ammo, a quarter of a rounder ball's triangles
  spots.map(([x, y, z]): Part => [new THREE.IcosahedronGeometry(radiusM, 0).translate(x, y, z), colour]);

// a flat plate: an outline (x, z) seen from above, this thick (m), its top at y
function plate(points: readonly (readonly [number, number])[], thickM: number, y: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], -points[0][1]);
  for (const [x, z] of points.slice(1)) shape.lineTo(x, -z);
  // the shape's y becomes the gun's -z after the turn, so it is given negated; the extrusion goes down
  return new THREE.ExtrudeGeometry(shape, { depth: thickM, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, y - thickM, 0);
}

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

// The pistol, Kiosken's: one glossy red body with kiosk-yellow trim, and what is bolted on grows. 1 is the plain one:
// a short thin barrel and three paintballs in a tube along the top, like a sweet dispenser. 2 has a full barrel with
// a ring at the muzzle, an upright jar and a yellow stripe along its side. 3 has a glass ball of paintballs with a
// crank, a gumball machine, a bell at the muzzle, brass and a second hose. 4 is the legendary, Trisspuffran, the
// kiosk's scratch ticket as a gun: the third in gold leaf, a scratch card bolted to its left side with two symbols
// that match and a third still silver, a coin on a chain to scratch it with, and one golden ball among the pink:
// the shot that wins.
function tier(level: 1 | 2 | 3 | 4): Draft {
  const legendary = level === 4,
    enamel = legendary ? GOLD_LEAF : KIOSK_RED,
    metal = level >= 3 ? BRASS : STEEL_LIGHT,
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
      ...grip(level === 1 ? KIOSK_YELLOW : WOOD),
      ...trigger(metal),
      [tubeZ(-0.105, muzzleZ, r, r, by), STEEL],
      [box(0.005, 0.012, 0.012, 0, by + r + (level >= 3 ? 0.024 : 0.01), muzzleZ + 0.008), metal],
      ...bottle(gasZ0, gasZ1, gasR, gasY, level >= 3 ? GAS_GREEN : BARE_STEEL, level >= 3 ? BRASS : STEEL),
      ...(level >= 3 ? [-0.135, -0.19] : [-0.16]).map(
        (z): Part => [box(0.01, by - gasY, 0.008, 0, (by + gasY) / 2, z), STEEL_LIGHT],
      ),
      // the gas hose: out of the valve on the right, in a loop under the body, and up into its back
      ...clampedHose(
        [
          [0.012, gasY, gasZ0 + 0.012],
          [0.045, gasY - 0.01, gasZ0 + 0.03],
          [0.06, 0.02, -0.02],
          [0.058, 0.06, 0.045],
          [0.03, 0.08, 0.092],
          [0.0, 0.076, 0.094],
        ],
        level >= 3 ? HOSE_GOLD : HOSE_DARK,
        metal,
      ),
    ];
  let glass: THREE.BufferGeometry;
  // the muzzle: bare on the first, a ring on the second, a bell from the third
  if (level === 1) parts.push([tubeZ(muzzleZ - 0.0005, muzzleZ - 0.0015, r - 0.004, r - 0.004, by), BORE]);
  else if (level >= 3)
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
    // a tube of paintballs along the top, a yellow cap at each end like a sweet dispenser, and two saddles under it
    const tubeR = 0.02,
      tubeYM = deckY + tubeR + 0.009;
    glass = tubeZ(0.062, -0.058, tubeR, tubeR, tubeYM);
    parts.push(
      [tubeZ(0.074, 0.06, tubeR + 0.003, tubeR + 0.003, tubeYM), KIOSK_YELLOW],
      [tubeZ(-0.056, -0.072, tubeR + 0.003, tubeR + 0.003, tubeYM), KIOSK_YELLOW],
      ...[0.035, -0.03].map((z): Part => [box(0.03, 0.016, 0.012, 0, deckY + 0.005, z), STEEL_LIGHT]),
      ...balls([0.04, 0.007, -0.026].map((z): Point => [0, tubeYM - tubeR + BALL_R_M + 0.002, z])),
    );
  } else if (level === 2) {
    // an upright jar, with its foot and its yellow lid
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
      [tubeY(jarY1 - 0.004, jarY1 + 0.012, 0.04, 0.04, 0), KIOSK_YELLOW],
      ...balls([...ring(jarY0 + 0.022, 0), ...ring(jarY0 + 0.046, Math.PI / 3)]),
      // a yellow stripe along the side, the kiosk's trim
      [box(w * 2 + 0.004, 0.012, 0.15, 0, 0.06, -0.012), KIOSK_YELLOW],
    );
  } else {
    // a glass ball, with its neck, its collar and its lid, and a crank on the collar's right: a gumball machine
    const hopperR = 0.052,
      hopperY = deckY + 0.062,
      collarY = hopperY - hopperR + 0.014;
    glass = new THREE.SphereGeometry(hopperR, 14, 10).translate(0, hopperY, 0);
    parts.push(
      [tubeY(deckY - 0.002, hopperY - hopperR + 0.012, 0.026, 0.03, 0), STEEL_LIGHT],
      [tubeY(hopperY - hopperR + 0.008, hopperY - hopperR + 0.02, 0.036, 0.036, 0), BRASS],
      [tubeY(hopperY + hopperR - 0.012, hopperY + hopperR + 0.004, 0.03, 0.026, 0), BRASS],
      [tubeY(hopperY + hopperR + 0.004, hopperY + hopperR + 0.018, 0.009, 0.012, 0, 8), BRASS],
      [new THREE.CylinderGeometry(0.012, 0.012, 0.006, 10).rotateZ(Math.PI / 2).translate(0.04, collarY, 0), BRASS],
      [box(0.004, 0.004, 0.025, 0.045, collarY, 0.012), BRASS],
      [tubeY(collarY - 0.002, collarY + 0.012, 0.004, 0.004, 0.024, 6).translate(0.05, 0, 0), KIOSK_YELLOW],
      // a darker band along the side, bolted with brass
      [box(w * 2 + 0.004, 0.012, 0.15, 0, 0.06, -0.012), legendary ? KIOSK_RED : OXBLOOD],
      ...[-0.07, 0.055].map((z): Part => [box(w * 2 + 0.01, 0.007, 0.007, 0, 0.06, z), BRASS]),
      [tubeZ(-0.108, -0.13, r + 0.012, r + 0.008, by), BRASS],
      [tubeZ(0.08, 0.1, 0.014, 0.014, 0.076, 8), BRASS],
      // the feed hose: from the glass's collar on the left, forward in a bow, into the breech
      ...clampedHose(
        [
          [-0.03, hopperY - hopperR + 0.014, 0],
          [-0.06, 0.128, -0.025],
          [-0.064, 0.11, -0.075],
          [-0.044, 0.09, -0.104],
          [-0.02, 0.078, -0.114],
        ],
        HOSE_DARK,
        BRASS,
        HOSE_R_M * 0.85,
      ),
    );
    if (legendary)
      parts.push(
        // the scratch card on the left side: a cream card, its silver field, two symbols scratched free that match,
        // and the third still silver
        [box(0.002, 0.05, 0.09, -w - 0.001, 0.058, -0.02), HORN],
        [box(0.002, 0.024, 0.074, -w - 0.002, 0.054, -0.02), SCRATCH_SILVER],
        ...[-0.044, -0.02].map((z): Part => [box(0.002, 0.016, 0.016, -w - 0.003, 0.054, z), KIOSK_YELLOW]),
        // the coin to scratch with, on a short chain from the back of the body
        [
          hose(
            [
              [-w - 0.004, 0.04, 0.06],
              [-w - 0.012, 0.0, 0.07],
              [-w - 0.01, -0.03, 0.06],
            ],
            0.0015,
          ),
          BARE_STEEL,
        ],
        [
          new THREE.CylinderGeometry(0.013, 0.013, 0.003, 12).rotateZ(Math.PI / 2).translate(-w - 0.01, -0.044, 0.06),
          BRASS,
        ],
      );
    const winner = 5; // the one golden ball, the shot that wins
    parts.push(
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
      ).map(([g, colour], i): Part => [g, legendary && i === winner ? GOLD_LEAF : colour]),
    );
  }
  return { name: ['Ärtpuffra', 'Pickadoll', 'Pistol 3', 'Trisspuffran'][level - 1], parts, glass };
}

// The rifle, Jaktlaget's, the sharpshooter's gun from Luftgevär to Älgstudsare: a wooden stock held to the shoulder,
// a long thin barrel and a glass tube of paintballs under it, held to the barrel by a band. A sling of orange baler
// twine sags from the butt to the fore-end on every tier. What grows is the aiming. 1 is beech with iron sights; 2
// walnut, a longer barrel, a small scope, a green cheek rest and a counted tube; 3 the longest barrel with a weight at
// the muzzle, a full brass scope, two legs, a horn tip on the fore-end and a bolt handle that is an antler's tine.
// The butt reaches back past the hand (+z), so it is held with two hands, unlike the others.
function rifleTier(level: 1 | 2 | 3): Draft {
  const wood = level === 1 ? BEECH : WALNUT,
    metal = level === 3 ? BRASS : STEEL_LIGHT,
    by = 0.088,
    r = 0.01,
    muzzleZ = [-0.62, -0.7, -0.8][level - 1],
    magY = 0.058,
    magR = 0.016,
    magZ0 = -0.09,
    magZ1 = -0.28,
    ballCount = level === 1 ? 4 : 5,
    ballR = 0.012,
    ballAt = (i: number) => magZ0 - 0.012 - ballR - i * ((magZ0 - magZ1 - 0.03) / ballCount),
    parts: Part[] = [
      // the stock, one piece from the butt to the fore-end, narrowing at the wrist behind the hand
      [
        slab(
          [
            [0.36, 0.064],
            [0.13, 0.07],
            [0.05, 0.075],
            [-0.075, 0.075],
            [-0.082, 0.058],
            [-0.072, 0.042],
            [0.07, 0.03],
            [0.36, -0.08],
          ],
          0.02,
          0.006,
        ),
        wood,
      ],
      // the butt pad, Jaktlaget's green
      [box(0.038, 0.15, 0.012, 0, -0.008, 0.368), HUNTER_GREEN],
      ...grip(wood),
      ...trigger(metal),
      // the action, the barrel and its muzzle
      [tubeZ(0.05, -0.07, 0.016, 0.016, by), STEEL],
      [tubeZ(-0.07, muzzleZ, r, r, by), STEEL],
      [tubeZ(muzzleZ + 0.02, muzzleZ - 0.004, r + 0.004, r + 0.004, by), metal],
      [tubeZ(muzzleZ - 0.0045, muzzleZ - 0.0055, r - 0.004, r - 0.004, by), BORE],
      // the tube of paintballs under the barrel, its cap at the front, and the band round both
      [tubeZ(magZ1 + 0.002, magZ1 - 0.012, magR + 0.003, magR + 0.003, magY), metal],
      [box(0.03, 0.052, 0.012, 0, (by + magY) / 2 + 0.002, magZ1 - 0.02), metal],
      ...balls(
        Array.from({ length: ballCount }, (_, i): Point => [0, magY, ballAt(i)]),
        AMMO,
        ballR,
      ),
      // the sling: baler twine from a ring under the butt, sagging under the gun, to one under the fore-end
      [
        hose(
          [
            [0, -0.055, 0.29],
            [0.004, -0.13, 0.13],
            [0.004, -0.12, -0.02],
            [0, 0.03, -0.065],
          ],
          0.0045,
        ),
        TWINE,
      ],
    ];
  if (level === 1)
    parts.push(
      // iron sights: a blade at the muzzle, a notch over the action
      [box(0.004, 0.014, 0.01, 0, by + r + 0.007, muzzleZ + 0.03), STEEL],
      [box(0.018, 0.012, 0.008, 0, by + 0.02, -0.02), STEEL],
    );
  if (level >= 2) {
    const scopeY = by + 0.04,
      scopeR = level === 3 ? 0.014 : 0.011,
      scopeZ0 = level === 3 ? 0.06 : 0.04,
      scopeZ1 = level === 3 ? -0.2 : -0.14;
    parts.push(
      // the scope, a wider lens at each end, on two feet
      [tubeZ(scopeZ0, scopeZ1, scopeR, scopeR, scopeY), STEEL],
      [tubeZ(scopeZ1, scopeZ1 - 0.035, scopeR, scopeR + 0.008, scopeY), metal],
      [tubeZ(scopeZ0 + 0.02, scopeZ0, scopeR + 0.005, scopeR, scopeY), metal],
      ...[scopeZ0 - 0.04, scopeZ1 + 0.04].map((z): Part => [box(0.008, 0.026, 0.012, 0, by + 0.02, z), STEEL_LIGHT]),
      // a green cheek rest on the stock, and brass rings counting the balls in the tube
      [box(0.042, 0.02, 0.1, 0, 0.078, 0.2), HUNTER_GREEN],
      ...Array.from(
        { length: ballCount - 1 },
        (_, i): Part => [
          tubeZ(ballAt(i + 0.5) + 0.002, ballAt(i + 0.5) - 0.002, magR + 0.002, magR + 0.002, magY),
          BRASS,
        ],
      ),
    );
  }
  if (level === 3) {
    const legZ = magZ1 - 0.03;
    parts.push(
      // a weight at the muzzle, a knob on the scope, a horn tip on the fore-end
      [tubeZ(muzzleZ + 0.09, muzzleZ + 0.05, r + 0.01, r + 0.01, by), STEEL_LIGHT],
      [tubeZ(muzzleZ + 0.096, muzzleZ + 0.09, r + 0.012, r + 0.012, by), BRASS],
      [tubeY(by + 0.052, by + 0.066, 0.008, 0.008, -0.07, 8), BRASS],
      [box(0.044, 0.036, 0.018, 0, 0.058, -0.087), HORN],
      // the bolt handle: an antler's tine, out to the right
      [
        pointAlong(
          new THREE.ConeGeometry(0.006, 0.05, 5).translate(0, 0.025, 0),
          new THREE.Vector3(1, 0.5, 0.25),
          new THREE.Vector3(0.014, by, 0.03),
        ),
        HORN,
      ],
      // two legs to rest it on, from under the band
      ...[-1, 1].map(
        (side): Part => [
          hose(
            [
              [side * 0.008, magY - 0.012, legZ],
              [side * 0.06, magY - 0.13, legZ - 0.03],
            ],
            0.005,
          ),
          STEEL,
        ],
      ),
      [box(0.03, 0.012, 0.014, 0, magY - 0.016, legZ), BRASS],
    );
  } else
    parts.push([
      pointAlong(
        new THREE.CylinderGeometry(0.005, 0.005, 0.03, 6).translate(0, 0.015, 0),
        new THREE.Vector3(1, 0.3, 0),
        new THREE.Vector3(0.014, by, 0.03),
      ),
      STEEL,
    ]);
  return {
    name: ['Luftgevär', 'Rifle 2', 'Älgstudsare'][level - 1],
    parts,
    glass: tubeZ(magZ0, magZ1, magR, magR, magY),
  };
}

// Guldärtpuffran, the sharpshooter line's legendary, after the rifle's three tiers: Jaktlaget's long, thin pistol in gold
// leaf, the one gun the name promises. A super scope for its very sure aim, a glass tube of golden peas on each side
// and, on the scope, a radio aerial with a pea on its tip: its fast peas find their way to a target.
// It began as the third of three air pistol tiers, which is why the body's code still takes a tier.
function airTier(level: 1 | 2 | 3, gold = false): Draft {
  const enamel = gold ? GOLD_LEAF : ENAMEL,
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
      ...grip(level === 1 ? GRIP_GREY : WOOD),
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
      ...clampedHose(
        [
          [0.0, 0.062, 0.084],
          [-w - 0.008, 0.054, 0.055],
          [-w - 0.008, 0.046, -0.03],
          [-w - 0.006, 0.044, -0.1],
          [-0.014, gasY, -0.13],
        ],
        HOSE_RED,
        metal,
        HOSE_R_M * 0.85,
      ),
    ];
  // the tube of paintballs on the right side, with a foot at the back and a cap at the front
  const tube: Part[] = [
      [cap(0, footM, glassR + 0.004), STEEL_LIGHT],
      [cap(topM, 0.012, glassR + 0.003), metal],
      ...balls(
        Array.from({ length: ballCount }, (_, i) => along(ballAt(i))),
        gold ? GOLD_PEA : AMMO,
      ),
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
      scopeR = gold ? 0.019 : 0.013,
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
      // the legendary's: the aerial on the scope, its tip a pea, and its name's cream band on the body's left side
      ...(gold
        ? ([
            [tubeY(scopeY + scopeR - 0.002, scopeY + scopeR + 0.09, 0.0025, 0.0015, -0.2, 6), BRASS],
            [new THREE.IcosahedronGeometry(0.008, 1).translate(0, scopeY + scopeR + 0.096, -0.2), GOLD_PEA],
            [box(0.002, 0.02, 0.12, -w - 0.001, 0.06, -0.01), HORN],
          ] as Part[])
        : []),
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
  return {
    name: gold ? 'Guldärtpuffran' : `Air pistol ${level}`,
    parts,
    glass: mergeGeo(glasses.map((g): Part => [g, GLASS])),
  };
}

// The sprayer, Skroten's, a short boxy gun the size of a machine pistol, for many shots fast: two sheets that don't
// match welded into one body, rust primer in front and grey-blue behind. The grip stands straight under the middle,
// and the paintballs hang out of it in glass below the fist. The gas lies along the top, and each tier adds a barrel.
// 1, Kpisten, has one barrel and a jam jar for a magazine, screwed in by its red lid; 2 two barrels, a long magazine
// and a fire extinguisher for gas; 3 three barrels in a brass-ringed bundle, a magazine that curves forward, a grip
// under the front, a squat gasol bottle and a second hose.
function sprayTier(level: 1 | 2 | 3): Draft {
  const SEAM_Z = -0.02, // where the two sheets are welded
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
    // the gas: a bare cartridge, a fire extinguisher, a gasol bottle
    gasR = [0.013, 0.017, 0.021][level - 1],
    gasColour = [BARE_STEEL, FIRE_RED, GASOL_BLUE][level - 1],
    gasY = deckY + gasR + 0.007,
    magZ = 0.045,
    magTopY = -0.1,
    magR = 0.02,
    ballCount = [2, 5, 7][level - 1],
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
            [SEAM_Z, 0.1],
            [SEAM_Z, 0.036],
          ],
          w,
          0.006,
        ),
        SHEET,
      ],
      [
        slab(
          [
            [SEAM_Z, 0.036],
            [SEAM_Z, 0.1],
            [-0.105, 0.1],
            [-0.115, 0.09],
            [-0.115, 0.036],
          ],
          w,
          0.006,
        ),
        RUST,
      ],
      [box(w * 2 + 0.004, 0.07, 0.007, 0, 0.068, SEAM_Z), WELD],
      // the grip, straight down
      [box(0.044, 0.14, 0.052, 0, -0.035, magZ), STEEL],
      [box(0.05, 0.07, 0.04, 0, -0.04, magZ), level === 1 ? GRIP_GREY : WOOD],
      ...trigger(metal),
      ...barrels.flatMap(([x, y]): Part[] => [
        [tubeZ(frontZ + 0.01, muzzleZ, barrelR, barrelR, by + y).translate(x, 0, 0), STEEL],
        [tubeZ(muzzleZ - 0.0005, muzzleZ - 0.0015, barrelR - 0.004, barrelR - 0.004, by + y).translate(x, 0, 0), BORE],
      ]),
      // the knob to cock it, and the front sight
      [box(0.016, 0.014, 0.024, w + 0.006, 0.082, -0.03), metal],
      [box(0.006, 0.014, 0.008, 0, deckY + 0.007, -0.105), STEEL],
      // the gas along the top, in two saddles, and its hose into the body's back
      ...bottle(0.045, -0.06, gasR, gasY, gasColour, level === 3 ? BRASS : STEEL),
      ...[0.02, -0.045].map((z): Part => [box(0.026, 0.014, 0.01, 0, deckY + 0.004, z), STEEL_LIGHT]),
      ...clampedHose(
        [
          [0, gasY, 0.051],
          [0.012, gasY + 0.004, 0.078],
          [0.016, 0.09, 0.103],
          [0, 0.07, 0.093],
        ],
        level === 3 ? HOSE_GOLD : HOSE_DARK,
        metal,
      ),
    ];
  let glass: THREE.BufferGeometry;
  if (level === 1) {
    // a jam jar, upside down under the grip, screwed in by its red lid: Kpisten runs on a syltburk
    const jarR = 0.028,
      jarY1 = magTopY - 0.006,
      jarY0 = jarY1 - 0.075;
    glass = tubeY(jarY0, jarY1, jarR, jarR, magZ);
    parts.push(
      [tubeY(jarY1 - 0.002, magTopY + 0.008, jarR + 0.003, jarR + 0.003, magZ), FIRE_RED],
      ...balls(
        [jarY1 - 0.022, jarY1 - 0.052].map((y, i): Point => [i ? 0.006 : -0.005, y, magZ + (i ? -0.004 : 0.004)]),
      ),
    );
  } else {
    glass = new THREE.TubeGeometry(magCurve, 16, magR, 12);
    parts.push(
      // the collar the magazine goes into, and its end cap
      [tubeY(magTopY - 0.012, magTopY + 0.004, magR + 0.005, magR + 0.005, magZ), metal],
      [
        new THREE.CylinderGeometry(magR + 0.003, magR + 0.003, 0.012, 12).rotateX(endLean).translate(...magAt(1)),
        metal,
      ],
      ...balls(Array.from({ length: ballCount }, (_, i) => magAt((0.01 + BALL_R_M + i * 0.033) / magM))),
    );
  }
  // a band that holds the barrels together at the muzzle; the extinguisher's black nozzle
  if (level === 2)
    parts.push(
      [box(0.058, 0.03, 0.01, 0, by, muzzleZ + 0.016), metal],
      [box(0.012, 0.012, 0.03, 0, gasY + gasR + 0.004, 0.06), RUBBER],
    );
  if (level === 3)
    parts.push(
      [tubeZ(muzzleZ + 0.022, muzzleZ + 0.01, 0.03, 0.03, by + 0.001), BRASS],
      [tubeZ(frontZ + 0.012, frontZ, 0.03, 0.03, by + 0.001), BRASS],
      // a grip under the front
      [tubeY(-0.05, 0.036, 0.015, 0.013, -0.09), WOOD],
      [tubeY(-0.058, -0.05, 0.017, 0.017, -0.09), BRASS],
      // a second hose, on the left, from the body to the barrels
      ...clampedHose(
        [
          [-w, 0.08, 0.0],
          [-w - 0.02, 0.09, -0.04],
          [-w - 0.018, 0.094, -0.1],
          [-0.022, 0.086, -0.14],
        ],
        HOSE_DARK,
        BRASS,
        HOSE_R_M * 0.85,
      ),
    );
  return { name: level === 1 ? 'Kpisten' : `Sprayer ${level}`, parts, glass };
}

// The shovel, Smedjan's: the first melee weapon, and what you dig treasure up with, so each tier digs better. It lies
// along -z from its D-grip, which the hand holds at the origin. 1 has an ash shaft, a flat galvanised blade and a
// wrap of black tape; 2 a black iron shaft, a pointed blade with treads for the foot, and a splat of gegga on its
// back; 3 a brass edge on the blade and a dowsing rod, a forked twig, taped to the shaft: why it finds treasure.
function shovelTier(level: 1 | 2 | 3): Draft {
  const shaft = level === 1 ? ASH : IRON,
    shaftR = 0.016,
    bladeZ = -0.97, // where the blade starts
    parts: Part[] = [
      // the D-grip: a bar across for the hand, and a half ring down to the shaft
      [new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8).rotateZ(Math.PI / 2), ASH],
      [new THREE.TorusGeometry(0.05, 0.01, 6, 12, Math.PI).rotateX(-Math.PI / 2), shaft],
      [tubeZ(-0.05, bladeZ + 0.03, shaftR, shaftR, 0, 10), shaft],
      // the socket the shaft goes into
      [tubeZ(bladeZ + 0.06, bladeZ, shaftR + 0.003, shaftR + 0.006, 0, 10), level === 1 ? GALVANISED : IRON],
    ];
  if (level === 1)
    parts.push(
      [box(0.2, 0.004, 0.26, 0, 0, bladeZ - 0.13), GALVANISED],
      [tubeZ(-0.42, -0.48, shaftR + 0.002, shaftR + 0.002, 0, 10), RUBBER],
    );
  else {
    // a pointed blade, with two treads on its top edge for the foot
    const tip: [number, number][] = [
      [-0.1, bladeZ],
      [0.1, bladeZ],
      [0.1, bladeZ - 0.19],
      [0, bladeZ - 0.28],
      [-0.1, bladeZ - 0.19],
    ];
    parts.push(
      [plate(tip, 0.005, 0.0025), GALVANISED],
      ...[-1, 1].map((side): Part => [box(0.07, 0.012, 0.02, side * 0.062, 0.004, bladeZ - 0.01), IRON]),
      // a splat of gegga on its back, from the last one it hit
      [new THREE.CylinderGeometry(0.045, 0.05, 0.002, 9).translate(0.02, 0.0035, bladeZ - 0.12), AMMO],
      [new THREE.CylinderGeometry(0.012, 0.014, 0.002, 6).translate(-0.04, 0.0035, bladeZ - 0.07), AMMO],
    );
    if (level === 3) {
      const twig = '#8a6a3a';
      parts.push(
        // a brass edge on the point
        ...[-1, 1].map(
          (side): Part => [
            hose(
              [
                [side * 0.1, 0.0005, bladeZ - 0.19],
                [0, 0.0005, bladeZ - 0.28],
              ],
              0.004,
            ),
            BRASS,
          ],
        ),
        // the dowsing rod: a forked twig taped along the shaft, its fork reaching past the socket
        [
          hose(
            [
              [0.026, 0.006, -0.3],
              [0.026, 0.008, -0.6],
              [0.03, 0.012, -0.78],
            ],
            0.005,
          ),
          twig,
        ],
        ...[-1, 1].map(
          (side): Part => [
            hose(
              [
                [0.03, 0.012, -0.78],
                [0.03 + side * 0.03, 0.03, -0.9],
                [0.03 + side * 0.05, 0.05, -0.97],
              ],
              0.004,
            ),
            twig,
          ],
        ),
        ...[-0.36, -0.62].map((z): Part => [tubeZ(z, z - 0.03, shaftR + 0.012, shaftR + 0.012, 0.004, 10), RUBBER]),
      );
    }
  }
  // carried with the blade upright, the way it is swung, so its face shows from the side
  for (const [g] of parts) g.rotateZ(Math.PI / 2);
  return { name: `Shovel ${level}`, parts, glass: new THREE.BufferGeometry() };
}

// Fotanglar, Skroten's: bent nails welded at a knot, four legs so one always points up whichever way it lands. Drawn
// big (0.14 m across), or it vanishes on the road from the chase camera, with gegga-coloured tips so it reads on
// asphalt. In the game, every one thrown would be an instance of this one geometry (an InstancedMesh used as a ring,
// as the skid marks are), so a road full of them is one draw call.
function caltrop(): Part[] {
  const LEG_M = 0.07,
    TIP_M = 0.02,
    knot = new THREE.Vector3(),
    parts: Part[] = [[new THREE.OctahedronGeometry(0.014), WELD]];
  // the four legs point to a tetrahedron's corners
  for (const [x, y, z] of [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ]) {
    const dir = new THREE.Vector3(x, y, z).normalize();
    parts.push(
      [
        pointAlong(
          new THREE.CylinderGeometry(0.0035, 0.009, LEG_M - TIP_M, 3, 1, true).translate(0, (LEG_M - TIP_M) / 2, 0),
          dir,
          knot,
        ),
        RUST,
      ],
      [
        pointAlong(new THREE.ConeGeometry(0.0035, TIP_M, 3, 1, true).translate(0, LEG_M - TIP_M / 2, 0), dir, knot),
        AMMO,
      ],
    );
  }
  // turned so one leg points straight up and the other three stand on the ground
  const up = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 1, 1).normalize(), _up),
    feetY = LEG_M / 3; // the three lower tips lie this far below the knot
  return parts.map(([g, colour]): Part => [g.applyQuaternion(up).translate(0, feetY, 0), colour]);
}

// one, or a handful as they lie on the road behind a car: each turned its own way about the leg that points up
function fotanglar(count: 1 | 7): Draft {
  const parts: Part[] = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996, // the golden angle (rad), so they spread without a pattern
      out = count === 1 ? 0 : 0.12 + 0.07 * Math.sqrt(i);
    parts.push(
      ...caltrop().map(
        ([g, colour]): Part => [
          g.rotateY(a * 1.7).translate(Math.cos(a) * out, -0.12, Math.sin(a) * out - (count === 1 ? 0 : 0.25)),
          colour,
        ],
      ),
    );
  }
  return { name: count === 1 ? 'Fotangel' : 'Fotanglar on the road', parts, glass: new THREE.BufferGeometry() };
}

// Gamla Bettan, the legendary crossbow, Jaktlaget's: an old dark walnut stock held together with a hose clamp, its bow
// a leaf spring off a Volvo in gold leaf (Plåt-Pelle helped), strung with orange baler twine. A glass quiver of gegga
// bolts lies along its right side, her name is painted on a cream band on the butt, and the stirrup at the front,
// for the foot when you span it, is a horseshoe, for luck.
function gamlaBettan(): Draft {
  const railY = 0.072,
    bowZ = -0.36,
    tipX = 0.27,
    tipZ = bowZ + 0.07,
    // a leaf of the spring: flattened tube, curving back to its tips
    leaf = (spanM: number, dropM: number) =>
      hose(
        [
          [-spanM, railY + dropM, tipZ + (tipX - spanM) * 0.25],
          [-spanM * 0.5, railY + dropM, bowZ - 0.025],
          [0, railY + dropM, bowZ - 0.035],
          [spanM * 0.5, railY + dropM, bowZ - 0.025],
          [spanM, railY + dropM, tipZ + (tipX - spanM) * 0.25],
        ],
        0.011,
      )
        .translate(0, -(railY + dropM), 0)
        .scale(1, 0.4, 1)
        .translate(0, railY + dropM, 0),
    quiverX = 0.04,
    quiverY = 0.045,
    parts: Part[] = [
      [
        slab(
          [
            [0.3, 0.06],
            [0.1, 0.066],
            [0.05, railY],
            [bowZ - 0.02, railY],
            [bowZ - 0.03, 0.05],
            [-0.1, 0.04],
            [0.07, 0.028],
            [0.3, -0.07],
          ],
          0.022,
          0.006,
        ),
        OLD_WALNUT,
      ],
      ...grip(OLD_WALNUT),
      ...trigger(BRASS),
      // the rail the bolt lies in, and the latch that holds the string
      [box(0.012, 0.006, 0.38, 0, railY + 0.003, -0.15), STEEL],
      [box(0.03, 0.02, 0.025, 0, railY + 0.01, -0.02), BRASS],
      // the bow: two leaves of a spring, the shorter under the longer, clamped to the stock
      [leaf(tipX, 0.004), GOLD_LEAF],
      [leaf(tipX * 0.62, -0.006), GOLD_LEAF],
      [box(0.05, 0.03, 0.03, 0, railY - 0.004, bowZ - 0.02), IRON],
      // the string, drawn back to the latch
      ...[-1, 1].map(
        (side): Part => [
          hose(
            [
              [side * tipX, railY + 0.004, tipZ],
              [side * 0.012, railY + 0.012, -0.03],
            ],
            0.0025,
          ),
          TWINE,
        ],
      ),
      // a bolt on the rail, its tip a ball of gegga
      [tubeZ(-0.035, -0.33, 0.004, 0.004, railY + 0.01, 6), HORN],
      ...balls([[0, railY + 0.01, -0.345]]),
      // the hose clamp that holds the old stock together
      [new THREE.TorusGeometry(0.026, 0.006, 6, 14).scale(1, 0.8, 1).translate(0, 0.056, -0.16), BARE_STEEL],
      // her name's cream band on the butt's left side, and the horseshoe stirrup at the front
      [box(0.003, 0.034, 0.13, -0.023, 0.0, 0.19), HORN],
      [
        new THREE.TorusGeometry(0.045, 0.007, 6, 16, Math.PI * 1.5)
          .rotateZ(Math.PI * 0.75)
          .rotateX(Math.PI / 2)
          .translate(0, railY - 0.01, bowZ - 0.09),
        IRON,
      ],
      // the quiver's caps and the two brackets that hold it to the stock, and two more bolts' tips in it
      ...[-0.11, -0.24].map((z): Part => [box(0.03, 0.012, 0.014, 0.025, quiverY, z), IRON]),
      [tubeZ(-0.07, -0.08, 0.019, 0.019, quiverY).translate(quiverX, 0, 0), BRASS],
      [tubeZ(-0.27, -0.28, 0.019, 0.019, quiverY).translate(quiverX, 0, 0), BRASS],
      ...balls(
        [-0.1, -0.13].map((z): Point => [quiverX, quiverY, z]),
        AMMO,
        0.012,
      ),
      ...[-0.16, -0.2].map(
        (z): Part => [tubeZ(z, -0.26, 0.003, 0.003, quiverY + 0.006, 6).translate(quiverX, 0, 0), HORN],
      ),
    ];
  return {
    name: 'Gamla Bettan',
    parts,
    glass: tubeZ(-0.08, -0.27, 0.016, 0.016, quiverY).translate(quiverX, 0, 0),
  };
}

// The dans weapons: what they fire makes people dance, so their glass holds the dans ammo's own pink.
const DANS = '#ff5fd2', // the dans ammo's colour (src/game/sim/ammo.ts)
  EPA_BLACK = '#1d1f22', // EPA-gänget: matte black plastic, a green LED strip, duct tape
  LED_GREEN = EPA_GREEN, // the gang's own green, the same constant as their hoodies in the people drafts
  DUCT_TAPE = '#a9adb0',
  PVC = '#cfd2cc',
  LGF_RED = '#d42a1e', // the slow-vehicle triangle: a red border round a fluorescent orange-red middle
  LGF_ORANGE = '#ff6a2a',
  CHROME = '#c9d0d6', // Raggarna: chrome, black lacquer, flames, whitewalls
  LACQUER = '#111214',
  FLAME_ORANGE = '#d9541a', // not gegga's own orange and yellow: bright and saturated means ammo
  FLAME_YELLOW = '#e6a419',
  CONE_GREY = '#555b63';

// A flat shape standing on the gun's side: an outline (z, y) as seen from the right, this thick (m) outwards from x.
function sidePlate(points: readonly (readonly [number, number])[], x: number, thickM = 0.002): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // after the turn, the shape's x is the gun's -z, so it is given negated
  shape.moveTo(-points[0][0], points[0][1]);
  for (const [z, y] of points.slice(1)) shape.lineTo(-z, y);
  const out = x < 0 ? -thickM : 0;
  return new THREE.ExtrudeGeometry(shape, { depth: thickM, bevelEnabled: false })
    .rotateY(Math.PI / 2)
    .translate(x + out, 0, 0);
}

// the slow-vehicle triangle, the EPA-traktor's badge, on the side at x, its bottom edge's middle at (y, z)
function slowSign(sizeM: number, x: number, y: number, z: number): Part[] {
  const tri = (s: number, lift: number): [number, number][] => [
    [z + s / 2, y + lift],
    [z - s / 2, y + lift],
    [z, y + lift + s * 0.866],
  ];
  const outward = x < 0 ? -0.001 : 0.001;
  return [
    [sidePlate(tri(sizeM, 0), x), LGF_RED],
    [sidePlate(tri(sizeM * 0.55, sizeM * 0.13), x + outward), LGF_ORANGE],
  ];
}

// a speaker facing forward (-z) with its front at z: a black surround, a grey cone and a dust cap
const speaker = (radiusM: number, x: number, y: number, z: number): Part[] => [
  [new THREE.TorusGeometry(radiusM, radiusM * 0.12, 6, 20).translate(x, y, z), EPA_BLACK],
  [tubeZ(z, z + radiusM * 0.5, radiusM, radiusM * 0.3, y, 16).translate(x, 0, 0), CONE_GREY],
  [new THREE.SphereGeometry(radiusM * 0.3, 10, 6).scale(1, 1, 0.5).translate(x, y, z - radiusM * 0.05), EPA_BLACK],
];

// Dunken, EPA-gänget's: a bass gun for the teenagers with EPA-traktorer, whose wave of EPA-dunk sets everyone it
// reaches dancing. Matte black plastic, a green LED strip, duct tape and the slow-vehicle triangle as their badge.
// 1 is a Bluetooth speaker taped to a plastic pipe, its dans in an upside-down PET bottle; 2 a car subwoofer box with a
// carry handle and LEDs round its front; 3 is the Basbazookan, below.
function dunkTier(level: 1 | 2): Draft {
  const parts: Part[] = [...grip(EPA_BLACK), ...trigger(STEEL_LIGHT)];
  let glass: THREE.BufferGeometry;
  if (level === 1) {
    const pipeY = 0.07,
      pipeR = 0.026;
    // the bottle, upside down in the pipe's top: its neck in a red cap
    const bottleZ = 0.0,
      bottleY0 = pipeY + pipeR + 0.02,
      bottleY1 = bottleY0 + 0.08;
    // turned from its outline (radius, height): the neck, the shoulder, the body and its bottom, upside down
    glass = new THREE.LatheGeometry(
      [
        [0.009, bottleY0 - 0.014],
        [0.022, bottleY0],
        [0.022, bottleY1],
        [0, bottleY1],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      12,
    ).translate(0, 0, bottleZ);
    parts.push(
      [tubeZ(0.085, -0.25, pipeR, pipeR, pipeY), PVC],
      [tubeZ(0.095, 0.08, pipeR + 0.003, pipeR + 0.003, pipeY), PVC],
      [tubeY(pipeY + pipeR - 0.004, bottleY0 - 0.012, 0.012, 0.012, bottleZ), FIRE_RED],
      ...balls(
        [bottleY0 + 0.016, bottleY0 + 0.04, bottleY0 + 0.062].map(
          (y, i): Point => [i === 1 ? 0.004 : -0.003, y, bottleZ],
        ),
        DANS,
      ),
      // the speaker, taped to the pipe's end
      [box(0.07, 0.064, 0.085, 0, pipeY, -0.29), EPA_BLACK],
      ...speaker(0.024, 0, pipeY, -0.3335),
      [box(0.074, 0.068, 0.018, 0, pipeY, -0.262), DUCT_TAPE],
      [tubeZ(-0.13, -0.155, pipeR + 0.002, pipeR + 0.002, pipeY), DUCT_TAPE],
      [box(0.072, 0.004, 0.06, 0, pipeY - 0.034, -0.29), LED_GREEN],
      ...slowSign(0.05, 0.036, pipeY - 0.022, -0.29),
    );
  } else {
    const boxW = 0.15,
      boxH = 0.15,
      boxY = 0.075,
      boxZ0 = -0.07,
      boxZ1 = -0.23,
      frontZ = boxZ1 - 0.001,
      handleY = boxY + boxH / 2,
      tubeX = -boxW / 2 - 0.022,
      ballCount = 4;
    glass = tubeZ(boxZ0 - 0.01, boxZ1 + 0.01, 0.018, 0.018, boxY - 0.03).translate(tubeX, 0, 0);
    parts.push(
      // the neck from the grip into the box, and the box, carpeted black
      [box(0.05, 0.05, 0.1, 0, 0.06, -0.02), EPA_BLACK],
      [box(boxW, boxH, boxZ0 - boxZ1, 0, boxY, (boxZ0 + boxZ1) / 2), CARPET_BLACK],
      ...speaker(0.06, 0, boxY, frontZ),
      // green LEDs round the front
      ...[-1, 1].flatMap((side): Part[] => [
        [box(boxW + 0.004, 0.006, 0.006, 0, boxY + side * (boxH / 2 + 0.002), frontZ), LED_GREEN],
        [box(0.006, boxH, 0.006, side * (boxW / 2 + 0.002), boxY, frontZ), LED_GREEN],
      ]),
      // the carry handle, and the tube of dans on its left side, held by two clips
      [
        hose(
          [
            [0, handleY, boxZ0 - 0.03],
            [0, handleY + 0.035, (boxZ0 + boxZ1) / 2],
            [0, handleY, boxZ1 + 0.03],
          ],
          0.008,
        ),
        EPA_BLACK,
      ],
      ...[boxZ0 - 0.03, boxZ1 + 0.03].map((z): Part => [box(0.03, 0.01, 0.016, tubeX + 0.012, boxY - 0.03, z), STEEL]),
      ...balls(
        Array.from({ length: ballCount }, (_, i): Point => [tubeX, boxY - 0.03, boxZ0 - 0.03 - i * 0.031]),
        DANS,
        0.014,
      ),
      ...slowSign(0.08, boxW / 2 + 0.001, boxY - 0.05, (boxZ0 + boxZ1) / 2),
    );
  }
  return { name: `Dunken ${level}`, parts, glass };
}

// Dunken 3 is the Basbazookan, EPA-lillebror's (the people drafts, #977): the sub out of the EPA's boot, carried on the
// shoulder and fired by the amp's bass remote taped to a BMX grip, the grip under the box. The cone at you, its dust
// cap in the gang's green; a car-audio sticker that brags about 3000 W. A fat grey cube, never the DJ's white tube:
// his plays music, this one knocks you over. The dans rides in a tube clipped to its inner side. From the art-director
// agent's design, moved here so the weapon is drawn in one place.
function basbazookan(): Draft {
  const boxGrey = '#55585e',
    surround = '#1b1b1b',
    coneZ = -0.1025, // the cone's face, in front of the box
    boxY = 0.235,
    tubeX = -0.15, // the inner side, against his head
    ballCount = 6;
  const parts: Part[] = [
    [box(0.045, 0.15, 0.045, 0, 0, 0), LED_GREEN], // the grip: a BMX handlebar grip, taped under the box
    [box(0.06, 0.05, 0.045, 0, 0.045, -0.045), surround], // the trigger: the amp's bass remote, taped to the grip,
    [box(0.03, 0.03, 0.02, 0, 0.045, -0.0775), STEEL_LIGHT], // its knob, turned all the way up
    [box(0.32, 0.32, 0.46, 0.03, boxY, 0.14), boxGrey], // the sub box, in the boot's grey carpet
    [box(0.28, 0.04, 0.025, 0.03, boxY + 0.12, coneZ), surround], // the rubber surround, a square ring proud of the face,
    [box(0.28, 0.04, 0.025, 0.03, boxY - 0.12, coneZ), surround],
    [box(0.04, 0.2, 0.025, -0.09, boxY, coneZ), surround],
    [box(0.04, 0.2, 0.025, 0.15, boxY, coneZ), surround],
    [box(0.2, 0.2, 0.01, 0.03, boxY, -0.095), CONE_GREY], // the cone, sunk inside it,
    [box(0.1, 0.1, 0.035, 0.03, boxY, -0.1075), LED_GREEN], // and the dust cap out past it, in the gang's green
    [box(0.33, 0.33, 0.05, 0.03, boxY, 0), DUCT_TAPE], // a band of gaffer round the box, holding the grip on
    [box(0.01, 0.08, 0.26, 0.195, boxY + 0.03, 0.21), OFF_WHITE], // a car-audio sticker on the outer side,
    [box(0.01, 0.03, 0.16, 0.2, boxY + 0.03, 0.22), LED_GREEN], // its name in green: "3000 W" or the like
    // the tube of dans, clipped to the inner side
    ...[0.3, 0.05].map((z): Part => [box(0.03, 0.01, 0.016, tubeX - 0.012, boxY - 0.1, z), STEEL]),
    ...balls(
      Array.from({ length: ballCount }, (_, i): Point => [tubeX - 0.02, boxY - 0.1, 0.32 - i * 0.031]),
      DANS,
      0.014,
    ),
    ...slowSign(0.1, 0.18, boxY - 0.13, 0.06),
  ];
  return {
    name: 'Dunken 3 (Basbazookan)',
    parts,
    glass: tubeZ(0.34, 0.14, 0.018, 0.018, boxY - 0.1).translate(tubeX - 0.02, 0, 0),
  };
}

// Kassettbandaren, Raggarna's: Moheda's raggare and their American cars, a tier the player meets later. A pistol built
// like a muscle car's front, black lacquer with flames down its sides, a chrome grille and two headlights, a hood
// scoop, and twin chrome tailpipes for barrels. Its glass is a cassette standing in the deck on top, the dans in its
// tape window; fuzzy dice and a pine-tree air freshener hang off it.
function kassettbandaren(): Draft {
  const frontZ = -0.2,
    tapeZ = -0.03,
    tapeY = 0.145,
    flame = (x: number): Part[] => {
      // tongues of flame licking back from the front wheel arch
      const tongues = (k: number, y0: number): [number, number][] => [
        [frontZ + 0.02, y0],
        [frontZ + 0.02, y0 + 0.04 * k],
        [-0.08, y0 + 0.042 * k],
        [-0.04, y0 + 0.028 * k],
        [-0.01, y0 + 0.036 * k],
        [0.02, y0 + 0.02 * k],
        [0.05, y0 + 0.022 * k],
        [0.02, y0 + 0.008 * k],
        [-0.03, y0 + 0.006 * k],
      ];
      return [
        [sidePlate(tongues(1, 0.045), x), FLAME_ORANGE],
        [sidePlate(tongues(0.55, 0.052), x + (x < 0 ? -0.001 : 0.001)), FLAME_YELLOW],
      ];
    },
    parts: Part[] = [
      // the body: a long hood falling to the grille
      [
        slab(
          [
            [0.085, 0.03],
            [0.09, 0.1],
            [0.04, 0.11],
            [frontZ + 0.01, 0.1],
            [frontZ, 0.085],
            [frontZ, 0.035],
          ],
          0.034,
          0.006,
        ),
        LACQUER,
      ],
      ...grip(HORN),
      ...trigger(CHROME),
      ...flame(0.034),
      ...flame(-0.034),
      // the grille: a chrome frame, its slots, and the two headlights at its sides
      [box(0.07, 0.034, 0.008, 0, 0.058, frontZ - 0.004), CHROME],
      ...[-0.012, 0, 0.012].map((x): Part => [box(0.004, 0.024, 0.004, x, 0.058, frontZ - 0.009), LACQUER]),
      ...[-1, 1].flatMap((side): Part[] => [
        [tubeZ(frontZ + 0.002, frontZ - 0.008, 0.014, 0.014, 0.09).translate(side * 0.022, 0, 0), CHROME],
        [tubeZ(frontZ - 0.008, frontZ - 0.01, 0.01, 0.01, 0.09).translate(side * 0.022, 0, 0), HEADLIGHT],
        // the tailpipes, chrome, under the bumper
        [tubeZ(frontZ + 0.02, frontZ - 0.07, 0.011, 0.013, 0.018).translate(side * 0.02, 0, 0), CHROME],
        [tubeZ(frontZ - 0.0705, frontZ - 0.0715, 0.008, 0.008, 0.018).translate(side * 0.02, 0, 0), BORE],
      ]),
      [box(0.08, 0.012, 0.014, 0, 0.034, frontZ - 0.006), CHROME],
      // the hood scoop
      [box(0.03, 0.018, 0.06, 0, 0.115, -0.12), CHROME],
      [box(0.024, 0.012, 0.002, 0, 0.116, -0.151), LACQUER],
      // the cassette deck's slot, the cassette's label and its two reels
      [box(0.02, 0.012, 0.11, 0, 0.112, tapeZ), CHROME],
      [box(0.013, 0.018, 0.1, 0, tapeY + 0.024, tapeZ), HORN],
      ...[-0.025, 0.025].map(
        (dz): Part => [
          new THREE.CylinderGeometry(0.011, 0.011, 0.014, 10)
            .rotateZ(Math.PI / 2)
            .translate(0, tapeY + 0.004, tapeZ + dz),
          OFF_WHITE,
        ],
      ),
      ...balls(
        [-0.04, -0.012, 0.012, 0.04].map((dz): Point => [0, tapeY - 0.02, tapeZ + dz]),
        DANS,
        0.005,
      ),
      // fuzzy dice on a string from the back of the body, on the left
      [
        hose(
          [
            [-0.036, 0.09, 0.06],
            [-0.046, 0.05, 0.068],
            [-0.048, 0.02, 0.064],
          ],
          0.0012,
        ),
        OFF_WHITE,
      ],
      [new THREE.BoxGeometry(0.022, 0.022, 0.022).rotateY(0.5).rotateX(0.3).translate(-0.05, 0.004, 0.072), OFF_WHITE],
      [new THREE.BoxGeometry(0.022, 0.022, 0.022).rotateY(-0.3).rotateZ(0.4).translate(-0.044, -0.02, 0.054), DANS],
      // the pine-tree air freshener, hanging from the scoop on the right
      [
        hose(
          [
            [0.016, 0.12, -0.12],
            [0.03, 0.11, -0.12],
            [0.04, 0.09, -0.12],
          ],
          0.001,
        ),
        OFF_WHITE,
      ],
      [
        sidePlate(
          [
            [-0.12, 0.09],
            [-0.105, 0.07],
            [-0.11, 0.07],
            [-0.1, 0.05],
            [-0.106, 0.05],
            [-0.1, 0.035],
            [-0.14, 0.035],
            [-0.134, 0.05],
            [-0.14, 0.05],
            [-0.13, 0.07],
            [-0.135, 0.07],
          ],
          0.04,
          0.003,
        ),
        FRESHENER_GREEN,
      ],
    ];
  return { name: 'Kassettbandaren', parts, glass: box(0.012, 0.064, 0.1, 0, tapeY, tapeZ) };
}

// Ljuva åren, the dans legendary: a jukebox in gold leaf, for the dansband. Its arch of light is the glass, full of
// dans; a record on its right side is the magazine; a chrome grille hides the speaker; the muzzle is a saxophone's
// brass bell; its name is on a cream band on the left.
function ljuvaAren(): Draft {
  const bodyY = 0.09,
    bodyZ = -0.07,
    archY = bodyY + 0.06,
    archR = 0.035,
    frontZ = bodyZ - 0.07,
    muzzleZ = -0.29,
    barrelY = 0.045,
    parts: Part[] = [
      [box(0.11, 0.12, 0.14, 0, bodyY, bodyZ), GOLD_LEAF],
      ...grip(WOOD),
      ...trigger(BRASS),
      // a chrome rim round the arch, and the grille's slats on the front
      [new THREE.TorusGeometry(archR + 0.02, 0.005, 6, 20, Math.PI).translate(0, archY, bodyZ), CHROME],
      [new THREE.TorusGeometry(archR - 0.018, 0.004, 6, 20, Math.PI).translate(0, archY, bodyZ), CHROME],
      ...[0.06, 0.075, 0.09, 0.105].map((y): Part => [box(0.08, 0.005, 0.004, 0, y, frontZ - 0.002), CHROME]),
      // the barrel and its saxophone bell
      [tubeZ(frontZ, muzzleZ + 0.05, 0.014, 0.014, barrelY), CHROME],
      [tubeZ(muzzleZ + 0.05, muzzleZ, 0.014, 0.04, barrelY, 16), BRASS],
      [tubeZ(muzzleZ - 0.0005, muzzleZ - 0.0015, 0.034, 0.034, barrelY, 16), BORE],
      // the record on the right side, its red label in the middle
      [new THREE.CylinderGeometry(0.052, 0.052, 0.004, 24).rotateZ(Math.PI / 2).translate(0.058, bodyY, bodyZ), VINYL],
      [
        new THREE.CylinderGeometry(0.016, 0.016, 0.0045, 12).rotateZ(Math.PI / 2).translate(0.059, bodyY, bodyZ),
        FIRE_RED,
      ],
      // her name's cream band on the left
      [box(0.002, 0.024, 0.11, -0.056, bodyY - 0.03, bodyZ), HORN],
      // the dans in the arch
      ...balls(
        Array.from({ length: 9 }, (_, i): Point => {
          const a = (Math.PI * (i + 0.5)) / 9;
          return [Math.cos(a) * archR, archY + Math.sin(a) * archR, bodyZ];
        }),
        DANS,
        0.012,
      ),
    ];
  return {
    name: 'Ljuva åren',
    parts,
    glass: new THREE.TorusGeometry(archR, 0.017, 10, 24, Math.PI).translate(0, archY, bodyZ),
  };
}

// ---------- the Minigun: the old one back, a gun with no gang ----------
// A heavy rotary gun carried from the hip, worn rather than shiny: gunmetal with a mismatched plate bolted on, rust
// where the paint went, gaffer tape round the barrels, an army ammo can of paintballs on a feed chute. Drafted first as
// Freddie För Tusan's legendary; he has a six-shooter now (below), and the Minigun waits for whoever it fits.
const CREAM = '#f2f0ea',
  FOX = '#b5562a',
  LILAC = '#7d6a86',
  TAPE = '#8c8f8a', // gaffer tape, grey and dull
  ARMY = '#4b5134', // the ammo can's olive
  NOTE_COLOURS = [CREAM, FOX, LILAC, LED_GREEN]; // Freddie's notes, in every family's colours
const MINIGUN = {
  Y: 0.09, // the barrels' axis, above the grip
  BARREL_R: 0.02, // each barrel's radius: fat, so the bundle reads from the chase camera
  BUNDLE_R: 0.06, // the barrels' circle, nearly the drum's width
  REAR_Z: -0.38, // where the barrels leave the motor's drum
  MUZZLE_Z: -1.02,
};

// six barrels round the z axis at y, from z0 forward to z1, on a spindle, each with its bore at the front
function barrelBundle(z0: number, z1: number, y: number): Part[] {
  const around = (i: number): [number, number] => {
    const a = (i / 6) * Math.PI * 2;
    return [Math.cos(a) * MINIGUN.BUNDLE_R, Math.sin(a) * MINIGUN.BUNDLE_R];
  };
  return [
    ...Array.from({ length: 6 }, (_, i): Part[] => {
      const [x, dy] = around(i);
      return [
        [tubeZ(z0, z1, MINIGUN.BARREL_R, MINIGUN.BARREL_R, y).translate(x, dy, 0), STEEL],
        [tubeZ(z1, z1 - 0.004, MINIGUN.BARREL_R * 0.6, MINIGUN.BARREL_R * 0.6, y).translate(x, dy, 0), BORE],
      ];
    }).flat(),
    [tubeZ(z0, z1 + 0.02, 0.012, 0.012, y), IRON], // the spindle they turn on
  ];
}

// the Minigun
function minigun(): Draft {
  const { Y: y, REAR_Z: rearZ, MUZZLE_Z: muzzleZ } = MINIGUN,
    clamp = (z: number, r: number, colour: string): Part => [tubeZ(z, z - 0.03, r, r, y), colour],
    parts: Part[] = [
      // the receiver, gunmetal, with a mismatched sheet bolted over the back and rust where the paint went
      [box(0.13, 0.14, 0.3, 0, y, -0.05), IRON],
      [box(0.134, 0.06, 0.09, 0, y + 0.025, 0.03), SHEET],
      [box(0.136, 0.022, 0.05, 0, y - 0.045, -0.13), RUST],
      [box(0.06, 0.012, 0.08, 0, y + 0.08, -0.3), RUST],
      ...grip(HOSE_DARK),
      ...trigger(STEEL),
      // the motor's drum behind the barrels, a band of the bolted-on sheet round it
      [tubeZ(-0.2, rearZ, 0.08, 0.08, y), IRON],
      [tubeZ(-0.25, -0.28, 0.083, 0.083, y), SHEET],
      ...barrelBundle(rearZ, muzzleZ, y),
      clamp(-0.66, 0.085, IRON),
      [tubeZ(-0.8, -0.85, 0.083, 0.083, y), TAPE], // gaffer tape where a clamp went missing
      clamp(muzzleZ + 0.04, 0.086, IRON),
      // the carry handle on two posts, its bar wrapped in tape
      [tubeY(y + 0.07, y + 0.16, 0.01, 0.01, 0.02), STEEL],
      [tubeY(y + 0.07, y + 0.16, 0.01, 0.01, -0.26), STEEL],
      [tubeZ(0.04, -0.28, 0.012, 0.012, y + 0.16), STEEL],
      [tubeZ(-0.04, -0.2, 0.017, 0.017, y + 0.16), TAPE],
      // a front grip under the drum, for the other hand
      [box(0.04, 0.03, 0.05, 0, y - 0.085, -0.3), IRON],
      [tubeY(y - 0.21, y - 0.09, 0.017, 0.017, -0.3), HOSE_DARK],
      // the ammo can on the left, its lid open on paintballs, a chute feeding them into the receiver
      [box(0.09, 0.1, 0.14, -0.13, y - 0.08, -0.08), ARMY],
      [new THREE.BoxGeometry(0.006, 0.08, 0.14).rotateZ(0.6).translate(-0.195, y, -0.08), ARMY],
      ...balls(
        [
          [-0.14, y - 0.022, -0.08],
          [-0.11, y - 0.018, -0.05],
          [-0.12, y - 0.02, -0.11],
          [-0.15, y - 0.016, -0.03],
        ],
        AMMO,
      ),
      ...clampedHose(
        [
          [-0.13, y - 0.03, -0.14],
          [-0.14, y + 0.06, -0.21],
          [-0.066, y + 0.05, -0.19],
        ],
        HOSE_DARK,
        STEEL,
        0.02,
      ),
    ];
  // its paintballs are in the open can, not behind glass
  return { name: 'Minigun', parts, glass: new THREE.BufferGeometry() };
}

// ---------- Freddie's legendary: Rock-Rullen, a six-shooter ----------
// Freddie För Tusan's own gun (#977), the raggare's legend who is a Pigga Pensionär too: a long-barrelled single-action
// revolver, the cowboy, country and rebel side of the rockabilly the raggare took from America. Its cylinder, the
// "rulle", is loaded with his song: a note in each chamber, in every family's colours. Nickel and black, an ivory grip
// with a fox-rust inlay, a fox tail on the lanyard ring; gold leaf scrolled round the cylinder and the muzzle, as only a
// legendary wears. One hand, so the mic stand stays in the other.
const NICKEL = '#c9ccc8',
  IVORY = '#ece3cc';
const REVOLVER = { Y: 0.045, CYLINDER_R: 0.028, CYLINDER_Z: [-0.012, -0.072], MUZZLE_Z: -0.34 };
function rockRullen(): Draft {
  const { Y: y, CYLINDER_R: cr, MUZZLE_Z: muzzleZ } = REVOLVER,
    [c0, c1] = REVOLVER.CYLINDER_Z,
    chambers = Array.from({ length: 6 }, (_, i): Part => {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      return [
        new THREE.IcosahedronGeometry(0.007, 0).translate(
          Math.cos(a) * cr * 0.62,
          y + Math.sin(a) * cr * 0.62,
          c1 - 0.002,
        ),
        NOTE_COLOURS[i % NOTE_COLOURS.length],
      ];
    }),
    parts: Part[] = [
      // the frame round the cylinder, and the top strap to the barrel
      [box(0.03, 0.07, 0.11, 0, y - 0.005, -0.04), LACQUER],
      [box(0.016, 0.012, 0.13, 0, y + 0.035, -0.08), LACQUER],
      // the cylinder, the "rulle", with gold leaf scrolled round both ends and his notes in the chambers
      [tubeZ(c0, c1, cr, cr, y), NICKEL],
      ...[c0, c1 + 0.006].map((z): Part => [tubeZ(z, z - 0.006, cr + 0.002, cr + 0.002, y), GOLD_LEAF]),
      ...chambers,
      // the long barrel, its ejector rod under it, the blade sight on the muzzle and gold leaf round it
      [tubeZ(-0.075, muzzleZ, 0.011, 0.011, y), NICKEL],
      [tubeZ(-0.08, muzzleZ + 0.09, 0.005, 0.005, y - 0.017), NICKEL],
      [tubeZ(muzzleZ + 0.02, muzzleZ, 0.0135, 0.0135, y), GOLD_LEAF],
      [tubeZ(muzzleZ - 0.001, muzzleZ - 0.003, 0.006, 0.006, y), BORE],
      [box(0.003, 0.012, 0.016, 0, y + 0.016, muzzleZ + 0.012), NICKEL],
      // the hammer, cocked back for a thumb to fan it
      [new THREE.BoxGeometry(0.01, 0.034, 0.012).rotateX(0.5).translate(0, y + 0.04, 0.022), LACQUER],
      // the plow-handle grip of an old single-action, curving back and down: a nickel strap round ivory cheeks with a
      // fox-rust inlay, a lanyard ring at its butt with a fox tail on it
      [
        slab(
          [
            [-0.002, 0.02],
            [0.03, 0.03],
            [0.06, 0.005],
            [0.078, -0.05],
            [0.072, -0.095],
            [0.045, -0.1],
            [0.032, -0.06],
            [0.012, -0.02],
          ],
          0.015,
          0.004,
        ),
        NICKEL,
      ],
      [
        slab(
          [
            [0.022, 0.012],
            [0.05, 0.0],
            [0.064, -0.05],
            [0.058, -0.086],
            [0.045, -0.088],
            [0.035, -0.055],
            [0.018, -0.018],
          ],
          0.0175,
          0.003,
        ),
        IVORY,
      ],
      [box(0.036, 0.016, 0.014, 0, -0.04, 0.048), FOX],
      ...trigger(NICKEL),
      [new THREE.TorusGeometry(0.008, 0.002, 6, 12).rotateY(Math.PI / 2).translate(0, -0.106, 0.058), NICKEL],
      [new THREE.ConeGeometry(0.012, 0.06, 8).rotateX(Math.PI).translate(0, -0.143, 0.058), FOX],
      [new THREE.ConeGeometry(0.005, 0.014, 8).rotateX(Math.PI).translate(0, -0.179, 0.058), CREAM],
    ];
  // no glass: his song is in the cylinder
  return { name: 'Rock-Rullen', parts, glass: new THREE.BufferGeometry() };
}

// ---------- Raggarna's garage: the brawlers' melee weapons ----------
// From the raggare-brawlers plan (docs/plans/npc-drafts/raggare-brawlers.md): the raggare fight at arm's length with
// what lives in a raggarbil's boot, in their maker's look (black lacquer, chrome, fox-rust flames, a fuzzy die). Each
// tier swings slower and hits harder. Held at the grip (the origin), reaching forward along -z like every weapon here.
const NO_GLASS = () => new THREE.BufferGeometry();
const LEATHER = '#16181b'; // a grip's wrap
// a bar from a to b, w across and d deep, for the jack's scissor
function bar(a: THREE.Vector3, b: THREE.Vector3, w: number, d: number): THREE.BufferGeometry {
  const dir = b.clone().sub(a);
  return pointAlong(new THREE.BoxGeometry(w, dir.length(), d), dir, a.clone().add(b).multiplyScalar(0.5));
}

// Tier 1, Däckjärnet: a bare steel tyre iron, its socket bent down at the end, its other end flat for a hubcap
function dackjarnet(): Draft {
  return {
    name: 'Däckjärnet',
    parts: [
      [tubeZ(0.07, -0.55, 0.016, 0.016, 0), STEEL],
      [box(0.026, 0.006, 0.05, 0, 0, 0.09), STEEL],
      [tubeY(-0.075, 0.012, 0.018, 0.018, -0.56), STEEL],
      [tubeY(-0.08, -0.07, 0.012, 0.012, -0.56), BORE],
    ],
    glass: NO_GLASS(),
  };
}

// Tier 2, Hjulkorset: a four-way lug wrench in black lacquer, fox-rust flames on its arms, chrome sockets, a leather
// grip on the arm in the hand, and a fuzzy die hanging from the hub
function hjulkorset(): Draft {
  const hub = -0.32,
    arm = 0.3;
  return {
    name: 'Hjulkorset',
    parts: [
      [tubeZ(0.05, hub - arm, 0.012, 0.012, 0), LACQUER],
      [new THREE.CylinderGeometry(0.012, 0.012, arm * 2, 12).rotateZ(Math.PI / 2).translate(0, 0, hub), LACQUER],
      [tubeZ(0.06, -0.08, 0.017, 0.017, 0), LEATHER],
      [tubeZ(hub - arm, hub - arm - 0.045, 0.02, 0.018, 0), CHROME],
      ...[-1, 1].map(
        (side): Part => [
          new THREE.CylinderGeometry(0.019, 0.02, 0.045, 12)
            .rotateZ(Math.PI / 2)
            .translate(side * (arm + 0.02), 0, hub),
          CHROME,
        ],
      ),
      [box(0.032, 0.032, 0.032, 0, 0, hub), CHROME],
      // its arms' ends in fox rust, the raggare's flame colour, so it reads from the side
      [tubeZ(hub - arm + 0.1, hub - arm, 0.0135, 0.0135, 0), FOX],
      ...[-1, 1].map(
        (side): Part => [
          new THREE.CylinderGeometry(0.0135, 0.0135, 0.1, 12)
            .rotateZ(Math.PI / 2)
            .translate(side * (arm - 0.05), 0, hub),
          FOX,
        ],
      ),
      // the fuzzy die on a string
      [tubeY(-0.05, -0.012, 0.002, 0.002, hub + 0.03), HOSE_DARK],
      [box(0.06, 0.06, 0.06, 0, -0.08, hub + 0.03), CREAM],
      ...[-0.015, 0.015].map((dx): Part => [box(0.012, 0.012, 0.002, dx, -0.08, hub + 0.061), LACQUER]),
    ],
    glass: NO_GLASS(),
  };
}

// Tier 3, Domkraften: a scissor jack swung by its crank, brass on its screw and pivots, the screw the part that
// visibly works; its base in black lacquer with a flame
function domkraften(): Draft {
  const back = new THREE.Vector3(0, 0, -0.42),
    front = new THREE.Vector3(0, 0, -0.72),
    top = new THREE.Vector3(0, 0.1, -0.57),
    bottom = new THREE.Vector3(0, -0.1, -0.57);
  return {
    name: 'Domkraften',
    parts: [
      [tubeZ(0.05, -0.07, 0.016, 0.016, 0), LEATHER], // the crank's grip
      [tubeZ(-0.07, back.z, 0.008, 0.008, 0), STEEL],
      [tubeZ(back.z, front.z - 0.02, 0.011, 0.011, 0), BRASS], // the screw
      ...[-0.47, -0.52, -0.62, -0.67].map((z): Part => [tubeZ(z, z - 0.006, 0.015, 0.015, 0), BRASS]), // its thread
      ...[
        [back, top],
        [top, front],
        [back, bottom],
        [bottom, front],
      ].map(([a, b]): Part => [bar(a, b, 0.036, 0.012), IRON]),
      ...[back, front].map(
        (at): Part => [
          new THREE.CylinderGeometry(0.014, 0.014, 0.05, 10).rotateZ(Math.PI / 2).translate(at.x, at.y, at.z),
          BRASS,
        ],
      ),
      [box(0.07, 0.016, 0.1, 0, top.y + 0.012, top.z), LACQUER], // the saddle that lifts the car
      [box(0.09, 0.014, 0.24, 0, bottom.y - 0.012, bottom.z), LACQUER], // the base
      [box(0.03, 0.004, 0.12, 0, bottom.y - 0.003, bottom.z), FOX],
    ],
    glass: NO_GLASS(),
  };
}

// Raggarbrud's own, Kammen: a long chrome comb, its back third the handle, for a quick jab
function kammen(): Draft {
  const teethFrom = -0.09,
    teethTo = -0.32,
    teeth = 16;
  return {
    name: 'Kammen',
    parts: [
      [box(0.01, 0.026, 0.42, 0, 0.012, -0.12), CHROME],
      ...Array.from({ length: teeth }, (_, i): Part => {
        const z = teethFrom + ((teethTo - teethFrom) * i) / (teeth - 1);
        return [box(0.008, 0.034, 0.006, 0, -0.018, z), CHROME];
      }),
      [box(0.012, 0.03, 0.1, 0, 0.012, 0.04), LACQUER], // the handle's black grip
    ],
    glass: NO_GLASS(),
  };
}

/**
 * The drafts, by what the preview's `?model=` takes: the tiers are `1`–`3` (the pistol), `r1`–`r3` (the rifle),
 * `s1`–`s3` (the sprayer), `d1`–`d3` (Dunken) and `m1`–`m3` (the shovel); `4` is Trisspuffran, `gp` Guldärtpuffran,
 * `g` Gamla Bettan, `rr` Rock-Rullen, `mg` the Minigun, `k` Kassettbandaren, `j` Ljuva åren, `f1` one fotangel and `f7`
 * the fotanglar on the road. The preview's workshop is `w`, which isn't a draft here.
 */
const DRAFTS = {
  1: () => tier(1),
  2: () => tier(2),
  3: () => tier(3),
  4: () => tier(4),
  r1: () => rifleTier(1),
  r2: () => rifleTier(2),
  r3: () => rifleTier(3),
  gp: () => airTier(3, true),
  g: gamlaBettan,
  s1: () => sprayTier(1),
  s2: () => sprayTier(2),
  s3: () => sprayTier(3),
  m1: () => shovelTier(1),
  m2: () => shovelTier(2),
  m3: () => shovelTier(3),
  d1: () => dunkTier(1),
  d2: () => dunkTier(2),
  d3: basbazookan,
  k: kassettbandaren,
  j: ljuvaAren,
  mg: minigun, // the old Minigun, back with no gang
  rr: rockRullen, // Freddie För Tusan's legendary six-shooter (#977)
  tj: dackjarnet, // Raggarna's garage, the brawlers' melee weapons
  hk: hjulkorset,
  dk: domkraften,
  km: kammen,
  f1: () => fotanglar(1),
  f7: () => fotanglar(7),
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
  return modelOf((Object.hasOwn(DRAFTS, id) ? DRAFTS[id as keyof typeof DRAFTS] : DRAFTS[1])());
}

/** A draft as a model: its parts merged into one mesh, and its glass in another. */
export function modelOf(draft: Draft): { name: string; model: THREE.Group } {
  const model = new THREE.Group(),
    gun = new THREE.Mesh(mergeGeo(draft.parts), paintMat);
  gun.castShadow = true;
  model.add(gun);
  // a draft with no glass (the shovel, the fotanglar) gets no empty mesh
  if (draft.glass.getAttribute('position')?.count) model.add(new THREE.Mesh(draft.glass, glassMat));
  return { name: draft.name, model };
}

// what the workshop (workshop.ts) builds its parts from
export type { Draft, Part, Point };
export {
  BALL_R_M,
  BARE_STEEL,
  BEECH,
  BORE,
  BRASS,
  balls,
  box,
  CHROME,
  clampedHose,
  DANS,
  DUCT_TAPE,
  EPA_BLACK,
  FIRE_RED,
  FLAME_ORANGE,
  FLAME_YELLOW,
  FUSE,
  GAS_GREEN,
  GASOL_BLUE,
  GOLD_LEAF,
  GOLD_PEA,
  grip,
  HEADLIGHT,
  HORN,
  HOSE_DARK,
  HOT_WATER_ORANGE,
  HOT_WATER_RIBS,
  HUNTER_GREEN,
  hose,
  KIOSK_RED,
  KIOSK_TRIM,
  KIOSK_YELLOW,
  LACQUER,
  LED_GREEN,
  LENS,
  LIME,
  OFF_WHITE,
  PINE_GREEN,
  RUBBER,
  RUST,
  SCUFFED_TAPE,
  SHEET,
  SKROT_TRIM,
  STEEL,
  STEEL_LIGHT,
  sidePlate,
  slab,
  slowSign,
  speaker,
  TWINE,
  TYRE,
  trigger,
  tubeY,
  tubeZ,
  WALNUT,
  WELD,
  WHITEWALL,
  WOOD,
};
