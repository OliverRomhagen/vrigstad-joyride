import { describe, expect, it } from 'vitest';
import { alongEdge, insideBounds } from '../../../src/world/bounds';
import type { WorldBounds } from '../../../src/world/data';

// A rectangle that isn't centred on the origin, like the real world.
const B: WorldBounds = [-1100, -1100, 1500, 1100];

describe('alongEdge', () => {
  it('is true for a segment along the east edge', () => {
    expect(alongEdge(B, 1500, -50, 1500, 50, 1)).toBe(true);
  });

  it('is false for a segment along x 1100, which is the old square’s edge', () => {
    expect(alongEdge(B, 1100, -50, 1100, 50, 1)).toBe(false);
  });

  it('is false when only one end is near the edge', () => {
    expect(alongEdge(B, 1500, 0, 1400, 50, 1)).toBe(false);
  });
});

describe('insideBounds', () => {
  it('respects its margin on the east side', () => {
    expect(insideBounds(B, 1495, 0, 10)).toBe(false);
    expect(insideBounds(B, 1490, 0, 10)).toBe(true);
    expect(insideBounds(B, 1200, 0, 10)).toBe(true);
  });
});
