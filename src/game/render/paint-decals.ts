// Plåt-Pelle's decals on a car (sim/paint-jobs.ts): flames, rally stripes and a rally number, projected onto the car's painted panels
// with three's DecalGeometry, so they follow the body's curves. The textures are drawn once on a canvas and shared by every car;
// each car's decal geometry is its own, and disposeDecal frees it.
import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DECALS, type Decal, RALLY_NUMBER } from '#game/sim/paint-jobs';
import { STICKER_IDS, STICKER_TEXT } from '#game/sim/parts/sticker';
import { VINYL_IDS } from '#game/sim/parts/vinyl';

/** The name on a decal's meshes, so the driver's view clips them with the body they're painted on (cockpit.ts). */
export const DECAL_NODE = 'decal';

/** A painted panel, and the matrix that places it in the car's frame (metres; x right, y up, -z forward). */
export interface Panel {
  geometry: THREE.BufferGeometry;
  toFrame: THREE.Matrix4;
}

/**
 * A model's windows, in the car's frame: `box` holds them all, and `covers` tells whether glass lies over the point `at`, seen from
 * the way `toward` (a unit vector): the way the panels a decal paints face. A model's body runs on under its glass, so a decal is cut away there.
 */
export interface Glass {
  box: THREE.Box3;
  covers: (at: THREE.Vector3, toward: THREE.Vector3) => boolean;
}

const stand = new THREE.Mesh(); // a stand-in for each panel: DecalGeometry reads only a mesh's geometry and matrixWorld
const FACING = 0.45; // a decal shows fully where its panel faces the projector at least this much (the cosine of the angle)
const FADE = 0.25; // and fades out over this much less
// the bonnet's flames take panels facing up and a little forward, so they follow its curve down to the nose but stay off the
// wings' rounded shoulders, where they would smear into straight streaks
const BONNET_FACING = new THREE.Vector3(0, 1, -0.5).normalize();
const BONNET_FACING_MIN = 0.7;
const AHEAD = 0.04; // the flames start this share of the car's length ahead of its nose, so their solid roots cover it
// what lies more than this far over a decal's paint counts as over it: a model's glass is laid a few millimetres over the body
// running on under it, and the panel the decal lies on is nearer than this
const COVER_SHORT_M = 0.001;
const GLASS_CELL_M = 0.1; // the windows' triangles are sorted into cells this wide across each projector's view, for the rays
const UP = new THREE.Vector3(0, 1, 0),
  RIGHT = new THREE.Vector3(1, 0, 0); // to lay a grid across a projector's way, with whichever lies further from it
const LIFT_M = 0.006; // a decal stands this far off the paint, so it doesn't flicker into it
const RALLY_DISC_M = 0.62; // across the rally number's disc
const NUMBER_AT = 0.45; // where along the car the rally number goes, as a share of its length from the nose
const RALLY_DISC_FILL = 0.85; // the most of the door's painted height the disc takes, so a shallow door shrinks it rather than cut it
const SPAN_STEP_M = 0.02; // how far apart the rays that find a side's visible paint are, top to bottom
const SPAN_FROM_M = 5; // where they start, out from the car's middle: beyond any car's side
const SPAN_TRIM_M = 0.05; // a strip about this thin across the paint (to a step of the rays) is trim, and the paint runs on past it; a sill is taller
const SPAN_MIN_M = 0.1; // less paint than this showing, the number takes the fixed spot rather than shrink to a speck
const STRIPES_M = 0.6; // across both rally stripes and the gap between them
const LIGHT_PAINT = 0.62; // a paint lighter than this (0–1) gets dark stripes, else light ones, so they always show

/** Where a model wants its rally number instead: along the car (share of its length from the nose), and lifted (m). */
export type NumberAt = { readonly at?: number; readonly lift?: number };

type Projector = {
  pos: THREE.Vector3;
  rot: THREE.Euler;
  size: THREE.Vector3; // across, up and deep, in the projector's own axes; it paints along its z
  facing: THREE.Vector3; // the way the panels it paints face, in the car's frame
  facingMin?: number; // how squarely they must face it; FACING when not given
  tex: THREE.Texture;
  lift?: number; // how far it stands off the paint (m); LIFT_M when not given: a vinyl under a decal, a sticker over both
  order?: number; // its meshes' renderOrder, which sorts the see-through ones: a vinyl under the decals, a sticker over them
};

/**
 * The meshes of `decal` on `panels`, placed in the car's frame; `paint`, the car's colour, picks the stripes' colour. `glass` is a
 * model's windows, and the decal is cut away where they cover it. `sideSpan` tells how far up a model's side its paint shows, for
 * the rally number (sideSpanByRays); `numberAt` moves the number on a model that needs it (vehicle-registry.ts rallyNumber).
 */
