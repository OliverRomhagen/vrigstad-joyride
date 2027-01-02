// Pastorn, the village's priest at the church (#719, the quest in #4), as the cast's builder draws her (body.ts).
// Invented, named only by her title. From the art-director agent's design (docs/plans/npc-drafts/pastorn.md), dressed
// as a Swedish priest is known from across Torget: a coloured clergy shirt with the white prästkrage, under an open black
// jacket, and a silver cross on a long chain. Syjuntans petrol, the parish sewing circle's yarn, is her colour and
// nobody else's: her shirt, her Bible's knitted cosy and her soles, so the Bible reads as hers wherever it lies. Her left
// arm is still folded to hold the Bible she always carries, and it isn't there: a curled hand with nothing in it. Plain
// data: render/cast-mesh.ts draws her. Metres, feet at y = 0, the face along +z.
import { SKIN } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import { type CastPerson, DARK_FLOOR, mirrored, SKIN_SHADE } from './body';

/** Syjuntans petrol: her shirt, her Bible's cosy and her soles, nobody else's. */
const SYJUNTA_PETROL = '#2a6f6a';
const PLACKET = '#225a56', // the shirt's placket, a shade under the petrol
  JACKET = DARK_FLOOR, // as dark as the cast's cloth goes, so the ink still draws round it
  CREAM = '#efe9dc', // the collar's tab and the Bible's cross and pages: the cast's white, never pure white
  SILVER = '#b8bcc0', // the cross on its chain
  TROUSERS = '#5e5c63', // a mid charcoal, a step lighter than the jacket so its hem shows
  SHOES = '#33302d',
  HAIR_GREY = '#c9c6bf';

/** What her right arm does: at her side, or raised beside her face as she talks. */
export const PastornPose = { AT_REST: 'at-rest', TALKING: 'talking' } as const;
export type PastornPose = (typeof PastornPose)[keyof typeof PastornPose];

// the jacket's black sleeves, the shirt's petrol cuff showing at the wrist
const RIGHT_ARMS: Record<PastornPose, BoxPart[]> = {
  [PastornPose.AT_REST]: [
    [0.12, 0.42, 0.14, -0.3, 1.22, 0, JACKET],
    [0.11, 0.04, 0.13, -0.3, 0.995, 0, SYJUNTA_PETROL], // the shirt's cuff
    [0.1, 0.11, 0.08, -0.3, 0.92, 0.02, SKIN_SHADE], // tucked into the cuff
  ],
  // "now listen": the elbow forward, the forearm up, the open hand beside her face, palm out
  [PastornPose.TALKING]: [
    [0.12, 0.24, 0.14, -0.3, 1.32, 0.02, JACKET],
    [0.1, 0.1, 0.2, -0.31, 1.15, 0.1, JACKET],
    [0.1, 0.21, 0.1, -0.31, 1.305, 0.17, JACKET], // from the elbow's top, not overlapping it
    [0.09, 0.04, 0.09, -0.31, 1.43, 0.17, SYJUNTA_PETROL],
    [0.1, 0.12, 0.06, -0.31, 1.51, 0.17, SKIN_SHADE],
  ],
};

/** where the middle of her Bible's cosy is, held to her chest (m) */
const BIBLE_AT: readonly [x: number, y: number, z: number] = [0.11, 1.24, 0.185];
const [BX, BY, BZ] = BIBLE_AT;
/** a cross on a cover at (x, y, z): centred across the cover, its bar in the upper part, as a Latin cross's is */
// the upright in two pieces, above the bar and below it, so no faces overlap in one plane and the ink doesn't flicker
const coverCross = (x: number, y: number, z: number): BoxPart[] => [
  [0.025, 0.0725, 0.01, x, y - 0.02375, z, CREAM],
  [0.08, 0.025, 0.01, x, y + 0.025, z, CREAM],
  [0.025, 0.0225, 0.01, x, y + 0.04875, z, CREAM],
];
/** Her Bible in its knitted cosy, held to her chest. */
const PASTORN_BIBLE: BoxPart[] = [
  [0.18, 0.26, 0.05, BX, BY, BZ, SYJUNTA_PETROL], // the cosy,
  [0.16, 0.012, 0.04, BX, BY + 0.135, BZ, CREAM], // the pages' edge, which the chase camera sees from above,
  ...coverCross(BX, BY, BZ + 0.03), // and a cross knitted in on the front
];
/** The same Bible measured from its own middle, the cross along +z: what floats where it lies lost (render/drop-props.ts).
 * As it turns there, its back and its side are seen too: it has the cross on its back as well, and the pages' cream edge
 * down its open side, so it reads as a book all the way round. */
