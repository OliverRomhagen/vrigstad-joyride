import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type LampState, lampsOff } from '#game/car-lamps';
import { CarBeams } from '#game/render/car-beams';
import { CarGlow } from '#game/render/car-glow';
import { CarHeadlight } from '#game/render/car-headlight';
import type { RenderedCar } from '#game/render/car-meshes';
import { lampLayout } from '#game/render/lamp-layout';
import { type CarType, specFor } from '#game/sim/vehicle-spec';

const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never;
// placed as placeCar would on flat ground, facing north (-z)
const carOf = (type: CarType) =>
  ({ x: 0, z: 0, h: 0, type, parts: {}, mesh: new THREE.Group(), T: specFor(type) }) as unknown as RenderedCar;
const headOn = (): LampState => ({ ...lampsOff(), head: 1 });
const layout = (type: CarType) => lampLayout(specFor(type), { y: 0, side: 0, front: 0, back: 0 });

describe('lampLayout', () => {
  it('gives a car a pair of lamps at each end, and the cargo moped one in the middle at its body’s own ends', () => {
    const volvo = layout('volvo'),
      moped = layout('flakmoped'),
      spec = specFor('flakmoped');
    expect(volvo.side).toBeGreaterThan(0);
    expect(volvo.front).toBeCloseTo(specFor('volvo').lengthM / 2, 6);
    expect(volvo.back).toBeCloseTo(-volvo.front, 6);
    expect(moped.side).toBe(0);
    expect(moped.y).toBe(spec.oneLampY);
    expect(moped.front).toBeCloseTo(spec.lengthM / 2 + spec.bodyAheadM!, 6);
    expect(moped.back).toBeCloseTo(spec.bodyAheadM! - spec.lengthM / 2, 6);
  });

  it('puts the moped’s head glow, its headlight and its beam on the road at the one lamp', () => {
    const moped = carOf('flakmoped'),
      at = layout('flakmoped'),
      scene = new THREE.Scene(),
      glow = new CarGlow({ scene, doc }),
      headlight = new CarHeadlight(scene),
      beams = new CarBeams({ scene, doc, groundAt: () => 0 });
    glow.update([moped], 1, headOn, { x: 0, z: 0 });
    headlight.update(moped, 1, headOn());
    beams.update([moped], 1, headOn, { x: 0, z: 0 });
    const lamp = new THREE.Vector3(0, at.y, -at.front);
    const points = scene.children.find(o => o instanceof THREE.Points) as THREE.Points,
      glowAt = new THREE.Vector3().fromBufferAttribute(points.geometry.getAttribute('position'), 0),
      light = scene.getObjectByName('car-headlight') as THREE.SpotLight;
    expect(glow.count).toBe(1);
    expect(glowAt.distanceTo(lamp)).toBeLessThan(1e-5);
    expect(light.position.distanceTo(lamp)).toBeLessThan(1e-6);
    expect(beams.front).toBe(1);
    // the beam's first row of corners lies across the road at the lamp: heading north, all at the lamp's z
    const beam = (scene.getObjectByName('car-beams:front') as THREE.Mesh).geometry.getAttribute('position');
    expect(beam.getZ(0)).toBeCloseTo(-at.front, 5);
  });
});
