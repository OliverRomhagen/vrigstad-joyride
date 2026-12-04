// Drafts of the village's people, to look at beside today's before any of it goes into the game. Three ways to refine
// the box person that personParts (src/game/render/models.ts) builds, each drawn as the same four kinds of villager,
// the classes the style discussion proposes (docs/plans/style-and-tone.md): a jägare, an EPA-raggare, a raggare and a
// Jönköpingsbo. Nothing here is decided. The face looks along +z; metres, feet at y = 0.
import * as THREE from 'three';
import type { BoxPart } from '../../../src/game/box-part';
import { boxGeo, mergeGeo, paintMat, personParts, SKIN } from '../../../src/game/render/models';

/** One kind of villager, with the colours each variant dresses them in. */
interface Villager {
  name: string;
  jacket: string;
  shirt: string;
  pants: string;
  shoes: string;
  hair: string;
}

export const Kind = { JAGARE: 'jagare', EPA: 'epa', RAGGARE: 'raggare', JKPG: 'jkpg' } as const;
type Kind = (typeof Kind)[keyof typeof Kind];

const VILLAGERS: Record<Kind, Villager> = {
  [Kind.JAGARE]: {
    name: 'Jägare',
    jacket: '#4f5d3a',
    shirt: '#8a6e4b',
    pants: '#5a5345',
    shoes: '#3b2a1e',
    hair: '#8b8378',
  },
  [Kind.EPA]: {
    name: 'EPA-raggare',
    jacket: '#25272b',
    shirt: '#2f6bff',
    pants: '#3a3d44',
    shoes: '#e8e8e8',
    hair: '#c9a46a',
  },
  [Kind.RAGGARE]: {
    name: 'Raggare',
    jacket: '#3d5f8e',
    shirt: '#f2f0ea',
    pants: '#2f4a73',
    shoes: '#1b1b1b',
    hair: '#1f1a17',
  },
  [Kind.JKPG]: {
    name: 'Jönköpingsbo',
    jacket: '#7a5c48',
    shirt: '#e9e2d4',
    pants: '#2c3140',
    shoes: '#5a3b26',
    hair: '#6b4a2e',
  },
};

export const KINDS = Object.keys(VILLAGERS) as Kind[];

export const Variant = { NOW: 'now', TIDY: 'a', TOY: 'b', PIXEL: 'c', BODIES: 'd' } as const;
type Variant = (typeof Variant)[keyof typeof Variant];

export const VARIANT_NAMES: Record<Variant, string> = {
  [Variant.NOW]: 'Today',
  [Variant.TIDY]: 'A · Tidier boxes',
  [Variant.TOY]: 'B · Toy figures',
  [Variant.PIXEL]: 'C · Pixel skins',
  [Variant.BODIES]: 'D · A body each',
};

const INK = '#1d1d1d';
const ORANGE = '#e8681a';
const SKIN_SHADE = '#cf9f7c';

/** The kinds `variant` draws, in the order of its lineup. */
export const kindsOf = (variant: Variant): readonly AnyKind[] => (variant === Variant.BODIES ? BODY_KINDS : KINDS);

/** What a kind is called in the lineup's caption. */
export const kindName = (kind: AnyKind) =>
  kind === BodyKind.PENSIONER ? 'Pensioner' : kind === BodyKind.CHILD ? 'Child' : VILLAGERS[kind].name;

/** A villager of `kind` as `variant` draws them. */
export function draftPerson(variant: Variant, kind: AnyKind): THREE.Group {
  if (variant === Variant.BODIES) return bodyOf(kind);
  if (kind === BodyKind.PENSIONER || kind === BodyKind.CHILD) throw new Error(`only D draws a ${kind}`);
  const v = VILLAGERS[kind];
  if (variant === Variant.TIDY) return single(tidy(kind, v));
  if (variant === Variant.TOY) return toy(kind, v);
  if (variant === Variant.PIXEL) return pixel(kind, v);
  return personParts(v.jacket, v.pants, v.hair);
}

const single = (parts: BoxPart[]) => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(boxGeo(parts), paintMat));
  return g;
};

