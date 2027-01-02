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
    glow: () => true,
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

describe('DriftFx in a donut', () => {
  it("throws each rear tyre's sparks against the way that tyre moves, not the car's line of travel", () => {
    const fx = makeFx(),
      T = VEHICLE_SPECS.traktor, // its rear axle 1.5 m behind its middle, with no profile needed
      dt = 1 / 60;
    // spinning on the spot about its middle, nose turning clockwise: the car itself goes nowhere, heading north
    const spin = 3; // rad/s
    let h = 0;
    for (let i = 0; i < 3; i++, h += spin * dt) fx.update(dt, { ...sliding, h, vh: h, type: 'traktor', T });
    for (const tyre of fx['tyres']) {
      // the rear swings west as the nose turns east, so its sparks go east, against that (and a little to the side)
      expect(tyre.backX).toBeGreaterThan(0.8);
    }
  });

  it("keeps to the car's line of travel when a tyre hardly moves or was moved far in one frame", () => {
    const fx = makeFx(),
      T = VEHICLE_SPECS.volvo;
    fx.update(1 / 60, { ...sliding, type: 'volvo', T });
    fx.update(1 / 60, { ...sliding, x: 500, type: 'volvo', T }); // put somewhere else
    for (const tyre of fx['tyres']) expect(tyre.backZ).toBeCloseTo(1); // heading north: behind is +z
  });
});