export function decalMeshes(
  decal: Decal,
  paint: string,
  panels: readonly Panel[],
  glass: Glass | null = null,
  sideSpan: SideSpan | null = null,
  numberAt?: NumberAt,
): THREE.Mesh[] {
  const box = boxOf(panels);
  if (!box) return [];
  return projectAll(projectors(decal, paint, box, glass?.box ?? null, sideSpan, numberAt), panels, glass);
}

// each projector's picture on the panels, cut away where glass covers it
function projectAll(list: readonly Projector[], panels: readonly Panel[], glass: Glass | null): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  for (const pr of list) {
    const pieces: THREE.BufferGeometry[] = [];
    for (const p of panels) {
      stand.geometry = p.geometry;
      stand.matrixWorld.copy(p.toFrame);
      const decal = new DecalGeometry(stand, pr.pos, pr.rot, pr.size),
        facing = facingOnly(decal, pr.facing, pr.facingMin ?? FACING, glass, pr.lift ?? LIFT_M);
      if (facing) pieces.push(facing);
    }
    if (!pieces.length) continue;
    const geo = pieces.length === 1 ? pieces[0]! : mergeGeometries(pieces);
    if (pieces.length > 1) for (const g of pieces) g.dispose();
    if (!geo) continue;
    const m = new THREE.Mesh(geo, material(pr.tex));
    m.name = DECAL_NODE;
    m.receiveShadow = true;
    if (pr.order) m.renderOrder = pr.order;
    out.push(m);
  }
  return out;
}

/** The painted panels' box in the car's frame, or null for none. */
function boxOf(panels: readonly Panel[]) {
  const box = new THREE.Box3(),
    part = new THREE.Box3();
  for (const p of panels) {
    p.geometry.boundingBox ?? p.geometry.computeBoundingBox();
    box.union(part.copy(p.geometry.boundingBox!).applyMatrix4(p.toFrame));
  }
  return box.isEmpty() ? null : box;
}

/** Takes a car's decal meshes off it and frees their geometry; the textures and materials are shared, and stay. */
export function disposeDecal(meshes: readonly THREE.Mesh[]) {
  for (const m of meshes) {
    m.removeFromParent();
    m.geometry.dispose();
  }
}

// where each decal goes, from the painted panels' box in the car's frame
function projectors(
  decal: Decal,
  paint: string,
  box: THREE.Box3,
  glass: THREE.Box3 | null,
  sideSpan: SideSpan | null,
  numberAt: NumberAt | undefined,
): Projector[] {
  const { min, max } = box,
    L = max.z - min.z,
    W = max.x - min.x,
    H = max.y - min.y;
  // on a side, s = 1 the right: its texture's u runs towards the nose on the right and the tail on the left
  const side = (s: 1 | -1, zc: number, zLen: number, yc: number, yLen: number, tex: THREE.Texture) =>
    sideProjector(box, s, zc, zLen, yc, yLen, tex);
  // from above: its texture's u runs to the right, v towards the nose; it reaches the top 60 % of the body
  const top = (zc: number, zLen: number, xLen: number, tex: THREE.Texture) => topProjector(box, zc, zLen, xLen, tex);
  if (decal === DECALS.FLAMES) {
    const nose = min.z - AHEAD * L,
      zLen = 0.42 * L,
      yc = min.y + 0.32 * H,
      yLen = 0.44 * H, // about as long against tall as the side picture, so the tongues aren't squashed
      bonnetLen = 0.34 * L;
    return [
      side(1, nose + zLen / 2, zLen, yc, yLen, textures().flamesNoseRight),
      side(-1, nose + zLen / 2, zLen, yc, yLen, textures().flames),
      {
        ...top(nose + bonnetLen / 2, bonnetLen, 0.85 * W, textures().flamesBonnet),
        facing: BONNET_FACING,
        facingMin: BONNET_FACING_MIN,
      },
    ];
  }
  if (decal === DECALS.STRIPES) return [top((min.z + max.z) / 2, 1.02 * L, STRIPES_M, stripes(paint))];
  const zc = min.z + (numberAt?.at ?? NUMBER_AT) * L,
    span = glass && sideSpan?.(zc, glass.min.y),
    door = span && span.high - span.low >= SPAN_MIN_M ? span : null,
    // on a model, the middle of the door's paint you can see, between its sill and the windows: a fixed share of the height put
    // it on the XC70's tall black sill, which hides the paint under it, and cut the disc; the stand-in has no glass box, and its share fits
    d = door ? Math.min(RALLY_DISC_M, RALLY_DISC_FILL * (door.high - door.low)) : RALLY_DISC_M,
    yc = door ? Math.min((door.low + door.high) / 2 + (numberAt?.lift ?? 0), door.high - d / 2) : min.y + 0.3 * H;
  return [side(1, zc, d, yc, d, textures().rallyNumber), side(-1, zc, d, yc, d, textures().rallyNumber)];
}

