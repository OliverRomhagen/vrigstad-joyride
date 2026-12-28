import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { gameLights } from '#game/render/stage';

// the showroom paints its sign, the oil and the dust on canvases: a 2D context that draws nothing, as gun-bench.test.ts has
let Showroom: typeof import('#game/render/showroom').Showroom;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ Showroom } = await import('#game/render/showroom'));
});

const make = () => {
  const scene = new THREE.Scene();
  const { hemi, sun } = gameLights(40);
  scene.add(hemi, sun, sun.target);
  const showroom = new Showroom({ scene, groundAt: () => 0, sun, hemi });
  const car = new THREE.Group();
  car.position.set(30, 0, -20);
  scene.add(car);
  return { scene, sun, hemi, showroom, car };
};
type Made = ReturnType<typeof make>;

// the world's light at an hour, as Daylight and the camera rig leave it: the sun's colour, strength and direction
interface Hour {
  sun: number;
  sunRgb: [number, number, number];
  hemi: number;
  skyRgb: [number, number, number];
  from: [number, number, number]; // where the sun stands from the car (m)
}
const NOON: Hour = { sun: 3, sunRgb: [1, 0.95, 0.9], hemi: 1.9, skyRgb: [1, 1, 1], from: [0, 300, 100] };
const NIGHT: Hour = { sun: 0.1, sunRgb: [0.5, 0.6, 1], hemi: 0.2, skyRgb: [0.6, 0.65, 0.8], from: [250, 30, 0] };
const setHour = ({ sun, hemi, car }: Made, hour: Hour) => {
  sun.intensity = hour.sun;
  sun.color.setRGB(...hour.sunRgb);
  hemi.intensity = hour.hemi;
  hemi.color.setRGB(...hour.skyRgb);
  sun.target.position.copy(car.position);
  sun.position.copy(car.position).add(new THREE.Vector3(...hour.from));
};
const lightOf = ({ sun, hemi }: Made) => ({
  sun: sun.intensity,
  sunColour: sun.color.getHex(),
  hemi: hemi.intensity,
  sky: hemi.color.getHex(),
  ground: hemi.groundColor.getHex(),
  from: sun.position.clone().sub(sun.target.position).normalize().toArray(),
});
const litAt = (m: Made, hour: Hour) => {
  setHour(m, hour);
  let seen: ReturnType<typeof lightOf> | null = null;
  m.showroom.lit(() => {
    seen = lightOf(m);
  });
  return seen as unknown as ReturnType<typeof lightOf>;
};

describe("the showroom's light (#1878)", () => {
  it('lights the car the same at noon and at night', () => {
    const m = make();
    m.showroom.update(m.car, 0, 0);
    const noon = litAt(m, NOON),
      night = litAt(m, NIGHT);
    expect(night).toEqual(noon);
    expect(noon.sun).toBeGreaterThan(0.5);
    expect(noon.from[1]).toBeGreaterThan(0.5); // from overhead, as lamps under the ceiling
  });

  it('gives the world its own light back after the draw, also when the draw throws', () => {
    const m = make();
    m.showroom.update(m.car, 0, 0);
    setHour(m, NIGHT);
    const world = lightOf(m);
    m.showroom.lit(() => {});
    expect(lightOf(m)).toEqual(world);
    expect(() =>
      m.showroom.lit(() => {
        throw new Error('lost context');
      }),
    ).toThrow('lost context');
    expect(lightOf(m)).toEqual(world);
  });

  it('leaves the light alone while the garage is shut', () => {
    const m = make();
    m.showroom.update(m.car, 0, 0);
    m.showroom.update(null, 0, 0);
    setHour(m, NIGHT);
    const world = lightOf(m);
    expect(litAt(m, NIGHT)).toEqual(world);
  });

  it('adds no light of its own, so opening the garage recompiles nothing', () => {
    const m = make();
    const lights = () => {
      let n = 0;
      m.scene.traverse(o => {
        if ((o as THREE.Light).isLight) n++;
      });
      return n;
    };
    const before = 2; // the world's own, the sun and the sky: the showroom adds none, not in its constructor either
    m.showroom.update(m.car, 0, 0);
    litAt(m, NOON);
    expect(lights()).toBe(before);
  });
});
