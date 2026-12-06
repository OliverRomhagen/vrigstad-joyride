// The gritty comic-book look for the village's people, as a sketch: flat bands of light, hatched shadows, grime,
// scratches and stains painted into the surface, and black ink drawn in one pass over the screen. Built to the
// medium tier a named character can afford: each person is one mesh with one material (one draw call), at most about
// 5,000 triangles, and the ink costs the same for one person as for fifty. Nothing here is decided or in the game.
//
// A body is modelled from rounded parts (part(), limb(), ball(), block()), each given a Paint, and merged into one
// mesh by person(): the Paint goes into the vertices, so one material draws every part. Noise is sampled in the
// person's own space, so the grime stays on the cloth as he walks. Colours are written as they should look and used as
// written: colour management is off, switched off by the import of src/world/three-legacy.ts below, so it holds
// whatever the page imports first.
import '../../../src/world/three-legacy';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  abs,
  attribute,
  cameraPosition,
  dot,
  Fn,
  float,
  fract,
  frontFacing,
  fwidth,
  int,
  ivec2,
  length,
  max,
  min,
  mix,
  modelWorldMatrixInverse,
  mrt,
  normalize,
  normalLocal,
  normalViewGeometry,
  output,
  packNormalToRGB,
  pass,
  perspectiveDepthToViewZ,
  positionGeometry,
  positionWorld,
  pow,
  screenUV,
  select,
  smoothstep,
  step,
  texture,
  textureLoad,
  uniform,
  unpackRGBToNormal,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { MeshBasicNodeMaterial, RenderPipeline, type WebGPURenderer } from 'three/webgpu';
import type { TslNode as N } from '../../../src/world/mesh/tsl';

export const INK = '#16110e';
const rgb = (hex: string) => new THREE.Color(hex);
const vec = (hex: string) => {
  const c = rgb(hex);
  return vec3(c.r, c.g, c.b);
};

/** Switches the page flips on every person at once. */
export const look = {
  // the key light, from the front left and above: the bands follow it
  light: uniform(new THREE.Vector3(-0.45, 0.75, 0.55).normalize()),
  hatch: uniform(1),
  painted: uniform(1),
};

/** How one part of a body is painted. Every number is 0 to 1 unless it says otherwise. */
export interface Paint {
  color: string;
  shadow?: string; // what the colour is multiplied by in the shade: cool and purple, never grey
  grime?: number; // dirt in blotches
  mud?: number; // dirt rising from the ground, to about 30 cm
  gloss?: number; // a hard painted highlight: leather, hair, chrome, glass, nylon
  scratch?: number; // thin scratches: above 0 dark (chrome, skin), below 0 light (worn leather, scuffed rubber)
  speckle?: number; // a fine grain: stubble, denim, fur
  stain?: number; // which of the person's stains (1 to 4) may land on it; 0 none
}

/** A stain on one person: a blob with a ragged edge, in the person's own space, painted only on parts that take it. */
export interface Stain {
  at: [x: number, y: number, z: number];
  radius: number; // m
  color: string;
  group: number; // the Paint's stain number it lands on
}

