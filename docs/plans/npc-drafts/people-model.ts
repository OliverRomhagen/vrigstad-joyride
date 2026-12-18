// Drafts of the village's people, to look at beside today's before any of it goes into the game. Three ways to refine
// the box person that personParts (src/game/render/models.ts) builds, each drawn as the same four kinds of villager,
// the classes the style discussion proposes (docs/plans/style-and-tone.md): a jägare, an EPA-raggare, a raggare and a
// Jönköpingsbo. Nothing here is decided. The face looks along +z; metres, feet at y = 0.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { SKIN, SKIN_DARK } from '../../../src/game/appearance-colours';
import type { BoxPart } from '../../../src/game/box-part';
import {
  allParts,
  type CastBody,
  type CastPerson,
  castParts,
  type FaceKit,
  type Grime,
  INK,
  mirrored,
  refined,
  SKIN_DARK_SHADE,
  SKIN_SHADE,
} from '../../../src/game/cast/body';
import { KIOSK_KEEPER_NIGHT, KioskKeeperId, kioskKeeper } from '../../../src/game/cast/kiosk-keeper';
import { paintGrime } from '../../../src/game/render/cast-mesh';
import { boxGeo, mergeGeo, paintMat, personParts } from '../../../src/game/render/models';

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

const ORANGE = '#e8681a';
// the EPA gang's green, on everything of theirs that is green: clothes, cans, stripes and their effects. The family's
// one colour; nobody else wears it, and Freddie's notes only borrow it
export const EPA_GREEN = '#3fd14a';

/** The kinds `variant` draws, in the order of its lineup. */
export const kindsOf = (variant: Variant): readonly AnyKind[] => (variant === Variant.BODIES ? BODY_KINDS : KINDS);

/** What a kind is called in the lineup's caption. */
export const kindName = (kind: AnyKind) => BODY_NAMES[kind] ?? VILLAGERS[kind as Kind].name;

/** A villager of `kind` as `variant` draws them. */
// armed: the day kiosk keeper with her hagelbössa up, or a body that lists a holding pose (HOLD_POSES) in it; own: what
// it holds is its own weapon, for a body whose pose for that one differs. The weapons are the weapon drafts', put in
// their hand
export function draftPerson(
  variant: Variant,
  kind: AnyKind,
  edges: Edges = Edges.BOX,
  armed = false,
  own = false,
): THREE.Group {
  if (variant === Variant.BODIES) return bodyOf(kind, edges, armed, own);
  if (!Object.hasOwn(VILLAGERS, kind)) throw new Error(`only D draws a ${kind}`);
  const villager = kind as Kind,
    v = VILLAGERS[villager];
  if (variant === Variant.TIDY) return single(tidy(villager, v));
  if (variant === Variant.TOY) return toy(villager, v);
  if (variant === Variant.PIXEL) return pixel(villager, v);
  return personParts(v.jacket, v.pants, v.hair);
}

const single = (parts: BoxPart[], edges: Edges = Edges.BOX, head?: BoxPart, tapers?: Map<BoxPart, Taper>) => {
  const g = new THREE.Group(),
    geo =
      edges === Edges.BEVEL
        ? bevelGeo(parts, head)
        : edges === Edges.CUT && tapers
          ? cutGeo(parts, tapers)
          : boxGeo(parts);
  g.add(new THREE.Mesh(geo, paintMat));
  return g;
};

// ---------- softer edges: option 2 of the style question, for reference ----------
// How the box people and the game's realistic cars come together is decided once the people are in the game; this is
// a way to soften the boxes, to compare in the workbench. Not decided. Rounding every part was tried and dropped: 19
// times the triangles.
export const Edges = { BOX: 'box', BEVEL: 'bevel', CUT: 'cut' } as const;
export type Edges = (typeof Edges)[keyof typeof Edges];
export const EDGES_NAMES: Record<Edges, string> = {
  [Edges.BOX]: 'Boxes',
  [Edges.BEVEL]: 'Bevelled heads, hands, shoes',
  [Edges.CUT]: 'Cut blocks: tapered',
};

// ---------- cut blocks: a sketch of the art-director agent's bolder direction ----------
// Every big box tapers, a scale at its top and one at its bottom, so it's a frustum, not a cube: legs narrower at the
// ankle, arms at the wrist, heads at the chin, and a torso shaped per kind (Wagge an inverted triangle, Conny a pear).
// The same 12 triangles a part, and the ink follows the mesh. Only across (x), seen from the front: depth stays, so a
// face's plates, a vest and buttons stay flat on the part they sit on. Not decided: to compare with plain boxes.
type Taper = readonly [top: number, bottom: number];
const LEG_TAPER: Taper = [1, 0.8],
  ARM_TAPER: Taper = [1, 0.8],
  HEAD_TAPER: Taper = [1, 0.88],
  TORSO_TAPER: Taper = [1, 0.92];

function cutGeo(parts: BoxPart[], tapers: Map<BoxPart, Taper>) {
  return mergeGeo(
    parts.map(p => {
      const g = new THREE.BoxGeometry(p[0], p[1], p[2]),
        t = tapers.get(p);
      if (t) {
        const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) * (pos.getY(i) > 0 ? t[0] : t[1]));
        g.computeVertexNormals();
      }
      return [g.translate(p[3], p[4], p[5]), p[6]] as [THREE.BufferGeometry, string];
    }),
  );
}

// Bevelled: one flat cut along every edge and corner (44 triangles instead of 12), only where the eye reads a person
// as blocky: the head, the hands (any skin-coloured part, so necks and forearms too) and the shoes (whatever stands
// on the ground). The rest stays boxes, and so do parts thinner than BEVEL_MIN_SIDE_M (a face's plates, straps, a
// stick): cut, they'd shrink to nothing.
const BEVEL_SHARE = 0.12,
  BEVEL_MIN_SIDE_M = 0.04,
  BEVEL_MAX_M = 0.025,
  BEVEL_GROUND_M = 0.02; // a part whose bottom is this close to the ground is a shoe (or a paw, a walker's foot)
const SKINS = new Set([SKIN, SKIN_SHADE, SKIN_DARK, SKIN_DARK_SHADE]);
const sameBox = (a: BoxPart, b: BoxPart) => a.every((v, i) => v === b[i]);
function bevelGeo(parts: BoxPart[], head?: BoxPart) {
  return mergeGeo(
    parts.map(p => {
      const [sx, sy, sz, x, y, z, colour] = p,
        thinnest = Math.min(sx, sy, sz),
        soft = (head && sameBox(p, head)) || SKINS.has(colour) || y - sy / 2 < BEVEL_GROUND_M,
        g =
          soft && thinnest >= BEVEL_MIN_SIDE_M
            ? bevelledBox(sx, sy, sz, Math.min(thinnest * BEVEL_SHARE, BEVEL_MAX_M), coveredFaces(p, parts))
            : new THREE.BoxGeometry(sx, sy, sz);
      return [g.translate(x, y, z), colour];
    }),
  );
}
// Which of a part's six faces another part sits on (a hat on a head, hair behind it, a collar under it): an edge of
// a covered face stays sharp, or its cut shows as a notch under the hat. Covered means another part reaches the
// face's plane, within COVER_GAP_M, over at least COVER_SHARE of its area. Indexed [axis][side]: x, y, z; -, +.
const COVER_GAP_M = 0.01,
  COVER_SHARE = 0.5;
export function coveredFaces(p: BoxPart, parts: BoxPart[]): boolean[][] {
  const lo = (q: BoxPart, i: number) => q[3 + i] - q[i] / 2,
    hi = (q: BoxPart, i: number) => q[3 + i] + q[i] / 2,
    overlap = (q: BoxPart, i: number) => Math.max(0, Math.min(hi(p, i), hi(q, i)) - Math.max(lo(p, i), lo(q, i)));
  return [0, 1, 2].map(axis => {
    const [u, v] = [0, 1, 2].filter(i => i !== axis);
    return [lo(p, axis), hi(p, axis)].map(plane =>
      parts.some(
        q =>
          q !== p &&
          lo(q, axis) <= plane + COVER_GAP_M &&
          hi(q, axis) >= plane - COVER_GAP_M &&
          overlap(q, u) * overlap(q, v) >= COVER_SHARE * p[u] * p[v],
      ),
    );
  });
}
// The convex hull of each face's corners pulled in by r: 6 faces, 12 edge strips and 8 corner triangles, all flat.
// An edge between two faces is cut only when neither face is covered.
export function bevelledBox(sx: number, sy: number, sz: number, r: number, covered: boolean[][]) {
  const half = [sx / 2, sy / 2, sz / 2],
    points: THREE.Vector3[] = [],
    seen = new Set<string>();
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      for (const k of [-1, 1]) {
        const signs = [i, j, k],
          bare = signs.map((s, axis) => !covered[axis][s > 0 ? 1 : 0]),
          cut = (m: number, n: number) => (bare[m] && bare[n] ? r : 0);
        // one point on each of the corner's three faces, pulled in from the edges that are cut
        for (const axis of [0, 1, 2]) {
          const at = signs.map((s, other) => s * (other === axis ? half[other] : half[other] - cut(axis, other))),
            key = at.join();
          if (seen.has(key)) continue; // where an edge stays sharp, two of the points are one
          seen.add(key);
          points.push(new THREE.Vector3(...at));
        }
      }
  return new ConvexGeometry(points);
}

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
      [0.06, 0.13, 0.06, 0.32, 0.84, 0.08, EPA_GREEN], // an energy drink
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
    cyl(0.035, 0.12, 0.31, 0.66, 0.08, EPA_GREEN, 10);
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
    g: EPA_GREEN,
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
    n += (g.index?.count ?? g.attributes.position?.count ?? 0) / 3;
  });
  return n;
}

// ---------- D: a body each ----------
// What A to C leave alone: every kind on today's one body. Here each has its own height, width and outline, so the
// cast passes the silhouette test (solid black) and the grayscale test (light and dark only), as the TF2 and Overwatch
// casts do. From the art-director agent's proposal: between 10 and 26 boxes each, still one mesh. The legs hang from
// `hipY` at ±`legX`, their boxes measured down from the hip, so a walk can swing them as today.
export const BodyKind = {
  ...Kind,
  EPA_GIRL: 'epa-girl',
  EPA_KID: 'epa-kid',
  PENSIONER: 'pensioner',
  PENSIONER_MAN: 'pensioner-man',
  RAGGARE_BRUD: 'raggare-brud',
  RAGGARE_CONNY: 'raggare-conny',
  RAGGARE_FUSION: 'raggare-fusion',
  RAGGARE_LEGEND: 'raggare-legend',
  EPA_SHORT: 'epa-short',
  JAGARE_SHORT: 'jagare-short',
  PRAM_PARENT: 'pram-parent',
  FARMER: 'farmer',
  JOGGER: 'jogger',
  KIOSK_KEEPER: KioskKeeperId.DAY,
  KIOSK_KEEPER_NIGHT: KioskKeeperId.NIGHT,
  CHILD: 'child',
  POLICE_LOCAL: 'police-local',
  POLICE_CITY: 'police-city',
  POLICE_RIOT: 'police-riot',
  P_VAKT: 'p-vakt',
  POLICE_DONK: 'police-donk',
  POLICE_DUNK: 'police-dunk',
  POLICE_SWAT: 'police-swat',
  LANDSFISKAL: 'landsfiskal',
  KAPAREN: 'kaparen',
  KNALLEN: 'knallen',
  DRAGEN: 'dragen',
} as const;
type AnyKind = (typeof BodyKind)[keyof typeof BodyKind];
// ordered so each neighbour contrasts, and the EPA gang stands together, as they go about in threes
// the plain villagers stand between the families, so each family stands out against plain neighbours. Both the short
// adults and the children are in it (decided): the children always step aside, so a car never hits one
const BODY_KINDS: readonly AnyKind[] = [
  BodyKind.CHILD,
  BodyKind.JAGARE_SHORT,
  BodyKind.JAGARE,
  BodyKind.JOGGER,
  BodyKind.EPA_GIRL,
  BodyKind.EPA,
  BodyKind.EPA_SHORT,
  BodyKind.EPA_KID,
  BodyKind.PRAM_PARENT,
  BodyKind.RAGGARE_BRUD,
  BodyKind.RAGGARE,
  BodyKind.RAGGARE_CONNY,
  BodyKind.RAGGARE_FUSION,
  BodyKind.RAGGARE_LEGEND, // between the raggare and the pensioners: he's the bridge
  BodyKind.PENSIONER,
  BodyKind.PENSIONER_MAN,
  BodyKind.FARMER,
  BodyKind.JKPG,
  BodyKind.KIOSK_KEEPER,
  BodyKind.KIOSK_KEEPER_NIGHT,
  BodyKind.P_VAKT, // the one who wishes he were police, beside them
  BodyKind.POLICE_LOCAL,
  BodyKind.POLICE_CITY,
  BodyKind.POLICE_RIOT,
  BodyKind.POLICE_DONK,
  BodyKind.POLICE_DUNK,
  BodyKind.POLICE_SWAT,
  BodyKind.LANDSFISKAL,
];

const BODY_NAMES: Partial<Record<AnyKind, string>> = {
  [BodyKind.EPA_GIRL]: 'EPA-tjej',
  [BodyKind.EPA_KID]: 'EPA-lillebror',
  [BodyKind.PENSIONER]: 'Pensionär',
  [BodyKind.PENSIONER_MAN]: 'Pensionär (han)',
  [BodyKind.RAGGARE_BRUD]: 'Raggarbrud',
  // the raggare pair's nicknames: a wink at Ronny & Ragge, not their names or likeness
  [BodyKind.RAGGARE]: 'Wagge',
  [BodyKind.RAGGARE_CONNY]: 'Conny',
  [BodyKind.RAGGARE_FUSION]: 'Tvåvåningsraggarn',
  // the raggare's legend: a tribute to Småland's raggare rock, invented, with none of a real singer's name, face or lyrics
  [BodyKind.RAGGARE_LEGEND]: 'Freddie För Tusan',
  // named for what they do in their family, never for their height
  [BodyKind.EPA_SHORT]: 'EPA-DJ',
  [BodyKind.JAGARE_SHORT]: 'Jägarinna',
  [BodyKind.PRAM_PARENT]: 'Småbarnsmamma',
  [BodyKind.FARMER]: 'Bonden',
  [BodyKind.JOGGER]: 'Joggaren',
  [BodyKind.KIOSK_KEEPER]: 'Kioskägaren',
  [BodyKind.KIOSK_KEEPER_NIGHT]: 'Kioskägaren, kväll',
  [BodyKind.CHILD]: 'Child',
  [BodyKind.POLICE_LOCAL]: 'Bygdepolisen',
  [BodyKind.POLICE_CITY]: 'Värnamokonstapeln',
  [BodyKind.POLICE_RIOT]: 'Värnamokonstapeln, tre stjärnor',
  [BodyKind.P_VAKT]: 'P-vakten',
  // a wink at Kling and Klang, with none of their names, faces or costumes: the two thuds when the pair turn round at once
  [BodyKind.POLICE_DONK]: 'Konstapel Donk',
  [BodyKind.POLICE_DUNK]: 'Konstapel Dunk',
  [BodyKind.POLICE_SWAT]: 'Bygdestyrkan',
  [BodyKind.LANDSFISKAL]: 'Landsfiskalen',
  // the player's own character (a draft): a kapare is a privateer, a pirate with a letter that makes it legal
  [BodyKind.KAPAREN]: 'Kaparen',
  // a knalle is a pedlar from Sjuhärad, round Borås; this one lives like a luffare, on a round of the village
  [BodyKind.KNALLEN]: 'Knallen',
  // Knallen's old bandmate, who walks the round with him. Dragen is what everyone calls him; nobody knows his real
  // name, and Knallen won't tell. A nod to Småland's rock king, with none of his face, tattoos or songs
  [BodyKind.DRAGEN]: 'Dragen',
};

// The jägare's jämthund: grey, pricked ears, the tail curled over its back, the hunting club's orange collar. Feet at
// y = 0, nose to +z; it stands at his left heel.
const DOG: BoxPart[] = [
  [0.2, 0.2, 0.5, 0, 0.5, 0, '#8f8a82'],
  [0.21, 0.03, 0.3, 0, 0.61, -0.02, '#6a655d'], // a darker saddle
  [0.16, 0.12, 0.06, 0, 0.46, 0.24, '#d8d0c0'], // a light chest
  ...mirrored([0.07, 0.42, 0.07, 0.065, 0.21, 0.18, '#8f8a82']),
  ...mirrored([0.08, 0.42, 0.08, 0.065, 0.21, -0.18, '#8f8a82']),
  [0.14, 0.16, 0.14, 0, 0.64, 0.25, '#8f8a82'],
  [0.15, 0.04, 0.15, 0, 0.66, 0.26, '#f07a22'], // the club's orange collar
  [0.06, 0.05, 0.04, 0, 0.62, 0.34, '#1b1b1b'], // its GPS box
  [0.16, 0.15, 0.18, 0, 0.72, 0.33, '#8f8a82'],
  [0.08, 0.07, 0.12, 0, 0.69, 0.47, '#d8d0c0'],
  [0.04, 0.03, 0.02, 0, 0.71, 0.535, INK],
  ...mirrored([0.04, 0.08, 0.03, 0.05, 0.835, 0.32, '#8f8a82']),
  [0.06, 0.14, 0.06, 0, 0.66, -0.24, '#8f8a82'], // the tail up,
  [0.07, 0.06, 0.18, 0, 0.74, -0.16, '#d8d0c0'], // and curled over the back
];
const DOG_AT = [0.55, 0, 0.15];

