import { expect, it } from 'vitest';
import { BuildingFamily } from '#world/building-families';
import { LandUse, RoadClass, type WorldData } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { HouseStyle, houseStyles } from '#world/house-styles';
import { RoadNetwork } from '#world/roads';
import { centred, makeWorld } from './fixture';

it("a house's style comes from its family, its size and where it stands, the same every time", () => {
  const data = makeWorld({
    bounds: centred(3000),
    labels: [{ t: 'Torget', x: 0, z: 0, k: 'p' }] as unknown as WorldData['labels'],
    l: [{ k: LandUse.RESIDENTIAL, p: [300, -500, 1300, -500, 1300, 500, 300, 500] }],
    r: [{ c: RoadClass.STREET, n: 'A', p: [-200, 0, 200, 0], i: 1 }],
  });
  const styleOf = houseStyles(data, new RoadNetwork(data, new Heightfield(data)), [BuildingFamily.FARMHOUSE]);
  const at = (x: number, z: number, area = 100, index = 1) => styleOf({ centre: { x, z }, area }, index);
  expect(at(10, 10, 100, 0)).toBe(HouseStyle.RURAL); // a farmhouse, wherever it stands
  expect(at(10, 10)).toBe(HouseStyle.CENTRE);
  expect(at(10, 60)).not.toBe(HouseStyle.CENTRE); // by Torget, but not on a street
  expect(at(600, 0, 1000)).toBe(HouseStyle.SUBURBAN); // a block of flats
  // fewer old villas the further from Torget
  const traditional = (x0: number) => {
    const spots = Array.from({ length: 400 }, (_, i) => at(x0 + (i % 20) * 9, -400 + Math.floor(i / 20) * 21));
    expect(new Set(spots)).toEqual(new Set([HouseStyle.TRADITIONAL, HouseStyle.SUBURBAN]));
    return spots.filter(s => s === HouseStyle.TRADITIONAL).length / 400;
  };
  expect(traditional(310)).toBeGreaterThan(traditional(1050) + 0.2);
  expect(at(700, 33)).toBe(at(700, 33));
});
