import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import '#world/three-legacy';

// the render code it reaches draws a blob shadow on a canvas as it loads: one whose 2D context draws nothing
let RcHeliMesh: typeof import('#game/render/rc-heli-mesh').RcHeliMesh;
let RcPlaneMesh: typeof import('#game/render/rc-plane-mesh').RcPlaneMesh;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ RcHeliMesh } = await import('#game/render/rc-heli-mesh'));
  ({ RcPlaneMesh } = await import('#game/render/rc-plane-mesh'));
});

const LEVEL = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };

// main.ts hides the helicopter and the plane until Lillebror lends the toys, after each frame's update
describe('rc toys: drawn only once lent', () => {
  it('keeps the helicopter hidden when hide() follows its update, and shows it on an update alone', () => {
    const scene = new THREE.Scene(),
      heli = new RcHeliMesh(scene),
      root = scene.children[0]!;
    heli.update(LEVEL, 0, false, 0.016);
    heli.hide();
    expect(root.visible).toBe(false);
    heli.update(LEVEL, 0, false, 0.016); // lent: the next frame's update alone draws it again
    expect(root.visible).toBe(true);
  });

  it('keeps the plane hidden through its update while not shown', () => {
    const scene = new THREE.Scene(),
      plane = new RcPlaneMesh(scene),
      root = scene.children.find(c => c instanceof THREE.Group)!;
    plane.shown = false;
    plane.update(LEVEL, 0, false, 0.016);
    expect(root.visible).toBe(false);
    plane.shown = true;
    expect(root.visible).toBe(true);
  });
});
