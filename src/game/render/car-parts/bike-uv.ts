// Planar texture coordinates for the crosser's parts (#1784). The model's meshes carry only position and normal, so a part that
// takes a pattern or a number gets a UV set projected from the bike's frame (-z forward, +x right, y up), fitted to the mesh's own box.
import * as THREE from 'three';

/** How a mesh is projected. */
export const BikeUv = {
  /** From the side with the nose to the right (u) on both sides, for patterns: flames point forward on each. */
  PATTERN: 'pattern',
  /** From the side, reading the right way round on each: nose to the right on the right side, to the left on the left. */
  SIDE_NUMBER: 'side-number',
  /** From the front, looking at the bike: its right (+x) is on the viewer's left. */
  FRONT_NUMBER: 'front-number',
} as const;
export type BikeUv = (typeof BikeUv)[keyof typeof BikeUv];

const MODE_KEY = 'bikeUvMode'; // on the geometry's userData: the projection its uv holds

/** Gives `geo` the uv set for `mode`, in place, once: the geometry is the model's, shared by every copy of it, and a part has one use. */
export function ensureBikeUv(geo: THREE.BufferGeometry, mode: BikeUv) {
  if (geo.userData[MODE_KEY] === mode) return;
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!,
    pos = geo.attributes.position!,
    uv = new Float32Array(pos.count * 2),
    spanX = Math.max(max.x - min.x, 1e-6),
    spanY = Math.max(max.y - min.y, 1e-6),
    spanZ = Math.max(max.z - min.z, 1e-6);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    let u: number;
    if (mode === BikeUv.FRONT_NUMBER) u = (max.x - x) / spanX;
    else if (mode === BikeUv.SIDE_NUMBER && x < 0) u = (z - min.z) / spanZ;
    else u = (max.z - z) / spanZ;
    uv[i * 2] = u;
    uv[i * 2 + 1] = (y - min.y) / spanY;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.userData[MODE_KEY] = mode;
}
