import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { lampsOff } from '#game/car-lamps';
import { CarHeadlight } from '#game/render/car-headlight';
import type { RenderedCar } from '#game/render/car-meshes';
import { type CarType, specFor } from '#game/sim/vehicle-spec';

const carOf = (type: CarType) => ({ type, mesh: new THREE.Group(), T: specFor(type) }) as unknown as RenderedCar;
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
});