// ---------- A: tidier boxes ----------
// Today's box language and size, with what lets you tell people apart from the chase camera: shoes, hands, a face
// (eyes, brows, a nose), and one thing each kind wears that nobody else does. About 30 boxes instead of 7, still one mesh.
function tidy(kind: Kind, v: Villager): BoxPart[] {
  const both = (p: BoxPart): BoxPart[] => [p, [p[0], p[1], p[2], -p[3], p[4], p[5], p[6]]];
  const parts: BoxPart[] = [
    ...both([0.2, 0.1, 0.3, 0.13, 0.05, 0.04, v.shoes]),
    ...both([0.19, 0.72, 0.21, 0.13, 0.46, 0, v.pants]),
    [0.5, 0.06, 0.29, 0, 0.85, 0, '#2a2420'],
    [0.5, 0.6, 0.28, 0, 1.17, 0, v.jacket],
    [0.16, 0.52, 0.01, 0, 1.2, 0.145, v.shirt],
    ...both([0.13, 0.55, 0.15, 0.32, 1.19, 0, v.jacket]),
    ...both([0.11, 0.1, 0.12, 0.32, 0.87, 0, SKIN]),
    [0.12, 0.06, 0.12, 0, 1.5, 0, SKIN],
    [0.27, 0.28, 0.26, 0, 1.66, 0, SKIN],
    [0.05, 0.07, 0.05, 0, 1.64, 0.15, SKIN_SHADE],
    ...both([0.04, 0.04, 0.01, 0.06, 1.69, 0.131, INK]),
    ...both([0.07, 0.02, 0.01, 0.06, 1.725, 0.131, v.hair]),
  ];
  if (kind === Kind.JAGARE)
    parts.push(
      [0.53, 0.4, 0.31, 0, 1.24, 0, ORANGE], // the vest the hunting club wears, so nobody shoots them
      [0.3, 0.09, 0.3, 0, 1.84, 0, ORANGE],
      [0.26, 0.02, 0.13, 0, 1.8, 0.19, ORANGE],
      [0.27, 0.06, 0.06, 0, 1.56, 0.11, v.hair], // a grey beard
      ...both([0.03, 0.12, 0.2, 0.137, 1.68, -0.02, v.hair]),
    );
  if (kind === Kind.EPA)
    parts.push(
      [0.3, 0.08, 0.3, 0, 1.83, 0, '#1b1b1b'], // the cap on backwards
      [0.24, 0.02, 0.13, 0, 1.8, -0.19, '#1b1b1b'],
      [0.34, 0.14, 0.1, 0, 1.5, -0.17, v.jacket], // the hood down the back
      [0.06, 0.13, 0.06, 0.32, 0.84, 0.08, '#3fd14a'], // an energy drink
      [0.3, 0.04, 0.01, 0, 1.3, 0.146, v.shirt],
    );
  if (kind === Kind.RAGGARE)
    parts.push(
      [0.29, 0.1, 0.29, 0, 1.83, -0.01, v.hair], // the quiff
      [0.25, 0.09, 0.11, 0, 1.86, 0.12, v.hair],
      ...both([0.03, 0.1, 0.04, 0.137, 1.65, 0.06, v.hair]),
      ...both([0.21, 0.07, 0.23, 0.13, 0.17, 0, '#6d8fbf']), // rolled-up jeans
      [0.18, 0.12, 0.01, 0, 1.3, 0.147, '#c0392b'], // a print on the tee
    );
  if (kind === Kind.JKPG)
    parts.push(
      [0.29, 0.07, 0.29, 0, 1.82, 0, v.hair],
      [0.1, 0.05, 0.29, -0.08, 1.86, 0, v.hair], // a side parting
      [0.25, 0.03, 0.01, 0, 1.69, 0.137, INK], // glasses
      [0.32, 0.1, 0.32, 0, 1.47, 0, '#c43c4a'], // a scarf
      [0.08, 0.26, 0.02, 0.09, 1.34, 0.155, '#c43c4a'],
      [0.07, 0.11, 0.07, -0.32, 0.84, 0.08, '#f4f1ea'], // a coffee to go
    );
  return parts;
}

