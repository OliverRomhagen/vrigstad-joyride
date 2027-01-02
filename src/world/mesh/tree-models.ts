// The town trees' and bank greenery's models (#250 §8): three tree archetypes and a shrub cluster, each in TEMPLATES
// silhouettes, at three levels of detail. Every level is built on the same lobes (centres and radii), so a switch
// changes detail, not shape. Opaque, with vertex colours that darken the inside and the bottom of a crown and normals
// bent towards the crown's middle, so the light and the cel-shaded bands read one crown, not a pile of balls.
import '#world/three-legacy';
import * as THREE from 'three';
import { GardenShrub } from '#world/gardens';
import { hash01 } from '#world/random';
import { TreeArchetype } from '#world/vegetation';
import { GARDEN_ACCENTS, VegetationColour } from '#world/vegetation-palette';
import { type ColouredSoup, colouredGeometry } from './coloured-geometry';

export const DetailLevel = { NEAR: 0, MEDIUM: 1, FAR: 2 } as const;
export type DetailLevel = (typeof DetailLevel)[keyof typeof DetailLevel];

/** The level a name gives, in any case (`?lod=near` lists them in lower case), or undefined for no name or an unknown one. */
export function detailLevelNamed(name: string | null): DetailLevel | undefined {
  const key = name?.toUpperCase() ?? '';
  return Object.hasOwn(DetailLevel, key) ? DetailLevel[key as keyof typeof DetailLevel] : undefined;
}

/** One rounded mass of leaves, in model space at scale 1, y up from the ground (m). */
export interface Lobe {
  x: number;
  y: number;
  z: number;
  r: number;
}

interface Shape {
  /** side lobes round the top one */
  around: number;
  /** their distance from the trunk, height and radius, each as [least, most] (m) */
  out: readonly [number, number];
  y: readonly [number, number];
  r: readonly [number, number];
  /** the top lobe: height and radius (m), or null for none */
  top: readonly [number, number] | null;
  /** lobes are squashed by this vertically, which gives a flatter bottom */
  squash: number;
  /** trunk: height to the crown and radius at the foot (m); 0 for none */
  trunkM: number;
  trunkR: number;
  crown: VegetationColour;
  bark: VegetationColour;
  /** the lobes themselves, for a shape drawn by hand instead of rolled from the ranges above */
  lobes?: readonly Lobe[];
  /** in bloom, in the template's accent (addBlooms) */
  blooms?: boolean;
}

/** A garden's shrub: its lobes by hand, no trunk. */
const gardenShape = (squash: number, crown: VegetationColour, lobes: readonly Lobe[], blooms = false): Shape => ({
  around: lobes.length,
  out: [0, 0],
  y: [0, 0],
  r: [0, 0],
  top: null,
  squash,
  trunkM: 0,
  trunkR: 0,
  crown,
  bark: VegetationColour.BARK,
  lobes,
  blooms,
});

