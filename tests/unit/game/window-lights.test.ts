import { describe, expect, it } from 'vitest';
import { bedtimeOf, LIT_SHARE, onShareAt, windowRoll } from '#game/window-lights';

describe('windowRoll', () => {
  it('is the same for the same window, in 0 to 1, and lights about LIT_SHARE of many', () => {
    expect(windowRoll(1, 2, 3)).toBe(windowRoll(1, 2, 3));
    let lit = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) {
      const roll = windowRoll(i * 7.3, i * -3.1, i % 12);
      expect(roll).toBeGreaterThanOrEqual(0);
      expect(roll).toBeLessThan(1);
      if (roll < LIT_SHARE) lit++;
    }
    expect(lit / n).toBeGreaterThan(LIT_SHARE - 0.05);
    expect(lit / n).toBeLessThan(LIT_SHARE + 0.05);
  });
});

describe('onShareAt', () => {
  it('has every lit window on in the evening, fewer as the night goes on, and all again in the morning', () => {
    expect([15.5, 18, 21].map(onShareAt)).toEqual([1, 1, 1]);
    expect(onShareAt(23.25)).toBeCloseTo(0.5, 6); // halfway from 22:30 (0.7) to midnight (0.3)
    expect(onShareAt(0)).toBeCloseTo(0.3, 6);
    expect(onShareAt(24)).toBeCloseTo(0.3, 6);
    expect(onShareAt(2)).toBeCloseTo(0.1, 6);
    expect(onShareAt(5.75)).toBeCloseTo(0.4, 6);
    expect([7.5, 8, 12].map(onShareAt)).toEqual([1, 1, 1]);
  });

  it('never jumps from one minute to the next', () => {
    for (let min = 0; min < 24 * 60; min++)
      expect(Math.abs(onShareAt((min + 1) / 60) - onShareAt(min / 60))).toBeLessThan(0.01);
  });
});

describe('bedtimeOf', () => {
  it('spreads the lit windows evenly over the night', () => {
    const early: number[] = [];
    for (let i = 0; i < 4000; i++) {
      const roll = windowRoll(i * 7.3, i * -3.1, i % 12);
      if (roll < LIT_SHARE) early.push(bedtimeOf(roll));
    }
    for (const share of [0.1, 0.3, 0.7])
      expect(Math.abs(early.filter(b => b < share).length / early.length - share)).toBeLessThan(0.05);
  });
});
