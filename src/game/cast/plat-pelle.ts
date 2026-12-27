// Plåt-Pelle, Skroten's owner, as the cast's builder draws him (body.ts), placed in his yard by render/skroten.ts. From
// the art-director agent's review (#1152; docs/plans/npc-drafts/, "Plåt-Pelle and Bulten"). The yard's boss, arms crossed
// over his belly, sizing up your car, with a patch on the front of his cap, where his yard's logo would go. Red is his
// household's colour, on his cap and his dog Bulten's collar and nobody else, and his beard is his dog's grey. Plain
// data: render/cast-mesh.ts draws him. The face along +z.
import { SKIN } from '#game/appearance-colours';
import { type BoxPart, TaperTo } from '#game/box-part';
import { type CastPerson, DARK_FLOOR, INK, mirrored, SKIN_SHADE } from './body';

/** The household's red: Plåt-Pelle's cap and Bulten's collar, and nobody else's. */
export const PELLE_RED = '#b8322a';
/** Plåt-Pelle's beard and Bulten's whiskers, brows and chest: the owner looks like his dog. */
export const GREY_BEARD = '#bdb6a8';
const BROW_GREY = '#8a857b'; // his bushy brows, darker than the beard: the same grey vanishes against his skin
export const WORKWEAR = '#2f4f7f', // his blåställ, the blue of the vice in his garage
  CUFF_LINING = '#3d5e90', // his cuffs' lining, lighter than the overalls
  SKROT_ORANGE = '#d2692f'; // Skroten's orange: the patch on his cap and the one on his knee

const HEAD: BoxPart = [0.27, 0.27, 0.27, 0, 1.62, 0, SKIN];

const UPPER_ARMS = mirrored([0.14, 0.38, 0.2, 0.345, 1.25, 0.06, WORKWEAR]); // down to the elbows
// arms crossed: one forearm over the other, not one bar, each hand at its far end (mittens, by refined)
const CROSSED_ARMS: BoxPart[] = [
  [0.62, 0.12, 0.15, -0.07, 1.1, 0.19, WORKWEAR], // the lower one, from his right elbow,
  [0.1, 0.11, 0.08, 0.27, 1.1, 0.2, SKIN], // its hand tucked under the other arm
  [0.62, 0.12, 0.15, 0.07, 1.17, 0.23, WORKWEAR], // the upper one, from his left elbow, in front,
  [0.1, 0.11, 0.1, -0.27, 1.19, 0.21, SKIN], // its hand gripping his right arm
];
// and held out from the elbows, the hands about a sheet of plåt's width apart, to throw it (render/skroten.ts draws the sheet)
const ARMS_OUT: BoxPart[] = [
  ...mirrored([0.13, 0.12, 0.4, 0.33, 1.1, 0.26, WORKWEAR]),
  ...mirrored([0.1, 0.11, 0.08, 0.33, 1.1, 0.5, SKIN]),
];

// a tuft drooping from the side of his beard at (x, y), as Bulten's whiskers droop
const beardSide = (x: number, y: number): BoxPart => [
  0.04,
  0.04,
  0.05,
  x,
  y,
  0.17,
  GREY_BEARD,
  { to: TaperTo.X_PLUS, tip: [0.45, 0.5], lean: [0, -0.035, 0] },
];

