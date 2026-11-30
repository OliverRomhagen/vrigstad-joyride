import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { insertBuildingEdit } from '../../../src/world/edits';

// The save writes into the real file, so the test runs on it: an edit lands inside the list, never in the comment or
// the constant that names the marker.
const path = fileURLToPath(new URL('../../../src/world/edits.ts', import.meta.url));

describe('insertBuildingEdit on the real edits.ts', () => {
  it('puts the line inside BUILDING_EDITS, below its opening bracket and above the closing one', () => {
    const out = insertBuildingEdit(readFileSync(path, 'utf8'), {
      op: 'recolour',
      at: [1, 2],
      colour: '#000000',
      note: 'test',
    });
    const open = out.indexOf('export const BUILDING_EDITS');
    const line = out.indexOf("{ op: 'recolour', at: [1, 2]");
    const close = out.indexOf('];', open);
    expect(line).toBeGreaterThan(open);
    expect(line).toBeLessThan(close);
  });
});
