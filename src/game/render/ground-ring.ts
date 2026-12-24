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

/** A mark ring's material, in a colour written as sRGB (`'#f4f1e6'` or `0xf2c230`). */
export function markRingMaterial(colour: string | number, opacity = MARK_RING_OPACITY) {
  return new THREE.MeshBasicMaterial({
    color: col(colour),
    transparent: true,
    opacity,
    depthWrite: false, // seen only from above, so one side: two sides of a see-through mesh take two draws
    polygonOffset: true, // drawn over the ground it lies on, even far off where depth is coarse
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -6,
  });
}

/** A ring of outer radius `radiusM` laid over the ground round (x, z): a flat one would sink on one side of a slope and
 * float on the other. Its points are relative to `base`, the ground's height at (x, z), where the mesh goes. */
function groundRingGeometry(
  x: number,
  z: number,
  radiusM: number,
  groundAt: (x: number, z: number) => number,
  liftM: number,
) {
  const geo = new THREE.RingGeometry(
    radiusM - MARK_RING_WIDTH_M,
    radiusM,
    Math.max(40, Math.round(radiusM * MARK_RING_SEGMENTS_PER_M)),
  );
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute,
    base = groundAt(x, z);
  for (let i = 0; i < pos.count; i++) pos.setY(i, groundAt(x + pos.getX(i), z + pos.getZ(i)) - base + liftM);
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
  const { geo, base } = groundRingGeometry(x, z, radiusM, groundAt, liftM),
    ring = new THREE.Mesh(geo, mat);
  ring.position.set(x, base, z);
  ring.castShadow = ring.receiveShadow = false;
  return ring;
}
