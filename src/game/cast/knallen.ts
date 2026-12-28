// Knallen, the pedlar on a round, and Dragen, his old bandmate, who walks it with him (docs/plans/npc-drafts/knallen.md),
// as the game builds them (#1520), and Dragen's night self, Draugr, who leaves the camp after dark and walks the woods
// alone. Moved in from the drafts (docs/plans/npc-drafts/people-model.ts), whose workbench takes them from here, with the
// parts its scenes of the two (the shop set out, the card game) still use. Plain data: render/cast-mesh.ts draws them.
// Metres, feet at y = 0, the face along +z, as the drafts draw them.
import { SKIN } from '#game/appearance-colours';
import { type BoxPart, withTaper } from '#game/box-part';
import { type CastBody, type CastPerson, INK, mirrored, SKIN_SHADE } from './body';

/** The three looks, by the drafts' names for them: an id's length seeds the grime, so the workbench must use these. */
export const KnallenCastId = { KNALLEN: 'knallen', DRAGEN: 'dragen', DRAUGR: 'draugr' } as const;
export type KnallenCastId = (typeof KnallenCastId)[keyof typeof KnallenCastId];

// the drafts' shared colours these two use, as the drafts write them
const WOOD = '#a8784a',
  STEEL = '#b8bcc0',
  VEST_LEATHER = '#4a3f38';

// ---------- Knallen: the pedlar on a round ----------
// A pedlar from Borås who lives like a luffare (docs/plans/npc-drafts/knallen.md): short and wide under a carrying
// frame with a bundle taller than his head, goods hanging off it, each with a white price tag. From the art-director
// agent's design. His colour is the bundle's ochre oilcloth: nobody else wears it. The tag's white is his mark, as gold
// is a legendary's, not his colour: every white is someone's already. Tags go on goods only, never on him: Plåt-Pelle
// already priced himself.
/** His colour, the bundle's ochre oilcloth, and his shirt's oatmeal, which the drafts' scenes of him use too. */
export const OCHRE = '#b47e2c',
  OATMEAL = '#cbbd9f'; // the shirt
/** The twine his bundle is tied with, and his boots' leather, for the drafts' scenes of him too. */
export const KNALLE_TWINE = '#cdb67a',
  KNALLE_BOOT = '#3b2a1e';
/** The waistcoat's tobacco, the price tags' white, the rag rug's green and the kettle's iron, for the drafts' scenes too. */
export const TOBACCO = '#6e5236',
  TAG = '#f6f3ea',
  RAG_RUG = '#6f8a7a',
  KETTLE = '#45484c';
const CORDUROY = '#4a4238',
  KNALLE_CAP = '#5c5248', // darker than the pensioner man's
  TIN = '#9aa0a4',
  JUNIPER = '#9a6a3a',
  KNALLE_GREY = '#8a7f70'; // his hair and beard: a brown grey, dark enough to read against the shirt
// a white card tag facing back (on the bundle's back) or out to a side (on its sides)
const tagBack = (x: number, y: number, z: number, w = 0.07, h = 0.09): BoxPart => [w, h, 0.01, x, y, z, TAG];
const tagSide = (x: number, y: number, z: number): BoxPart => [0.01, 0.09, 0.07, x, y, z, TAG];
// The bundle on its frame, with what hangs off it. The rug rolled across the top, wider than his shoulders, makes his
// outline a T from behind, and its tag, the biggest, swings at the middle of his back where the chase camera sees it.
export const PACK_FRAME: BoxPart[] = [
  ...mirrored([0.05, 1.2, 0.05, 0.2, 1.45, -0.22, WOOD]), // the frame's uprights
  [0.5, 0.05, 0.3, 0, 1.0, -0.4, WOOD], // its shelf
  [0.56, 1.0, 0.42, 0, 1.53, -0.45, OCHRE], // the bundle in oilcloth,
  [0.58, 0.04, 0.44, 0, 1.3, -0.45, KNALLE_TWINE], // tied with twine
  [0.58, 0.04, 0.44, 0, 1.8, -0.45, KNALLE_TWINE],
];
export const PACK_STRAPS: BoxPart[] = [
  ...mirrored([0.06, 0.1, 0.36, 0.12, 1.33, -0.04, VEST_LEATHER]), // the straps over his shoulders,
  ...mirrored([0.06, 0.3, 0.012, 0.12, 1.15, 0.166, VEST_LEATHER]), // and down his front
];
export const PACK_RUG: BoxPart[] = [
  [0.7, 0.16, 0.16, 0, 2.11, -0.45, RAG_RUG], // the rag rug rolled across the top,
  ...mirrored([0.04, 0.165, 0.165, 0.24, 2.11, -0.45, OATMEAL]), // its stripes
  tagBack(0, 1.93, -0.67, 0.12, 0.16), // its tag, the biggest
];
// the bullfinch's nest in the rug's fold, at y = 0, for the rug or the bundle to lift
export const NEST: BoxPart[] = [
  [0.12, 0.03, 0.12, 0.18, 0.015, -0.45, '#8a6e4b'], // the nest, and the bird on it,
  [0.07, 0.06, 0.09, 0.18, 0.06, -0.45, '#8a8a8e'], // grey,
  [0.06, 0.05, 0.01, 0.18, 0.05, -0.4, '#d9603b'], // the cock's red breast,
  [0.05, 0.05, 0.05, 0.18, 0.1, -0.41, '#1f1f1f'], // a black cap
  [0.02, 0.06, 0.03, 0.18, 0.05, -0.505, '#1f1f1f'], // and tail
];
export const lifted = (parts: BoxPart[], dx: number, dy: number, dz: number) =>
  parts.map((q): BoxPart => withTaper([q[0], q[1], q[2], q[3] + dx, q[4] + dy, q[5] + dz, q[6]], q[7]));