// ---------- B: toy figures ----------
// Toy proportions, as in the LEGO games: a big round head, short legs and a tapered body, with round hands and hair as
// one piece. Reads from far off by its outline alone; cylinders cost more triangles than boxes (about 900 each).
function toy(kind: Kind, v: Villager): THREE.Group {
  const parts: [THREE.BufferGeometry, string][] = [];
  const add = (g: THREE.BufferGeometry, c: string) => parts.push([g, c]);
  const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, c: string) =>
    add(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z), c);
  const cyl = (r: number, h: number, x: number, y: number, z: number, c: string, seg = 16) =>
    add(new THREE.CylinderGeometry(r, r, h, seg).translate(x, y, z), c);
  for (const x of [-0.11, 0.11]) {
    box(0.2, 0.46, 0.24, x, 0.29, 0, v.pants);
    box(0.2, 0.06, 0.28, x, 0.03, 0.02, v.shoes);
  }
  box(0.44, 0.1, 0.26, 0, 0.57, 0, v.pants);
  // the body, narrower at the shoulders
  const torso = new THREE.BoxGeometry(0.46, 0.48, 0.26),
    pos = torso.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setX(i, pos.getX(i) * 0.74);
  add(torso.translate(0, 0.86, 0), v.jacket);
  box(0.12, 0.36, 0.01, 0, 0.88, 0.131, v.shirt);
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.06, 0.065, 0.42, 10).rotateZ(s * 0.18).translate(s * 0.27, 0.86, 0), v.jacket);
    add(new THREE.SphereGeometry(0.065, 10, 8).translate(s * 0.31, 0.62, 0.02), SKIN);
  }
  cyl(0.07, 0.06, 0, 1.13, 0, SKIN);
  cyl(0.17, 0.3, 0, 1.31, 0, SKIN, 20);
  for (const x of [-0.06, 0.06])
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 10).rotateX(Math.PI / 2).translate(x, 1.34, 0.168), INK);
  add(new THREE.TorusGeometry(0.05, 0.01, 4, 12, Math.PI).rotateZ(Math.PI).translate(0, 1.27, 0.166), INK); // a smile
  const hairCap = (c: string) => {
    add(new THREE.SphereGeometry(0.185, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.42, 0), c);
    add(new THREE.CylinderGeometry(0.185, 0.185, 0.12, 20, 1, true, Math.PI / 2, Math.PI).translate(0, 1.38, 0), c);
  };
  if (kind === Kind.JAGARE) {
    hairCap(ORANGE);
    add(
      new THREE.CylinderGeometry(0.15, 0.15, 0.02, 16, 1, false, -Math.PI / 2, Math.PI).translate(0, 1.43, 0.12),
      ORANGE,
    );
    box(0.47, 0.3, 0.28, 0, 0.92, 0, ORANGE);
    add(
      new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, 1.22, 0.07),
      v.hair,
    );
  }
  if (kind === Kind.EPA) {
    hairCap('#1b1b1b');
    add(
      new THREE.CylinderGeometry(0.14, 0.14, 0.02, 16, 1, false, Math.PI / 2, Math.PI).translate(0, 1.43, -0.12),
      '#1b1b1b',
    );
    cyl(0.035, 0.12, 0.31, 0.66, 0.08, '#3fd14a', 10);
  }
  if (kind === Kind.RAGGARE) {
    hairCap(v.hair);
    add(new THREE.SphereGeometry(0.11, 12, 8).scale(1, 0.6, 1).translate(0, 1.5, 0.09), v.hair); // the quiff
    box(0.12, 0.09, 0.01, 0, 0.92, 0.132, '#c0392b');
  }
  if (kind === Kind.JKPG) {
    hairCap(v.hair);
    for (const x of [-0.06, 0.06]) add(new THREE.TorusGeometry(0.035, 0.008, 4, 12).translate(x, 1.34, 0.175), INK);
    cyl(0.12, 0.07, 0, 1.11, 0, '#c43c4a', 16);
    cyl(0.035, 0.1, -0.31, 0.66, 0.08, '#f4f1ea', 10);
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(mergeGeo(parts), paintMat));
  return g;
}

// ---------- C: pixel skins ----------
// Today's seven boxes, a little bigger in the head, painted with pixel art instead of flat colour: an 8×8 face, a
// jacket with its zip and pockets. As cheap as today in triangles; the pixels are a texture, drawn with no smoothing.
// In the game every villager would share one small atlas, so they stay one material.
type Palette = Record<string, string>;

