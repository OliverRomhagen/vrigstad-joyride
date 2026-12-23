import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { litAmount, windowLook } from '#game/render/lit-windows';
import { WINDOW_SPILL_NAME, WindowSpill } from '#game/render/window-spill';

const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never;
const house = { x: 12, z: -30 };
// a slope and a crest, so a cone that kept one height would leave the ground
const groundAt = (x: number, z: number) => 0.3 * x + 2 * Math.exp(-((z + 28) ** 2));

/** `n` windows of one house along a wall running east, its outward normal south (+z) */
function build(n: number) {
  const scene = new THREE.Scene(),
    spill = new WindowSpill(doc);
  for (let w = 0; w < n; w++) spill.add(w, -30, 0, 1, 1, 0, 1, house, w);
  spill.finish(scene, groundAt);
  return { scene, spill, mesh: scene.getObjectByName(WINDOW_SPILL_NAME) as THREE.Mesh | undefined };
}

describe('WindowSpill', () => {
  it('makes a cone for exactly the windows that roll lit, and no mesh with none', () => {
    const { spill, mesh } = build(200);
    let lit = 0;
    for (let w = 0; w < 200; w++) if (windowLook(house.x, house.z, w).lit) lit++;
    expect(spill.count).toBe(lit);
    expect(lit).toBeGreaterThan(0);
    expect(mesh?.geometry.getAttribute('position').count).toBe(16 * lit);
    expect(build(0).mesh).toBeUndefined();
  });

  it('puts every corner of a cone just over the ground, and out from the wall', () => {
    const pos = build(40).mesh?.geometry.getAttribute('position');
    if (!pos) throw new Error('no cone');
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getY(i) - groundAt(pos.getX(i), pos.getZ(i))).toBeCloseTo(0.05, 5);
      expect(pos.getZ(i)).toBeGreaterThan(-30); // out on the +z side
    }
  });

  it('shows nothing by day and fades in with the dark, as the panes do', () => {
    const { spill, mesh } = build(40);
    if (!mesh) throw new Error('no cone');
    const strength = () => (mesh.material as THREE.MeshBasicMaterial).color.r;
    spill.update(0, 21);
    expect(mesh.visible).toBe(false);
    spill.update(0.35, 21);
    expect(mesh.visible).toBe(true);
    expect(strength()).toBeCloseTo(litAmount(0.35), 5);
    spill.update(1, 21);
    expect(strength()).toBe(1);
  });

  it('puts a cone out with its window', () => {
    const { spill, mesh } = build(400),
      shown = (hour: number) => {
        spill.update(1, hour);
        const g = mesh?.geometry as THREE.BufferGeometry,
          cones = new Set<number>();
        for (let i = 0; i < g.drawRange.count; i++) cones.add(Math.floor((g.index?.getX(i) as number) / 16));
        return cones;
      };
    // the cones are made in the windows' order, for the lit ones only
    const beds: number[] = [];
    for (let w = 0; w < 400; w++) {
      const { lit, bedtime } = windowLook(house.x, house.z, w);
      if (lit) beds.push(bedtime);
    }
    expect(shown(21).size).toBe(spill.count);
    const upLate = beds.flatMap((bed, i) => (bed < 0.1 ? [i] : []));
    expect(upLate.length).toBeGreaterThan(0);
    expect(shown(2)).toEqual(new Set(upLate));
  });

  it('frees its geometry, material and texture on dispose', () => {
    const { spill, mesh } = build(40);
    const material = mesh?.material as THREE.MeshBasicMaterial;
    const freed = vi.fn();
    mesh?.geometry.addEventListener('dispose', freed);
    material.addEventListener('dispose', freed);
    material.map?.addEventListener('dispose', freed);
    spill.dispose();
    expect(freed).toHaveBeenCalledTimes(3);
  });
});