// a projector on a side of the painted panels' box (s = 1 the right), centred at zc and yc
function sideProjector(
  box: THREE.Box3,
  s: 1 | -1,
  zc: number,
  zLen: number,
  yc: number,
  yLen: number,
  tex: THREE.Texture,
): Projector {
  const W = box.max.x - box.min.x;
  return {
    pos: new THREE.Vector3((box.min.x + box.max.x) / 2 + (s * W) / 2, yc, zc),
    rot: new THREE.Euler(0, (s * Math.PI) / 2, 0),
    size: new THREE.Vector3(zLen, yLen, W),
    facing: new THREE.Vector3(s, 0, 0),
    tex,
  };
}

// a projector from above, centred at zc, which reaches the top 60 % of the body
function topProjector(box: THREE.Box3, zc: number, zLen: number, xLen: number, tex: THREE.Texture): Projector {
  return {
    pos: new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, zc),
    rot: new THREE.Euler(-Math.PI / 2, 0, 0),
    size: new THREE.Vector3(xLen, zLen, 1.2 * (box.max.y - box.min.y)),
    facing: new THREE.Vector3(0, 1, 0),
    tex,
  };
}

/** How far up a side's paint shows at z, in the car's frame, below `top`: what the eye sees, so not paint hidden behind a sill. */
export type SideSpan = (z: number, top: number) => { low: number; high: number } | null;

/**
 * A Glass from rays at the model: a point lies under glass when the outermost thing a ray from it, out along `toward`, meets is one
 * of the `windows`. `solid` is the rest of the body, so paint over glass (the Saab's roof edge, laid over the windscreen's top) keeps
 * its decal, and glass laid a few millimetres over paint (the body running on under a windscreen) cuts it; a box of the windows cut
 * that roof edge out of the rally stripes in a row of notches. Every ray of a projector runs the same way, so the triangles are
 * sorted once per way into a grid across it, and a ray tests only its own cell's: three's raycast tests every triangle of a mesh,
 * and at the whole model that froze the game for seconds.
 */
export function glassByRays(
  windows: readonly THREE.Mesh[],
  solid: readonly THREE.Mesh[],
  frameToWorld: THREE.Matrix4,
): Glass | null {
  const toFrame = frameToWorld.clone().invert(),
    m = new THREE.Matrix4(),
    v = new THREE.Vector3(),
    corners: number[] = [], // every triangle in the car's frame, nine numbers each
    isWindow: boolean[] = []; // and whether it is a window's
  const add = (mesh: THREE.Mesh, ofGlass: boolean) => {
    const pos = mesh.geometry.getAttribute('position'),
      index = mesh.geometry.getIndex(),
      n = index ? index.count : pos.count;
    m.multiplyMatrices(toFrame, mesh.matrixWorld);
    for (let k = 0; k < n; k++) {
      v.fromBufferAttribute(pos, index ? index.getX(k) : k).applyMatrix4(m);
      corners.push(v.x, v.y, v.z);
      if (k % 3 === 0) isWindow.push(ofGlass);
    }
  };
  for (const w of windows) add(w, true);
  if (!corners.length) return null;
  const box = new THREE.Box3().setFromArray(corners);
  for (const s of solid) add(s, false);
  const grids = new Map<string, ReturnType<typeof gridAcross>>(),
    ray = new THREE.Ray(), // from the point outwards, in the car's frame
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    hit = new THREE.Vector3();
  return {
    box,
    covers: (at, toward) => {
      if (!ray.set(at, toward).intersectsBox(box)) return false;
      const key = `${toward.x},${toward.y},${toward.z}`;
      let grid = grids.get(key);
      if (!grid) {
        grid = gridAcross(corners, toward);
        grids.set(key, grid);
      }
      let outermost = COVER_SHORT_M,
        covered = false;
      for (const t of grid.cellAt(at)) {
        a.fromArray(corners, t * 9);
        b.fromArray(corners, t * 9 + 3);
        c.fromArray(corners, t * 9 + 6);
        if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
        const along = hit.sub(at).dot(toward);
        if (along > outermost) {
          outermost = along;
          covered = isWindow[t]!;
        }
      }
      return covered;
    },
  };
}

