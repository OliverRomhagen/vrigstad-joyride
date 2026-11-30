import * as THREE from 'three';
import type { RaceTrack } from '../data';
import { TRACK_APRON_M, TRACK_HALF_W_M, TRACK_LIFT_M } from '../race-track';

/**
 * The raceway's dirt as one mesh: a strip either side of each racing line, following the terrain, with an apron of earth
 * either side that slopes down to the ground, so a table or berm rises out of it rather than floating. A loop is closed,
 * the start straight is open. Adds nothing to a scene; the page adds it and disposes it.
 */
export function raceTrackMesh(
  tracks: readonly RaceTrack[],
  ground: {
    heightAt: (x: number, z: number) => number; // the dirt's height (src/world/race-track.ts), features included
    groundAt: (x: number, z: number) => number; // the terrain under it, for the apron's outer edge
  },
  material: THREE.Material,
) {
  const positions: number[] = [];
  const indices: number[] = [];
  // four columns across the strip, from the apron's outer edge to its other: the dirt is the middle two
  const OFFSETS = [-(TRACK_HALF_W_M + TRACK_APRON_M), -TRACK_HALF_W_M, TRACK_HALF_W_M, TRACK_HALF_W_M + TRACK_APRON_M];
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
      for (const o of OFFSETS) {
        const px = x - dz * o,
          pz = z + dx * o;
        const edge = Math.abs(o) > TRACK_HALF_W_M;
        // the dirt takes the features; the apron's outer edge is plain terrain, so the slope runs down to the ground
        const h = edge ? ground.groundAt(px, pz) + TRACK_LIFT_M : ground.heightAt(px, pz);
        positions.push(px, h, pz);
      }
    }
    const segs = closed ? n : n - 1;
    for (let k = 0; k < segs; k++)
      for (let j = 0; j < OFFSETS.length - 1; j++) {
        const a = base + 4 * k + j,
          c = base + 4 * ((k + 1) % n) + j;
        // wound so the normals point up: seen from above, the dirt and the apron are their front faces
        indices.push(a, a + 1, c, a + 1, c + 1, c);
      }
  };
  for (const t of tracks) {
    addStrip(t.loop, true);
    if (t.start) addStrip(t.start, false);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}
