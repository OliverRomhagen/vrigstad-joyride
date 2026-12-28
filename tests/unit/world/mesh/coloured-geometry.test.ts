import { describe, expect, it } from 'vitest';
import { colouredGeometry } from '#world/mesh/coloured-geometry';

describe('colouredGeometry', () => {
  it('keeps each corner as given, three numbers to an attribute, with no index', () => {
    const pos = [0, 0, 0, 2, 0, 0, 0, 0, 2];
    const nor = [0, 1, 0, 0, 1, 0, 0, 1, 0];
    const rgb = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const geo = colouredGeometry({ pos, nor, rgb });
    expect(geo.index).toBeNull();
    for (const [name, values] of [
      ['position', pos],
      ['normal', nor],
      ['color', rgb],
    ] as const) {
      const attribute = geo.getAttribute(name);
      expect(attribute.itemSize).toBe(3);
      expect(attribute.count).toBe(3);
      expect(Array.from(attribute.array)).toEqual(values);
    }
  });

  it('works out the bounding sphere, so the mesh can be culled', () => {
    const geo = colouredGeometry({ pos: [0, 0, 0, 2, 0, 0, 0, 0, 2], nor: Array(9).fill(0), rgb: Array(9).fill(1) });
    expect(geo.boundingSphere?.center.toArray()).toEqual([1, 0, 1]);
    expect(geo.boundingSphere?.radius).toBeCloseTo(Math.SQRT2);
  });
});