// the triangles in `corners` sorted into GLASS_CELL_M cells on a plane across `toward`: a ray along it meets only its cell's
function gridAcross(corners: readonly number[], toward: THREE.Vector3) {
  const u = new THREE.Vector3().crossVectors(toward, Math.abs(toward.y) < 0.9 ? UP : RIGHT).normalize(),
    w = new THREE.Vector3().crossVectors(toward, u),
    p = new THREE.Vector3(),
    cells = new Map<string, number[]>(),
    cellOf = (x: number) => Math.floor(x / GLASS_CELL_M);
  for (let t = 0; t * 9 < corners.length; t++) {
    let u0 = Infinity,
      u1 = -Infinity,
      w0 = Infinity,
      w1 = -Infinity;
    for (let k = 0; k < 3; k++) {
      p.fromArray(corners, t * 9 + k * 3);
      const pu = p.dot(u),
        pw = p.dot(w);
      u0 = Math.min(u0, pu);
      u1 = Math.max(u1, pu);
      w0 = Math.min(w0, pw);
      w1 = Math.max(w1, pw);
    }
    for (let i = cellOf(u0); i <= cellOf(u1); i++)
      for (let j = cellOf(w0); j <= cellOf(w1); j++) {
        const key = `${i},${j}`,
          list = cells.get(key);
        if (list) list.push(t);
        else cells.set(key, [t]);
      }
  }
  const none: number[] = [];
  return { cellAt: (at: THREE.Vector3) => cells.get(`${cellOf(at.dot(u))},${cellOf(at.dot(w))}`) ?? none };
}

/**
 * A SideSpan from rays at the car's right side, from `top` down: each lands on whatever is in front, so a sill over the body's
 * paint ends the span, and a thin trim strip doesn't. `solid` is every part of the model but its glass; `paint` the painted panels among them.
 */
export function sideSpanByRays(
  solid: readonly THREE.Object3D[],
  paint: ReadonlySet<THREE.Object3D>,
  frameToWorld: THREE.Matrix4,
): SideSpan {
  const ray = new THREE.Raycaster(),
    from = new THREE.Vector3(),
    dir = new THREE.Vector3();
  return (z, top) => {
    // the longest stretch of paint, top to bottom, across strips thin enough to be trim (a rubbing strip, a crease line)
    let best: { low: number; high: number } | null = null,
      run: { low: number; high: number } | null = null;
    for (let y = top - SPAN_STEP_M; y > 0; y -= SPAN_STEP_M) {
      from.set(SPAN_FROM_M, y, z).applyMatrix4(frameToWorld);
      ray.set(from, dir.set(-1, 0, 0).transformDirection(frameToWorld));
      const hit = ray.intersectObjects(solid as THREE.Object3D[], false)[0];
      if (hit && paint.has(hit.object)) {
        // the strip between this paint and the last is what lies between the two hits, less a step of the rays on either side
        const bridged: boolean = !!run && run.low - y <= SPAN_TRIM_M + SPAN_STEP_M + 1e-6;
        run = run && bridged ? { low: y, high: run.high } : { low: y, high: y };
        if (!best || run.high - run.low > best.high - best.low) best = run;
      }
    }
    return best && best.high > best.low ? best : null;
  };
}

// the triangles of g that face `dir` and lie outside the glass. A projector also catches panels side-on, where its picture would
// smear: each vertex fades out, by its alpha, as its panel turns from facing `min` to facing FADE less, so where the body curves
// away from it (the shoulder between the side and the bonnet) the decal thins out softly instead of stopping in steps
function facingOnly(
  g: THREE.BufferGeometry,
  dir: THREE.Vector3,
  min: number,
  glass: Glass | null,
  lift: number,
): THREE.BufferGeometry | null {
  const pos = g.getAttribute('position'),
    nor = g.getAttribute('normal'),
    uv = g.getAttribute('uv');
  if (!pos?.count || !nor) {
    g.dispose();
    return null; // DecalGeometry gives normals for every panel with them, and a panel without would take the decal flat-on anyway
  }
  // DecalGeometry's clipped corners carry blended normals, a little short of unit length
  const alphaAt = (i: number) => {
    const x = nor.getX(i),
      y = nor.getY(i),
      z = nor.getZ(i),
      facing = (x * dir.x + y * dir.y + z * dir.z) / (Math.hypot(x, y, z) || 1);
    return Math.min(1, Math.max(0, (facing - (min - FADE)) / FADE));
  };
  const keep: number[] = [];
  for (let i = 0; i + 2 < pos.count; i += 3)
    if (Math.max(alphaAt(i), alphaAt(i + 1), alphaAt(i + 2)) > 0 && !(glass && underGlass(pos, i, glass, dir)))
      keep.push(i, i + 1, i + 2);
  if (!keep.length) {
    g.dispose();
    return null;
  }
  const copy = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, n: number, lift = 0) => {
    const out = new Float32Array(keep.length * n);
    keep.forEach((i, j) => {
      for (let c = 0; c < n; c++) out[j * n + c] = a.getComponent(i, c) + lift * nor.getComponent(i, c);
    });
    return new THREE.BufferAttribute(out, n);
  };
  const colour = new Float32Array(keep.length * 4).fill(1);
  keep.forEach((i, j) => {
    colour[j * 4 + 3] = alphaAt(i);
  });
  const f = new THREE.BufferGeometry();
  f.setAttribute('position', copy(pos, 3, lift));
  f.setAttribute('normal', copy(nor, 3));
  if (uv) f.setAttribute('uv', copy(uv, 2));
  f.setAttribute('color', new THREE.BufferAttribute(colour, 4)); // white: only its alpha changes the picture
  g.dispose();
  return f;
}

