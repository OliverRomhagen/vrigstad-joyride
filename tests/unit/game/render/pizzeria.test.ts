import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { paintMat } from '#game/render/models';
import { PizzeriaMeshes } from '#game/render/pizzeria';
import { pizzeriaPoint, pizzeriaRoom } from '#world/pizzeria';

function setUp(night = 0, door = 0, lightsOn = true) {
  const scene = new THREE.Scene(),
    hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0.1),
    room = pizzeriaRoom({ heightAt: () => 0 }),
    meshes = new PizzeriaMeshes({
      scene,
      hemi,
      room,
      frontBase: 0.3,
      nightLevel: () => night,
      doorOpen: () => door,
      lightsOn: () => lightsOn,
    });
  return { scene, hemi, room, meshes };
}

describe('PizzeriaMeshes', () => {
  it('lights the draw warmly while the camera is in the room, and gives the day its light back after', () => {
    const { hemi, meshes } = setUp(1),
      at = pizzeriaPoint(5, 3),
      inside = new THREE.Vector3(at.x, 1.6, at.z),
      day = hemi.color.clone();
    meshes.update(inside, true); // the warm-up frame
    meshes.update(inside, true);
    let during = 0;
    meshes.lit(() => {
      during = hemi.intensity;
    });
    expect(during).toBeGreaterThan(0.1);
    expect(hemi.intensity).toBe(0.1);
    expect(hemi.color.equals(day)).toBe(true);
    meshes.update(inside.clone().add(new THREE.Vector3(100, 0, 0)), false);
    meshes.lit(() => {
      during = hemi.intensity;
    });
    expect(during).toBe(0.1); // outside, the day's light as it is
  });

  it('frees each geometry once, and leaves the shared paint alone', () => {
    const { scene, meshes } = setUp(),
      disposed = new Map<THREE.BufferGeometry, number>(),
      geometries = new Set<THREE.BufferGeometry>();
    scene.traverse(o => {
      if (o instanceof THREE.Mesh) geometries.add(o.geometry);
    });
    for (const g of geometries) g.addEventListener('dispose', () => disposed.set(g, (disposed.get(g) ?? 0) + 1));
    let paintFreed = false;
    paintMat.addEventListener('dispose', () => {
      paintFreed = true;
    });
    meshes.dispose();
    expect(scene.children).toEqual([]);
    expect(disposed.size).toBe(geometries.size);
    expect([...disposed.values()].every(n => n === 1)).toBe(true);
    expect(paintFreed).toBe(false);
  });

  it("swings the door's leaf a quarter turn into the shop as it opens", () => {
    // what the open door turns a quarter that the shut one doesn't: the leaf alone
    const turned = (door: number) => {
      const { scene, meshes } = setUp(0, door),
        at = pizzeriaPoint(1.4, 2.1);
      meshes.update(new THREE.Vector3(at.x, 1.6, at.z), true);
      let n = 0;
      scene.traverse(o => {
        if (Math.abs(o.rotation.y - Math.PI / 2) < 1e-9) n++;
      });
      return n;
    };
    expect(turned(1) - turned(0)).toBe(1);
  });

  it('puts its lamps out and lends you no room light while it is shut', () => {
    const { hemi, meshes, scene } = setUp(1, 0, false),
      at = pizzeriaPoint(5, 3),
      day = hemi.intensity;
    meshes.update(new THREE.Vector3(at.x, 1.6, at.z), true);
    let during = -1;
    meshes.lit(() => {
      during = hemi.intensity;
    });
    expect(during).toBe(day);
    const glowing: THREE.MeshLambertMaterial[] = [];
    scene.traverse(o => {
      const m = (o as THREE.Mesh).material;
      if (m instanceof THREE.MeshLambertMaterial && m.vertexColors && m !== paintMat) glowing.push(m);
    });
    expect(glowing.length).toBeGreaterThan(0);
    for (const m of glowing) expect(m.emissive.getHex()).toBe(0);
    // the screens are off: one more of the plain unlit meshes is hidden than while it is open
    const hidden = (open: boolean) => {
      const { scene: s, meshes: m } = setUp(1, 0, open);
      m.update(new THREE.Vector3(at.x, 1.6, at.z), true);
      m.update(new THREE.Vector3(at.x, 1.6, at.z), true); // past the load's first frame, which draws everything
      let n = 0;
      s.traverse(o => {
        const mat = (o as THREE.Mesh).material;
        if (mat instanceof THREE.MeshBasicMaterial && !mat.vertexColors && !mat.transparent && !o.visible) n++;
      });
      return n;
    };
    expect(hidden(false) - hidden(true)).toBe(1);
  });
});