export const PACK_BELL: BoxPart[] = [
  [0.02, 0.04, 0.02, -0.33, 2.04, -0.45, TIN], // the tin cowbell, off the rug's end
  [0.07, 0.09, 0.06, -0.33, 1.98, -0.45, TIN],
];
// the kerosene lamp off the pack's back, for sale like the rest by day; at night it's his lantern (KNALLEN_LANTERN)
const PACK_LAMP: BoxPart[] = [
  [0.015, 0.08, 0.015, 0.12, 1.04, -0.68, KETTLE],
  [0.1, 0.14, 0.1, 0.12, 0.93, -0.68, '#e6c66a'],
  tagBack(0.12, 0.8, -0.7),
];
export const PACK_GOODS: BoxPart[] = [
  [0.16, 0.14, 0.16, 0.36, 1.255, -0.45, KETTLE], // the kettle on his left, its lid 5 mm over the twine,
  [0.1, 0.04, 0.04, 0.46, 1.24, -0.45, KETTLE], // its spout
  tagSide(0.445, 1.12, -0.45),
  [0.1, 0.18, 0.12, -0.36, 1.1, -0.42, KNALLE_BOOT], // a pair of boots by their laces, on his right
  [0.1, 0.18, 0.12, -0.36, 1.06, -0.54, KNALLE_BOOT],
  tagSide(-0.415, 0.94, -0.48),
  ...PACK_LAMP,
];
export const NEST_ON_RUG = lifted(NEST, 0, 2.19, 0);
const KNALLE_PACK: BoxPart[] = [
  ...PACK_FRAME,
  ...PACK_STRAPS,
  ...PACK_RUG,
  ...NEST_ON_RUG,
  ...PACK_BELL,
  ...PACK_GOODS,
];
// The knallekäpp: crooked juniper, taller than he is, forked at the top round an old glass fishing float, like a
// crystal ball: the village half believes he's a klok gubbe, the wise man who knows a little svartkonst, and the staff
// is the one hint of it (no robe, no pointed hat: the cap and the pack keep him a pedlar). Neither Smedjan's iron and
// ash nor Jaktlaget's green and orange: his own ochre wound on as the grip, and one tag, the only thing of his that
// isn't for sale ("inte till salu").
const FLOAT_GLASS = '#a9d6c8';
export const knallekapp = (x: number, y0: number, z: number): BoxPart[] => [
  [0.045, 1.9, 0.045, x, y0 + 0.95, z, JUNIPER], // the shaft, 1.9 m,
  [0.07, 0.06, 0.07, x + 0.02, y0 + 1.6, z, JUNIPER], // a knot,
  ...[-1, 1].map((sd): BoxPart => [0.03, 0.14, 0.03, x + sd * 0.07, y0 + 1.95, z, JUNIPER]), // the fork,
  [0.17, 0.03, 0.045, x, y0 + 1.88, z, JUNIPER],
  [0.12, 0.12, 0.12, x, y0 + 1.97, z, FLOAT_GLASS], // the glass float in it,
  [0.13, 0.015, 0.13, x, y0 + 1.97, z, KNALLE_TWINE], // in its old net of twine
  [0.055, 0.2, 0.055, x, y0 + 0.95, z, OCHRE], // the grip,
  [0.05, 0.055, 0.05, x, y0 + 0.0225, z, STEEL], // a steel ferrule, 5 mm past the shaft's foot
  tagBack(x, y0 + 0.79, z + 0.03),
];
// Planted in his right hand as he walks: the arm down and a little forward to the grip.
export const KNALLEN_AT_REST: BoxPart[] = [
  [0.12, 0.3, 0.14, -0.31, 1.12, 0.02, OATMEAL],
  [0.11, 0.11, 0.2, -0.34, 0.97, 0.1, OATMEAL],
  [0.1, 0.1, 0.11, -0.36, 0.97, 0.18, SKIN],
  ...knallekapp(-0.36, 0, 0.18),
];
// Armed, raised upright before him in both hands, the float high over his head: the right hand on the grip, the left
// across his waist on the shaft below it, clear of his beard.
const KNALLEN_ARMED: BoxPart[] = [
  [0.12, 0.2, 0.14, -0.31, 1.2, 0.02, OATMEAL],
  [0.1, 0.1, 0.26, -0.28, 1.3, 0.17, OATMEAL],
  [0.1, 0.1, 0.11, -0.24, 1.33, 0.3, SKIN],
  ...knallekapp(-0.24, 0.45, 0.3),
  [0.12, 0.3, 0.14, 0.31, 1.13, 0.02, OATMEAL], // the left arm, which hangs at rest,
  [0.1, 0.1, 0.22, 0.29, 1.03, 0.15, OATMEAL], // the elbow forward,
  [0.46, 0.09, 0.1, 0.05, 1.02, 0.27, OATMEAL], // the forearm across his waist
  [0.1, 0.1, 0.11, -0.18, 1.02, 0.3, SKIN],
];
// his left arm, down at rest; armed, it holds the staff too
export const KNALLEN_LEFT_ARM: BoxPart[] = [
  [0.12, 0.46, 0.14, 0.31, 1.04, 0, OATMEAL],
  [0.1, 0.1, 0.11, 0.31, 0.77, 0.01, SKIN],
];