// ---------- the police ----------
// One look for the whole force, from the art-director agent's design: a navy uniform, a flat peaked cap whose crown is
// wider than the head (nobody else has that top line), and a reflex-lime vest with a band of blue checks, front and
// back. Lime only ever comes with the checks, so it can't be read as the EPA gang's green or the kiosk's yellow. No red
// anywhere (Swedish police lights are blue), badges in steel, never gold, made up, with no real crest or lettering. The
// gear is village-built: tape and hose clamps, nothing tactical-shiny. The uniform stays the same at every star; what's
// added is protection, so a player reads the threat from the gear.
const NAVY = '#33426a', // lifted off the ink: no large dark area darker than #3a3d44
  NAVY_LEGS = '#2f3b5c',
  REFLEX = '#d6ec3c',
  CHECK = '#2f62b8',
  STEEL = '#b8bcc0',
  BELT = '#24201e';
// the blue squares of a band of four across the vest's bottom (the vest's lime is the others), alternating so the
// back's blue sits behind the front's lime
const checks = (w: number, y: number, z: number): BoxPart[] =>
  [0, 1, 2, 3]
    .filter(i => (i % 2 === 0) === z > 0)
    .map((i): BoxPart => [w / 4, 0.12, 0.01, -w / 2 + (w / 4) * (i + 0.5), y, z, CHECK]);
// The tall Värnamo officer below the face: long legs, a plate-carrier vest deeper than it is wide side-on
const CITY_TORSO: BoxPart[] = [
  [0.4, 0.12, 0.24, 0, 1.02, 0, NAVY_LEGS],
  [0.46, 0.07, 0.3, 0, 1.06, 0, BELT],
  ...mirrored([0.07, 0.1, 0.1, 0.25, 1.05, 0.05, BELT]),
  [0.46, 0.46, 0.26, 0, 1.29, 0, NAVY],
  [0.5, 0.36, 0.42, 0, 1.32, 0, REFLEX],
  ...checks(0.5, 1.2, 0.215),
  ...checks(0.5, 1.2, -0.215),
  [0.05, 0.06, 0.01, 0.12, 1.42, 0.215, STEEL], // the badge
  [0.05, 0.09, 0.04, -0.17, 1.45, 0.23, '#1b1b1b'], // the radio on his shoulder
  [0.11, 0.05, 0.11, 0, 1.545, 0, SKIN],
  [0.25, 0.27, 0.25, 0, 1.71, 0, SKIN],
  [0.26, 0.08, 0.06, 0, 1.75, -0.11, '#6b4a2e'],
];

// The old guard and the machine, from the art-director agent's second round. The village's two oldest constables still
// wear the uniform they were issued, older than the reflex vest: serge faded greyer than today's navy, two rows of
// matte brass buttons (on police, brass means the old days, and only these two have it), and cream gloves, which pass
// up to Landsfiskalen, the one link from the oldest to the newest. The crooked edge sits on these and the top step;
// the man in the car stays fond of everyone.
const SERGE = '#3a3f55',
  SERGE_LEGS = '#363b4e',
  BRASS = '#a8843f',
  CREAM = '#efe9dc',
  NOTES = '#9cba8a',
  MUSTARD = '#d9a62a',
  GAFFER = '#a3a6ab',
  KOMMUN = '#8a9098',
  WOOD = '#a8784a',
  WOOD_DARK = '#7a4a2a';
const CITY_LEGS: BoxPart[] = [
  [0.17, 0.86, 0.2, 0, -0.43, 0, NAVY_LEGS],
  [0.2, 0.14, 0.3, 0, -0.93, 0.04, '#1b1b1b'],
  [0.21, 0.04, 0.31, 0, -0.98, 0.04, CHECK], // the force's blue sole stripe
];

// ---------- the Basbazookan ----------
// EPA-lillebror's answer, as decided: the hardest one in the village to beat, quick and agile, with the sub out of the
// EPA's boot on his shoulder, firing a bass drop whose shockwave knocks you over and rocks cars. A fat grey cube with
// the cone at you, never the DJ's white tube: the DJ's plays music, this one knocks you over. Unarmed, it isn't there:
// nothing gives him away. The sticker brags about 3000 W; it runs off a green phone powerbank taped to his back. From
// the art-director agent's design.
// His arms down and the can: what the sub replaces when it comes up.
const EPA_KID_AT_REST: BoxPart[] = [
  ...mirrored([0.11, 0.4, 0.13, 0.25, 0.66, 0, '#25272b']),
  ...mirrored([0.08, 0.06, 0.09, 0.25, 0.44, 0.01, SKIN]),
  [0.05, 0.1, 0.05, 0.25, 0.43, 0.08, EPA_GREEN],
  [0.055, 0.04, 0.055, 0.25, 0.43, 0.08, '#ececec'], // a white band on his can
];
// How he holds anything: the right hand up on a grip in front of him, the left still at his side with his can. Arms
// are steps. A weapon goes in his right hand as every gun does.
const EPA_KID_GRIP: BoxPart[] = [
  [0.11, 0.24, 0.13, -0.25, 0.77, 0, '#25272b'], // the right upper arm, raised,
  [0.1, 0.1, 0.2, -0.28, 0.7, 0.1, '#25272b'], // the forearm forward,
  [0.08, 0.08, 0.09, -0.3, 0.785, 0.18, SKIN], // the fist round the grip
];
const EPA_KID_LANYARD: BoxPart[] = [
  [0.01, 0.11, 0.01, 0.03, 0.765, 0.141, EPA_GREEN], // his brother's key on a green lanyard, under his arm
  [0.03, 0.05, 0.012, 0.03, 0.685, 0.142, '#b8bcc0'], // steel, never gold
];
const EPA_KID_ARMED: BoxPart[] = [
  ...EPA_KID_GRIP,
  ...EPA_KID_AT_REST.filter(p => p[3] > 0), // the left arm, hand and can as at rest
  ...EPA_KID_LANYARD,
];
// How he carries his own, the Basbazookan (the weapon drafts' Dunken 3, #868), on his right shoulder, beside his head,
// its top over his cap: bigger than he can hold, which is the joke. The right hand on the BMX grip under it, the left
// across his chest steadying its inner corner, and its power cable to a powerbank on his back: only with it in hand.
const EPA_KID_OWN_ARMED: BoxPart[] = [
  ...EPA_KID_GRIP,
  [0.11, 0.14, 0.2, 0.25, 0.8, 0.08, '#25272b'], // the left upper arm, the elbow forward,
  [0.39, 0.09, 0.1, 0.075, 0.86, 0.2, '#25272b'], // the forearm across his chest,
  [0.08, 0.09, 0.09, -0.13, 0.93, 0.2, SKIN], // the hand on the box's inner corner
  [0.015, 0.39, 0.015, -0.22, 0.705, -0.15, '#e4e4e0'], // the power cable out of the box, down his back,
  [0.1, 0.015, 0.015, -0.17, 0.515, -0.15, '#e4e4e0'],
  [0.1, 0.06, 0.03, -0.07, 0.52, -0.145, EPA_GREEN], // to a green phone powerbank,
  [0.03, 0.08, 0.04, -0.07, 0.52, -0.15, '#a3a6ab'], // gaffer-taped to his hoodie
  ...EPA_KID_LANYARD,
];

// ---------- Kaparen: the player's own character, a draft ----------
// A stealth sniper who rides speedway for his own pirate crew: a hooded camo cape over a leather vest, a black
// bandana over the nose, the rifle slung upright on his back with its suppressor above his shoulder, and the crew's
// skull and crossbones on the cape, the buckle and the bike's flag. His family's colour is bone white: nobody else
// wears it. The camo is "black pirate camo", dark olives and stone, lifted off the ink like every dark cloth here.
export const BONE = '#e6e0cf';
export const CAMO_OLIVE = '#4a4f3e',
  CAMO_DARK = '#3c4036',
  CAMO_STONE = '#5f6150',
  CAMO_BLACK = '#33362f',
  GLOVE = '#2b2c2e';
const VEST_LEATHER = '#4a3f38';
/** The crew's skull and crossbones in bone plates, `w` wide, centred at (x, y) on a face at `z` that looks along `dir`
 * on z. The eye sockets and the teeth are dark plates a few millimetres prouder. */
export function jollyRoger(x: number, y: number, z: number, w: number, dir: 1 | -1, plate = 0.01): BoxPart[] {
  const k = w / 0.3,
    at = (dz: number) => z + dir * dz;
  return [
    [0.16 * k, 0.13 * k, plate, x, y + 0.04 * k, at(0), BONE], // the skull
    [0.1 * k, 0.05 * k, plate, x, y - 0.045 * k, at(0), BONE], // its jaw
    ...[-1, 1].map((s): BoxPart => [0.045 * k, 0.045 * k, plate, x + s * 0.04 * k, y + 0.05 * k, at(0.004), GLOVE]),
    [0.02 * k, 0.03 * k, plate, x, y + 0.005 * k, at(0.004), GLOVE], // the nose
    [0.07 * k, 0.012 * k, plate, x, y - 0.045 * k, at(0.004), GLOVE], // the teeth's line
    [0.3 * k, 0.035 * k, plate, x, y - 0.11 * k, at(0), BONE], // the crossed bones, as one bar under the skull,
    ...[-1, 1].map((s): BoxPart => [0.035 * k, 0.07 * k, plate, x + s * 0.15 * k, y - 0.11 * k, at(0), BONE]), // knuckled
  ];
}
// His rifle, upright on his back, muzzle up behind his right shoulder: Jaktlaget's Älgstudsare (the weapon drafts, #868),
// the one he took with him when he walked out of the club to live in the woods. He blacked it over, wrapped it in camo
// strips and screwed a long suppressor on, but the maker still shows: the walnut where the paint wore off, the antler
// tine of its bolt handle and the club's orange baler twine for a sling.
export const TWINE = '#e8742a'; // Jaktlaget's baler twine, a shade off the club's vest orange
const RIFLE_X = -0.2,
  RIFLE_Z = -0.27;
const KAPAREN_RIFLE: BoxPart[] = [
  [0.05, 0.3, 0.12, RIFLE_X, 0.78, RIFLE_Z + 0.01, CAMO_OLIVE], // the stock, painted over
  [0.052, 0.08, 0.06, RIFLE_X, 0.86, RIFLE_Z + 0.04, '#6b4a30'], // the walnut where it wore through
  [0.055, 0.05, 0.13, RIFLE_X, 0.645, RIFLE_Z + 0.01, GLOVE], // its butt pad
  [0.05, 0.34, 0.07, RIFLE_X, 1.1, RIFLE_Z, '#3a3d38'], // the action
  [0.05, 0.08, 0.04, RIFLE_X, 1.0, RIFLE_Z + 0.05, GLOVE], // the grip
  [0.06, 0.36, 0.07, RIFLE_X, 1.45, RIFLE_Z, CAMO_OLIVE], // the handguard,
  [0.065, 0.05, 0.075, RIFLE_X, 1.36, RIFLE_Z, CAMO_STONE], // wrapped in strips
  [0.065, 0.05, 0.075, RIFLE_X, 1.52, RIFLE_Z, CAMO_BLACK],
  [0.028, 0.22, 0.028, RIFLE_X, 1.74, RIFLE_Z, GLOVE], // the barrel
  [0.055, 0.3, 0.055, RIFLE_X, 1.99, RIFLE_Z, '#3a3d38'], // the suppressor, above his shoulder
  [0.045, 0.36, 0.045, RIFLE_X, 1.24, RIFLE_Z - 0.07, GLOVE], // the scope, on the side away from him
  [0.065, 0.06, 0.065, RIFLE_X, 1.44, RIFLE_Z - 0.07, GLOVE],
  [0.058, 0.05, 0.058, RIFLE_X, 1.08, RIFLE_Z - 0.07, GLOVE],
  [0.07, 0.025, 0.025, RIFLE_X - 0.05, 1.15, RIFLE_Z + 0.02, BONE], // the bolt's handle, an antler's tine,
  [0.025, 0.05, 0.025, RIFLE_X - 0.08, 1.17, RIFLE_Z + 0.02, BONE], // forked at its end
  ...[0.72, 1.6].map((y): BoxPart => [0.062, 0.03, 0.075, RIFLE_X, y, RIFLE_Z, TWINE]), // where the sling is tied on
];
// the sling of baler twine, from his left shoulder to his right hip across his chest, in steps
const KAPAREN_SLING: BoxPart[] = [0, 1, 2, 3, 4].map(
  (i): BoxPart => [0.08, 0.11, 0.012, 0.16 - i * 0.075, 1.42 - i * 0.1, 0.138, TWINE],
);

// ---------- Knallen: the pedlar on a round, a draft ----------
// A pedlar from Borås who lives like a luffare (docs/plans/npc-drafts/knallen.md): short and wide under a carrying
// frame with a bundle taller than his head, goods hanging off it, each with a white price tag. From the art-director
// agent's design. His colour is the bundle's ochre oilcloth: nobody else wears it. The tag's white is his mark, as gold
// is a legendary's, not his colour: every white is someone's already. Tags go on goods only, never on him: Plåt-Pelle
// already priced himself.
const OCHRE = '#b47e2c',
  TOBACCO = '#6e5236', // the waistcoat
  OATMEAL = '#cbbd9f', // the shirt
  CORDUROY = '#4a4238',
  KNALLE_CAP = '#5c5248', // darker than the pensioner man's
  KNALLE_TWINE = '#cdb67a',
  TAG = '#f6f3ea',
  RAG_RUG = '#6f8a7a',
  TIN = '#9aa0a4',
  KETTLE = '#45484c',
  JUNIPER = '#9a6a3a',
  KNALLE_GREY = '#8a7f70', // his hair and beard: a brown grey, dark enough to read against the shirt
  KNALLE_BOOT = '#3b2a1e';
// a white card tag facing back (on the bundle's back) or out to a side (on its sides)
const tagBack = (x: number, y: number, z: number, w = 0.07, h = 0.09): BoxPart => [w, h, 0.01, x, y, z, TAG];
const tagSide = (x: number, y: number, z: number): BoxPart => [0.01, 0.09, 0.07, x, y, z, TAG];
// The bundle on its frame, with what hangs off it. The rug rolled across the top, wider than his shoulders, makes his
// outline a T from behind, and its tag, the biggest, swings at the middle of his back where the chase camera sees it.
const PACK_FRAME: BoxPart[] = [
  ...mirrored([0.05, 1.2, 0.05, 0.2, 1.45, -0.22, WOOD]), // the frame's uprights
  [0.5, 0.05, 0.3, 0, 1.0, -0.4, WOOD], // its shelf
  [0.56, 1.0, 0.42, 0, 1.53, -0.45, OCHRE], // the bundle in oilcloth,
  [0.58, 0.04, 0.44, 0, 1.3, -0.45, KNALLE_TWINE], // tied with twine
  [0.58, 0.04, 0.44, 0, 1.8, -0.45, KNALLE_TWINE],
];
const PACK_STRAPS: BoxPart[] = [
  ...mirrored([0.06, 0.1, 0.36, 0.12, 1.33, -0.04, VEST_LEATHER]), // the straps over his shoulders,
  ...mirrored([0.06, 0.3, 0.012, 0.12, 1.15, 0.166, VEST_LEATHER]), // and down his front
];
const PACK_RUG: BoxPart[] = [
  [0.7, 0.16, 0.16, 0, 2.11, -0.45, RAG_RUG], // the rag rug rolled across the top,
  ...mirrored([0.04, 0.165, 0.165, 0.24, 2.11, -0.45, OATMEAL]), // its stripes
  tagBack(0, 1.93, -0.67, 0.12, 0.16), // its tag, the biggest
];
// the bullfinch's nest in the rug's fold, at y = 0, for the rug or the bundle to lift
const NEST: BoxPart[] = [
  [0.12, 0.03, 0.12, 0.18, 0.015, -0.45, '#8a6e4b'], // the nest, and the bird on it,
  [0.07, 0.06, 0.09, 0.18, 0.06, -0.45, '#8a8a8e'], // grey,
  [0.06, 0.05, 0.01, 0.18, 0.05, -0.4, '#d9603b'], // the cock's red breast,
  [0.05, 0.05, 0.05, 0.18, 0.1, -0.41, '#1f1f1f'], // a black cap
  [0.02, 0.06, 0.03, 0.18, 0.05, -0.505, '#1f1f1f'], // and tail
];
const lifted = (parts: BoxPart[], dx: number, dy: number, dz: number) =>
  parts.map((q): BoxPart => [q[0], q[1], q[2], q[3] + dx, q[4] + dy, q[5] + dz, q[6]]);
