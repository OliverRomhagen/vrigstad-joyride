import { describe, expect, it } from 'vitest';
import { type Pose, Smoothing } from '../../../../src/game/render/smoothing';

const out: Pose = { x: 0, z: 0, h: 0 };

describe('Smoothing', () => {
  it('gives the pose between where a car was before the last step and where it is now', () => {
    const s = new Smoothing(),
      car = { x: 0, z: 0, h: 0 };
    s.remember([car]);
    car.x = 1;
    car.z = -2;
    car.h = 0.4;
    expect(s.between(car, 0.25, out)).toBe(true);
    expect(out.x).toBeCloseTo(0.25);
    expect(out.z).toBeCloseTo(-0.5);
    expect(out.h).toBeCloseTo(0.1);
  });

  it('turns the short way round across ±π', () => {
    const s = new Smoothing(),
      car = { x: 0, z: 0, h: Math.PI - 0.1 };
    s.remember([car]);
    car.h = -Math.PI + 0.1;
    s.between(car, 0.5, out);
    expect(Math.abs(out.h)).toBeCloseTo(Math.PI);
  });

  it("draws a car that didn't move, one never remembered and one that jumped far where it is now", () => {
    const s = new Smoothing(),
      parked = { x: 5, z: 5, h: 1 },
      fresh = { x: 3, z: 3, h: 0 },
      reset = { x: 0, z: 0, h: 0 };
    s.remember([parked, reset]);
    reset.x = 500; // R at the far end of the map: back at Torget
    for (const t of [parked, fresh, reset]) {
      expect(s.between(t, 0.5, out)).toBe(false);
      expect(out).toEqual({ x: t.x, z: t.z, h: t.h });
    }
  });

  it('draws a car once more where it is after it stops, since it was last drawn short of there', () => {
    const s = new Smoothing(),
      car = { x: 0, z: 0, h: 0 };
    s.remember([car]);
    car.x = 1;
    expect(s.between(car, 0.5, out)).toBe(true);
    s.remember([car]); // the next step: it doesn't move
    expect(s.between(car, 0.5, out)).toBe(true);
    expect(out.x).toBe(1);
    expect(s.between(car, 0.8, out)).toBe(false);
  });

  it('draws something forgotten where it is, and between its steps again once it is remembered', () => {
    const s = new Smoothing(),
      npc = { x: 0, z: 0, h: 0 };
    s.remember([npc]);
    s.forget(npc);
    npc.x = 4; // moved by something other than a step, as a ragdoll moves someone knocked down
    expect(s.between(npc, 0.5, out)).toBe(false);
    expect(out).toEqual({ x: 4, z: 0, h: 0 });
    s.remember([npc]); // the next step
    npc.x = 5;
    expect(s.between(npc, 0.5, out)).toBe(true);
    expect(out.x).toBe(4.5);
  });

  it('never changes what it reads', () => {
    const s = new Smoothing(),
      car = { x: 0, z: 0, h: 0 };
    s.remember([car]);
    car.x = 2;
    s.between(car, 0.5, out);
    expect(car).toEqual({ x: 2, z: 0, h: 0 });
  });
});