/** Plåt-Pelle: a squint and one brow up as he sizes up your car, the beard where a mouth would be. */
export const PLAT_PELLE: CastPerson = {
  id: 'plat-pelle',
  body: {
    hipY: 0.8,
    legX: 0.13,
    leg: [
      [0.19, 0.68, 0.21, 0, -0.34, 0, WORKWEAR], // shorter than a pedestrian's, over
      [0.23, 0.06, 0.25, 0, -0.64, 0, CUFF_LINING], // a turned-up cuff
      [0.21, 0.13, 0.28, 0, -0.735, 0.025, DARK_FLOOR], // and a work boot, its heel a centimetre behind the leg's back, the cast's dark floor
    ],
    leftLeg: [[0.13, 0.13, 0.02, 0, -0.42, 0.115, SKROT_ORANGE]], // a patch welded over his left knee, on the leg so it swings with it
    body: [
      [0.55, 0.66, 0.28, 0, 1.125, 0, WORKWEAR], // the torso, a little wider than a pedestrian's, down to the hip
      [0.48, 0.28, 0.14, 0, 0.92, 0.19, WORKWEAR], // the belly, jutting out, the arms resting on it
      ...UPPER_ARMS,
      ...CROSSED_ARMS,
      [0.13, 0.06, 0.13, 0, 1.47, 0, SKIN], // the neck, so no daylight shows under his head
      HEAD,
      [0.29, 0.1, 0.29, 0, 1.78, 0, PELLE_RED], // the cap,
      [0.29, 0.04, 0.16, 0, 1.75, 0.21, PELLE_RED], // its peak, level with the cap's edge, clear of his brows
      // a patch in Skroten's orange sewn on the cap's front, above the peak, with a dark mark for the yard's name: a
      // stand-in for a logo. Not white on red: a red cap with a white badge, a moustache and blue overalls is a plumber
      [0.1, 0.05, 0.01, 0, 1.8, 0.15, SKROT_ORANGE],
      [0.06, 0.012, 0.005, 0, 1.802, 0.1575, INK],
      // a big beard, spilling onto his chest, tapering to a point as Bulten's fur does: kept full, as narrower it reads as a goatee
      [0.29, 0.22, 0.08, 0, 1.45, 0.17, GREY_BEARD, { to: TaperTo.DOWN, tip: [0.8, 1] }], // narrowing across only: thinner front to back, it stood off his chest
      // and scruffy at its edges, as Bulten is: points hanging from its bottom, uneven, and two tufts drooping at each side
      [0.05, 0.05, 0.05, -0.075, 1.33, 0.17, GREY_BEARD, { to: TaperTo.DOWN, tip: [0.45, 0.5], lean: [-0.01, 0, 0] }],
      [0.06, 0.065, 0.05, 0, 1.322, 0.17, GREY_BEARD, { to: TaperTo.DOWN, tip: [0.4, 0.5] }],
      [0.05, 0.045, 0.05, 0.07, 1.332, 0.17, GREY_BEARD, { to: TaperTo.DOWN, tip: [0.45, 0.5], lean: [0.01, 0, 0] }],
      ...mirrored(beardSide(0.15, 1.5)),
      ...mirrored(beardSide(0.14, 1.42)),
    ],
  },
  head: HEAD,
  face: { brow: BROW_GREY, browH: 0.035, browDy: -0.02, browCock: 0.025, eyeH: 0.6, smile: false },
  grime: { mudM: 0.3, mud: 0.45, wear: 0.15 }, // a scrapyard: oil to the shins, overalls worn pale
};

/** Plåt-Pelle at work, as render/skroten.ts swaps him in while he throws plåt onto a heap: his arms out, not crossed. */
export const PLAT_PELLE_WORKING: CastPerson = {
  ...PLAT_PELLE,
  body: {
    ...PLAT_PELLE.body,
    body: PLAT_PELLE.body.body.flatMap(p => (p === CROSSED_ARMS[0] ? ARMS_OUT : CROSSED_ARMS.includes(p) ? [] : [p])),
  },
};

/** Plåt-Pelle walking, as render/skroten.ts swaps him in while he goes about his yard: his arms uncrossed, hanging free
 * from the shoulders to swing as he walks. Standing, he crosses them again. */
export const PLAT_PELLE_WALKING: CastPerson = {
  ...PLAT_PELLE,
  body: {
    ...PLAT_PELLE.body,
    body: PLAT_PELLE.body.body.filter(p => !UPPER_ARMS.includes(p) && !CROSSED_ARMS.includes(p)),
    arms: {
      shoulderY: 1.42,
      x: 0.345,
      arm: [
        [0.14, 0.38, 0.2, 0, -0.17, 0.06, WORKWEAR], // the upper arm, where it hangs when he stands,
        [0.13, 0.34, 0.15, 0, -0.52, 0.08, WORKWEAR], // the forearm, down past the belly's sides,
        [0.1, 0.11, 0.08, 0, -0.73, 0.08, SKIN], // and a hand by his hip (a mitten, by refined)
      ],
    },
  },
};

/** Plåt-Pelle's right arm as he holds his coffee, as render/skroten.ts draws it in place of the free one that swings: the upper
 * arm hanging from the shoulder (the walking arm's), the forearm held forward from the elbow, measured from it, and the hand
 * round an enamel mug, measured from the wrist. To sip, it turns at all three joints, to bring the mug to his mouth (SIP_POSE
 * in render/skroten.ts). */
export const PELLE_CUP_ARM = {
  /** the elbow, from the shoulder, and the wrist, from the elbow (m) */
  elbow: { y: -0.36, z: 0.06 },
  wrist: { z: 0.33 },
  upper: [[0.14, 0.38, 0.2, 0, -0.17, 0.06, WORKWEAR]] as BoxPart[],
  forearm: [[0.13, 0.13, 0.32, 0, 0, 0.16, WORKWEAR]] as BoxPart[], // level, forward from the elbow
  hand: [[0.1, 0.11, 0.08, 0, 0, 0.03, SKIN_SHADE]] as BoxPart[], // the hand (a mitten, as refined makes the rest),
  // round a white enamel mug, to its inside, standing up over his hand: round, the one thing on him that is, and much bigger
  // than a real one, so it reads from the chase camera. Its rim blue, as old enamel's is, and full of coffee (m)
  mug: { r: 0.075, h: 0.17, x: 0.125, y: 0.04, z: 0.03, body: '#e6e1d3', rim: '#2d3a55', coffee: '#4a2e1a' },
};
