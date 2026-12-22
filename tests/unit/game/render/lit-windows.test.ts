import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { LIT_WINDOWS_NAME, LitWindows, windowLook } from '#game/render/lit-windows';

const house = { x: 12, z: -30 };
/** adds `n` windows of one house along a wall running east, 1 m apart */
function build(n: number) {
  const scene = new THREE.Scene(),
    lit = new LitWindows();
  for (let w = 0; w < n; w++) lit.add(w, 5, -30, 1, 0, 0.4, 0.5, house, w);
  lit.finish(scene);
  return { scene, lit, mesh: scene.getObjectByName(LIT_WINDOWS_NAME) as THREE.Mesh | undefined };
}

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

  it('leaves the cross bars dark: four pieces of glass round them, still one window with one bedtime', () => {
    const scene = new THREE.Scene(),
      lit = new LitWindows();
    const window = [...Array(200).keys()].find(w => windowLook(house.x, house.z, w).lit) as number;
    lit.add(0, 5, -30, 1, 0, 0.4, 0.5, house, window, undefined, false, { halfW: 0.05, halfH: 0.04, up: 0.2 });
    lit.finish(scene);
    const g = (scene.getObjectByName(LIT_WINDOWS_NAME) as THREE.Mesh).geometry,
      p = g.getAttribute('position');
    expect(lit.count).toBe(1);
    expect(p.count).toBe(16);
    for (let i = 0; i < p.count; i++) {
      expect(Math.abs(p.getX(i))).toBeGreaterThanOrEqual(0.05 - 1e-6); // beside the bar up the middle
      expect(Math.abs(p.getY(i) - 5.2)).toBeGreaterThanOrEqual(0.04 - 1e-6); // over or under the one across
    }
    lit.update(1, 21);
    expect(g.drawRange.count).toBe(24);
  });

  it('draws nothing by day, and fades the panes in as it gets dark', () => {
    const { lit, mesh } = build(50),
      material = mesh?.material as THREE.MeshBasicMaterial;
    lit.update(0, 21);
    expect(mesh?.visible).toBe(false);
    expect(lit.shown).toBe(false);
    lit.update(0.35, 21);
    expect(mesh?.visible).toBe(true);
    expect(lit.shown).toBe(true);
    const half = material.color.r;
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(1);
    lit.update(1, 21);
    expect(material.color.r).toBe(1);
  });

  it('draws fewer panes at 02:00 than at 21:00: the ones that stay up latest, the same every night', () => {
    const { lit, mesh } = build(400),
      shownAt = (hour: number) => {
        lit.update(1, hour);
        const g = mesh?.geometry as THREE.BufferGeometry,
          xs = new Set<number>();
        // the panes stand 1 m apart, so the middle of one's first and third corner is its window's number
        for (let i = 0; i < g.drawRange.count; i += 6) {
          const x = (k: number) => g.getAttribute('position').getX(g.index?.getX(i + k) as number);
          xs.add(Math.round((x(0) + x(2)) / 2));
        }
        return xs;
      };
    const evening = shownAt(21),
      night = shownAt(2);
    expect(evening.size).toBe(lit.count);
    const upLate = [...evening].filter(w => windowLook(house.x, house.z, w).bedtime < 0.1);
    expect(night).toEqual(new Set(upLate));
    expect(night.size).toBeGreaterThan(0);
    expect(shownAt(2)).toEqual(night);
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
