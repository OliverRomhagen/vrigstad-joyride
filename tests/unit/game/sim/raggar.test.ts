import { describe, expect, it } from 'vitest';
import { PART_FITTING_TYPES, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { partsFor } from '#game/sim/car-parts';
import { DECAL_ORDER, DECALS, FRESH_COLOURS, takesDecal, WORKSHOP_PAINTS } from '#game/sim/paint-jobs';
import { fillPoliceEye, newPoliceEyes, stepPoliceEyes } from '#game/sim/police-sight';
import {
  fullPointsFor,
  GLANCE_BASE_M,
  GLANCE_RAGGAR_M,
  glanceRangeM,
  PAINT_POINTS,
  RAGGAR_MAX,
  raggarOf,
  recognitionK,
} from '#game/sim/raggar';
import { newEye, SightPose } from '#game/sim/senses';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { type CarType, specFor } from '#game/sim/vehicle-spec';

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
const stock = { type: 'volvo' as CarType, color: specFor('volvo').cols[0], decal: null, parts: {} };
// the test shelf's loudest option, metallic paint and flames
const FULL = 3 + PAINT_POINTS.METALLIC + PAINT_POINTS.DECAL.flames;

describe('raggarOf', () => {
  it('rates a stock car 0', () => expect(raggarOf(stock, [shelf])).toBe(0));
  it('adds the worn options of every shelf, scaled to 10 at the type’s full points', () => {
    expect(fullPointsFor('volvo', [shelf])).toBe(FULL);
    expect(raggarOf({ ...stock, parts: { rims: 'a' } }, [shelf])).toBeCloseTo((3 / FULL) * 10, 1);
    expect(raggarOf({ ...stock, parts: { rims: 'b' } }, [shelf])).toBe(0);
  });
  it('ignores an option the shelf does not sell', () =>
    expect(raggarOf({ ...stock, parts: { rims: 'zzz' } }, [shelf])).toBe(0));
  it('counts his special paints and decals from one table', () => {
    const plain = WORKSHOP_PAINTS.find(p => !p.metallic)!,
      metal = WORKSHOP_PAINTS.find(p => p.metallic)!;
    const pts = (n: number) => Math.round((n / FULL) * 100) / 10;
    expect(raggarOf({ ...stock, color: plain.paint }, [shelf])).toBe(pts(PAINT_POINTS.WORKSHOP));
    expect(raggarOf({ ...stock, color: metal.paint }, [shelf])).toBe(pts(PAINT_POINTS.METALLIC));
    expect(raggarOf({ ...stock, decal: DECALS.FLAMES }, [shelf])).toBe(pts(PAINT_POINTS.DECAL.flames));
  });
  it('counts a colour he mixes to order as one of his paints, and any colour a car is born in, its type’s or his lot’s, as none', () => {
    const pts = Math.round((PAINT_POINTS.WORKSHOP / FULL) * 100) / 10;
    expect(raggarOf({ ...stock, color: '#336699' }, [shelf])).toBe(pts);
    for (const color of specFor('volvo').cols) expect(raggarOf({ ...stock, color }, [shelf])).toBe(0);
    for (const color of FRESH_COLOURS) expect(raggarOf({ ...stock, color }, [shelf])).toBe(0); // bought off his lot as it was
  });
  it('never passes 10', () => {
    const metal = WORKSHOP_PAINTS.find(p => p.metallic)!;
    const loud = { ...stock, color: metal.paint, decal: DECALS.FLAMES, parts: { rims: 'a' } };
    const many = { ...shelf, options: [{ ...shelf.options[0], raggar: 3 as const }] };
    expect(raggarOf(loud, [many, many, many, many, many, many])).toBe(RAGGAR_MAX);
  });
  it('leaves out a shelf that does not fit the type, in the worn points and the full mark', () => {
    const volvoOnly = { ...shelf, fits: (t: CarType) => t === 'volvo' };
    expect(fullPointsFor('saab', [volvoOnly])).toBe(FULL - 3);
    expect(
      raggarOf({ ...stock, type: 'saab', color: specFor('saab').cols[0], parts: { rims: 'a' } }, [volvoOnly]),
    ).toBe(0);
  });
});

describe('the loudest fit of the real catalogue', () => {
  // every shelf that fits at its loudest option, his metallic paint, and the loudest decal where he paints one
  const loudest = (type: CarType) => {
    const parts: Record<string, string> = {};
    for (const s of partsFor(type)) parts[s.slot] = s.options.reduce((a, b) => (b.raggar > a.raggar ? b : a)).id;
    const decal = takesDecal(type)
      ? DECAL_ORDER.reduce((a, b) => (PAINT_POINTS.DECAL[b] > PAINT_POINTS.DECAL[a] ? b : a))
      : null;
    return { type, color: WORKSHOP_PAINTS.find(p => p.metallic)!.paint, decal, parts };
  };
  it.each([...PART_FITTING_TYPES, 'traktor', 'crosser'] as CarType[])('rates a fully dressed %s 10', type =>
    expect(raggarOf(loudest(type))).toBe(RAGGAR_MAX),
  );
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
      stepPoliceEyes(
        eyes,
        fillPoliceEye(newEye(), { x: 0, z: 0, h: 0 }, 0),
        { x: 0, z: -10, baseY: 0, pose: SightPose.STANDING },
        0,
        1,
        0,
        0.1,
        null,
        () => true,
        raggar,
      );
      return eyes.suspicion;
    };
    expect(fill(10)).toBeCloseTo(fill(0) * recognitionK(10), 5);
    expect(fill(0)).toBeGreaterThan(0);
  });
});