// the triangle from vertex i lies under the glass, seen from the projector: its middle is covered
const _mid = new THREE.Vector3();
function underGlass(
  pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  i: number,
  glass: Glass,
  toward: THREE.Vector3,
) {
  _mid.set(
    (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3,
    (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3,
    (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3,
  );
  return glass.covers(_mid, toward);
}

// ---------- vinyls and stickers (#461) ----------

const VINYL_LIFT_M = 0.003; // under the flames, which stand LIFT_M off the paint
const VINYL_ORDER = -1; // drawn before the decals, which are see-through too
const STICKER_LIFT_M = 0.009; // over the flames and the vinyl
const STICKER_ORDER = 1;
const STICKER_MIDDLE_AT = 0.38; // a bumper sticker's middle, as a share of the body's height from its bottom
const STICKER_WINDOW_GAP_M = 0.02; // the back-window sticker's top edge lies this far under the glass
const STICKER_BACK_FALLBACK = 0.55; // and where its middle goes on a model without glass
const BACK_FACING_MIN = 0.35; // the back of a car is often sloped: a sticker takes panels facing the rear at least this squarely

/**
 * Camouflage or rust laid over the whole body, following its shape: the two sides, and the top (roof, bonnet and boot) from above,
 * under any decal. `kind` is a VINYL_IDS value. Place the meshes like decalMeshes'.
 */
export function vinylMeshes(kind: string, panels: readonly Panel[], glass: Glass | null = null): THREE.Mesh[] {
  const box = boxOf(panels);
  if (!box) return [];
  const { side, top } = vinylTextures(kind),
    L = box.max.z - box.min.z,
    W = box.max.x - box.min.x,
    H = box.max.y - box.min.y,
    zc = (box.min.z + box.max.z) / 2,
    yc = (box.min.y + box.max.y) / 2;
  const list = [
    sideProjector(box, 1, zc, L, yc, H, side),
    sideProjector(box, -1, zc, L, yc, H, side),
    topProjector(box, zc, L, W, top),
  ];
  for (const p of list) {
    p.lift = VINYL_LIFT_M;
    p.order = VINYL_ORDER;
  }
  return projectAll(list, panels, glass);
}

/** A bumper sticker on the back, as it reads to a driver behind: `id` is a STICKER_IDS value. The one across the window sits under the glass, on the boot. */
export function stickerMeshes(id: string, panels: readonly Panel[], glass: Glass | null = null): THREE.Mesh[] {
  const box = boxOf(panels);
  if (!box) return [];
  const look = STICKER_LOOKS[id];
  if (!look) return [];
  const W = box.max.x - box.min.x,
    H = box.max.y - box.min.y,
    wide = look.share !== undefined ? look.share * W : look.widthM,
    high = wide / look.aspect,
    middleAt = box.min.y + STICKER_MIDDLE_AT * H,
    // across the back window: right under the glass, or a fixed share up the body where the model has none
    belowGlass = glass ? glass.box.min.y - STICKER_WINDOW_GAP_M - high / 2 : box.min.y + STICKER_BACK_FALLBACK * H,
    yc = look.share !== undefined ? Math.max(belowGlass, box.min.y + high / 2) : middleAt;
  const projector: Projector = {
    pos: new THREE.Vector3((box.min.x + box.max.x) / 2, yc, box.max.z),
    rot: new THREE.Euler(0, 0, 0), // its u runs to +x, which is a driver behind the car's right
    size: new THREE.Vector3(wide, high, 0.6),
    facing: new THREE.Vector3(0, 0, 1),
    facingMin: BACK_FACING_MIN,
    tex: stickerTexture(id, look),
    lift: STICKER_LIFT_M,
    order: STICKER_ORDER,
  };
  return projectAll([projector], panels, glass);
}

// what each sticker looks like: its text, colours, and either a width in metres or a share of the car's width, and the picture's proportions
type StickerLook = {
  text: string;
  aspect: number; // wide over high
  background?: string; // none: only the lettering
  ink: string;
  outline?: string;
} & ({ widthM: number; share?: undefined } | { share: number; widthM?: undefined }); // share: of the body's width
const STICKER_LOOKS: Readonly<Record<string, StickerLook>> = {
  [STICKER_IDS.ELK]: {
    text: STICKER_TEXT[STICKER_IDS.ELK]!,
    widthM: 0.7,
    aspect: 4.4,
    background: '#f2d21b',
    ink: '#161616',
  },
  [STICKER_IDS.VRIGSTAD]: {
    text: STICKER_TEXT[STICKER_IDS.VRIGSTAD]!,
    widthM: 0.46,
    aspect: 2.6,
    background: '#f6f3ea',
    ink: '#b3121f',
  },
  [STICKER_IDS.RAGGARE]: {
    text: STICKER_TEXT[STICKER_IDS.RAGGARE]!,
    share: 0.8,
    aspect: 4.5,
    ink: '#f6f3ea',
    outline: '#161616',
  },
};

const stickerTextures = new Map<string, THREE.Texture>();
function stickerTexture(id: string, look: StickerLook) {
  let t = stickerTextures.get(id);
  if (!t) {
    const w = 1024,
      h = Math.round(w / look.aspect);
    t = canvasTexture(w, h, ctx => {
      const pad = h * 0.08;
      if (look.background) {
        ctx.beginPath();
        ctx.roundRect(pad / 2, pad / 2, w - pad, h - pad, h * 0.18);
        ctx.fillStyle = look.background;
        ctx.fill();
        ctx.lineWidth = pad;
        ctx.strokeStyle = '#161616';
        ctx.stroke();
      }
      // the game's own fonts load in the page, not on a canvas: the rally number's stack, bold, shrunk until the text fits
      let size = h * 0.62;
      const font = (px: number) => `900 ${px}px "Arial Black", Arial, sans-serif`;
      ctx.font = font(size);
      const room = w - 4 * pad;
      const wide = ctx.measureText(look.text).width;
      if (wide > room) size *= room / wide;
      ctx.font = font(size);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      if (look.outline) {
        ctx.lineWidth = size * 0.16;
        ctx.strokeStyle = look.outline;
        ctx.strokeText(look.text, w / 2, h / 2 + size * 0.04);
      }
      ctx.fillStyle = look.ink;
      ctx.fillText(look.text, w / 2, h / 2 + size * 0.04);
    });
    stickerTextures.set(id, t);
  }
  return t;
}

// a small seeded generator for the blotches (render code, no game rolls): the same picture every time
function blotchRandom(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const vinylCache = new Map<string, { side: THREE.Texture; top: THREE.Texture }>();
function vinylTextures(kind: string) {
  let t = vinylCache.get(kind);
  if (!t) {
    const draw = kind === VINYL_IDS.RUST ? drawRust : drawCamo;
    t = {
      side: canvasTexture(1024, 320, ctx => draw(ctx, 1024, 320, 1)),
      top: canvasTexture(512, 1024, ctx => draw(ctx, 512, 1024, 2)),
    };
    vinylCache.set(kind, t);
  }
  return t;
}

// woodland camouflage, opaque: a tan ground with olive, brown and dark green blotches, each a few overlapping ellipses
const CAMO_GROUND = '#8a7d4b';
const CAMO_BLOTCHES = ['#4e5a2a', '#5b4026', '#2c3b22'] as const;
function drawCamo(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rnd = blotchRandom(1000 + seed);
  ctx.fillStyle = CAMO_GROUND;
  ctx.fillRect(0, 0, w, h);
  const unit = Math.min(w, h);
  for (const colour of CAMO_BLOTCHES) {
    ctx.fillStyle = colour;
    for (let i = 0; i < 16; i++) {
      const x = rnd() * w,
        y = rnd() * h;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(
          x + (rnd() - 0.5) * unit * 0.2,
          y + (rnd() - 0.5) * unit * 0.12,
          unit * (0.07 + rnd() * 0.12),
          unit * (0.04 + rnd() * 0.07),
          rnd() * Math.PI,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }
}

// rust, see-through: orange-brown patches that gather along the bottom edge (the sills, where a car really rusts) and speckle the rest
const RUST_TONES = ['#7a3d1a', '#a2531f', '#5a2c14', '#c27a37'] as const;
function drawRust(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rnd = blotchRandom(2000 + seed),
    unit = Math.min(w, h),
    flat = w > h; // a side: v runs up it, so the bottom is the picture's bottom
  const patch = (x: number, y: number, r: number) => {
    for (let k = 0; k < 5; k++) {
      ctx.globalAlpha = 0.35 + rnd() * 0.45;
      ctx.fillStyle = RUST_TONES[Math.floor(rnd() * RUST_TONES.length)]!;
      ctx.beginPath();
      ctx.ellipse(
        x + (rnd() - 0.5) * r,
        y + (rnd() - 0.5) * r * 0.6,
        r * (0.4 + rnd() * 0.6),
        r * (0.25 + rnd() * 0.4),
        rnd() * Math.PI,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  };
  if (flat) for (let i = 0; i < 70; i++) patch(rnd() * w, h * (0.78 + rnd() * 0.22), unit * (0.04 + rnd() * 0.07)); // the sill
  for (let i = 0; i < (flat ? 22 : 34); i++)
    patch(rnd() * w, rnd() * h * (flat ? 0.85 : 1), unit * (0.015 + rnd() * 0.05)); // and the rest
  ctx.globalAlpha = 1;
}

// ---------- textures ----------

const materials = new Map<THREE.Texture, THREE.MeshStandardMaterial>();
function material(tex: THREE.Texture) {
  let m = materials.get(tex);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      map: tex,
      vertexColors: true, // white, with an alpha that fades the decal where the body turns away (facingOnly)
      transparent: true,
      alphaTest: 0.02,
      depthWrite: false,
      roughness: 0.4,
    });
    materials.set(tex, m);
  }
  return m;
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

let made: ReturnType<typeof makeTextures> | null = null;
const textures = () => (made ??= makeTextures());

function makeTextures() {
  const flames = canvasTexture(1024, 280, ctx => drawFlames(ctx, 1024, 280, SIDE_TONGUES));
  const flamesNoseRight = flames.clone(); // the same picture, mirrored: on the right side its u runs towards the nose
  flamesNoseRight.repeat.x = -1;
  flamesNoseRight.offset.x = 1;
  flamesNoseRight.needsUpdate = true;
  // on the bonnet, from the nose (the top of the picture) back towards the windscreen
  const flamesBonnet = canvasTexture(512, 1024, ctx => {
    ctx.translate(512, 0);
    ctx.rotate(Math.PI / 2);
    drawFlames(ctx, 1024, 512, BONNET_TONGUES);
  });
  const rallyNumber = canvasTexture(256, 256, ctx => {
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.fillStyle = '#f6f3ea';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#161616';
    ctx.stroke();
    ctx.fillStyle = '#161616';
    ctx.font = '900 132px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(RALLY_NUMBER, 128, 136);
  });
  return { flames, flamesNoseRight, flamesBonnet, rallyNumber };
}

// hot-rod flames, `len` long from their roots on the left to their tips on the right, `wide` across. Each tongue is drawn along a
// wavy centre line that bends one way and then the other, narrowing to a tip that curls; a brighter core runs inside it.
type Tongue = {
  y: number; // where its root sits across the picture, as a share of `wide`
  tipX: number; // how far it reaches, as a share of `len`
  tipY: number; // where its tip ends up across the picture, as a share of `wide`
  half: number; // half its width at the root, as a share of `wide`
  bend: number; // how far its centre line swings either way, as a share of `wide`
  phase: number; // where in its swing it starts (rad)
  waves?: number; // how much it swings along its length (rad of the wave); 5.2, a little under one S, when not given
};
type Tongues = readonly Tongue[];
// kept clear of the picture's top and bottom edges, where the decal's box would cut them off straight
const SIDE_TONGUES: Tongues = [
  { y: 0.26, tipX: 0.95, tipY: 0.2, half: 0.14, bend: 0.12, phase: 0.4, waves: 7.5 },
  { y: 0.44, tipX: 0.7, tipY: 0.38, half: 0.15, bend: 0.2, phase: 2.6, waves: 7 },
  { y: 0.6, tipX: 0.9, tipY: 0.58, half: 0.15, bend: 0.2, phase: 4.6, waves: 7.5 },
  { y: 0.76, tipX: 0.6, tipY: 0.78, half: 0.12, bend: 0.1, phase: 1.5, waves: 7 },
];
const BONNET_TONGUES: Tongues = [
  { y: 0.12, tipX: 0.78, tipY: 0.08, half: 0.09, bend: 0.06, phase: 3 },
  { y: 0.3, tipX: 0.98, tipY: 0.24, half: 0.1, bend: 0.07, phase: 0.6 },
  { y: 0.5, tipX: 0.72, tipY: 0.5, half: 0.1, bend: 0.08, phase: 2 },
  { y: 0.7, tipX: 0.98, tipY: 0.76, half: 0.1, bend: 0.07, phase: 4.4 },
  { y: 0.88, tipX: 0.78, tipY: 0.92, half: 0.09, bend: 0.06, phase: 1.4 },
];
const ROOT_SHARE = 0.16; // the solid part at the nose, as a share of `len`, before the tongues part
const TONGUE_STEPS = 40;

// one tongue's outline: up one edge to the tip and back down the other, `grow` times its width and `reach` times its length
function tongueOutline(t: Tongue, len: number, wide: number, grow: number, reach: number): [number, number][] {
  const root = ROOT_SHARE * len,
    tipX = root + (t.tipX * len - root) * reach,
    centre = (k: number) => {
      const ease = k * k * (3 - 2 * k); // drifts from the root's place across to the tip's
      return [
        root * (1 - k) * 0.4 + tipX * k, // starts a little inside the solid root, so no seam shows
        (t.y + (t.tipY - t.y) * ease) * wide +
          Math.sin(t.phase + k * (t.waves ?? 5.2)) * t.bend * wide * Math.sin(Math.PI * k) -
          k ** 4 * 0.06 * wide, // the tip curls up
      ] as const;
    };
  const upper: [number, number][] = [],
    lower: [number, number][] = [];
  for (let i = 0; i <= TONGUE_STEPS; i++) {
    const k = i / TONGUE_STEPS,
      [x, y] = centre(k),
      [x2, y2] = centre(Math.min(1, k + 0.01)),
      [x1, y1] = centre(Math.max(0, k - 0.01)),
      dx = x2 - x1,
      dy = y2 - y1,
      d = Math.hypot(dx, dy) || 1,
      w = t.half * wide * grow * (1 - k) ** 0.75 * (1 + 0.18 * Math.sin(t.phase * 2 + k * 9)); // a little wobble in the width
    upper.push([x + (dy / d) * w, y - (dx / d) * w]);
    lower.push([x - (dy / d) * w, y + (dx / d) * w]);
  }
  return [...upper, ...lower.reverse()];
}

function traceOutline(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]!,
      [nx, ny] = pts[i + 1]!;
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); // through the midpoints: smooth, with no corners
  }
  const last = pts.at(-1)!;
  ctx.lineTo(last[0], last[1]);
}

function drawFlames(ctx: CanvasRenderingContext2D, len: number, wide: number, tongues: Tongues) {
  const fire = ctx.createLinearGradient(0, 0, len, 0);
  fire.addColorStop(0, '#fff3b0');
  fire.addColorStop(0.3, '#ffd21f');
  fire.addColorStop(0.65, '#ff7a12');
  fire.addColorStop(1, '#d4231a');
  const core = ctx.createLinearGradient(0, 0, len, 0);
  core.addColorStop(0, '#fffbe6');
  core.addColorStop(0.5, '#ffe45c');
  core.addColorStop(1, '#ffb020');
  const top = Math.min(...tongues.map(t => t.y - t.half)) * wide,
    bottom = Math.max(...tongues.map(t => t.y + t.half)) * wide,
    root = ROOT_SHARE * len;
  const body = () => {
    ctx.beginPath();
    ctx.rect(0, top, root, bottom - top);
    for (const t of tongues) traceOutline(ctx, tongueOutline(t, len, wide, 1, 1));
  };
  ctx.lineJoin = 'round';
  // the outline first, twice as wide, so the fill on top leaves only its outer half: no lines where the tongues overlap
  body();
  ctx.lineWidth = 0.05 * wide;
  ctx.strokeStyle = '#7a1208';
  ctx.stroke();
  body();
  ctx.fillStyle = fire;
  ctx.fill('nonzero');
  // the bright core inside each tongue, shorter and thinner
  ctx.beginPath();
  for (const t of tongues) traceOutline(ctx, tongueOutline(t, len, wide, 0.42, 0.72));
  ctx.fillStyle = core;
  ctx.fill('nonzero');
}

/** The stripes' colour on a car in `paint` (#rrggbb): light on a dark car, dark on a light one, so they always show. */
export function stripeColour(paint: string) {
  const n = Number.parseInt(paint.slice(1), 16),
    light = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return light > LIGHT_PAINT ? '#1b1b1b' : '#f4f1e6';
}
// two stripes and the gap between, across STRIPES_M
const stripeTextures = new Map<string, THREE.Texture>();
function stripes(paint: string) {
  const colour = stripeColour(paint);
  let t = stripeTextures.get(colour);
  if (!t) {
    t = canvasTexture(120, 8, ctx => {
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 44, 8);
      ctx.fillRect(76, 0, 44, 8);
    });
    stripeTextures.set(colour, t);
  }
  return t;
}
