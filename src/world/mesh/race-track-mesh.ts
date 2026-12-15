import * as THREE from 'three';
import type { RaceTrack } from '#world/data';
import { TRACK_HALF_W_M, TRACK_LIFT_M } from '#world/race-track';

// a bend sharper than this between one 2 m sample and the next gets a disc of dirt, so its outside is round (rad)
const TIGHT_BEND_RAD = 0.35;
const DISC_SEGMENTS = 16;

/**
 * The raceway's dirt as one mesh: a strip either side of each racing line, following the terrain. A loop is closed, the
 * start straight is open. Adds nothing to a scene; the page adds it and disposes it.
 *
 * Where the racing line turns tighter than the half-width (16 places at Hagabanan's hairpins), the inner edge folds back
 * over itself, and a triangle there would face down and be culled, leaving an arrow-shaped notch. Each triangle is wound
 * to face up instead, so a fold is drawn as more dirt on top of the dirt. The outside of such a bend would end in a point,
 * so each tight bend also gets a disc of dirt, the track's width across, which rounds it as the cars' dirt rule does.
 */
export function raceTrackMesh(
  tracks: readonly RaceTrack[],
  ground: { heightAt(x: number, z: number): number },
  material: THREE.Material,
) {
  const positions: number[] = [];
  const indices: number[] = [];
  // adds the triangle anticlockwise seen from above (+y), so it faces up whichever way its corners came
  const upTriangle = (i: number, j: number, k: number) => {
    const ax = positions[3 * j] - positions[3 * i],
      az = positions[3 * j + 2] - positions[3 * i + 2],
      bx = positions[3 * k] - positions[3 * i],
      bz = positions[3 * k + 2] - positions[3 * i + 2];
    if (az * bx - ax * bz >= 0) indices.push(i, j, k);
    else indices.push(i, k, j);
  };
  const vertex = (x: number, z: number) => {
    positions.push(x, ground.heightAt(x, z) + TRACK_LIFT_M, z);
    return positions.length / 3 - 1;
  };
  const addDisc = (x: number, z: number) => {
    const centre = vertex(x, z),
      rim = positions.length / 3;
    for (let k = 0; k < DISC_SEGMENTS; k++) {
      const t = (2 * Math.PI * k) / DISC_SEGMENTS;
      vertex(x + Math.cos(t) * TRACK_HALF_W_M, z + Math.sin(t) * TRACK_HALF_W_M);
    }
    for (let k = 0; k < DISC_SEGMENTS; k++) upTriangle(centre, rim + k, rim + ((k + 1) % DISC_SEGMENTS));
  };
  // how far the line turns at sample k, between the segment into it and the one out of it (rad)
  const bendAt = (line: number[], k: number, n: number) => {
    const a = (k - 1 + n) % n,
      b = (k + 1) % n;
    const h1 = Math.atan2(line[2 * k + 1] - line[2 * a + 1], line[2 * k] - line[2 * a]),
      h2 = Math.atan2(line[2 * b + 1] - line[2 * k + 1], line[2 * b] - line[2 * k]);
    return Math.abs(((h2 - h1 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
  };
  const addStrip = (line: number[], closed: boolean) => {
    const n = line.length / 2;
    if (n < 2) return;
    const base = positions.length / 3;
    for (let k = 0; k < n; k++) {
      // the direction of travel here: from the point before to the point after (wrapping on a loop)
      const a = closed || k > 0 ? (k - 1 + n) % n : 0,
        b = closed || k < n - 1 ? (k + 1) % n : n - 1;
      let dx = line[2 * b] - line[2 * a],
        dz = line[2 * b + 1] - line[2 * a + 1];
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;
      const x = line[2 * k],
        z = line[2 * k + 1];
      for (const side of [-1, 1]) vertex(x - dz * TRACK_HALF_W_M * side, z + dx * TRACK_HALF_W_M * side);
    }
    const segs = closed ? n : n - 1;
    for (let k = 0; k < segs; k++) {
      const a = base + 2 * k,
        c = base + 2 * ((k + 1) % n);
      upTriangle(a, a + 1, c);
      upTriangle(a + 1, c + 1, c);
    }
    for (let k = closed ? 0 : 1; k < (closed ? n : n - 1); k++)
      if (bendAt(line, k, n) > TIGHT_BEND_RAD) addDisc(line[2 * k], line[2 * k + 1]);
  };
  for (const t of tracks) {
    addStrip(t.loop, true);
    if (t.start) addStrip(t.start, false);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true; // as the terrain and the roads do, or a shadow stops at the dirt's edge
  return mesh;
}