// ---------- Dragen: Knallen's old bandmate ----------
// The guitarist of the sleaze band the two of them had in Borås in the 80s, who still walks the round with Knallen and
// plays at the stops while Knallen sells: the music draws the crowd. A goblin of a man, 1.4 m: a big head with big ears
// and a big nose, arms that reach his knees, pointed boots, and a guitar on his back taller than he is, which is the
// joke. The long stringy hair of those days is still dyed black, but he's stopped keeping up: grey grows through it in
// streaks. His colour is the guitar's burgundy, on his scarf too: nobody else wears it. Draugr, his night self, is from
// the art-director agent.
/** Dragen's and Draugr's colour: his guitar and scarf, and the scarf Draugr's disguise gives him away by. */
export const BURGUNDY = '#8e3b5a';
/** His band shirt, washed to grey, for the drafts' scenes of him too. */
export const DRAGEN_SHIRT = '#45474d';
const DRAGEN_JEANS = '#3a3d44', // black jeans, lifted off the ink like every dark cloth
  DRAGEN_BOOT = '#4a3a30',
  DRAGEN_BLACK = '#36343a', // dyed black, lifted off the ink
  DRAGEN_GREY = '#9a958c'; // what grows through it
const DRAGEN_HAIR: BoxPart[] = [
  [0.31, 0.05, 0.29, 0, 1.385, 0.05, DRAGEN_BLACK], // a thin top, parted in the middle,
  ...mirrored([0.12, 0.04, 0.28, 0.085, 1.415, 0.05, DRAGEN_BLACK]),
  ...[-0.09, -0.02, 0.06].map(
    (x, i): BoxPart => [0.05, 0.05 + i * 0.01, 0.02, x, 1.335 - i * 0.005, 0.2, i === 1 ? DRAGEN_GREY : DRAGEN_BLACK],
  ), // a ragged fringe, above his eyes,
  ...[-0.125, -0.06, 0, 0.06, 0.125].map(
    // the outer two 5 mm past his head's sides, never flush with them
    (x, i): BoxPart => [
      0.06,
      0.38 + (i % 3) * 0.06,
      0.05,
      x,
      1.16 - (i % 3) * 0.03,
      -0.11,
      i % 2 ? DRAGEN_GREY : DRAGEN_BLACK,
    ],
  ), // in strands down his back,
  ...[-1, 1].flatMap((sd): BoxPart[] => [
    [0.05, 0.36, 0.09, sd * 0.17, 1.2, -0.03, DRAGEN_BLACK], // and down each side, the ears poking out between, its back 5 mm past his shoulders' rather than flush with it,
    [0.05, 0.44, 0.05, sd * 0.17, 1.13, 0.12, sd > 0 ? DRAGEN_GREY : DRAGEN_BLACK],
  ]),
];
// the guitar on his back, its headstock over his head, on a strap across his chest in steps
export const DRAGEN_GUITAR: BoxPart[] = [
  [0.42, 0.26, 0.08, 0.03, 0.6, -0.16, BURGUNDY], // the body, wide at the bottom,
  [0.32, 0.2, 0.08, 0.03, 0.82, -0.16, BURGUNDY], // narrower at the top,
  [0.16, 0.1, 0.086, 0.07, 0.64, -0.16, '#2b2c2e'], // its pickguard, 3 mm proud: less flickers into the body far off
  [0.06, 0.6, 0.04, 0.03, 1.22, -0.16, '#6b4a30'], // the neck,
  [0.08, 0.14, 0.04, 0.03, 1.59, -0.16, BURGUNDY], // the headstock
];
export const DRAGEN_STRAP: BoxPart[] = [0, 1, 2, 3, 4].map(
  (i): BoxPart => [0.07, 0.09, 0.012, 0.14 - i * 0.07, 0.98 - i * 0.08, 0.126, '#2b2c2e'],
);
export const DRAGEN_ARMS: BoxPart[] = [
  ...mirrored([0.08, 0.48, 0.09, 0.2, 0.78, 0.04, DRAGEN_SHIRT]), // arms to his knees,
  ...mirrored([0.09, 0.09, 0.09, 0.2, 0.5, 0.05, SKIN]),
];

