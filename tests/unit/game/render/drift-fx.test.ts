import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DriftFx } from '#game/render/drift-fx';
import { VEHICLE_SPECS } from '#game/sim/vehicle-spec';

function makeFx() {
  const context = {
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {},
    beginPath() {},
    lineTo() {},
    fill() {},
  };
  const doc = { createElement: () => ({ getContext: () => context }) } as unknown as Document;
  return new DriftFx({
    scene: new THREE.Scene(),
    groundAt: () => 0,
    profiles: {},
    turboAt: [1, 2.2],
    puffs: { emit() {} },
    doc,
    dark: () => 0,
  });
}
const sliding = { x: 0, z: 0, h: 0, drift: 1, slip: 0.4, charge: 0, boost: 0 };

describe('DriftFx on the motocross', () => {
  it('puts the pipe in the middle and both sprays at the rear wheel', () => {
    const fx = makeFx();
    // heading 0 is north (-z), so behind the bike is +z
    fx.update(1 / 60, { ...sliding, type: 'crosser', T: VEHICLE_SPECS.crosser });
    for (const tyre of fx['tyres']) {
      expect(tyre.x).toBeCloseTo(0);
      expect(tyre.z).toBeCloseTo(0.74);
    }
    expect(fx['exhaust'].x).toBeCloseTo(0);
  });
});

describe('DriftFx on the tractor', () => {
  it('takes its width and length from its spec', () => {
    const fx = makeFx();
    fx.update(1 / 60, { ...sliding, type: 'traktor', T: VEHICLE_SPECS.traktor });
    expect(fx['tyres'].map(t => t.x)).toEqual([-0.95, 0.95].map(x => expect.closeTo(x)));
    expect(fx['exhaust'].z).toBeCloseTo(1.9 - 0.12); // just inside its rear bumper
  });
});
