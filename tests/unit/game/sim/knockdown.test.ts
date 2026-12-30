import { describe, expect, it } from 'vitest';
import {
  downShare,
  flipShare,
  isDown,
  KNOCKDOWN,
  knockDown,
  newKnockdown,
  standUp,
  stepKnockdown,
} from '#game/sim/knockdown';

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

describe('a backflip', () => {
  it('keeps you down through the flip, never lying, and up on your feet after', () => {
    const k = newKnockdown(),
      p = { x: 0, z: 0, h: 0 };
    knockDown(k, p, 0, 0, { flipS: 0.8 });
    k.t = 0.4;
    expect(isDown(k)).toBe(true);
    expect(downShare(k)).toBe(0);
    expect(flipShare(k)).toBeCloseTo(0.5);
    k.t = 0.8;
    expect(isDown(k)).toBe(false);
    expect(flipShare(k)).toBeNull();
  });

  it('slides you the whole way back over the flip, not the fall', () => {
    const k = newKnockdown(),
      p = { x: 0, z: 0, h: 0 };
    knockDown(k, p, 1, 0, { flipS: 0.8 });
    run(k, p, KNOCKDOWN.FALL_S);
    expect(p.x).toBeLessThan(0.95);
    run(k, p, 0.8 - KNOCKDOWN.FALL_S);
    expect(p.x).toBeCloseTo(1, 5);
  });

  it('is a fall again on the next blow', () => {
    const k = newKnockdown(),
      p = { h: 0 };
    knockDown(k, p, 0, 0, { flipS: 0.8 });
    knockDown(k, p, 0, 0);
    expect(flipShare(k)).toBeNull();
    k.t = KNOCKDOWN.FALL_S + 0.1;
    expect(downShare(k)).toBe(1);
  });
});

describe('once you are up', () => {
  it('reads as up when drawn a moment behind the last step, after a fall or a flip (whole steps long)', () => {
    for (const flipS of [undefined, 0.8]) {
      const k = newKnockdown(),
        p = { x: 0, z: 0, h: 0 };
      knockDown(k, p, 0, 0, { flipS });
      while (isDown(k)) stepKnockdown(k, p, 1 / 60);
      expect(downShare(k, k.t - 1 / 120)).toBe(0);
      expect(flipShare(k, k.t - 1 / 120)).toBeNull();
    }
  });
});