// ---------- the people ----------
// Knallen, 1.64 m to his cap and 2.19 m to the rug on his pack: a short, wide man under a walking pile of goods.
const KNALLEN_HEAD: BoxPart = [0.27, 0.27, 0.26, 0, 1.46, 0, SKIN]; // a little big for him
const KNALLEN_BODY: CastBody = {
  hipY: 0.72,
  legX: 0.13,
  leg: [
    [0.21, 0.6, 0.23, 0, -0.3, 0, CORDUROY],
    [0.23, 0.12, 0.3, 0, -0.66, 0.04, KNALLE_BOOT],
  ],
  body: [
    [0.5, 0.12, 0.33, 0, 0.74, 0, CORDUROY], // 5 mm proud of the coat's front and back, not flush with them
    [0.54, 0.5, 0.32, 0, 1.04, 0, TOBACCO], // the waistcoat,
    [0.54, 0.025, 0.01, 0, 0.95, 0.165, OCHRE], // a windowpane check on its front, lines and not the police's squares
    [0.54, 0.025, 0.01, 0, 1.13, 0.165, OCHRE],
    ...mirrored([0.025, 0.5, 0.01, 0.2, 1.04, 0.165, OCHRE]),
    [0.14, 0.12, 0.012, 0, 1.225, 0.166, OATMEAL], // the shirt at his neck, its foot 5 mm over the beard's
    [0.56, 0.12, 0.3, 0, 1.3, 0, OATMEAL],
    ...KNALLEN_LEFT_ARM,
    ...KNALLEN_AT_REST,
    KNALLEN_HEAD,
    [0.3, 0.12, 0.06, 0, 1.48, -0.12, KNALLE_GREY], // grey hair sticking out under the cap,
    ...mirrored([0.03, 0.12, 0.12, 0.14, 1.48, -0.03, KNALLE_GREY]),
    [0.25, 0.14, 0.05, 0, 1.36, 0.16, KNALLE_GREY], // a scruffy beard over the waistcoat,
    [0.14, 0.14, 0.05, 0.02, 1.23, 0.16, KNALLE_GREY], // to a crooked point
    [0.18, 0.035, 0.02, 0, 1.43, 0.19, KNALLE_GREY], // and a moustache that's his mouth
    [0.29, 0.06, 0.29, 0, 1.62, 0, KNALLE_CAP], // the flat cap,
    [0.24, 0.025, 0.1, 0, 1.6, 0.17, KNALLE_CAP],
    [0.015, 0.015, 0.12, -0.145, 1.5, -0.02, '#c8553a'], // a pencil behind his ear
    ...KNALLE_PACK,
  ],
};
// armed, both arms go to the staff raised before him: his arms at rest are swapped for KNALLEN_ARMED
const KNALLEN_ARMS_AT_REST = new Set<BoxPart>([...KNALLEN_AT_REST, ...KNALLEN_LEFT_ARM]);

