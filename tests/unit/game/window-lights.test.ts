import { describe, expect, it } from 'vitest';
import { LIT_SHARE, windowRoll } from '#game/window-lights';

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