// ---------- the one material ----------
// Per pixel: one sample of a small tiling noise texture, shared by every person, whose four channels feed everything
// that needs noise: R the paint's blotches and the grime, G the band edges' and stains' ragged edges and the hatching's
// wobble, B the scratches (stretched one way), A the fine grain. The texture is read on the axis the surface faces most,
// in the person's own space, so the paint stays on the body as he walks. Made once, on the CPU, at load.
const NOISE_SIZE = 256;
const NOISE_TILE_M = 0.9; // one repeat of the texture on the body
const hash2 = (x: number, y: number, seed: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
// value noise that wraps at `cells`, so the texture tiles
function valueNoise(u: number, v: number, cells: number, seed: number, stretch = 1) {
  const cx = cells,
    cy = Math.max(1, Math.round(cells / stretch)),
    x = u * cx,
    y = v * cy,
    x0 = Math.floor(x),
    y0 = Math.floor(y),
    fx = x - x0,
    fy = y - y0,
    sx = fx * fx * (3 - 2 * fx),
    sy = fy * fy * (3 - 2 * fy),
    at = (i: number, j: number) => hash2(((i % cx) + cx) % cx, ((j % cy) + cy) % cy, seed),
    top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx,
    bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
  return top + (bottom - top) * sy;
}
function noiseTexture() {
  const data = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
  for (let j = 0; j < NOISE_SIZE; j++)
    for (let i = 0; i < NOISE_SIZE; i++) {
      const u = i / NOISE_SIZE,
        w = j / NOISE_SIZE,
        k = (j * NOISE_SIZE + i) * 4,
        blot = valueNoise(u, w, 6, 1) * 0.55 + valueNoise(u, w, 12, 2) * 0.3 + valueNoise(u, w, 24, 3) * 0.15,
        edge = valueNoise(u, w, 24, 4) * 0.6 + valueNoise(u, w, 48, 5) * 0.4,
        ridge = 1 - Math.abs(valueNoise(u, w, 40, 6, 5) * 2 - 1); // stretched 5 to 1: scratches run along
      data[k] = blot * 255;
      data[k + 1] = edge * 255;
      data[k + 2] = ridge * 255;
      data[k + 3] = hash2(i, j, 7) * 255;
    }
  const t = new THREE.DataTexture(data, NOISE_SIZE, NOISE_SIZE);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
const NOISE = noiseTexture();

// hatch lines on the surface's own uv: no noise of their own, bent a little by `wobble`, as a hand would
function hatchLines(uv: N, wobble: N, angle: number): N {
  const t = dot(uv, vec2(Math.cos(angle), Math.sin(angle)))
      .mul(70)
      .add(wobble),
    f = abs(fract(t).sub(0.5)),
    w = fwidth(t);
  return float(1).sub(smoothstep(float(0.12).sub(w), float(0.12).add(w), f));
}

/** Where a pixel's paint comes from: the vertices (a body merged here) or a palette (a model made in Blender). */
interface PaintSource {
  colour: N;
  shadow: N;
  a: N; // grime, gloss, scratch, speckle
  b: N; // mud, stain group, part id (for the ink)
}
const fromVertices = (): PaintSource => ({
  colour: attribute('aColor', 'vec3'),
  shadow: attribute('aShadow', 'vec3'),
  a: attribute('aLook', 'vec4'),
  b: attribute('aLook2', 'vec3'),
});

function paintMaterial(stains: readonly Stain[], source: () => PaintSource = fromVertices): MeshBasicNodeMaterial {
  const m = new MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const { colour, shadow, a, b } = source(),
      // the body as it was modelled, before a skeleton bends it, so the paint stays on the cloth as he moves
      p: N = positionGeometry,
      n: N = normalize(normalLocal),
      N0: N = select(frontFacing, n, n.negate()),
      an: N = abs(N0),
      // the axis the surface faces most picks the plane the noise and the hatching are read on
      uv: N = select(
        an.x.greaterThan(an.y).and(an.x.greaterThan(an.z)),
        p.zy,
        select(an.y.greaterThan(an.z), p.xz, p.xy),
      ),
      noise: N = texture(NOISE, uv.div(NOISE_TILE_M)),
      blot: N = noise.r,
      edge: N = noise.g,
      // the light and the eye in the person's own space, so the bands need no normal turned to the world
      L: N = normalize(modelWorldMatrixInverse.mul(vec4(look.light, 0)).xyz),
      V: N = normalize(modelWorldMatrixInverse.mul(vec4(cameraPosition.sub(positionWorld), 0)).xyz);
    let base: N = colour.mul(blot.mul(0.16).add(0.92));
    base = mix(base, colour.mul(0.7), step(0.6, noise.a).mul(a.w));
    for (const s of stains) {
      const d = length(p.sub(vec3(...s.at)))
        .div(s.radius)
        .add(edge.sub(0.5).mul(0.9));
      const on = step(abs(b.y.sub(s.group)), 0.5);
      base = mix(
        base,
        vec(s.color),
        float(1)
          .sub(smoothstep(0.7, 1, d))
          .mul(0.85)
          .mul(on),
      );
    }
    const grime = max(
      smoothstep(0.55, 0.75, blot).mul(a.x),
      float(1)
        .sub(smoothstep(0, 0.3, p.y))
        .mul(b.x)
        .mul(blot.mul(0.4).add(0.6)),
    );
    base = mix(base, vec('#3b2f24'), min(grime, 0.85));
    // three flat bands, their edges painted, not ruled
    const ndl = dot(N0, L).add(edge.sub(0.5).mul(0.3));
    let c: N = select(
      ndl.greaterThan(0.38),
      base.mul(1.04),
      select(ndl.greaterThan(-0.08), base.mul(mix(shadow, vec3(1), 0.45)), base.mul(shadow)),
    );
    const H = normalize(L.add(V)),
      spec = pow(max(dot(N0, H), 0), 36);
    c = mix(c, vec3(1, 0.97, 0.9), step(0.55, spec).mul(a.y));
    // scratches: dark ink, or the colour worn pale
    const scratched = step(0.93, noise.b).mul(abs(a.z));
    c = mix(c, select(a.z.greaterThan(0), vec(INK), base.mul(1.9).add(0.08)), scratched);
    // hatching where the light falls off: one way in the half-shade, crossed in the shade
    const wobble = edge.mul(1.6);
    const hatch = max(
      hatchLines(uv, wobble, 0.8).mul(float(1).sub(smoothstep(-0.2, 0.38, ndl))),
      hatchLines(uv, wobble, -0.75).mul(float(1).sub(smoothstep(-0.5, -0.08, ndl))),
    );
    c = mix(c, vec(INK), hatch.mul(0.7).mul(look.hatch));
    const plain = colour.mul(max(dot(N0, L), 0).mul(0.45).add(0.55));
    return vec4(mix(plain, c, look.painted), 1);
  })();
  // the part id beside the normal, for the ink pass: a line where one paint meets another
  m.mrtNode = mrt({ normal: vec4(packNormalToRGB(normalViewGeometry), source().b.z.div(255)) });
  return m;
}

