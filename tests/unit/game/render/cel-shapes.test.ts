import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CelBlades, CelRing, steppedShare } from '#game/render/cel-shapes';

const STEP = 1 / 12;

describe('steppedShare (render/cel-shapes.ts)', () => {
  it('jumps a step at a time: 0 on the first step, 1 on the last, and nothing between', () => {
    expect(steppedShare(0, 3)).toBe(0);
    expect(steppedShare(STEP * 0.9, 3)).toBe(0);
    expect(steppedShare(STEP * 1.1, 3)).toBe(0.5);
    expect(steppedShare(STEP * 2.5, 3)).toBe(1);
    expect(steppedShare(STEP * 10, 3)).toBe(1);
  });

  it('is at its end at once for a thing of one step', () => {
    expect(steppedShare(0, 1)).toBe(1);
  });
});

describe('CelRing (render/cel-shapes.ts)', () => {
  it('draws its ink under its bands, and starts unseen', () => {
    const scene = new THREE.Scene(),
      ring = new CelRing(scene, {
        bands: [
          { from: 0.7, to: 0.8, colour: '#b8ff6a' },
          { from: 0.8, to: 1, colour: '#3fd14a' },
        ],
        lying: true,
      });
    expect(ring.root.visible).toBe(false);
    expect(ring.root.children).toHaveLength(3); // the ink and two bands
    const [ink, ...bands] = ring.root.children as THREE.Mesh[];
    for (const b of bands) expect(b.renderOrder).toBeGreaterThan(ink.renderOrder);
  });
});

describe('CelBlades (render/cel-shapes.ts)', () => {
  it('draws a blade for the steps it lives, and no longer', () => {
    const scene = new THREE.Scene(),
      blades = new CelBlades(scene, 8),
      drawn = () => (scene.children.find(c => c instanceof THREE.InstancedMesh) as THREE.InstancedMesh).count,
      white = new THREE.Color(1, 1, 1);
    blades.add(0, 0, 0, 0, 0, 0, 1, 0.25, 0.045, 2, [white]);
    blades.update(0);
    expect(drawn()).toBe(1);
    blades.update(STEP * 1.5);
    expect(drawn()).toBe(1);
    blades.update(STEP * 2.01);
    expect(drawn()).toBe(0);
  });
});
