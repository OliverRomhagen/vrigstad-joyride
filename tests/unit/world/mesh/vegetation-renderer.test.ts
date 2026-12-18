import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { DetailLevel } from '#world/mesh/tree-models';
import { VEGETATION_CHUNK_M, VegetationQuality, VegetationRenderer } from '#world/mesh/vegetation-renderer';
import {
  TreeArchetype,
  VegetationContext,
  VegetationKind,
  type VegetationPlacement,
  VegetationPriority,
} from '#world/vegetation';
import { VEGETATION_PALETTE } from '#world/vegetation-palette';

const plant = (n: number, x: number, z: number, archetype: TreeArchetype | null): VegetationPlacement => ({
  id: `test:${n}`,
  kind: archetype ? VegetationKind.TREE : VegetationKind.SHRUBS,
  archetype,
  template: n % 3,
  context: VegetationContext.TOWN_GREEN,
  x,
  z,
  rotationY: n,
  scale: 1,
  lean: 0.03,
  tone: (n % 10) / 10,
  priority: !archetype
    ? VegetationPriority.SHRUBS
    : archetype === TreeArchetype.LIGHT
      ? VegetationPriority.YOUNG
      : VegetationPriority.LANDMARK,
});

// two chunks: one at the origin, one 300 m east; trees and shrubs in each
const PLACEMENTS: VegetationPlacement[] = [];
for (let i = 0; i < 60; i++) {
  const kind = [TreeArchetype.BROAD, TreeArchetype.DENSE, TreeArchetype.LIGHT, null][i % 4];
  PLACEMENTS.push(plant(i, 10 + (i % 8) * 10, 10 + Math.floor(i / 8) * 10, kind));
  PLACEMENTS.push(plant(100 + i, 310 + (i % 8) * 10, 10 + Math.floor(i / 8) * 10, kind));
}
const options = {
  groundAt: () => 2,
  colour: (t: keyof typeof VEGETATION_PALETTE) => new THREE.Color(VEGETATION_PALETTE[t]),
};
const levelsShown = (r: VegetationRenderer) => r.meshes.filter(m => m.visible);

describe('VegetationRenderer', () => {
  it('draws one level per chunk, picked from the camera, with hysteresis on the way out', () => {
    const r = new VegetationRenderer(PLACEMENTS, options);
    expect(r.chunkCount).toBe(2);
    // standing in the first chunk: it is near, the other (210 m past its edge) far
    r.update(50, 50);
    expect(r.visible).toEqual({ near: 1, medium: 0, far: 1 });
    // just past the near threshold (60 m × 1.3 on high) the first chunk stays near, until past the hysteresis
    const edge = VEGETATION_CHUNK_M + 60 * 1.3;
    r.update(edge + 5, 50);
    expect(r.visible).toEqual({ near: 1, medium: 1, far: 0 }); // the second chunk, 117 m off, comes to medium
    r.update(-(60 * 1.3) - 5, 50);
    expect(r.visible).toEqual({ near: 1, medium: 0, far: 1 });
    r.update(-(60 * 1.3) - 15, 50);
    expect(r.visible).toEqual({ near: 0, medium: 1, far: 1 });
    // a chunk shows exactly one level's meshes
    const shown = levelsShown(r);
    expect(shown.length).toBeGreaterThan(0);
    r.dispose();
  });

  it('casts shadows from near and medium only, and never from the far meshes', () => {
    const r = new VegetationRenderer(PLACEMENTS, options);
    const far = r.meshes.filter(m => !(m instanceof THREE.InstancedMesh));
    expect(far.length).toBe(2);
    expect(far.every(m => !m.castShadow)).toBe(true);
    expect(r.meshes.filter(m => m instanceof THREE.InstancedMesh).every(m => m.castShadow)).toBe(true);
    const low = new VegetationRenderer(PLACEMENTS, { ...options, quality: VegetationQuality.LOW });
    expect(low.meshes.some(m => m instanceof THREE.InstancedMesh && !m.castShadow)).toBe(true);
    r.dispose();
    low.dispose();
  });

  it('keeps every landmark tree at low quality, thins the rest the same way every time', () => {
    const landmarks = PLACEMENTS.filter(p => p.priority === VegetationPriority.LANDMARK).length;
    const low = new VegetationRenderer(PLACEMENTS, { ...options, quality: VegetationQuality.LOW });
    expect(low.kept.length).toBeLessThan(PLACEMENTS.length);
    expect(low.kept.filter(p => p.priority === VegetationPriority.LANDMARK).length).toBe(landmarks);
    expect(new VegetationRenderer(PLACEMENTS, { ...options, quality: VegetationQuality.LOW }).kept).toEqual(low.kept);
    const far = low.meshes.filter(m => !(m instanceof THREE.InstancedMesh));
    const count = (q: VegetationQuality) =>
      new VegetationRenderer(PLACEMENTS, { ...options, quality: q }).triangles[DetailLevel.FAR];
    expect(count(VegetationQuality.LOW)).toBeLessThan(count(VegetationQuality.HIGH));
    expect(far.length).toBe(2);
  });

  it('stands each tree on the ground and holds a forced level', () => {
    const r = new VegetationRenderer(PLACEMENTS, { ...options, forceLevel: DetailLevel.MEDIUM });
    expect(r.visible).toEqual({ near: 0, medium: 2, far: 0 });
    r.update(50, 50);
    expect(r.visible).toEqual({ near: 0, medium: 2, far: 0 });
    const m = r.meshes.find(x => x instanceof THREE.InstancedMesh) as THREE.InstancedMesh;
    const at = new THREE.Matrix4();
    m.getMatrixAt(0, at);
    expect(new THREE.Vector3().setFromMatrixPosition(at).y).toBe(2);
  });

  it('frees every geometry it made', () => {
    const r = new VegetationRenderer(PLACEMENTS, options);
    const geometries = new Set(r.meshes.map(m => m.geometry));
    const spies = [...geometries].map(g => vi.spyOn(g, 'dispose'));
    r.dispose();
    for (const s of spies) expect(s).toHaveBeenCalled();
  });

  it('finds where each kept placement is drawn: one slot in its near and medium meshes, its vertices in the far one', () => {
    const r = new VegetationRenderer(PLACEMENTS, options),
      m = new THREE.Matrix4(),
      at = new THREE.Vector3();
    r.kept.forEach((p, i) => {
      const { meshes, slot, baked } = r.partsOf(i);
      for (const mesh of meshes) {
        mesh.getMatrixAt(slot, m);
        expect(at.setFromMatrixPosition(m).toArray()).toEqual([p.x, 2, p.z]);
      }
      expect(meshes[0].geometry).not.toBe(meshes[1].geometry); // a near and a medium model
      // its far vertices are its own: they stand round its foot, which a neighbour's, 10 m off, don't
      const pos = baked.mesh.geometry.getAttribute('position');
      expect(baked.start + baked.count).toBeLessThanOrEqual(pos.count);
      let sx = 0,
        sz = 0;
      for (let v = baked.start; v < baked.start + baked.count; v++) {
        sx += pos.getX(v);
        sz += pos.getZ(v);
      }
      expect(Math.hypot(sx / baked.count - p.x, sz / baked.count - p.z)).toBeLessThan(2);
    });
    r.dispose();
  });
});