const SHAPES: Record<TreeArchetype | GardenShrub | 'shrubs', Shape> = {
  // a thick trunk, spreading branches, a wide flat-bottomed crown 9-13 m across
  [TreeArchetype.BROAD]: {
    around: 4,
    out: [3.4, 4.2],
    y: [6, 6.8],
    r: [2.6, 3.1],
    top: [7.8, 3.2],
    squash: 0.7,
    trunkM: 3.2,
    trunkR: 0.38,
    crown: VegetationColour.CROWN_DEEP,
    bark: VegetationColour.BARK,
  },
  // a straighter trunk and a compact, taller crown 6-9 m across
  [TreeArchetype.DENSE]: {
    around: 3,
    out: [1.4, 1.8],
    y: [5.2, 6.2],
    r: [2.1, 2.4],
    top: [7.8, 2.3],
    squash: 0.95,
    trunkM: 2.6,
    trunkR: 0.3,
    crown: VegetationColour.CROWN_SUMMER,
    bark: VegetationColour.BARK,
  },
  // a slim trunk and a few small lobes with sky between them, 4-6 m across
  [TreeArchetype.LIGHT]: {
    around: 3,
    out: [1.2, 1.6],
    y: [4.4, 6.4],
    r: [1, 1.3],
    top: null,
    squash: 1,
    trunkM: 3,
    trunkR: 0.16,
    crown: VegetationColour.CROWN_LIGHT,
    bark: VegetationColour.BARK_LIGHT,
  },
  // three low lobes in one piece, 1.5-3 m across
  shrubs: {
    around: 3,
    out: [0.45, 0.7],
    y: [0.45, 0.65],
    r: [0.6, 0.85],
    top: null,
    squash: 0.8,
    trunkM: 0,
    trunkR: 0,
    crown: VegetationColour.SHRUB,
    bark: VegetationColour.BARK,
  },
  // a mound 1.2 m across and 0.8 m high
  [GardenShrub.ROUND]: gardenShape(0.95, VegetationColour.SHRUB, [
    { x: 0, y: 0.42, z: 0, r: 0.42 },
    { x: 0.24, y: 0.28, z: 0.14, r: 0.32 },
    { x: -0.2, y: 0.26, z: -0.18, r: 0.31 },
  ]),
  // low and spreading, 1.8 × 0.7 m
  [GardenShrub.WIDE]: gardenShape(0.75, VegetationColour.SHRUB_SAGE, [
    { x: -0.5, y: 0.25, z: 0.06, r: 0.42 },
    { x: 0.08, y: 0.34, z: -0.1, r: 0.47 },
    { x: 0.56, y: 0.22, z: 0.1, r: 0.37 },
  ]),
  // a juniper's spindle, 0.6 × 1.7 m
  [GardenShrub.UPRIGHT]: gardenShape(1.9, VegetationColour.SHRUB_JUNIPER, [
    { x: 0, y: 0.5, z: 0, r: 0.34 },
    { x: 0.03, y: 0.95, z: 0.02, r: 0.28 },
    { x: 0, y: 1.35, z: 0, r: 0.19 },
  ]),
  // 1.2 × 1.1 m, its upper side in bloom
  [GardenShrub.FLOWERING]: gardenShape(
    0.95,
    VegetationColour.SHRUB_BLOOM,
    [
      { x: 0, y: 0.58, z: 0, r: 0.52 },
      { x: 0.28, y: 0.36, z: 0.16, r: 0.37 },
      { x: -0.3, y: 0.38, z: -0.1, r: 0.35 },
    ],
    true,
  ),
};

/** A tree's trunk radius at its foot at scale 1, as its models draw it (m): what the tree trunks collide with (tree-trunks.ts). */
export const trunkFootRadiusM = (archetype: TreeArchetype) => SHAPES[archetype].trunkR;

/**
 * How high a tree's crown reaches at scale 1, from its lowest lobe's bottom to its top lobe's top (m over the ground):
 * the band Entrahaken's hook catches it in (tree-trunks.ts crownOnSegment).
 */
export function crownSpanM(archetype: TreeArchetype): { fromM: number; toM: number } {
  const s = SHAPES[archetype],
    low = s.y[0] - s.r[1] * s.squash,
    high = s.top ? s.top[0] + s.top[1] * s.squash : s.y[1] + s.r[1] * s.squash;
  return { fromM: Math.max(s.trunkM, low), toM: high };
}

/** a trunk sinks this far into the ground (m, at scale 1), and narrows to this share of its foot's radius where the crown starts */
const TRUNK_SINK_M = 0.3,
  TRUNK_TOP_SHARE = 0.55;
/** a near tree's trunk is a prism of this many sides; further off, fewer */
const TRUNK_SIDES_NEAR = 5;

/**
 * Where a town tree's trunk is `yM` above its foot, as its near model draws it: its middle, leaning as the tree does, and
 * how far its bark is from that middle towards `towards` (world, m). The trunk is a prism, so that is out to a corner or
 * less, to a flat side; it narrows towards the crown, taken to start at its least height, so the bark is the nearest it
 * can be, by a few millimetres.
 */
