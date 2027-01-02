import { describe, expect, it } from 'vitest';
import { downShare, isDown, KNOCKDOWN, knockDown, newKnockdown, standUp, stepKnockdown } from '#game/sim/knockdown';

const run = (k: ReturnType<typeof newKnockdown>, p: { x: number; z: number }, s: number, dt = 1 / 60) => {
  for (let t = 0; t < s - 1e-9; t += dt) stepKnockdown(k, p, dt);
};

describe('knockdown', () => {
  it('turns you to face the blow, so you fall away from it', () => {
    const k = newKnockdown(),
      p = { x: 0, z: 0, h: 0 };
    knockDown(k, p, 2, 0); // thrown east
    expect(p.h).toBeCloseTo(-Math.PI / 2); // facing west, where it came from
    knockDown(k, p, 0, -2); // thrown north
    expect(Math.abs(p.h)).toBeCloseTo(Math.PI); // facing south
  });

  it('slides you the whole push while you go over, and no farther', () => {
    const k = newKnockdown(),
      p = { x: 0, z: 0, h: 0 };
    knockDown(k, p, 2.2, 0);
    run(k, p, KNOCKDOWN.FALL_S / 2);
    expect(p.x).toBeGreaterThan(1.1); // easing out: most of it early
    run(k, p, KNOCKDOWN.FALL_S);
    expect(p.x).toBeCloseTo(2.2);
    run(k, p, 1);
    expect(p.x).toBeCloseTo(2.2);
  });

  it('goes over, lies flat, gets up, and lets you go after', () => {
    const k = newKnockdown(),
      p = { x: 0, z: 0, h: 0 };
    expect(isDown(k)).toBe(false);
    expect(downShare(k)).toBe(0);
    knockDown(k, p, 1, 0);
    expect(isDown(k)).toBe(true);
    run(k, p, KNOCKDOWN.FALL_S + 0.1);
    expect(downShare(k)).toBe(1);
    run(k, p, KNOCKDOWN.DOWN_S + KNOCKDOWN.RISE_S / 2 - 0.1);
    expect(downShare(k)).toBeGreaterThan(0);
    expect(downShare(k)).toBeLessThan(1);
    run(k, p, KNOCKDOWN.RISE_S);
    expect(isDown(k)).toBe(false);
    expect(downShare(k)).toBe(0);
  });

  it('stands you up at once when asked', () => {
    const k = newKnockdown();
    knockDown(k, { h: 0 }, 1, 0);
    standUp(k);
    expect(isDown(k)).toBe(false);
  });
});

describe('once you are up', () => {
  it('reads as up when drawn a moment behind a last step that ended a hair past the end', () => {
    const k = newKnockdown(),
      p = { x: 0, z: 0, h: 0 },
      { FALL_S, DOWN_S, RISE_S } = KNOCKDOWN;
    knockDown(k, p, 0, 0);
    k.t = FALL_S + DOWN_S + RISE_S - 1 / 60 + 1e-9; // as a knockdown whole steps long leaves it, give or take rounding
    stepKnockdown(k, p, 1 / 60);
    expect(isDown(k)).toBe(false);
    expect(downShare(k, k.t - 1 / 120)).toBe(0);
  });
});
