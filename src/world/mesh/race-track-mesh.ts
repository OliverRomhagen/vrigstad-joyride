import * as THREE from 'three';
import type { RaceTrack } from '#world/data';
import { TRACK_APRON_COLOUR, TRACK_APRON_M, TRACK_DIRT_COLOUR, TRACK_HALF_W_M, TRACK_LIFT_M } from '#world/race-track';
import { col } from '#world/three-legacy';

// a bend sharper than this between one 2 m sample and the next gets a disc of dirt, so its outside is round (rad)
const TIGHT_BEND_RAD = 0.35;
const DISC_SEGMENTS = 16;
// a disc lies this far above the strip under it (m), or the two z-fight where their colours differ
const DISC_LIFT_M = 0.02;

/**
 * The raceway's dirt as one mesh: a strip either side of each racing line, following the terrain, with an apron of earth
 * either side that slopes down to the ground, so a table or berm rises out of it rather than floating. A loop is closed,
 * the start straight is open. Adds nothing to a scene; the page adds it and disposes it.
 *
 * Where the racing line turns tighter than the half-width (16 places at Hagabanan's hairpins), the inner edge folds back
 * over itself, and a triangle there would face down and be culled, leaving an arrow-shaped notch. Each triangle is wound
 * to face up instead, so a fold is drawn as more dirt on top of the dirt. The outside of such a bend would end in a point,
 * so each tight bend also gets a disc of dirt, the track's width across, which rounds it as the cars' dirt rule does.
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
  const APRON = col(TRACK_APRON_COLOUR),
    DIRT = col(TRACK_DIRT_COLOUR),
    LIGHT = col('#9a6c4e'),
    RUT = col('#5e3d2a');
  const COLOURS = [APRON, DIRT, LIGHT, RUT, DIRT, DIRT, RUT, LIGHT, DIRT, APRON];
  const COLS = OFFSETS.length;
  const colors: number[] = [];
  // adds the triangle anticlockwise seen from above (+y), so it faces up whichever way its corners came
  const upTriangle = (i: number, j: number, k: number) => {
    const ax = positions[3 * j] - positions[3 * i],
      az = positions[3 * j + 2] - positions[3 * i + 2],
      bx = positions[3 * k] - positions[3 * i],
      bz = positions[3 * k + 2] - positions[3 * i + 2];
    if (az * bx - ax * bz >= 0) indices.push(i, j, k);
    else indices.push(i, k, j);
  };
  const addDisc = (x: number, z: number) => {
    const centre = positions.length / 3;
    positions.push(x, ground.heightAt(x, z) + DISC_LIFT_M, z);
    colors.push(DIRT.r, DIRT.g, DIRT.b);
    for (let k = 0; k < DISC_SEGMENTS; k++) {
      const t = (2 * Math.PI * k) / DISC_SEGMENTS,
        px = x + Math.cos(t) * TRACK_HALF_W_M,
        pz = z + Math.sin(t) * TRACK_HALF_W_M;
      positions.push(px, ground.heightAt(px, pz) + DISC_LIFT_M, pz);
      colors.push(DIRT.r, DIRT.g, DIRT.b);
    }
    for (let k = 0; k < DISC_SEGMENTS; k++) upTriangle(centre, centre + 1 + k, centre + 1 + ((k + 1) % DISC_SEGMENTS));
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
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true; // as the terrain and the roads do, or a shadow stops at the dirt's edge
  return mesh;
}
