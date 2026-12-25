import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind, LandUse, ROAD_WIDTH_M, type Road, RoadClass, type WorldData } from '#world/data';
import { type FieldBoundaryInputs, fieldBoundaries } from '#world/field-boundaries';
import { Heightfield } from '#world/heightfield';
import { BoundaryKind, type BoundaryRun, lineLength } from '#world/plot-boundaries';
import { pointInPolygon } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import { centred, makeWorld, square } from './fixture';

// 200 m square fields in a 4 km world, 300 m apart, so each rolls its own kinds
const FIELD = 200;
const fields = (n: number) =>
  Array.from({ length: n * n }, (_, i) => square(-1800 + 300 * (i % n), -1800 + 300 * Math.floor(i / n), FIELD));
// one field whose south side rolls a line rather than being left open
const SOUTH = 204;
const FIELD_A = square(0, SOUTH - FIELD, FIELD);
const layout = (world: Partial<WorldData>, extra: Partial<FieldBoundaryInputs> = {}) => {
  const data = makeWorld({ bounds: centred(4000), ...world });
  return fieldBoundaries({
    data,
    roads: new RoadNetwork(data, new Heightfield(data)),
    buildings: new BuildingIndex(data),
    ...extra,
  });
};
const farmland = (outlines: number[][]) => outlines.map(p => ({ k: LandUse.FARMLAND, p }));
const points = (runs: readonly BoundaryRun[]) =>
  runs.flatMap(r => Array.from({ length: r.p.length / 2 }, (_, i) => ({ x: r.p[2 * i], z: r.p[2 * i + 1] })));
const total = (runs: readonly BoundaryRun[], kind: BoundaryKind) =>
  runs.filter(r => r.kind === kind).reduce((m, r) => m + lineLength(r.p), 0);

describe('fieldBoundaries (#305)', () => {
  it('lines most sides of the fields, mostly with stone walls, each side one kind all along', () => {
    const outlines = fields(12),
      runs = layout({ l: farmland(outlines) });
    const [walls, fences] = [total(runs, BoundaryKind.FIELD_WALL), total(runs, BoundaryKind.ROUNDPOLE)];
    const edgeM = outlines.length * 4 * FIELD;
    expect((walls + fences) / edgeM).toBeGreaterThan(0.8);
    expect((walls + fences) / edgeM).toBeLessThan(0.95);
    expect(walls).toBeGreaterThan(2.5 * fences);
    expect(fences).toBeGreaterThan(0);
    for (const r of runs) expect(lineLength(r.p)).toBeCloseTo(FIELD, 6);
  });

  it('stands on the field’s side of its edge, whichever way the outline winds', () => {
    const outline = fields(1)[0],
      reversed: number[] = [];
    for (let i = outline.length - 2; i >= 0; i -= 2) reversed.push(outline[i], outline[i + 1]);
    for (const p of [outline, reversed])
      for (const r of layout({ l: farmland([p]) })) {
        const [ax, az, bx, bz] = r.p,
          m = Math.hypot(bx - ax, bz - az);
        const [x, z] = [(ax + bx) / 2 - ((bz - az) / m) * r.inward, (az + bz) / 2 + ((bx - ax) / m) * r.inward];
        expect(pointInPolygon(p, x, z)).toBe(true);
      }
  });

  it('gives the same lines whatever the order of the data, and none round a sliver, a lawn or the world’s edge', () => {
    const l = farmland(fields(3)),
      byKey = (runs: BoundaryRun[]) => runs.sort((a, b) => (a.key < b.key ? -1 : 1));
    expect(byKey(layout({ l: [...l].reverse() }))).toEqual(byKey(layout({ l })));
    // side by side, so each pair shares an edge that only one of the two gets a line on
    const touching = farmland(Array.from({ length: 6 }, (_, i) => square(FIELD * i, 0, FIELD)));
    expect(byKey(layout({ l: [...touching].reverse() }))).toEqual(byKey(layout({ l: touching })));
    expect(layout({ l: farmland([square(0, 0, 50)]) })).toEqual([]);
    expect(layout({ l: [{ k: LandUse.GRASS, p: square(0, 0, 200) }] })).toEqual([]);
    // the world's edge cuts these fields along x = -2000
    const cut = layout({ l: farmland(Array.from({ length: 10 }, (_, i) => square(-2000, -1900 + 300 * i, FIELD))) });
    expect(cut.length).toBeGreaterThan(0);
    expect(points(cut).every(p => p.x > -2000 + 2)).toBe(true);
  });

  it('opens where a track crosses, and steps in from a road along the edge', () => {
    const l = farmland([FIELD_A]);
    const all = layout({ l });
    const south = (runs: BoundaryRun[]) => points(runs).filter(p => p.z > SOUTH - 15 && p.x > 30 && p.x < 170);
    expect(south(all).length).toBeGreaterThan(20);
    const track: Road = { c: RoadClass.TRACK, n: '', p: [100, 100, 100, 300], i: 1 },
      atTrack = south(layout({ l, r: [track] }));
    const half = ROAD_WIDTH_M[RoadClass.TRACK] / 2;
    expect(atTrack.every(p => Math.abs(p.x - 100) >= half + 1.2 && p.z === SOUTH)).toBe(true);
    expect(atTrack.some(p => Math.abs(p.x - 100) < half + 1.2 + 2.6)).toBe(true); // no wider than it must
    const along: Road = { c: RoadClass.STREET, n: 'Fältvägen', p: [-100, SOUTH, 300, SOUTH], i: 2 },
      besideRoad = south(layout({ l, r: [along] }));
    expect(besideRoad.length).toBe(south(all).length);
    const gap = ROAD_WIDTH_M[RoadClass.STREET] / 2 + 3.8;
    for (const p of besideRoad) {
      expect(SOUTH - p.z).toBeGreaterThanOrEqual(gap - 1e-9);
      expect(SOUTH - p.z).toBeLessThan(gap + 0.5);
    }
  });

  it('keeps off buildings, plots and their boundaries, water, what stands there, and woodland', () => {
    const l = farmland([FIELD_A]),
      near = (runs: BoundaryRun[]) => points(runs).filter(p => p.z === SOUTH && Math.abs(p.x - 100) < 9);
    expect(near(layout({ l })).length).toBeGreaterThan(5);
    const spot = [90, 190, 110, 190, 110, 210, 90, 210];
    expect(near(layout({ l, b: [{ p: spot, h: 4, k: BuildingKind.OTHER }] }))).toEqual([]);
    expect(near(layout({ l }, { plots: [{ outline: spot }] }))).toEqual([]);
    expect(near(layout({ l }, { runs: [{ p: [90, SOUTH, 110, SOUTH] }] }))).toEqual([]);
    expect(near(layout({ l }, { inWater: x => Math.abs(x - 100) < 10 }))).toEqual([]);
    expect(near(layout({ l }, { standing: [{ x: 100, z: SOUTH, r: 9 }] }))).toEqual([]);
    expect(near(layout({ l: [...l, { k: LandUse.FOREST, p: [80, 150, 120, 150, 120, 250, 80, 250] }] }))).toEqual([]);
  });
});
