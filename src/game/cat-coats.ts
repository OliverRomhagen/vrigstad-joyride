// The cats' shape and coats (#1151): a cat as boxes, and the coats the strays wear. Plain data, so the wiki builds the same
// cat as the game. The boxes come in groups (legs, body, head, tail) so a later PR can pose each group on its own.
import type { BoxPart } from './box-part';

/** The coats' ids, kebab-case; each names its coat's geometry in the cache. */
export const CatCoatId = {
  GINGER: 'ginger',
  BLACK: 'black',
  GREY: 'grey',
  WHITE: 'white',
  BROWN: 'brown',
  POINTED: 'pointed',
  TUXEDO: 'tuxedo',
  TABBY: 'tabby',
  CALICO: 'calico',
  TORTIE: 'tortie',
  BICOLOUR: 'bicolour',
} as const;
export type CatCoatId = (typeof CatCoatId)[keyof typeof CatCoatId];

/**
 * A coat: the colour of each part and the marks painted over them. A mark is a box that sits MARK_M proud of the face it
 * covers, listed with the group it moves with; a leg mark belongs to the leg whose x and z signs it shares.
 */
export interface CatCoat {
  id: CatCoatId;
  /** body and head */
  body: string;
  /** legs, when it has socks */
  legs: string;
  ears: readonly [left: string, right: string];
  eyes: readonly [left: string, right: string];
  /** the muzzle; the body's colour when left out */
  face?: string;
  /** a white chest, for the coats that have one */
  bib?: string;
  /** the tail's root and riser; the body's colour when left out */
  tail?: string;
  /** the tail's hook; the tail's colour when left out */
  tip?: string;
  nose?: string;
  marks: { legs?: readonly BoxPart[]; body?: readonly BoxPart[]; head?: readonly BoxPart[]; tail?: readonly BoxPart[] };
}

const MARK_M = 0.004; // a mark stands this far proud of the face it covers (m), so the two don't flicker
const PINK = '#d98a8a', // the nose and the inside of the ears
  PUPIL = '#141414', // as Bulten's eyes (yard-dog.ts)
  YELLOW_EYES = ['#c8d24a', '#c8d24a'] as const,
  AMBER_EYES = ['#e0a82e', '#e0a82e'] as const;

// where the marks go, as the faces they cover: the spine's top is at y 0.275, the body's sides at x ±0.11, the haunches'
// at ±0.12 between z 0.065 and 0.195, and the skull is 0.16 wide with its top at y 0.375
const SPINE_TOP = 0.275,
  BODY_SIDE = 0.11,
  HAUNCH_SIDE = 0.12,
  SKULL_HALF = 0.08,
  SKULL_TOP = 0.375;
/** a patch or stripe along the back, `l` long, centred at `z` */
const saddle = (l: number, z: number, c: string): BoxPart => [
  0.17 + 2 * MARK_M,
  0.04,
  l,
  0,
  SPINE_TOP - 0.02 + MARK_M,
  z,
  c,
];
/** one box that marks both sides of the body (or the haunches, `haunch`), `h` high at `y`, `l` long at `z` */
const band = (h: number, y: number, l: number, z: number, c: string, haunch = false): BoxPart => [
  2 * ((haunch ? HAUNCH_SIDE : BODY_SIDE) + MARK_M),
  h,
  l,
  0,
  y,
  z,
  c,
];
/** a patch on one side, left for `side` −1 and right for 1 */
const patch = (side: number, h: number, y: number, l: number, z: number, c: string, haunch = false): BoxPart => [
  0.03,
  h,
  l,
  side * ((haunch ? HAUNCH_SIDE : BODY_SIDE) + MARK_M - 0.015),
  y,
  z,
  c,
];
/** the half of the head on one side, over that eye */
const halfCap = (side: number, c: string): BoxPart => [
  SKULL_HALF + 2 * MARK_M,
  0.075,
  0.138,
  side * 0.04,
  SKULL_TOP + MARK_M - 0.0375,
  -0.24,
  c,
];
const fullCap = (c: string): BoxPart => [
  2 * (SKULL_HALF + MARK_M),
  0.04,
  0.138,
  0,
  SKULL_TOP + MARK_M - 0.02,
  -0.24,
  c,
];
const tailRing = (y: number, c: string): BoxPart => [0.045 + 2 * MARK_M, 0.02, 0.045 + 2 * MARK_M, 0, y, 0.29, c];

