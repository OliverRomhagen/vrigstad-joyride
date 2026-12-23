// EPA-lillebror, the player as the EPA gang's youngest (?character=lillebror, #1540): a kid in a dark hoodie with the gang's
// green on the chest, his cap on backwards with its green brim to the chase camera, and white sneakers with the neon-green
// sole stripe his tracks come from. Drafted in the people workbench (docs/plans/npc-drafts/people-model.ts,
// BodyKind.EPA_KID), with the Basbazookan at rest: here he carries nothing, so nothing gives him away.
// His body is drawn on the box person's joints (own-body.ts) with a kid's proportions, a big head on a long hoodie and
// short sturdy legs, and drawn at KID_SCALE of its size on foot, so he's small. On the motocross bike he's drawn full size:
// the bike's riding pose puts the hips on the seat and the hands on the bars at the box person's size.

import { SKIN } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import type { Person } from './models';
import { fromDraft, ownBodyParts } from './own-body';
import { NEON } from './sneaker-tracks'; // the stripe on his soles is his tracks' green

/** how big he's drawn on foot: about 1.35 m with his cap, a kid beside the box person's 2 m */
export const KID_SCALE = 0.66;

const HOODIE = '#25272b',
  TROUSERS = '#3a3d44',
  SNEAKER = '#ececec',
  CAP = '#1b1b1b',
  HAIR = '#c9a46a', // his brother's colouring
  EYES = '#1d1d1d',
  MOUTH = '#7a3b30';
const mirrored = (b: BoxPart): BoxPart[] => [b, [b[0], b[1], b[2], -b[3], b[4], b[5], b[6]]];

// Drawn facing +z with his right at -x, as the drafts are, every box from the ground; own-body.ts turns him to the game's.
// Everything above 0.72 m, so the sit emote, which lowers him 0.7 m, sinks none of it into the ground.
const BODY: BoxPart[] = [
  [0.58, 0.72, 0.36, 0, 1.14, 0, HOODIE], // the hoodie, long on him: down over his hips
  [0.3, 0.12, 0.012, 0, 1.04, 0.186, NEON], // the gang's green on his chest
  [0.4, 0.16, 0.14, 0, 1.5, -0.22, HOODIE], // the hood, down his back
  [0.16, 0.03, 0.012, 0, 1.44, 0.186, '#e4e4e0'], // its drawstrings
  [0.44, 0.44, 0.42, 0, 1.74, 0, SKIN], // a big head on him,
  ...mirrored([0.07, 0.07, 0.012, 0.1, 1.76, 0.216, EYES]), // big eyes,
  ...mirrored([0.11, 0.025, 0.012, 0.1, 1.82, 0.216, HAIR]), // his brother's brows,
  [0.1, 0.022, 0.012, 0, 1.63, 0.216, MOUTH], // a straight mouth: nothing gives him away
  [0.46, 0.06, 0.05, 0, 1.88, -0.21, HAIR], // hair out under the cap at the back
  [0.48, 0.14, 0.46, 0, 2.0, 0, CAP], // the cap, on backwards:
  [0.32, 0.035, 0.2, 0, 1.955, -0.32, NEON], // its green brim to the chase camera
];
// an arm from the shoulder: the hoodie's sleeve to a hand, 0.6 m, the box person's reach
const ARM: BoxPart[] = [
  [0.17, 0.5, 0.19, 0, 1.17, 0, HOODIE],
  [0.13, 0.1, 0.14, 0, 0.87, 0, SKIN],
];
// a leg from the hip, 0.8 m down to the ground: trousers into chunky sneakers with the neon stripe round the sole
const LEG: BoxPart[] = [
  [0.2, 0.62, 0.22, 0, 0.49, 0, TROUSERS],
  [0.25, 0.16, 0.36, 0, 0.1, 0.05, SNEAKER],
  [0.255, 0.04, 0.365, 0, 0.02, 0.05, NEON],
];

/** His boxes, facing -z, on the box person's pivots. */
export const LILLEBROR_BODY = fromDraft(BODY, ARM, LEG);

/** EPA-lillebror as the player's model, at full size: the lab draws him at KID_SCALE on foot. */
export const lillebrorParts = (castsShadow: boolean): Person => ownBodyParts(LILLEBROR_BODY, castsShadow);
