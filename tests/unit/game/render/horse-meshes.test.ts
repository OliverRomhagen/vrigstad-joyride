import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { HorseMeshes } from '#game/render/horse-meshes';
import { WORN_FLAG } from '#game/render/worn-items';
import { HorseHerd, HorseState } from '#game/sim/horses';
import '#world/three-legacy';

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, stubbed before the imports
vi.hoisted(() => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
});
const { blob, boxGeo, paintMat } = await import('#game/render/models');

const GROUND_M = 2;
// you, as the horses seat you: only what seating reads and writes
const rider = () => {
  const shadowed = () => Object.assign(new THREE.Mesh(), { castShadow: true }); // you cast the sun's shadow (models.ts)
  const m = Object.assign(new THREE.Group(), {
    body: shadowed(),
    legs: [shadowed(), shadowed()],
    arms: [shadowed(), shadowed()],
    forearms: [shadowed(), shadowed()],
    blob: new THREE.Mesh(),
  });
  m.add(m.body, ...m.legs, ...m.arms, ...m.forearms); // in its group, as models.ts builds you: what you wear hangs off them
  return m;
};

function setUp() {
  const scene = new THREE.Scene(),
    herd = new HorseHerd({ you: () => null, where: () => ({ x: -470, z: 420 }) });
  let now = 0;
  const you = rider(),
    meshes = new HorseMeshes({
      scene,
      groundAt: () => GROUND_M,
      geoCache: {},
      boxGeo,
      paintMat,
      blob,
      horses: herd.horses,
      now: () => now,
      rider: { person: you, pose: () => ({ lean: 0 }) },
    });
  const frames = (s: number) => {
    for (let i = 0; i < s * 60; i++) {
      now += 1 / 60;
      meshes.draw(1);
    }
  };
  // the lowest point of a horse's neck and head, in the world (m): its nose while it grazes, the neck's base when it is up
  const headLowY = (i: number) => {
    scene.updateMatrixWorld(true); // nothing renders here to do it
    return new THREE.Box3().setFromObject(scene.children[i].children[0]).min.y; // the first child is the neck's pivot
  };
  return { scene, herd, meshes, frames, headLowY, you };
}

describe('the horse meshes', () => {
  it('stand each horse on the ground where it is, facing its way, beside the paddock’s fence, gate and trough', () => {
    const { scene, herd, frames } = setUp();
    frames(0.1);
    // three horses, then the fence's meshes, the gate and the trough
    expect(scene.children.length).toBeGreaterThan(3 + 2);
    herd.horses.forEach((k, i) => {
      const m = scene.children[i];
      expect(m.position.x).toBeCloseTo(k.x, 5);
      expect(m.position.z).toBeCloseTo(k.z, 5);
      expect(m.position.y).toBeCloseTo(GROUND_M, 5);
      expect(m.rotation.y).toBeCloseTo(-k.h, 5);
    });
  });

  it('take your blob and your sun shadow off you while you ride, and give them back once you are off', () => {
    const { herd, frames, you } = setUp(),
      k = herd.horses[0],
      parts = [you.body, ...you.legs, ...you.arms, ...you.forearms];
    k.state = HorseState.RIDDEN;
    frames(0.1);
    expect(you.blob.visible).toBe(false);
    expect(parts.every(p => !p.castShadow)).toBe(true);
    k.state = HorseState.WATCH;
    frames(0.1);
    expect(you.blob.visible).toBe(true);
    expect(parts.every(p => p.castShadow)).toBe(true);
  });

  it('take the shadow of what you wear off you too while you ride, and give back only the ones that cast one', () => {
    const { herd, frames, you } = setUp(),
      k = herd.horses[0],
      worn = (casts: boolean) => {
        const m = Object.assign(new THREE.Mesh(), { castShadow: casts });
        m.userData[WORN_FLAG] = true;
        return m;
      },
      rocket = worn(true), // casts its own (worn-items.ts)
      sneaker = worn(false); // leaves its to the blob
    you.body.add(rocket);
    you.legs[0].add(sneaker);
    k.state = HorseState.RIDDEN;
    frames(0.1);
    expect([rocket.castShadow, sneaker.castShadow]).toEqual([false, false]);
    k.state = HorseState.WATCH;
    frames(0.1);
    expect([rocket.castShadow, sneaker.castShadow]).toEqual([true, false]);
  });

  it('lower a grazing horse’s head to the grass, and lift it to look at you', () => {
    const { herd, frames, headLowY } = setUp();
    const k = herd.horses[0];
    k.state = HorseState.GRAZE;
    frames(4);
    expect(headLowY(0)).toBeLessThan(GROUND_M + 0.3);
    k.state = HorseState.WATCH;
    frames(4);
    expect(headLowY(0)).toBeGreaterThan(GROUND_M + 1);
  });

  it('swing a walking horse’s legs, and hold a standing one’s still', () => {
    const { scene, herd, frames, meshes } = setUp();
    const k = herd.horses[0],
      legs = () => scene.children[0].children.filter(c => c instanceof THREE.Mesh).map(l => l.rotation.x);
    k.state = HorseState.GRAZE;
    frames(2);
    expect(legs().every(a => a === 0)).toBe(true);
    k.state = HorseState.WALK;
    k.v = 1.1;
    meshes.remember();
    frames(2);
    expect(legs().some(a => Math.abs(a) > 0.05)).toBe(true);
  });

  it('keep a walking horse’s lowest hoof on the ground, lifted by no more than its walk’s bob', () => {
    const { scene, herd, frames, meshes } = setUp();
    const k = herd.horses[0];
    k.state = HorseState.WALK;
    k.v = 1.1;
    meshes.remember();
    frames(2); // its legs catch up with its speed
    const legs = scene.children[0].children.filter(c => c instanceof THREE.Mesh && c.position.y > 0.5),
      foot = new THREE.Vector3();
    expect(legs.length).toBe(4);
    let highest = -Infinity;
    for (let i = 0; i < 90; i++) {
      frames(1 / 60);
      scene.updateMatrixWorld(true);
      // where each leg's hoof is: straight below its hip, as far as the hip stands above the ground at rest
      const lowest = Math.min(...legs.map(l => l.localToWorld(foot.set(0, -l.position.y, 0)).y));
      expect(lowest).toBeGreaterThan(GROUND_M - 1e-6);
      highest = Math.max(highest, lowest);
    }
    expect(highest).toBeLessThan(GROUND_M + 0.02 + 1e-6); // its walk's bob
  });
});
