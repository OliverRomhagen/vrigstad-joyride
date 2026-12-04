import { describe, expect, it } from 'vitest';
import type { Building } from '../../../src/world/data';
import { withBuildingEdits } from '../../../src/world/edits';
import { makeWorld, square } from './fixture';

const near: Building = { p: square(0, 0, 10), h: 6, k: 0 };
const far: Building = { p: square(45, 45, 10), h: 6, k: 0 };

describe('withBuildingEdits', () => {
  it('returns the same world when there are no edits', () => {
    const data = makeWorld({ b: [near, far] });
    expect(withBuildingEdits(data, []).data).toBe(data);
  });

  it('applies the edits to a copy of the world', () => {
    const data = makeWorld({ b: [near, far] });
    const out = withBuildingEdits(data, [{ op: 'recolour', at: [50, 50], colour: '#fff', note: 'test' }]);
    expect(out.data.b[1].colour).toBe('#fff');
    expect(data.b[1].colour).toBeUndefined();
    expect(out.unmatched).toEqual([]);
  });
});
