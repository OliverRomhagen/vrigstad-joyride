// Knallen's stops and camp on the real map (data/vrigstad.json): the stops clear of the houses and the water, beside a
// street, the camp deep in the woods out of sight of every home, and a round on the paths that keeps them walking.
import { describe, expect, it } from 'vitest';
import {
  BREAK_CAMP_H,
  CAMP,
  DRAGEN_AT_CAMP,
  DraugrStalker,
  EARLIEST_START_H,
  FIRE_AT_CAMP,
  KNALLEN_AT_CAMP,
  KnallenActivity,
  KnallenRound,
  LANTERN_SAFE_M,
  makeRoundPose,
  ROUND_STOPS,
  woodsAt,
} from '#game/knallen-round';
import { BuildingIndex } from '#world/buildings';
import { LandUse, ROAD_WIDTH_M, RoadClass, type WorldData } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { polygonArea, segmentDistance } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import { Water } from '#world/water';
import data from '../../../data/vrigstad.json';

const D = data as unknown as WorldData;
const heightfield = new Heightfield(D);
const roads = new RoadNetwork(D, heightfield);
const buildings = new BuildingIndex(D);
const water = new Water(D, roads);
const forests = D.l.filter(w => w.k === LandUse.FOREST).map(w => w.p);
// the crowd's walking line where a street has no pavement (main.ts, walkOffset): the tests have no streetscape
const SHOULDER_M = 0.8;
const walkOffset = (ri: number) => ROAD_WIDTH_M[roads.lines[ri].c] / 2 + SHOULDER_M;
// where Dragen can stand as he wanders about a stop, as the lab has it (knallen-lab.ts): off the carriageway, out of the
// water, clear of the walls
const canStand = (x: number, z: number) => {
  const near = roads.nearestRoad(x, z);
  if (near.ri >= 0 && roads.lines[near.ri].c <= RoadClass.SERVICE && near.d < 0.3) return false;
  return !water.inWater(x, z) && !buildings.collide({ x, z }, 0.35);
};
const round = () => new KnallenRound({ lines: roads.lines, woods: forests, walkOffset, canStand });
// the nearest edge of a flat [x, z, …] outline to (x, z) (m)
const edgeDist = (p: readonly number[], x: number, z: number) => {
  let d = Infinity;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    d = Math.min(d, segmentDistance(x, z, p[i], p[i + 1], p[j], p[j + 1]));
  }
  return d;
};
// what a camp needs, where a luffare may pitch one under allemansrätten, which sets no distance: out of sight and earshot
const CAMP_IN_WOODS_M = 30, // this far inside the trees, which hide its fire (m),
  CAMP_WOODS_MIN_HA = 4, // in woods at least this big, which are all Draugr has to roam (ha),
  CAMP_HOUSE_MIN_M = 150, // this far from every building (m),
  CAMP_STREET_MIN_M = 60, // and from every street and bigger road (m),
  CAMP_PATH_MAX_M = 15, // but this near a path or a track, so the walk there keeps to one to its last steps (m),
  CAMP_LEVEL_M = 0.5, // on ground no steeper than this across 6 m (m),
  CAMP_STOP_MAX_M = 700; // and this near a stop of the round (m)
const woodsNear = (x: number, z: number, r: number) =>
  Array.from({ length: 24 }, (_, a) => (a * Math.PI) / 12).some(a =>
    [0, r / 2, r].some(d => woodsAt(forests, { x: x + Math.sin(a) * d, z: z - Math.cos(a) * d }) !== null),
  );