export function trunkAt(
  p: { x: number; z: number; scale: number; lean: number; rotationY: number; archetype: TreeArchetype },
  yM: number,
  towards: { x: number; z: number },
) {
  const s = SHAPES[p.archetype],
    up = Math.min(1, (yM / p.scale + TRUNK_SINK_M) / (s.y[0] + TRUNK_SINK_M)),
    off = yM * Math.tan(p.lean), // towards rotationY, as the tree's turn leans it (vegetation-renderer.ts)
    x = p.x + off * Math.sin(p.rotationY),
    z = p.z + off * Math.cos(p.rotationY),
    cornerM = s.trunkR * p.scale * (1 - (1 - TRUNK_TOP_SHARE) * up),
    // the prism's corner k is at (sin, cos) of 2πk/sides, turned with the tree
    to = Math.atan2(towards.x - x, towards.z - z);
  let reach = 0;
  for (let k = 0; k < TRUNK_SIDES_NEAR; k++)
    reach = Math.max(reach, Math.cos(to - (2 * Math.PI * k) / TRUNK_SIDES_NEAR - p.rotationY));
  return { x, z, rM: cornerM * reach };
}

/** how far a near lobe's surface is pushed in or out, as a share of its radius */
const BUMP = 0.22;
/** how much a crown's normals lean towards pointing out of the whole crown rather than their own lobe */
const CROWN_NORMAL = 0.7;
/** a crown's bottom is this much darker than its top, and the side facing into the crown this much more */
const BOTTOM_SHADE = 0.25;
const INNER_SHADE = 0.2;
/** the top of a crown blends this far towards the dusty highlight */
const DUST = 0.35;
/** a far level's octahedra are this much bigger than their lobes, as an octahedron sits inside its sphere */
const FAR_GROW = 1.15;

const lerp = (range: readonly [number, number], t: number) => range[0] + (range[1] - range[0]) * t;

/** The lobes of an archetype's or a garden shrub's template (null: a wild shrub cluster), the same at every level. */
export function lobesOf(archetype: TreeArchetype | GardenShrub | null, template: number): readonly Lobe[] {
  const kind = archetype ?? 'shrubs';
  const s = SHAPES[kind];
  if (s.lobes) return s.lobes;
  const h = (i: number, what: string) => hash01('tree', kind, template, i, what);
  const lobes: Lobe[] = [];
  const turn = h(0, 'turn') * Math.PI * 2;
  for (let i = 0; i < s.around; i++) {
    const a = turn + ((i + (h(i, 'a') - 0.5) * 0.5) / s.around) * Math.PI * 2;
    const d = lerp(s.out, h(i, 'out'));
    lobes.push({ x: Math.cos(a) * d, y: lerp(s.y, h(i, 'y')), z: Math.sin(a) * d, r: lerp(s.r, h(i, 'r')) });
  }
  if (s.top) {
    // off the trunk's line a little, so the crown isn't symmetric
    const a = h(9, 'top-a') * Math.PI * 2;
    lobes.push({ x: Math.cos(a) * 0.5, y: s.top[0], z: Math.sin(a) * 0.5, r: s.top[1] });
  }
  return lobes;
}

/** a flowering shrub's blossoms: this many on each facet that isn't on its underside, this big from the middle to a corner (m) */
const BLOOMS_PER_FACET = 4;
const BLOOM_R_M = [0.05, 0.085] as const;
/** a blossom stands this far off its facet, so the two don't flicker into each other (m) */
const BLOOM_OFF_M = 0.012;

/**
 * Scatters blossoms, each a small triangle, over the facets between two places in a crown's arrays. Loose triangles
 * rather than facets painted in the accent: those are as big as a football's patches, and read as one.
 */
