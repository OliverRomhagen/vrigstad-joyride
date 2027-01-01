import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { paintMat } from '#game/render/models';
import { PizzeriaMeshes } from '#game/render/pizzeria';
import { pizzeriaPoint, pizzeriaRoom } from '#world/pizzeria';

function setUp(night = 0, door = 0) {
  const scene = new THREE.Scene(),
    hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0.1),
    room = pizzeriaRoom({ heightAt: () => 0 }),
    meshes = new PizzeriaMeshes({ scene, hemi, room, frontBase: 0.3, nightLevel: () => night, doorOpen: () => door });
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
});
