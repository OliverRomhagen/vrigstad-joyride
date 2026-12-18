// Plåt-Pelle, Skroten's owner, as the cast's builder draws him (body.ts): a draft from the art-director agent's review,
// shown in docs/plans/npc-drafts/ beside how the game draws him today (render/skroten.ts). The yard's boss, arms crossed
// over his belly, sizing up your car, with his own price card in his cap band: the man who prices everything has
// priced himself. Red is his household's colour, on his cap and his dog Bulten's collar and nobody else, and his beard
// is his dog's grey. Plain data: render/cast-mesh.ts draws him. The face along +z.
import { SKIN } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import { type CastPerson, mirrored } from './body';

/** The household's red, as his cap has always been: Pelle's cap and Bulten's collar, worn by nobody else. */
export const PELLE_RED = '#b8322a';
/** His beard and brows, and Bulten's whiskers, brows and chest: the owner looks like his dog. */
export const GREY_BEARD = '#bdb6a8';

const WORKWEAR = '#2f4f7f', // his blåställ, the blue of the vice in his garage
  CARD = '#f4f1e6', // his price cards' cream,
  MARKER = '#b3171b'; // and his marker's red (render/price-tags.ts)

const HEAD: BoxPart = [0.27, 0.27, 0.27, 0, 1.62, 0, SKIN];

/** Plåt-Pelle: a squint and one brow up as he sizes up your car, the beard where a mouth would be. */
export const PLAT_PELLE: CastPerson = {
  id: 'plat-pelle',
  body: {
    hipY: 0.8,
    legX: 0.13,
    leg: [
      [0.19, 0.68, 0.21, 0, -0.34, 0, WORKWEAR], // shorter than a pedestrian's, over
      [0.2, 0.05, 0.22, 0, -0.64, 0, '#24406a'], // a turned-up cuff
      [0.21, 0.13, 0.27, 0, -0.735, 0.03, '#3a3d44'], // and a work boot, the cast's dark floor
    ],
    body: [
      [0.55, 0.65, 0.28, 0, 1.13, 0, WORKWEAR], // the torso, a little wider than a pedestrian's
      [0.46, 0.3, 0.12, 0, 0.95, 0.18, WORKWEAR], // the belly, jutting out under the arms
      ...mirrored([0.14, 0.34, 0.2, 0.345, 1.27, 0.04, WORKWEAR]), // upper arms, down to the elbows
      [0.62, 0.13, 0.17, 0, 1.12, 0.2, WORKWEAR], // forearms crossed over the belly
      ...mirrored([0.1, 0.11, 0.08, 0.27, 1.15, 0.27, SKIN]), // hands gripping the other arm (mittens, by refined)
      [0.13, 0.13, 0.02, 0.13, 0.38, 0.115, '#d2692f'], // a patch welded over his left knee, in Skroten's orange
      HEAD,
      [0.29, 0.1, 0.29, 0, 1.78, 0, PELLE_RED], // the cap,
      [0.29, 0.04, 0.16, 0, 1.74, 0.21, PELLE_RED], // its peak
      [0.1, 0.07, 0.01, 0.04, 1.83, 0.152, CARD], // his own price card in the cap band, standing above the crown,
      [0.07, 0.015, 0.012, 0.04, 1.83, 0.158, MARKER], // scrawled in his marker
      [0.29, 0.22, 0.08, 0, 1.45, 0.17, GREY_BEARD], // a big beard, spilling onto his chest
    ],
  },
  head: HEAD,
  face: { brow: GREY_BEARD, browH: 0.035, browCock: 0.02, eyeH: 0.6, smile: false },
  grime: { mudM: 0.3, mud: 0.45, wear: 0.15 }, // a scrapyard: oil to the shins, overalls worn pale
};
