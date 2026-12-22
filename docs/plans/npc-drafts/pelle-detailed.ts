// Plåt-Pelle, detailed: a proposal for how people could look up close beside the game's realistic cars and houses
// (#298), drawn beside the Pelle the game has (src/game/cast/plat-pelle.ts). From the art-director agent's design. The
// same man from 20 m (a red cap, a blue mass, a grey beard); at talking distance a stepped beard with a moustache and
// sideburns, ears, a cap peak with a downturned lip, a chest pocket with a paint marker, a zip, a rolled cuff, a thumb,
// a rag on his hip and work boots with a toe and a sole. Softer edges by tapers: the head, legs, upper arms, cap,
// boots and beard. Not in the game, and not decided.
// Built by the cast's builder (face kit, refined(), grime), with the tapers added here. Feet at y = 0, face along +z.
import * as THREE from 'three';
import { SKIN } from '../../../src/game/appearance-colours';
import type { BoxPart } from '../../../src/game/box-part';
import { allParts, DARK_FLOOR as BOOT, type CastPerson, castParts, INK, mirrored } from '../../../src/game/cast/body';
import {
  GREY_BEARD,
  CUFF_LINING as LINING,
  PELLE_RED,
  PLAT_PELLE,
  SKROT_ORANGE,
  WORKWEAR,
} from '../../../src/game/cast/plat-pelle';
import { paintGrime } from '../../../src/game/render/cast-mesh';
import { INK_FLAG } from '../../../src/game/render/ink-flag';
import { mergeGeo, paintMat } from '../../../src/game/render/models';
import { type Taper, tapered } from './people-model';

const POCKET = '#284670', // a shade under the overalls, above the dark floor
  STEEL = '#8d9196',
  RAG = '#c9bb98', // an oily cream rag
  SOLE = '#5a4a3a', // brown rubber
  MARKER = '#f4f1e6'; // the paint marker's cream

// ---------- the parts the edges pick out ----------
const HEAD: BoxPart = [0.27, 0.27, 0.27, 0, 1.62, 0, SKIN];
const LEG: BoxPart = [0.19, 0.68, 0.21, 0, -0.34, 0, WORKWEAR],
  SHAFT: BoxPart = [0.21, 0.13, 0.2, 0, -0.735, -0.005, BOOT],
  TOE: BoxPart = [0.2, 0.085, 0.11, 0, -0.7575, 0.13, BOOT];
const UPPER_ARMS = mirrored([0.14, 0.38, 0.2, 0.345, 1.25, 0.06, WORKWEAR]);
const CROWN: BoxPart = [0.29, 0.11, 0.29, 0, 1.785, 0, PELLE_RED],
  BEARD_JAW: BoxPart = [0.31, 0.12, 0.1, 0, 1.5, 0.17, GREY_BEARD],
  BEARD_SPADE: BoxPart = [0.24, 0.21, 0.08, 0, 1.34, 0.18, GREY_BEARD]; // onto his chest, full to the bottom (TAPERS)

