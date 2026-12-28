import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { GUN_BUILDS, type GunBuild } from '#game/sim/gun-builds';
import { WeaponId } from '#game/sim/shots';

// the bench's view builds with models.ts, which draws its blob shadow on a canvas as it loads: one whose 2D context
// draws nothing, as gun-models.test.ts does
let GunBenchView: typeof import('#game/render/gun-bench').GunBenchView;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ GunBenchView } = await import('#game/render/gun-bench'));
});

const shotgun = GUN_BUILDS[WeaponId.HAGELBOSSA] as GunBuild;
const lampIn = (scene: THREE.Scene) => scene.getObjectByName('gun-bench-lamp');

describe("the gun bench's lamp", () => {
  it('goes into the scene once as you walk up, and stays through opening and closing the bench', () => {
    const scene = new THREE.Scene();
    const add = vi.spyOn(scene, 'add');
    const view = new GunBenchView(
      scene,
      0,
      () => true,
      () => 1,
    );
    add.mockClear(); // what the view puts in as it's built
    view.near(10);
    expect(lampIn(scene)).toBeUndefined();
    view.near(3);
    const lamp = lampIn(scene) as THREE.PointLight;
    expect(lamp).toBeDefined();
    expect(lamp.intensity).toBe(0); // dark while the bench is closed
    for (let i = 0; i < 3; i++) {
      view.draw(shotgun, WeaponId.HAGELBOSSA, i);
      expect(lamp.intensity).toBeGreaterThan(0);
      view.draw(null, null, i + 0.5);
      expect(lamp.intensity).toBe(0);
      view.near(2);
    }
    expect(lampIn(scene)).toBe(lamp); // the same light all along
    expect(add.mock.calls.filter(([o]) => o === lamp)).toHaveLength(1); // put in once
  });

  it("doesn't come and go at the edge: out only once you're well away", () => {
    const scene = new THREE.Scene();
    const view = new GunBenchView(
      scene,
      0,
      () => true,
      () => 0,
    );
    view.near(3);
    view.near(4); // past where it came in, not yet far enough to leave
    expect(lampIn(scene)).toBeDefined();
    view.near(3.9);
    view.near(6);
    expect(lampIn(scene)).toBeUndefined();
    view.near(4); // between the two: stays out
    expect(lampIn(scene)).toBeUndefined();
  });
});
