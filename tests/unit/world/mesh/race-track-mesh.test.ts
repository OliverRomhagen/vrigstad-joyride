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

  it('takes the shadows, as the ground round it does', () => {
    expect(mesh.receiveShadow).toBe(true);
  });
});