const PELLE_DETAILED: CastPerson = {
  ...PLAT_PELLE,
  id: 'plat-pelle-detailed',
  body: {
    ...PLAT_PELLE.body,
    leg: [
      LEG,
      [0.23, 0.06, 0.25, 0, -0.64, 0, LINING], // the turned-up cuff
      SHAFT, // a work boot: the shaft,
      TOE, // a toe, lower and longer,
      [0.226, 0.03, 0.3, 0, -0.785, 0.04, SOLE], // and a sole standing out all round
    ],
    body: [
      [0.55, 0.66, 0.28, 0, 1.125, 0, WORKWEAR], // the torso
      [0.48, 0.28, 0.14, 0, 0.92, 0.19, WORKWEAR], // the belly, the arms resting on it
      ...UPPER_ARMS,
      [0.62, 0.12, 0.15, -0.07, 1.1, 0.19, WORKWEAR], // the lower forearm,
      [0.1, 0.11, 0.08, 0.27, 1.1, 0.2, SKIN], // its hand tucked under the other arm
      [0.62, 0.12, 0.15, 0.07, 1.17, 0.23, WORKWEAR], // the upper forearm, in front,
      [0.1, 0.11, 0.1, -0.27, 1.19, 0.21, SKIN], // its hand gripping his right arm,
      [0.035, 0.03, 0.06, -0.235, 1.26, 0.22, SKIN], // with a thumb, so it reads as a hand
      [0.04, 0.135, 0.165, -0.22, 1.17, 0.23, LINING], // a rolled cuff on the front forearm, as on his trousers
      [0.13, 0.13, 0.02, 0.13, 0.38, 0.115, SKROT_ORANGE], // the patch welded over his left knee
      [0.33, 0.04, 0.27, 0, 1.475, -0.01, LINING], // the collar on his shoulders; the beard hides its front
      [0.11, 0.12, 0.01, 0.19, 1.33, 0.145, POCKET], // a chest pocket, between the beard and the arm,
      [0.025, 0.09, 0.025, 0.215, 1.395, 0.1625, MARKER], // with a cream paint marker in it, as a scrap man keeps one
      [0.02, 0.25, 0.01, 0, 0.91, 0.265, STEEL], // the zip down his belly, below the arms
      [0.02, 0.22, 0.12, -0.285, 0.76, 0, RAG], // a rag hanging off his right hip
      [0.13, 0.06, 0.13, 0, 1.47, 0, SKIN], // the neck
      HEAD,
      ...mirrored([0.025, 0.07, 0.05, 0.1375, 1.62, 0.005, SKIN]), // ears, in to the tapered head's side (12.5 cm at their foot), so no slit shows
      CROWN, // the cap's crown,
      [0.29, 0.03, 0.13, 0, 1.76, 0.205, PELLE_RED], // its peak,
      [0.27, 0.03, 0.04, 0, 1.745, 0.29, PELLE_RED], // and its lip, turned down, so the peak reads as curved
      [0.1, 0.05, 0.01, 0, 1.8, 0.15, SKROT_ORANGE], // the patch on the cap's front, in Skroten's orange,
      [0.06, 0.012, 0.005, 0, 1.802, 0.1575, INK], // a dark mark for the yard's name: a stand-in for a logo
      BEARD_JAW, // a stepped beard: the jaw, wider than his head,
      BEARD_SPADE, // a spade onto his chest,
      [0.18, 0.04, 0.04, 0, 1.565, 0.205, GREY_BEARD], // a moustache under the nose, 5 mm proud of the beard: his mouth
      ...mirrored([0.025, 0.185, 0.09, 0.1345, 1.6375, 0.085, GREY_BEARD]), // sideburns from the cap into the jaw, against the head where it is narrowest
    ],
  },
  face: { ...PLAT_PELLE.face, browW: 0.25 }, // bushier brows
};

// ---------- softer edges, per part ----------
const same = (a: BoxPart, b: BoxPart) => a.slice(0, 3).every((v, i) => v === b[i]) && a[6] === b[6];
// Tapers, not bevels: a 45° bevel bends the box twice past the ink's crease angle, so each edge drew two parallel ink
// lines; a taper softens the block and keeps one line per edge, and costs no triangles. Across (x), and for the cap and
// the boots in depth (z) too, so they're rounded from the side. The leg's boxes are moved to each hip by the builder,
// so they're found by their size and colour.
const TAPERS: [BoxPart, Taper, Taper?][] = [
  [HEAD, [1, 0.88]], // narrower at the chin, as the cast's cut blocks
  [LEG, [1, 0.9]], // gentler than the cast's 0.8: he's stocky, and a wide boot under 0.8 makes a skittle
  ...UPPER_ARMS.map((p): [BoxPart, Taper] => [p, [1, 0.9]]),
  [CROWN, [0.88, 1], [0.88, 1]],
  [SHAFT, [0.9, 1], [0.9, 1]], // the boot's shaft, narrower at the ankle
  [TOE, [0.8, 1], [0.8, 1]], // a round steel toe
  [BEARD_JAW, [1, 0.85]],
  [BEARD_SPADE, [1, 0.8]], // full to the bottom: thinner reads as a goatee, and a plumber under the red cap
];

function detailedGeo(parts: BoxPart[]) {
  return mergeGeo(
    parts.map(p => {
      const [sx, sy, sz, x, y, z, colour] = p,
        g = new THREE.BoxGeometry(sx, sy, sz),
        t = TAPERS.find(([q]) => same(p, q));
      if (t) tapered(g, t[1], t[2]);
      return [g.translate(x, y, z), colour] as [THREE.BufferGeometry, string];
    }),
  );
}

/** The detailed Plåt-Pelle as one inked mesh, his grime painted in as the game's builder does it, facing +z. */
export function detailedPelle(): THREE.Group {
  const geo = detailedGeo(allParts(castParts(PELLE_DETAILED)));
  paintGrime(geo, PELLE_DETAILED.grime, PLAT_PELLE.id.length); // the game's Pelle's seed, so both wear the same grime
  const mesh = new THREE.Mesh(geo, paintMat);
  mesh.castShadow = true;
  mesh.userData[INK_FLAG] = true;
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}
