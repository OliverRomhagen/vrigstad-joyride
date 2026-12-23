import { describe, expect, it } from 'vitest';
import { inPatrolWay, newPatrolDrive, PATROL_MS, type PatrolRoute, stepPatrol, WARY_SHARE } from '#game/sim/patrol';

// a 100 m square, driven clockwise as seen from above: east along z = 0, south down x = 100, west, and north back
const SQUARE: PatrolRoute = [
  [0, 0],
  [100, 0],
  [100, 100],
  [0, 100],
];
const DT = 1 / 60;
const newCar = () => ({ x: 0, z: 0, h: 0, vh: 0, v: 0 });

function drive(secs: number, car = newCar(), p = newPatrolDrive(), blocked = () => false) {
  for (let t = 0; t < secs; t += DT) stepPatrol(car, p, SQUARE, blocked(), DT);
  return { car, p };
}

describe('a patrol on its round (#1722)', () => {
  it('starts on its first leg, kept right of the line and facing along it', () => {
    const { car } = drive(DT);
    expect(car.h).toBeCloseTo(Math.PI / 2); // east
    expect(car.z).toBeCloseTo(1.4); // driving east, the right is south (+z)
  });

  it('gets up to its crawl and goes round the corner onto the next leg', () => {
    const { car, p } = drive(30);
    expect(p.v).toBeCloseTo(PATROL_MS);
    expect(p.leg).toBe(1); // about 140 m in: down the east side
    expect(car.x).toBeCloseTo(98.6, 0); // right of the line, heading south, is west
    expect(Math.abs(car.h - Math.PI)).toBeLessThan(0.05);
  });

  it('comes back round to its first leg after a whole loop', () => {
    const { p } = drive(400 / PATROL_MS + 6);
    expect(p.leg).toBe(0);
  });

  it('stops for what stands in its way, then drives through after a while', () => {
    const { car, p } = drive(10);
    const x = car.x;
    drive(3, car, p, () => true);
    expect(p.v).toBe(0);
    const stoppedAt = car.x;
    expect(stoppedAt - x).toBeLessThan(10); // braked, not driven on at its crawl
    drive(3, car, p, () => true);
    expect(car.x).toBeGreaterThan(stoppedAt); // it has waited long enough
  });

  it('slows to a crawl while wary, and gets back up to speed after', () => {
    const { car, p } = drive(10);
    for (let t = 0; t < 3; t += DT) stepPatrol(car, p, SQUARE, false, DT, true);
    expect(p.v).toBeCloseTo(PATROL_MS * WARY_SHARE);
    drive(3, car, p);
    expect(p.v).toBeCloseTo(PATROL_MS);
  });

  it('drives its round at a speed of its own, and eases to a new one', () => {
    const car = newCar(),
      p = newPatrolDrive();
    for (let t = 0; t < 10; t += DT) stepPatrol(car, p, SQUARE, false, DT, false, 8);
    expect(p.v).toBeCloseTo(8);
    for (let t = 0; t < 5; t += DT) stepPatrol(car, p, SQUARE, false, DT, false, 0);
    expect(p.v).toBe(0);
  });

  it('sees what is ahead on its line, not beside it or behind', () => {
    const car = { x: 0, z: 0, h: Math.PI / 2 }; // facing east
    expect(inPatrolWay(car, 6, 0.5)).toBe(true);
    expect(inPatrolWay(car, 6, 3)).toBe(false);
    expect(inPatrolWay(car, -6, 0)).toBe(false);
    expect(inPatrolWay(car, 20, 0)).toBe(false);
  });
});
