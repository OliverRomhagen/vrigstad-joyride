import { describe, expect, it } from 'vitest';
import { type GaitMix, gaitMix } from '#game/render/four-legged-gait';

const SPEEDS = { trotFromMs: 1, gallopFromMs: 2.5, blendMs: 0.2 };

describe('a four-legged gait mix', () => {
  it('gives shares between 0 and 1 that add up to 1 at every speed', () => {
    const out: GaitMix = { walk: 0, trot: 0, gallop: 0 };
    for (let ms = 0; ms <= 6; ms += 0.05) {
      const { walk, trot, gallop } = gaitMix(SPEEDS, ms, out);
      for (const share of [walk, trot, gallop]) {
        expect(share).toBeGreaterThanOrEqual(0);
        expect(share).toBeLessThanOrEqual(1);
      }
      expect(walk + trot + gallop).toBeCloseTo(1, 10);
    }
  });

  it('walks, trots and gallops wholly away from the blends', () => {
    const out: GaitMix = { walk: 0, trot: 0, gallop: 0 };
    expect({ ...gaitMix(SPEEDS, 0.5, out) }).toEqual({ walk: 1, trot: 0, gallop: 0 });
    expect({ ...gaitMix(SPEEDS, 1.8, out) }).toEqual({ walk: 0, trot: 1, gallop: 0 });
    expect({ ...gaitMix(SPEEDS, 4, out) }).toEqual({ walk: 0, trot: 0, gallop: 1 });
  });

  it('fills the object it is given rather than making one', () => {
    const out: GaitMix = { walk: 0, trot: 0, gallop: 0 };
    expect(gaitMix(SPEEDS, 1, out)).toBe(out);
  });
});