// ---------- building a body ----------
// Detail kept to the budget: a sphere is 10 × 7, a tube 10 round. Raise them only where a silhouette shows facets.
const SPHERE = [10, 7] as const,
  ROUND = 10;
const PAINT = Symbol('paint');
type Painted = THREE.Mesh & { [PAINT]?: Paint };

export const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const _up = new THREE.Vector3(0, 1, 0),
  _d = new THREE.Vector3();

export function part(g: THREE.Object3D, geo: THREE.BufferGeometry, paint: Paint): THREE.Mesh {
  const m: Painted = new THREE.Mesh(geo);
  m[PAINT] = paint;
  g.add(m);
  return m;
}

// A rounded, tapered tube along y, from radius r0 at the bottom to r1 at the top, closed with domes: a limb, a torso,
// a boot's shaft.
// `round` is its segments round, `capSteps` the steps in each dome: a thin rod needs few of either
export function tube(len: number, r0: number, r1: number, cap = 0.6, round = ROUND, capSteps = 2) {
  const pts: THREE.Vector2[] = [],
    h = len / 2;
  for (let i = 0; i <= capSteps; i++) {
    const a = (i / capSteps) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.sin(a) * r0, -h - Math.cos(a) * r0 * cap));
  }
  pts.push(new THREE.Vector2((r0 + r1) / 2, 0));
  for (let i = 0; i <= capSteps; i++) {
    const a = (i / capSteps) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.cos(a) * r1, h + Math.sin(a) * r1 * cap));
  }
  return new THREE.LatheGeometry(pts, round);
}