function pixelTexture(rows: string[], pal: Palette, seed: number): THREE.CanvasTexture {
  const h = rows.length,
    w = rows[0].length,
    cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d') as CanvasRenderingContext2D,
    c = new THREE.Color();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      // a little noise in every pixel, so a flat colour reads as cloth or skin
      const n = Math.sin((x + 1) * 12.9898 + (y + 1) * 78.233 + seed) * 43758.5453,
        k = 1 + (n - Math.floor(n) - 0.5) * 0.14;
      c.set(pal[rows[y][x]] ?? '#ff00ff');
      c.setRGB(Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k));
      ctx.fillStyle = `#${c.getHexString()}`;
      ctx.fillRect(x, y, 1, 1);
    }
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const plain = (w: number, h: number, ch: string) => Array.from({ length: h }, () => ch.repeat(w));

// a box whose six faces (+x, -x, +y, -y, +z front, -z back) each have pixel rows
function pixelBox(
  size: [number, number, number],
  at: [number, number, number],
  faces: [string[], string[], string[], string[], string[], string[]],
  pal: Palette,
): THREE.Mesh {
  const mats = faces.map((rows, i) => new THREE.MeshLambertMaterial({ map: pixelTexture(rows, pal, i * 7.1) }));
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mats);
  m.position.set(...at);
  return m;
}

function pixel(kind: Kind, v: Villager): THREE.Group {
  const pal: Palette = {
    s: SKIN,
    n: SKIN_SHADE,
    h: v.hair,
    e: INK,
    w: '#f4f1ea',
    m: '#8c4a3c',
    j: v.jacket,
    t: v.shirt,
    p: v.pants,
    f: v.shoes,
    o: ORANGE,
    O: '#b84c10',
    c: '#1b1b1b',
    r: '#c43c4a',
    g: '#3fd14a',
    l: '#6d8fbf',
    z: '#c0392b',
  };
  // the face, top row first; each kind changes a few pixels
  const face = {
    [Kind.JAGARE]: ['oooooooo', 'oooooooo', 'ssssssss', 'swessews', 'ssssssss', 'hssnnssh', 'hhmmmmhh', 'hhhhhhhh'],
    [Kind.EPA]: ['cccccccc', 'hhhhhhhh', 'hsssssss', 'swessews', 'ssssssss', 'sssnnsss', 'ssmmmmss', 'ssssssss'],
    [Kind.RAGGARE]: ['hhhhhhhh', 'hhhhhhhh', 'hsssssss', 'hweswesh', 'hssssssh', 'sssnnsss', 'sssmmmss', 'ssssssss'],
    [Kind.JKPG]: ['hhhhhhhh', 'hhhssshh', 'ssssssss', 'eeeeeeee', 'sweesewe', 'sssnnsss', 'ssmmmmss', 'ssssssss'],
  }[kind];
  const hat = kind === Kind.JAGARE ? 'o' : kind === Kind.EPA ? 'c' : 'h';
  const headSide = [hat.repeat(8), ...plain(8, 2, 'h'), ...plain(8, 5, 's')];
  if (kind === Kind.JAGARE) headSide[1] = headSide[2] = 'hhhhhhhh';
  const head = pixelBox(
    [0.32, 0.32, 0.32],
    [0, 1.66, 0],
    [headSide, headSide, plain(8, 8, hat), plain(8, 8, 's'), face, [hat.repeat(8), ...plain(8, 7, 'h')]],
    pal,
  );
  // the body's front: a jacket open over the shirt, with what each kind wears on it
  const front = {
    [Kind.JAGARE]: [
      'jjtttjjj',
      'oottttoo',
      'oottttoo',
      'ooootooo',
      'oooooooo',
      'oOoooOoo',
      'oooooooo',
      'jjjjjjjj',
      'jjjjjjjj',
      'cccccccc',
    ],
    [Kind.EPA]: [
      'jjjjjjjj',
      'jjjttjjj',
      'jjjttjjj',
      'jjgggjjj',
      'jjjttjjj',
      'jjjttjjj',
      'jjjjjjjj',
      'jjjjjjjj',
      'jjjjjjjj',
      'cccccccc',
    ],
    [Kind.RAGGARE]: [
      'jjtttjjj',
      'jjtttjjj',
      'jtzzztjj',
      'jtzzztjj',
      'jjtttjjj',
      'jjtttjjj',
      'jjtttjjj',
      'jjtttjjj',
      'jjjjjjjj',
      'cccccccc',
    ],
    [Kind.JKPG]: [
      'rrrrrrrr',
      'rrrrrrrr',
      'jjtttrrj',
      'jjtttrrj',
      'jjtttjjj',
      'jjtttjjj',
      'jjtttjjj',
      'jjtttjjj',
      'jjjjjjjj',
      'cccccccc',
    ],
  }[kind];
  const body = kind === Kind.JAGARE ? 'o' : 'j';
  const torso = pixelBox(
    [0.5, 0.62, 0.26],
    [0, 1.19, 0],
    [plain(4, 10, body), plain(4, 10, body), plain(8, 4, body), plain(8, 4, body), front, plain(8, 10, body)],
    pal,
  );
  const sleeve = [...plain(4, 8, 'j'), 'ssss', 'ssss'];
  const arm = (x: number) =>
    pixelBox(
      [0.14, 0.62, 0.16],
      [x, 1.19, 0],
      [sleeve, sleeve, plain(4, 4, 'j'), plain(4, 4, 's'), sleeve, sleeve],
      pal,
    );
  const legRows = [...plain(4, 8, 'p'), ...(kind === Kind.RAGGARE ? ['llll'] : ['pppp']), 'ffff', 'ffff'];
  const leg = (x: number) =>
    pixelBox(
      [0.2, 0.88, 0.22],
      [x, 0.44, 0],
      [legRows, legRows, plain(4, 4, 'p'), plain(4, 4, 'f'), legRows, legRows],
      pal,
    );
  const g = new THREE.Group();
  g.add(head, torso, arm(-0.32), arm(0.32), leg(-0.12), leg(0.12));
  return g;
}

