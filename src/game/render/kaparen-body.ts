// Kaparen, the player as a pirate sniper (?character=kaparen, #1484): a stealth sniper who left Jaktlaget for the woods, in a
// hooded camo cape over a leather vest, a black bandana, the club's Älgstudsare blacked over on his back and the crew's
// skull and crossbones in bone white. Drafted in the people workbench (docs/plans/npc-drafts/kaparen.md); here he is a
// body plan on the box person's joints (person-body.ts), so he walks, emotes and rides the motocross bike as it does:
// the bike's pose (bike-rider.ts) is measured on those joints.
import * as THREE from 'three';
import { DEFAULT_HAIR, SKIN } from '#game/appearance-colours';
import { mirroredTaper, turnedTaper, withTaper } from '#game/box-part';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { addArms, armGeometry, blob, blobParts, boxGeo, type Person, paintMat } from './models';
import { type BodyBox, BodyPartName, type BodyPlan, LookSlot, type Paint, paintedBoxes, partOf } from './person-body';
import { INK_CREASE_DEG } from './toon-style';

// his own colours, which no look changes: "black pirate camo" in olives and stone, lifted off the ink's black as the
// people drafts' dark cloth is, and bone white, the colour nobody else in the village wears
export const CAMO_OLIVE = '#4a4f3e',
  CAMO_DARK = '#3c4036',
  CAMO_STONE = '#5f6150',
  CAMO_BLACK = '#33362f',
  BLACKENED = '#2b2c2e', // gloves, the bandana, the rifle's steel
  BONE = '#e6e0cf',
  TWINE = '#e8742a', // Jaktlaget's orange baler twine: the rifle's sling, the only orange he'll wear
  VEST = '#4a3f38'; // and his saddlebags' leather (kaparen-bike.ts)
const SHIRT = '#3a3d38',
  BOOTS = '#2e2f2c';
const S = LookSlot.SKIN;

// Drawn facing +z with his right at -x, as the drafts are, and turned to face -z as the game's people do (turned below).
// The crew's skull and crossbones, `w` wide, centred at (x, y) on a face at `z` looking along `dir` on z.
export function jollyRoger(x: number, y: number, z: number, w: number, dir: 1 | -1, plate = 0.01): BodyBox[] {
  const k = w / 0.3,
    at = (dz: number) => z + dir * dz;
  return [
    [0.16 * k, 0.13 * k, plate, x, y + 0.04 * k, at(0), BONE], // the skull
    // the jaw and the knuckles overlap the skull and the bar: 2 mm prouder, so the ink of one face never fights another's
    [0.1 * k, 0.05 * k, plate, x, y - 0.045 * k, at(0.002), BONE], // its jaw
    ...[-1, 1].map((s): BodyBox => [0.045 * k, 0.045 * k, plate, x + s * 0.04 * k, y + 0.05 * k, at(0.004), BLACKENED]),
    [0.02 * k, 0.03 * k, plate, x, y + 0.005 * k, at(0.004), BLACKENED], // the nose
    [0.07 * k, 0.012 * k, plate, x, y - 0.045 * k, at(0.004), BLACKENED], // the teeth
    [0.3 * k, 0.035 * k, plate, x, y - 0.11 * k, at(0), BONE], // the crossed bones, as one bar,
    ...[-1, 1].map((s): BodyBox => [0.035 * k, 0.07 * k, plate, x + s * 0.15 * k, y - 0.11 * k, at(0.002), BONE]), // knuckled
  ];
}
const mirrored = (b: BodyBox): BodyBox[] => [
  b,
  withTaper([b[0], b[1], b[2], -b[3], b[4], b[5], b[6]], b[7] && mirroredTaper(b[7])),
];

// The rifle upright on his back, muzzle up behind his right shoulder: the club's Älgstudsare, blacked over and wrapped
// in camo strips, with a long suppressor; the walnut shows where the paint wore off, and the bolt is an antler's tine.
const RIFLE_X = -0.2,
  RIFLE_Z = -0.29;
