import { describe, expect, it } from 'vitest';
import type { WorldBounds } from '#world/data';
import {
  FURNITURE_MARKER,
  type FurnitureOverride,
  furnitureEditLine,
  insertFurnitureEdits,
  parseFurnitureEdits,
} from '#world/furniture/overrides';

const BOUNDS: WorldBounds = [-1100, -1100, 1500, 1250];

describe('parseFurnitureEdits', () => {
  it('accepts an add from the catalogue, a move with or without a turn, and a remove', () => {
    const edits = parseFurnitureEdits(
      [
        { op: 'add', key: 'bench-1', kind: 'bench', x: 10, z: -4, rotationY: 0, note: 'by the square' },
        { op: 'move', id: 'gen:lamp:torget:3', x: 12, z: -4, rotationY: 1.57, note: 'turned' },
        { op: 'move', id: 'osm:node/123', x: 1, z: 2, note: 'moved' },
        { op: 'remove', id: 'gen:bin:x:1', note: 'in the way' },
      ],
      BOUNDS,
    );
    expect(edits.map(e => e.op)).toEqual(['add', 'move', 'move', 'remove']);
  });

  it('refuses a kind that is not in the catalogue, and a place outside the square', () => {
    expect(() =>
      parseFurnitureEdits([{ op: 'add', key: 'k', kind: 'fence', x: 0, z: 0, rotationY: 0, note: '' }], BOUNDS),
    ).toThrow('kind is in the catalogue');
    expect(() => parseFurnitureEdits([{ op: 'move', id: 'osm:1', x: 5000, z: 0, note: '' }], BOUNDS)).toThrow(
      'inside the world',
    );
    expect(parseFurnitureEdits([{ op: 'move', id: 'osm:1', x: 1400, z: 1200, note: '' }], BOUNDS)).toHaveLength(1);
  });

  it('refuses an id or key that could break the file', () => {
    expect(() => parseFurnitureEdits([{ op: 'remove', id: "x'); evil(); //", note: '' }], BOUNDS)).toThrow(
      'placement id',
    );
  });
});

describe('furnitureEditLine', () => {
  it('prints an add as a line to paste into the override list', () => {
    const edit: FurnitureOverride = {
      op: 'add',
      key: 'bench-1',
      kind: 'bench',
      x: 10,
      z: -4,
      rotationY: 0,
      note: 'by it',
    };
    expect(furnitureEditLine(edit)).toBe(
      "{ op: 'add', key: 'bench-1', kind: 'bench', x: 10, z: -4, rotationY: 0, note: 'by it' },",
    );
  });
});

describe('insertFurnitureEdits', () => {
  it('inserts each edit above the marker, in order', () => {
    const source = `export const FURNITURE_OVERRIDES = [\n  ${FURNITURE_MARKER}\n];\n`;
    const out = insertFurnitureEdits(source, [
      { op: 'remove', id: 'gen:bin:x:1', note: 'a' },
      { op: 'remove', id: 'gen:bin:x:2', note: 'b' },
    ]);
    expect(out.indexOf("id: 'gen:bin:x:1'")).toBeLessThan(out.indexOf("id: 'gen:bin:x:2'"));
    expect(out.indexOf("id: 'gen:bin:x:2'")).toBeLessThan(out.indexOf(FURNITURE_MARKER));
  });

  it('refuses a file without the marker', () => {
    expect(() => insertFurnitureEdits('export const X = [];\n', [{ op: 'remove', id: 'a', note: '' }])).toThrow(
      'no furniture marker',
    );
  });
});