/** A lathe from a profile of [radius, y] pairs: a torso, a pelvis, a cuff. */
export function lathe(profile: [r: number, y: number][], segments = 14, phiStart = 0, phiLength = Math.PI * 2) {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
    phiStart,
    phiLength,
  );
}

/** A tube from `a` to `b`, radius r0 at a and r1 at b. */
export function limb(
  g: THREE.Object3D,
  a: THREE.Vector3,
  b: THREE.Vector3,
  r0: number,
  r1: number,
  paint: Paint,
  round = ROUND,
  capSteps = 2,
) {
  _d.subVectors(a, b);
  const m = part(g, tube(_d.length(), r1, r0, 0.6, round, capSteps), paint);
  m.position.addVectors(a, b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(_up, _d.normalize());
  return m;
}

export function ball(
  g: THREE.Object3D,
  r: number,
  at: THREE.Vector3,
  scale: [number, number, number],
  paint: Paint,
  detail: readonly [number, number] = SPHERE,
) {
  const m = part(g, new THREE.SphereGeometry(r, ...detail), paint);
  m.position.copy(at);
  m.scale.set(...scale);
  return m;
}

// A box, rounded only when r is 2 cm or more: a rounded box costs about 108 triangles at the least, a plain one 12,
// and the ink draws a plain one's edges, which suits the small parts
export function block(
  g: THREE.Object3D,
  [w, h, d]: [number, number, number],
  at: THREE.Vector3,
  paint: Paint,
  r = 0,
  segments = 1,
) {
  const geo =
      r >= 0.02
        ? new RoundedBoxGeometry(w, h, d, segments, Math.min(r, w / 2 - 0.0005, h / 2 - 0.0005, d / 2 - 0.0005))
        : new THREE.BoxGeometry(w, h, d),
    m = part(g, geo, paint);
  m.position.copy(at);
  return m;
}

/** A tube along a curve: a chain, a drawstring, a lock of hair. */
export function strand(g: THREE.Object3D, points: THREE.Vector3[], radius: number, paint: Paint, segments = 10) {
  return part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 5), paint);
}

/** Merges the parts built under `build` into one mesh with one material: one draw call. */
export function person(build: THREE.Object3D, stains: readonly Stain[] = []): THREE.Mesh {
  build.updateMatrixWorld(true);
  const geos: THREE.BufferGeometry[] = [],
    ids = new Map<Paint, number>();
  build.traverse(o => {
    const paint = (o as Painted)[PAINT];
    if (!paint) return;
    const src = (o as THREE.Mesh).geometry,
      geo = (src.index ? src.toNonIndexed() : src.clone()).applyMatrix4(o.matrixWorld);
    geo.deleteAttribute('uv');
    const n = geo.attributes.position.count,
      fill = (size: number, values: number[]) =>
        new THREE.BufferAttribute(
          Float32Array.from({ length: n * size }, (_, i) => values[i % size]),
          size,
        );
    const c = rgb(paint.color),
      s = rgb(paint.shadow ?? '#5d5470');
    geo.setAttribute('aColor', fill(3, [c.r, c.g, c.b]));
    geo.setAttribute('aShadow', fill(3, [s.r, s.g, s.b]));
    geo.setAttribute('aLook', fill(4, [paint.grime ?? 0.3, paint.gloss ?? 0, paint.scratch ?? 0, paint.speckle ?? 0]));
    if (!ids.has(paint)) ids.set(paint, ids.size + 1);
    geo.setAttribute('aLook2', fill(3, [paint.mud ?? 0, paint.stain ?? 0, ids.get(paint) ?? 0]));
    geos.push(geo);
  });
  const merged = mergeGeometries(geos);
  if (!merged) throw new Error('the parts could not be merged');
  for (const g of geos) g.dispose();
  return new THREE.Mesh(merged, paintMaterial(stains));
}

