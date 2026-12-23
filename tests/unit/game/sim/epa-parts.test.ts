import { describe, expect, it } from 'vitest';
import { PART_EFFECTS, PART_SLOTS } from '#game/sim/car-part-types';
import { effectOf, partsFor, shelfFor } from '#game/sim/car-parts';
import { LGF_OPTIONS } from '#game/sim/parts/epa-lgf';
import { LGF_BLINK_HZ, lgfGlow, restingDice, stepDiceSwing } from '#game/sim/parts/epa-motion';
import { accelOf, noMods, topSpeedOf } from '#game/sim/upgrades';
import { specFor, VEHICLE_SPECS } from '#game/sim/vehicle-spec';

const EPA_SLOTS = [PART_SLOTS.LGF, PART_SLOTS.DICE];

describe("the EPA-traktor's own shelves (#466)", () => {
  it('fit the EPA-traktor and no other car', () => {
    for (const type of Object.keys(VEHICLE_SPECS) as (keyof typeof VEHICLE_SPECS)[]) {
      const slots = partsFor(type).map(s => s.slot);
      for (const slot of EPA_SLOTS) expect(slots.includes(slot)).toBe(type === 'epa');
    }
  });

  it('offer the sign big, blinking or off, and dice in three colours', () => {
    expect(shelfFor(PART_SLOTS.LGF)!.options.map(o => [o.id, o.name])).toEqual([
      ['big', 'Extra stor'],
      ['led', 'Blinkande LED'],
      ['off', 'Ta bort'],
    ]);
    expect(shelfFor(PART_SLOTS.DICE)!.options.map(o => o.id)).toEqual(['white', 'pink', 'red']);
  });

  it('has Plåt-Pelle say his own line on taking the sign off, promising no police reaction until there is one (#1828)', () => {
    const off = shelfFor(PART_SLOTS.LGF)!.options.find(o => o.id === LGF_OPTIONS.OFF)!;
    expect(off.done).toBeTruthy();
    expect(`${off.help} ${off.done}`).not.toMatch(/police|polis|snut/i);
  });

  it('never change the top speed, the pull or any other number', () => {
    for (const slot of EPA_SLOTS)
      for (const o of shelfFor(slot)!.options) {
        expect(o.effects).toBeUndefined();
        const car = {
          type: 'epa' as const,
          T: specFor('epa'),
          mods: noMods(),
          limiterOff: false,
          parts: { [slot]: o.id },
        };
        const stock = { ...car, parts: {} };
        expect(topSpeedOf(car)).toBe(topSpeedOf(stock));
        expect(accelOf(car)).toBe(accelOf(stock));
        for (const e of Object.values(PART_EFFECTS)) expect(effectOf(car.parts, e)).toBe(1);
      }
  });
});

describe('the LGF sign blink', () => {
  it('is steady at full for someone who asked for less motion', () => {
    for (const t of [0, 0.123, 0.4, 7.7]) expect(lgfGlow(t, true)).toBe(1);
  });

  it('is lit for half of each blink and dark for the other half, with soft edges', () => {
    const period = 1 / LGF_BLINK_HZ;
    expect(lgfGlow(0.25 * period, false)).toBe(1);
    expect(lgfGlow(0.75 * period, false)).toBe(0);
    expect(lgfGlow(0, false)).toBe(0);
    const edge = lgfGlow(0.04 * period, false);
    expect(edge).toBeGreaterThan(0);
    expect(edge).toBeLessThan(1);
  });

  it('repeats every blink and stays between 0 and 1', () => {
    const period = 1 / LGF_BLINK_HZ;
    for (let t = 0; t < 3; t += 0.037) {
      const g = lgfGlow(t, false);
      expect(g).toBeGreaterThanOrEqual(0);
      expect(g).toBeLessThanOrEqual(1);
      expect(lgfGlow(t + period, false)).toBeCloseTo(g, 6);
    }
  });
});

describe('the fluffy dice swing', () => {
  it('swing back when the car pulls away, forwards when it brakes, and settle', () => {
    const s = restingDice();
    for (let i = 0; i < 20; i++) stepDiceSwing(s, 3, 0, 1 / 60, false);
    expect(s.pitch).toBeLessThan(0);
    const b = restingDice();
    for (let i = 0; i < 20; i++) stepDiceSwing(b, -3, 0, 1 / 60, false);
    expect(b.pitch).toBeGreaterThan(0);
    for (let i = 0; i < 600; i++) stepDiceSwing(s, 0, 0, 1 / 60, false);
    expect(Math.abs(s.pitch)).toBeLessThan(0.01);
  });

  it('swing outward in a turn, and stay within their limit in a crash', () => {
    const s = restingDice();
    for (let i = 0; i < 20; i++) stepDiceSwing(s, 0, 5, 1 / 60, false);
    expect(s.roll).toBeLessThan(0);
    for (let i = 0; i < 60; i++) stepDiceSwing(s, 400, 400, 1 / 60, false);
    expect(Math.abs(s.pitch)).toBeLessThanOrEqual(0.7);
    expect(Math.abs(s.roll)).toBeLessThanOrEqual(0.7);
  });

  it('hang still for reduced motion', () => {
    const s = restingDice();
    for (let i = 0; i < 20; i++) stepDiceSwing(s, 6, 6, 1 / 60, true);
    expect(s).toEqual(restingDice());
  });
});
