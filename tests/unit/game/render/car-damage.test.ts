import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CRACK_AT } from '#game/health';
import type { RenderedCar } from '#game/render/car-meshes';

describe('car-damage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('imports without a DOM: the crack and smoke textures are drawn when a CarDamageFx is made, not at import', async () => {
    expect(typeof document).toBe('undefined');
    const { CarDamageFx } = await import('../../../../src/game/render/car-damage');
    expect(CarDamageFx).toBeTypeOf('function');
  });

  it("looks for a loaded model's glass once, and not every frame when it has none, as the tractor's", async () => {
    // the crack and smoke textures draw on a canvas whose 2D context draws nothing
    const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
    const { CarDamageFx } = await import('../../../../src/game/render/car-damage');
    const cab = {
      glass: [
        [0, 1],
        [1, 1],
        [1, 2],
        [0, 2],
      ],
      gw: 1.5,
    };
    const mesh = new THREE.Group(),
      find = vi.spyOn(mesh, 'getObjectByName');
    const tractor = {
      type: 'traktor',
      T: { twoWheel: false },
      dmg: CRACK_AT[2],
      x: 0,
      z: 0,
      h: 0,
      wet: false,
      mesh,
      body: new THREE.Mesh(),
    };
    const fx = new CarDamageFx({
      scene: new THREE.Scene(),
      groundAt: () => 0,
      profiles: {},
      tractorCab: cab as never,
      vehicleVisuals: { loaded: () => true } as never,
      rnd: () => 0.5,
      cars: [tractor as unknown as RenderedCar],
      showsMended: () => false,
    });
    for (let i = 0; i < 5; i++) fx.updateSmoke(1 / 60, { x: 1000, z: 1000 });
    expect(find).toHaveBeenCalledTimes(1);
  });
});
