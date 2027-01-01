import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { paintMat } from '#game/render/models';
import { SalonMeshes } from '#game/render/salon';
import { WORN_FLAG } from '#game/render/worn-items';
import { salonRoom } from '#world/salon';

function setUp(night = 0, { lightsOn = true, door = 0 } = {}) {
  const scene = new THREE.Scene(),
    hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0.1),
    room = salonRoom({ heightAt: () => 0 }),
    body = new THREE.Group(),
    player = Object.assign(new THREE.Group(), { body });
  player.name = 'you'; // its copy in the mirror keeps the name
  player.add(body);
  const meshes = new SalonMeshes({
    scene,
    hemi,
    room,
    player,
    nightLevel: () => night,
    doorOpen: () => door,
    lightsOn: () => lightsOn,
  });
  return { scene, hemi, room, meshes, body };
}

/** how many objects called `name` the scene holds: the player isn't in it, so these are its copies in the mirror */
function named(scene: THREE.Object3D, name: string) {
  let n = 0;
  scene.traverse(o => {
    if (o.name === name) n++;
  });
  return n;
}

/** the room's paint's colour scale, read off its walls' material: the salon's only Lambert one but the shared paint */
function wallPaint(scene: THREE.Object3D) {
  let r = Number.NaN;
  scene.traverse(o => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshLambertMaterial && o.material !== paintMat)
      r = o.material.color.r;
  });
  return r;
}

describe('SalonMeshes', () => {
  it('lights the draw warmly while the camera is in the room, and gives the day its light back after', () => {
    const { hemi, meshes } = setUp(1),
      inside = meshes.chairShot.from.clone(),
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

  it("keeps the day's light, or the night's, in the room outside the salon's hours, its lamps out", () => {
    const { hemi, meshes, scene } = setUp(1, { lightsOn: false }),
      inside = meshes.chairShot.from.clone();
    meshes.update(inside, true); // the warm-up frame
    meshes.update(inside, true);
    let during = 0;
    meshes.lit(() => {
      during = hemi.intensity;
    });
    expect(during).toBe(0.1);
    expect(wallPaint(scene)).toBeCloseTo(0.15); // darker at night, or its pale walls read as lit
  });

  it('keeps the room its own colours by day with its lamps out', () => {
    const { meshes, scene } = setUp(0, { lightsOn: false });
    meshes.update(meshes.chairShot.from.clone(), true);
    expect(wallPaint(scene)).toBe(1);
  });

  it("swings the door's leaf a quarter turn as it opens, in the room and in the mirror", () => {
    const { scene, meshes } = setUp(0, { door: 1 }),
      turned = () => {
        let n = 0;
        scene.traverse(o => {
          if (Math.abs(o.rotation.y - Math.PI / 2) < 1e-9) n++;
        });
        return n;
      };
    expect(turned()).toBe(0); // not before the first frame
    meshes.update(meshes.chairShot.from.clone(), true);
    expect(turned()).toBe(2);
  });

  it('shows in the mirror what you put on after you came in, and only one of you', () => {
    const { scene, meshes, body } = setUp(),
      inside = meshes.chairShot.from.clone();
    meshes.update(inside, true); // the warm-up frame
    meshes.update(inside, true);
    const copy = () => scene.getObjectByName('you');
    const before = copy();
    meshes.update(inside, true);
    expect(before).toBeDefined();
    expect(copy()).toBe(before); // nothing changed: the same copy, not one made every frame
    const hat = new THREE.Mesh(new THREE.BoxGeometry(), paintMat);
    hat.name = 'hat';
    hat.userData[WORN_FLAG] = true;
    body.add(hat);
    meshes.update(inside, true);
    expect(named(scene, 'hat')).toBe(1);
    body.remove(hat);
    meshes.update(inside.clone().add(new THREE.Vector3(0, 0, 100)), false); // out, and back in
    meshes.update(inside, true);
    expect(named(scene, 'hat')).toBe(0);
  });

  it('frees each geometry once, the mirror sharing them, and leaves the shared paint alone', () => {
    const { scene, meshes } = setUp(),
      disposed = new Map<THREE.BufferGeometry, number>(),
      geometries = new Set<THREE.BufferGeometry>(),
      materials = new Set<THREE.Material>();
    scene.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      geometries.add(o.geometry);
      materials.add(o.material as THREE.Material);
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
    expect(materials.has(paintMat)).toBe(true);
    expect(paintFreed).toBe(false);
  });
});
