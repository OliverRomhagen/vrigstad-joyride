// Pastorn, the village's priest at the church (#719, the quest in #4), as the cast's builder draws him (body.ts).
// Invented, named only by his title. From the art-director agent's design (docs/plans/npc-drafts/pastorn.md).
// Syjuntans petrol, the parish sewing circle's yarn, is his colour and nobody else's: on his cardigan, his Bible's
// knitted cosy and his soles, so the Bible reads as his wherever it lies. His left arm is still folded to hold the Bible
// he always carries, and it isn't there: a curled hand and a worn patch of knit where it rests. Plain data:
// render/cast-mesh.ts draws him. Metres, feet at y = 0, the face along +z.
import { SKIN } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import { type CastPerson, DARK_FLOOR, mirrored, SKIN_SHADE } from './body';

/** Syjuntans petrol: his cardigan, his Bible's cosy and his soles, nobody else's. */
const SYJUNTA_PETROL = '#2a6f6a';
const PETROL_RIB = '#225a56', // the knit's ribbing, hem, cuffs and pockets
  PETROL_WORN = '#4a8f88', // worn pale where the Bible always rests
  CLERGY = DARK_FLOOR, // the clergy shirt, as dark as cloth goes
  CREAM = '#efe9dc', // the collar: the cast's white, never pure white
  TROUSERS = '#5a5852',
  SHOES = '#4a3426',
  HAIR_GREY = '#c9c6bf';

/** What his right arm does: at his side, or raised beside his face as he talks. */
export const PastornPose = { AT_REST: 'at-rest', TALKING: 'talking' } as const;
export type PastornPose = (typeof PastornPose)[keyof typeof PastornPose];

const RIGHT_ARMS: Record<PastornPose, BoxPart[]> = {
  [PastornPose.AT_REST]: [
    [0.12, 0.42, 0.14, -0.3, 1.22, 0, SYJUNTA_PETROL],
    [0.13, 0.05, 0.15, -0.3, 0.995, 0, PETROL_RIB], // the cuff
    [0.1, 0.11, 0.08, -0.3, 0.91, 0.02, SKIN_SHADE],
  ],
  // "now listen": the elbow forward, the forearm up, the open hand beside his face, palm out
  [PastornPose.TALKING]: [
    [0.12, 0.24, 0.14, -0.3, 1.32, 0.02, SYJUNTA_PETROL],
    [0.1, 0.1, 0.2, -0.31, 1.15, 0.1, SYJUNTA_PETROL],
    [0.1, 0.22, 0.1, -0.31, 1.3, 0.17, SYJUNTA_PETROL],
    [0.13, 0.05, 0.12, -0.31, 1.43, 0.17, PETROL_RIB],
    [0.1, 0.12, 0.06, -0.31, 1.51, 0.17, SKIN_SHADE],
  ],
};

/** where the middle of his Bible's cosy is, held to his chest (m) */
const BIBLE_AT: readonly [x: number, y: number, z: number] = [0.11, 1.24, 0.185];
/** His Bible in its knitted cosy, held to his chest: it covers the worn patch exactly. */
const PASTORN_BIBLE: BoxPart[] = [
  [0.18, 0.26, 0.05, ...BIBLE_AT, SYJUNTA_PETROL], // the cosy,
  [0.16, 0.012, 0.04, 0.11, 1.375, 0.185, CREAM], // the pages' edge, which the chase camera sees from above,
  [0.025, 0.12, 0.01, 0.1, 1.25, 0.215, CREAM], // and a cross knitted in on the front
  [0.08, 0.025, 0.01, 0.1, 1.27, 0.215, CREAM],
];
/** The same Bible measured from its own middle, the cross along +z: what floats where it lies lost (render/drop-props.ts).
 * As it turns there, its back and its side are seen too: it has the cross on its back as well, and the pages' cream edge
 * down its open side, so it reads as a book all the way round. */
export const BIBLE_ITEM: BoxPart[] = [
  ...PASTORN_BIBLE.map(
    ([w, h, d, x, y, z, c]): BoxPart => [w, h, d, x - BIBLE_AT[0], y - BIBLE_AT[1], z - BIBLE_AT[2], c],
  ),
  [0.012, 0.24, 0.04, 0.088, -0.003, 0, CREAM], // the pages down its open side,
  [0.025, 0.12, 0.01, 0.01, 0.01, -0.03, CREAM], // and the cross on its back
  [0.08, 0.025, 0.01, 0.01, 0.03, -0.03, CREAM],
];

const HEAD: BoxPart = [0.27, 0.29, 0.27, 0, 1.635, 0.01, SKIN];

// 1.78 m, bareheaded: the one named man without a hat, so his bald crown is what the chase camera knows him by. A soft
// knitted cardigan to the hip, open on the clergy shirt, the white collar round his neck, and his left arm folded for
// a Bible that isn't there.
const BODY: BoxPart[] = [
  [0.38, 0.1, 0.24, 0, 0.91, 0, TROUSERS],
  [0.47, 0.54, 0.29, 0, 1.17, 0, SYJUNTA_PETROL], // the cardigan,
  [0.49, 0.06, 0.31, 0, 0.92, 0, PETROL_RIB], // its ribbed hem,
  ...mirrored([0.12, 0.12, 0.012, 0.13, 1.02, 0.151, PETROL_RIB]), // two patch pockets,
  [0.12, 0.38, 0.012, 0, 1.21, 0.151, CLERGY], // open on the clergy shirt,
  [0.05, 0.04, 0.012, 0, 1.42, 0.151, CREAM], // the collar's tab in front,
  [0.15, 0.06, 0.15, 0, 1.465, 0.005, CREAM], // and its ring round the neck, which shows from behind
  [0.15, 0.22, 0.012, 0.135, 1.22, 0.151, PETROL_WORN], // worn pale where the Bible rests
  HEAD,
  [0.28, 0.14, 0.04, 0, 1.6, -0.13, HAIR_GREY], // the grey fringe round the back, the crown bare
  ...mirrored([0.04, 0.12, 0.18, 0.14, 1.62, -0.03, HAIR_GREY]),
  // the left arm, folded for the Bible: the hand curled, the thumb up to pin a cover, nothing in it
  [0.12, 0.26, 0.14, 0.3, 1.31, 0.01, SYJUNTA_PETROL],
  [0.1, 0.1, 0.22, 0.28, 1.14, 0.13, SYJUNTA_PETROL],
  [0.1, 0.11, 0.08, 0.21, 1.17, 0.22, SKIN_SHADE],
  [0.03, 0.06, 0.03, 0.165, 1.25, 0.235, SKIN_SHADE],
];

/** Pastorn in a pose, without his Bible until the player brings it back. */
export function pastorn(pose: PastornPose = PastornPose.AT_REST, withBible = false): CastPerson {
  return {
    id: 'pastorn',
    body: {
      hipY: 0.88,
      legX: 0.1,
      leg: [
        [0.15, 0.76, 0.17, 0, -0.38, 0, TROUSERS],
        [0.16, 0.12, 0.27, 0, -0.82, 0.04, SHOES],
      ],
      body: [...BODY, ...RIGHT_ARMS[pose], ...(withBible ? PASTORN_BIBLE : [])],
    },
    head: HEAD,
    // brows raised, kind and a little worried; the cast's warm smile
    face: { brow: HAIR_GREY, browH: 0.035, browDy: 0.012 },
    grime: { mudM: 0.12, mud: 0.15, wear: 0.08 }, // the churchyard's gravel on his shoes
    sole: SYJUNTA_PETROL,
  };
}
