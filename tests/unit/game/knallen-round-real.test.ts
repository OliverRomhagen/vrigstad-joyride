// Knallen's stops and camp on the real map (data/vrigstad.json): clear of the houses and the water, beside a street,
// with the camp in the woods, and a round that fits the shortest and the longest day.
import { describe, expect, it } from 'vitest';
import {
  CAMP,
  DRAGEN_AT_CAMP,
  DraugrStalker,
  FIRE_AT_CAMP,
  KNALLEN_AT_CAMP,
  KnallenRound,
  LANTERN_SAFE_M,
  ROUND_STOPS,
  woodsAt,
} from '#game/knallen-round';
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
const forests = D.l.filter(w => w.k === LandUse.FOREST).map(w => w.p);
const woodsNear = (x: number, z: number, r: number) =>
  Array.from({ length: 24 }, (_, a) => (a * Math.PI) / 12).some(a =>
    [0, r / 2, r].some(d => woodsAt(forests, { x: x + Math.sin(a) * d, z: z - Math.cos(a) * d }) !== null),
  );

describe("Knallen's round on the real map", () => {
  it('stops and camps clear of houses and water, within a few steps of a road', () => {
    for (const s of [...Object.values(ROUND_STOPS), CAMP]) {
      expect(buildings.collide({ x: s.x, z: s.z }, 1.5)).toBe(false);
      expect(water.inWater(s.x, s.z)).toBe(false);
      expect(roads.nearestRoad(s.x, s.z).d).toBeLessThan(12);
    }
  });

  it('stops where the houses meet the woods, out of the middle of the village', () => {
    for (const s of Object.values(ROUND_STOPS)) {
      expect(woodsNear(s.x, s.z, 200)).toBe(true);
      expect(Math.hypot(s.x + 4, s.z - 35)).toBeGreaterThan(300); // Torget's
    }
  });

  it('walks the woods and round the village, hardly ever through its middle', () => {
    const r = new KnallenRound({ lines: roads.lines, woods: forests });
    let walked = 0,
      inMiddle = 0,
      inWoods = 0;
    for (let day = 340; day < 360; day++)
      for (const p of r.dayOf(2026000 + day, 8.75, 15).pieces)
        if (p.walk)
          for (let i = 1; i < p.walk.pts.length; i++) {
            const [ax, az] = p.walk.pts[i - 1],
              [bx, bz] = p.walk.pts[i],
              l = Math.hypot(bx - ax, bz - az),
              mx = (ax + bx) / 2,
              mz = (az + bz) / 2;
            walked += l;
            if (Math.hypot(mx + 4, mz - 35) < 200) inMiddle += l;
            if (woodsAt(forests, { x: mx, z: mz })) inWoods += l;
          }
    expect(inMiddle / walked).toBeLessThan(0.05);
    expect(inWoods / walked).toBeGreaterThan(0.15);
  });

  it('camps in the woods, with Draugr’s seat in the same woods, where he can walk from', () => {
    const woods = woodsAt(forests, CAMP);
    expect(woods).not.toBeNull();
    expect(woodsAt(forests, DRAGEN_AT_CAMP)).toBe(woods);
    // the seats and the fire clear of the trunks, in the same woods
    for (const at of [KNALLEN_AT_CAMP, DRAGEN_AT_CAMP, FIRE_AT_CAMP]) {
      expect(buildings.collide({ ...at }, 0.4)).toBe(false);
      expect(woodsAt(forests, at)).toBe(woods);
    }
  });

  it('fits at least two stops into midwinter’s day and three into midsummer’s', () => {
    const r = new KnallenRound({ lines: roads.lines, woods: forests });
    for (let day = 350; day < 357; day++)
      expect(r.dayOf(2026000 + day, 8.75, 15).stops.length).toBeGreaterThanOrEqual(2);
    for (let day = 170; day < 177; day++) expect(r.dayOf(2026000 + day, 3.75, 22).stops.length).toBe(3);
  });

  it('gets Draugr out of the lantern’s light past the trees round the camp, and on the move all night', () => {
    const woods = woodsAt(forests, CAMP) ?? [],
      s = new DraugrStalker({ woods, collide: (o, r) => buildings.collide(o, r) }),
      byKnallen = { x: CAMP.x + 1.5, z: CAMP.z + 1 },
      dt = 1 / 60;
    let out = -1,
      moving = 0;
    for (let i = 0; i < 60 * 600; i++) {
      s.update(22, 8.75, 15, byKnallen, dt);
      const d = s.draugr;
      if (out < 0 && Math.hypot(d.x - CAMP.x, d.z - CAMP.z) >= LANTERN_SAFE_M) out = i * dt;
      if (d.speed > 0) moving++;
    }
    expect(out).toBeGreaterThanOrEqual(0);
    expect(out).toBeLessThan(30);
    expect(moving * dt).toBeGreaterThan(60); // a minute of ten on his feet: sidling round you, watching, creeping
  });
});
