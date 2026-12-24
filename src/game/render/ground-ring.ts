// The game's one way to mark a spot on the ground: a thin, see-through ring laid over the ground. A place's ring (the kiosk,
// a safehouse, Skroten), a gateway's, and the ring at a target's feet that targeting is planned to draw (#1478) all use it, so
// they read as one kind of mark and are retuned in one place. Only the colour and the size differ.
import * as THREE from 'three';
import { col } from '#world/three-legacy';

/** A mark ring's width (m), whatever its size: thin, so it reads as a line on the ground rather than a disc. */
export const MARK_RING_WIDTH_M = 0.14;
/** a mark ring's segments per metre of radius, so a wide one, such as Skroten's, stays round; never fewer than 40 */
const MARK_RING_SEGMENTS_PER_M = 24;
/** How far over the ground under each of its points a mark ring lies (m), with the material's polygon offset. */
const MARK_RING_LIFT_M = 0.05;
/** The lift for a ring over a surface drawn above the ground it is given, such as Skroten's asphalt, 0.05 m over the
 * terrain on a 3 m grid (render/skroten.ts): clear of it, and of its triangles' bulges in a dip. */
export const MARK_RING_HIGH_LIFT_M = 0.12;
/** subtle first: see-through enough to read as a mark, not a sign */
const MARK_RING_OPACITY = 0.45;

/** A mark ring's material, in a colour written as sRGB (`'#f4f1e6'` or `0xf2c230`); with `alphaMap`, cut by it. */
export function markRingMaterial(
  colour: string | number,
  opacity = MARK_RING_OPACITY,
  alphaMap: THREE.Texture | null = null,
) {
  return new THREE.MeshBasicMaterial({
    color: col(colour),
    transparent: true,
    opacity,
    alphaMap, // given here, never later: a map added after the first draw would rebuild the shader
    depthWrite: false, // seen only from above, so one side: two sides of a see-through mesh take two draws
    polygonOffset: true, // drawn over the ground it lies on, even far off where depth is coarse
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -6,
  });
}

/** How many dashes a dashed mark ring is cut into (a gateway's), and how long one turn of them takes (s). */
const DASHES = 8,
  DASH_TURN_S = 8;

/** The texture that cuts a ring into DASHES dashes (an alphaMap: every channel the same, as WebGL reads green and
 * WebGPU the whole value), repeated round it by the ring's angular u; `turnDashes` moves it. */
export function dashTexture() {
  const W = 16,
    data = new Uint8Array(W * 4);
  for (let i = 0; i < W; i++) data.fill(i < W * 0.6 ? 255 : 0, i * 4, i * 4 + 4); // a dash, then a gap
  const tex = new THREE.DataTexture(data, W, 1);
  tex.wrapS = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter; // soft ends, and no shimmer seen at a slant
  tex.repeat.set(DASHES, 1);
  tex.needsUpdate = true;
  return tex;
}

/** Turns a dash texture's dashes round their ring by `dt` (s): only its offset moves, a uniform, so nothing rebuilds. */
export function turnDashes(tex: THREE.Texture, dt: number) {
  tex.offset.x = (tex.offset.x + dt / DASH_TURN_S) % 1;
}

/** A ring from `innerM` to `outerM` (an inner 0 makes a disc) laid over the ground round (x, z): a flat one would sink
 * on one side of a slope and float on the other. Its u goes round it, so a dash texture cuts it; its points are relative
 * to `base`, the ground's height at (x, z), where the mesh goes. */
function groundRingGeometry(
  x: number,
  z: number,
  innerM: number,
  outerM: number,
  groundAt: (x: number, z: number) => number,
  liftM: number,
) {
  // a disc gets rings of points inside it too, or its middle would sink or float over a road's crown
  const around = Math.max(40, Math.round(outerM * MARK_RING_SEGMENTS_PER_M)),
    geo = new THREE.RingGeometry(innerM, outerM, around, innerM ? 1 : 4);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute,
    uv = geo.attributes.uv as THREE.BufferAttribute,
    base = groundAt(x, z);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i),
      pz = pos.getZ(i);
    pos.setY(i, groundAt(x + px, z + pz) - base + liftM);
    // RingGeometry lays its points out circle by circle, around + 1 to a circle, the last on the first: u from the
    // point's place in its circle, not its angle, which would jump from 1 to 0 within the last segment
    uv.setXY(i, (i % (around + 1)) / around, Math.hypot(px, pz) / outerM);
  }
  geo.computeBoundingSphere();
  return { geo, base };
}

/** A mark ring's mesh, placed over the ground round (x, z); `groundAt` is what is walked or driven on there, roads included. */
export function groundRing(
  x: number,
  z: number,
  radiusM: number,
  mat: THREE.Material,
  groundAt: (x: number, z: number) => number,
  liftM = MARK_RING_LIFT_M,
) {
  return placed(x, z, groundRingGeometry(x, z, radiusM - MARK_RING_WIDTH_M, radiusM, groundAt, liftM), mat);
}

/** The disc inside a mark ring of `radiusM`, up to the ring's inner edge so the two never overlap and their order can't
 * flicker: the faint fill a lit mark gets. */
export function groundDisc(
  x: number,
  z: number,
  radiusM: number,
  mat: THREE.Material,
  groundAt: (x: number, z: number) => number,
  liftM = MARK_RING_LIFT_M,
) {
  return placed(x, z, groundRingGeometry(x, z, 0, radiusM - MARK_RING_WIDTH_M, groundAt, liftM), mat);
}

function placed(x: number, z: number, { geo, base }: { geo: THREE.BufferGeometry; base: number }, mat: THREE.Material) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, base, z);
  mesh.castShadow = mesh.receiveShadow = false;
  return mesh;
}