function addBlooms({ pos, nor, rgb }: ColouredSoup, from: number, to: number, accent: THREE.Color) {
  const [a, b, d, normal, along, across, at] = Array.from({ length: 7 }, () => new THREE.Vector3());
  for (let f = from; f < to; f += 9) {
    a.fromArray(pos, f);
    b.fromArray(pos, f + 3).sub(a);
    d.fromArray(pos, f + 6).sub(a);
    normal.crossVectors(b, d).normalize();
    if (normal.y < -0.35) continue;
    along.copy(b).normalize();
    across.crossVectors(normal, along);
    for (let k = 0; k < BLOOMS_PER_FACET; k++) {
      const h = (what: string) => hash01('bloom', f, k, what);
      // anywhere on the facet, a little in from its edges
      let [u, v] = [h('u'), h('v')];
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      at.copy(a)
        .addScaledVector(b, 0.08 + u * 0.76)
        .addScaledVector(d, 0.08 + v * 0.76)
        .addScaledVector(normal, BLOOM_OFF_M);
      const r = BLOOM_R_M[0] + h('r') * (BLOOM_R_M[1] - BLOOM_R_M[0]);
      const shade = 0.88 + h('shade') * 0.12;
      for (let i = 0; i < 3; i++) {
        const turn = (h('turn') + i / 3) * Math.PI * 2;
        const [x, y] = [Math.cos(turn) * r, Math.sin(turn) * r];
        pos.push(
          at.x + along.x * x + across.x * y,
          at.y + along.y * x + across.y * y,
          at.z + along.z * x + across.z * y,
        );
        // lit as the facet it stands on
        nor.push(nor[f], nor[f + 1], nor[f + 2]);
        rgb.push(accent.r * shade, accent.g * shade, accent.b * shade);
      }
    }
  }
}

/**
 * The model of an archetype's or a garden shrub's template (null: a wild shrub cluster) at a level: position, normal and colour,
 * non-indexed. `colour` gives each palette token as the page's materials take it (linear for the game).
 */
