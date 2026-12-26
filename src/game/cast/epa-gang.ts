// EPA-gänget, the village's crew of EPA-raggare (#704): the three who go about together, moved in from the drafts
// (docs/plans/npc-drafts/) as the game's first crew needs them (?lab=crews). EPA-lillebror, the little brother, is a
// character you play and stays with his own body (render/lillebror-body.ts). Plain data, as cast/body.ts takes it.
import { SKIN } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import { type CastBody, type CastPerson, type FaceKit, type Grime, INK, mirrored } from './body';

/** The gang's three, by the drafts' names for them: the tall one, the girl and the DJ. */
export const EpaGangId = { EPA: 'epa', EPA_GIRL: 'epa-girl', EPA_SHORT: 'epa-short' } as const;
export type EpaGangId = (typeof EpaGangId)[keyof typeof EpaGangId];

// the EPA gang's green, on everything of theirs that is green: clothes, cans, stripes and their effects. The family's
// one colour; nobody else wears it, and Freddie's notes only borrow it
export const EPA_GREEN = '#3fd14a';

const BODIES: Record<EpaGangId, CastBody> = {
  // 1.76 m, a thin line with a lump on top: the hood up, a cap's brim out of it, white trainers; dark to the ankle
  [EpaGangId.EPA]: {
    hipY: 0.92,
    legX: 0.11,
    leg: [
      [0.17, 0.8, 0.19, 0, -0.4, 0, '#3a3d44'],
      [0.21, 0.12, 0.32, 0, -0.86, 0.05, '#ececec'],
      [0.215, 0.03, 0.325, 0, -0.905, 0.05, EPA_GREEN], // a green sole: the gang's shoe
    ],
    body: [
      [0.4, 0.12, 0.24, 0, 0.94, 0, '#3a3d44'],
      [0.42, 0.58, 0.26, 0, 1.21, 0, '#25272b'],
      [0.42, 0.12, 0.26, 0, 1.46, 0.025, '#25272b'], // the collar: 5 mm behind his face, which stood flush with it and flickered through, and 5 mm before the drawstrings
      ...mirrored([0.12, 0.62, 0.15, 0.27, 1.17, 0, '#25272b']),
      ...mirrored([0.1, 0.09, 0.11, 0.27, 0.82, 0.02, SKIN]),
      [0.065, 0.14, 0.065, 0.27, 0.8, 0.09, EPA_GREEN],
      [0.25, 0.26, 0.24, 0, 1.58, 0.04, SKIN],
      [0.33, 0.32, 0.3, 0, 1.6, -0.02, '#25272b'],
      [0.22, 0.02, 0.12, 0, 1.705, 0.2, '#1b1b1b'], // the brim, its top 5 mm over his head's, not flush with it
      [0.26, 0.08, 0.01, 0, 1.3, 0.131, EPA_GREEN], // the gang's green stripe, 8 cm so it reads at 20 m
      ...mirrored([0.02, 0.16, 0.02, 0.06, 1.36, 0.14, EPA_GREEN]), // green drawstrings
    ],
  },
  // The EPA gang goes about in threes: dark hoodies, spotless white trainers and one green stripe each. 1.62 m, a
  // cropped puffer, wide on top over slim legs and platform trainers, a balaclava in the gang's green and a ponytail
  // out the back. She is nobody real, and no act's look: the balaclava is hers.
  [EpaGangId.EPA_GIRL]: {
    hipY: 0.82,
    legX: 0.09,
    leg: [
      [0.14, 0.7, 0.16, 0, -0.35, 0, '#3a3d44'],
      [0.17, 0.14, 0.28, 0, -0.75, 0.04, '#ececec'],
      [0.175, 0.03, 0.285, 0, -0.805, 0.04, EPA_GREEN],
    ],
    body: [
      [0.34, 0.1, 0.22, 0, 0.84, 0, '#3a3d44'],
      [0.5, 0.42, 0.32, 0, 1.1, 0, '#25272b'], // the puffer
      [0.52, 0.04, 0.34, 0, 1.06, 0, '#1b1c1f'], // one quilted rib, so it reads as padded
      [0.32, 0.1, 0.28, 0, 1.34, 0, '#25272b'],
      [0.24, 0.08, 0.01, 0, 1.18, 0.161, EPA_GREEN],
      ...mirrored([0.14, 0.42, 0.18, 0.3, 1.08, 0, '#25272b']),
      ...mirrored([0.09, 0.08, 0.1, 0.3, 0.83, 0.01, SKIN]),
      [0.25, 0.27, 0.25, 0, 1.49, 0, EPA_GREEN], // the balaclava
      [0.17, 0.05, 0.01, 0, 1.51, 0.126, SKIN], // its eye slit
      ...mirrored([0.03, 0.03, 0.01, 0.045, 1.51, 0.131, INK]),
      [0.07, 0.2, 0.07, 0, 1.45, -0.15, '#e6c98a'], // the ponytail: a hook behind, as the raggare's quiff is in front
    ],
  },
  // 1.50 m with the cap, a grown member of the gang: the speaker on his shoulder, white with the gang's green at its
  // ends, the elbow out holding it. A cap worn forward, a fuzz of a moustache, the EPA's key in his hand and a snus
  // tin's ring worn into his back pocket.
  [EpaGangId.EPA_SHORT]: {
    hipY: 0.68,
    legX: 0.1,
    leg: [
      [0.16, 0.56, 0.18, 0, -0.28, 0, '#3a3d44'],
      [0.2, 0.12, 0.3, 0, -0.62, 0.05, '#ececec'],
      [0.205, 0.03, 0.305, 0, -0.665, 0.05, EPA_GREEN],
    ],
    body: [
      [0.38, 0.12, 0.24, 0, 0.72, 0, '#3a3d44'],
      [0.08, 0.08, 0.01, 0.09, 0.7, -0.125, '#6e7380'], // the snus tin's ring
      [0.44, 0.44, 0.27, 0, 0.98, 0, '#25272b'],
      [0.3, 0.1, 0.1, 0, 1.19, -0.15, '#25272b'],
      [0.26, 0.08, 0.01, 0, 1.05, 0.136, EPA_GREEN],
      [0.12, 0.44, 0.14, 0.28, 0.97, 0, '#25272b'],
      [0.1, 0.08, 0.11, 0.28, 0.71, 0.02, SKIN],
      [0.03, 0.08, 0.02, 0.28, 0.63, 0.07, '#b8bcc0'], // the EPA's key: steel, never gold
      [0.2, 0.12, 0.14, -0.32, 1.14, 0, '#25272b'], // the elbow out,
      [0.11, 0.22, 0.12, -0.37, 1.29, 0, '#25272b'], // the forearm up,
      [0.08, 0.09, 0.1, -0.3, 1.33, 0, SKIN], // the hand on the speaker
      [0.13, 0.14, 0.36, -0.235, 1.28, 0, '#e4e4e0'], // the speaker on his shoulder
      [0.135, 0.145, 0.02, -0.235, 1.28, 0.18, EPA_GREEN],
      [0.135, 0.145, 0.02, -0.235, 1.28, -0.18, EPA_GREEN],
      [0.1, 0.04, 0.1, 0, 1.22, 0, SKIN],
      [0.22, 0.22, 0.21, 0, 1.34, 0.01, SKIN],
      [0.12, 0.02, 0.01, 0, 1.3, 0.12, '#9a7a4a'], // a fuzz of a moustache
      [0.25, 0.06, 0.24, 0, 1.47, 0.01, '#1b1b1b'], // the cap, worn forward
      [0.22, 0.02, 0.14, 0, 1.445, 0.2, '#1b1b1b'],
    ],
  },
};

