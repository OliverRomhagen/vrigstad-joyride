import { describe, expect, it } from 'vitest';
import { CLOAK, newCloak, reappear, stepCloak, vanish } from '#game/sim/cloak';

const DT = 1 / 60;

describe("The cloak's invisibility", () => {
  it('vanishes with a full charge, for its time, then shows you again', () => {
    const s = newCloak();
    expect(vanish(s)).toBe(true);
    expect(s.invisibleS).toBe(CLOAK.INVISIBLE_S);
    for (let t = 0; t < CLOAK.INVISIBLE_S + DT; t += DT) stepCloak(s, DT);
    expect(s.invisibleS).toBe(0);
  });

  it('waits for the charge to fill, and fills it only while you are seen', () => {
    const s = newCloak();
    vanish(s);
    expect(vanish(s)).toBe(false); // already unseen
    stepCloak(s, CLOAK.INVISIBLE_S);
    expect(s.charge).toBe(0); // nothing filled while unseen
    stepCloak(s, CLOAK.RECHARGE_S / 2);
    expect(vanish(s)).toBe(false);
    stepCloak(s, CLOAK.RECHARGE_S / 2);
    expect(vanish(s)).toBe(true);
    expect(s.vanishes).toBe(2);
  });

  it('comes back twice as fast at the top tier', () => {
    const s = newCloak();
    vanish(s);
    stepCloak(s, CLOAK.INVISIBLE_S, true);
    stepCloak(s, CLOAK.RECHARGE_S * CLOAK.QUICK_RECHARGE_K, true);
    expect(vanish(s)).toBe(true);
  });

  it('shows you at once when you get into a car or a house', () => {
    const s = newCloak();
    vanish(s);
    reappear(s);
    expect(s.invisibleS).toBe(0);
  });
});
