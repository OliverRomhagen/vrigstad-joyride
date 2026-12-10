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
    const { buildings } = applyBuildingEdits([house], [{ op: 'rotate', at: [5, 5], degrees: 90, note: 'turn' }]);
    expect(buildings[0].p[0]).toBeCloseTo(10);
    expect(buildings[0].p[1]).toBeCloseTo(0);
    expect(buildings[0].g?.[0]).toBeCloseTo(5);
    expect(buildings[0].g?.[1]).toBeCloseTo(0);
    expect(buildings[0].g?.[3]).toBeCloseTo(10);
  });

  it('four quarter turns are the same house', () => {
    const { buildings } = applyBuildingEdits([house], [{ op: 'rotate', at: [5, 5], degrees: 360, note: 'full' }]);
    for (let i = 0; i < house.p.length; i++) expect(buildings[0].p[i]).toBeCloseTo(house.p[i]);
  });

  it('turns by any angle, not only quarters, and the house keeps its centre', () => {
    const turned = rotateFootprint(square(0, 0, 10), 33.5);
    expect(turned.reduce((s, v, i) => s + (i % 2 === 0 ? v : 0), 0) / 4).toBeCloseTo(5);
    expect(turned.reduce((s, v, i) => s + (i % 2 === 1 ? v : 0), 0) / 4).toBeCloseTo(5);
  });

  it('keeps the centre, so the key still finds the house', () => {
    const turned = rotateFootprint(square(0, 0, 10), 270);
    expect(turned.reduce((s, v, i) => s + (i % 2 === 0 ? v : 0), 0) / 4).toBeCloseTo(5);
  });
});

describe('parseBuildingEdit for the new kinds', () => {
  it('accepts a house and a turn, and refuses sizes and turns out of range', () => {
    expect(parseBuildingEdit({ op: 'add', at: [1, 1], w: 8, d: 10, h: 6, note: '' }).op).toBe('add');
    expect(parseBuildingEdit({ op: 'rotate', at: [1, 1], degrees: 45, note: '' }).op).toBe('rotate');
    expect(() => parseBuildingEdit({ op: 'add', at: [1, 1], w: 1, d: 10, h: 6, note: '' })).toThrow('w and d');
    expect(() => parseBuildingEdit({ op: 'add', at: [1, 1], w: 8, d: 10, h: 99, note: '' })).toThrow('h is');
    expect(() => parseBuildingEdit({ op: 'rotate', at: [1, 1], degrees: 400, note: '' })).toThrow('degrees is');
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
    const turn = (degrees: number): BuildingEdit => ({ op: 'rotate', at: [5, 5], degrees, note: 't' });
    expect(mergePendingEdit([turn(90)], turn(90))[0]).toMatchObject({ degrees: 180 });
    expect(mergePendingEdit([turn(90)], turn(270))).toEqual([]);
  });

  it('adds free turns up the short way round, to the hundredth of a degree', () => {
    const turn = (degrees: number): BuildingEdit => ({ op: 'rotate', at: [5, 5], degrees, note: 't' });
    expect(mergePendingEdit([turn(30)], turn(15))[0]).toMatchObject({ degrees: 45 });
    expect(mergePendingEdit([turn(170)], turn(20))[0]).toMatchObject({ degrees: -170 });
    expect(mergePendingEdit([turn(0.1)], turn(0.2))[0]).toMatchObject({ degrees: 0.3 });
  });

  it('never merges two new houses', () => {
    const shop: BuildingEdit = { op: 'add', at: [30, 30], w: 8, d: 10, h: 6, note: 's' };
    expect(mergePendingEdit([shop], shop)).toHaveLength(2);
  });
});