export const trianglesOf = (m: THREE.Mesh) =>
  (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;

// ---------- a person made in Blender ----------
/** One paint of a model's palette, as docs/plans/npc-drafts/blender/wagge.py writes it into the file. */
interface PalettePaint {
  color: [number, number, number];
  shadow: [number, number, number];
  grime: number;
  gloss: number;
  scratch: number;
  speckle: number;
  mud: number;
  stain: number;
}

// The palette as a small texture: one column a paint (column 0 unused, as paint numbers start at 1), and four rows:
// the colour, the shade, grime-gloss-scratch-grain, and mud-stain-part. A crowd could keep one row of outfits a
// person and pick it per instance; here there's one.
function paletteTexture(palette: readonly PalettePaint[]) {
  const w = palette.length + 1,
    data = new Float32Array(w * 4 * 4),
    put = (column: number, row: number, values: number[]) => data.set(values, (row * w + column) * 4);
  palette.forEach((p, i) => {
    put(i + 1, 0, [...p.color, 1]);
    put(i + 1, 1, [...p.shadow, 1]);
    put(i + 1, 2, [p.grime, p.gloss, p.scratch, p.speckle]);
    put(i + 1, 3, [p.mud, p.stain, i + 1, 0]);
  });
  const t = new THREE.DataTexture(data, w, 4, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
}

/**
 * Gives a model made in Blender the gritty material: its vertices carry a paint number in the red of their colour
 * (number / 255), and its palette and stains are in the object's extras (`palette`, `stains`, JSON).
 */
export function paintModel(root: THREE.Object3D) {
  root.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    let extras: { palette?: string; stains?: string } = {};
    for (let a: THREE.Object3D | null = mesh; a && !extras.palette; a = a.parent) extras = a.userData as typeof extras;
    if (!extras.palette) return;
    const palette = paletteTexture(JSON.parse(extras.palette) as PalettePaint[]),
      stains = JSON.parse(extras.stains ?? '[]') as Stain[],
      row = (r: number) => textureLoad(palette, ivec2(int(attribute('color', 'vec4').r.mul(255).round()), int(r))),
      source = (): PaintSource => ({
        colour: row(0).rgb,
        shadow: row(1).rgb,
        a: row(2),
        b: row(3).xyz,
      });
    mesh.material = paintMaterial(stains, source);
  });
}

// ---------- the ink, in one pass over the screen ----------
// The scene is drawn once into its colour and its normals; a pass over the screen then draws a line where the depth
// jumps (a silhouette, on the nearer side) or the surface turns sharply (a crease, such as where two parts meet). The
// same width everywhere, in pixels, thinning with distance so a far person isn't all ink. The ground isn't inked: it
// writes no depth.
const CREASE_DEG = 38;
const SILHOUETTE_STEP = 0.03; // of the pixel's distance
const LINE_PX = 5; // at the reference distance, in CSS pixels
const LINE_REF_M = 6;

