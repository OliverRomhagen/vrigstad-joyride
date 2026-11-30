import { describe, expect, it } from 'vitest';
import { nearestBuilding } from '../../../src/game/builder';
import type { Building } from '../../../src/world/data';
import { editLine } from '../../../src/world/edits';
import { square } from '../world/fixture';

const at = (x0: number, z0: number): Building => ({ p: square(x0, z0, 10), h: 6, k: 0 });

describe('nearestBuilding', () => {
  it('picks the building whose centre is closest', () => {
    const buildings = [at(0, 0), at(100, 0), at(0, 100)];
    const hit = nearestBuilding(buildings, 96, 3);
    expect(hit?.index).toBe(1);
    expect(hit?.key).toBe('105,5');
  });

  it('returns null with no buildings', () => {
    expect(nearestBuilding([], 0, 0)).toBeNull();
  });
});

describe('editLine', () => {
  it('prints a translate as a line to paste into the edit list', () => {
    expect(editLine({ op: 'translate', at: [5, 5], dx: 2, dz: -1, note: 'plot line' })).toBe(
      "{ op: 'translate', at: [5, 5], dx: 2, dz: -1, note: 'plot line' },",
    );
  });

  it('escapes quotes in a note so the pasted line still parses', () => {
    expect(editLine({ op: 'recolour', at: [5, 5], colour: '#c8a060', note: "Anna's house" })).toBe(
      "{ op: 'recolour', at: [5, 5], colour: '#c8a060', note: 'Anna\\'s house' },",
    );
  });
});
