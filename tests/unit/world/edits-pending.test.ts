import { describe, expect, it } from 'vitest';
import type { BuildingEdit } from '../../../src/world/edits';
import { BUILDER_MARKER, insertBuildingEdits, mergePendingEdit, parseBuildingEdits } from '../../../src/world/edits';

const move = (dx: number, dz: number, at: [number, number] = [5, 5]): BuildingEdit => ({
  op: 'translate',
  at,
  dx,
  dz,
  note: 'drag',
});
const paint = (colour: string, at: [number, number] = [5, 5]): BuildingEdit => ({
  op: 'recolour',
  at,
  colour,
  note: 'paint',
});

describe('mergePendingEdit', () => {
  it('adds a first edit to the list', () => {
    expect(mergePendingEdit([], move(1, 0))).toEqual([move(1, 0)]);
  });

  it('adds a second move of the same house to its offset', () => {
    expect(mergePendingEdit([move(1, 0)], move(0.5, -2))).toEqual([{ ...move(1.5, -2) }]);
  });

  it('keeps the latest colour for a house', () => {
    expect(mergePendingEdit([paint('#111111')], paint('#222222'))).toEqual([paint('#222222')]);
  });

  it('drops a move that comes back to zero, so the save holds only the net change', () => {
    expect(mergePendingEdit([move(2, 0)], move(-2, 0))).toEqual([]);
  });

  it('keeps edits of other houses apart', () => {
    const out = mergePendingEdit([move(1, 0, [5, 5])], move(1, 0, [9, 9]));
    expect(out).toHaveLength(2);
  });
});

describe('parseBuildingEdits', () => {
  it('accepts a list of edits and refuses anything else', () => {
    expect(parseBuildingEdits([move(1, 0)])).toHaveLength(1);
    expect(() => parseBuildingEdits({ op: 'translate' })).toThrow('send a list of edits');
    expect(() => parseBuildingEdits([{ op: 'nope', at: [1, 1], note: '' }])).toThrow(
      'op is recolour, translate, rotate or add',
    );
  });

  it('refuses a save with too many edits', () => {
    expect(() => parseBuildingEdits(Array.from({ length: 201 }, () => move(1, 0)))).toThrow('at most 200');
  });
});

describe('insertBuildingEdits', () => {
  it('inserts every edit above the marker, in order', () => {
    const source = `export const X = [\n  ${BUILDER_MARKER}\n];\n`;
    const out = insertBuildingEdits(source, [move(1, 0), paint('#000000')]);
    const first = out.indexOf("op: 'translate'");
    const second = out.indexOf("op: 'recolour'");
    expect(first).toBeGreaterThan(0);
    expect(second).toBeGreaterThan(first);
    expect(out.indexOf(BUILDER_MARKER)).toBeGreaterThan(second);
  });
});
