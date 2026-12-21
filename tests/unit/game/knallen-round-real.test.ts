// Knallen's stops and camp on the real map (data/vrigstad.json): clear of the houses and the water, beside a street,
// with the camp in the woods, and a round that fits the shortest and the longest day.
import { describe, expect, it } from 'vitest';
import { CAMP, DRAGEN_AT_CAMP, KnallenRound, ROUND_STOPS, woodsAt } from '#game/knallen-round';
import { BuildingIndex } from '#world/buildings';
import { LandUse, type WorldData } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { RoadNetwork } from '#world/roads';
import { Water } from '#world/water';
import data from '../../../data/vrigstad.json';

const D = data as unknown as WorldData;
const roads = new RoadNetwork(D, new Heightfield(D));
const buildings = new BuildingIndex(D);
const water = new Water(D, roads);

describe("Knallen's round on the real map", () => {
  it('stops and camps clear of houses and water, within a few steps of a road', () => {
    for (const s of [...Object.values(ROUND_STOPS), CAMP]) {
      expect(buildings.collide({ x: s.x, z: s.z }, 1.5)).toBe(false);
      expect(water.inWater(s.x, s.z)).toBe(false);
      expect(roads.nearestRoad(s.x, s.z).d).toBeLessThan(12);
    }
  });

  it('camps in the woods, with Draugr’s seat in the same woods, where he can walk from', () => {
    const forests = D.l.filter(w => w.k === LandUse.FOREST).map(w => w.p),
      woods = woodsAt(forests, CAMP);
    expect(woods).not.toBeNull();
    expect(woodsAt(forests, DRAGEN_AT_CAMP)).toBe(woods);
    expect(buildings.collide({ ...DRAGEN_AT_CAMP }, 0.35)).toBe(false);
  });

  it('fits at least two stops into midwinter’s day and three into midsummer’s', () => {
    const r = new KnallenRound({ lines: roads.lines, nearestRoad: (x, z, out) => roads.nearestRoad(x, z, out) });
    for (let day = 350; day < 357; day++)
      expect(r.dayOf(2026000 + day, 8.75, 15).stops.length).toBeGreaterThanOrEqual(2);
    for (let day = 170; day < 177; day++) expect(r.dayOf(2026000 + day, 3.75, 22).stops.length).toBe(3);
  });
});
