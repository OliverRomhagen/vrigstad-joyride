import { describe, expect, it } from 'vitest';
import { checkPatch } from '#game/sim/sounds/check';
import {
  burnout,
  type Sliding,
  squealPitch,
  TyreGround,
  turboCharge,
  turboSpark,
  tyreGround,
  tyreSkid,
  tyres,
} from '#game/sim/sounds/tyres';
import { Surface } from '#world/data';

const car = (more: Partial<Sliding> = {}): Sliding => ({
  speedMs: 0,
  throttle: 0,
  braking: false,
  slipRad: 0,
  wet: false,
  chargeS: 0,
  ...more,
});

describe('tyreSkid', () => {
  it('is silent while the tyres grip: cruising, coasting, standing still', () => {
    expect(tyreSkid(car({ speedMs: 25, throttle: 1 }))).toBe(0);
    expect(tyreSkid(car({ speedMs: 12 }))).toBe(0);
    expect(tyreSkid(car({ throttle: 1 }))).toBe(0); // floored, but not moving yet
  });

  it('squeals under the brake at speed, more the faster, and not on an ordinary stop', () => {
    expect(tyreSkid(car({ braking: true, speedMs: 9 }))).toBe(0); // under 36 km/h
    expect(tyreSkid(car({ braking: true, speedMs: 16 }))).toBeCloseTo(0.2, 6); // halfway from 10 to 22 m/s
    expect(tyreSkid(car({ braking: true, speedMs: 30 }))).toBeCloseTo(0.4, 6);
    expect(tyreSkid(car({ braking: true, speedMs: -30 }))).toBeCloseTo(0.4, 6); // in reverse too
  });

  it('screams in a slide, whichever way the nose points off the line', () => {
    expect(tyreSkid(car({ speedMs: 15, slipRad: 0.11 }))).toBe(0); // a firm ordinary curve, gripping
    expect(tyreSkid(car({ speedMs: 15, slipRad: 0.37 }))).toBeCloseTo(0.5, 6);
    expect(tyreSkid(car({ speedMs: 15, slipRad: -0.9 }))).toBe(1);
    // a drift is held with the brake: the louder of the two is heard
    expect(tyreSkid(car({ speedMs: 15, slipRad: 0.9, braking: true }))).toBe(1);
  });

  it('spins the wheels against the brake in a burnout, harder the more throttle, and only near a standstill', () => {
    expect(tyreSkid(car({ braking: true, throttle: 1 }))).toBe(1);
    expect(tyreSkid(car({ braking: true, throttle: 0.75 }))).toBeCloseTo(0.5, 6);
    expect(tyreSkid(car({ braking: true, throttle: 0.5 }))).toBe(0);
    expect(tyreSkid(car({ braking: true, throttle: 1, speedMs: 2.5 }))).toBeCloseTo(0.5, 6); // still rolling to a stop
    expect(tyreSkid(car({ braking: true, throttle: -1, speedMs: 2 }))).toBe(0); // reverse while rolling is braking
    expect(tyreSkid(car({ throttle: 1, speedMs: 1 }))).toBe(0); // flooring it without the brake only pulls away
    expect(burnout(car({ braking: true, throttle: 1, speedMs: 30 }))).toBe(0);
  });

  it('makes no sound in water', () => {
    expect(tyreSkid(car({ braking: true, speedMs: 30, slipRad: 0.9, wet: true }))).toBe(0);
  });
});

describe('the tyres’ patch', () => {
  it('passes the checker', () => {
    expect(checkPatch(tyres)).toEqual([]);
  });

  it('hears a hard top sing, gravel and sand crunch, and grass swish', () => {
    expect([Surface.ASPHALT, Surface.CONCRETE, Surface.PAVING, Surface.UNKNOWN].map(tyreGround)).toEqual([
      TyreGround.HARD,
      TyreGround.HARD,
      TyreGround.HARD,
      TyreGround.HARD,
    ]);
    expect([Surface.GRAVEL, Surface.UNPAVED].map(tyreGround)).toEqual([TyreGround.GRAVEL, TyreGround.GRAVEL]);
    expect(tyreGround(Surface.GRASS)).toBe(TyreGround.GRASS);
  });

  it('pitches the squeal by the wheels’ speed, moved by the slide’s character and bent down sideways', () => {
    const straight: Sliding = { speedMs: 20, throttle: 0, braking: true, slipRad: 0, wet: false, chargeS: 0 };
    expect(squealPitch(0.5, straight, 0.5)).toBe(0.5);
    expect(squealPitch(0.5, straight, 1)).toBeCloseTo(0.66);
    expect(squealPitch(0.5, straight, 0)).toBeCloseTo(0.34);
    expect(squealPitch(0.5, { ...straight, slipRad: 0.9 }, 0.5)).toBeCloseTo(0.38);
    expect(squealPitch(1, straight, 1)).toBe(1);
    expect(squealPitch(0, { ...straight, slipRad: 0.9 }, 0)).toBe(0);
  });

  it('charges the screech towards the orange spark, and steps it at the blue and the orange', () => {
    expect(turboCharge(car({ chargeS: 1.1 }))).toBeCloseTo(0.5);
    expect(turboCharge(car({ chargeS: 5 }))).toBe(1);
    expect([0.5, 1.5, 2.5].map(chargeS => turboSpark(car({ chargeS })))).toEqual([0, 0.5, 1]);
  });
});