const RIFLE: BodyBox[] = [
  // the stock ends above 0.72 m, so it stays above the ground when he sits
  [0.05, 0.22, 0.12, RIFLE_X, 0.86, RIFLE_Z + 0.01, CAMO_OLIVE], // the stock,
  [0.052, 0.08, 0.06, RIFLE_X, 0.9, RIFLE_Z + 0.04, '#6b4a30'], // worn through to the walnut
  [0.055, 0.04, 0.13, RIFLE_X, 0.74, RIFLE_Z + 0.01, BLACKENED],
  [0.05, 0.34, 0.07, RIFLE_X, 1.1, RIFLE_Z, SHIRT], // the action
  [0.06, 0.36, 0.07, RIFLE_X, 1.45, RIFLE_Z, CAMO_OLIVE], // the handguard, wrapped in strips
  [0.065, 0.05, 0.075, RIFLE_X, 1.36, RIFLE_Z, CAMO_STONE],
  [0.065, 0.05, 0.075, RIFLE_X, 1.52, RIFLE_Z, CAMO_BLACK],
  [0.028, 0.22, 0.028, RIFLE_X, 1.74, RIFLE_Z, BLACKENED], // the barrel
  [0.055, 0.3, 0.055, RIFLE_X, 1.99, RIFLE_Z, SHIRT], // the suppressor, above his shoulder
  [0.045, 0.36, 0.045, RIFLE_X, 1.24, RIFLE_Z - 0.07, BLACKENED], // the scope
  [0.065, 0.06, 0.065, RIFLE_X, 1.44, RIFLE_Z - 0.07, BLACKENED],
  [0.058, 0.05, 0.058, RIFLE_X, 1.08, RIFLE_Z - 0.07, BLACKENED],
  [0.07, 0.025, 0.025, RIFLE_X - 0.05, 1.15, RIFLE_Z + 0.02, BONE], // the antler bolt
  [0.025, 0.05, 0.025, RIFLE_X - 0.08, 1.17, RIFLE_Z + 0.02, BONE],
  ...[0.8, 1.6].map((y): BodyBox => [0.062, 0.03, 0.075, RIFLE_X, y, RIFLE_Z, TWINE]), // the sling's ties
];

const BODY: BodyBox[] = [
  [0.42, 0.2, 0.26, 0, 0.88, 0, CAMO_DARK], // the hips, down to where the legs swing
  [0.44, 0.06, 0.28, 0, 0.97, 0, '#2b2722'], // the belt,
  ...jollyRoger(0, 0.97, 0.146, 0.12, 1, 0.012), // its skull buckle
  [0.46, 0.5, 0.28, 0, 1.25, 0, SHIRT], // a dark shirt,
  ...mirrored([0.13, 0.48, 0.012, 0.15, 1.25, 0.146, VEST]), // an open leather vest,
  ...[0, 1, 2, 3, 4].map((i): BodyBox => [0.08, 0.11, 0.012, 0.16 - i * 0.075, 1.42 - i * 0.1, 0.156, TWINE]), // the sling
  [0.82, 0.16, 0.42, 0, 1.47, -0.01, CAMO_OLIVE], // the cape's mantle over his shoulders and arms,
  [0.2, 0.1, 0.012, -0.2, 1.47, 0.206, CAMO_BLACK], // camo patches on it
  [0.16, 0.08, 0.012, 0.22, 1.5, 0.206, CAMO_STONE],
  // The cape ends at his hips, its ragged hem too, everything above 0.72 m: lower, his legs would swing through it
  // walking, and the sit emote, which lowers him 0.7 m, would sink it into the ground behind him.
  [0.62, 0.66, 0.05, 0, 1.1, -0.2, CAMO_OLIVE], // the cape,
  [0.2, 0.05, 0.05, -0.2, 0.755, -0.2, CAMO_OLIVE], // in a ragged hem
  [0.16, 0.07, 0.05, 0.03, 0.755, -0.2, CAMO_OLIVE],
  [0.22, 0.22, 0.012, 0.16, 0.92, -0.231, CAMO_DARK], // camo patches on the back
  [0.16, 0.2, 0.012, -0.18, 1.3, -0.231, CAMO_BLACK],
  [0.14, 0.16, 0.012, -0.12, 0.88, -0.231, CAMO_STONE],
  ...jollyRoger(0.04, 1.1, -0.231, 0.3, -1), // the crew's skull, where the chase camera sees it
  [0.26, 0.28, 0.26, 0, 1.64, 0, S], // the head,
  ...mirrored([0.045, 0.03, 0.01, 0.06, 1.665, 0.133, '#1d1d1d']), // eyes, squinting
  ...mirrored([0.07, 0.02, 0.01, 0.06, 1.695, 0.133, '#3b2e24']), // under low brows
  [0.2, 0.05, 0.03, 0, 1.75, 0.125, '#3b2e24'], // shaggy hair out of the hood
  [0.29, 0.15, 0.3, 0, 1.565, 0.01, BLACKENED], // the bandana over his nose,
  ...jollyRoger(0, 1.55, 0.166, 0.1, 1, 0.006), // a small skull on it
  [0.34, 0.08, 0.34, 0, 1.82, -0.02, CAMO_OLIVE], // the hood,
  ...mirrored([0.04, 0.34, 0.31, 0.155, 1.64, -0.02, CAMO_OLIVE]),
  [0.34, 0.36, 0.05, 0, 1.64, -0.165, CAMO_OLIVE],
  [0.3, 0.04, 0.05, 0, 1.805, 0.14, CAMO_DARK], // its peak, 5 mm over the hood's underside
];
// an arm from the shoulder: the cape's sleeve, a fingerless glove
const ARM: BodyBox[] = [
  [0.13, 0.5, 0.15, 0, -0.25, 0, CAMO_DARK],
  [0.115, 0.1, 0.12, 0, -0.55, 0.005, BLACKENED],
  [0.085, 0.025, 0.122, 0, -0.61, 0.005, S],
];
// a leg from the hip: camo cargo trousers into tall riding boots
const LEG: BodyBox[] = [
  [0.17, 0.42, 0.19, 0, -0.21, 0, CAMO_DARK],
  [0.12, 0.14, 0.012, 0, -0.2, 0.1, CAMO_STONE],
  [0.175, 0.07, 0.2, 0, -0.35, 0, CAMO_OLIVE],
  [0.2, 0.36, 0.23, 0, -0.58, 0, BOOTS],
  [0.21, 0.06, 0.32, 0, -0.77, 0.05, BOOTS],
  [0.21, 0.04, 0.02, 0, -0.55, 0.125, '#6a6d68'], // a buckle across the boot
];

