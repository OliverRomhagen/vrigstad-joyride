import * as THREE from 'three';
import type { RaceTrack } from '#world/data';
import { TRACK_HALF_W_M, TRACK_LIFT_M } from '#world/race-track';

/**
 * The raceway's dirt as one mesh: a strip either side of each racing line, following the terrain. A loop is closed, the
 * start straight is open. Adds nothing to a scene; the page adds it and disposes it.
 */
export function raceTrackMesh(
  tracks: readonly RaceTrack[],
  ground: { heightAt(x: number, z: number): number },
  material: THREE.Material,
) {
  const positions: number[] = [];
  const indices: number[] = [];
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
      for (const side of [-1, 1]) {
        const px = x - dz * TRACK_HALF_W_M * side,
          pz = z + dx * TRACK_HALF_W_M * side;
        positions.push(px, ground.heightAt(px, pz) + TRACK_LIFT_M, pz);
      }
    }
    const segs = closed ? n : n - 1;
    for (let k = 0; k < segs; k++) {
      const a = base + 2 * k,
        c = base + 2 * ((k + 1) % n);
      indices.push(a, a + 1, c, a + 1, c + 1, c); // anticlockwise from above, so the dirt faces up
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
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true; // as the terrain and the roads do, or a shadow stops at the dirt's edge
  return mesh;
}
