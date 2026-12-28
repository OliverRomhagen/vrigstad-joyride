// The non-indexed, vertex-coloured geometry the vegetation and the gardens build their meshes from (#2477).
import '#world/three-legacy';
import * as THREE from 'three';

/** Flat arrays of corners, three numbers each: three corners make a triangle, no index. */
export interface ColouredSoup {
  pos: number[];
  nor: number[];
  rgb: number[];
}

/** The geometry of a soup of triangles, with its bounding sphere for culling. */
export function colouredGeometry({ pos, nor, rgb }: ColouredSoup): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  geo.computeBoundingSphere();
  return geo;
}