/** stripes around the body, one from the forehead back over the head (an M is too fine for boxes), rings on the tail */
const tabbyMarks = (c: string): CatCoat['marks'] => ({
  body: [
    ...[-0.12, -0.04, 0.05, 0.13].map(z => saddle(0.03, z, c)),
    // up over the ledge where the body's top meets its sides (y 0.255; the haunches' at 0.235), so each ring closes
    band(0.1, 0.209, 0.025, -0.12, c),
    band(0.1, 0.209, 0.025, -0.04, c),
    band(0.1, 0.209, 0.025, 0.05, c),
    band(0.11, 0.204, 0.025, 0.13, c, true),
  ],
  head: [[0.03, 0.03, 0.13 + 2 * MARK_M, 0, SKULL_TOP + MARK_M - 0.015, -0.24, c]],
  tail: [tailRing(0.29, c), tailRing(0.36, c)],
});

const GINGER = '#d9822b',
  BLACK = '#1e1e20',
  CREAM = '#f2ede4',
  RUST = '#a8552a';

/** The strays' coats: each cat gets one of them. */
export const CAT_COATS: readonly CatCoat[] = [
  {
    id: CatCoatId.GINGER,
    body: GINGER,
    legs: '#f0e0c8',
    ears: [GINGER, GINGER],
    eyes: YELLOW_EYES,
    marks: tabbyMarks('#a8561e'), // most ginger cats are striped
  },
  {
    id: CatCoatId.BLACK,
    body: BLACK,
    legs: BLACK,
    ears: [BLACK, BLACK],
    eyes: AMBER_EYES,
    nose: '#3a2e2e',
    marks: {},
  },
  { id: CatCoatId.GREY, body: '#7d7f84', legs: '#e8e4dc', ears: ['#7d7f84', '#7d7f84'], eyes: AMBER_EYES, marks: {} },
  // odd-eyed, as white cats often are
  {
    id: CatCoatId.WHITE,
    body: '#ece9e2',
    legs: '#ece9e2',
    ears: ['#ece9e2', '#ece9e2'],
    eyes: ['#5ab4e0', '#e0a82e'],
    marks: {},
  },
  {
    id: CatCoatId.BROWN,
    body: '#8a6a48',
    legs: '#3f3226',
    ears: ['#3f3226', '#3f3226'],
    eyes: YELLOW_EYES,
    face: '#3f3226',
    tip: '#3f3226',
    marks: {},
  },
  {
    // pale with dark points and blue eyes, like a Siamese
    id: CatCoatId.POINTED,
    body: '#cdb08a',
    legs: '#3f3226',
    ears: ['#3f3226', '#3f3226'],
    eyes: ['#5ab4e0', '#5ab4e0'],
    face: '#3f3226',
    tip: '#3f3226',
    marks: {},
  },
  {
    id: CatCoatId.TUXEDO,
    body: BLACK,
    legs: '#ece9e2',
    ears: [BLACK, BLACK],
    eyes: YELLOW_EYES,
    face: '#ece9e2',
    bib: '#ece9e2',
    nose: '#3a2e2e',
    marks: {},
  },
  {
    id: CatCoatId.TABBY,
    body: '#8c7a62',
    legs: '#8c7a62',
    ears: ['#8c7a62', '#8c7a62'],
    eyes: YELLOW_EYES,
    face: '#d8cbb4',
    tip: '#4a3e32',
    marks: tabbyMarks('#4a3e32'),
  },
  {
    id: CatCoatId.CALICO,
    body: CREAM,
    legs: CREAM,
    ears: [GINGER, BLACK],
    eyes: YELLOW_EYES,
    tail: GINGER,
    tip: BLACK,
    marks: {
      body: [
        saddle(0.16, -0.07, GINGER),
        saddle(0.12, 0.11, BLACK),
        patch(-1, 0.09, 0.18, 0.12, 0.13, GINGER, true),
        patch(1, 0.08, 0.19, 0.1, -0.12, BLACK),
      ],
      head: [halfCap(-1, GINGER)],
    },
  },
  {
    id: CatCoatId.TORTIE,
    body: '#2b2421',
    legs: '#2b2421',
    ears: ['#2b2421', RUST],
    eyes: ['#d08a2a', '#d08a2a'],
    tail: RUST,
    tip: '#2b2421',
    nose: '#7a4a3a',
    marks: {
      body: [
        saddle(0.07, -0.11, '#d4923a'),
        saddle(0.09, 0.04, RUST),
        saddle(0.05, 0.15, '#d4923a'),
        patch(-1, 0.07, 0.2, 0.09, -0.06, RUST),
        patch(1, 0.06, 0.17, 0.07, 0, '#d4923a'),
        patch(1, 0.07, 0.19, 0.08, 0.14, RUST, true),
      ],
      head: [halfCap(1, RUST)], // the split face
    },
  },
  {
    // black and white like a cow, with one sock that came back from the wash a different colour
    id: CatCoatId.BICOLOUR,
    body: CREAM,
    legs: CREAM,
    ears: [BLACK, BLACK],
    eyes: ['#8fc84a', '#8fc84a'],
    tail: BLACK,
    tip: CREAM,
    marks: {
      body: [saddle(0.2, 0.03, BLACK), band(0.1, 0.19, 0.12, 0, BLACK)],
      head: [fullCap(BLACK)],
      legs: [[0.045 + 2 * MARK_M, 0.05 + MARK_M, 0.05 + 2 * MARK_M, 0.065, 0.025 - MARK_M / 2, -0.14, BLACK]], // under the paw too
    },
  },
];

