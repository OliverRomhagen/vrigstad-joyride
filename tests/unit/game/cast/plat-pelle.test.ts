import { describe, expect, it } from 'vitest';
import { SKIN } from '#game/appearance-colours';
import { allParts, castParts, SKIN_SHADE } from '#game/cast/body';
import { PLAT_PELLE } from '#game/cast/plat-pelle';

const parts = allParts(castParts(PLAT_PELLE)),
  bottom = (p: (typeof parts)[number]) => p[4] - p[1] / 2,
  top = (p: (typeof parts)[number]) => p[4] + p[1] / 2;

describe('Plåt-Pelle as the cast builds him', () => {
  it('stands on the ground', () => {
    expect(Math.min(...parts.map(bottom))).toBeCloseTo(0, 3);
  });

  it('has no gap from his boots to his cap, seen from any side', () => {
    // the boxes that sit on his middle, along x = 0 or each leg: a gap there shows daylight through him as he turns
    const column = parts.filter(p => Math.abs(p[3]) - p[0] / 2 <= 0.13 && Math.abs(p[5]) - p[2] / 2 <= 0),
      spans = column.map(p => [bottom(p), top(p)] as const).sort((a, b) => a[0] - b[0]);
    let reached = 0;
    for (const [from, to] of spans) {
      expect(from, `a gap above ${reached.toFixed(3)} m`).toBeLessThanOrEqual(reached + 0.001);
      reached = Math.max(reached, to);
    }
    expect(reached).toBeGreaterThan(1.8);
  });

  it('has mitten hands a shade darker than his face', () => {
    const hands = parts.filter(p => p[6] === SKIN_SHADE && Math.abs(p[3]) >= 0.1);
    expect(hands).toHaveLength(2);
    for (const [sx, sy, sz] of hands) expect(Math.max(sx, sy, sz)).toBeLessThanOrEqual(0.12);
    expect(parts.some(p => p[6] === SKIN)).toBe(true); // the face and neck stay skin
  });
});