// from the drafts' facing (+z) to the game's (-z): a half turn about the vertical
const turned = (boxes: readonly BodyBox[]): BodyBox[] =>
  boxes.map(([sx, sy, sz, x, y, z, paint, taper]) =>
    withTaper([sx, sy, sz, -x, y, -z, paint], taper && turnedTaper(taper)),
  );

/** Kaparen as a body plan: his parts on the box person's pivots (BOX_PERSON), facing -z. */
export const KAPAREN: BodyPlan = [
  { name: BodyPartName.BODY, pivot: [0, 0, 0], boxes: turned(BODY) },
  { name: BodyPartName.LEFT_ARM, pivot: [-0.33, 1.42, 0], boxes: turned(ARM) },
  { name: BodyPartName.RIGHT_ARM, pivot: [0.33, 1.42, 0], boxes: turned(ARM) },
  { name: BodyPartName.LEFT_LEG, pivot: [-0.13, 0.8, 0], boxes: turned(LEG) },
  { name: BodyPartName.RIGHT_LEG, pivot: [0.13, 0.8, 0], boxes: turned(LEG) },
];
// only his skin takes the look; the other slots are unused, every other box has its own colour
const PAINT: Paint = { shirt: SHIRT, pants: CAMO_DARK, hair: DEFAULT_HAIR, skin: SKIN };

// the rifle in the game's frame, as it hangs on his back (turned to face -z, as his body is)
const RIFLE_ON_BACK = turned(RIFLE);
// the bottom of the stock, on his back: where the rifle in his hands starts
const STOCK_END_Y = Math.min(...RIFLE.map(b => b[4] - b[1] / 2));
// the top of the suppressor, on his back: where the rifle's barrel ends
const MUZZLE_BOX = RIFLE.reduce((top, b) => (b[4] + b[1] / 2 > top[4] + top[1] / 2 ? b : top));

// Tysta Tora's muzzle in its frame in the hand (tystaToraInHand): the end of the suppressor, down -y (m)
const MUZZLE_IN_HAND_M = [
  RIFLE_X - MUZZLE_BOX[3],
  STOCK_END_Y - MUZZLE_BOX[4] - MUZZLE_BOX[1] / 2,
  MUZZLE_BOX[5] - RIFLE_Z,
] as const;

