import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import { LandUse, RoadClass, WaterwayKind, type WorldData } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { RoadNetwork } from '#world/roads';
import {
  placeVegetation,
  TEMPLATES,
  TreeArchetype,
  VegetationCheck,
  VegetationContext,
  type VegetationInput,
  VegetationKind,
  VegetationPriority,
} from '#world/vegetation';
import { Water } from '#world/water';
import { makeValley, square } from './fixture';

// Torget's label at (-60, -120): no road draws it, so it is the fallback circle round the label. A river runs along
// z = 0, a street crosses it at x = 120, a grass area lies at the south-west, a house and a garden at the north-east.
const RIVER = { k: WaterwayKind.RIVER, p: [-200, 0, 200, 0] };
const CROSSING_ROAD = { c: RoadClass.STREET, n: 'Bron', p: [120, -200, 120, 200] };
const SIDE_ROAD = { c: RoadClass.STREET, n: 'Gatan', p: [120, -150, -180, -150] };
const GRASS = square(-170, 60, 80);
const GARDEN = square(40, -110, 50);
const HOUSE = square(55, -95, 12);

function setUp(overrides: Partial<WorldData> = {}, extra: Partial<VegetationInput> = {}) {
  const data = makeValley({
    ww: [RIVER],
    r: [CROSSING_ROAD, SIDE_ROAD],
    l: [
      { k: LandUse.GRASS, p: GRASS },
      { k: LandUse.RESIDENTIAL, p: GARDEN },
    ],
    b: [{ p: HOUSE, h: 4, k: 0 } as WorldData['b'][number]],
    labels: [{ t: 'Torget', x: -60, z: -120, k: 'p' }],
    ...overrides,
  });
  const heightfield = new Heightfield(data);
  const roads = new RoadNetwork(data, heightfield);
  const buildings = new BuildingIndex(data);
  const water = new Water(data, roads);
  const input: VegetationInput = { data, roads, buildings, heightfield, water, trees: [], ...extra };
  return { input, water, layout: placeVegetation(input) };
}

const edgeDistance = (x: number, ax: number, az: number, bx: number, bz: number, z: number) => {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
  return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
};

