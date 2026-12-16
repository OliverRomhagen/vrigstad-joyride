import { describe, expect, it } from 'vitest';
import { AIR_ON_GROUND, AIRTIME, type Air, LandingKind, landingKind, stepAir } from '#game/sim/airtime';

// the ground stays flat at 0 unless a test drops it; returns the landing speed, as stepAir does
const flat = (a: Air, dt: number, launch = false) => stepAir(a, 0, 0, dt, launch);

// steps a car over flat ground from `start` until it lands, and returns the time it took and the speed it landed at
const flightOver = (start: Air, dt: number) => {
  const a: Air = { ...start };
  let t = 0;
  let landed = 0;
  while (!landed && t < 10) {
    landed = flat(a, dt);
    t += dt;
  }
  return { t, landed };
};

describe('stepAir: taking off', () => {
  it('does not launch below the lip speed', () => {
    // the ground drops 0.5 m in a frame, but the car is only doing 1 m/s up
    const a = { air: 0, vy: 1, airT: 0 };
    stepAir(a, 0, -0.5, 1 / 60, true);
    expect(a.air).toBe(0);
  });

  it('does not launch where there is no launch spot', () => {
    const a = { air: 0, vy: 10, airT: 0 };
    stepAir(a, 0, -0.5, 1 / 60, false);
    expect(a.air).toBe(0);
  });

  it('launches off a lip the ground falls away from fast enough', () => {
    const a = { air: 0, vy: 10, airT: 0 };
    stepAir(a, 0, -0.5, 1 / 60, true);
    expect(a.air).toBeGreaterThan(0);
    expect(a.vy).toBe(10);
  });
});

describe('stepAir: in the air', () => {
  it('lands where the ballistic time says: a 1 m fall from rest takes sqrt(2h/g)', () => {
    const { t, landed } = flightOver({ air: 1, vy: 0, airT: 0 }, 1 / 600);
    expect(t).toBeCloseTo(Math.sqrt((2 * 1) / AIRTIME.CAR_G_MS2), 2);
    expect(landed).toBeCloseTo(AIRTIME.CAR_G_MS2 * t, 1);
  });

  it('gives the same flight time at 30 and 60 fps (within 2 %)', () => {
    const at60 = flightOver({ air: 1.5, vy: 5, airT: 0 }, 1 / 60).t;
    const at30 = flightOver({ air: 1.5, vy: 5, airT: 0 }, 1 / 30).t;
    expect(Math.abs(at30 - at60) / at60).toBeLessThan(0.02);
  });

  it('counts the time in the air', () => {
    const a = { air: 1, vy: 0, airT: 0.2 };
    stepAir(a, 0, 0, 0.05, false);
    expect(a.airT).toBeCloseTo(0.25);
  });
});

describe('landingKind', () => {
  it('feels a soft landing as nothing, a hard one as a jolt, and a very hard one as a crash', () => {
    expect(landingKind(3)).toBe(LandingKind.SOFT);
    expect(landingKind(6)).toBe(LandingKind.JOLT);
    expect(landingKind(10)).toBe(LandingKind.CRASH);
  });
});

it('leaves a car on the ground alone when it is not launching', () => {
  const a = { ...AIR_ON_GROUND };
  expect(stepAir(a, 0, 0, 1 / 60, false)).toBe(0);
  expect(a).toEqual(AIR_ON_GROUND);
});