/** Knallen, walking with his staff planted, or `armed` with it raised upright before him in both hands. */
export function knallen(armed = false): CastPerson {
  return {
    id: KnallenCastId.KNALLEN,
    body: armed
      ? { ...KNALLEN_BODY, body: [...KNALLEN_BODY.body.filter(p => !KNALLEN_ARMS_AT_REST.has(p)), ...KNALLEN_ARMED] }
      : KNALLEN_BODY,
    head: KNALLEN_HEAD,
    face: { brow: KNALLE_GREY, browH: 0.045, browW: 0.28, browDy: 0.01, smile: false }, // bushy brows, raised: always halfway through a sales pitch; the moustache is his mouth
    grime: { mudM: 0.3, mud: 0.45, wear: 0.14 }, // every road from Borås, on foot
  };
}

// Dragen's legs, which Draugr keeps: skinny black jeans, worn boots, pointed, a chain round each heel
const DRAGEN_LEGS: Pick<CastBody, 'hipY' | 'legX' | 'leg'> = {
  hipY: 0.55,
  legX: 0.08,
  leg: [
    [0.12, 0.45, 0.14, 0, -0.225, 0, DRAGEN_JEANS], // skinny black jeans,
    [0.16, 0.11, 0.26, 0, -0.495, 0.05, DRAGEN_BOOT], // worn boots,
    [0.1, 0.06, 0.1, 0, -0.52, 0.22, DRAGEN_BOOT], // pointed
    [0.162, 0.03, 0.06, 0, -0.46, -0.06, '#9aa0a4'], // a chain round each heel
  ],
};
// from the hips to the band shirt's print: the same man by day and by night
const DRAGEN_WAIST: BoxPart[] = [
  [0.28, 0.1, 0.18, 0, 0.57, 0, DRAGEN_JEANS],
  [0.31, 0.05, 0.21, 0, 0.62, 0, '#2b2722'], // a studded belt, 5 mm past the shirt's sides, not flush with them
  ...[-0.09, 0, 0.09].map((x): BoxPart => [0.025, 0.025, 0.01, x, 0.62, 0.11, '#9aa0a4']), // studs on the belt's front, not in it
  [0.3, 0.38, 0.2, 0, 0.83, 0.02, DRAGEN_SHIRT], // the band shirt,
  [0.12, 0.1, 0.01, 0, 0.85, 0.121, '#7a7c80'], // its print, washed out
];

// Dragen, 1.4 m to his hair and 1.66 m to his guitar's headstock: a goblin beside Knallen, hunched a little forward.
const DRAGEN_HEAD: BoxPart = [0.3, 0.3, 0.28, 0, 1.22, 0.05, SKIN]; // big for him
/** Dragen by day, the guitar on his back, grinning: he has a story about that. */
export const DRAGEN: CastPerson = {
  id: KnallenCastId.DRAGEN,
  body: {
    ...DRAGEN_LEGS,
    body: [
      ...DRAGEN_WAIST,
      [0.34, 0.1, 0.22, 0, 1.0, 0.04, DRAGEN_SHIRT],
      ...DRAGEN_GUITAR,
      ...DRAGEN_STRAP,
      ...DRAGEN_ARMS,
      [0.28, 0.06, 0.2, 0, 1.06, 0.06, BURGUNDY], // a scarf round his neck,
      [0.06, 0.18, 0.02, 0.07, 0.95, 0.17, BURGUNDY], // its end hanging
      DRAGEN_HEAD,
      ...mirrored([0.08, 0.1, 0.03, 0.19, 1.25, 0.02, SKIN]), // big ears,
      ...mirrored([0.04, 0.05, 0.03, 0.235, 1.31, 0.02, SKIN]), // to a point
      [0.07, 0.08, 0.08, 0, 1.2, 0.22, SKIN_SHADE], // a big nose
      ...DRAGEN_HAIR,
    ],
  },
  head: DRAGEN_HEAD,
  // a wide grin, one brow cocked; the big nose is in his body
  face: {
    brow: DRAGEN_BLACK,
    browH: 0.03,
    browCock: 0.02,
    eyeH: 0.6,
    nose: false,
    mouth: [0.42, 0.06, 0.02],
    teeth: true,
  },
  grime: { mudM: 0.25, mud: 0.35, wear: 0.15 }, // the same roads, in boots made for a stage
};

