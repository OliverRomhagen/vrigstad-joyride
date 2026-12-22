import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import '#world/three-legacy';

// the render code it reaches draws a blob shadow on a canvas as it loads: one whose 2D context draws nothing
let RcAimCross: typeof import('#game/render/rc-plane-mesh').RcAimCross;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ RcAimCross } = await import('#game/render/rc-plane-mesh'));
});

const LEVEL = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };

// how many pixels of a view `heightPx` tall the cross spans, drawn `distM` ahead of the camera and `sideM` to its right
function crossPx(distM: number, heightPx: number, sideM = 0) {
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000),
    cross = new RcAimCross(scene, camera, () => heightPx);
  cross.update({ x: sideM, y: 0, z: -distM }, LEVEL);
  const mesh = scene.children.find(c => c instanceof THREE.Mesh) as THREE.Mesh;
  mesh.updateMatrixWorld();
  mesh.geometry.computeBoundingBox();
  const box = (mesh.geometry.boundingBox as THREE.Box3).clone().applyMatrix4(mesh.matrixWorld),
    worldPerPx = (2 * distM * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / heightPx;
  return { px: (box.max.x - box.min.x) / worldPerPx, scene, cross, mesh };
}

describe('rc plane: the aim’s cross', () => {
  it('keeps the same size on screen however far ahead it is, on a phone and a desktop alike', () => {
    for (const heightPx of [844, 720])
      for (const distM of [10, 30, 60]) {
        const { px } = crossPx(distM, heightPx);
        expect(px).toBeGreaterThan(20);
        expect(px).toBeLessThan(32);
      }
  });

  it('is as big off the view’s middle as in it, at the same depth along the view', () => {
    const centred = crossPx(30, 720).px;
    expect(crossPx(30, 720, 25).px).toBeCloseTo(centred, 6);
  });

  it('is unlit, not tone mapped, and leaves the scene with its geometry when disposed', () => {
    const { scene, cross, mesh } = crossPx(30, 720),
      material = mesh.material as THREE.MeshBasicMaterial;
    expect(material.toneMapped).toBe(false);
    let freed = 0;
    mesh.geometry.addEventListener('dispose', () => freed++);
    material.addEventListener('dispose', () => freed++);
    cross.dispose();
    expect(scene.children).not.toContain(mesh);
    expect(freed).toBe(2);
  });
});