const PACK_BELL: BoxPart[] = [
  [0.02, 0.04, 0.02, -0.33, 2.04, -0.45, TIN], // the tin cowbell, off the rug's end
  [0.07, 0.09, 0.06, -0.33, 1.98, -0.45, TIN],
];
const PACK_GOODS: BoxPart[] = [
  [0.16, 0.14, 0.16, 0.36, 1.25, -0.45, KETTLE], // the kettle on his left,
  [0.1, 0.04, 0.04, 0.46, 1.24, -0.45, KETTLE], // its spout
  tagSide(0.445, 1.12, -0.45),
  [0.1, 0.18, 0.12, -0.36, 1.1, -0.42, KNALLE_BOOT], // a pair of boots by their laces, on his right
  [0.1, 0.18, 0.12, -0.36, 1.06, -0.54, KNALLE_BOOT],
  tagSide(-0.415, 0.94, -0.48),
  [0.015, 0.08, 0.015, 0.12, 1.04, -0.68, KETTLE], // a kerosene lamp off the back
  [0.1, 0.14, 0.1, 0.12, 0.93, -0.68, '#e6c66a'],
  tagBack(0.12, 0.8, -0.7),
];
const NEST_ON_RUG = lifted(NEST, 0, 2.19, 0);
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
const knallekapp = (x: number, y0: number, z: number): BoxPart[] => [
  [0.045, 1.9, 0.045, x, y0 + 0.95, z, JUNIPER], // the shaft, 1.9 m,
  [0.07, 0.06, 0.07, x + 0.02, y0 + 1.6, z, JUNIPER], // a knot,
  ...[-1, 1].map((sd): BoxPart => [0.03, 0.14, 0.03, x + sd * 0.07, y0 + 1.95, z, JUNIPER]), // the fork,
  [0.17, 0.03, 0.045, x, y0 + 1.88, z, JUNIPER],
  [0.12, 0.12, 0.12, x, y0 + 1.97, z, FLOAT_GLASS], // the glass float in it,
  [0.13, 0.015, 0.13, x, y0 + 1.97, z, KNALLE_TWINE], // in its old net of twine
  [0.055, 0.2, 0.055, x, y0 + 0.95, z, OCHRE], // the grip,
  [0.05, 0.05, 0.05, x, y0 + 0.025, z, STEEL], // a steel ferrule
  tagBack(x, y0 + 0.79, z + 0.03),
];
// Planted in his right hand as he walks: the arm down and a little forward to the grip.
const KNALLEN_AT_REST: BoxPart[] = [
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
const KNALLEN_LEFT_ARM: BoxPart[] = [
  [0.12, 0.46, 0.14, 0.31, 1.04, 0, OATMEAL],
  [0.1, 0.1, 0.11, 0.31, 0.77, 0.01, SKIN],
];

// ---------- Dragen: Knallen's old bandmate, a draft ----------
// The guitarist of the sleaze band the two of them had in Borås in the 80s, who still walks the round with Knallen and
// plays at the stops while Knallen sells: the music draws the crowd. A goblin of a man, 1.4 m: a big head with big ears
// and a big nose, arms that reach his knees, pointed boots, and a guitar on his back taller than he is, which is the
// joke. The long stringy hair of those days is still dyed black, but he's stopped keeping up: grey grows through it in
// streaks. His colour is the guitar's burgundy, on his scarf too: nobody else wears it. Not yet shown to the
// art-director agent.
const BURGUNDY = '#8e3b5a',
  DRAGEN_SHIRT = '#45474d', // a band shirt washed to grey
  DRAGEN_JEANS = '#3a3d44', // black jeans, lifted off the ink like every dark cloth
  DRAGEN_BOOT = '#4a3a30',
  DRAGEN_BLACK = '#36343a', // dyed black, lifted off the ink
  DRAGEN_GREY = '#9a958c'; // what grows through it
const DRAGEN_HAIR: BoxPart[] = [
  [0.31, 0.05, 0.29, 0, 1.385, 0.05, DRAGEN_BLACK], // a thin top, parted in the middle,
  ...mirrored([0.12, 0.04, 0.28, 0.085, 1.415, 0.05, DRAGEN_BLACK]),
  ...[-0.09, -0.02, 0.06].map(
    (x, i): BoxPart => [0.05, 0.05 + i * 0.01, 0.02, x, 1.335 - i * 0.005, 0.2, i === 1 ? DRAGEN_GREY : DRAGEN_BLACK],
  ), // a ragged fringe, above his eyes,
  ...[-0.12, -0.06, 0, 0.06, 0.12].map(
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
    [0.05, 0.36, 0.08, sd * 0.17, 1.2, -0.03, DRAGEN_BLACK], // and down each side, the ears poking out between,
    [0.05, 0.44, 0.05, sd * 0.17, 1.13, 0.12, sd > 0 ? DRAGEN_GREY : DRAGEN_BLACK],
  ]),
];
// the guitar on his back, its headstock over his head, on a strap across his chest in steps
const DRAGEN_GUITAR: BoxPart[] = [
  [0.42, 0.26, 0.08, 0.03, 0.6, -0.16, BURGUNDY], // the body, wide at the bottom,
  [0.32, 0.2, 0.08, 0.03, 0.82, -0.16, BURGUNDY], // narrower at the top,
  [0.16, 0.1, 0.081, 0.07, 0.64, -0.16, '#2b2c2e'], // its pickguard,
  [0.06, 0.6, 0.04, 0.03, 1.22, -0.16, '#6b4a30'], // the neck,
  [0.08, 0.14, 0.04, 0.03, 1.59, -0.16, BURGUNDY], // the headstock
];
const DRAGEN_STRAP: BoxPart[] = [0, 1, 2, 3, 4].map(
  (i): BoxPart => [0.07, 0.09, 0.012, 0.14 - i * 0.07, 0.98 - i * 0.08, 0.126, '#2b2c2e'],
);
const DRAGEN_ARMS: BoxPart[] = [
  ...mirrored([0.08, 0.48, 0.09, 0.2, 0.78, 0.04, DRAGEN_SHIRT]), // arms to his knees,
  ...mirrored([0.09, 0.09, 0.09, 0.2, 0.5, 0.05, SKIN]),
];
// the people who have moved into the game (src/game/cast/): their data is the game's, and the tables below leave them out
const IN_GAME = {
  [BodyKind.KIOSK_KEEPER]: (armed: boolean) => kioskKeeper(armed),
  [BodyKind.KIOSK_KEEPER_NIGHT]: () => KIOSK_KEEPER_NIGHT,
} as const;
type DraftKind = Exclude<AnyKind, keyof typeof IN_GAME>;