export function vegetationModel(
  archetype: TreeArchetype | GardenShrub | null,
  template: number,
  level: DetailLevel,
  colour: (token: VegetationColour) => THREE.Color,
): THREE.BufferGeometry {
  const s = SHAPES[archetype ?? 'shrubs'];
  const isTree = s.trunkM > 0;
  const lobes = lobesOf(archetype, template);
  const pos: number[] = [];
  const nor: number[] = [];
  const rgb: number[] = [];

  // the crown's middle and its height range, for normals and shading
  let cx = 0;
  let cy = 0;
  let cz = 0;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const l of lobes) {
    cx += l.x / lobes.length;
    cy += l.y / lobes.length;
    cz += l.z / lobes.length;
    y0 = Math.min(y0, l.y - l.r * s.squash);
    y1 = Math.max(y1, l.y + l.r * s.squash);
  }
  // shrub clusters show one mass from afar
  const far = level === DetailLevel.FAR;
  const masses =
    far && !isTree
      ? [{ x: cx, y: cy * 0.8, z: cz, r: Math.max(...lobes.map(l => Math.hypot(l.x - cx, l.z - cz) + l.r)) }]
      : lobes;
  const crownColour = colour(s.crown);
  const dust = colour(VegetationColour.CROWN_DUST);
  const accent = colour(GARDEN_ACCENTS[template % GARDEN_ACCENTS.length]);
  const c = new THREE.Color();
  const n = new THREE.Vector3();
  const out = new THREE.Vector3();

  for (const [li, l] of masses.entries()) {
    const unit =
      level === DetailLevel.NEAR
        ? new THREE.IcosahedronGeometry(1, isTree ? 1 : 0)
        : level === DetailLevel.MEDIUM && isTree
          ? new THREE.IcosahedronGeometry(1, 0)
          : new THREE.OctahedronGeometry(far ? FAR_GROW : 1, 0);
    const p = unit.getAttribute('position');
    const first = pos.length;
    for (let i = 0; i < p.count; i++) {
      let ux = p.getX(i);
      let uy = p.getY(i);
      let uz = p.getZ(i);
      const len = Math.hypot(ux, uy, uz);
      if (level === DetailLevel.NEAR && isTree) {
        // the same bump wherever this corner appears, so the faces that share it stay joined
        const k = (1 + (hash01('bump', li, ux.toFixed(3), uy.toFixed(3), uz.toFixed(3)) - 0.5) * 2 * BUMP) / len;
        ux *= k;
        uy *= k;
        uz *= k;
      }
      const x = l.x + ux * l.r;
      const y = l.y + uy * l.r * s.squash;
      const z = l.z + uz * l.r;
      pos.push(x, y, z);
      // bent towards pointing out of a dome over the crown: up and out, so the cel-shaded bands don't turn the
      // undersides black when the sun is high, as they would on the lobes' own downward normals
      out.set(x - cx, (y - cy) * 0.7 + 1.2, z - cz).normalize();
      n.set(ux, uy, uz)
        .normalize()
        .multiplyScalar(1 - CROWN_NORMAL)
        .addScaledVector(out, CROWN_NORMAL)
        .normalize();
      nor.push(n.x, n.y, n.z);
      const height = Math.min(Math.max((y - y0) / (y1 - y0 || 1), 0), 1);
      const inner = (1 - out.dot(n.set(ux, uy, uz).normalize())) / 2;
      const shade = (1 - BOTTOM_SHADE * (1 - height)) * (1 - INNER_SHADE * inner);
      c.copy(crownColour)
        .lerp(dust, DUST * height * height)
        .multiplyScalar(shade);
      rgb.push(c.r, c.g, c.b);
    }
    unit.dispose();
    if (s.blooms && level === DetailLevel.NEAR) addBlooms({ pos, nor, rgb }, first, pos.length, accent);
  }

  // the trunk, and on a near tree a branch up to each side lobe; from afar a three-sided trunk, so no crown floats
  if (s.trunkM) {
    const bark = colour(s.bark);
    const sides = level === DetailLevel.NEAR ? TRUNK_SIDES_NEAR : level === DetailLevel.MEDIUM ? 4 : 3;
    const limb = (
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number,
      r0: number,
      r1: number,
      k: number,
    ) => {
      const len = Math.hypot(bx - ax, by - ay, bz - az);
      const g = new THREE.CylinderGeometry(r1, r0, len, k, 1, true).toNonIndexed();
      g.translate(0, len / 2, 0);
      g.applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(bx - ax, by - ay, bz - az).normalize(),
        ),
      );
      g.translate(ax, ay, az);
      const gp = g.getAttribute('position');
      const gn = g.getAttribute('normal');
      for (let i = 0; i < gp.count; i++) {
        pos.push(gp.getX(i), gp.getY(i), gp.getZ(i));
        nor.push(gn.getX(i), gn.getY(i), gn.getZ(i));
        // darker at the foot, in the crown's shade
        const shade = 0.75 + 0.25 * Math.min(gp.getY(i) / s.trunkM, 1);
        rgb.push(bark.r * shade, bark.g * shade, bark.b * shade);
      }
      g.dispose();
    };
    // the trunk runs into the crown's lowest lobe heights, so no gap shows under it; it sinks a little into the ground
    const topY = Math.min(...lobes.map(l => l.y));
    limb(0, -TRUNK_SINK_M, 0, 0, topY, 0, s.trunkR, s.trunkR * TRUNK_TOP_SHARE, sides);
    // a light tree's lobes stand apart, so they need their branches from further off too
    if (level === DetailLevel.NEAR || (level === DetailLevel.MEDIUM && archetype === TreeArchetype.LIGHT))
      for (const l of lobes.slice(0, s.around))
        limb(0, s.trunkM, 0, l.x * 0.75, l.y - l.r * 0.3, l.z * 0.75, s.trunkR * 0.45, s.trunkR * 0.2, 3);
  }

  return colouredGeometry({ pos, nor, rgb });
}
