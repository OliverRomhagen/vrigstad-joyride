import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { addLandmarks } from '#game/render/landmarks';
import {
  BOLLARD_LAMP_M,
  CHURCH,
  CHURCH_LANTERN_M,
  CHURCH_LANTERNS,
  FOUNDRY,
  FOUNDRY_LAMP_M,
  FOUNDRY_LAMPS,
  landmarkPoint,
  SCHOOL,
  SCHOOL_BOLLARDS,
} from '#world/landmarks';

describe('addLandmarks', () => {
  it("draws every lamp's glass in one mesh, each where its lamp stands on the slope", () => {
    const scene = new THREE.Scene(),
      lampGlass = new THREE.MeshLambertMaterial(),
      heightAt = (x: number, z: number) => 0.01 * x - 0.02 * z;
    addLandmarks(scene, {
      heightfield: { heightAt },
      litWindows: { add() {} },
      windowSpill: { add() {} },
      boardSeams: false,
      graves: [],
      freeChurchModels: { pingst: null, mission: null },
      lampGlass,
      maxAnisotropy: 1,
    });
    const glass = scene.children.filter(c => c instanceof THREE.Mesh && c.material === lampGlass) as THREE.Mesh[];
    expect(glass).toHaveLength(1);
    const lamps = [
        { l: CHURCH, at: CHURCH_LANTERNS, y: CHURCH_LANTERN_M, n: new THREE.BoxGeometry().index!.count },
        { l: SCHOOL, at: SCHOOL_BOLLARDS, y: BOLLARD_LAMP_M, n: new THREE.CylinderGeometry(1, 1, 1, 10).index!.count },
        { l: FOUNDRY, at: FOUNDRY_LAMPS, y: FOUNDRY_LAMP_M, n: new THREE.CylinderGeometry(1, 1, 1, 10).index!.count },
      ].flatMap(({ l, at, y, n }) => at.map(({ u, v }) => ({ ...landmarkPoint(l, u, v), y, n }))),
      geo = glass[0].geometry,
      pos = geo.getAttribute('position'),
      index = geo.index!;
    expect(index.count).toBe(lamps.reduce((sum, { n }) => sum + n, 0));
    let start = 0;
    for (const { x, z, y, n } of lamps) {
      const box = new THREE.Box3();
      for (let i = start; i < start + n; i++)
        box.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos, index.getX(i)));
      start += n;
      const c = box.getCenter(new THREE.Vector3());
      expect(c.x).toBeCloseTo(x);
      expect(c.y).toBeCloseTo(heightAt(x, z) + y);
      expect(c.z).toBeCloseTo(z);
    }
  });
});
