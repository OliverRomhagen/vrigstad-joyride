import { describe, expect, it } from 'vitest';
import { MOOSE_PARTS } from '#game/cast/moose';

describe('the moose', () => {
  it('stands on y = 0 with its nose toward +z, as the drafts draw it, and antlers on top', () => {
    let lowest = Infinity,
      frontZ = -Infinity,
      frontY = 0,
      highest = -Infinity;
    for (const [sx, sy, sz, _x, y, z, colour] of MOOSE_PARTS) {
      expect(sx).toBeGreaterThan(0);
      expect(sy).toBeGreaterThan(0);
      expect(sz).toBeGreaterThan(0);
      expect(colour).toMatch(/^#[0-9a-f]{6}$/i);
      lowest = Math.min(lowest, y - sy / 2);
      highest = Math.max(highest, y + sy / 2);
      if (z + sz / 2 > frontZ) {
        frontZ = z + sz / 2;
        frontY = y;
      }
    }
    expect(lowest).toBeCloseTo(0, 6);
    expect(frontY).toBeGreaterThan(1); // the nose is on the head, not on the feet
    expect(highest).toBeGreaterThan(2.1); // antlers above the hump
  });
});
