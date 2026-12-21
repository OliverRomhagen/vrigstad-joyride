// Plåt-Pelle, detailed: a proposal for how people could look up close beside the game's realistic cars and houses
// (#298), drawn beside the Pelle the game has (src/game/cast/plat-pelle.ts). From the art-director agent's design. The
// same man from 20 m (a red cap, a blue mass, a grey beard); at talking distance a stepped beard with a moustache and
// sideburns, ears, a cap peak with a downturned lip, a chest pocket with a paint marker, a zip, a rolled cuff, a thumb,
// a rag on his hip and work boots with a toe and a sole. Softer edges per part: the head, hands, nose and boots
// bevelled, the legs, upper arms, crown and beard tapered. Not in the game, and not decided.
// Built by the cast's builder (face kit, refined(), grime), with the edges added here. Feet at y = 0, face along +z.
import * as THREE from 'three';
import { SKIN } from '../../../src/game/appearance-colours';
import type { BoxPart } from '../../../src/game/box-part';
import { allParts, type CastPerson, castParts, INK, mirrored, SKIN_SHADE } from '../../../src/game/cast/body';
import { GREY_BEARD, PELLE_RED, PLAT_PELLE } from '../../../src/game/cast/plat-pelle';
import { paintGrime } from '../../../src/game/render/cast-mesh';
import { INK_FLAG } from '../../../src/game/render/ink-flag';
import { mergeGeo, paintMat } from '../../../src/game/render/models';
import { bevelledBox, coveredFaces } from './people-model';

const WORKWEAR = '#2f4f7f',
  LINING = '#3d5e90', // the cuffs' lining
  POCKET = '#284670', // a shade under the overalls, above the dark floor
  BOOT = '#3a3d44',
  STEEL = '#8d9196',
  RAG = '#c9bb98', // an oily cream rag
  SOLE = '#5a4a3a', // brown rubber
  MARKER = '#f4f1e6', // the paint marker's cream
  SKROT_ORANGE = '#d2692f';

// ---------- the parts the edges pick out ----------
const HEAD: BoxPart = [0.27, 0.27, 0.27, 0, 1.62, 0, SKIN];
const LEG: BoxPart = [0.19, 0.68, 0.21, 0, -0.34, 0, WORKWEAR],
  SHAFT: BoxPart = [0.21, 0.13, 0.2, 0, -0.735, -0.005, BOOT],
  TOE: BoxPart = [0.2, 0.085, 0.11, 0, -0.7575, 0.13, BOOT];
const UPPER_ARMS = mirrored([0.14, 0.38, 0.2, 0.345, 1.25, 0.06, WORKWEAR]);
const CROWN: BoxPart = [0.29, 0.11, 0.29, 0, 1.785, 0, PELLE_RED],
  BEARD_JAW: BoxPart = [0.31, 0.12, 0.1, 0, 1.5, 0.17, GREY_BEARD],
  BEARD_SPADE: BoxPart = [0.24, 0.21, 0.08, 0, 1.34, 0.18, GREY_BEARD]; // onto his chest, tapering to a point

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
      ...mirrored([0.025, 0.07, 0.05, 0.1475, 1.62, 0.005, SKIN]), // ears
      CROWN, // the cap's crown,
      [0.29, 0.03, 0.13, 0, 1.76, 0.205, PELLE_RED], // its peak,
      [0.27, 0.03, 0.04, 0, 1.745, 0.29, PELLE_RED], // and its lip, turned down, so the peak reads as curved
      [0.1, 0.05, 0.01, 0, 1.8, 0.15, SKROT_ORANGE], // the patch on the cap's front, in Skroten's orange,
      [0.06, 0.012, 0.005, 0, 1.802, 0.1575, INK], // a dark mark for the yard's name: a stand-in for a logo
      BEARD_JAW, // a stepped beard: the jaw, wider than his head,
      BEARD_SPADE, // a spade onto his chest,
      [0.18, 0.04, 0.04, 0, 1.565, 0.2, GREY_BEARD], // a moustache under the nose, on the beard's front: his mouth
      ...mirrored([0.025, 0.185, 0.09, 0.1475, 1.6375, 0.085, GREY_BEARD]), // sideburns from the cap into the jaw
    ],
  },
  face: { ...PLAT_PELLE.face, browW: 0.25 }, // bushier brows
};

// ---------- softer edges, per part ----------
type Taper = readonly [top: number, bottom: number];
const BEVEL_SHARE = 0.12,
  TOE_SHARE = 0.3, // a round steel toe
  BEVEL_MAX_M = 0.025,
  BEVEL_MIN_SIDE_M = 0.04;
const same = (a: BoxPart, b: BoxPart) => a.slice(0, 3).every((v, i) => v === b[i]) && a[6] === b[6];
// the leg's boxes are moved to each hip by the builder, so they're found by their size and colour
const TAPERS: [BoxPart, Taper][] = [
  [LEG, [1, 0.9]], // gentler than the cast's 0.8: he's stocky, and a wide boot under 0.8 makes a skittle
  ...UPPER_ARMS.map((p): [BoxPart, Taper] => [p, [1, 0.9]]),
  [CROWN, [0.88, 1]],
  [BEARD_JAW, [1, 0.85]],
  [BEARD_SPADE, [1, 0.55]],
];
const taperOf = (p: BoxPart) => TAPERS.find(([q]) => same(p, q))?.[1];
// the head, every hand-shade part (hands, thumb, nose, ears) and the boot: what the eye reads as blocky
function bevelOf(p: BoxPart): number {
  const thinnest = Math.min(p[0], p[1], p[2]);
  if (thinnest < BEVEL_MIN_SIDE_M && p[6] !== SKIN_SHADE) return 0;
  if (same(p, TOE)) return Math.min(thinnest * TOE_SHARE, BEVEL_MAX_M);
  if (same(p, HEAD) || same(p, SHAFT) || p[6] === SKIN_SHADE) return Math.min(thinnest * BEVEL_SHARE, BEVEL_MAX_M);
  return 0;
}

function detailedGeo(parts: BoxPart[]) {
  return mergeGeo(
    parts.map(p => {
      const [sx, sy, sz, x, y, z, colour] = p,
        r = bevelOf(p),
        g = r > 0 ? bevelledBox(sx, sy, sz, r, coveredFaces(p, parts)) : new THREE.BoxGeometry(sx, sy, sz),
        t = taperOf(p);
      if (t) {
        const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) * (pos.getY(i) > 0 ? t[0] : t[1]));
        g.computeVertexNormals();
      }
      return [g.translate(x, y, z), colour] as [THREE.BufferGeometry, string];
    }),
  );
}

/** The detailed Plåt-Pelle as one inked mesh, his grime painted in as the game's builder does it, facing +z. */
export function detailedPelle(): THREE.Group {
  const geo = detailedGeo(allParts(castParts(PELLE_DETAILED)));
  paintGrime(geo, PELLE_DETAILED.grime, PELLE_DETAILED.id.length);
  const mesh = new THREE.Mesh(geo, paintMat);
  mesh.castShadow = true;
  mesh.userData[INK_FLAG] = true;
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}