const BODIES: Record<DraftKind, CastBody> = {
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
      [0.68, 0.36, 0.44, 0, 1.27, 0, '#f07a22'], // 3 cm proud of the jacket, or its corners' ink shows through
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
      [0.215, 0.03, 0.325, 0, -0.905, 0.05, EPA_GREEN], // a green sole: the gang's shoe
    ],
    body: [
      [0.4, 0.12, 0.24, 0, 0.94, 0, '#3a3d44'],
      [0.42, 0.58, 0.26, 0, 1.21, 0, '#25272b'],
      [0.42, 0.12, 0.26, 0, 1.46, 0.03, '#25272b'],
      ...mirrored([0.12, 0.62, 0.15, 0.27, 1.17, 0, '#25272b']),
      ...mirrored([0.1, 0.09, 0.11, 0.27, 0.82, 0.02, SKIN]),
      [0.065, 0.14, 0.065, 0.27, 0.8, 0.09, EPA_GREEN],
      [0.25, 0.26, 0.24, 0, 1.58, 0.04, SKIN],
      [0.33, 0.32, 0.3, 0, 1.6, -0.02, '#25272b'],
      [0.22, 0.02, 0.12, 0, 1.7, 0.2, '#1b1b1b'],
      [0.26, 0.08, 0.01, 0, 1.3, 0.131, EPA_GREEN], // the gang's green stripe, 8 cm so it reads at 20 m
      ...mirrored([0.02, 0.16, 0.02, 0.06, 1.36, 0.14, EPA_GREEN]), // green drawstrings
    ],
  },
  // The EPA gang goes about in threes: dark hoodies, spotless white trainers and one green stripe each. 1.62 m, a
  // cropped puffer, wide on top over slim legs and platform trainers, a balaclava in the gang's green and a ponytail
  // out the back. She is nobody real, and no act's look: the balaclava is hers.
  [BodyKind.EPA_GIRL]: {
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
  // 1.17 m with the cap: the child's frame in his big brother's clothes. He copies him: the same green can (soda),
  // the cap on backwards and a size too big, a hoodie to mid-thigh.
  [BodyKind.EPA_KID]: {
    hipY: 0.45,
    legX: 0.07,
    leg: [
      [0.13, 0.36, 0.15, 0, -0.18, 0, '#3a3d44'],
      [0.15, 0.1, 0.24, 0, -0.4, 0.03, '#ececec'],
      [0.155, 0.025, 0.245, 0, -0.4375, 0.03, EPA_GREEN],
    ],
    body: [
      [0.4, 0.46, 0.26, 0, 0.66, 0, '#25272b'],
      [0.26, 0.1, 0.1, 0, 0.86, -0.15, '#25272b'],
      [0.2, 0.08, 0.01, 0, 0.74, 0.131, EPA_GREEN],
      ...EPA_KID_AT_REST,
      [0.25, 0.25, 0.24, 0, 0.99, 0, SKIN],
      [0.29, 0.08, 0.27, 0, 1.13, 0, '#1b1b1b'],
      [0.2, 0.02, 0.12, 0, 1.105, -0.19, EPA_GREEN], // a green brim, facing the chase camera behind him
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
      [0.08, 0.3, 0.06, 0.1, 0.78, -0.15, '#b5562a'], // a fox tail on his belt, as on his car's aerial
      [0.07, 0.07, 0.05, 0.1, 0.6, -0.15, '#f2f0ea'],
    ],
  },
  // The short adults, beside the children in the crowd (decided). Short is only height and a
  // smaller frame: each stands at adult proportions (a head a sixth of the height, not a child's quarter) and has a
  // grown-up's job in their family, and a signature about that job, never about size.
  // 1.50 m with the cap, a grown member of the gang: the speaker on his shoulder, white with the gang's green at its
  // ends, the elbow out holding it. A cap worn forward, a fuzz of a moustache, the EPA's key in his hand and a snus
  // tin's ring worn into his back pocket.
  [BodyKind.EPA_SHORT]: {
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
  // 1.48 m with the cap, a triangle: the hunting club's old hand in its olive, the jacket flared at the hem, the
  // jägare's hat green in her rubber boots, binoculars on her chest and the coffee in her hand. The club's orange on
  // top, ear flaps out, a grey bun under it, and her seat pad on its elastic over her backside, for the morning on the
  // stand.
  [BodyKind.JAGARE_SHORT]: {
    hipY: 0.7,
    legX: 0.09,
    leg: [
      [0.15, 0.58, 0.17, 0, -0.29, 0, '#5a5345'],
      [0.17, 0.3, 0.26, 0, -0.55, 0.03, '#2f3a24'],
    ],
    body: [
      [0.5, 0.22, 0.32, 0, 0.66, 0, '#3a4529'], // the jacket's hem, wider than her shoulders
      [0.42, 0.42, 0.28, 0, 0.98, 0, '#3a4529'],
      [0.43, 0.025, 0.29, 0, 0.79, 0, '#1b1b1b'], // the seat pad's elastic
      [0.3, 0.3, 0.04, 0, 0.66, -0.18, '#f07a22'], // the seat pad
      ...mirrored([0.11, 0.44, 0.14, 0.26, 0.97, 0, '#3a4529']),
      ...mirrored([0.09, 0.08, 0.1, 0.26, 0.72, 0.02, SKIN]),
      ...mirrored([0.06, 0.1, 0.07, 0.04, 1.05, 0.17, '#1b1b1b']), // binoculars
      [0.07, 0.22, 0.07, 0.26, 0.62, 0.08, '#9aa0a6'], // the thermos,
      [0.08, 0.05, 0.08, 0.26, 0.75, 0.08, '#3a4529'], // its cup in the club's olive
      [0.09, 0.04, 0.09, 0, 1.21, 0, SKIN],
      [0.22, 0.22, 0.21, 0, 1.33, 0.01, SKIN],
      [0.22, 0.1, 0.03, 0, 1.37, -0.11, '#b8b2a8'],
      [0.1, 0.1, 0.08, 0, 1.37, -0.14, '#b8b2a8'], // the grey bun
      [0.24, 0.07, 0.23, 0, 1.45, 0.01, '#f07a22'], // the cap,
      [0.2, 0.02, 0.1, 0, 1.42, 0.165, '#f07a22'],
      ...mirrored([0.03, 0.12, 0.12, 0.125, 1.37, 0, '#f07a22']), // its ear flaps
    ],
  },
  // 1.70 m with the mullet, a pear: Wagge's sidekick Conny, wide at the hips with the belly out front and short legs,
  // the opposite of his inverted triangle. The pair's cream tee, too short now, so a strip of belly shows over the
  // belt; a dark denim vest that won't close over it, with the rust fox of his mate's tail sewn on the back, where the
  // chase camera sees it.
  [BodyKind.RAGGARE_CONNY]: {
    hipY: 0.72,
    legX: 0.13,
    leg: [
      [0.2, 0.6, 0.22, 0, -0.3, 0, '#3d5a85'],
      [0.23, 0.07, 0.25, 0, -0.55, 0, '#8fa9cc'],
      [0.21, 0.12, 0.3, 0, -0.66, 0.04, '#1b1b1b'],
    ],
    body: [
      [0.5, 0.12, 0.32, 0, 0.7, 0, '#3d5a85'], // a wide seat: the pear's bottom
      [0.5, 0.05, 0.34, 0, 0.785, 0, '#1b1b1b'],
      [0.36, 0.05, 0.1, 0, 0.815, 0.2, SKIN], // the tee rides up: a strip of belly over the belt
      [0.48, 0.56, 0.34, 0, 1.11, 0, '#f2f0ea'],
      [0.4, 0.3, 0.12, 0, 0.98, 0.21, '#f2f0ea'], // the belly, out past the vest side-on
      [0.56, 0.44, 0.29, 0, 1.08, -0.045, '#2b3f60'], // the vest, open in front
      ...mirrored([0.12, 0.42, 0.08, 0.21, 1.08, 0.14, '#2b3f60']),
      [0.22, 0.18, 0.01, 0, 1.12, -0.195, '#b5562a'], // the fox on his back
      ...mirrored([0.05, 0.06, 0.01, 0.075, 1.24, -0.195, '#b5562a']), // its ears, so it reads as a fox
      ...mirrored([0.2, 0.16, 0.17, 0.33, 1.31, 0, '#f2f0ea']),
      ...mirrored([0.13, 0.34, 0.14, 0.35, 1.06, 0, SKIN]),
      ...mirrored([0.12, 0.09, 0.13, 0.35, 0.845, 0, SKIN]),
      [0.14, 0.04, 0.14, 0, 1.41, 0, SKIN], // hardly a neck
      [0.27, 0.24, 0.27, 0, 1.55, 0.01, SKIN],
      [0.29, 0.04, 0.28, 0, 1.68, 0, '#b89a62'],
      [0.25, 0.22, 0.06, 0, 1.5, -0.14, '#b89a62'], // the mullet, down to the vest's collar
    ],
  },
  // 2.53 m with the mullet, the raggare pair fused: Conny on Wagge's shoulders, one fighter two storeys tall. Wagge is
  // the legs and the gas, his hands on Conny's shins; Conny steers and aims. He changes gear on Wagge's quiff with his
  // left hand, his belly resting on Wagge's crown. His right hand aims an old chrome car horn. A radiator hose runs
  // down the outside to an oil funnel taped to the seat of Wagge's jeans: Wagge's gas comes out of Conny's horn, as
  // one dansband chord. Only the two of them together can do that. Wagge's legs and turn-ups, both cream tees, the rust
  // fox on Conny's back and the fox tail on Wagge's belt. Chrome, never brass: gold is only for legendary weapons. From
  // the art-director agent's design.
  [BodyKind.RAGGARE_FUSION]: {
    hipY: 0.9,
    legX: 0.11,
    leg: [
      [0.18, 0.76, 0.2, 0, -0.38, 0, '#3d5a85'],
      [0.21, 0.07, 0.23, 0, -0.71, 0, '#8fa9cc'],
      [0.2, 0.14, 0.3, 0, -0.83, 0.04, '#1b1b1b'],
    ],
    body: [
      // Wagge, the ground floor
      [0.38, 0.08, 0.24, 0, 0.93, 0, '#1b1b1b'],
      [0.38, 0.26, 0.24, 0, 1.1, 0, '#f2f0ea'],
      [0.6, 0.34, 0.28, 0, 1.39, 0, '#f2f0ea'],
      ...mirrored([0.15, 0.22, 0.17, 0.36, 1.43, 0, '#f2f0ea']),
      ...mirrored([0.12, 0.12, 0.3, 0.36, 1.27, 0.07, SKIN]), // arms forward, the elbows under the sleeves,
      ...mirrored([0.1, 0.11, 0.1, 0.34, 1.3, 0.25, SKIN]), // hands on Conny's shins
      [0.12, 0.06, 0.12, 0, 1.58, 0, SKIN],
      [0.26, 0.27, 0.26, 0, 1.71, 0, SKIN],
      [0.28, 0.14, 0.24, 0, 1.79, -0.03, '#1a1614'],
      [0.24, 0.12, 0.16, 0, 1.89, 0.08, '#1a1614'], // the quiff pokes out under Conny's belly
      [0.2, 0.06, 0.1, 0, 1.88, 0.18, '#1a1614'],
      [0.08, 0.3, 0.06, 0.1, 0.78, -0.15, '#b5562a'], // his fox tail stays on his belt
      // the gas: an oil funnel taped to the seat of his jeans, a radiator hose round his hip and up the outside
      [0.14, 0.12, 0.08, -0.12, 0.84, -0.16, '#b8bcc0'],
      [0.38, 0.05, 0.05, -0.285, 0.92, -0.2, '#1b1b1b'],
      [0.05, 1.44, 0.05, -0.45, 1.64, -0.2, '#1b1b1b'],
      [0.07, 0.03, 0.07, -0.45, 0.95, -0.2, '#b8bcc0'], // a hose clamp at each end, as every hose in the drafts has
      [0.07, 0.03, 0.07, -0.45, 2.33, -0.2, '#b8bcc0'],
      [0.07, 0.07, 0.32, -0.45, 2.33, -0.04, '#b8bcc0'], // into the chrome horn,
      [0.2, 0.2, 0.1, -0.45, 2.33, 0.17, '#b8bcc0'], // its bell aimed past Conny's ear
      // Conny, the upper floor: seated behind Wagge's head, thighs over his shoulders, shins down his chest
      [0.46, 0.14, 0.26, 0, 1.63, -0.28, '#3d5a85'],
      ...mirrored([0.15, 0.14, 0.38, 0.21, 1.63, -0.03, '#3d5a85']),
      ...mirrored([0.15, 0.36, 0.14, 0.21, 1.42, 0.22, '#3d5a85']),
      ...mirrored([0.17, 0.1, 0.26, 0.21, 1.19, 0.27, '#1b1b1b']),
      [0.48, 0.55, 0.34, 0, 1.975, -0.32, '#f2f0ea'],
      [0.4, 0.26, 0.14, 0, 2.0, -0.08, '#f2f0ea'], // the belly, resting on Wagge's crown
      [0.56, 0.44, 0.3, 0, 1.98, -0.36, '#2b3f60'], // the vest, 2 cm proud of the tee behind
      [0.22, 0.18, 0.01, 0, 2.02, -0.515, '#b5562a'], // the fox on his back, for the chase camera
      ...mirrored([0.05, 0.06, 0.01, 0.075, 2.14, -0.515, '#b5562a']),
      ...mirrored([0.2, 0.16, 0.17, 0.33, 2.17, -0.32, '#f2f0ea']),
      [0.13, 0.2, 0.14, 0.35, 2.0, -0.32, SKIN], // his left arm down,
      [0.12, 0.1, 0.46, 0.34, 1.93, -0.06, SKIN], // forward,
      [0.12, 0.11, 0.1, 0.23, 1.91, 0.11, SKIN_SHADE], // the hand on the quiff, his gear knob
      [0.12, 0.1, 0.26, -0.36, 2.2, -0.14, SKIN], // his right forearm forward,
      [0.11, 0.08, 0.1, -0.42, 2.255, 0, SKIN], // the hand under the horn: he aims it
      [0.27, 0.24, 0.27, 0, 2.37, -0.3, SKIN], // hardly a neck, as ever
      [0.29, 0.04, 0.28, 0, 2.51, -0.31, '#b89a62'],
      [0.25, 0.22, 0.06, 0, 2.36, -0.45, '#b89a62'], // the mullet, down to the collar
      // his grin, drawn here, as the face kit draws Wagge's (MOUTH is declared below BODIES, so its value is written out)
      ...mirrored([0.046, 0.043, 0.01, 0.059, 2.389, -0.16, INK]),
      [0.135, 0.029, 0.01, 0, 2.305, -0.16, '#5a3a30'],
      [0.116, 0.0145, 0.01, 0, 2.311, -0.157, '#f2efe6'],
    ],
  },
  // 1.97 m with the quiff and stooped like the pensioners, each part higher up sitting further forward: the raggare's
  // legend, retired, a tribute to Småland's raggare rock, invented, with none of a real singer's name, face or lyrics:
  // a mix of the stage characters raggare rock is full of, and nobody real. A black
  // leather jacket open over the pair's cream tee, Wagge's turn-ups, and snakeskin boots. Pigga Pensionärer's lilac
  // windbreaker is knotted round his waist, with the club's pin on his lapel. Where the club has a walker, he has a
  // chrome mic stand for a walking stick, the mic still on top at mouth height, and a fox tail tied to its clip as on a
  // car's aerial. A grey quiff, Wagge's copied from it, and reading glasses pushed up on it over the sunglasses. Chrome
  // and steel, never gold. From the art-director agent's design.
  [BodyKind.RAGGARE_LEGEND]: {
    hipY: 0.92,
    legX: 0.1,
    leg: [
      [0.15, 0.74, 0.17, 0, -0.37, 0, '#3d5a85'],
      [0.17, 0.07, 0.19, 0, -0.71, 0, '#8fa9cc'], // Wagge's turn-ups
      [0.15, 0.18, 0.3, 0, -0.83, 0.05, '#9c9470'], // snakeskin boots, pale python,
      [0.155, 0.03, 0.305, 0, -0.86, 0.05, '#4a4434'], // banded dark across the instep
    ],
    body: [
      [0.4, 0.1, 0.25, 0, 0.94, 0, '#7d6a86'], // the club's lilac windbreaker, knotted round his waist,
      [0.34, 0.3, 0.04, 0, 0.8, -0.145, '#7d6a86'], // its back hanging over the seat of his jeans,
      [0.14, 0.1, 0.06, 0, 0.92, 0.15, '#7d6a86'], // the sleeves' knot in front
      [0.38, 0.07, 0.23, 0, 1.025, 0.01, '#f2f0ea'], // the cream tee, out under the jacket all round
      [0.42, 0.28, 0.26, 0, 1.2, 0.02, '#24201e'], // the leather jacket,
      [0.14, 0.28, 0.01, 0, 1.2, 0.155, '#f2f0ea'], // open over the tee,
      [0.52, 0.24, 0.28, 0, 1.44, 0.08, '#24201e'], // stooped forward at the shoulders
      [0.16, 0.24, 0.01, 0, 1.44, 0.225, '#f2f0ea'],
      [0.32, 0.08, 0.07, 0, 1.58, -0.03, '#24201e'], // the collar turned up
      [0.05, 0.05, 0.01, 0.13, 1.47, 0.225, '#ece8e0'], // the club's pin on a rocker's lapel
      [0.13, 0.54, 0.15, 0.3, 1.27, 0.08, '#24201e'], // his left arm down,
      [0.1, 0.09, 0.11, 0.3, 0.955, 0.09, SKIN],
      [0.13, 0.3, 0.15, -0.3, 1.39, 0.08, '#24201e'], // his right upper arm,
      [0.12, 0.11, 0.26, -0.31, 1.2, 0.2, '#24201e'], // the forearm forward,
      [0.1, 0.1, 0.1, -0.32, 1.2, 0.36, SKIN], // the hand on the stand, high, as on a shepherd's crook
      [0.2, 0.03, 0.2, -0.32, 0.015, 0.36, '#2a2a2a'], // the mic stand: its heavy round foot,
      [0.025, 1.56, 0.025, -0.32, 0.78, 0.36, '#b8bcc0'], // the chrome pole,
      [0.045, 0.15, 0.045, -0.32, 1.635, 0.36, '#1b1b1b'], // the mic, still on it,
      [0.075, 0.075, 0.075, -0.32, 1.7475, 0.36, '#9aa0a6'], // its grille at mouth height: always about to sing
      [0.06, 0.22, 0.05, -0.32, 1.44, 0.395, '#b5562a'], // a fox tail tied to the clip, as on a car's aerial
      [0.05, 0.05, 0.045, -0.32, 1.305, 0.395, '#f2f0ea'],
      [0.1, 0.07, 0.1, 0, 1.585, 0.14, SKIN],
      [0.24, 0.26, 0.24, 0, 1.73, 0.16, SKIN],
      [0.26, 0.12, 0.22, 0, 1.84, 0.13, '#bdb8ae'], // grey hair, combed back,
      [0.22, 0.14, 0.06, 0, 1.72, 0.03, '#bdb8ae'], // into a ducktail at the nape
      [0.22, 0.11, 0.14, 0, 1.915, 0.24, '#bdb8ae'], // the quiff, Wagge's original,
      [0.18, 0.06, 0.09, 0, 1.9, 0.335, '#bdb8ae'], // its hook over the face
      ...mirrored([0.07, 0.035, 0.01, 0.045, 1.95, 0.315, '#9aa0a6']), // reading glasses pushed up on the quiff
      // sunglasses at night, clear of the nose so neither buries an edge in the other
      ...mirrored([0.08, 0.05, 0.01, 0.065, 1.758, 0.285, '#1b1b1b']),
      [0.05, 0.015, 0.01, 0, 1.775, 0.285, '#1b1b1b'],
    ],
  },
  // 1.86 m with the backcombed hair, a straight column on narrow shoulders: she rides in the raggare's passenger seat.
  // His cream tee under a cropped leather jacket, his turn-ups, a headscarf the colour of his fox tail; the cat-eye
  // sunglasses are hers alone.
  [BodyKind.RAGGARE_BRUD]: {
    hipY: 0.86,
    legX: 0.09,
    leg: [
      [0.15, 0.76, 0.17, 0, -0.38, 0, '#3d5a85'],
      [0.17, 0.07, 0.19, 0, -0.71, 0, '#8fa9cc'],
      [0.15, 0.1, 0.25, 0, -0.81, 0.04, '#1b1b1b'],
    ],
    body: [
      [0.34, 0.1, 0.22, 0, 0.88, 0, '#3d5a85'],
      [0.36, 0.08, 0.22, 0, 0.97, 0, '#f2f0ea'],
      [0.42, 0.36, 0.24, 0, 1.17, 0, '#24201e'], // the leather jacket, cropped
      [0.14, 0.3, 0.01, 0, 1.12, 0.125, '#f2f0ea'],
      [0.3, 0.07, 0.06, 0, 1.38, -0.09, '#24201e'], // the collar turned up
      ...mirrored([0.12, 0.4, 0.14, 0.27, 1.13, 0, '#24201e']),
      ...mirrored([0.09, 0.08, 0.1, 0.27, 0.89, 0.01, SKIN]),
      [0.1, 0.06, 0.1, 0, 1.38, 0, SKIN],
      [0.24, 0.26, 0.24, 0, 1.53, 0, SKIN],
      [0.26, 0.18, 0.08, 0, 1.56, -0.1, '#f0d98c'],
      ...mirrored([0.03, 0.14, 0.2, 0.13, 1.57, -0.02, '#f0d98c']),
      [0.27, 0.16, 0.25, 0, 1.73, -0.01, '#f0d98c'], // the backcombed hair
      [0.21, 0.06, 0.2, 0, 1.83, -0.02, '#f0d98c'],
      [0.28, 0.04, 0.26, 0, 1.68, -0.01, '#b5562a'], // a headscarf in his fox's colour
      [0.06, 0.12, 0.03, 0, 1.6, -0.135, '#b5562a'],
      // the cat-eye sunglasses, at eye height: lower, they read as a moustache
      [0.2, 0.04, 0.01, 0, 1.585, 0.126, '#1b1b1b'],
      ...mirrored([0.04, 0.03, 0.01, 0.1, 1.615, 0.126, '#1b1b1b']),
    ],
  },
  // 1.87 m, upright and thin where she stoops: the pensioners' club's lilac windbreaker with its cream band, a flat
  // cap, two walking poles, and a thermos in the rucksack with a cup the blue of her rollator: the walk is to the fika.
  // The club is made up (no real organisation's name or badge).
  [BodyKind.PENSIONER_MAN]: {
    hipY: 0.96,
    legX: 0.09,
    leg: [
      [0.14, 0.86, 0.16, 0, -0.43, 0, '#b8a48c'],
      [0.15, 0.1, 0.27, 0, -0.91, 0.05, '#2a2420'],
    ],
    body: [
      [0.34, 0.1, 0.2, 0, 0.97, 0, '#b8a48c'],
      [0.4, 0.56, 0.24, 0, 1.28, 0, '#7d6a86'],
      [0.41, 0.08, 0.25, 0, 1.42, 0, '#ece8e0'],
      [0.05, 0.05, 0.01, 0.1, 1.32, 0.125, '#ece8e0'],
      ...mirrored([0.11, 0.56, 0.14, 0.26, 1.26, 0, '#7d6a86']),
      ...mirrored([0.09, 0.09, 0.1, 0.26, 0.93, 0.02, SKIN]),
      [0.09, 0.06, 0.09, 0, 1.55, 0, SKIN],
      [0.23, 0.26, 0.23, 0, 1.69, 0.01, SKIN],
      ...mirrored([0.03, 0.06, 0.14, 0.12, 1.76, -0.03, '#ece8e0']),
      [0.25, 0.06, 0.26, 0, 1.84, -0.01, '#6b6660'], // the flat cap
      [0.22, 0.025, 0.1, 0, 1.82, 0.16, '#6b6660'],
      ...mirrored([0.025, 0.92, 0.025, 0.26, 0.46, 0.06, '#9aa0a6']), // walking poles
      ...mirrored([0.04, 0.12, 0.04, 0.26, 0.97, 0.06, '#1b1b1b']),
      ...mirrored([0.05, 0.04, 0.045, 0.26, 1.04, 0.06, '#7d6a86']),
      [0.3, 0.34, 0.14, 0, 1.28, -0.19, '#3a4458'], // the rucksack
      [0.07, 0.2, 0.07, 0.17, 1.38, -0.2, '#b8bcc0'], // the thermos
      [0.08, 0.05, 0.08, 0.17, 1.5, -0.2, '#2f5fa8'],
    ],
  },
  // The ordinary villagers: shared neutrals only, no family's colour, so the families stand out against them.
  // 1.78 m with the bun, upright behind a big Swedish pram: a grey parka to mid-thigh, both hands on the bar. The pram
  // is a solid block where the pensioner's walker is an open frame, so the two read apart side-on.
  [BodyKind.PRAM_PARENT]: {
    hipY: 0.82,
    legX: 0.09,
    leg: [
      [0.15, 0.72, 0.17, 0, -0.36, 0, '#2e2f33'],
      [0.15, 0.1, 0.27, 0, -0.77, 0.04, '#3a3532'],
    ],
    body: [
      [0.44, 0.32, 0.28, 0, 0.8, 0, '#6a6e72'], // the parka, to mid-thigh
      [0.42, 0.42, 0.26, 0, 1.17, 0, '#6a6e72'],
      ...mirrored([0.12, 0.26, 0.14, 0.27, 1.24, 0.02, '#6a6e72']),
      ...mirrored([0.1, 0.1, 0.3, 0.25, 1.06, 0.2, '#6a6e72']),
      ...mirrored([0.09, 0.08, 0.09, 0.25, 1.04, 0.38, SKIN]),
      [0.1, 0.06, 0.1, 0, 1.39, 0, SKIN],
      [0.24, 0.26, 0.24, 0, 1.53, 0.01, SKIN],
      [0.26, 0.05, 0.26, 0, 1.66, 0, '#5a4030'],
      [0.26, 0.2, 0.06, 0, 1.56, -0.11, '#5a4030'],
      [0.12, 0.1, 0.12, 0, 1.73, -0.04, '#5a4030'], // the bun
      [0.54, 0.04, 0.04, 0, 1.02, 0.42, '#1b1b1b'], // the pram: its bar,
      ...mirrored([0.03, 0.3, 0.03, 0.24, 0.88, 0.45, '#9aa0a6']),
      [0.42, 0.3, 0.7, 0, 0.6, 0.82, '#34373b'], // the cot,
      [0.44, 0.3, 0.32, 0, 0.88, 0.63, '#b9ad94'], // its hood,
      [0.44, 0.05, 0.36, 0, 0.765, 0.99, '#ece6d8'], // and a sheepskin spilling over the edge, as every Swedish pram has
      ...mirrored([0.03, 0.04, 0.66, 0.2, 0.43, 0.82, '#9aa0a6']),
      ...mirrored([0.05, 0.4, 0.4, 0.22, 0.2, 0.55, '#1b1b1b']),
      ...mirrored([0.05, 0.4, 0.4, 0.22, 0.2, 1.1, '#1b1b1b']),
    ],
  },
  // 1.73 m with the mössa, short and wide with her hands on her hips: the elbows cut two holes in the outline, which
  // nobody else has. A blåställ's bib and braces over a brown flannel shirt, sleeves rolled, wellies to the knee, and a
  // straw in the corner of her mouth.
  [BodyKind.FARMER]: {
    hipY: 0.76,
    legX: 0.13,
    leg: [
      [0.22, 0.5, 0.24, 0, -0.25, 0, '#3e4a5e'],
      [0.25, 0.34, 0.3, 0, -0.59, 0.03, '#2b2b2b'], // wellies
    ],
    body: [
      [0.52, 0.14, 0.3, 0, 0.78, 0, '#3e4a5e'],
      [0.5, 0.4, 0.3, 0, 1.04, 0, '#3e4a5e'],
      [0.48, 0.2, 0.28, 0, 1.32, 0, '#7a5a40'],
      [0.3, 0.2, 0.02, 0, 1.31, 0.145, '#3e4a5e'], // the bib
      ...mirrored([0.06, 0.2, 0.3, 0.15, 1.33, 0, '#3e4a5e']), // the braces
      ...mirrored([0.12, 0.1, 0.16, 0.3, 1.37, 0, '#7a5a40']),
      ...mirrored([0.13, 0.24, 0.15, 0.4, 1.25, 0, '#7a5a40']),
      ...mirrored([0.12, 0.1, 0.12, 0.38, 1.08, 0, SKIN]), // forearms in to the hips, sleeves rolled,
      ...mirrored([0.09, 0.12, 0.13, 0.28, 1.08, 0, SKIN_SHADE]), // the hands on the hips: mittens, not shoulder pads
      [0.12, 0.05, 0.12, 0, 1.445, 0, SKIN],
      [0.26, 0.24, 0.25, 0, 1.57, 0.01, SKIN],
      [0.27, 0.12, 0.06, 0, 1.56, -0.11, '#a88c60'],
      [0.28, 0.1, 0.27, 0, 1.68, 0, '#cfc6b4'], // a knitted mössa, pulled down to the brows
      [0.29, 0.04, 0.28, 0, 1.65, 0, '#b8ae9a'],
      [0.018, 0.018, 0.16, 0.04, 1.505, 0.2, '#cdb67a'], // the straw
    ],
  },
  // 1.81 m, the thinnest in the village: tights under shorts, fists at his chest and elbows back, so side-on his
  // forearms stick forward as nobody else's do. Bald under a sweatband; a reflex on the zip, as his mother told him.
  [BodyKind.JOGGER]: {
    hipY: 0.95,
    legX: 0.09,
    leg: [
      [0.12, 0.85, 0.14, 0, -0.425, 0, '#1f2023'],
      [0.14, 0.12, 0.29, 0, -0.89, 0.05, '#55595f'], // grey trainers: white ones are the EPA gang's
    ],
    body: [
      [0.32, 0.22, 0.2, 0, 0.9, 0, '#2e3136'],
      [0.36, 0.52, 0.22, 0, 1.26, 0, '#5d6268'],
      ...mirrored([0.1, 0.26, 0.12, 0.23, 1.36, -0.02, '#5d6268']),
      ...mirrored([0.09, 0.09, 0.26, 0.23, 1.2, 0.1, '#5d6268']),
      ...mirrored([0.08, 0.08, 0.08, 0.23, 1.2, 0.26, SKIN_DARK]),
      [0.09, 0.06, 0.09, 0, 1.55, 0, SKIN_DARK],
      [0.23, 0.25, 0.23, 0, 1.68, 0.01, SKIN_DARK],
      [0.245, 0.05, 0.245, 0, 1.76, 0.01, '#d6d3cc'], // the sweatband
      [0.07, 0.07, 0.01, 0.05, 1.36, 0.116, '#e8ecef'], // a reflex on the zip pull
    ],
  },
  // 1.90 m, tall and narrow: a light coat to the knee with a scarf, a coffee to go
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
      // a Vättern-teal scarf: dark red at the neck would read as blood beside the pink-red gegga
      [0.3, 0.1, 0.3, 0, 1.56, 0, '#2e6b6e'],
      [0.09, 0.34, 0.03, 0.08, 1.36, 0.15, '#2e6b6e'],
      ...mirrored([0.13, 0.64, 0.16, 0.3, 1.25, 0, '#c9a97e']),
      ...mirrored([0.1, 0.09, 0.11, 0.3, 0.89, 0, SKIN]),
      [0.08, 0.12, 0.08, -0.3, 0.88, 0.09, '#f4f1ea'],
      [0.25, 0.27, 0.25, 0, 1.71, 0, SKIN],
      [0.27, 0.05, 0.27, 0, 1.87, 0, '#6b4a2e'],
      [0.14, 0.03, 0.27, 0.06, 1.895, 0, '#6b4a2e'],
      [0.16, 0.2, 0.1, 0.3, 0.78, 0.02, '#d9c7a0'], // a bag of polkagris from Gränna: the day-tripper
      [0.035, 0.22, 0.035, 0.33, 0.95, 0.06, '#f4f1ea'],
      [0.04, 0.04, 0.04, 0.33, 0.98, 0.06, '#c8283a'],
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
      [0.41, 0.06, 0.29, 0, 1.27, 0.07, '#ece8e0'], // the pensioners' club's band
      [0.05, 0.05, 0.01, 0.1, 1.2, 0.215, '#ece8e0'], // and its pin
      ...mirrored([0.03, 0.95, 0.03, 0.25, 0.52, 0.48, '#2f5fa8']),
      ...mirrored([0.03, 0.7, 0.03, 0.23, 0.4, 0.78, '#2f5fa8']),
      ...mirrored([0.03, 0.03, 0.32, 0.24, 0.62, 0.63, '#2f5fa8']),
      [0.42, 0.12, 0.26, 0, 0.62, 0.63, '#2b2b2b'],
      [0.3, 0.14, 0.18, 0, 0.73, 0.63, '#d8d2c4'], // rhubarb in a cloth bag, up past the handles
      [0.04, 0.3, 0.04, 0.06, 0.9, 0.66, '#b8324a'],
      [0.18, 0.06, 0.14, 0.06, 1.07, 0.66, '#4f8a3a'],
      ...mirrored([0.04, 0.14, 0.14, 0.25, 0.07, 0.48, '#1b1b1b']),
      ...mirrored([0.04, 0.14, 0.14, 0.23, 0.07, 0.8, '#1b1b1b']),
    ],
  },
  // 1.14 m, small and top-heavy: a big head, a sky-blue rain suit (yellow is the kiosk’s), wellies and a backpack
  // nearly the size of the body
  [BodyKind.CHILD]: {
    hipY: 0.45,
    legX: 0.07,
    leg: [
      [0.12, 0.33, 0.14, 0, -0.165, 0, '#6fa3cf'],
      [0.13, 0.14, 0.2, 0, -0.38, 0.02, '#2f5a3c'],
    ],
    body: [
      [0.36, 0.4, 0.24, 0, 0.66, 0, '#6fa3cf'],
      ...mirrored([0.1, 0.36, 0.12, 0.23, 0.66, 0, '#6fa3cf']),
      ...mirrored([0.08, 0.07, 0.09, 0.23, 0.45, 0, SKIN]),
      [0.25, 0.25, 0.24, 0, 0.99, 0, SKIN],
      [0.27, 0.06, 0.26, 0, 1.11, 0, '#c9a46a'],
      [0.28, 0.3, 0.14, 0, 0.7, -0.19, '#2c3e66'],
      [0.035, 1.15, 0.035, 0.23, 0.67, 0.06, '#6b4a2e'], // a stick taller than he is
      [0.12, 0.03, 0.03, 0.26, 1.2, 0.06, '#6b4a2e'],
    ],
  },

  // 1 star. The village's own policeman, slow and fond of everyone: 1.79 m with the cap, a block, shoulders and belt
  // one width, short legs, deeper than anyone side-on. A cream speed gun (fartmätaren) at his chest, cream so it never
  // reads as a firearm, its battery held on with a hose clamp. A grey walrus moustache where a mouth would be.
  [BodyKind.POLICE_LOCAL]: {
    hipY: 0.76,
    legX: 0.14,
    leg: [
      [0.23, 0.62, 0.25, 0, -0.31, 0, NAVY_LEGS],
      [0.25, 0.14, 0.32, 0, -0.69, 0.04, '#1b1b1b'],
      [0.26, 0.04, 0.33, 0, -0.74, 0.04, CHECK], // the force's blue sole stripe
    ],
    body: [
      [0.58, 0.14, 0.36, 0, 0.8, 0, NAVY_LEGS],
      [0.6, 0.52, 0.4, 0, 1.12, 0, NAVY],
      [0.66, 0.08, 0.44, 0, 0.86, 0, BELT],
      ...mirrored([0.08, 0.12, 0.12, 0.35, 0.85, 0.06, BELT]),
      [0.64, 0.34, 0.44, 0, 1.17, 0, REFLEX],
      ...checks(0.64, 1.06, 0.225),
      ...checks(0.64, 1.06, -0.225),
      [0.06, 0.07, 0.01, 0.16, 1.27, 0.225, STEEL], // the badge
      [0.17, 0.54, 0.2, 0.39, 1.12, 0, NAVY], // the left arm, down,
      [0.1, 0.11, 0.08, 0.39, 0.79, 0.01, SKIN_SHADE], // mittens, a shade darker than the face
      [0.17, 0.3, 0.2, -0.39, 1.24, 0, NAVY], // the right, up with the speed gun
      [0.13, 0.11, 0.3, -0.36, 1.1, 0.2, NAVY],
      [0.1, 0.11, 0.08, -0.34, 1.12, 0.37, SKIN_SHADE],
      [0.09, 0.12, 0.2, -0.34, 1.2, 0.42, '#e8e4d8'], // the speed gun,
      [0.07, 0.07, 0.01, -0.34, 1.21, 0.525, '#151515'], // its lens,
      [0.1, 0.13, 0.03, -0.34, 1.2, 0.36, STEEL], // and the hose clamp
      [0.13, 0.05, 0.13, 0, 1.405, 0, SKIN],
      [0.28, 0.26, 0.27, 0, 1.56, 0, SKIN],
      [0.29, 0.08, 0.06, 0, 1.61, -0.12, '#8b8378'], // grey at the back of his head
      [0.2, 0.05, 0.03, 0, 1.5, 0.15, '#8b8378'], // the moustache,
      ...mirrored([0.04, 0.04, 0.03, 0.11, 1.52, 0.15, '#8b8378']), // its ends up: a smile
      [0.09, 0.09, 0.09, 0.2, 0.75, 0.25, CREAM], // Wagge's fuzzy dice off his rear-view mirror,
      [0.09, 0.09, 0.09, 0.27, 0.7, 0.27, CREAM], // confiscated
      [0.29, 0.04, 0.28, 0, 1.7, 0, REFLEX], // the cap: its band,
      [0.34, 0.07, 0.34, 0, 1.755, -0.01, NAVY], // the crown, wider than the head,
      [0.24, 0.02, 0.1, 0, 1.69, 0.18, '#1b1b1b'], // the visor,
      [0.05, 0.05, 0.01, 0, 1.755, 0.165, STEEL], // and its badge
    ],
  },
  // 2 stars. The keen officer from Värnamo, the city, who doesn't know the village's roads: 1.93 m, a deep box on
  // stilts. Wraparound shades and dead earnest; a tourist map of Vrigstad held up beside his head, with the kiosk's
  // price sticker on it: he bought it there. Not a speck of mud: the uniform is new.
  [BodyKind.POLICE_CITY]: {
    hipY: 1.0,
    legX: 0.1,
    leg: CITY_LEGS,
    body: [
      ...CITY_TORSO,
      [0.13, 0.56, 0.16, 0.31, 1.24, 0, NAVY], // the left arm, down,
      [0.1, 0.11, 0.08, 0.31, 0.905, 0.01, SKIN_SHADE],
      [0.13, 0.26, 0.16, -0.31, 1.39, 0.02, NAVY], // the right, up with the map
      [0.11, 0.11, 0.22, -0.33, 1.3, 0.14, NAVY],
      [0.1, 0.11, 0.08, -0.36, 1.42, 0.25, SKIN_SHADE],
      [0.36, 0.3, 0.015, -0.38, 1.55, 0.3, '#efe8d6'], // the map,
      [0.008, 0.3, 0.01, -0.38, 1.55, 0.31, '#cfc6b0'], // its fold,
      [0.24, 0.025, 0.01, -0.36, 1.57, 0.31, CHECK], // the route he's lost on,
      [0.08, 0.06, 0.01, -0.28, 1.64, 0.31, '#f2c230'], // and the kiosk's price sticker
      [0.23, 0.05, 0.01, 0, 1.73, 0.13, '#1b1b1b'], // wraparound shades
      [0.26, 0.04, 0.26, 0, 1.855, 0, REFLEX],
      [0.31, 0.05, 0.31, 0, 1.905, -0.01, NAVY],
      [0.22, 0.02, 0.09, 0, 1.84, 0.16, '#1b1b1b'],
      [0.045, 0.045, 0.01, 0, 1.905, 0.15, STEEL],
    ],
  },
  // 3 stars. The same officer, map put away: a helmet with a lime band and a pale visor, and a shield taped along its
  // edges, the gegga catcher. Both are protection, never a weapon: the threat is read from the gear.
  [BodyKind.POLICE_RIOT]: {
    hipY: 1.0,
    legX: 0.1,
    leg: CITY_LEGS,
    body: [
      ...CITY_TORSO,
      [0.13, 0.56, 0.16, -0.31, 1.24, 0, NAVY], // the right arm, down,
      [0.1, 0.11, 0.08, -0.31, 0.905, 0.01, SKIN_SHADE],
      [0.13, 0.26, 0.16, 0.31, 1.39, 0, NAVY], // the left, forward to the shield
      [0.11, 0.11, 0.24, 0.29, 1.2, 0.1, NAVY],
      [0.1, 0.11, 0.08, 0.27, 1.2, 0.23, SKIN_SHADE],
      [0.48, 0.78, 0.04, 0.22, 1.12, 0.27, '#c9d6e2'], // the shield,
      [0.485, 0.06, 0.045, 0.22, 1.3, 0.27, REFLEX], // its band,
      [0.49, 0.03, 0.05, 0.22, 1.5, 0.27, '#a3a6ab'], // and gaffer along its edges
      [0.49, 0.03, 0.05, 0.22, 0.74, 0.27, '#a3a6ab'],
      [0.33, 0.2, 0.33, 0, 1.79, -0.01, NAVY], // the helmet,
      [0.335, 0.035, 0.335, 0, 1.7, -0.01, REFLEX],
      [0.3, 0.06, 0.02, 0, 1.85, 0.175, '#9fb4c8'], // its visor, pushed up,
      [0.23, 0.05, 0.01, 0, 1.73, 0.13, '#1b1b1b'], // over the same shades as at two stars
      [0.3, 0.06, 0.01, 0.22, 1.42, 0.295, '#6f8aa3'], // the shield's viewing slot
      [0.12, 0.1, 0.01, 0.12, 1.0, 0.295, '#b45cff'], // gegga it caught,
      [0.03, 0.12, 0.01, 0.12, 0.9, 0.295, '#b45cff'], // running,
      [0.08, 0.14, 0.01, 0.32, 0.88, 0.295, '#22d3a0'],
      [0.07, 0.06, 0.01, 0.19, 1.04, 0.295, '#b45cff'], // lumps, so they read as splats, not pins
      [0.05, 0.05, 0.01, 0.06, 0.97, 0.295, '#b45cff'],
      [0.05, 0.05, 0.01, 0.35, 0.96, 0.295, '#22d3a0'],
    ],
  },
  // The parking warden, who wishes he were police: their outline without their colour, the two tests as a joke.
  // 1.66 m and thin, municipal grey, no lime and no checks; a cap a size too big with a badge bigger than theirs, a
  // ticket printer at his hip with a ticket curling out, and his pad up.
  [BodyKind.P_VAKT]: {
    hipY: 0.86,
    legX: 0.08,
    leg: [
      [0.13, 0.76, 0.15, 0, -0.38, 0, '#4a4e55'],
      [0.14, 0.1, 0.25, 0, -0.81, 0.04, '#1b1b1b'],
    ],
    body: [
      [0.32, 0.1, 0.18, 0, 0.88, 0, '#4a4e55'],
      [0.36, 0.48, 0.2, 0, 1.15, 0, '#7a8088'],
      [0.38, 0.05, 0.22, 0, 0.93, 0, BELT],
      [0.12, 0.16, 0.08, -0.24, 0.92, 0.04, '#3a3d42'], // the ticket printer,
      [0.06, 0.22, 0.01, -0.24, 0.75, 0.085, '#efe8d6'], // and a ticket curling out
      [0.1, 0.48, 0.12, 0.23, 1.14, 0, '#7a8088'],
      [0.09, 0.1, 0.08, 0.23, 0.85, 0.01, CREAM], // the old constables' cream gloves: he copies the oldest police there is
      [0.1, 0.26, 0.12, -0.23, 1.25, 0, '#7a8088'], // the right arm, up with the pad
      [0.09, 0.09, 0.24, -0.22, 1.1, 0.12, '#7a8088'],
      [0.09, 0.1, 0.08, -0.2, 1.1, 0.25, CREAM],
      [0.12, 0.16, 0.02, -0.14, 1.16, 0.29, '#efe8d6'],
      [0.08, 0.05, 0.08, 0, 1.415, 0, SKIN],
      [0.22, 0.24, 0.22, 0, 1.56, 0, SKIN],
      [0.25, 0.04, 0.24, 0, 1.67, 0, '#5d636b'], // the cap, a size too big
      [0.4, 0.1, 0.4, 0, 1.74, -0.01, '#5d636b'],
      [0.22, 0.02, 0.1, 0, 1.67, 0.17, '#1b1b1b'],
      [0.07, 0.07, 0.01, 0, 1.74, 0.195, STEEL], // bigger than the police's
    ],
  },

  // Konstapel Donk: tall and thin, 2.16 m to the top of his cap, one gloved hand up in a "Stopp!" at traffic that
  // isn't there, and a wad of notes tucked into his cap band, at the very top of his outline.
  [BodyKind.POLICE_DONK]: {
    hipY: 1.0,
    legX: 0.08,
    leg: [
      [0.13, 0.88, 0.15, 0, -0.44, 0, SERGE_LEGS],
      [0.15, 0.12, 0.27, 0, -0.94, 0.05, '#1b1b1b'],
    ],
    body: [
      [0.38, 0.14, 0.22, 0, 1.03, 0, SERGE], // the tunic's skirt
      [0.34, 0.56, 0.2, 0, 1.33, 0, SERGE],
      [0.36, 0.06, 0.23, 0, 1.12, 0, BELT],
      [0.06, 0.05, 0.01, 0, 1.12, 0.12, BRASS],
      ...[1.24, 1.38, 1.52].flatMap(y => mirrored([0.04, 0.04, 0.01, 0.065, y, 0.105, BRASS])), // two rows of brass
      [0.2, 0.06, 0.18, 0, 1.64, 0, SERGE], // the stand collar
      [0.1, 0.04, 0.1, 0, 1.69, 0, SKIN],
      [0.27, 0.29, 0.27, 0, 1.85, 0, SKIN],
      [0.28, 0.08, 0.06, 0, 1.9, -0.12, '#b8b2a8'],
      [0.28, 0.06, 0.28, 0, 2.025, 0, BELT], // the cap's old black band
      [0.36, 0.1, 0.36, 0, 2.105, -0.01, SERGE], // a taller crown than today's
      [0.24, 0.02, 0.1, 0, 2.0, 0.18, '#1b1b1b'],
      [0.05, 0.05, 0.01, 0, 2.105, 0.175, STEEL],
      [0.1, 0.09, 0.015, 0.09, 2.06, 0.15, NOTES], // the wad in the band
      [0.1, 0.58, 0.12, 0.25, 1.31, 0, SERGE],
      [0.1, 0.11, 0.08, 0.25, 0.965, 0.01, CREAM],
      [0.26, 0.1, 0.12, -0.3, 1.56, 0, SERGE], // the right arm out, the forearm up: Stopp!
      [0.1, 0.3, 0.12, -0.38, 1.71, 0, SERGE],
      [0.1, 0.11, 0.08, -0.38, 1.915, 0, CREAM],
    ],
  },
  // Konstapel Dunk: short and round, 1.67 m, a pear with a cap a size too small (P-vakten's is a size too big), a korv
  // med bröd mid-bite and its mustard running down the straining buttons: he eats the evidence.
  [BodyKind.POLICE_DUNK]: {
    hipY: 0.52,
    legX: 0.12,
    leg: [
      [0.2, 0.42, 0.22, 0, -0.21, 0, SERGE_LEGS],
      [0.22, 0.1, 0.3, 0, -0.47, 0.04, '#1b1b1b'],
    ],
    body: [
      [0.5, 0.12, 0.36, 0, 0.56, 0, SERGE],
      [0.62, 0.06, 0.48, 0, 0.65, 0.02, BELT], // the belt has given up and sits under the belly
      [0.07, 0.05, 0.01, 0, 0.65, 0.265, BRASS],
      [0.6, 0.46, 0.46, 0, 0.84, 0.02, SERGE],
      [0.5, 0.28, 0.1, 0, 0.83, 0.28, SERGE], // the belly, 12 cm proud
      [0.56, 0.2, 0.38, 0, 1.16, 0, SERGE],
      ...mirrored([0.04, 0.04, 0.01, 0.1, 0.76, 0.335, BRASS]),
      ...mirrored([0.04, 0.04, 0.01, 0.1, 0.9, 0.335, BRASS]),
      ...mirrored([0.04, 0.04, 0.01, 0.1, 1.16, 0.195, BRASS]),
      [0.08, 0.06, 0.01, 0.02, 1.12, 0.195, MUSTARD], // the mustard,
      [0.05, 0.12, 0.012, 0.17, 0.9, 0.336, MUSTARD], // and where it ran, off to one side: a stain, not a handle
      [0.2, 0.05, 0.16, 0, 1.28, 0, SERGE],
      [0.3, 0.28, 0.29, 0, 1.42, 0.01, SKIN],
      [0.31, 0.06, 0.08, 0, 1.42, -0.12, '#8b8378'], // a fringe round the bald
      [0.22, 0.04, 0.22, 0, 1.58, 0, BELT], // the cap, a size too small
      [0.28, 0.07, 0.28, 0, 1.635, -0.01, SERGE],
      [0.18, 0.02, 0.08, 0, 1.57, 0.14, '#1b1b1b'],
      [0.045, 0.045, 0.01, 0, 1.635, 0.13, STEEL],
      [0.15, 0.2, 0.16, -0.38, 1.17, 0, SERGE], // the right arm, korv up
      [0.13, 0.12, 0.26, -0.36, 1.13, 0.17, SERGE],
      [0.1, 0.11, 0.08, -0.34, 1.14, 0.34, CREAM],
      [0.2, 0.06, 0.07, -0.24, 1.2, 0.36, '#d9b27a'], // the bun,
      [0.26, 0.04, 0.045, -0.24, 1.24, 0.36, '#9a5a36'], // the korv
      [0.15, 0.44, 0.16, 0.38, 1.05, 0, SERGE],
      [0.1, 0.11, 0.08, 0.38, 0.775, 0.01, CREAM],
    ],
  },
  // Bygdestyrkan: the village's own SWAT, sent when Värnamo doesn't come. 1.98 m, the widest shoulders in the cast, in
  // hockey pads, rubber boots and a moped helmet with a blue bike lamp taped on top, the force's only blue light. The
  // lime jersey has the checks; the leaf blower blows the gegga back at you, and its engine is his hump from behind.
  [BodyKind.POLICE_SWAT]: {
    hipY: 0.82,
    legX: 0.14,
    leg: [
      [0.18, 0.66, 0.2, 0, -0.33, 0, NAVY_LEGS],
      [0.16, 0.36, 0.04, 0, -0.4, 0.12, CREAM], // the shin pad,
      [0.2, 0.05, 0.26, 0, -0.4, 0.02, GAFFER], // taped on
      [0.21, 0.16, 0.3, 0, -0.74, 0.04, '#1b1b1b'],
    ],
    body: [
      [0.5, 0.3, 0.36, 0, 0.76, 0, NAVY_LEGS], // hockey pants
      [0.54, 0.07, 0.38, 0, 0.92, 0, BELT],
      ...mirrored([0.1, 0.11, 0.06, 0.17, 0.91, 0.21, BELT]),
      [0.5, 0.48, 0.34, 0, 1.15, 0, REFLEX], // the jersey
      ...checks(0.5, 0.97, 0.175),
      ...checks(0.5, 0.97, -0.175),
      [0.52, 0.05, 0.36, 0, 1.2, 0, GAFFER],
      [0.06, 0.07, 0.01, 0.12, 1.3, 0.175, STEEL],
      ...mirrored([0.26, 0.14, 0.42, 0.3, 1.42, 0, CREAM]), // shoulder pads
      [0.27, 0.29, 0.27, 0, 1.58, 0, SKIN],
      [0.33, 0.16, 0.34, 0, 1.77, -0.03, CREAM], // the moped helmet,
      [0.27, 0.05, 0.27, 0, 1.875, -0.03, CREAM],
      [0.24, 0.02, 0.08, 0, 1.7, 0.18, CREAM],
      ...mirrored([0.03, 0.16, 0.16, 0.16, 1.65, -0.03, CREAM]),
      [0.04, 0.012, 0.28, 0, 1.906, -0.03, GAFFER],
      [0.07, 0.08, 0.07, 0, 1.94, -0.03, '#5aa8ff'], // the bike lamp
      [0.4, 0.42, 0.2, 0, 1.18, -0.27, '#5d636b'], // the blower's engine on his back,
      [0.1, 0.1, 0.62, -0.33, 0.98, 0.06, '#3a3d42'], // its tube,
      [0.15, 0.15, 0.18, -0.33, 0.98, 0.46, '#3a3d42'], // its nozzle
      [0.14, 0.28, 0.16, -0.33, 1.2, 0, NAVY_LEGS],
      [0.13, 0.11, 0.22, -0.33, 1.1, 0.12, NAVY_LEGS],
      [0.13, 0.13, 0.14, -0.33, 1.03, 0.26, BELT], // a hockey glove
      [0.14, 0.48, 0.16, 0.33, 1.1, 0, NAVY_LEGS],
      [0.13, 0.13, 0.14, 0.33, 0.8, 0.01, BELT],
    ],
  },
  // Landsfiskalen: the old rural office (1918–1964) that was police chief, prosecutor and debt collector in one, come
  // back as the kommun's law machine, 2.40 m. His chest is a P-automat, so the fines go straight into himself; the
  // faction's cap grows into three stacked crowns (authority got bigger, no closed helmet, no visor); a P-skiva for a
  // monocle; a robe of fine receipts hanging from a printer between his shoulders; and a rubber stamp the size of a
  // sledgehammer, inked blue.
  [BodyKind.LANDSFISKAL]: {
    hipY: 1.04,
    legX: 0.15,
    leg: [
      [0.22, 0.86, 0.24, 0, -0.43, 0, NAVY_LEGS],
      [0.28, 0.18, 0.36, 0, -0.95, 0.05, '#1b1b1b'],
      [0.29, 0.08, 0.06, 0, -0.99, 0.21, STEEL], // steel toe caps
    ],
    body: [
      [0.5, 0.14, 0.32, 0, 1.08, 0, NAVY_LEGS],
      [0.62, 0.08, 0.36, 0, 1.17, 0, BELT],
      ...mirrored([0.1, 0.12, 0.06, 0.2, 1.16, 0.2, BELT]),
      [0.6, 0.66, 0.38, 0, 1.54, 0, NAVY],
      [0.4, 0.44, 0.03, 0, 1.52, 0.205, KOMMUN], // the P-automat chest,
      [0.22, 0.08, 0.01, 0, 1.66, 0.225, '#9fd4a0'], // its display
      ...mirrored([0.26, 0.16, 0.44, 0.42, 1.79, 0, REFLEX]), // square shoulders, never one pauldron
      ...mirrored([0.13, 0.16, 0.01, 0.355, 1.79, 0.225, CHECK]),
      [0.34, 0.06, 0.3, 0, 1.9, -0.02, NAVY],
      [0.27, 0.29, 0.27, 0, 2.02, 0.01, SKIN],
      [0.09, 0.09, 0.01, 0.06, 2.043, 0.163, CHECK], // the P-skiva monocle
      [0.28, 0.05, 0.28, 0, 2.19, 0.01, REFLEX],
      [0.34, 0.06, 0.34, 0, 2.245, 0, NAVY], // three crowns, each wider
      [0.4, 0.06, 0.4, 0, 2.305, 0, NAVY],
      [0.46, 0.06, 0.46, 0, 2.365, 0, NAVY],
      [0.26, 0.02, 0.12, 0, 2.175, 0.2, '#1b1b1b'],
      [0.07, 0.07, 0.01, 0, 2.365, 0.235, STEEL],
      [0.3, 0.12, 0.12, 0, 1.81, -0.25, KOMMUN], // the printer,
      [0.44, 1.66, 0.012, 0, 0.93, -0.318, CREAM], // and the robe of fines
      [0.18, 0.6, 0.2, -0.42, 1.38, 0, NAVY],
      [0.13, 0.13, 0.11, -0.42, 1.015, 0.02, CREAM],
      [0.06, 0.42, 0.06, -0.45, 0.74, 0.02, WOOD], // the stamp's handle,
      [0.34, 0.17, 0.24, -0.45, 0.445, 0.02, WOOD_DARK],
      [0.36, 0.04, 0.26, -0.45, 0.34, 0.02, CHECK], // its inked face
      [0.18, 0.6, 0.2, 0.42, 1.38, 0, NAVY],
      [0.13, 0.13, 0.11, 0.42, 1.015, 0.02, CREAM],
    ],
  },
  // Kaparen, 1.86 m and lean, 2.15 m to the suppressor's tip: the rifle above his shoulder is his outline from far off.
  // The hood up and the bandana up, so only his eyes show; the cape hangs to his knees in a ragged hem, and the skull
  // on its back is what the chase camera sees.
  [BodyKind.KAPAREN]: {
    hipY: 0.88,
    legX: 0.1,
    leg: [
      [0.16, 0.5, 0.18, 0, -0.25, 0, CAMO_DARK], // camo cargo trousers,
      [0.12, 0.16, 0.012, 0.01, -0.22, 0.094, CAMO_STONE], // a patch on the thigh,
      [0.165, 0.08, 0.19, 0, -0.38, 0, CAMO_OLIVE], // tucked into
      [0.19, 0.4, 0.22, 0, -0.66, 0, '#2e2f2c'], // tall riding boots,
      [0.2, 0.06, 0.32, 0, -0.85, 0.05, '#2e2f2c'],
      [0.2, 0.04, 0.02, 0, -0.62, 0.112, '#6a6d68'], // a buckle across each
    ],
    body: [
      [0.38, 0.12, 0.24, 0, 0.92, 0, CAMO_DARK],
      [0.42, 0.06, 0.26, 0, 0.97, 0, '#2b2722'], // the belt,
      ...jollyRoger(0, 0.97, 0.136, 0.12, 1, 0.012), // its skull buckle
      [0.4, 0.5, 0.26, 0, 1.25, 0, '#3a3d38'], // a dark shirt,
      ...mirrored([0.12, 0.48, 0.012, 0.13, 1.25, 0.136, VEST_LEATHER]), // under an open leather vest
      ...KAPAREN_SLING,
      [0.6, 0.16, 0.4, 0, 1.47, -0.01, CAMO_OLIVE], // the cape's mantle over his shoulders,
      [0.2, 0.1, 0.012, -0.16, 1.47, 0.196, CAMO_BLACK], // camo patches on it
      [0.16, 0.08, 0.012, 0.18, 1.5, 0.196, CAMO_STONE],
      [0.58, 0.9, 0.05, 0, 0.98, -0.2, CAMO_OLIVE], // and the cape, to the knee,
      [0.2, 0.14, 0.05, -0.19, 0.48, -0.2, CAMO_OLIVE], // in a ragged hem
      [0.16, 0.2, 0.05, 0.02, 0.45, -0.2, CAMO_OLIVE],
      [0.18, 0.1, 0.05, 0.2, 0.5, -0.2, CAMO_OLIVE],
      [0.22, 0.3, 0.012, 0.16, 0.72, -0.231, CAMO_DARK], // camo patches on the back
      [0.16, 0.2, 0.012, -0.18, 1.3, -0.231, CAMO_BLACK],
      [0.14, 0.24, 0.012, -0.12, 0.66, -0.231, CAMO_STONE],
      ...jollyRoger(0.04, 1.1, -0.231, 0.3, -1), // the crew's skull, where the chase camera sees it
      ...mirrored([0.12, 0.5, 0.14, 0.27, 1.17, 0, CAMO_DARK]), // the cape's arms
      ...mirrored([0.11, 0.1, 0.11, 0.27, 0.87, 0.01, GLOVE]), // fingerless gloves,
      ...mirrored([0.08, 0.025, 0.112, 0.27, 0.835, 0.01, SKIN]), // the fingers out of them
      [0.26, 0.28, 0.26, 0, 1.64, 0, SKIN], // the head,
      [0.2, 0.05, 0.03, 0, 1.75, 0.125, '#3b2e24'], // shaggy hair over the brow, out of the hood
      [0.29, 0.15, 0.34, 0, 1.565, 0.01, GLOVE], // the bandana over his nose,
      ...jollyRoger(0, 1.55, 0.185, 0.1, 1, 0.006), // with a small skull on it where his mouth is
      [0.34, 0.08, 0.34, 0, 1.82, -0.02, CAMO_OLIVE], // the hood,
      ...mirrored([0.04, 0.34, 0.31, 0.155, 1.64, -0.02, CAMO_OLIVE]),
      [0.34, 0.36, 0.05, 0, 1.64, -0.165, CAMO_OLIVE],
      [0.3, 0.04, 0.05, 0, 1.8, 0.14, CAMO_DARK], // its peak, shading his eyes
      ...KAPAREN_RIFLE,
    ],
  },
  // Dragen, 1.4 m to his hair and 1.66 m to his guitar's headstock: a goblin beside Knallen, hunched a little forward.
  [BodyKind.DRAGEN]: {
    hipY: 0.55,
    legX: 0.08,
    leg: [
      [0.12, 0.45, 0.14, 0, -0.225, 0, DRAGEN_JEANS], // skinny black jeans,
      [0.16, 0.11, 0.26, 0, -0.495, 0.05, DRAGEN_BOOT], // worn boots,
      [0.1, 0.06, 0.1, 0, -0.52, 0.22, DRAGEN_BOOT], // pointed
      [0.162, 0.03, 0.06, 0, -0.46, -0.06, '#9aa0a4'], // a chain round each heel
    ],
    body: [
      [0.28, 0.1, 0.18, 0, 0.57, 0, DRAGEN_JEANS],
      [0.3, 0.05, 0.2, 0, 0.62, 0, '#2b2722'], // a studded belt,
      ...[-0.09, 0, 0.09].map((x): BoxPart => [0.025, 0.025, 0.01, x, 0.62, 0.105, '#9aa0a4']),
      [0.3, 0.38, 0.2, 0, 0.83, 0.02, DRAGEN_SHIRT], // the band shirt,
      [0.12, 0.1, 0.01, 0, 0.85, 0.121, '#7a7c80'], // its print, washed out
      [0.34, 0.1, 0.22, 0, 1.0, 0.04, DRAGEN_SHIRT],
      ...DRAGEN_GUITAR,
      ...DRAGEN_STRAP,
      ...DRAGEN_ARMS,
      [0.28, 0.06, 0.2, 0, 1.06, 0.06, BURGUNDY], // a scarf round his neck,
      [0.06, 0.18, 0.02, 0.07, 0.95, 0.17, BURGUNDY], // its end hanging
      [0.3, 0.3, 0.28, 0, 1.22, 0.05, SKIN], // the head, big for him,
      ...mirrored([0.08, 0.1, 0.03, 0.19, 1.25, 0.02, SKIN]), // big ears,
      ...mirrored([0.04, 0.05, 0.03, 0.235, 1.31, 0.02, SKIN]), // to a point
      [0.07, 0.08, 0.08, 0, 1.2, 0.22, SKIN_SHADE], // a big nose
      ...DRAGEN_HAIR,
    ],
  },
  // Knallen, 1.64 m to his cap and 2.19 m to the rug on his pack: a short, wide man under a walking pile of goods.
  [BodyKind.KNALLEN]: {
    hipY: 0.72,
    legX: 0.13,
    leg: [
      [0.21, 0.6, 0.23, 0, -0.3, 0, CORDUROY],
      [0.23, 0.12, 0.3, 0, -0.66, 0.04, KNALLE_BOOT],
    ],
    body: [
      [0.5, 0.12, 0.32, 0, 0.74, 0, CORDUROY],
      [0.54, 0.5, 0.32, 0, 1.04, 0, TOBACCO], // the waistcoat,
      [0.54, 0.025, 0.01, 0, 0.95, 0.165, OCHRE], // a windowpane check on its front, lines and not the police's squares
      [0.54, 0.025, 0.01, 0, 1.13, 0.165, OCHRE],
      ...mirrored([0.025, 0.5, 0.01, 0.2, 1.04, 0.165, OCHRE]),
      [0.14, 0.12, 0.012, 0, 1.22, 0.166, OATMEAL], // the shirt at his neck
      [0.56, 0.12, 0.3, 0, 1.3, 0, OATMEAL],
      ...KNALLEN_LEFT_ARM,
      ...KNALLEN_AT_REST,
      [0.27, 0.27, 0.26, 0, 1.46, 0, SKIN], // the head, a little big for him,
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
  },
};