describe("Knallen's round on the real map", () => {
  it('stops clear of houses and water, within a few steps of a road', () => {
    for (const s of Object.values(ROUND_STOPS)) {
      expect(buildings.collide({ x: s.x, z: s.z }, 1.5)).toBe(false);
      expect(water.inWater(s.x, s.z)).toBe(false);
      expect(roads.nearestRoad(s.x, s.z).d).toBeLessThan(12);
    }
  });

  it('keeps Dragen clear of houses, water and the carriageway as he wanders about a stop', () => {
    const r = round(),
      pose = makeRoundPose();
    for (let d = 0; d < 40; d++) {
      const day = r.dayOf(2026000 + d * 9, 3.75 + (d % 5), 22 - (d % 7));
      for (const p of day.pieces)
        if (p.activity === KnallenActivity.STOP)
          for (let h = p.fromH; h < p.toH; h += 2 / 3600) {
            const { x, z } = r.poseAt(day, h, pose).dragen,
              near = roads.nearestRoad(x, z);
            expect(buildings.collide({ x, z }, 0.3)).toBe(false);
            expect(water.inWater(x, z)).toBe(false);
            // off the carriageway (the distance is from its edge); a path or a track he may stand on
            if (near.ri >= 0 && roads.lines[near.ri].c <= RoadClass.SERVICE) expect(near.d).toBeGreaterThan(0);
          }
    }
  });

  it('stops where the houses meet the woods, out of the middle of the village', () => {
    for (const s of Object.values(ROUND_STOPS)) {
      expect(woodsNear(s.x, s.z, 200)).toBe(true);
      expect(Math.hypot(s.x + 4, s.z - 35)).toBeGreaterThan(300); // Torget's
    }
  });

  it('camps deep in the woods, out of sight of every home, a few steps off a path', () => {
    const woods = woodsAt(forests, CAMP) ?? [];
    expect(edgeDist(woods, CAMP.x, CAMP.z)).toBeGreaterThanOrEqual(CAMP_IN_WOODS_M);
    expect(polygonArea(woods) / 1e4).toBeGreaterThanOrEqual(CAMP_WOODS_MIN_HA);
    for (const b of D.b) expect(edgeDist(b.p, CAMP.x, CAMP.z)).toBeGreaterThanOrEqual(CAMP_HOUSE_MIN_M);
    let street = Infinity,
      path = Infinity;
    // forEachSegmentNear, not nearestRoad, which looks in one cell only and calls an empty one infinitely far
    roads.forEachSegmentNear(CAMP.x, CAMP.z, CAMP_STREET_MIN_M + 20, (ax, az, bx, bz, ri) => {
      const d = segmentDistance(CAMP.x, CAMP.z, ax, az, bx, bz),
        { c } = roads.lines[ri];
      if (c <= RoadClass.STREET) street = Math.min(street, d);
      if (c === RoadClass.PATH || c === RoadClass.TRACK) path = Math.min(path, d);
    });
    expect(street).toBeGreaterThanOrEqual(CAMP_STREET_MIN_M);
    expect(path).toBeLessThanOrEqual(CAMP_PATH_MAX_M);
    expect(water.inWater(CAMP.x, CAMP.z)).toBe(false);
    const heights = [-3, 3].flatMap(dx => [-3, 3].map(dz => heightfield.heightAt(CAMP.x + dx, CAMP.z + dz)));
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(CAMP_LEVEL_M);
    expect(
      Math.min(...Object.values(ROUND_STOPS).map(s => Math.hypot(s.x - CAMP.x, s.z - CAMP.z))),
    ).toBeLessThanOrEqual(CAMP_STOP_MAX_M);
  });

  it('walks the woods and round the village, hardly ever through its middle', () => {
    const r = round();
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
    // a woods path wherever one goes their way; the legs between the stops east of the village have none
    expect(inWoods / walked).toBeGreaterThan(0.1);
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

  it('is on the move most of midwinter’s day and of midsummer’s, stop after short stop', () => {
    const r = round();
    for (const [rise, set, fewest] of [
      [8.75, 15, 6],
      [3.75, 22, 15],
    ])
      for (let day = 170; day < 177; day++) {
        const plan = r.dayOf(2026000 + day, rise, set),
          from = Math.max(rise + BREAK_CAMP_H, EARLIEST_START_H),
          walking = plan.pieces.filter(p => p.walk).reduce((sum, p) => sum + p.toH - p.fromH, 0);
        expect(walking / (set - from)).toBeGreaterThanOrEqual(0.55);
        expect(plan.stops.length).toBeGreaterThanOrEqual(fewest);
      }
  });

  it('keeps to the walking line along the paths, leaving them only for the first and last steps', () => {
    const r = round();
    let points = 0,
      off = 0;
    for (let day = 340; day < 347; day++)
      for (const p of r.dayOf(2026000 + day, 8.75, 15).pieces)
        if (p.walk)
          for (const [x, z] of p.walk.pts.slice(2, -2)) {
            let near = Infinity;
            roads.forEachSegmentNear(x, z, 20, (ax, az, bx, bz, ri) => {
              const { c } = roads.lines[ri],
                line = c <= RoadClass.SERVICE ? walkOffset(ri) : 0;
              near = Math.min(near, Math.abs(segmentDistance(x, z, ax, az, bx, bz) - line));
            });
            points++;
            // twice the walking line at a hairpin's mitre at most
            if (near > 0.5) off++;
          }
    expect(points).toBeGreaterThan(100);
    expect(off / points).toBeLessThan(0.05);
  });

  it('gets Draugr out of the lantern’s light past the trees round the camp, and on the move all night', () => {
    const woods = woodsAt(forests, CAMP) ?? [],
      s = new DraugrStalker({ woods, collide: (o, r) => buildings.collide(o, r) }),
      byKnallen = { x: CAMP.x + 1.5, z: CAMP.z + 1 },
      dt = 1 / 60;
    let out = -1,
      moving = 0;
    for (let i = 0; i < 60 * 600; i++) {
      s.update(22, 8.75, 15, byKnallen, true, dt);
      const d = s.draugr;
      if (out < 0 && Math.hypot(d.x - CAMP.x, d.z - CAMP.z) >= LANTERN_SAFE_M) out = i * dt;
      if (d.speed > 0) moving++;
    }
    expect(out).toBeGreaterThanOrEqual(0);
    expect(out).toBeLessThan(30);
    expect(moving * dt).toBeGreaterThan(60); // a minute of ten on his feet: sidling round you, watching, creeping
  });
});