export function inkPipeline(renderer: WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const scenePass = pass(scene, camera, { samples: 4 });
  // the normal in rgb and the part id in alpha: 0 for anything that isn't a person, whose material writes its own
  // (paintMaterial), so the box drafts get their lines from the normals alone
  scenePass.setMRT(mrt({ output, normal: vec4(packNormalToRGB(normalViewGeometry), 0) }));
  scenePass.getTexture('normal').type = THREE.UnsignedByteType;
  const colour: N = scenePass.getTextureNode('output'),
    normals: N = scenePass.getTextureNode('normal'),
    depth: N = scenePass.getTextureNode('depth'),
    near = uniform(camera.near).onRenderUpdate(() => camera.near),
    far = uniform(camera.far).onRenderUpdate(() => camera.far),
    _size = new THREE.Vector2(),
    texel = uniform(new THREE.Vector2()).onRenderUpdate(() => {
      renderer.getDrawingBufferSize(_size);
      return _size.set(1 / _size.x, 1 / _size.y);
    }),
    pixelRatio = uniform(1).onRenderUpdate(() => renderer.getPixelRatio()),
    on = uniform(1),
    cosCrease = Math.cos((CREASE_DEG * Math.PI) / 180),
    distanceAt = (uv: N): N => perspectiveDepthToViewZ(depth.sample(uv).x, near, far).negate(),
    normalAt = (uv: N): N => unpackRGBToNormal(normals.sample(uv).xyz),
    idAt = (uv: N): N => normals.sample(uv).w;

  const inked = Fn(() => {
    const uv: N = screenUV,
      here: N = colour.sample(uv),
      z: N = depth.sample(uv).x,
      d: N = distanceAt(uv),
      n: N = normalAt(uv),
      id: N = idAt(uv),
      // the line's half width in pixels: full near, thinner farther off, never under one
      r: N = max(
        float(LINE_PX / 2)
          .mul(pixelRatio)
          .mul(min(float(LINE_REF_M).div(d), 1)),
        1,
      ),
      step0: N = d.mul(SILHOUETTE_STEP);
    let line: N = float(0);
    // eight neighbours on a ring of radius r
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2,
        o: N = vec2(Math.cos(a), Math.sin(a)).mul(texel).mul(r),
        farther: N = step(step0, distanceAt(uv.add(o)).sub(d)),
        // a crease, or where one part meets another, is drawn from both sides, so it looks only half as far: the
        // same width as a silhouette
        half: N = uv.add(o.mul(0.5)),
        creased: N = step(n.dot(normalAt(half)), cosCrease),
        seam: N = step(0.5 / 255, abs(idAt(half).sub(id)));
      line = max(line, max(farther, max(creased, seam)));
    }
    // only on something drawn (the ground and the sky write no depth), and only while the ink is on
    line = line.mul(step(z, 0.99999)).mul(on);
    return vec4(mix(here.rgb, vec(INK), line), here.a);
  });
  const pipeline = new RenderPipeline(renderer, inked());
  pipeline.outputColorTransform = false; // the colours are already as they should look
  return { render: () => pipeline.render(), on };
}

// ---------- the ground ----------
/** Where the hatched shadows under the figures lie on the ground (x, z): the page moves them with the figures. */
export const groundShadows = [0, 1, 2, 3].map(() => uniform(new THREE.Vector2(99, 0)));

/** The ground they stand on, dusty, with a hatched shadow under each pair of feet. Writes no depth, so isn't inked. */
export function dustyGround(): THREE.Mesh {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }),
    pos = positionWorld,
    p = pos.xz,
    grain = texture(NOISE, p.div(3)).r;
  let c: N = mix(vec3(0.72, 0.62, 0.47), vec3(0.6, 0.5, 0.38), grain);
  c = mix(c, vec3(0.45, 0.37, 0.29), step(0.75, texture(NOISE, p.div(2.8)).a).mul(0.5)); // grit
  const shade = max(
      ...(groundShadows.map(at =>
        float(1).sub(smoothstep(0.55, 1, length(p.sub(at).div(vec2(0.4, 0.26))).add(grain.sub(0.5).mul(0.4)))),
      ) as [N, N, N, N]),
    ),
    t = p.x.add(p.y).mul(70),
    line = float(1).sub(smoothstep(0.1, 0.2, abs(fract(t).sub(0.5))));
  c = mix(c, c.mul(0.62), shade);
  c = mix(c, vec3(0.09, 0.07, 0.06), shade.mul(line).mul(0.7).mul(look.hatch));
  m.colorNode = vec4(c, 1);
  m.opacityNode = float(1).sub(smoothstep(3, 4.5, length(p)));
  return new THREE.Mesh(new THREE.CircleGeometry(4.5, 48).rotateX(-Math.PI / 2), m);
}