// ---------- the cast's shared refinements ----------
// The refinements, the face kit and the grime are the game's builder now (src/game/cast/body.ts and
// src/game/render/cast-mesh.ts, #1520), so the workbench draws what the game does. What stays here is each drafted
// kind's data for it, and the edges that aren't decided (bevelled, cut).
// each family's sole stripe, which the chase camera sees from behind
const SOLES: Partial<Record<DraftKind, string>> = {
  [BodyKind.JAGARE]: '#f07a22',
  [BodyKind.JAGARE_SHORT]: '#f07a22',
  [BodyKind.RAGGARE]: '#efe9dc',
  [BodyKind.RAGGARE_BRUD]: '#efe9dc',
  [BodyKind.RAGGARE_CONNY]: '#efe9dc',
  [BodyKind.RAGGARE_FUSION]: '#efe9dc',
  [BodyKind.RAGGARE_LEGEND]: '#efe9dc',
  [BodyKind.PENSIONER]: '#9d86a8',
  [BodyKind.PENSIONER_MAN]: '#9d86a8',
};
// each kind's torso in the cut blocks, [top, bottom] across: the shape the art-director agent gave each
const TORSOS: Partial<Record<AnyKind, Taper>> = {
  [BodyKind.RAGGARE]: [1, 0.78], // an inverted triangle
  [BodyKind.RAGGARE_FUSION]: [1, 0.78],
  [BodyKind.RAGGARE_CONNY]: [0.82, 1], // a pear
  [BodyKind.KNALLEN]: [0.85, 1], // short and wide, the belly under the waistcoat
  [BodyKind.POLICE_DUNK]: [0.85, 1],
  [BodyKind.JAGARE]: [0.92, 1], // the belly
  [BodyKind.EPA_GIRL]: [1, 0.88],
  [BodyKind.RAGGARE_BRUD]: [1, 0.85],
  [BodyKind.PENSIONER]: [0.9, 1],
  [BodyKind.LANDSFISKAL]: [1, 0.85],
};
const samePlace = (a: BoxPart, b: BoxPart) => a.slice(0, 6).every((v, i) => v === b[i]);

