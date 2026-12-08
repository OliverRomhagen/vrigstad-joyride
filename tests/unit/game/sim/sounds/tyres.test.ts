import { describe, expect, it } from 'vitest';
import { checkPatch } from '#game/sim/sounds/check';
import { type Sliding, tyreSkid, tyres } from '#game/sim/sounds/tyres';

const car = (more: Partial<Sliding> = {}): Sliding => ({
  speedMs: 0,
  throttle: 0,
  braking: false,
  slipRad: 0,
  wet: false,
  ...more,
});

describe('tyreSkid', () => {
  it('is silent while the tyres grip: cruising, coasting, standing still', () => {
    expect(tyreSkid(car({ speedMs: 25, throttle: 1 }))).toBe(0);
    expect(tyreSkid(car({ speedMs: 12 }))).toBe(0);
    expect(tyreSkid(car({ throttle: 1 }))).toBe(0); // floored, but not moving yet
  });

  it('squeals under the brake at speed, more the faster, and not at walking pace', () => {
    expect(tyreSkid(car({ braking: true, speedMs: 4 }))).toBe(0);
    expect(tyreSkid(car({ braking: true, speedMs: 11 }))).toBeCloseTo(0.3, 6); // halfway from 5 to 17 m/s
    expect(tyreSkid(car({ braking: true, speedMs: 30 }))).toBeCloseTo(0.6, 6);
    expect(tyreSkid(car({ braking: true, speedMs: -30 }))).toBeCloseTo(0.6, 6); // in reverse too
  });

  it('screams in a slide, whichever way the nose points off the line', () => {
    expect(tyreSkid(car({ speedMs: 15, slipRad: 0.03 }))).toBe(0);
    expect(tyreSkid(car({ speedMs: 15, slipRad: 0.33 }))).toBeCloseTo(0.5, 6);
    expect(tyreSkid(car({ speedMs: 15, slipRad: -0.9 }))).toBe(1);
    // a drift is held with the brake: the louder of the two is heard
    expect(tyreSkid(car({ speedMs: 15, slipRad: 0.9, braking: true }))).toBe(1);
  });

  it('spins the wheels when floored from a standstill, fading as the car gathers speed', () => {
    expect(tyreSkid(car({ throttle: 1, speedMs: 1 }))).toBeCloseTo(0.4, 6);
    expect(tyreSkid(car({ throttle: -1, speedMs: 2.5 }))).toBeCloseTo(0.25, 6); // in reverse too
    expect(tyreSkid(car({ throttle: 1, speedMs: 5 }))).toBe(0);
    expect(tyreSkid(car({ throttle: 0.6, speedMs: 1 }))).toBe(0); // pulling away gently
  });

  it('makes no sound in water', () => {
    expect(tyreSkid(car({ braking: true, speedMs: 30, slipRad: 0.9, wet: true }))).toBe(0);
  });
});

describe('the tyres’ patch', () => {
  it('passes the checker', () => {
    expect(checkPatch(tyres)).toEqual([]);
  });
});
