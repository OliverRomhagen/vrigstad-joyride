import { describe, expect, it } from 'vitest';
import type { Building } from '../../../src/world/data';
import {
  applyBuildingEdits,
  type BuildingEdit,
  editLine,
  footprintRect,
  mergePendingEdit,
  parseBuildingEdit,
  rotateFootprint,
} from '../../../src/world/edits';
import { square } from './fixture';

const house: Building = { p: square(0, 0, 10), h: 6, k: 0, g: [0, 5, 10, 5, 5] };

describe('add', () => {
  it('adds a house centred on its key, and a later edit finds it there', () => {
    const edits: BuildingEdit[] = [
      { op: 'add', at: [30, 30], w: 8, d: 10, h: 6, colour: '#ffffff', note: 'new shop' },
      { op: 'recolour', at: [30, 30], colour: '#000000', note: 'repaint' },
    ];
    const { buildings, unmatched } = applyBuildingEdits([house], edits);
    expect(buildings).toHaveLength(2);
    expect(buildings[1].p).toEqual(footprintRect(30, 30, 8, 10));
    expect(buildings[1].colour).toBe('#000000');
    expect(unmatched).toEqual([]);
  });

  it('refuses to add onto a house that stands there', () => {
    const edit: BuildingEdit = { op: 'add', at: [5, 5], w: 8, d: 8, h: 6, note: 'clash' };
    const { buildings, unmatched } = applyBuildingEdits([house], [edit]);
    expect(buildings).toHaveLength(1);
    expect(unmatched).toEqual([edit]);
  });
});

describe('rotate', () => {
  it('turns the footprint a quarter round its centre, and the roof with it', () => {
    const { buildings } = applyBuildingEdits([house], [{ op: 'rotate', at: [5, 5], turns: 1, note: 'turn' }]);
    expect(buildings[0].p.slice(0, 2)).toEqual([10, 0]);
    expect(buildings[0].g).toEqual([5, 0, 5, 10, 5]);
  });

  it('four quarter turns are the same house', () => {
    const { buildings } = applyBuildingEdits([house], [{ op: 'rotate', at: [5, 5], turns: 4, note: 'full' }]);
    expect(buildings[0].p).toEqual(house.p);
  });

  it('keeps the centre, so the key still finds the house', () => {
    const turned = rotateFootprint(square(0, 0, 10), 3);
    expect(turned.reduce((s, v, i) => s + (i % 2 === 0 ? v : 0), 0) / 4).toBe(5);
  });
});

describe('parseBuildingEdit for the new kinds', () => {
  it('accepts a house and a turn, and refuses sizes and turns out of range', () => {
    expect(parseBuildingEdit({ op: 'add', at: [1, 1], w: 8, d: 10, h: 6, note: '' }).op).toBe('add');
    expect(parseBuildingEdit({ op: 'rotate', at: [1, 1], turns: 2, note: '' }).op).toBe('rotate');
    expect(() => parseBuildingEdit({ op: 'add', at: [1, 1], w: 1, d: 10, h: 6, note: '' })).toThrow('w and d');
    expect(() => parseBuildingEdit({ op: 'add', at: [1, 1], w: 8, d: 10, h: 99, note: '' })).toThrow('h is');
    expect(() => parseBuildingEdit({ op: 'rotate', at: [1, 1], turns: 4, note: '' })).toThrow('turns is');
  });
});

describe('editLine for the new kinds', () => {
  it('prints a house with its colour only when it has one', () => {
    expect(editLine({ op: 'add', at: [30, 30], w: 8, d: 10, h: 6, note: 'shop' })).toBe(
      "{ op: 'add', at: [30, 30], w: 8, d: 10, h: 6, note: 'shop' },",
    );
    expect(editLine({ op: 'add', at: [30, 30], w: 8, d: 10, h: 6, colour: '#c8a060', note: 'shop' })).toContain(
      "colour: '#c8a060'",
    );
  });
});

describe('mergePendingEdit for turns and houses', () => {
  it('adds turns up, and drops a house back where it started', () => {
    const turn = (turns: number): BuildingEdit => ({ op: 'rotate', at: [5, 5], turns, note: 't' });
    expect(mergePendingEdit([turn(1)], turn(1))[0]).toMatchObject({ turns: 2 });
    expect(mergePendingEdit([turn(1)], turn(3))).toEqual([]);
  });

  it('never merges two new houses', () => {
    const shop: BuildingEdit = { op: 'add', at: [30, 30], w: 8, d: 10, h: 6, note: 's' };
    expect(mergePendingEdit([shop], shop)).toHaveLength(2);
  });
});