// which parts taper, and how: tall leg boxes, hanging arms, the head and the big boxes down the middle
function tapersOf(kind: AnyKind, head: BoxPart, body: BoxPart[], legs: BoxPart[]): Map<BoxPart, Taper> {
  const t = new Map<BoxPart, Taper>();
  // not a part on the ground: a boot keeps its sole, so the family's sole stripe still fits round it
  for (const p of legs) if (p[1] >= 0.3 && p[4] - p[1] / 2 >= 0.01) t.set(p, LEG_TAPER);
  for (const p of body) {
    const [sx, sy, sz, x] = p;
    if (samePlace(p, head)) t.set(p, HEAD_TAPER);
    else if (Math.abs(x) >= 0.18 && sy >= 0.2 && sy >= 2 * Math.max(sx, sz)) t.set(p, ARM_TAPER);
    else if (Math.abs(x) < 0.05 && sx >= 0.3 && sy >= 0.2) t.set(p, TORSOS[kind] ?? TORSO_TAPER);
  }
  return t;
}

/** `kind` as the cast's builder takes them: from the game when they have moved in, else from the tables here. */
function personOf(kind: AnyKind, armed = false, own = false): CastPerson {
  if (Object.hasOwn(IN_GAME, kind)) return IN_GAME[kind as keyof typeof IN_GAME](armed);
  const k = kind as DraftKind,
    b = BODIES[k];
  return {
    id: kind,
    body: { ...b, body: posed(k, b.body, armed, own) },
    head: HEADS[k],
    face: FACES[k],
    grime: GRIME[k],
    sole: SOLES[k],
  };
}

