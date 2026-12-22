import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { lampsOff } from '#game/car-lamps';
import { HEAD } from '#game/render/car-glow';
import { CarHeadlight } from '#game/render/car-headlight';
import type { RenderedCar } from '#game/render/car-meshes';
import { headColourOf } from '#game/render/car-parts/lamps';
import { type CarParts, PART_SLOTS } from '#game/sim/car-part-types';
import { HEADLIGHT_OPTIONS } from '#game/sim/parts/lamps';
import { type CarType, specFor } from '#game/sim/vehicle-spec';

const carOf = (type: CarType, parts: CarParts = {}) =>
  ({ type, parts, mesh: new THREE.Group(), T: specFor(type) }) as unknown as RenderedCar;
const night = () => ({ ...lampsOff(), head: 1 });

describe('CarHeadlight', () => {
  it('lights the road at night for a car with lamps, and not for the tractor (#1436)', () => {
    const volvo = new CarHeadlight(new THREE.Scene()),
      tractor = new CarHeadlight(new THREE.Scene());
    volvo.update(carOf('volvo'), 1, night());
    tractor.update(carOf('traktor'), 1, night());
    expect(volvo.on).toBe(true);
    expect(tractor.on).toBe(false);
  });

  it('lights the road in the colour of the headlights the car wears', () => {
    const scene = new THREE.Scene();
    const headlight = new CarHeadlight(scene);
    const light = () => scene.getObjectByName('car-headlight') as THREE.SpotLight;
    const yellow = { [PART_SLOTS.HEADLIGHTS]: HEADLIGHT_OPTIONS.YELLOW };
    headlight.update(carOf('volvo', yellow), 1, night());
    expect(light().color.equals(headColourOf(yellow, HEAD))).toBe(true);
    expect(light().color.equals(HEAD)).toBe(false);
    headlight.update(carOf('volvo'), 1, night());
    expect(light().color.equals(HEAD)).toBe(true);
  });
});
