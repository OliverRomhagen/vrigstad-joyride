// The simple shapes the bolt-on designs are made of (#456), as geometries in the design's own frame (x right, y up, z to the rear).
// Positions and normals only: the merge drops the rest.
import * as THREE from 'three';

const ROUND_SEGMENTS = 14; // the ink draws creases sharper than 34 degrees, so a round part needs at least 12 sides to read as round

/** A box of size (w, h, d) centred at (x, y, z), tipped `rotX` about its own middle first (rear edge up when negative). */
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, rotX = 0) =>
  new THREE.BoxGeometry(w, h, d).rotateX(rotX).translate(x, y, z);

/** A rod along x, `length` long, through (x, y, z). */
export const rodAcross = (radius: number, length: number, x: number, y: number, z: number) =>
  new THREE.CylinderGeometry(radius, radius, length, ROUND_SEGMENTS).rotateZ(Math.PI / 2).translate(x, y, z);

/** A disc facing forward (along -z), `depth` thick, centred at (x, y, z). */
export const discFacingFront = (radius: number, depth: number, x: number, y: number, z: number) =>
  new THREE.CylinderGeometry(radius, radius, depth, ROUND_SEGMENTS).rotateX(Math.PI / 2).translate(x, y, z);

/** A rod along the car (z), `length` long, with its rear end at `endZ`, through (x, y). */
export const rodAlong = (radius: number, length: number, x: number, y: number, endZ: number) =>
  new THREE.CylinderGeometry(radius, radius, length, ROUND_SEGMENTS)
    .rotateX(Math.PI / 2)
    .translate(x, y, endZ - length / 2);