// the jägare's jämthund at his heel: in his mesh, refined as he is, outside the game's builder
const DOG_PLACED = DOG.map(
  (p): BoxPart => [p[0], p[1], p[2], p[3] + DOG_AT[0], p[4] + DOG_AT[1], p[5] + DOG_AT[2], p[6]],
);

// A body's pose for holding something it isn't drawn with, a weapon now and tools later: the parts it swaps out (at
// rest) for its holding ones, and the hand the thing then goes in. Everyone can hold one (decided), each in a pose of
// their own. The kiosk keeper's hagelbössa is built into her, so she swaps hers in the game's builder (src/game/cast/).
// `own`, where a body has one, is its pose for its own weapon, in place of `armed`.
const HOLD_POSES: Partial<
  Record<AnyKind, { atRest: BoxPart[]; armed: BoxPart[]; own?: BoxPart[]; hand?: [number, number, number] }>
> = {
  [BodyKind.EPA_KID]: {
    atRest: EPA_KID_AT_REST,
    armed: EPA_KID_ARMED,
    own: EPA_KID_OWN_ARMED,
    hand: [-0.3, 0.815, 0.18],
  }, // on the BMX grip
  // Knallen's own is his staff, drawn in his body: raised in both hands. No hand yet for a weapon he's handed, so one
  // goes where it would without a pose, and his staff stays planted.
  [BodyKind.KNALLEN]: { atRest: [...KNALLEN_AT_REST, ...KNALLEN_LEFT_ARM], armed: KNALLEN_ARMED },
};
/** The hand a held thing goes in when the body takes its holding pose, or null when it has none. */
export const holdHandOf = (kind: string) => HOLD_POSES[kind as AnyKind]?.hand ?? null;

function posed(kind: AnyKind, body: BoxPart[], armed: boolean, own: boolean): BoxPart[] {
  const pose = armed ? HOLD_POSES[kind] : undefined;
  return pose ? [...body.filter(p => !pose.atRest.includes(p)), ...((own && pose.own) || pose.armed)] : body;
}

function bodyOf(kind: AnyKind, edges: Edges = Edges.BOX, armed = false, own = false): THREE.Group {
  const person = personOf(kind, armed, own),
    parts = castParts(person),
    dog = kind === BodyKind.JAGARE ? DOG_PLACED.map(refined) : [],
    g = single(
      [...allParts(parts), ...dog],
      edges,
      person.head,
      edges === Edges.CUT ? tapersOf(kind, person.head, parts.body, parts.legs) : undefined,
    );
  paintGrime((g.children[0] as THREE.Mesh).geometry, person.grime, person.id.length);
  return g;
}

// ---------- Knallen at a stop: his shop set out ----------
// What he does at a stop on his round: the pack off and stood on its frame beside him, the rug unrolled on the ground
// in front of him with the goods laid out on it, each with its tag to you, and his left hand out over them. The day's
// find stands on a crate at the rug's corner under a cloth: a legendary's part, in the gold leaf only a legendary has.
// Knallen in the middle, facing +z; the rug's front edge 1.4 m out.
const GOLD_LEAF = '#d4a52a', // as on the weapon drafts' legendaries
  SOCKS = ['#7a5a8a', '#4f6d8a', '#a8784a'],
  RADIO = '#6b6f73',
  BARREL = '#3a3d38';
// his left hand out over the goods, palm up: what his arm hanging at rest gives way to
const KNALLEN_SELLING_ARM: BoxPart[] = [
  [0.12, 0.26, 0.14, 0.31, 1.14, 0.02, OATMEAL],
  [0.11, 0.11, 0.26, 0.33, 1.0, 0.17, OATMEAL],
  [0.12, 0.04, 0.12, 0.33, 1.0, 0.32, SKIN],
];
// a tag stood up on the rug in front of a good, facing the customer
const tagUp = (x: number, z: number): BoxPart => [0.07, 0.09, 0.01, x, 0.065, z, TAG];
const STALL: BoxPart[] = [
  // the pack on its frame on the ground, to his left, the bird's nest now on the bundle
  ...lifted([...PACK_FRAME, ...PACK_BELL, ...lifted(NEST, 0, 2.03, 0)], 0.85, -0.85, 0.3),
  [1.6, 0.02, 0.9, 0, 0.01, 0.95, RAG_RUG], // the rug, unrolled,
  ...[-0.6, -0.2, 0.2, 0.6].map((x, i): BoxPart => [0.08, 0.022, 0.9, x, 0.011, 0.95, i % 2 ? OCHRE : OATMEAL]),
  // the back row: the kettle, the boots, the lamp, the radio
  [0.16, 0.14, 0.16, -0.6, 0.09, 0.75, KETTLE],
  [0.1, 0.04, 0.04, -0.5, 0.08, 0.75, KETTLE],
  tagUp(-0.6, 0.85),
  ...[-0.33, -0.21].flatMap((x): BoxPart[] => [
    [0.1, 0.16, 0.1, x, 0.1, 0.72, KNALLE_BOOT],
    [0.1, 0.06, 0.2, x, 0.05, 0.77, KNALLE_BOOT],
  ]),
  tagUp(-0.27, 0.9),
  [0.1, 0.05, 0.1, 0.05, 0.045, 0.75, KETTLE], // the lamp, standing,
  [0.08, 0.12, 0.08, 0.05, 0.13, 0.75, '#e6c66a'],
  [0.06, 0.04, 0.06, 0.05, 0.21, 0.75, KETTLE],
  tagUp(0.05, 0.83),
  [0.26, 0.15, 0.09, 0.4, 0.095, 0.72, RADIO], // a radio with one station,
  [0.1, 0.1, 0.01, 0.34, 0.1, 0.767, '#2b2c2e'],
  [0.01, 0.2, 0.01, 0.5, 0.27, 0.72, '#b8bcc0'], // its aerial
  tagUp(0.46, 0.79),
  // the front row: Adibas, socks, the makers' loose parts
  ...[-0.62, -0.5].flatMap((x): BoxPart[] => [
    [0.1, 0.07, 0.22, x, 0.055, 1.1, '#eeeeea'], // Adibas: white trainers,
    ...[0, 1, 2, 3].map((k): BoxPart => [0.102, 0.04, 0.015, x, 0.06, 1.04 + k * 0.035, '#2b2c2e']), // four stripes
  ]),
  tagUp(-0.56, 1.24),
  ...SOCKS.map((c, i): BoxPart => [0.08, 0.06, 0.08, -0.25 + i * 0.09, 0.05, 1.1, c]), // rolled socks,
  tagUp(-0.16, 1.18),
  [0.3, 0.05, 0.05, 0.12, 0.045, 1.12, BARREL], // a gun's barrel,
  [0.06, 0.06, 0.06, 0.12, 0.045, 1.12, '#b8bcc0'], // its clamp ring
  [0.06, 0.08, 0.22, 0.38, 0.05, 1.1, WOOD], // a stock,
  tagUp(0.25, 1.24),
  // dagens fynd: on a crate at the rug's front corner, under a cloth turned back, in gold
  [0.34, 0.3, 0.3, 0.95, 0.15, 1.2, WOOD_DARK],
  [0.36, 0.02, 0.32, 0.95, 0.31, 1.2, TOBACCO],
  [0.24, 0.07, 0.07, 0.95, 0.355, 1.2, GOLD_LEAF],
  [0.07, 0.1, 0.07, 1.04, 0.37, 1.2, GOLD_LEAF],
  [0.09, 0.11, 0.01, 0.95, 0.375, 1.37, TAG],
];
/** Knallen with his shop set out at a stop, and the stall itself, apart so a scene can place them. */
export function knallenSelling(edges: Edges = Edges.BOX): { man: THREE.Group; stall: THREE.Group } {
  const person = personOf(BodyKind.KNALLEN),
    away = new Set([
      ...PACK_FRAME,
      ...PACK_STRAPS,
      ...PACK_RUG,
      ...NEST_ON_RUG,
      ...PACK_BELL,
      ...PACK_GOODS,
      ...KNALLEN_LEFT_ARM,
    ]),
    selling: CastPerson = {
      ...person,
      body: {
        ...person.body,
        body: [...person.body.body.filter(p => !away.has(p)), ...KNALLEN_SELLING_ARM],
      },
    },
    man = single(allParts(castParts(selling)), edges, selling.head);
  paintGrime((man.children[0] as THREE.Mesh).geometry, selling.grime, selling.id.length);
  return { man, stall: single(STALL) };
}

// ---------- Knallen and Dragen at cards ----------
// An evening at a stop: the pack laid down on its side for a table with the rug over it for a cloth, the two sat on
// either side of it at poker, the lamp lit between them, coffee from the kettle and the pot in kronor. Dragen has an
// ace up his sleeve, its corner out of his cuff; Knallen's glass float is turned to the table, and he knows anyway.
const CARD = '#f4f1e8',
  PIP = '#b23a3a',
  KRONA = '#c9b27a'; // the coins' brass, muted: gold is a legendary's
// a hand of three cards held up before `x, y, z`, their faces to the holder
const cardsHeld = (x: number, y: number, z: number): BoxPart[] =>
  [0, 1, 2].map(
    (k): BoxPart => [0.06, 0.09, 0.006, x + (k - 1) * 0.03, y + 0.07 + (k === 1 ? 0.01 : 0), z + k * 0.004, CARD],
  );
// Knallen's arms forward over the table, the cards in his left hand
const KNALLEN_CARD_ARMS: BoxPart[] = [
  ...mirrored([0.12, 0.26, 0.14, 0.31, 1.14, 0.02, OATMEAL]),
  ...mirrored([0.11, 0.11, 0.3, 0.29, 1.02, 0.2, OATMEAL]),
  ...mirrored([0.1, 0.1, 0.11, 0.24, 1.02, 0.38, SKIN]),
  ...cardsHeld(0.24, 1.02, 0.42),
];
// Dragen's long arms bent to the table, the cards in his right hand and the ace up his left sleeve
const DRAGEN_CARD_ARMS: BoxPart[] = [
  ...mirrored([0.08, 0.24, 0.09, 0.2, 0.9, 0.04, DRAGEN_SHIRT]),
  ...mirrored([0.08, 0.08, 0.3, 0.19, 0.8, 0.2, DRAGEN_SHIRT]),
  ...mirrored([0.09, 0.09, 0.09, 0.17, 0.8, 0.36, SKIN]),
  ...cardsHeld(-0.17, 0.8, 0.4),
  [0.04, 0.06, 0.005, 0.2, 0.83, 0.3, CARD], // the ace, out of his cuff,
  [0.015, 0.02, 0.006, 0.2, 0.835, 0.3, PIP],
];
/** `person` sat with their hips at `seatY`: the body lowered, `away` taken off and `arms` put on, the thighs forward
 * and the shins down to the ground, in the trousers' and the boots' colours (`leg`'s first and second boxes). */
