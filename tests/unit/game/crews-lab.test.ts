import { describe, expect, it } from 'vitest';
import { type Car, CarMode, newCar } from '#game/cars';
import { EPA_GREEN } from '#game/cast/epa-gang';
import { CrewsLab } from '#game/crews-lab';
import { DMG_MAX } from '#game/health';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { EPA_CREW } from '#game/sim/crew-epa-gang';
import { NEON_IDS } from '#game/sim/parts/neon';
import { specFor } from '#game/sim/vehicle-spec';

const DT = 1 / 60;

function setUp() {
  const cars: Car[] = [],
    you = { x: 0, z: 0 };
  const lab = new CrewsLab({
    addCar: (type, x, z, h, mode, colour) => {
      const c = newCar(type, x, z, h, mode, specFor(type), colour);
      cars.push(c);
      return c;
    },
    removeCar: c => cars.splice(cars.indexOf(c), 1),
    placeCar: () => {},
    cars,
    started: true,
    you,
    roadEdgeM: () => 1e9, // no road near: the stranded stand where the car was lost
  });
  return { lab, cars, you };
}

describe('the crews lab (#704)', () => {
  it("puts EPA-gänget's gang EPA at their spot, in the gang's green and parts", () => {
    const { lab, cars } = setUp();
    lab.step(DT);
    expect(cars).toHaveLength(1);
    const car = cars[0];
    expect(car.mode).toBe(CarMode.CREW);
    expect(car.color).toBe(EPA_GREEN);
    expect(car.parts[PART_SLOTS.NEON]).toBe(NEON_IDS.GREEN);
    const [sx, sz] = EPA_CREW.lap[EPA_CREW.spotLeg];
    expect(Math.hypot(car.x - sx, car.z - sz)).toBeLessThan(2);
    expect(lab.report[0].mode).toBe('HANG');
  });

  it('is stranded when its car is taken, and gets a new one once you are far away', () => {
    const { lab, cars, you } = setUp();
    lab.step(DT);
    const taken = cars[0];
    taken.mode = CarMode.PLAYER; // you got in
    lab.step(DT);
    expect(lab.report[0].mode).toBe('STRANDED');
    you.x = taken.x = 1000; // and drove off with it
    lab.step(DT);
    expect(lab.report[0].mode).toBe('HANG');
    expect(cars).toHaveLength(2); // yours stays yours
    expect(cars.includes(taken)).toBe(true);
  });

  it("parks switched off while they hang beside it, and runs once it's yours", () => {
    const { lab, cars } = setUp();
    lab.step(DT);
    const car = cars[0];
    expect(car.engineOff).toBe(true);
    car.mode = CarMode.PLAYER;
    lab.step(DT);
    expect(car.engineOff).toBe(false);
  });

  it('brings no new car while you are near their spot, though far from where they lost it', () => {
    const { lab, cars, you } = setUp();
    lab.step(DT);
    const taken = cars[0],
      [sx, sz] = EPA_CREW.lap[EPA_CREW.spotLeg];
    taken.x = 1000; // lost far out
    taken.mode = CarMode.PLAYER;
    you.x = sx; // and you came back to their spot
    you.z = sz;
    for (let k = 0; k < 10; k++) lab.step(DT);
    expect(lab.report[0].mode).toBe('STRANDED');
    you.x = -1000;
    lab.step(DT);
    expect(lab.report[0].mode).toBe('HANG');
  });

  it('brings no new car while one stands on their spot, but takes its own wreck away from it', () => {
    const { lab, cars, you } = setUp();
    lab.step(DT);
    const taken = cars[0];
    taken.mode = CarMode.PLAYER; // you got out and left it parked back on their spot
    you.x = 1000;
    for (let k = 0; k < 10; k++) lab.step(DT);
    expect(lab.report[0].mode).toBe('STRANDED');
    expect(cars).toHaveLength(1);
    taken.x += 20; // moved off it
    lab.step(DT);
    expect(lab.report[0].mode).toBe('HANG');
    expect(cars).toHaveLength(2);
    const fresh = cars[1];
    fresh.dmg = DMG_MAX; // wrecked where it stands: taken away and replaced at once, with you far off
    lab.step(DT);
    expect(lab.report[0].mode).toBe('HANG');
    expect(cars.includes(fresh)).toBe(false);
    expect(cars).toHaveLength(2);
  });
});
