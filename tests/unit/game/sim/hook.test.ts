import { describe, expect, it } from 'vitest';
import { hangsFrom, reachedHold, reelTarget, startReel, startTow, stepReel, stepTow, tugCar } from '#game/sim/hook';

describe('Entrahaken’s reel', () => {
  it('pulls him along the line, at the winch’s speed', () => {
    const reel = startReel({ x: 10, y: 0, z: 0 }),
      him = { x: 0, y: 0, z: 0 };
    expect(stepReel(reel, him, 0.1)).toBeNull();
    expect(him.x).toBeCloseTo(2);
    expect(him.y).toBe(0);
  });

  it('lets go with a hop once he’s there, short of the hook rather than inside what it caught', () => {
    const reel = startReel({ x: 3, y: 4, z: 0 }),
      him = { x: 0, y: 0, z: 0 };
    let up: number | null = null;
    for (let i = 0; i < 60 && up === null; i++) up = stepReel(reel, him, 1 / 60);
    expect(up).toBeGreaterThan(0);
    expect(Math.hypot(3 - him.x, 4 - him.y, him.z)).toBeCloseTo(0.9);
  });

  it('gives up when something holds him back', () => {
    const reel = startReel({ x: 100, y: 0, z: 0 }),
      stuck = () => ({ x: 0, y: 0, z: 0 }); // put back every step, as a wall would
    let up: number | null = null,
      steps = 0;
    while (up === null && steps < 1000) {
      up = stepReel(reel, stuck(), 1 / 60);
      steps++;
    }
    expect(up).toBeGreaterThan(0);
    expect(steps / 60).toBeCloseTo(2.5, 1);
  });
});

describe('Entrahaken’s tow', () => {
  // him on the bike, nose north (h 0), and the car ahead of him to the north, both standing still unless said
  const bike = (z = 0, h = 0, vz = 0) => ({ x: 0, z, vx: 0, vz, h }),
    car = (x: number, z: number, vz = 0) => ({ x, z, vx: 0, vz }),
    pull = { ax: 0, az: 0 };

  it('hangs slack while the car is no further than the line is long', () => {
    const tow = startTow(bike(), car(0, -10));
    expect(stepTow(tow, bike(), car(0, -10), 1 / 60, pull)).toBe(true);
    expect(Math.hypot(pull.ax, pull.az)).toBe(0);
  });

  it('pulls him after the car once the line is taut, harder as he falls behind', () => {
    const tow = startTow(bike(), car(0, -10));
    expect(stepTow(tow, bike(), car(0, -11.5), 1 / 60, pull)).toBe(true);
    expect(pull.ax).toBe(0);
    expect(pull.az).toBeLessThan(0); // towards the car, north
    const still = -pull.az;
    const tow2 = startTow(bike(), car(0, -10));
    stepTow(tow2, bike(), car(0, -11.5, -10), 1 / 60, pull); // the car pulls away at 10 m/s
    expect(-pull.az).toBeGreaterThan(still);
  });

  it('snaps when the car turns hard across his nose', () => {
    const tow = startTow(bike(), car(0, -8));
    expect(stepTow(tow, bike(), car(9, -2), 1 / 60, pull)).toBe(false);
  });

  it('snaps when pulled far past its length', () => {
    const tow = startTow(bike(), car(0, -8));
    expect(stepTow(tow, bike(), car(0, -12), 1 / 60, pull)).toBe(false);
  });

  it('takes the line in to 5 m behind the car', () => {
    const tow = startTow(bike(), car(0, -10));
    for (let i = 0; i < 600; i++) stepTow(tow, bike(), car(0, -4.5), 1 / 60, pull);
    expect(tow.lineM).toBe(5);
  });
});

describe('tugCar', () => {
  it('speeds a car up along the pull, and turns its line of travel towards it', () => {
    const c = { v: 10, vh: 0 }; // north at 10 m/s
    tugCar(c, 0, -6, 0.5); // pulled north
    expect(c.v).toBeCloseTo(13);
    expect(c.vh).toBeCloseTo(0);
    tugCar(c, 13, 0, 1); // pulled east as hard
    expect(c.vh).toBeCloseTo(Math.PI / 4);
  });

  it('slows a car rolling backwards, without turning it round', () => {
    const c = { v: -3, vh: 0 }; // nose and line of travel north, rolling south at 3 m/s
    tugCar(c, 0, -6, 0.25); // pulled north
    expect(c.v).toBeCloseTo(-1.5);
    expect(c.vh).toBeCloseTo(0);
  });
});

describe('where Entrahaken’s reel pulls him', () => {
  const hold = (y: number, ny: number) => ({ x: 10, y, z: 0, nx: ny === 1 ? 0 : -1, ny, nz: 0 });

  it('to the hold on a wall, on the ground and on a tree, as it caught', () => {
    expect(reelTarget(hold(4, 0), 0, 0, 0, 1.2)).toEqual({ x: 10, y: 4, z: 0 }); // a wall
    expect(reelTarget(hold(0, 1), 0, 0, 0, 1.2)).toEqual({ x: 10, y: 0, z: 0 }); // the ground he walks on
  });

  it('on a roof, over the hold and on past the reel’s stop, so he lets go above it and lands there', () => {
    const at = reelTarget(hold(5, 1), 0, 0, 0, 1.2);
    expect(at.x).toBeGreaterThan(10.5); // on in from the eave, the way he came
    expect(at.z).toBe(0);
    expect(at.y).toBeGreaterThan(5 + 1.2); // his hands, with his feet over the roof
  });
});

describe('hanging from Entrahaken’s line', () => {
  const hold = (y: number, nx: number, ny: number) => ({ x: 10, y, z: 0, nx, ny, nz: 0 });

  it('at a ceiling, a tree’s crown or high on a wall, but not on a roof he lands on, nor low down', () => {
    expect(hangsFrom(hold(5, 0, -1), 0)).toBe(true); // a canopy's underside
    expect(hangsFrom(hold(7, -1, 0), 1)).toBe(true); // a crown's side, or high on a wall
    expect(hangsFrom(hold(5, 0, 1), 0)).toBe(false); // a roof: he lands on it
    expect(hangsFrom(hold(2, -1, 0), 0)).toBe(false); // low on a wall: he lets go and stands
  });

  it('once the reel has brought him all the way to the hold', () => {
    const reel = startReel({ x: 10, y: 5, z: 0 }, true),
      him = { x: 0, y: 5, z: 0 };
    expect(reachedHold(reel, him)).toBe(false);
    while (stepReel(reel, him, 1 / 60) === null);
    expect(reachedHold(reel, him)).toBe(true);
  });
});
