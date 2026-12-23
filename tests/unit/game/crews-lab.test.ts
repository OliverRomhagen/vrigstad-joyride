import { describe, expect, it } from 'vitest';
import { type Car, CarMode, newCar, SPAWN_CLEAR_M } from '#game/cars';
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

  it('takes its own car back when it was left on their spot, though it is your last car', () => {
    const { lab, cars, you } = setUp();
    lab.step(DT);
    const taken = cars[0];
    taken.mode = CarMode.PLAYER; // you took it
    taken.owned = true;
    lab.step(DT);
    expect(lab.report[0].mode).toBe('STRANDED');
    taken.mode = CarMode.IDLE; // drove it round, back onto their spot, got out and walked off
    you.x = 1000;
    lab.step(DT);
    expect(lab.report[0].mode).toBe('HANG');
    expect(cars).toEqual([taken]);
    expect(taken.mode).toBe(CarMode.CREW);
    expect(taken.owned).toBe(false);
    expect(lab.crews[0].car).toBe(taken);
    expect(taken.engineOff).toBe(true); // parked and dark from the first frame
  });

  it('brings its new car a little along the lap when another car stands on their spot too long', () => {
    const { lab, cars, you } = setUp();
    lab.step(DT);
    const taken = cars[0],
      [sx, sz] = EPA_CREW.lap[EPA_CREW.spotLeg];
    taken.x = 1000; // you drove off with it
    taken.mode = CarMode.PLAYER;
    const parked = newCar('volvo', sx, sz, 0, CarMode.PARKED, specFor('volvo'), '#ffffff');
    cars.push(parked);
    you.x = -1000;
    for (let t = 0; t < 59; t += 0.5) lab.step(0.5);
    expect(lab.report[0].mode).toBe('STRANDED');
    for (let t = 0; t < 2; t += 0.5) lab.step(0.5);
    expect(lab.report[0].mode).toBe('HANG');
    const fresh = lab.crews[0].car as Car;
    expect(fresh).not.toBe(taken);
    expect(cars).toHaveLength(3);
    expect(Math.hypot(fresh.x - parked.x, fresh.z - parked.z)).toBeGreaterThanOrEqual(SPAWN_CLEAR_M);
  });

  it('brings no new car along the lap where you would see it, though you are far from their spot', () => {
    const { lab, cars, you } = setUp();
    lab.step(DT);
    const taken = cars[0],
      [sx, sz] = EPA_CREW.lap[EPA_CREW.spotLeg],
      [nx, nz] = EPA_CREW.lap[EPA_CREW.spotLeg + 1],
      len = Math.hypot(nx - sx, nz - sz);
    taken.x = 1000;
    taken.mode = CarMode.PLAYER;
    cars.push(newCar('volvo', sx, sz, 0, CarMode.PARKED, specFor('volvo'), '#ffffff'));
    you.x = sx + ((nx - sx) / len) * 135; // on down the lap's line: 135 m from the spot, nearer every place past it
    you.z = sz + ((nz - sz) / len) * 135;
    for (let t = 0; t < 90; t += 0.5) lab.step(0.5);
    expect(lab.report[0].mode).toBe('STRANDED');
    you.x = -1000;
    lab.step(0.5);
    expect(lab.report[0].mode).toBe('HANG');
  });

  it('takes its own car back only when no other car stands where it parks', () => {
    const { lab, cars, you } = setUp();
    lab.step(DT);
    const taken = cars[0];
    taken.mode = CarMode.PLAYER;
    lab.step(DT);
    taken.mode = CarMode.IDLE; // left back on the spot
    const beside = newCar('volvo', taken.x + 3, taken.z, 0, CarMode.PARKED, specFor('volvo'), '#ffffff');
    cars.push(beside);
    you.x = 1000;
    lab.step(DT);
    expect(lab.report[0].mode).toBe('STRANDED');
    expect(taken.mode).toBe(CarMode.IDLE);
  });

  it('takes its own wreck away from their spot and brings a new car at once', () => {
    const { lab, cars, you } = setUp();
    lab.step(DT);
    const wreck = cars[0];
    you.x = 1000;
    wreck.dmg = DMG_MAX;
    lab.step(DT);
    expect(lab.report[0].mode).toBe('HANG');
    expect(cars.includes(wreck)).toBe(false);
    expect(cars).toHaveLength(1);
  });

  it('takes back neither a wrecked car of theirs on the spot nor one left off it', () => {
    const { lab, cars, you } = setUp();
    lab.step(DT);
    const taken = cars[0];
    taken.mode = CarMode.PLAYER;
    lab.step(DT);
    taken.mode = CarMode.IDLE;
    taken.dmg = DMG_MAX; // you wrecked it on their spot and walked off
    you.x = 1000;
    lab.step(DT);
    expect(lab.report[0].mode).toBe('STRANDED');
    expect(taken.mode).toBe(CarMode.IDLE);
    taken.dmg = 0;
    taken.x += 30; // or left it whole down the road
    lab.step(DT);
    expect(lab.report[0].mode).toBe('HANG');
    expect(taken.mode).toBe(CarMode.IDLE);
    expect(cars).toHaveLength(2);
  });

  it('waits for a taken spot only while you are far away', () => {
    const { lab, cars, you } = setUp();
    lab.step(DT);
    const taken = cars[0],
      [sx, sz] = EPA_CREW.lap[EPA_CREW.spotLeg];
    taken.x = 1000;
    taken.mode = CarMode.PLAYER;
    cars.push(newCar('volvo', sx, sz, 0, CarMode.PARKED, specFor('volvo'), '#ffffff'));
    you.x = -1000;
    for (let t = 0; t < 30; t += 0.5) lab.step(0.5);
    you.x = sx; // back by their spot for a while
    you.z = sz;
    for (let t = 0; t < 60; t += 0.5) lab.step(0.5);
    expect(lab.report[0].mode).toBe('STRANDED');
    you.x = -1000;
    for (let t = 0; t < 29; t += 0.5) lab.step(0.5);
    expect(lab.report[0].mode).toBe('STRANDED');
    for (let t = 0; t < 2; t += 0.5) lab.step(0.5);
    expect(lab.report[0].mode).toBe('HANG');
    expect(lab.crews[0].car?.engineOff).toBe(true);
  });
});
