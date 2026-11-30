import { describe, expect, it } from 'vitest';
import { BUILDER_MARKER, insertBuildingEdit, parseBuildingEdit } from '../../../src/world/edits';

describe('parseBuildingEdit', () => {
  it('accepts a recolour and a translate', () => {
    expect(parseBuildingEdit({ op: 'recolour', at: [5, 5], colour: '#c8a060', note: 'survey' })).toEqual({
      op: 'recolour',
      at: [5, 5],
      colour: '#c8a060',
      note: 'survey',
    });
    expect(parseBuildingEdit({ op: 'translate', at: [5, 5], dx: 2, dz: -1, note: 'plot' }).op).toBe('translate');
  });

  it('refuses what would not be a valid edit, with the reason', () => {
    expect(() => parseBuildingEdit({ op: 'delete', at: [5, 5], note: '' })).toThrow(
      'op is recolour, translate, rotate or add',
    );
    expect(() => parseBuildingEdit({ op: 'recolour', at: [5, 5], colour: 'red', note: '' })).toThrow('#rrggbb');
    expect(() => parseBuildingEdit({ op: 'translate', at: [5, 5], dx: 900, dz: 0, note: '' })).toThrow('at most 500 m');
    expect(() => parseBuildingEdit({ op: 'translate', at: ['5', 5], dx: 0, dz: 0, note: '' })).toThrow('at is [x, z]');
    expect(() => parseBuildingEdit({ op: 'recolour', at: [5, 5], colour: '#000000', note: 'x'.repeat(201) })).toThrow(
      'note',
    );
    expect(() => parseBuildingEdit(null)).toThrow('an edit is an object');
  });
});

describe('insertBuildingEdit', () => {
  const source = `export const BUILDING_EDITS = [\n  // one old edit\n  ${BUILDER_MARKER}\n];\n`;

  it('inserts the line above the marker, in the list', () => {
    const out = insertBuildingEdit(source, { op: 'recolour', at: [5, 5], colour: '#c8a060', note: 'survey' });
    expect(out).toContain(`  { op: 'recolour', at: [5, 5], colour: '#c8a060', note: 'survey' },\n  ${BUILDER_MARKER}`);
    expect(out.startsWith('export const BUILDING_EDITS = [\n  // one old edit\n')).toBe(true);
  });

  it('refuses a file without the marker, rather than writing somewhere else', () => {
    expect(() =>
      insertBuildingEdit('export const x = [];\n', { op: 'recolour', at: [0, 0], colour: '#000000', note: '' }),
    ).toThrow('no builder marker');
  });
});