/** Kaparen as the player's model, with the rifle on his back a mesh of its own, so it can leave while he holds it. */
export type KaparenMesh = Person & { backRifle: THREE.Mesh };

/**
 * Tysta Tora as the gun in his hand (ShotFx.lookGun): the rifle off his back, its stock's end at the origin and the
 * barrel down -y, the scope on the -z side, which is up while the arm aims. Built once and kept for the page's life.
 */
export function tystaToraInHand(castsShadow: boolean): THREE.Mesh {
  const boxes = RIFLE.map(
    // a half turn about z, not a flip of y alone, which would mirror it and put the bolt on his body's side
    ([sx, sy, sz, x, y, z, paint]): BodyBox => [sx, sy, sz, RIFLE_X - x, STOCK_END_Y - y, z - RIFLE_Z, paint],
  );
  const m = new THREE.Mesh(
    boxGeo(paintedBoxes([{ name: BodyPartName.BODY, pivot: [0, 0, 0], boxes }], PAINT)),
    paintMat,
  );
  m.castShadow = castsShadow;
  return m;
}

// where first person holds Tysta Tora: at its wrist, where the stock meets the action, this far from the end of the stock
const WRIST_M = 0.22;

/**
 * Tysta Tora as first person draws it (GunView), with its muzzle: held at its wrist, which is at the origin, as a gun
 * held by its grip is, not at the end of its stock, or the 1.42 m rifle would all reach out ahead of your fist. Its ink
 * baked before it is first drawn, or the toon style bakes it then and builds the shader again, inkless meanwhile.
 */
export function tystaToraInView(): { model: THREE.Group; muzzleM: readonly [number, number, number] } {
  const rifle = tystaToraInHand(false),
    model = new THREE.Group();
  bakeInkEdges(rifle.geometry, INK_CREASE_DEG);
  rifle.position.y = WRIST_M; // back towards you along the barrel (down -y)
  model.add(rifle);
  const [x, y, z] = MUZZLE_IN_HAND_M;
  return { model, muzzleM: [x, y + WRIST_M, z] };
}

/** Kaparen as the player's model: a body, and arms and legs that swing from their pivots, as personParts gives the box
 * person with its arms. Built once, for the player only, so nothing here is cached. */
export function kaparenParts(castsShadow: boolean): KaparenMesh {
  const geometry = (name: BodyPartName) => boxGeo(paintedBoxes([partOf(KAPAREN, name)], PAINT)),
    // both legs are the same boxes, and both arms: one geometry each pair, as personParts shares them
    shared = {
      [BodyPartName.BODY]: geometry(BodyPartName.BODY),
      leg: geometry(BodyPartName.LEFT_LEG),
      arm: armGeometry(paintedBoxes([partOf(KAPAREN, BodyPartName.LEFT_ARM)], PAINT)),
    },
    mesh = (name: BodyPartName, geo: THREE.BufferGeometry) => {
      const m = new THREE.Mesh(geo, paintMat);
      m.position.set(...partOf(KAPAREN, name).pivot);
      m.castShadow = castsShadow;
      return m;
    };
  const g = new THREE.Group() as KaparenMesh,
    body = mesh(BodyPartName.BODY, shared[BodyPartName.BODY]),
    backRifle = new THREE.Mesh(
      boxGeo(paintedBoxes([{ name: BodyPartName.BODY, pivot: [0, 0, 0], boxes: RIFLE_ON_BACK }], PAINT)),
      paintMat,
    ),
    legs = [mesh(BodyPartName.LEFT_LEG, shared.leg), mesh(BodyPartName.RIGHT_LEG, shared.leg)];
  backRifle.castShadow = castsShadow;
  body.add(backRifle); // with the body, so it leans as the body does
  g.add(body, ...legs);
  g.body = body; // Person's, which the cast above doesn't check
  g.backRifle = backRifle;
  g.legs = legs;
  addArms(
    g,
    shared.arm,
    [partOf(KAPAREN, BodyPartName.LEFT_ARM).pivot, partOf(KAPAREN, BodyPartName.RIGHT_ARM).pivot],
    castsShadow,
  );
  g.blob = blob(g, blobParts.personBlobM, blobParts.personBlobM);
  g.userData[INK_FLAG] = true; // inked in the toon style, as personParts' people are
  return g;
}
