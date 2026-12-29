import { describe, expect, it } from 'vitest';
import { PARK_HALF_LENGTH_M } from '#game/cars';
import {
  DONUT,
  DONUT_LOAN_M,
  DONUT_LOT_ID,
  DONUT_LOT_MARGIN_M,
  DONUT_RAGGARE,
  DonutEnd,
  loanOver,
  newDonutRun,
  onDonutLot,
  stepDonuts,
} from '#game/sim/donuts';
import { segmentDistance } from '#world/polygon';
import data from '../../../../data/vrigstad.json';

const car = { h: 0, drift: 1, boost: 0, dmg: 0 };
const STEPS_PER_TURN = 16;

/** Spins `turns` full turns the car's drift way from where it points. */
function spin(run: ReturnType<typeof newDonutRun>, turns: number) {
  for (let i = 0; i < turns * STEPS_PER_TURN; i++) {
    car.h += (car.drift * 2 * Math.PI) / STEPS_PER_TURN;
    expect(stepDonuts(run, car, true)).toBeNull();
  }
  car.h += car.drift * 1e-6; // past the rounding of a sum of sixteenths
  stepDonuts(run, car, true);
}
const started = () => {
  Object.assign(car, { h: 0, drift: 1, boost: 0, dmg: 0 });
  const run = newDonutRun();
  stepDonuts(run, car, true);
  return run;
};

describe('stepDonuts', () => {
  it('starts with a drift on the car park only', () => {
    const run = newDonutRun();
    stepDonuts(run, { ...car, drift: 1 }, false);
    stepDonuts(run, { ...car, drift: 0 }, true);
    expect(run.active).toBe(false);
  });

  it('pays each full turn, more after a throw the other way, which the flame carries', () => {
    const run = started();
    spin(run, 2);
    expect(run.score).toBe(2 * DONUT.TURN_POINTS);
    Object.assign(car, { drift: 0, boost: 0.5 });
    expect(stepDonuts(run, car, true)).toBeNull();
    car.drift = -1;
    stepDonuts(run, car, true);
    spin(run, 1);
    expect(run).toMatchObject({ mult: 2, turns: 3, score: 4 * DONUT.TURN_POINTS });
  });

  it('gives a wiggle no multiplier', () => {
    const run = started();
    for (const drift of [-1, 1, -1]) {
      car.drift = drift;
      stepDonuts(run, car, true);
    }
    expect(run.mult).toBe(1);
  });

  it('pays less for turn after turn the same way, down to a floor', () => {
    const run = started();
    spin(run, DONUT.FULL_TURNS);
    const full = run.score;
    spin(run, 1);
    expect(run.score - full).toBe(DONUT.TURN_POINTS * (1 - DONUT.FADE));
    spin(run, 8);
    const before = run.score;
    spin(run, 1);
    expect(run.score - before).toBe(DONUT.TURN_POINTS * DONUT.FLOOR);
  });

  it.each([
    [DonutEnd.FIRE_OUT, { drift: 0, boost: 0 }, true],
    [DonutEnd.CRASH, { dmg: 5 }, true],
    [DonutEnd.OFF_LOT, {}, false],
  ])('ends on %s', (end, change, onLot) => {
    const run = started();
    expect(stepDonuts(run, { ...car, ...change }, onLot)).toBe(end);
    expect(run.active).toBe(false);
  });

  it('ends when you leave the car', () => {
    expect(stepDonuts(started(), null, false)).toBe(DonutEnd.LEFT_CAR);
  });
});

describe('onDonutLot', () => {
  const lot = [0, 0, 10, 0, 10, 10, 0, 10];

  it('forgives a car a little over the edge, not one well outside', () => {
    expect(onDonutLot(lot, 5, 5)).toBe(true);
    expect(onDonutLot(lot, -DONUT_LOT_MARGIN_M + 0.1, 5)).toBe(true);
    expect(onDonutLot(lot, -DONUT_LOT_MARGIN_M - 0.1, 5)).toBe(false);
  });
});

it('stands the raggare clear of where you drift', () => {
  const lot = data.pa.find(p => p.i === DONUT_LOT_ID)!.p;
  const { x, z } = DONUT_RAGGARE,
    carReach = DONUT_LOT_MARGIN_M + PARK_HALF_LENGTH_M; // half the longest car
  expect(onDonutLot(lot, x, z)).toBe(false);
  for (let i = 0; i < lot.length; i += 2) {
    const j = (i + 2) % lot.length;
    expect(segmentDistance(x, z, lot[i]!, lot[i + 1]!, lot[j]!, lot[j + 1]!)).toBeGreaterThan(carReach);
  }
});

it('takes the lent car back once you are out of it and far enough away', () => {
  expect(loanOver(false, DONUT_LOAN_M, 0)).toBe(true);
  expect(loanOver(false, 0, DONUT_LOAN_M - 0.1)).toBe(false);
  expect(loanOver(true, DONUT_LOAN_M * 2, 0)).toBe(false);
});
