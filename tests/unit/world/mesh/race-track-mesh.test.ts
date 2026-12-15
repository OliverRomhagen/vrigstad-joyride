import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { raceTrackMesh } from '#world/mesh/race-track-mesh';

// a loop of radius 30 m, sampled every 2 m, on flat ground: smooth like the real track (a sharp square folds at its inner corners)
const circle = Array.from({ length: 94 }, (_, k) => {
  const a = (k / 94) * Math.PI * 2;
  return [30 * Math.cos(a), 30 * Math.sin(a)];
}).flat();

describe('raceTrackMesh', () => {
  it('faces every triangle up, so the dirt is seen from above', () => {
    const mesh = raceTrackMesh(
      [{ i: 1, loop: circle }],
      { heightAt: () => 0, groundAt: () => 0 },
      new THREE.MeshBasicMaterial(),
    );
    const p = mesh.geometry.getAttribute('position');
    const idx = mesh.geometry.getIndex()!;
    for (let t = 0; t < idx.count; t += 3) {
      const [a, b, c] = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)].map(i =>
        new THREE.Vector3().fromBufferAttribute(p, i),
      );
      const normal = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      expect(normal.y).toBeGreaterThan(0);
    }
  });

  it('lets the dirt take the features and the apron slope down to the terrain', () => {
    const mesh = raceTrackMesh(
      [{ i: 1, loop: circle }],
      { heightAt: () => 12, groundAt: () => 10 },
      new THREE.MeshBasicMaterial(),
    );
    const p = mesh.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const offset = Math.abs(Math.hypot(p.getX(i), p.getZ(i)) - 30);
      if (offset < 3.6) expect(p.getY(i)).toBeCloseTo(12);
      else if (offset > 3.6) expect(p.getY(i)).toBeCloseTo(10.04);
    }
  });

  it('takes the shadows, as the ground round it does', () => {
    const mesh = raceTrackMesh(
      [{ i: 1, loop: circle }],
      { heightAt: () => 0, groundAt: () => 0 },
      new THREE.MeshBasicMaterial(),
    );
    expect(mesh.receiveShadow).toBe(true);
  });
});