// ---------- Draugr: Dragen after dark ----------
// The same man gone dark, from the art-director agent's design: when the sun is down he leaves Knallen's camp and walks
// the woods alone, and the village calls him Draugr, the dead who walk at night. What stays tells you it's him: his
// outline, 1.4 m with the big ears and nose and the pointed boots, the burgundy guitar and scarf nobody else wears, the
// studded belt, the heel chains and the band shirt. What changes: hunched further, head and shoulders 5 cm forward and
// down, arms 8 cm longer so his hands hang at his knees; the grin gone; a cold grey-green pallor apart from the lamps'
// warm light; his grey streaks gone frost white; and the guitar slung upside down on a slack strap, its body a hump
// between his shoulders and its headstock scraping the ground behind his heels. His eyes are two pale lichen-green
// plates that read in moonlight with no glow of their own. The burgundy stays as it is: darker, it would fall under the
// cast's dark floor (body.ts) and be lifted back, muddied.
const DRAUGR_PALE = '#b8b89c',
  DRAUGR_PALE_SHADE = '#9d9d82', // his hands and nose, a shade darker, as body.ts shades only the two skins it knows
  DRAUGR_FROST = '#d9dde0', // what was grey in his hair
  DRAUGR_EYE = '#eef6cc'; // light enough to stand off his pale face in the moon, worn by his grime as it is
const HUNCH_FORWARD_M = 0.05,
  HUNCH_DOWN_M = 0.05,
  SIDE_STRAND_LONGER_M = 0.08; // the strands down each side of his face hang longer

/** Dragen's hair as Draugr wears it: hunched with his head, the grey gone frost, the strands by his face longer and the
 * fringe a longer one of his own. */
const DRAUGR_HAIR: BoxPart[] = DRAGEN_HAIR.flatMap(([w, h, d, x, y, z, c, taper]): BoxPart[] => {
  if (z === 0.2) return []; // the day fringe: Draugr's hangs between his eyes, below
  const side = Math.abs(Math.abs(x) - 0.17) < 1e-6,
    hh = side ? h + SIDE_STRAND_LONGER_M : h,
    yy = side ? y - SIDE_STRAND_LONGER_M / 2 : y;
  return [
    withTaper([w, hh, d, x, yy - HUNCH_DOWN_M, z + HUNCH_FORWARD_M, c === DRAGEN_GREY ? DRAUGR_FROST : c], taper),
  ];
});

const DRAUGR_HEAD: BoxPart = [0.3, 0.3, 0.28, 0, 1.17, 0.1, DRAUGR_PALE]; // hunched forward and down
/** Dragen's night self: hunched, pale, the guitar dragged behind him upside down. */
export const DRAUGR: CastPerson = {
  id: KnallenCastId.DRAUGR,
  body: {
    ...DRAGEN_LEGS,
    body: [
      ...DRAGEN_WAIST,
      [0.42, 0.26, 0.08, 0.03, 1.1, -0.16, BURGUNDY], // the guitar upside down, its body the hump,
      [0.32, 0.2, 0.08, 0.03, 0.87, -0.16, BURGUNDY],
      [0.16, 0.1, 0.086, 0.07, 1.06, -0.16, '#2b2c2e'], // its pickguard,
      [0.06, 0.6, 0.04, 0.03, 0.47, -0.16, '#6b4a30'], // the neck down his back,
      [0.08, 0.14, 0.04, 0.03, 0.1, -0.16, BURGUNDY], // the headstock scraping the ground
      ...DRAGEN_STRAP,
      [0.34, 0.1, 0.22, 0, 0.98, 0.07, DRAGEN_SHIRT], // shoulders, forward
      ...mirrored([0.08, 0.56, 0.09, 0.2, 0.72, 0.07, DRAGEN_SHIRT]), // longer arms,
      ...mirrored([0.09, 0.09, 0.09, 0.2, 0.4, 0.08, DRAUGR_PALE_SHADE]), // the hands at his knees
      [0.28, 0.06, 0.2, 0, 1.03, 0.09, BURGUNDY], // the scarf, slack,
      [0.06, 0.3, 0.02, 0.07, 0.86, 0.2, BURGUNDY], // its end hanging longer
      DRAUGR_HEAD,
      ...mirrored([0.08, 0.1, 0.03, 0.19, 1.2, 0.07, DRAUGR_PALE]), // the ears,
      ...mirrored([0.04, 0.05, 0.03, 0.235, 1.26, 0.07, DRAUGR_PALE]),
      [0.07, 0.08, 0.08, 0, 1.15, 0.27, DRAUGR_PALE_SHADE], // the nose
      ...mirrored([0.06, 0.035, 0.01, 0.065, 1.195, 0.245, DRAUGR_EYE]), // eyes that catch the moon, where the face kit puts eyes,
      ...mirrored([0.02, 0.03, 0.005, 0.065, 1.195, 0.252, INK]), // with pin pupils
      ...[-0.13, 0, 0.13].map(
        (x, i): BoxPart => [0.05, 0.12, 0.02, x, 1.24, 0.25, i === 1 ? DRAUGR_FROST : DRAGEN_BLACK],
      ), // a fringe the eyes look through
      ...DRAUGR_HAIR,
    ],
  },
  head: DRAUGR_HEAD,
  // the kit's eyes and nose are in his body; low heavy brows and a thin flat mouth, no grin
  face: {
    brow: DRAGEN_BLACK,
    browH: 0.04,
    browDy: -0.02,
    eyes: false,
    nose: false,
    mouth: [0.3, 0.03, 0],
    smile: false,
  },
  grime: { mudM: 0.35, mud: 0.5, wear: 0.25 }, // the forest floor, higher up
};

