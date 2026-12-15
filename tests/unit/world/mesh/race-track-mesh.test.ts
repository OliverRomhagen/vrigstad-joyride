import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { raceTrackMesh } from '#world/mesh/race-track-mesh';

// a 40 m square loop on flat ground, sampled every 2 m, with a start straight running into its first corner
const side = (x0: number, z0: number, dx: number, dz: number) =>
  Array.from({ length: 20 }, (_, k) => [x0 + 2 * k * dx, z0 + 2 * k * dz]).flat();
const loop = [...side(0, 0, 1, 0), ...side(40, 0, 0, 1), ...side(40, 40, -1, 0), ...side(0, 40, 0, -1)];
const start = side(-20, 0, 1, 0);
const flat = { heightAt: () => 0 };

describe('raceTrackMesh', () => {
  const mesh = raceTrackMesh([{ i: 1, loop, start }], flat, new THREE.MeshBasicMaterial());

  it('faces up, so the dirt shows from above', () => {
    const normals = mesh.geometry.getAttribute('normal');
    for (let k = 0; k < normals.count; k++) expect(normals.getY(k)).toBeGreaterThan(0.99);
  });

  it('faces up through a hairpin tighter than the track is wide', () => {
    // a 40 m stadium whose ends turn on a 1 m radius, far tighter than the 3.5 m half-width, sampled about every 2 m
    const arc = (cx: number, from: number) =>
      Array.from({ length: 3 }, (_, k) => [
        cx + Math.cos(from + (k * Math.PI) / 2),
        Math.sin(from + (k * Math.PI) / 2),
      ]).flat();
    const hairpins = [...side(0, -1, 1, 0), ...arc(40, -Math.PI / 2), ...side(40, 1, -1, 0), ...arc(0, Math.PI / 2)];
    const folded = raceTrackMesh([{ i: 2, loop: hairpins }], flat, new THREE.MeshBasicMaterial());
    // every triangle anticlockwise from above: a vertex normal could average a folded one away
    const p = folded.geometry.getAttribute('position'),
      index = folded.geometry.getIndex()!;
    for (let t = 0; t < index.count; t += 3) {
      const [i, j, k] = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
      const up = (p.getZ(j) - p.getZ(i)) * (p.getX(k) - p.getX(i)) - (p.getX(j) - p.getX(i)) * (p.getZ(k) - p.getZ(i));
      expect(up).toBeGreaterThanOrEqual(0);
    }
  });

  it('rounds the outside of a tight bend instead of leaving a point', () => {
    // the square's first corner, at (40, 0), turns from east to south: its outside is to the north-east. The strips' own
    // edges reach (40 + 3.5/√2, -3.5/√2) on the diagonal; only a disc round the corner has rim points due north and due
    // east of it, filling the gaps either side
    const positions = mesh.geometry.getAttribute('position');
    const hasVertexAt = (x: number, z: number) =>
      Array.from({ length: positions.count }, (_, k) => Math.hypot(positions.getX(k) - x, positions.getZ(k) - z)).some(
        gap => gap < 0.01,
      );
    expect(hasVertexAt(40, -3.5)).toBe(true);
    expect(hasVertexAt(43.5, 0)).toBe(true);
  });

  it('takes the shadows, as the ground round it does', () => {
    expect(mesh.receiveShadow).toBe(true);
  });
});
