import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DriftFx } from '#game/render/drift-fx';

afterEach(() => vi.unstubAllGlobals());

describe('DriftFx on the motocross', () => {
  it('puts the pipe in the middle and both sprays at the rear wheel', () => {
    const context = {
      createRadialGradient: () => ({ addColorStop() {} }),
      fillRect() {},
      beginPath() {},
      lineTo() {},
      fill() {},
    };
    const doc = { createElement: () => ({ getContext: () => context }) } as unknown as Document;
    vi.stubGlobal('document', doc);
    const fx = new DriftFx({
      scene: new THREE.Scene(),
      groundAt: () => 0,
      profiles: {},
      turboAt: [1, 2.2],
      puffs: { emit() {} },
      doc,
      dark: () => 0,
    });
    // heading 0 is north (-z), so behind the bike is +z
    fx.update(1 / 60, { x: 0, z: 0, h: 0, type: 'crosser', drift: 1, slip: 0.4, charge: 0, boost: 0 });
    for (const tyre of fx['tyres']) {
      expect(tyre.x).toBeCloseTo(0);
      expect(tyre.z).toBeCloseTo(0.74);
    }
    expect(fx['exhaust'].x).toBeCloseTo(0);
  });
});