// ---------- Knallen's lantern, after dark ----------
// The kerosene lamp off the back of his pack, lit and in his left hand at night: the warm light that makes his camp the
// one safe place in the woods (knallen-round.ts's LANTERN_SAFE_M), which Draugr won't come into. Tin, as the bell is, a
// wire handle in his hand and the glass between a cap and a foot; render/knallen-meshes.ts draws the glass lit.
const LANTERN_TIN = '#7d8388';
/** The lantern's tin, hanging from his left hand (KNALLEN_LEFT_ARM's), in his own space. */
export const KNALLEN_LANTERN: BoxPart[] = [
  [0.015, 0.06, 0.015, 0.31, 0.72, 0.03, LANTERN_TIN], // the wire handle, in his fist
  [0.13, 0.03, 0.13, 0.31, 0.675, 0.03, LANTERN_TIN], // the cap,
  [0.06, 0.03, 0.06, 0.31, 0.7, 0.03, LANTERN_TIN], // its chimney
  [0.14, 0.03, 0.14, 0.31, 0.535, 0.03, LANTERN_TIN], // and the foot, with the fuel in it
  ...[-1, 1].flatMap((sx): BoxPart[] =>
    [-1, 1].map((sz): BoxPart => [0.012, 0.12, 0.012, 0.31 + sx * 0.055, 0.6, 0.03 + sz * 0.055, LANTERN_TIN]),
  ), // four posts round the glass
];
/** The lantern's glass, between the cap and the foot: lit, its colour is the flame's through it. */
export const KNALLEN_LANTERN_GLASS: BoxPart = [0.1, 0.11, 0.1, 0.31, 0.605, 0.03, '#ffcf7a'];

// ---------- at the camp ----------
// Where a luffare sits the night: just inside the trees with his back to the woods and the village before him, a fire
// in a ring of stones between, his crate to sit on and Dragen's chopping block beside it. After dark the block stands
// empty, since Dragen is out as Draugr, and Knallen sits alone with the lantern lit at his feet. The two seats and the
// pack laid down are the drafts' "At cards" (docs/plans/npc-drafts/knallen.md).
const WOOD_DARK = '#7a4a2a',
  STONE = '#8c8a84',
  CHARRED = '#3b2c22',
  ASH = '#6a645c';

/** `person` sat with their hips at `seatY`: the body lowered, `away` taken off and `arms` put on, the thighs forward
 * and the shins down to the ground, in the trousers' and the boots' colours (`leg`'s first and second boxes). */
export function seated(person: CastPerson, seatY: number, away: readonly BoxPart[], arms: BoxPart[]): CastPerson {
  const b = person.body,
    dy = seatY - b.hipY,
    [trousers, boot] = b.leg,
    legs = (
      [
        [trousers[0], 0.18, 0.46, b.legX, seatY, 0.2, trousers[6]], // the thighs, forward,
        [trousers[0], seatY, trousers[2], b.legX, seatY / 2, 0.42, trousers[6]], // the shins, down
        [boot[0], boot[1], boot[2], b.legX, boot[1] / 2, 0.46, boot[6]], // the boots
      ] satisfies BoxPart[]
    ).flatMap(mirrored);
  return {
    ...person,
    head: lifted([person.head], 0, dy, 0)[0],
    body: { ...b, leg: [], body: [...lifted([...b.body.filter(p => !away.includes(p)), ...arms], 0, dy, 0), ...legs] },
  };
}

