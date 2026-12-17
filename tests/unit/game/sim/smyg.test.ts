import { describe, expect, it } from 'vitest';
import { newSmyg, reappear, SMYG, stepSmyg, vanish } from '#game/sim/smyg';

const DT = 1 / 60;

describe("Smyg's invisibility", () => {
  it('vanishes with a full charge, for its time, then shows you again', () => {
    const s = newSmyg();
    expect(vanish(s)).toBe(true);
    expect(s.invisibleS).toBe(SMYG.INVISIBLE_S);
    for (let t = 0; t < SMYG.INVISIBLE_S + DT; t += DT) stepSmyg(s, DT);
    expect(s.invisibleS).toBe(0);
  });

  it('waits for the charge to fill, and fills it only while you are seen', () => {
    const s = newSmyg();
    vanish(s);
    expect(vanish(s)).toBe(false); // already unseen
    stepSmyg(s, SMYG.INVISIBLE_S);
    expect(s.charge).toBe(0); // nothing filled while unseen
    stepSmyg(s, SMYG.RECHARGE_S / 2);
    expect(vanish(s)).toBe(false);
    stepSmyg(s, SMYG.RECHARGE_S / 2);
    expect(vanish(s)).toBe(true);
    expect(s.vanishes).toBe(2);
  });

  it('comes back twice as fast at the top tier', () => {
    const s = newSmyg();
    vanish(s);
    stepSmyg(s, SMYG.INVISIBLE_S, true);
    stepSmyg(s, SMYG.RECHARGE_S * SMYG.QUICK_RECHARGE_K, true);
    expect(vanish(s)).toBe(true);
  });

  it('shows you at once when you get into a car or a house', () => {
    const s = newSmyg();
    vanish(s);
    reappear(s);
    expect(s.invisibleS).toBe(0);
  });
});