function seated(person: CastPerson, seatY: number, away: readonly BoxPart[], arms: BoxPart[]): CastPerson {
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
const drawn = (person: CastPerson, edges: Edges) => {
  const g = single(allParts(castParts(person)), edges, person.head);
  paintGrime((g.children[0] as THREE.Mesh).geometry, person.grime, person.id.length);
  return g;
};
// the table between them along z, the seats either side along x, at the scene's middle
const CARD_TABLE: BoxPart[] = [
  [0.56, 0.42, 1.0, 0, 0.21, 0, OCHRE], // the bundle on its side,
  ...[-0.25, 0.25].map((z): BoxPart => [0.58, 0.44, 0.04, 0, 0.21, z, KNALLE_TWINE]),
  [0.7, 0.02, 1.1, 0, 0.43, 0, RAG_RUG], // the rug over it for a cloth,
  ...[-0.4, 0.4].map((z): BoxPart => [0.71, 0.022, 0.06, 0, 0.431, z, OATMEAL]),
  [0.06, 0.03, 0.09, 0, 0.455, 0.15, CARD], // the deck,
  ...[-0.12, -0.04, 0.04].map((z): BoxPart => [0.06, 0.006, 0.09, 0.05, 0.443, z - 0.15, CARD]), // the cards turned up,
  ...[-0.12, -0.04, 0.04].map((z): BoxPart => [0.02, 0.007, 0.03, 0.05, 0.444, z - 0.15, PIP]),
  ...[0, 1, 2, 3].map((k): BoxPart => [0.05, 0.012, 0.05, -0.05, 0.446 + k * 0.012, 0.0, KRONA]), // the pot,
  ...[0, 1].map((k): BoxPart => [0.05, 0.012, 0.05, 0.02, 0.446 + k * 0.012, 0.06, KRONA]),
  [0.1, 0.05, 0.1, 0.1, 0.465, 0.42, KETTLE], // the lamp, lit,
  [0.08, 0.12, 0.08, 0.1, 0.55, 0.42, '#f3d27a'],
  [0.06, 0.04, 0.06, 0.1, 0.63, 0.42, KETTLE],
  [0.16, 0.14, 0.16, -0.12, 0.51, -0.4, KETTLE], // the kettle of coffee,
  [0.04, 0.04, 0.1, -0.12, 0.5, -0.29, KETTLE],
  ...[-0.15, 0.15].map((x): BoxPart => [0.06, 0.07, 0.06, x, 0.475, -0.18, OATMEAL]), // two mugs
  ...lifted(NEST, -0.2, 0.44, 0.85), // and the bullfinch, on the cloth's corner
];
/** Knallen and Dragen at cards, sat either side of the pack laid down for a table. */
export function cardGame(edges: Edges = Edges.BOX): THREE.Group {
  const knallen = personOf(BodyKind.KNALLEN),
    dragen = personOf(BodyKind.DRAGEN),
    k = drawn(
      seated(
        knallen,
        0.34,
        [
          ...PACK_FRAME,
          ...PACK_STRAPS,
          ...PACK_RUG,
          ...NEST_ON_RUG,
          ...PACK_BELL,
          ...PACK_GOODS,
          ...KNALLEN_LEFT_ARM,
          ...KNALLEN_AT_REST,
        ],
        KNALLEN_CARD_ARMS,
      ),
      edges,
    ),
    d = drawn(seated(dragen, 0.28, [...DRAGEN_GUITAR, ...DRAGEN_STRAP, ...DRAGEN_ARMS], DRAGEN_CARD_ARMS), edges),
    props = single([
      [0.34, 0.3, 0.3, -0.78, 0.15, 0, WOOD_DARK], // Knallen's crate,
      [0.22, 0.26, 0.22, 0.72, 0.13, 0, WOOD], // Dragen's chopping block,
      ...knallekapp(-1.05, 0, -0.3), // the staff stood by Knallen,
      ...lifted(DRAGEN_GUITAR, 1.0, -0.42, -0.1), // the guitar stood by Dragen
    ]);
  k.position.set(-0.78, 0, 0);
  k.rotation.y = Math.PI / 2; // facing +x, over the table
  d.position.set(0.72, 0, 0);
  d.rotation.y = -Math.PI / 2;
  const g = new THREE.Group();
  g.add(single(CARD_TABLE), props, k, d);
  return g;
}

// ---------- faces ----------
// What each kind's face has, for the game's face kit (faceParts in src/game/cast/body.ts).
// each kind's head box, as in its body, for the face to be sized from
const HEADS: Record<DraftKind, BoxPart> = {
  [BodyKind.CHILD]: [0.25, 0.25, 0.24, 0, 0.99, 0, SKIN],
  [BodyKind.JAGARE]: [0.29, 0.27, 0.28, 0, 1.6, 0, SKIN],
  [BodyKind.EPA_GIRL]: [0.25, 0.27, 0.25, 0, 1.49, 0, EPA_GREEN],
  [BodyKind.EPA]: [0.25, 0.26, 0.24, 0, 1.58, 0.04, SKIN],
  [BodyKind.EPA_KID]: [0.25, 0.25, 0.24, 0, 0.99, 0, SKIN],
  [BodyKind.EPA_SHORT]: [0.22, 0.22, 0.21, 0, 1.34, 0.01, SKIN],
  [BodyKind.JAGARE_SHORT]: [0.22, 0.22, 0.21, 0, 1.33, 0.01, SKIN],
  [BodyKind.RAGGARE_BRUD]: [0.24, 0.26, 0.24, 0, 1.53, 0, SKIN],
  [BodyKind.RAGGARE]: [0.26, 0.27, 0.26, 0, 1.71, 0, SKIN],
  [BodyKind.RAGGARE_CONNY]: [0.27, 0.24, 0.27, 0, 1.55, 0.01, SKIN],
  [BodyKind.RAGGARE_FUSION]: [0.26, 0.27, 0.26, 0, 1.71, 0, SKIN], // Wagge's head: the face kit draws his face
  [BodyKind.RAGGARE_LEGEND]: [0.24, 0.26, 0.24, 0, 1.73, 0.16, SKIN],
  [BodyKind.PENSIONER]: [0.24, 0.25, 0.24, 0, 1.43, 0.16, SKIN],
  [BodyKind.PENSIONER_MAN]: [0.23, 0.26, 0.23, 0, 1.69, 0.01, SKIN],
  [BodyKind.JKPG]: [0.25, 0.27, 0.25, 0, 1.71, 0, SKIN],
  [BodyKind.PRAM_PARENT]: [0.24, 0.26, 0.24, 0, 1.53, 0.01, SKIN],
  [BodyKind.FARMER]: [0.26, 0.24, 0.25, 0, 1.57, 0.01, SKIN],
  [BodyKind.JOGGER]: [0.23, 0.25, 0.23, 0, 1.68, 0.01, SKIN_DARK],
  [BodyKind.POLICE_LOCAL]: [0.28, 0.26, 0.27, 0, 1.56, 0, SKIN],
  [BodyKind.POLICE_CITY]: [0.25, 0.27, 0.25, 0, 1.71, 0, SKIN],
  [BodyKind.POLICE_RIOT]: [0.25, 0.27, 0.25, 0, 1.71, 0, SKIN],
  [BodyKind.P_VAKT]: [0.22, 0.24, 0.22, 0, 1.56, 0, SKIN],
  [BodyKind.POLICE_DONK]: [0.27, 0.29, 0.27, 0, 1.85, 0, SKIN],
  [BodyKind.POLICE_DUNK]: [0.3, 0.28, 0.29, 0, 1.42, 0.01, SKIN],
  [BodyKind.POLICE_SWAT]: [0.27, 0.29, 0.27, 0, 1.58, 0, SKIN],
  [BodyKind.LANDSFISKAL]: [0.27, 0.29, 0.27, 0, 2.02, 0.01, SKIN],
  [BodyKind.KAPAREN]: [0.26, 0.28, 0.26, 0, 1.64, 0, SKIN],
  [BodyKind.KNALLEN]: [0.27, 0.27, 0.26, 0, 1.46, 0, SKIN],
  [BodyKind.DRAGEN]: [0.3, 0.3, 0.28, 0, 1.22, 0.05, SKIN],
};

const FACES: Record<DraftKind, FaceKit | null> = {
  [BodyKind.CHILD]: { brow: '#c9a46a' },
  [BodyKind.JAGARE]: { brow: '#9a948a', browH: 0.035, eyeH: 0.5, smile: false }, // squints into the wind; the beard is his mouth
  [BodyKind.EPA_GIRL]: null, // the balaclava's slit is her face
  [BodyKind.EPA]: { brow: '#c9a46a', eyeH: 0.6, browDy: -0.01, smile: false }, // heavy-lidded: bored by all but the tractor
  [BodyKind.EPA_KID]: { brow: '#c9a46a', eyeH: 0.6, browDy: -0.01, smile: false }, // copies his brother's face too
  [BodyKind.EPA_SHORT]: { brow: '#9a7a4a', eyeH: 0.6, smile: false }, // the moustache is in his body
  [BodyKind.JAGARE_SHORT]: { brow: '#b8b2a8', mouth: [0.26, 0.05, 0] },
  [BodyKind.RAGGARE_BRUD]: { eyes: false, mouth: [0.3, 0.06, 0], mouthColour: '#9a5560' }, // sunglasses on; rose, not red
  [BodyKind.RAGGARE]: { brow: '#1a1614', browH: 0.03, browCock: 0.015, mouth: [0.3, 0.05, 0.1] }, // one brow up, a smirk
  [BodyKind.RAGGARE_CONNY]: { mouth: [0.5, 0.12, 0], teeth: true }, // the grin
  // Wagge, squeezing out the gas, still smirking
  [BodyKind.RAGGARE_FUSION]: {
    brow: '#1a1614',
    browH: 0.03,
    browDy: -0.01,
    browCock: 0.02,
    eyeH: 0.6,
    mouth: [0.3, 0.05, 0.1],
  },
  // shades on; grey brows over them, one cocked, and a crooked grin: Wagge copied both, his smirk the mirror image
  [BodyKind.RAGGARE_LEGEND]: {
    eyes: false,
    brow: '#bdb8ae',
    browH: 0.035,
    browW: 0.3,
    browCock: 0.012,
    mouth: [0.32, 0.06, -0.08],
    teeth: true,
  },
  [BodyKind.PENSIONER]: { glasses: '#9aa0a6' }, // steel rims; her brows are under the perm
  [BodyKind.PENSIONER_MAN]: { brow: '#ece8e0', browH: 0.045, browW: 0.34 }, // bushy, nearly meeting in the middle
  [BodyKind.JKPG]: { brow: '#6b4a2e', glasses: INK },
  [BodyKind.PRAM_PARENT]: { brow: '#5a4030', mouth: [0.24, 0.04, 0] },
  [BodyKind.FARMER]: { mouth: [0.2, 0.05, 0.12] }, // the mössa is down over her brows; the mouth holds the straw
  [BodyKind.JOGGER]: { mouth: [0.16, 0.1, 0], shade: SKIN_DARK_SHADE }, // panting; the sweatband is where brows would be
  [BodyKind.POLICE_LOCAL]: { brow: '#8b8378', browH: 0.04, browDy: 0.01, eyeH: 0.75, smile: false }, // squinting at the readout; the moustache is his mouth
  [BodyKind.POLICE_CITY]: { eyes: false, brow: '#6b4a2e', browDy: -0.01, mouth: [0.2, 0.035, 0] }, // shades on, dead earnest
  [BodyKind.POLICE_RIOT]: { eyes: false, brow: '#6b4a2e', browDy: -0.01, mouth: [0.22, 0.04, 0] }, // behind the visor
  [BodyKind.P_VAKT]: { brow: '#5a4030', browCock: 0.015, mouth: [0.14, 0.04, 0.05] }, // one brow up: caught you
  [BodyKind.POLICE_DONK]: { brow: '#b8b2a8', browH: 0.03, browW: 0.22, browDy: 0.015, mouth: [0.14, 0.07, 0] }, // brows up, whistling
  // a content, chewing grin
  [BodyKind.POLICE_DUNK]: {
    brow: '#8b8378',
    browH: 0.04,
    browW: 0.3,
    browDy: -0.005,
    eyeH: 0.6,
    mouth: [0.36, 0.08, -0.06],
    teeth: true,
  },
  [BodyKind.POLICE_SWAT]: {
    brow: '#6b4a2e',
    browH: 0.035,
    browDy: -0.015,
    eyeH: 0.7,
    mouth: [0.3, 0.05, 0],
    teeth: true,
  }, // teeth gritted
  // the brow over the monocle raised, the mouth a flat line
  [BodyKind.LANDSFISKAL]: {
    brow: '#d8d4cc',
    browH: 0.045,
    browW: 0.32,
    browDy: -0.02,
    browCock: 0.02,
    eyeH: 0.5,
    mouth: [0.3, 0.03, 0],
  },
  // only the eyes show between the hood's peak and the bandana: brows low, a squint down the scope
  [BodyKind.KAPAREN]: { brow: '#3b2e24', browH: 0.035, browDy: -0.02, eyeH: 0.55, nose: false, smile: false },
  // bushy grey brows, raised: always halfway through a sales pitch
  [BodyKind.KNALLEN]: { brow: '#8a7f70', browH: 0.045, browW: 0.28, browDy: 0.01, smile: false }, // the moustache is his mouth
  // a wide grin, one brow cocked: he has a story about that; the big nose is in his body
  [BodyKind.DRAGEN]: {
    brow: '#36343a',
    browH: 0.03,
    browCock: 0.02,
    eyeH: 0.6,
    nose: false,
    mouth: [0.42, 0.06, 0.02],
    teeth: true,
  },
};

// ---------- grime, painted into the vertex colours ----------
// How worn and muddy each kind is, for the game's grime (paintGrime in src/game/render/cast-mesh.ts).
const GRIME: Record<DraftKind, Grime> = {
  [BodyKind.JAGARE]: { mudM: 0.45, mud: 0.55, wear: 0.1 }, // in the forest every morning
  // the gang's trainers stay spotless: that's the joke
  [BodyKind.EPA]: { mudM: 0, mud: 0, wear: 0.08 },
  [BodyKind.EPA_GIRL]: { mudM: 0, mud: 0, wear: 0.05 },
  [BodyKind.EPA_KID]: { mudM: 0, mud: 0, wear: 0.1 },
  [BodyKind.RAGGARE_BRUD]: { mudM: 0.06, mud: 0.1, wear: 0.05 }, // as shiny as his car
  [BodyKind.RAGGARE_LEGEND]: { mudM: 0.06, mud: 0.1, wear: 0.1 }, // boots polished; the leather broken in since the 80s
  [BodyKind.RAGGARE_FUSION]: { mudM: 0.08, mud: 0.15, wear: 0.08 }, // Wagge's shine below, Conny's vest above
  [BodyKind.RAGGARE_CONNY]: { mudM: 0.1, mud: 0.2, wear: 0.09 }, // the vest has never been washed: it's broken in
  [BodyKind.EPA_SHORT]: { mudM: 0, mud: 0, wear: 0.07 }, // spotless trainers, like the rest of the gang
  [BodyKind.JAGARE_SHORT]: { mudM: 0.35, mud: 0.5, wear: 0.08 }, // the forest to the top of her boots
  [BodyKind.PRAM_PARENT]: { mudM: 0.2, mud: 0.25, wear: 0.06 }, // the gravel path to förskolan, wheels and all
  [BodyKind.FARMER]: { mudM: 0.55, mud: 0.65, wear: 0.11 }, // the cowshed: muddier than the jägare
  [BodyKind.JOGGER]: { mudM: 0.15, mud: 0.35, wear: 0.05 }, // the forest track round Slättsjön
  [BodyKind.PENSIONER_MAN]: { mudM: 0.2, mud: 0.3, wear: 0.07 }, // the gravel path every day, the pole tips too
  [BodyKind.RAGGARE]: { mudM: 0.08, mud: 0.15, wear: 0.06 }, // keeps himself as shiny as the car
  [BodyKind.JKPG]: { mudM: 0.05, mud: 0.08, wear: 0.03 }, // from the city: barely a speck
  [BodyKind.PENSIONER]: { mudM: 0.12, mud: 0.2, wear: 0.07 },
  [BodyKind.CHILD]: { mudM: 0.4, mud: 0.6, wear: 0.09 }, // every puddle on the way
  [BodyKind.POLICE_LOCAL]: { mudM: 0.25, mud: 0.3, wear: 0.08 }, // the gravel roads
  [BodyKind.POLICE_CITY]: { mudM: 0, mud: 0, wear: 0.02 }, // a brand-new uniform
  [BodyKind.POLICE_RIOT]: { mudM: 0, mud: 0, wear: 0.04 },
  [BodyKind.P_VAKT]: { mudM: 0.05, mud: 0.1, wear: 0.05 }, // only ever on tarmac
  [BodyKind.POLICE_DONK]: { mudM: 0.12, mud: 0.15, wear: 0.1 }, // the serge worn shiny over forty years
  [BodyKind.POLICE_DUNK]: { mudM: 0.1, mud: 0.15, wear: 0.12 },
  [BodyKind.POLICE_SWAT]: { mudM: 0.3, mud: 0.4, wear: 0.12 },
  [BodyKind.LANDSFISKAL]: { mudM: 0, mud: 0, wear: 0.02 }, // new from the kommun
  [BodyKind.KAPAREN]: { mudM: 0.45, mud: 0.55, wear: 0.16 }, // shale and mud from the track to the knee
  [BodyKind.KNALLEN]: { mudM: 0.3, mud: 0.45, wear: 0.14 }, // every road from Borås, on foot
  [BodyKind.DRAGEN]: { mudM: 0.25, mud: 0.35, wear: 0.15 }, // the same roads, in boots made for a stage
};

/** A person's head box, for what happens to it (the effects' knockout). */
export const headOf = (kind: string): BoxPart => personOf(kind as AnyKind).head;

/** Where a body's hand is, to put a weapon in it that it wasn't drawn holding: the middle of its lowest hand on its
 * right (-x, where the drafts' weapons go), else its left. A hand is a small skin box out at the end of an arm; a body
 * without one (gloves, a pram's handle) gets a hand at a grown-up's hip. */
export function handOf(kind: string): [x: number, y: number, z: number] {
  const hands = (
      Object.hasOwn(IN_GAME, kind) || Object.hasOwn(BODIES, kind) ? personOf(kind as AnyKind).body.body : []
    ).filter(p => SKINS.has(p[6]) && Math.max(p[0], p[1], p[2]) < 0.14 && Math.abs(p[3]) > 0.12 && p[4] < 1.3),
    right = hands.filter(p => p[3] < 0),
    [low] = (right.length ? right : hands).toSorted((a, b) => a[4] - b[4]);
  return low ? [low[3], low[4] - 0.02, low[5]] : [-0.3, 0.85, 0.08];
}
