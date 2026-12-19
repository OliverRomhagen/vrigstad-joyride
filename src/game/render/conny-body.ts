// Conny, the player as the raggare from Moheda (?lab=conny, #1533): a pear, wide at the hips with the belly out front and
// short legs, in the pair's cream tee, too short now, so a strip of belly shows over the belt; a dark denim vest that won't
// close over it, with the rust fox of Wagge's tail sewn on the back, where the chase camera sees it; and a mullet. Drafted
// in the people workbench (docs/plans/npc-drafts/people-model.ts, BodyKind.RAGGARE_CONNY); here he is boxes on the box
// person's joints (person-body.ts), so he walks, emotes and rides the motocross bike as it does: the bike's pose
// (bike-rider.ts) is measured on those joints. His colours are his own, so no look from the character builder changes him.
import * as THREE from 'three';
import { SKIN } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import { INK_FLAG } from './ink-flag';
import { blob, blobParts, boxGeo, type Person, paintMat } from './models';
import { BOX_PERSON, BodyPartName, partOf } from './person-body';

const DENIM = '#3d5a85',
  CUFF = '#8fa9cc', // the jeans turned up
  BLACK = '#1b1b1b', // shoes and belt
  TEE = '#f2f0ea',
  VEST = '#2b3f60',
  FOX = '#b5562a',
  MULLET = '#b89a62',
  EYES = '#1d1d1d',
  BROWS = '#7a6038',
  MOUTH = '#7a3b30';

// The draft stands on hips 0.72 m up; the box person's legs swing from 0.8 m, so his legs are drawn that long and his
// body sits this much higher: 1.78 m with the mullet against the draft's 1.70 m.
const UP_M = 0.08;
const mirrored = (b: BoxPart): BoxPart[] => [b, [b[0], b[1], b[2], -b[3], b[4], b[5], b[6]]];

// Drawn facing +z with his right at -x, as the drafts are, and turned to face -z as the game's people do (turned below).
const DRAFT_BODY: BoxPart[] = [
  [0.5, 0.12, 0.32, 0, 0.7, 0, DENIM], // a wide seat: the pear's bottom
  [0.5, 0.05, 0.34, 0, 0.785, 0, BLACK], // the belt
  [0.36, 0.05, 0.1, 0, 0.815, 0.2, SKIN], // the tee rides up: a strip of belly over the belt
  [0.48, 0.56, 0.34, 0, 1.11, 0, TEE],
  [0.4, 0.3, 0.12, 0, 0.98, 0.21, TEE], // the belly, out past the vest side-on
  [0.56, 0.44, 0.29, 0, 1.08, -0.045, VEST], // the vest, open in front
  ...mirrored([0.12, 0.42, 0.08, 0.21, 1.08, 0.14, VEST]),
  [0.22, 0.18, 0.01, 0, 1.12, -0.195, FOX], // the fox on his back
  ...mirrored([0.05, 0.06, 0.01, 0.075, 1.24, -0.195, FOX]), // its ears, so it reads as a fox
  [0.14, 0.04, 0.14, 0, 1.41, 0, SKIN], // hardly a neck
  [0.27, 0.24, 0.27, 0, 1.55, 0.01, SKIN], // the head,
  ...mirrored([0.04, 0.045, 0.01, 0.06, 1.58, 0.148, EYES]), // his eyes,
  ...mirrored([0.07, 0.02, 0.01, 0.06, 1.62, 0.148, BROWS]), // under the brows,
  [0.08, 0.015, 0.01, 0, 1.49, 0.148, MOUTH], // a mouth,
  [0.29, 0.04, 0.28, 0, 1.68, 0, MULLET], // and the mullet,
  [0.25, 0.22, 0.06, 0, 1.5, -0.14, MULLET], // down to the vest's collar
];
const BODY = DRAFT_BODY.map(([sx, sy, sz, x, y, z, c]): BoxPart => [sx, sy, sz, x, y + UP_M, z, c]);
// an arm from the shoulder: the tee's sleeve, a bare arm, a hand
const ARM: BoxPart[] = [
  [0.2, 0.16, 0.17, 0, 1.31 + UP_M, 0, TEE],
  // down to 0.6 m below the shoulder, the box person's reach, which every pose holds a hand at (a bike's bars, a fist)
  [0.13, 0.45, 0.14, 0, 1.08 + UP_M, 0, SKIN],
  [0.12, 0.09, 0.13, 0, 0.785 + UP_M, 0, SKIN],
];
// a leg from the hip: jeans turned up over black shoes, drawn the box person's 0.8 m long
const LEG: BoxPart[] = [
  [0.2, 0.68, 0.22, 0, 0.46, 0, DENIM],
  [0.23, 0.07, 0.25, 0, 0.17, 0, CUFF],
  [0.21, 0.12, 0.3, 0, 0.06, 0.04, BLACK],
];

// from the drafts' facing (+z) to the game's (-z), and from the ground to the part's pivot, which it swings about
const turned = (boxes: readonly BoxPart[], pivotY: number): BoxPart[] =>
  boxes.map(([sx, sy, sz, x, y, z, c]) => [sx, sy, sz, -x, y - pivotY, -z, c]);
const pivotOf = (name: BodyPartName) => partOf(BOX_PERSON, name).pivot;

/** Conny's boxes, facing -z: his body from the ground, an arm from its shoulder and a leg from its hip, on the box
 * person's pivots (BOX_PERSON). Both arms are the same boxes, and both legs. */
export const CONNY_BODY = {
  body: turned(BODY, 0),
  arm: turned(ARM, pivotOf(BodyPartName.LEFT_ARM)[1]),
  leg: turned(LEG, pivotOf(BodyPartName.LEFT_LEG)[1]),
};

/** Conny as the player's model: a body, and arms and legs that swing from the box person's pivots, as personParts gives
 * the box person. Built once, for the player only, so nothing here is cached. */
export function connyParts(castsShadow: boolean): Person {
  const mesh = (boxes: BoxPart[], name: BodyPartName | null, geo = boxGeo(boxes)) => {
      const m = new THREE.Mesh(geo, paintMat);
      if (name) m.position.set(...pivotOf(name));
      m.castShadow = castsShadow;
      return m;
    },
    legGeo = boxGeo(CONNY_BODY.leg),
    armGeo = boxGeo(CONNY_BODY.arm);
  const g = new THREE.Group() as Person,
    body = mesh(CONNY_BODY.body, null),
    legs = [BodyPartName.LEFT_LEG, BodyPartName.RIGHT_LEG].map(n => mesh(CONNY_BODY.leg, n, legGeo)),
    arms = [BodyPartName.LEFT_ARM, BodyPartName.RIGHT_ARM].map(n => mesh(CONNY_BODY.arm, n, armGeo));
  g.add(body, ...legs, ...arms);
  g.body = body;
  g.legs = legs;
  g.arms = arms;
  g.blob = blob(g, blobParts.personBlobM, blobParts.personBlobM);
  g.userData[INK_FLAG] = true; // inked in the toon style, as personParts' people are
  return g;
}
