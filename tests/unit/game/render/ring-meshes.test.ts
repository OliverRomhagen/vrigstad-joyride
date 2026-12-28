import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RingMeshes } from '#game/render/ring-meshes';
import { GateLook, type Ring } from '#game/sim/ring-course';
import { col } from '#world/three-legacy';

const rings: Ring[] = [0, 1, 2].map(k => ({ x: k * 50, y: 10, z: 0, h: Math.PI / 2, radiusM: 3 }));
const NEXT = col('#f2c230'),
  PASSED = col('#6b7078'),
  WAITING = col('#d8262c'),
  MISSED = col('#ff3b30');

function setup(calm = false) {
  const scene = new THREE.Scene(),
    meshes = new RingMeshes(
      scene,
      rings,
      () => 2,
      () => calm,
    ),
    mesh = scene.children[0] as THREE.InstancedMesh;
  const colour = (k: number) => {
    const c = new THREE.Color();
    mesh.getColorAt(k, c);
    return c.getHexString();
  };
  return { scene, meshes, mesh, colour };
}

describe('RingMeshes', () => {
  it('hangs every ring of the course in one draw, its centre over the ground under it', () => {
    const { scene, mesh } = setup(),
      m = new THREE.Matrix4(),
      p = new THREE.Vector3();
    expect(scene.children).toHaveLength(1);
    expect(mesh.count).toBe(3);
    mesh.getMatrixAt(1, m);
    p.setFromMatrixPosition(m);
    expect(p.toArray()).toEqual([50, 12, 0]);
  });

  it('lights the next ring, greys the ones behind, and leaves them all waiting while nobody flies', () => {
    const { meshes, colour } = setup();
    meshes.draw(1, true, 0);
    expect([colour(0), colour(1), colour(2)]).toEqual([PASSED, NEXT, WAITING].map(c => c.getHexString()));
    meshes.draw(1, false, 0);
    expect([colour(0), colour(1), colour(2)]).toEqual([WAITING, WAITING, WAITING].map(c => c.getHexString()));
  });

  it('shows the course only while its challenge is on, the cones and their lines too', () => {
    const { meshes, mesh } = setup();
    meshes.draw(0, false, 0);
    expect(mesh.visible).toBe(false);
    meshes.draw(0, true, 0);
    expect(mesh.visible).toBe(true);
    const scene = new THREE.Scene(),
      gates = new RingMeshes(
        scene,
        rings,
        () => 2,
        () => false,
        GateLook.CONES,
      );
    gates.draw(0, false, 0);
    expect(scene.children.length).toBeGreaterThan(1);
    expect(scene.children.every(o => !o.visible)).toBe(true);
  });

  it('flashes a missed ring on and off, under three times a second, and holds it red for calm motion', () => {
    const blink = setup();
    blink.meshes.flash(0, 0);
    const shown = new Set<string>();
    for (let t = 0; t < 1.2; t += 0.05) {
      blink.meshes.draw(1, true, t);
      shown.add(blink.colour(0));
    }
    expect(shown).toEqual(new Set([MISSED.getHexString(), PASSED.getHexString()]));
    blink.meshes.draw(1, true, 2);
    expect(blink.colour(0)).toBe(PASSED.getHexString());

    const calm = setup(true);
    calm.meshes.flash(0, 0);
    for (let t = 0; t < 1.2; t += 0.05) {
      calm.meshes.draw(1, true, t);
      expect(calm.colour(0)).toBe(MISSED.getHexString());
    }
  });

  it('leaves the scene when disposed', () => {
    const { scene, meshes } = setup();
    meshes.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
