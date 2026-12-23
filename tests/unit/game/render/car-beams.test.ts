import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { type LampState, lampsOff } from '#game/car-lamps';
import { CarBeams } from '#game/render/car-beams';
import { HAZARD } from '#game/render/car-glow';
import type { RenderedCar } from '#game/render/car-meshes';

const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never;
const car = (x: number, z: number, h = 0) => {
  const mesh = new THREE.Object3D(); // placed as placeCar would on flat ground: facing h, its forward its local -z
  mesh.position.set(x, 0, z);
  mesh.rotation.y = -h;
  return { x, z, h, type: 'volvo', T: { lengthM: 4.8, widthM: 1.8 }, mesh, parts: {} } as unknown as RenderedCar;
};
const lit = (o: Partial<LampState>) => () => ({ ...lampsOff(), ...o });
const flat = () => 2;
const meshOf = (scene: THREE.Scene, name: string) => scene.getObjectByName(name) as THREE.Mesh;

describe('CarBeams (#979)', () => {
  it('draws nothing by day', () => {
    const scene = new THREE.Scene(),
      beams = new CarBeams({ scene, doc, groundAt: flat });
    beams.update([car(0, 0)], 0, lit({ head: 1, rear: 0.6 }), { x: 0, z: 0 });
    expect([beams.front, beams.rear]).toEqual([0, 0]);
    expect(meshOf(scene, 'car-beams:front').visible).toBe(false);
  });

  it('lights a beam from each headlamp and one pool behind, in the dark', () => {
    const scene = new THREE.Scene(),
      beams = new CarBeams({ scene, doc, groundAt: flat });
    beams.update([car(0, 0)], 1, lit({ head: 1, rear: 0.6 }), { x: 0, z: 0 });
    expect([beams.front, beams.rear]).toEqual([2, 1]);
    expect(meshOf(scene, 'car-beams:front').visible).toBe(true);
  });

  it("blinks a wreck's hazards amber on the road at its four corners, turned outwards", () => {
    const scene = new THREE.Scene(),
      beams = new CarBeams({ scene, doc, groundAt: flat }),
      wreck = car(0, 0); // 4.8 m long, facing -z
    beams.update([wreck], 1, lit({ hazard: 1 }), { x: 0, z: 0 });
    expect([beams.front, beams.rear]).toEqual([0, 4]);
    const g = meshOf(scene, 'car-beams:rear').geometry,
      pos = g.getAttribute('position'),
      col = g.getAttribute('color'),
      // the middle of a cone's edge at the lamp (row 0) and at its far end (row 3): 5 corners a row, 20 a cone
      middle = (cone: number, row: number) => {
        const v = cone * 20 + row * 5 + 2;
        return { x: pos.getX(v), z: pos.getZ(v) };
      };
    const corners = new Set<string>();
    for (let cone = 0; cone < 4; cone++) {
      const lamp = middle(cone, 0),
        far = middle(cone, 3);
      expect(Math.abs(lamp.x)).toBeCloseTo(0.6, 4); // half of 1.8 m, less the lamp's 0.3 m in
      expect(Math.abs(lamp.z)).toBeCloseTo(2.4, 4);
      expect((far.x - lamp.x) * Math.sign(lamp.x)).toBeGreaterThan(1.5); // out from the car's middle
      expect((far.z - lamp.z) * Math.sign(lamp.z)).toBeGreaterThan(1.5); // and away from its end
      corners.add(`${Math.sign(lamp.x)},${Math.sign(lamp.z)}`);
    }
    expect(corners.size).toBe(4);
    for (const v of [0, 79]) expect(col.getY(v) / col.getX(v)).toBeCloseTo(HAZARD.g / HAZARD.r, 4);
    // between the blinks a wreck's lamps are all off
    beams.update([wreck], 1, lit({}), { x: 0, z: 0 });
    expect(beams.rear).toBe(0);
    expect(meshOf(scene, 'car-beams:rear').visible).toBe(false);
  });

  it('never draws more pools than it has room for, with every car a wreck', () => {
    const beams = new CarBeams({ scene: new THREE.Scene(), doc, groundAt: flat });
    beams.update(
      Array.from({ length: 80 }, (_, i) => car(i, 0)),
      1,
      lit({ hazard: 1 }),
      { x: 40, z: 0 },
    );
    expect(beams.rear).toBe(64);
    // and cars that aren't wrecks still get every pool there is, also after a wreck with no room for its four
    const cars = Array.from({ length: 80 }, (_, i) => car(i, 0));
    beams.update(cars, 1, lit({ head: 1, rear: 0.6 }), { x: 40, z: 0 });
    expect([beams.front, beams.rear]).toEqual([128, 64]);
    beams.update(cars, 1, c => ({ ...lampsOff(), ...(c === cars[62] ? { hazard: 1 } : { rear: 0.6 }) }), {
      x: 40,
      z: 0,
    });
    expect(beams.rear).toBe(64);
  });

  it('lays every corner of a beam and a pool on the ground under it, over a crest and across a slope', () => {
    // a crest along the car's way (z) and a slope across it (x): a flat quad would sink under one and hang over the other
    const ground = (x: number, z: number) => 0.6 * Math.cos(z / 6) + 0.12 * x;
    const scene = new THREE.Scene(),
      beams = new CarBeams({ scene, doc, groundAt: ground });
    beams.update([car(3, -4)], 1, lit({ head: 1, rear: 0.6, brake: 1 }), { x: 3, z: -4 });
    for (const name of ['car-beams:front', 'car-beams:rear']) {
      const mesh = meshOf(scene, name),
        pos = mesh.geometry.getAttribute('position');
      for (let v = 0; v < (name === 'car-beams:front' ? 2 * 45 : 20); v++)
        expect(pos.getY(v), `${name} ${v}`).toBeCloseTo(ground(pos.getX(v), pos.getZ(v)) + 0.05, 4);
    }
  });

  it('frees its geometry, material and texture', () => {
    const scene = new THREE.Scene(),
      beams = new CarBeams({ scene, doc, groundAt: flat }),
      freed = vi.fn(),
      material = meshOf(scene, 'car-beams:front').material as THREE.MeshBasicMaterial;
    for (const thing of [
      meshOf(scene, 'car-beams:front').geometry,
      meshOf(scene, 'car-beams:rear').geometry,
      material,
      material.map as THREE.Texture,
    ])
      thing.addEventListener('dispose', freed);
    beams.dispose();
    expect(freed).toHaveBeenCalledTimes(4);
  });
});
