import { describe, expect, it } from 'vitest';
import { describeBuildingEdit, describeFurnitureEdit, editsSource } from '#game/builder-changes';

describe('the change list says what each edit does', () => {
  it('names a moved house by where it stood, with east and south signed as the map has them', () => {
    expect(describeBuildingEdit({ op: 'translate', at: [10, 20], dx: 2, dz: -1, note: '' })).toBe(
      'Moved the house at x 10, z 20 2 m east and 1 m north',
    );
  });

  it('says a turn in degrees, and a paint with its colour', () => {
    expect(describeBuildingEdit({ op: 'rotate', at: [1, 2], degrees: 45, note: '' })).toBe(
      'Turned the house at x 1, z 2 by 45°',
    );
    expect(describeBuildingEdit({ op: 'recolour', at: [1, 2], colour: '#c8a060', note: '' })).toBe(
      'Painted the house at x 1, z 2 #c8a060',
    );
  });

  it('names a piece of furniture by its kind, and a move keeps its turn only when it has one', () => {
    const kinds = new Map([['osm:1', 'street-lamp' as const]]);
    expect(describeFurnitureEdit({ op: 'move', id: 'osm:1', x: 3, z: 4, note: '' }, id => kinds.get(id))).toBe(
      'Moved a street lamp to x 3, z 4',
    );
    expect(
      describeFurnitureEdit({ op: 'move', id: 'x', x: 3, z: 4, rotationY: Math.PI / 2, note: '' }, () => undefined),
    ).toBe('Moved a piece to x 3, z 4 and turned it to 90°');
    expect(describeFurnitureEdit({ op: 'remove', id: 'osm:1', note: '' }, id => kinds.get(id))).toBe(
      'Removed a street lamp',
    );
  });
});

describe('the copied lines go above each file’s marker', () => {
  it('lists house and furniture lines under their own headings, ready to paste', () => {
    const text = editsSource(
      [{ op: 'recolour', at: [5, 5], colour: '#ffffff', note: 'paint' }],
      [{ op: 'remove', id: 'osm:1', note: 'gone' }],
    );
    expect(text).toContain("// src/world/edits.ts: paste above BUILDER_MARKER\n  { op: 'recolour', at: [5, 5]");
    expect(text).toContain(
      "// src/world/furniture/overrides.ts: paste above FURNITURE_MARKER\n  { op: 'remove', id: 'osm:1'",
    );
  });
});