const HEADS: Record<EpaGangId, BoxPart> = {
  [EpaGangId.EPA_GIRL]: [0.25, 0.27, 0.25, 0, 1.49, 0, EPA_GREEN],
  [EpaGangId.EPA]: [0.25, 0.26, 0.24, 0, 1.58, 0.04, SKIN],
  [EpaGangId.EPA_SHORT]: [0.22, 0.22, 0.21, 0, 1.34, 0.01, SKIN],
};

const FACES: Record<EpaGangId, FaceKit | null> = {
  [EpaGangId.EPA_GIRL]: null, // the balaclava's slit is her face
  [EpaGangId.EPA]: { brow: '#c9a46a', eyeH: 0.6, browDy: -0.01, smile: false }, // heavy-lidded: bored by all but the tractor
  [EpaGangId.EPA_SHORT]: { brow: '#9a7a4a', eyeH: 0.6, smile: false }, // the moustache is in his body
};

// the gang's trainers stay spotless: that's the joke
const GRIME: Record<EpaGangId, Grime> = {
  [EpaGangId.EPA]: { mudM: 0, mud: 0, wear: 0.08 },
  [EpaGangId.EPA_GIRL]: { mudM: 0, mud: 0, wear: 0.05 },
  [EpaGangId.EPA_SHORT]: { mudM: 0, mud: 0, wear: 0.07 }, // spotless trainers, like the rest of the gang
};

/** The gang's three as the cast's builder takes them (render/cast-mesh.ts). */
export const EPA_GANG: Record<EpaGangId, CastPerson> = {
  [EpaGangId.EPA]: {
    id: EpaGangId.EPA,
    body: BODIES[EpaGangId.EPA],
    head: HEADS[EpaGangId.EPA],
    face: FACES[EpaGangId.EPA],
    grime: GRIME[EpaGangId.EPA],
  },
  [EpaGangId.EPA_GIRL]: {
    id: EpaGangId.EPA_GIRL,
    body: BODIES[EpaGangId.EPA_GIRL],
    head: HEADS[EpaGangId.EPA_GIRL],
    face: FACES[EpaGangId.EPA_GIRL],
    grime: GRIME[EpaGangId.EPA_GIRL],
  },
  [EpaGangId.EPA_SHORT]: {
    id: EpaGangId.EPA_SHORT,
    body: BODIES[EpaGangId.EPA_SHORT],
    head: HEADS[EpaGangId.EPA_SHORT],
    face: FACES[EpaGangId.EPA_SHORT],
    grime: GRIME[EpaGangId.EPA_SHORT],
  },
};