/** Counts the triangles in a model, for the budget line under each variant. */
export function trianglesOf(model: THREE.Object3D): number {
  let n = 0;
  model.traverse(o => {
    const g = (o as THREE.Mesh).geometry;
    if (!(o as THREE.Mesh).isMesh || !g) return;
    n += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  return n;
}

// ---------- D: a body each ----------
// What A to C leave alone: every kind on today's one body. Here each has its own height, width and outline, so the
// cast passes the silhouette test (solid black) and the grayscale test (light and dark only), as the TF2 and Overwatch
// casts do. From the art-director agent's proposal: between 10 and 26 boxes each, still one mesh. The legs hang from
// `hipY` at ±`legX`, their boxes measured down from the hip, so a walk can swing them as today.
export const BodyKind = { ...Kind, PENSIONER: 'pensioner', CHILD: 'child' } as const;
type AnyKind = (typeof BodyKind)[keyof typeof BodyKind];
// ordered so each neighbour contrasts
const BODY_KINDS: readonly AnyKind[] = [
  BodyKind.CHILD,
  BodyKind.JAGARE,
  BodyKind.EPA,
  BodyKind.RAGGARE,
  BodyKind.PENSIONER,
  BodyKind.JKPG,
];

interface Body {
  hipY: number;
  legX: number;
  leg: BoxPart[];
  body: BoxPart[];
}

const mirrored = (p: BoxPart): BoxPart[] => [p, [p[0], p[1], p[2], -p[3], p[4], p[5], p[6]]];

const BODIES: Record<AnyKind, Body> = {
  // 1.85 m, a square: wide and low, a belly under the vest, a felt hat's wide brim; dark with one orange band
  [BodyKind.JAGARE]: {
    hipY: 0.8,
    legX: 0.15,
    leg: [
      [0.22, 0.66, 0.24, 0, -0.33, 0, '#3e3a30'],
      [0.25, 0.14, 0.32, 0, -0.73, 0.04, '#2a2018'],
    ],
    body: [
      [0.56, 0.14, 0.34, 0, 0.82, 0, '#3e3a30'],
      [0.62, 0.6, 0.38, 0, 1.17, 0, '#3a4529'],
      [0.48, 0.26, 0.08, 0, 0.99, 0.22, '#3a4529'],
      [0.64, 0.36, 0.4, 0, 1.27, 0, '#f07a22'],
      ...mirrored([0.17, 0.56, 0.21, 0.4, 1.17, 0, '#3a4529']),
      ...mirrored([0.14, 0.11, 0.15, 0.4, 0.84, 0, SKIN]),
      [0.29, 0.27, 0.28, 0, 1.6, 0, SKIN],
      [0.29, 0.11, 0.07, 0, 1.52, 0.14, '#9a948a'],
      [0.46, 0.03, 0.46, 0, 1.745, 0, '#2f3a24'],
      [0.3, 0.1, 0.3, 0, 1.8, 0, '#2f3a24'],
      [0.31, 0.03, 0.31, 0, 1.765, 0, '#f07a22'],
    ],
  },
  // 1.76 m, a thin line with a lump on top: the hood up, a cap's brim out of it, white trainers; dark to the ankle
  [BodyKind.EPA]: {
    hipY: 0.92,
    legX: 0.11,
    leg: [
      [0.17, 0.8, 0.19, 0, -0.4, 0, '#3a3d44'],
      [0.21, 0.12, 0.32, 0, -0.86, 0.05, '#ececec'],
    ],
    body: [
      [0.4, 0.12, 0.24, 0, 0.94, 0, '#3a3d44'],
      [0.42, 0.58, 0.26, 0, 1.21, 0, '#25272b'],
      [0.42, 0.12, 0.26, 0, 1.46, 0.03, '#25272b'],
      ...mirrored([0.12, 0.62, 0.15, 0.27, 1.17, 0, '#25272b']),
      ...mirrored([0.1, 0.09, 0.11, 0.27, 0.82, 0.02, SKIN]),
      [0.065, 0.14, 0.065, 0.27, 0.8, 0.09, '#3fd14a'],
      [0.25, 0.26, 0.24, 0, 1.58, 0.04, SKIN],
      [0.33, 0.32, 0.3, 0, 1.6, -0.02, '#25272b'],
      [0.22, 0.02, 0.12, 0, 1.7, 0.2, '#1b1b1b'],
    ],
  },
  // 1.95 m with the quiff, an inverted triangle: broad shoulders, bare forearms, the quiff a hook over the face
  [BodyKind.RAGGARE]: {
    hipY: 0.9,
    legX: 0.11,
    leg: [
      [0.18, 0.76, 0.2, 0, -0.38, 0, '#3d5a85'],
      [0.21, 0.07, 0.23, 0, -0.71, 0, '#8fa9cc'],
      [0.2, 0.14, 0.3, 0, -0.83, 0.04, '#1b1b1b'],
    ],
    body: [
      [0.38, 0.08, 0.24, 0, 0.93, 0, '#1b1b1b'],
      [0.38, 0.26, 0.24, 0, 1.1, 0, '#f2f0ea'],
      [0.6, 0.34, 0.28, 0, 1.39, 0, '#f2f0ea'],
      ...mirrored([0.15, 0.22, 0.17, 0.36, 1.43, 0, '#f2f0ea']),
      ...mirrored([0.12, 0.4, 0.13, 0.37, 1.12, 0, SKIN]),
      ...mirrored([0.11, 0.1, 0.12, 0.37, 0.88, 0, SKIN]),
      [0.12, 0.06, 0.12, 0, 1.58, 0, SKIN],
      [0.26, 0.27, 0.26, 0, 1.71, 0, SKIN],
      [0.28, 0.14, 0.24, 0, 1.79, -0.03, '#1a1614'],
      [0.24, 0.12, 0.16, 0, 1.89, 0.08, '#1a1614'],
      [0.2, 0.06, 0.1, 0, 1.88, 0.18, '#1a1614'],
    ],
  },
  // 1.90 m, tall and narrow: a light coat to the knee with a dark scarf, a coffee to go
  [BodyKind.JKPG]: {
    hipY: 0.95,
    legX: 0.1,
    leg: [
      [0.16, 0.85, 0.18, 0, -0.425, 0, '#2c3140'],
      [0.15, 0.1, 0.28, 0, -0.9, 0.05, '#4a3020'],
    ],
    body: [
      [0.5, 0.42, 0.3, 0, 0.78, 0, '#c9a97e'],
      [0.46, 0.6, 0.27, 0, 1.29, 0, '#c9a97e'],
      [0.3, 0.1, 0.3, 0, 1.56, 0, '#a8323e'],
      [0.09, 0.34, 0.03, 0.08, 1.36, 0.15, '#a8323e'],
      ...mirrored([0.13, 0.64, 0.16, 0.3, 1.25, 0, '#c9a97e']),
      ...mirrored([0.1, 0.09, 0.11, 0.3, 0.89, 0, SKIN]),
      [0.08, 0.12, 0.08, -0.3, 0.88, 0.09, '#f4f1ea'],
      [0.25, 0.27, 0.25, 0, 1.71, 0, SKIN],
      [0.27, 0.05, 0.27, 0, 1.87, 0, '#6b4a2e'],
      [0.14, 0.03, 0.27, 0.06, 1.895, 0, '#6b4a2e'],
    ],
  },
  // 1.60 m, stooped behind a walker: each part higher up sits further forward; a white perm, a blue rollator
  [BodyKind.PENSIONER]: {
    hipY: 0.78,
    legX: 0.09,
    leg: [
      [0.14, 0.68, 0.16, 0, -0.34, 0, '#b8a48c'],
      [0.15, 0.1, 0.26, 0, -0.73, 0.04, '#2a2420'],
    ],
    body: [
      [0.5, 0.36, 0.36, 0, 0.68, 0.02, '#4d4352'],
      [0.44, 0.3, 0.3, 0, 1.0, 0.02, '#7d6a86'],
      [0.4, 0.22, 0.28, 0, 1.25, 0.07, '#7d6a86'],
      ...mirrored([0.11, 0.28, 0.13, 0.25, 1.2, 0.1, '#7d6a86']),
      ...mirrored([0.1, 0.1, 0.3, 0.25, 1.04, 0.28, '#7d6a86']),
      ...mirrored([0.09, 0.08, 0.09, 0.25, 1.02, 0.46, SKIN]),
      [0.24, 0.25, 0.24, 0, 1.43, 0.16, SKIN],
      [0.29, 0.12, 0.28, 0, 1.54, 0.13, '#ece8e0'],
      ...mirrored([0.03, 0.95, 0.03, 0.25, 0.52, 0.48, '#2f5fa8']),
      ...mirrored([0.03, 0.7, 0.03, 0.23, 0.4, 0.78, '#2f5fa8']),
      ...mirrored([0.03, 0.03, 0.32, 0.24, 0.62, 0.63, '#2f5fa8']),
      [0.42, 0.12, 0.26, 0, 0.62, 0.63, '#2b2b2b'],
      ...mirrored([0.04, 0.14, 0.14, 0.25, 0.07, 0.48, '#1b1b1b']),
      ...mirrored([0.04, 0.14, 0.14, 0.23, 0.07, 0.8, '#1b1b1b']),
    ],
  },
  // 1.14 m, small and top-heavy: a big head, a yellow rain suit, wellies and a backpack nearly the size of the body
  [BodyKind.CHILD]: {
    hipY: 0.45,
    legX: 0.07,
    leg: [
      [0.12, 0.33, 0.14, 0, -0.165, 0, '#f2c230'],
      [0.13, 0.14, 0.2, 0, -0.38, 0.02, '#2f5a3c'],
    ],
    body: [
      [0.36, 0.4, 0.24, 0, 0.66, 0, '#f2c230'],
      ...mirrored([0.1, 0.36, 0.12, 0.23, 0.66, 0, '#f2c230']),
      ...mirrored([0.08, 0.07, 0.09, 0.23, 0.45, 0, SKIN]),
      [0.25, 0.25, 0.24, 0, 0.99, 0, SKIN],
      [0.27, 0.06, 0.26, 0, 1.11, 0, '#c9a46a'],
      [0.28, 0.3, 0.14, 0, 0.7, -0.19, '#3b6fb8'],
    ],
  },
};

function bodyOf(kind: AnyKind): THREE.Group {
  const b = BODIES[kind],
    legs = [-b.legX, b.legX].flatMap(x =>
      b.leg.map((p): BoxPart => [p[0], p[1], p[2], p[3] + x, p[4] + b.hipY, p[5], p[6]]),
    );
  return single([...b.body, ...legs]);
}
