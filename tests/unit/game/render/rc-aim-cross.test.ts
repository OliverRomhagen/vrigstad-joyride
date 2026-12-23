import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AmmoId } from '#game/sim/ammo';
import { DEFAULT_BUILDS, TOY_PARTS, type ToyBuild, ToyMotion, ToyPartKind, VARIANT_BUILDS } from '#game/sim/toy-parts';
import '#world/three-legacy';

// the render code it reaches draws a blob shadow on a canvas as it loads: one whose 2D context draws nothing
let RcAimCross: typeof import('#game/render/rc-plane-mesh').RcAimCross;
let RcPlaneMesh: typeof import('#game/render/rc-plane-mesh').RcPlaneMesh;
let MARKS: typeof import('#game/render/rc-plane-mesh').MARKS;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ RcAimCross, RcPlaneMesh, MARKS } = await import('#game/render/rc-plane-mesh'));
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

describe('rc plane: the aim’s cross flashes on a hit', () => {
  // the cross's colour now, back in sRGB as the ammo's colours are written, and how light it is (0 to 1)
  const flashOf = (ammo: AmmoId) => {
    const { cross, mesh } = crossPx(30, 720);
    cross.tick(ammo);
    const c = (mesh.material as THREE.MeshBasicMaterial).color.clone().convertLinearToSRGB();
    return { c, light: c.getHSL({ h: 0, s: 0, l: 0 }).l };
  };

  it('in a colour of its own for pang, a hot orange, not its soot black', () => {
    const { c, light } = flashOf(AmmoId.PANG);
    expect(light).toBeGreaterThan(0.5);
    expect(c.r).toBeGreaterThan(c.b); // warm
  });

  it('in the ammo’s own first colour for gegga, and back to white once it is over', () => {
    const { cross, mesh } = crossPx(30, 720),
      material = mesh.material as THREE.MeshBasicMaterial;
    cross.tick(AmmoId.GEGGA);
    expect(material.color.getHex()).not.toBe(0xffffff);
    cross.update({ x: 0, y: 0, z: -30 }, LEVEL, 0.2);
    expect(material.color.getHex()).toBe(0xffffff);
  });
});

describe('rc plane: what shots did to it', () => {
  // the plane's meshes that show now, by how many triangles each has: one box is 12
  const shown = (wear: number, paint: number, ammo: AmmoId | null, builds: readonly ToyBuild[] = []) => {
    const scene = new THREE.Scene(),
      plane = new RcPlaneMesh(scene);
    for (const b of builds) plane.build(b);
    plane.mark(wear, paint, ammo);
    const meshes: THREE.Mesh[] = [];
    scene.traverse(o => {
      if (o instanceof THREE.Mesh && o.visible && o.parent?.visible !== false) meshes.push(o);
    });
    return { plane, oneBox: meshes.filter(m => (m.geometry.getAttribute('position')?.count ?? 0) === 36).length };
  };

  it('shows each splat and soot mark as a mesh of its own, so a hidden one is never drawn or outlined', () => {
    const clean = shown(0, 0, null).oneBox;
    expect(shown(0, 0.5, AmmoId.GEGGA).oneBox).toBe(clean + 3); // half the six splats
    expect(shown(1, 0, null).oneBox).toBe(clean + 3 + 1); // every soot mark, and the loose flap
    expect(shown(0.75, 1, AmmoId.PANG).oneBox).toBe(clean + 6 + 2 + 1);
  });

  it('has marks for every flying chassis, so none falls back to the trainer’s, off its body', () => {
    for (const p of TOY_PARTS)
      if (p.kind === ToyPartKind.CHASSIS && p.motion === ToyMotion.FLIES) expect(MARKS[p.id], p.id).toBeDefined();
  });

  it('shows every mark of whichever body it is rebuilt as, the glider’s as the trainer’s', () => {
    const trainer = DEFAULT_BUILDS.RC_PLANE,
      glider = VARIANT_BUILDS.GLIDER.build;
    for (const builds of [[glider], [glider, trainer], [trainer, glider]]) {
      const clean = shown(0, 0, null, builds).oneBox;
      expect(shown(1, 1, AmmoId.GEGGA, builds).oneBox).toBe(clean + 6 + 3 + 1);
    }
  });
});

describe('rc plane: another player’s, who leaves', () => {
  it('frees what the renderer holds for each of its meshes, and keeps the geometry it shares', () => {
    const scene = new THREE.Scene(),
      plane = new RcPlaneMesh(scene),
      meshes: THREE.Mesh[] = [];
    scene.traverse(o => {
      if (o instanceof THREE.Mesh) meshes.push(o);
    });
    const freed = new Set<THREE.Object3D>(),
      geoFreed = vi.fn();
    for (const m of meshes) {
      m.addEventListener('dispose', () => freed.add(m));
      m.geometry.addEventListener('dispose', geoFreed);
    }
    plane.remove();
    expect(scene.children).toHaveLength(0);
    expect(meshes.length).toBeGreaterThan(0);
    for (const m of meshes) expect(freed.has(m)).toBe(true);
    expect(geoFreed).not.toHaveBeenCalled();
  });
});
