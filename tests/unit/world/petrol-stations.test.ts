import { describe, expect, it } from 'vitest';
import { PoiKind, PoiMatch, RoadClass, type WorldData } from '#world/data';
import { Heightfield } from '#world/heightfield';
import {
  CANOPY,
  ISLAND,
  planPetrolStations,
  pumpSpot,
  stationSpot,
  withForecourts,
  withShopsCut,
} from '#world/petrol-stations';
import { outlineDistance } from '#world/plots';
import { pointInPolygon } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import { planSigns } from '#world/signage';
import raw from '../../../data/vrigstad.json';
import { makeWorld } from './fixture';

// a 6 x 6 m shop at the origin, and a main road 20 m west of it, running north to south
const shop = { p: [-3, -3, 3, -3, 3, 3, -3, 3], h: 4, k: 0 as const };
const road = { c: RoadClass.PRIMARY, n: 'Storgatan', p: [-20, -60, -20, 60] };
const fuel = { i: 7, k: PoiKind.FUEL, s: 'fuel', x: 0, z: 0, b: 0, m: PoiMatch.INSIDE, n: 'Riktiga Kedjan' };
const world = (over: Partial<WorldData> = {}) => makeWorld({ b: [shop], r: [road], poi: [fuel], ...over });

describe('planPetrolStations', () => {
  it('puts the canopy on free ground beside the shop, along the road, and paves out to it', () => {
    const [s] = planPetrolStations(world());
    expect(Math.abs(s.uz)).toBeCloseTo(1); // along the road
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const x = s.x + s.ux * u * s.halfU - s.uz * v * s.halfV,
        z = s.z + s.uz * u * s.halfU + s.ux * v * s.halfV;
      expect(outlineDistance(shop.p, x, z)).toBeGreaterThan(1);
      expect(x + 20).toBeGreaterThan(4.5 + 0.8); // the road is 9 m wide
    }
    const xs = s.forecourt.filter((_, i) => i % 2 === 0);
    if (s.x < 0) expect(Math.min(...xs)).toBeCloseTo(-15.5 - 0.4, 0);
    expect(s.name).not.toBe('Riktiga Kedjan');
  });

  it('keeps the price sign off the road and the forecourt', () => {
    const [s] = planPetrolStations(world());
    expect(s.sign).not.toBeNull();
    const { x, z } = s.sign!;
    expect(Math.abs(x + 20)).toBeGreaterThan(4.5 + 1);
    expect(pointInPolygon(s.forecourt, x, z)).toBe(false);
  });

  it('builds none where there is no room, nor for a shop it is not sure of', () => {
    const ring = [-40, -40, 40, -40, 40, 40, -40, 40];
    expect(planPetrolStations(world({ b: [{ ...shop, p: ring }] }))).toEqual([]);
    expect(planPetrolStations(world({ poi: [{ ...fuel, m: PoiMatch.NEAREST }] }))).toEqual([]);
  });

  it('adds the forecourts to the car parks, and leaves the world it was given alone', () => {
    const data = world(),
      { data: with1, stations } = withForecourts(data);
    expect(with1.pa?.at(-1)).toMatchObject({ forecourt: true, p: stations[0].forecourt });
    expect(data.pa ?? []).toEqual([]);
  });
});

describe("the village's stations", () => {
  const data = withShopsCut(raw as unknown as WorldData),
    stations = planPetrolStations(data);

  it('stand clear of every building, with a car at a pump and one arriving clear of the pumps', () => {
    expect(stations).toHaveLength(2);
    for (const s of stations) {
      const spots = [pumpSpot(s), stationSpot(s)];
      for (const { x, z } of spots) {
        for (const { p } of s.solids) expect(outlineDistance(p, x, z)).toBeGreaterThan(1.2);
        for (const b of data.b) expect(outlineDistance(b.p, x, z)).toBeGreaterThan(1.2);
      }
      for (const { p } of s.solids)
        for (let i = 0; i < p.length; i += 2)
          for (const b of data.b) expect(outlineDistance(b.p, p[i], p[i + 1])).toBeGreaterThan(1);
      // each lane under the canopy takes a car
      s.islands.slice(1).forEach((v, k) => {
        expect(v - s.islands[k] - 2 * ISLAND.halfV).toBeGreaterThan(2.8);
      });
    }
  });

  it("has the Jönköpingsvägen station's roof where its mapped building ended, which is now only the shop", () => {
    const [{ x, z }] = stations;
    expect(raw.b.filter(b => pointInPolygon(b.p, x, z))).toHaveLength(1);
    expect(data.b.filter(b => pointInPolygon(b.p, x, z))).toHaveLength(0);
  });

  it('have the one on Jönköpingsvägen first, for `go macken` and the free EPA, in whatever order the map lists them (#2333)', () => {
    const reversed = planPetrolStations({ ...data, poi: [...data.poi!].reverse() });
    expect(reversed.map(s => [s.x, s.z])).toEqual(stations.map(s => [s.x, s.z]));
    expect(stations[0]).toMatchObject({ x: -158, z: -38.7 });
  });

  it('have the signs on their shops below the canopy, whose edge would hide them', () => {
    const heightfield = new Heightfield(data),
      signs = planSigns(data, heightfield, new RoadNetwork(data, heightfield));
    for (const s of stations) {
      const under = heightfield.heightAt(s.x, s.z) + CANOPY.underM,
        own = signs.filter(q => q.building === data.poi![s.poi].b);
      expect(own.length).toBeGreaterThan(0);
      for (const { y, h } of own) expect(y + h / 2).toBeLessThan(under);
    }
  });
});
