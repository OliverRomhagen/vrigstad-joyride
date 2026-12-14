import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { LIT_SHARE, LIT_WINDOWS_NAME, LitWindows, windowRoll } from '#game/render/lit-windows';

const house = { x: 12, z: -30 };
/** adds `n` windows of one house along a wall running east, 1 m apart */
function build(n: number) {
  const scene = new THREE.Scene(),
    lit = new LitWindows();
  for (let w = 0; w < n; w++) lit.add(w, 5, -30, 1, 0, 0.4, 0.5, house, w);
  lit.finish(scene);
  return { scene, lit, mesh: scene.getObjectByName(LIT_WINDOWS_NAME) as THREE.Mesh | undefined };
}

describe('windowRoll', () => {
  it('is the same for the same window, in 0 to 1, and lights about LIT_SHARE of many', () => {
    expect(windowRoll(1, 2, 3)).toBe(windowRoll(1, 2, 3));
    let lit = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) {
      const roll = windowRoll(i * 7.3, i * -3.1, i % 12);
      expect(roll).toBeGreaterThanOrEqual(0);
      expect(roll).toBeLessThan(1);
      if (roll < LIT_SHARE) lit++;
    }
    expect(lit / n).toBeGreaterThan(LIT_SHARE - 0.05);
    expect(lit / n).toBeLessThan(LIT_SHARE + 0.05);
  });
});

describe('LitWindows', () => {
  it('adds a pane of four corners for each window that rolls lit, and no mesh with none', () => {
    const { lit, mesh } = build(200);
    expect(lit.count).toBeGreaterThan(0);
    expect(lit.count).toBeLessThan(200);
    expect(mesh?.geometry.getAttribute('position').count).toBe(4 * lit.count);
    expect(mesh?.geometry.index?.count).toBe(6 * lit.count);
    expect(build(0).mesh).toBeUndefined();
  });

  it('puts a pane round the window: its glass wide and high, over the wall', () => {
    const { mesh, lit } = build(200),
      p = mesh?.geometry.getAttribute('position') as THREE.BufferAttribute;
    expect(lit.count).toBeGreaterThan(0);
    // corners 0 and 2 of a pane are opposite: 2 × 0.4 m wide along x, 2 × 0.5 m high
    expect(Math.abs(p.getX(2) - p.getX(0))).toBeCloseTo(0.8, 5);
    expect(Math.abs(p.getY(2) - p.getY(0))).toBeCloseTo(1, 5);
  });

  it('draws nothing by day, and fades the panes in as it gets dark', () => {
    const { lit, mesh } = build(50),
      material = mesh?.material as THREE.MeshBasicMaterial;
    lit.update(0);
    expect(mesh?.visible).toBe(false);
    expect(lit.shown).toBe(false);
    lit.update(0.35);
    expect(mesh?.visible).toBe(true);
    expect(lit.shown).toBe(true);
    const half = material.color.r;
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(1);
    lit.update(1);
    expect(material.color.r).toBe(1);
  });

  it('frees its mesh and material', () => {
    const { lit, mesh, scene } = build(50),
      freed = vi.fn();
    if (!mesh) throw new Error('no windows lit');
    mesh.geometry.addEventListener('dispose', freed);
    (mesh.material as THREE.Material).addEventListener('dispose', freed);
    lit.dispose();
    expect(freed).toHaveBeenCalledTimes(2);
    expect(scene.children).toHaveLength(0);
  });
});