/** The cat's boxes by group, each group with its coat's marks: what a later PR poses. */
function catGroups(c: CatCoat) {
  const tail = c.tail ?? c.body;
  const ear = (side: number, colour: string): BoxPart[] => [
    [0.055, 0.04, 0.03, side * 0.05, 0.39, -0.225, colour], // base
    [0.025, 0.035, 0.02, side * 0.056, 0.4225, -0.225, colour], // tip, set out a little so the two flare into points
    [0.03, 0.028, 0.004, side * 0.05, 0.39, -0.2425, PINK], // inside
  ];
  const eye = (side: number, colour: string): BoxPart[] => [
    [0.035, 0.03, 0.012, side * 0.04, 0.335, -0.31, colour],
    [0.008, 0.026, 0.004, side * 0.04, 0.335, -0.317, PUPIL], // a slit
  ];
  return {
    // pivots at the top of each leg, (±0.065, 0.11, ∓0.14)
    legs: [
      [0.045, 0.11, 0.05, -0.065, 0.055, -0.14, c.legs], // front, short
      [0.045, 0.11, 0.05, 0.065, 0.055, -0.14, c.legs],
      [0.06, 0.11, 0.07, -0.065, 0.055, 0.14, c.legs], // hind, with thicker thighs
      [0.06, 0.11, 0.07, 0.065, 0.055, 0.14, c.legs],
      ...(c.marks.legs ?? []),
    ] as BoxPart[],
    // three boxes give a round cross-section, low and wide, heavier at the rear
    body: [
      [0.22, 0.15, 0.4, 0, 0.18, 0, c.body], // core
      [0.17, 0.19, 0.34, 0, 0.18, 0.01, c.body], // belly and spine, rounding the top and the bottom
      [0.24, 0.13, 0.13, 0, 0.17, 0.13, c.body], // haunches: a pear seen from behind
      ...(c.bib ? [[0.14, 0.09, 0.008, 0, 0.195, -0.2, c.bib] as BoxPart] : []),
      ...(c.marks.body ?? []),
    ] as BoxPart[],
    // pivots at (0, 0.27, −0.19)
    head: [
      [0.16, 0.13, 0.13, 0, 0.31, -0.24, c.body], // skull
      [0.2, 0.07, 0.1, 0, 0.283, -0.25, c.body], // cheeks, wider than the skull: a round tomcat face
      [0.08, 0.045, 0.03, 0, 0.275, -0.315, c.face ?? c.body], // muzzle
      [0.024, 0.016, 0.01, 0, 0.292, -0.333, c.nose ?? PINK],
      ...eye(-1, c.eyes[0]),
      ...eye(1, c.eyes[1]),
      ...ear(-1, c.ears[0]),
      ...ear(1, c.ears[1]),
      ...(c.marks.head ?? []),
    ] as BoxPart[],
    // a question mark, its hook in its own colour; pivots at (0, 0.235, 0.19)
    tail: [
      [0.045, 0.045, 0.1, 0, 0.235, 0.24, tail], // root, straight back from the rump
      [0.045, 0.2, 0.045, 0, 0.33, 0.29, tail], // riser
      [0.045, 0.045, 0.08, 0, 0.43, 0.265, c.tip ?? tail], // hook, bent forward over the back
      ...(c.marks.tail ?? []),
    ] as BoxPart[],
  };
}

/**
 * A cat in coat `c` as boxes for boxGeo, each [width, height, depth, x, y, z, colour] in metres: standing on y = 0, facing −z.
 */
export function catParts(c: CatCoat): BoxPart[] {
  const g = catGroups(c);
  return [...g.legs, ...g.body, ...g.head, ...g.tail];
}