export const BIBLE_ITEM: BoxPart[] = [
  ...PASTORN_BIBLE.map(([w, h, d, x, y, z, c]): BoxPart => [w, h, d, x - BX, y - BY, z - BZ, c]),
  [0.012, 0.24, 0.04, 0.088, -0.003, 0, CREAM], // the pages down its open side,
  ...coverCross(0, 0, -0.03), // and the cross on its back
];

const HEAD: BoxPart = [0.27, 0.29, 0.27, 0, 1.645, 0.01, SKIN];

// 1.79 m, bareheaded, her grey hair in a bun tied with petrol: what the chase camera knows her by from behind. The
// petrol clergy shirt with the white prästkrage all the way round her neck, under an open black jacket that leaves a
// hand's width of shirt down her front, a silver cross hanging low on a long chain, and her left arm folded for a Bible
// that isn't there.
const BODY: BoxPart[] = [
  [0.38, 0.075, 0.24, 0, 0.8025, 0, TROUSERS], // the pelvis, under the shirt in the jacket's opening
  [0.44, 0.6, 0.26, 0, 1.14, 0, SYJUNTA_PETROL], // the shirt,
  [0.012, 0.52, 0.008, 0, 1.15, 0.133, PLACKET], // its placket,
  // the prästkrage as a rundkrage: the standing collar white all the way round, the neck the head stands on, tall
  // enough to show as a band from behind, where the chase camera is, and tucked a centimetre into the head (Svenska
  // kyrkan's everyday one, frimärket, would show white only in front)
  [0.18, 0.09, 0.18, 0, 1.465, 0.005, CREAM],
  // the jacket, open and long to the thigh: a front panel each side of a broad panel of petrol, and its back between them
  ...mirrored([0.13, 0.685, 0.29, 0.17, 1.1025, 0, JACKET]),
  [0.21, 0.685, 0.02, 0, 1.1025, -0.135, JACKET],
  // the cross on its long chain: each side down from the collar, a step in, and down to the top of the cross, a V in boxes
  ...mirrored([0.006, 0.09, 0.006, 0.03, 1.395, 0.135, SILVER]),
  ...mirrored([0.024, 0.006, 0.006, 0.021, 1.35, 0.135, SILVER]),
  ...mirrored([0.006, 0.08, 0.006, 0.012, 1.31, 0.135, SILVER]),
  [0.026, 0.064, 0.01, 0, 1.202, 0.137, SILVER], // the upright below the bar,
  [0.065, 0.022, 0.01, 0, 1.245, 0.137, SILVER],
  [0.026, 0.014, 0.01, 0, 1.263, 0.137, SILVER], // and above it, so none overlap
  HEAD,
  // grey hair swept back off the forehead into a bun, tied with a band of the syjunta's petrol
  [0.29, 0.1, 0.25, 0, 1.75, -0.005, HAIR_GREY], // over the crown, the hairline 2.5 cm back from the face,
  [0.28, 0.2, 0.04, 0, 1.63, -0.125, HAIR_GREY], // down the back to the nape,
  ...mirrored([0.02, 0.13, 0.15, 0.1425, 1.66, -0.045, HAIR_GREY]), // over the ears,
  [0.13, 0.11, 0.09, 0, 1.73, -0.18, HAIR_GREY], // the bun, high at the back,
  [0.14, 0.035, 0.1, 0, 1.7, -0.18, SYJUNTA_PETROL], // and the petrol band round it
  // the left arm, folded for the Bible: the hand curled, the thumb up to pin a cover, nothing in it
  [0.12, 0.26, 0.14, 0.3, 1.31, 0.01, JACKET],
  [0.1, 0.1, 0.22, 0.28, 1.14, 0.13, JACKET],
  [0.105, 0.105, 0.04, 0.28, 1.14, 0.225, SYJUNTA_PETROL], // the shirt's cuff, so the petrol frames both hands
  [0.1, 0.11, 0.08, 0.21, 1.17, 0.22, SKIN_SHADE],
  [0.03, 0.06, 0.03, 0.165, 1.25, 0.235, SKIN_SHADE],
];

/** Pastorn in a pose, without her Bible until the player brings it back. */
export function pastorn(pose: PastornPose = PastornPose.AT_REST, withBible = false): CastPerson {
  return {
    id: 'pastorn',
    body: {
      hipY: 0.84,
      legX: 0.1,
      leg: [
        [0.15, 0.72, 0.17, 0, -0.36, 0, TROUSERS],
        [0.16, 0.12, 0.27, 0, -0.78, 0.04, SHOES],
      ],
      body: [...BODY, ...RIGHT_ARMS[pose], ...(withBible ? PASTORN_BIBLE : [])],
    },
    head: HEAD,
    // brows raised, kind and a little worried; the cast's warm smile
    face: { brow: HAIR_GREY, browH: 0.035, browDy: 0.012 },
    grime: { mudM: 0.12, mud: 0.15, wear: 0.08 }, // the churchyard's gravel on her shoes
    sole: SYJUNTA_PETROL,
  };
}
