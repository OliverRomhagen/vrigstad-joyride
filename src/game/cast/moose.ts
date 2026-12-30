// The älg (#33), as drafted with the village's people (docs/plans/npc-drafts/animals-model.ts) and built by the game: the
// drafts' workbench takes its boxes from here, so the moose looks the same in both. A bull, as the range's moose target is
// shaped (src/game/sim/shooting-range.ts) but alive, a step darker: pale stockings, a bell under the throat, and lopsided
// palms, the left one smaller with a tine fewer; the ears, hooves and tail are from the art-director agent. Plain data:
// render/moose-mesh.ts draws it. Metres, feet at y = 0, the nose along +z, as the drafts draw them.
import { type BoxPart, TaperTo, withTaper } from '#game/box-part';
import { eyeGlint, INK, mirrored } from './body';

const BODY = '#806a55', // lifted off the draft's #4d3b2f: in the game's light it reached the ink
  DARK = '#574a40', // cooler than the coat, so the hump and head part from the body by hue too
  LEG = '#c8bfae',
  ANTLER = '#c9b48e';

/** An eye on the right side of its head, a centimetre-thick plate on it, half its depth out (cast/body.ts' faceParts). */
const MOOSE_EYE: BoxPart = [0.01, 0.06, 0.07, 0.195, 1.88, 1.45, INK];

// as drafted, nose at z 1.91 and tail at -1.16
const DRAFTED: BoxPart[] = [
  [0.75, 0.85, 1.9, 0, 1.45, -0.15, BODY],
  [0.7, 0.3, 0.7, 0, 1.95, 0.44, DARK], // the hump over the front legs, a centimetre behind the body's front
  [0.5, 0.55, 0.5, 0, 1.85, 0.95, DARK],
  [0.38, 0.4, 0.55, 0, 1.8, 1.38, BODY],
  [0.34, 0.34, 0.32, 0, 1.72, 1.75, DARK], // the overhanging nose
  [0.12, 0.28, 0.12, 0, 1.45, 1.25, DARK], // the bell under the throat
  ...mirrored(MOOSE_EYE), // on the sides of its head, as a moose's are
  ...mirrored(eyeGlint(MOOSE_EYE, TaperTo.X_PLUS)),
  ...mirrored([0.08, 0.18, 0.06, 0.2, 2.08, 1.2, BODY]),
  ...mirrored([0.35, 0.07, 0.08, 0.3, 2.12, 1.2, ANTLER]),
  ...mirrored([0.22, 0.13, 0.1, 0.3, 2.0, 1.06, DARK]), // ears, flared sideways under the palms: a face from the front and behind
  // the palms rest on their beams, thick enough to read from the side, where a 6 cm plate is one ink line
  [0.4, 0.14, 0.42, 0.62, 2.21, 1.15, ANTLER], // the right palm,
  [0.08, 0.14, 0.08, 0.82, 2.33, 1.3, ANTLER],
  [0.08, 0.14, 0.08, 0.82, 2.33, 1.12, ANTLER],
  [0.08, 0.14, 0.08, 0.78, 2.33, 0.96, ANTLER],
  [0.34, 0.12, 0.36, -0.59, 2.2, 1.17, ANTLER], // the left, smaller,
  [0.08, 0.12, 0.08, -0.76, 2.3, 1.28, ANTLER],
  [0.08, 0.12, 0.08, -0.76, 2.3, 1.08, ANTLER],
  ...mirrored([0.2, 0.5, 0.24, 0.24, 0.85, 0.5, BODY]),
  ...mirrored([0.2, 0.5, 0.24, 0.24, 0.85, -0.8, BODY]),
  ...mirrored([0.14, 0.62, 0.16, 0.24, 0.31, 0.5, LEG]), // pale stockings
  ...mirrored([0.14, 0.62, 0.16, 0.24, 0.31, -0.8, LEG]),
  ...mirrored([0.17, 0.1, 0.21, 0.24, 0.05, 0.52, DARK]), // hooves, so the stockings end and don't hover on the grass
  ...mirrored([0.17, 0.1, 0.21, 0.24, 0.05, -0.78, DARK]),
  [0.12, 0.16, 0.06, 0, 1.72, -1.13, DARK], // a stub tail: from behind a car, the rump reads as an animal, not a crate
];

/** Where the drafted bull's length has its middle, between tail and nose (m): MOOSE_PARTS are moved back by it. */
const MIDDLE_Z = 0.375;

/** The bull's boxes, nose along +z, its length centred on the origin, where the game's moose stands and is hit. */
export const MOOSE_PARTS: BoxPart[] = DRAFTED.map(([w, h, d, x, y, z, c, taper]) =>
  withTaper([w, h, d, x, y, z - MIDDLE_Z, c], taper),
);

/** How far the bull reaches ahead of and behind where it stands, nose and tail (m), before its size: where cars hit it. */
export const MOOSE_HALF_LENGTH_M = Math.max(...MOOSE_PARTS.map(([, , d, , , z]) => Math.abs(z) + d / 2));
