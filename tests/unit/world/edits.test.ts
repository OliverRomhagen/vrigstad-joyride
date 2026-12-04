import { describe, expect, it } from 'vitest';
import type { Building } from '../../../src/world/data';
import { applyBuildingEdits, buildingKey } from '../../../src/world/edits';
import { square } from './fixture';

// two 10 m houses: one centred at (5, 5), one at (50, 50)
const near: Building = { p: square(0, 0, 10), h: 6, k: 0, g: [0, 5, 10, 5, 5] };
const far: Building = { p: square(45, 45, 10), h: 6, k: 0 };

describe('buildingKey', () => {
  it('is the corner mean, rounded to half a metre', () => {
    expect(buildingKey(square(0, 0, 10))).toBe('5,5');
    expect(buildingKey([0.1, 0.1, 10.2, 0.1, 10.2, 10.1, 0.1, 10.1])).toBe('5,5');
  });
});

describe('applyBuildingEdits', () => {
  it('recolours the building at its key and leaves the others alone', () => {
    const { buildings, unmatched } = applyBuildingEdits(
      [near, far],
      [{ op: 'recolour', at: [5, 5], colour: '#c8a060', note: 'survey 2026' }],
    );
    expect(buildings[0].colour).toBe('#c8a060');
    expect(buildings[1].colour).toBeUndefined();
    expect(unmatched).toEqual([]);
  });

  it('moves the footprint and the roof ridge by the offset', () => {
    const { buildings } = applyBuildingEdits(
      [near, far],
      [{ op: 'translate', at: [5, 5], dx: 3, dz: -2, note: 'moved to the plot line' }],
    );
    expect(buildings[0].p.slice(0, 4)).toEqual([3, -2, 13, -2]);
    expect(buildings[0].g).toEqual([3, 3, 13, 3, 5]);
  });

  it('finds a building by its base key after an earlier edit moved it', () => {
    const { buildings, unmatched } = applyBuildingEdits(
      [near, far],
      [
        { op: 'translate', at: [5, 5], dx: 100, dz: 0, note: 'moved away' },
        { op: 'recolour', at: [5, 5], colour: '#fff', note: 'and painted' },
      ],
    );
    expect(buildings[0].colour).toBe('#fff');
    expect(buildings[0].p[0]).toBe(100);
    expect(unmatched).toEqual([]);
  });

  it('returns edits that match no building, and does not change the input', () => {
    const edit = { op: 'recolour' as const, at: [999, 999] as const, colour: '#000', note: 'stale' };
    const input = [near, far];
    const { buildings, unmatched } = applyBuildingEdits(input, [edit]);
    expect(unmatched).toEqual([edit]);
    expect(buildings).toEqual(input);
    expect(input[0].colour).toBeUndefined();
  });

  it("lists each building's key by index: the base keys, then the added houses' in the order they were added", () => {
    const { buildings, keys } = applyBuildingEdits(
      [near, far],
      [
        { op: 'add', at: [80, 20], w: 8, d: 6, h: 5, note: 'new house' },
        { op: 'translate', at: [5, 5], dx: 100, dz: 0, note: 'moved away' },
        { op: 'add', at: [-30, 10.5], w: 8, d: 6, h: 5, note: 'another' },
      ],
    );
    expect(keys).toEqual(['5,5', '50,50', '80,20', '-30,10.5']);
    expect(keys).toHaveLength(buildings.length);
  });

  it('throws when two buildings share a key', () => {
    expect(() => applyBuildingEdits([near, { ...near }], [])).toThrow(/share the edit key 5,5/);
  });
});