describe('placeVegetation', () => {
  const { input, water, layout } = setUp();
  const { placements } = layout;
  const of = (context: string) => placements.filter(p => p.context === context);
  const trees = placements.filter(p => p.kind === VegetationKind.TREE);

  it('stands a big tree where one is placed by hand, whatever the checks say, and keeps the rest off it', () => {
    const { placements: withOne } = setUp({ bt: [120, -150] }).layout; // in a crossroads, where none grows by itself
    const set = withOne.find(p => p.id === 'set:town-green:120,-150');
    expect(set).toMatchObject({
      x: 120,
      z: -150,
      archetype: TreeArchetype.BROAD,
      priority: VegetationPriority.LANDMARK,
    });
    const others = withOne.filter(p => p !== set && p.kind === VegetationKind.TREE);
    for (const p of others) expect(Math.hypot(p.x - 120, p.z + 150)).toBeGreaterThan(5);
  });

  it('stands the trees set by hand with their own crowns, kept at any quality, and grows nothing where it is kept clear', () => {
    const clear = (x: number, z: number) => Math.hypot(x + 170, z - 60) < 60;
    const { placements: set } = setUp(
      {},
      { planted: [{ x: -150, z: 80, archetype: TreeArchetype.LIGHT }], clear },
    ).layout;
    const birch = set.find(p => p.id === 'set:open-grass:-150,80');
    expect(birch).toMatchObject({ archetype: TreeArchetype.LIGHT, priority: VegetationPriority.LANDMARK });
    expect(set.filter(p => p !== birch && clear(p.x, p.z))).toEqual([]);
    expect(of(VegetationContext.OPEN_GRASS).some(p => clear(p.x, p.z))).toBe(true); // without it, the grass grows trees there
  });

  it('is the same every time and whatever order the data comes in', () => {
    expect(placeVegetation(input)).toEqual(layout);
    const reversed = setUp({ l: input.data.l.slice().reverse(), r: input.data.r.slice().reverse() });
    expect(reversed.layout.placements).toEqual(placements);
    expect(placements.map(p => p.id)).toEqual(placements.map(p => p.id).sort());
  });

  it('plants trees and shrubs on both banks, in zones away from the water, never in it', () => {
    const river = of(VegetationContext.RIVERSIDE);
    expect(river.filter(p => p.z < 0).length).toBeGreaterThan(10);
    expect(river.filter(p => p.z > 0).length).toBeGreaterThan(10);
    const half = water.bodies.courses[0].half[0];
    for (const p of river) {
      expect(water.inWater(p.x, p.z)).toBe(false);
      const fromWater = Math.abs(p.z) - half;
      expect(fromWater).toBeGreaterThan(p.kind === VegetationKind.TREE ? 3 : 1);
      expect(fromWater).toBeLessThan(25 + 6);
      // the young trees stand on the near bank, the mature ones behind it
      if (p.priority === VegetationPriority.LANDMARK) expect(fromWater).toBeGreaterThan(7);
    }
  });

  it('leaves view gaps along each bank', () => {
    for (const side of [-1, 1]) {
      const xs = of(VegetationContext.RIVERSIDE)
        .filter(p => Math.sign(p.z) === side)
        .map(p => p.x)
        .sort((a, b) => a - b);
      const widest = Math.max(...xs.slice(1).map((x, i) => x - xs[i]));
      expect(widest).toBeGreaterThan(10);
    }
  });

  it('keeps trunks off the carriageway, out of junctions and clear of the bridge', () => {
    for (const p of trees) {
      expect(Math.abs(p.x - 120) - 5.5 / 2).toBeGreaterThanOrEqual(3);
      expect(edgeDistance(p.x, 120, -150, -180, -150, p.z) - 5.5 / 2).toBeGreaterThanOrEqual(3);
      expect(Math.hypot(p.x - 120, p.z + 150)).toBeGreaterThanOrEqual(10);
      expect(Math.hypot(p.x - 120, p.z)).toBeGreaterThanOrEqual(12);
    }
    expect(layout.rejected[VegetationCheck.ROAD]).toBeGreaterThan(0);
  });

  it('puts town trees round Torget, outside the square, the gardens and the water', () => {
    const town = of(VegetationContext.TOWN_GREEN);
    expect(town.filter(p => p.kind === VegetationKind.TREE).length).toBeGreaterThan(5);
    for (const p of town) {
      expect(Math.hypot(p.x + 60, p.z + 120)).toBeGreaterThan(35);
      expect(Math.abs(p.z)).toBeGreaterThan(25);
      expect(p.x > 40 && p.x < 90 && p.z > -110 && p.z < -60).toBe(false);
    }
  });

  it('plants a grass area only along its edge', () => {
    const grass = of(VegetationContext.OPEN_GRASS);
    expect(grass.length).toBeGreaterThan(4);
    for (const p of grass) {
      const inset = Math.min(p.x + 170, -90 - p.x, p.z - 60, 140 - p.z);
      expect(inset).toBeGreaterThan(2);
      expect(inset).toBeLessThan(6);
    }
  });

  it('grows no grass-area tree on a pitch inside it', () => {
    const onPitch = (p: { x: number; z: number }) => p.x > -180 && p.x < -150 && p.z > 75 && p.z < 125;
    expect(of(VegetationContext.OPEN_GRASS).some(onPitch)).toBe(true); // without the pitch, trees stand there
    const pitch = { k: LandUse.PITCH, p: [-180, 75, -150, 75, -150, 125, -180, 125] };
    const { layout: played } = setUp({ l: [...input.data.l, pitch] });
    const grass = played.placements.filter(p => p.context === VegetationContext.OPEN_GRASS);
    expect(grass.length).toBeGreaterThan(0);
    expect(grass.some(onPitch)).toBe(false);
  });

  it('keeps clear of the trees and furniture already there', () => {
    const t = trees[0];
    const { layout: moved } = setUp({}, { trees: [t.x, t.z, 1], furniture: [{ x: trees[1].x, z: trees[1].z }] });
    expect(moved.placements.some(p => p.id === t.id)).toBe(false);
    expect(moved.placements.some(p => p.id === trees[1].id)).toBe(false);
    expect(moved.rejected[VegetationCheck.TREE]).toBeGreaterThan(0);
    expect(moved.rejected[VegetationCheck.FURNITURE]).toBeGreaterThan(0);
  });

  it('gives trees an archetype and a template, and shrubs neither a crown nor a lean', () => {
    const kinds = new Set(trees.map(p => p.archetype));
    expect(kinds).toEqual(new Set(Object.values(TreeArchetype)));
    for (const p of placements) {
      expect(p.template).toBeGreaterThanOrEqual(0);
      expect(p.template).toBeLessThan(TEMPLATES);
      if (p.kind === VegetationKind.SHRUBS)
        expect([p.archetype, p.lean, p.priority]).toEqual([null, 0, VegetationPriority.SHRUBS]);
    }
  });

  it('grows nothing on a pavement or a car park, and keeps a town shrub off the square with its tree', () => {
    // the streetscape paves the whole north-west quarter
    const paved = { surfaceAt: (x: number, z: number) => (x < 0 && z < 0 ? 0.2 : null) };
    const { layout: onStreet } = setUp({}, { street: paved });
    expect(onStreet.rejected[VegetationCheck.PAVED]).toBeGreaterThan(0);
    for (const p of onStreet.placements) expect(p.x < 0 && p.z < 0).toBe(false);
    for (const p of of(VegetationContext.TOWN_GREEN).filter(s => s.kind === VegetationKind.SHRUBS))
      expect(Math.hypot(p.x + 60, p.z + 120)).toBeGreaterThan(35);
  });

  it("grows nothing on Hagabanan's track or within the margin of it", () => {
    // the track fills the north-east quarter
    const band = (x: number, z: number) => x > 0 && z > 0;
    const track = { onTrack: (x: number, z: number) => band(x, z) };
    const { layout: besideTrack } = setUp({}, { track });
    expect(besideTrack.rejected[VegetationCheck.TRACK]).toBeGreaterThan(0);
    for (const p of besideTrack.placements) expect(band(p.x, p.z)).toBe(false);
  });

  it('keeps new crowns apart', () => {
    for (const a of trees)
      for (const b of trees)
        if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.8 * 2.5 * 0.85 * 2 - 1e-9);
  });
});
