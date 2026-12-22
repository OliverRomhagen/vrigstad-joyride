// Moved from models.ts (#456) so the bolt-on parts can use it without the models' canvas textures.
import * as THREE from 'three';

// a side profile (z, y; the front is -z) extruded across the car, with rounded edges
export function extrude(pts: number[][], width: number, bevel: number) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  const depth = width - 2 * bevel,
    g = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.8,
      bevelSegments: 3,
      curveSegments: 4,
    });
  return g.rotateY(-Math.PI / 2).translate(depth / 2, 0, 0);
}
