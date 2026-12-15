import * as THREE from 'three';
import type { RaceTrack } from '#world/data';
import { TRACK_APRON_M, TRACK_HALF_W_M, TRACK_LIFT_M } from '#world/race-track';
import { col } from '#world/three-legacy';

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
  // columns across the strip, from the apron's outer edge to its other. Two ruts run along the line, at 1.2 m either side
  // (the line the bikes take), darker than the dirt; the apron is a shade darker still, so the edge of a jump reads
  const H = TRACK_HALF_W_M,
    A = TRACK_HALF_W_M + TRACK_APRON_M;
  const OFFSETS = [-A, -H, -1.9, -1.2, -0.5, 0.5, 1.2, 1.9, H, A];
  const APRON = col('#7a5238'),
    DIRT = col('#8f6146'),
    LIGHT = col('#9a6c4e'),
    RUT = col('#5e3d2a');
  const COLOURS = [APRON, DIRT, LIGHT, RUT, DIRT, DIRT, RUT, LIGHT, DIRT, APRON];
  const COLS = OFFSETS.length;
  const colors: number[] = [];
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
        const c = COLOURS[OFFSETS.indexOf(o)];
        colors.push(c.r, c.g, c.b);
      }
    }
    const segs = closed ? n : n - 1;
    for (let k = 0; k < segs; k++)
      for (let j = 0; j < OFFSETS.length - 1; j++) {
        const a = base + COLS * k + j,
          c = base + COLS * ((k + 1) % n) + j;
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
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true; // as the terrain and the roads do, or a shadow stops at the dirt's edge
  return mesh;
}