// their arms sat down: forearms forward along their thighs, the hands over their knees
const KNALLEN_SAT_ARMS: BoxPart[] = [
  ...mirrored([0.12, 0.26, 0.14, 0.31, 1.14, 0.02, OATMEAL]),
  ...mirrored([0.11, 0.11, 0.3, 0.29, 1.02, 0.2, OATMEAL]),
  ...mirrored([0.1, 0.1, 0.11, 0.24, 1.02, 0.38, SKIN]),
];
const DRAGEN_SAT_ARMS: BoxPart[] = [
  ...mirrored([0.08, 0.24, 0.09, 0.2, 0.9, 0.04, DRAGEN_SHIRT]),
  ...mirrored([0.08, 0.08, 0.3, 0.19, 0.8, 0.2, DRAGEN_SHIRT]),
  ...mirrored([0.09, 0.09, 0.09, 0.17, 0.8, 0.36, SKIN]),
];

/** Knallen sat on his crate at the camp: the pack set down behind him, its lamp taken off it, and the staff stood at
 * his right. At night the lantern stands lit at his left (render/knallen-meshes.ts puts KNALLEN_LANTERN there). */
export function knallenAtCamp(): CastPerson {
  const sat = seated(knallen(), 0.34, [...KNALLE_PACK, ...KNALLEN_LEFT_ARM, ...KNALLEN_AT_REST], KNALLEN_SAT_ARMS),
    pack = [
      ...PACK_FRAME,
      ...PACK_RUG,
      ...NEST_ON_RUG,
      ...PACK_BELL,
      ...PACK_GOODS.filter(p => !PACK_LAMP.includes(p)),
    ];
  return {
    ...sat,
    body: { ...sat.body, body: [...sat.body.body, ...lifted(pack, 0, -0.85, -0.2), ...knallekapp(-0.42, 0, -0.1)] },
  };
}
/** Where the lantern stands at his feet as he sits, in his own space: KNALLEN_LANTERN moved from his hand to the ground. */
export const LANTERN_ON_GROUND = { x: 0.22, y: -0.52, z: 0.14 } as const;

/** Dragen sat on his chopping block, the guitar off his back and stood at his left. */
export const DRAGEN_AT_CAMP_SAT: CastPerson = (() => {
  const sat = seated(DRAGEN, 0.28, [...DRAGEN_GUITAR, ...DRAGEN_STRAP, ...DRAGEN_ARMS], DRAGEN_SAT_ARMS);
  return { ...sat, body: { ...sat.body, body: [...sat.body.body, ...lifted(DRAGEN_GUITAR, 0.38, -0.47, 0.22)] } };
})();

/** Knallen's crate and Dragen's chopping block, each with its middle on the ground at the seat's spot. */
export const KNALLEN_CRATE: BoxPart[] = [
  [0.34, 0.3, 0.3, 0, 0.15, 0, WOOD_DARK],
  [0.36, 0.03, 0.32, 0, 0.22, 0, WOOD], // a slat round it
];
export const DRAGEN_BLOCK: BoxPart[] = [
  [0.22, 0.26, 0.22, 0, 0.13, 0, WOOD],
  [0.18, 0.005, 0.18, 0, 0.262, 0, '#c99a66'], // its cut top, paler
];
/** The fireplace, its middle on the ground: a ring of stones, the ash and two logs across, charred. */
export const FIREPLACE: BoxPart[] = [
  ...Array.from({ length: 9 }, (_, i): BoxPart => {
    const a = (i / 9) * Math.PI * 2;
    return [0.13, 0.08 + (i % 3) * 0.02, 0.11, Math.sin(a) * 0.34, 0.045, Math.cos(a) * 0.34, STONE];
  }),
  [0.46, 0.02, 0.46, 0, 0.01, 0, ASH],
  [0.5, 0.07, 0.07, 0, 0.055, 0.02, CHARRED],
  [0.07, 0.07, 0.48, 0.02, 0.11, 0, CHARRED],
];
/** The fire in it, lit at night: embers glowing and two tongues of flame (render/knallen-meshes.ts draws them lit). */
export const FIRE_FLAMES: BoxPart[] = [
  [0.26, 0.03, 0.26, 0, 0.035, 0, '#ff6a24'], // the embers,
  [0.15, 0.24, 0.13, -0.02, 0.24, 0, '#ff8a30'], // a flame,
  [0.08, 0.34, 0.08, 0.04, 0.29, 0.03, '#ffcf6a'], // and its yellow heart
];
