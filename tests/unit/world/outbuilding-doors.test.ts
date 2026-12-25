import { describe, expect, it } from 'vitest';
import { BuildingFamily, buildingFamilies } from '#world/building-families';
import { forEachBuilding } from '#world/buildings';
import { type Building, BuildingKind, LandUse, type Road, RoadClass, type WorldData } from '#world/data';
import { footprintRect } from '#world/edits';
import { Heightfield } from '#world/heightfield';
import { type OutbuildingDoor, outbuildingDoors } from '#world/outbuilding-doors';
import { RoadNetwork } from '#world/roads';
import { centred, makeWorld } from './fixture';

/** a building w (east) × d (south) m with its middle at (x, z) */
const building = (x: number, z: number, w: number, d: number, h = 5.5): Building => ({
  p: footprintRect(x, z, w, d),
  h,
  k: BuildingKind.OTHER,
});
const area = (k: LandUse, x: number, z: number, side: number) => ({ k, p: footprintRect(x, z, side, side) });
const TORGET = { t: 'Torget', x: -900, z: 0, k: 'p' } as WorldData['labels'][number];
/** a street along z = 0 */
const STREET: Road = { c: RoadClass.STREET, n: 'A', p: [-200, 0, 200, 0], i: 1 };

const world = (b: Building[], l: WorldData['l'] = [], r: Road[] = [STREET]) =>
  makeWorld({ bounds: centred(2000), b, l, r, labels: [TORGET] });

function doorsOf(data: WorldData, index: number): OutbuildingDoor[] | null {
  const field = new Heightfield(data);
  const at = outbuildingDoors(data, new RoadNetwork(data, field));
  let doors: OutbuildingDoor[] | null = null;
  forEachBuilding(
    data,
    field,
    (shape, i) => {
      doors = at(shape, i, 0.5);
    },
    [index],
  );
  return doors;
}

describe('buildingFamilies', () => {
  const homes = area(LandUse.RESIDENTIAL, 0, 0, 200);
  it('takes a small building by a bigger one for an outbuilding, and a lone one that size for a house', () => {
    const b = [building(0, 20, 12, 10), building(15, 20, 6, 8), building(80, 20, 6, 8)];
    expect(buildingFamilies(world(b, [homes]))).toEqual([
      BuildingFamily.HOUSE,
      BuildingFamily.OUTBUILDING,
      BuildingFamily.HOUSE,
    ]);
  });
  it('takes a farm for one farmhouse, its barns and its sheds, and the same buildings among homes for houses', () => {
    const b = [building(0, 20, 14, 10), building(30, 20, 30, 12), building(0, 50, 7, 10)];
    expect(buildingFamilies(world(b))).toEqual([
      BuildingFamily.FARMHOUSE,
      BuildingFamily.BARN,
      BuildingFamily.OUTBUILDING,
    ]);
    expect(new Set(buildingFamilies(world(b, [homes])))).toEqual(new Set([BuildingFamily.HOUSE]));
  });
  it('takes a building on industrial land for industrial, and one with a shop in it elsewhere for a house', () => {
    const b = [building(0, 20, 30, 20), building(300, 20, 30, 20)];
    const data = world(b, [area(LandUse.INDUSTRIAL, 0, 20, 100)]);
    expect(buildingFamilies(data)).toEqual([BuildingFamily.INDUSTRIAL, BuildingFamily.BARN]);
    const poi = [0, 1].map(i => ({ b: i }) as NonNullable<WorldData['poi']>[number]);
    expect(buildingFamilies({ ...data, poi })).toEqual([BuildingFamily.INDUSTRIAL, BuildingFamily.HOUSE]);
  });
  it('counts every building as far from Torget in a world without its label (#2328)', () => {
    const data = world([building(0, 20, 14, 10)]);
    expect(buildingFamilies({ ...data, labels: [{ ...TORGET, x: 0 }] })).toEqual([BuildingFamily.HOUSE]); // near it
    expect(buildingFamilies({ ...data, labels: [] })).toEqual([BuildingFamily.FARMHOUSE]);
  });
  it('leaves landmarks alone', () => {
    expect(buildingFamilies(world([{ ...building(0, 20, 4, 4), k: BuildingKind.CHURCH }]))).toEqual([
      BuildingFamily.HOUSE,
    ]);
  });
});

describe('outbuildingDoors', () => {
  it('gives a garage by a street a garage door in the middle of the wall that faces it', () => {
    const [door, ...rest] = doorsOf(world([building(0, 20, 4, 6, 2.8)]), 0)!; // north wall at z = 17
    expect(rest).toEqual([]);
    expect(door).toMatchObject({ kind: 'garage', widthM: 2.4, heightM: 2.1 });
    expect([door.x, door.z, door.nz]).toEqual([0, 17, -1]);
  });
  it('gives a hut too shallow for a car a shed door, towards the house beside it', () => {
    const [door] = doorsOf(world([building(0, 20, 5, 3.5, 2.8), building(20, 20, 12, 12)]), 0)!;
    expect(door).toMatchObject({ kind: 'shed', widthM: 0.9, heightM: 1.9, x: 2.5, nx: 1 });
    expect(Math.abs(door.z - 20)).toBeLessThan(3.5 / 2 - 0.45);
  });
  it('gives a barn double doors, smaller under a low roof, and none under one too low', () => {
    const barn = (h: number) => doorsOf(world([building(0, 30, 24, 12, h)]), 0)!;
    expect(barn(6)[0]).toMatchObject({ kind: 'barn', widthM: 3.2, heightM: 3 });
    expect(barn(3)[0].heightM).toBeCloseTo(3 - 0.12 - 0.25);
    expect(barn(2.5)).toEqual([]);
  });
  it('gives a workshop a loading door for each 25 m of wall, and a door for people clear beside one', () => {
    const yard = [area(LandUse.INDUSTRIAL, 0, 40, 160)];
    for (const [w, loading] of [
      [12, 1],
      [60, 2],
    ]) {
      const doors = doorsOf(world([building(0, 30, w, 20, 6)], yard), 0)!;
      expect(doors.map(d => d.kind)).toEqual([...new Array(loading).fill('loading'), 'personnel']);
      const sorted = [...doors].sort((a, b) => a.x - b.x);
      for (const d of sorted) expect(Math.abs(d.x) + d.widthM / 2).toBeLessThan(w / 2 - 0.3); // off the corners
      for (let i = 1; i < sorted.length; i++)
        expect(sorted[i].x - sorted[i - 1].x).toBeGreaterThan((sorted[i].widthM + sorted[i - 1].widthM) / 2 + 0.8);
    }
  });
  it('never opens a door into a building right in front of it', () => {
    const hut = building(0, 20, 5, 5, 2.8); // its north wall at z = 17.5
    expect(doorsOf(world([hut, building(20, 12, 5, 10)]), 0)![0].nz).toBe(-1);
    expect(doorsOf(world([hut, building(0, 12, 5, 10)]), 0)).toEqual([]); // to z = 17, 0.5 m in front of it
  });
  it('leaves a house, and a building the builder added, to its front door', () => {
    const data = world([building(0, 20, 12, 10)], [area(LandUse.RESIDENTIAL, 0, 0, 200)]);
    expect(doorsOf(data, 0)).toBeNull();
    const at = outbuildingDoors(data, new RoadNetwork(data, new Heightfield(data)));
    forEachBuilding({ b: [building(0, 20, 4, 6, 2.8)] }, new Heightfield(data), shape => {
      expect(at(shape, 1)).toBeNull();
    });
  });
});
