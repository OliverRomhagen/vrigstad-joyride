import { describe, expect, it } from 'vitest';
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { DECALS, WORKSHOP_PAINTS } from '#game/sim/paint-jobs';
import { newPoliceEyes, stepPoliceEyes } from '#game/sim/police-sight';
import {
  GLANCE_BASE_M,
  GLANCE_RAGGAR_M,
  glanceRangeM,
  PAINT_POINTS,
  RAGGAR_FULL_POINTS,
  RAGGAR_MAX,
  raggarOf,
  recognitionK,
} from '#game/sim/raggar';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

const shelf: PartShelf = {
  slot: PART_SLOTS.RIMS,
  label: 'Test',
  tab: PART_TABS.PAINT,
  view: SHOWROOM_VIEWS.WHEEL,
  pelle: '',
  stock: { name: 'a', help: '' },
  options: [
    { id: 'a', name: 'A', help: '', kr: 1, raggar: 3 },
    { id: 'b', name: 'B', help: '', kr: 1, raggar: 0 },
  ],
  fits: () => true,
};
const stock = { color: '#336699', decal: null, parts: {} };

describe('raggarOf', () => {
  it('rates a stock car 0', () => expect(raggarOf(stock, [shelf])).toBe(0));
  it('adds the worn options of every shelf, scaled to 10 at RAGGAR_FULL_POINTS', () => {
    expect(raggarOf({ ...stock, parts: { rims: 'a' } }, [shelf])).toBeCloseTo((3 / RAGGAR_FULL_POINTS) * 10, 1);
    expect(raggarOf({ ...stock, parts: { rims: 'b' } }, [shelf])).toBe(0);
  });
  it('ignores an option the shelf does not sell', () =>
    expect(raggarOf({ ...stock, parts: { rims: 'zzz' } }, [shelf])).toBe(0));
  it('counts his special paints and decals from one table', () => {
    const plain = WORKSHOP_PAINTS.find(p => !p.metallic)!,
      metal = WORKSHOP_PAINTS.find(p => p.metallic)!;
    const pts = (n: number) => Math.round((n / RAGGAR_FULL_POINTS) * 100) / 10;
    expect(raggarOf({ ...stock, color: plain.paint }, [])).toBe(pts(PAINT_POINTS.WORKSHOP));
    expect(raggarOf({ ...stock, color: metal.paint }, [])).toBe(pts(PAINT_POINTS.METALLIC));
    expect(raggarOf({ ...stock, decal: DECALS.FLAMES }, [])).toBe(pts(PAINT_POINTS.DECAL.flames));
  });
  it('never passes 10', () => {
    const metal = WORKSHOP_PAINTS.find(p => p.metallic)!;
    const loud = { color: metal.paint, decal: DECALS.FLAMES, parts: { rims: 'a' } };
    const many = { ...shelf, options: [{ ...shelf.options[0], raggar: 3 as const }] };
    expect(raggarOf(loud, [many, many, many, many, many, many])).toBe(RAGGAR_MAX);
  });
});

describe('what a high rating does', () => {
  it('draws a pedestrian’s glance from further off', () => {
    expect(glanceRangeM(0)).toBe(GLANCE_BASE_M);
    expect(glanceRangeM(10)).toBe(GLANCE_BASE_M + GLANCE_RAGGAR_M);
    expect(glanceRangeM(5)).toBeGreaterThan(glanceRangeM(2));
    expect(glanceRangeM(99)).toBe(glanceRangeM(10));
  });
  it('makes the police recognise the car faster, and changes nothing at 0', () => {
    expect(recognitionK(0)).toBe(1);
    expect(recognitionK(10)).toBeGreaterThan(1.3);
    const fill = (raggar: number) => {
      const eyes = newPoliceEyes();
      stepPoliceEyes(eyes, { x: 0, z: 0, h: 0 }, { x: 0, z: -10 }, 0, 1, 0, 0.1, null, () => true, raggar);
      return eyes.suspicion;
    };
    expect(fill(10)).toBeCloseTo(fill(0) * recognitionK(10), 5);
    expect(fill(0)).toBeGreaterThan(0);
  });
});
