import { describe, expect, it } from 'vitest';
import {
  CAMP,
  CAMP_H,
  DRAGEN_AT_CAMP,
  DraugrStalker,
  DraugrState,
  EARLIEST_START_H,
  FIRE_AT_CAMP,
  HOME_BEFORE_RISE_H,
  KNALLEN_AT_CAMP,
  KnallenActivity,
  KnallenRound,
  LANTERN_SAFE_M,
  makeRoundPose,
  ROUND_STOPS,
  roadClassesOf,
  TOO_NEAR_M,
  toVerge,
  WALK_MS,
} from '#game/knallen-round';
import { ROAD_WIDTH_M, RoadClass } from '#world/data';
import { segmentDistance } from '#world/polygon';

// no roads: every walk is the straight line between two spots, which keeps the timeline worked out by hand
const round = () => new KnallenRound({ lines: [], woods: [] });
const WINTER = 2026355, // 21 December 2026
  RISE = 8.75,
  SET = 15;

describe("Knallen's round", () => {
  it('is the same on the same date, for every player, and changes from day to day', () => {
    const a = round().dayOf(WINTER, RISE, SET),
      b = round().dayOf(WINTER, RISE, SET);
    expect(a.stops).toEqual(b.stops);
    expect(a.stops.length).toBeGreaterThan(0);
    const days = new Set(
      Array.from({ length: 10 }, (_, i) =>
        round()
          .dayOf(WINTER - i, RISE, SET)
          .stops.join(),
      ),
    );
    expect(days.size).toBeGreaterThan(1);
  });

  it('keeps the camp at night, sets off after sunrise and is back by sunset', () => {
    const r = round(),
      day = r.dayOf(WINTER, RISE, SET),
      pose = makeRoundPose();
    for (const h of [2, RISE - 0.1, SET, 23]) {
      r.poseAt(day, h, pose);
      expect(pose.activity).toBe(KnallenActivity.CAMP);
      // on his crate, over the fire to the village, with Dragen's block at his right
      expect([pose.x, pose.z, pose.h]).toEqual([KNALLEN_AT_CAMP.x, KNALLEN_AT_CAMP.z, CAMP_H]);
      expect(pose.dragen.x).toBeCloseTo(DRAGEN_AT_CAMP.x, 9);
      expect(pose.dragen.z).toBeCloseTo(DRAGEN_AT_CAMP.z, 9);
    }
    expect(r.poseAt(day, SET - 0.01, pose).night).toBe(false);
    expect(r.poseAt(day, SET, pose).night).toBe(true);
    const start = Math.max(RISE + 0.5, EARLIEST_START_H);
    expect(r.poseAt(day, start + 0.01, pose).activity).toBe(KnallenActivity.WALK);
    expect(day.pieces.at(-1)?.fromH).toBeCloseTo(SET, 6); // the last walk ends at the camp as the sun sets
  });

  it('faces the camp to the village: Torget lies ahead of the seats, the fire between', () => {
    const ahead = (x: number, z: number) => Math.sin(CAMP_H) * (x - CAMP.x) - Math.cos(CAMP_H) * (z - CAMP.z);
    expect(ahead(-4, 35)).toBeCloseTo(Math.hypot(-4 - CAMP.x, 35 - CAMP.z), 6);
    expect(ahead(FIRE_AT_CAMP.x, FIRE_AT_CAMP.z)).toBeGreaterThan(ahead(KNALLEN_AT_CAMP.x, KNALLEN_AT_CAMP.z) + 1);
  });

  it('walks at his pace, never jumps, and stops at each of the day’s stops', () => {
    const r = round(),
      day = r.dayOf(WINTER, RISE, SET),
      pose = makeRoundPose(),
      stepH = 1 / 3600; // a second
    let x = CAMP.x,
      z = CAMP.z;
    const visited = new Set<string>();
    for (let h = 0; h < 24; h += stepH) {
      r.poseAt(day, h, pose);
      expect(Math.hypot(pose.x - x, pose.z - z)).toBeLessThan(WALK_MS * 1.01 + 1e-6);
      if (pose.activity === KnallenActivity.STOP && pose.stop) {
        visited.add(pose.stop);
        expect([pose.x, pose.z]).toEqual([ROUND_STOPS[pose.stop].x, ROUND_STOPS[pose.stop].z]);
      }
      // Dragen a step behind or beside, never far
      expect(Math.hypot(pose.dragen.x - pose.x, pose.dragen.z - pose.z)).toBeLessThan(3.5);
      x = pose.x;
      z = pose.z;
    }
    expect([...visited].sort()).toEqual([...day.stops].sort());
  });

  it('never has Dragen jump, setting off, arriving or turning', () => {
    const r = round(),
      day = r.dayOf(WINTER, RISE, SET),
      pose = makeRoundPose(),
      stepH = 0.1 / 3600; // a tenth of a second
    r.poseAt(day, RISE, pose);
    let { x, z } = pose.dragen;
    for (let h = RISE; h < SET; h += stepH) {
      r.poseAt(day, h, pose);
      // at most about three times Knallen's pace, catching up as they arrive and coming round his side as they turn
      expect(Math.hypot(pose.dragen.x - x, pose.dragen.z - z)).toBeLessThan(0.35);
      ({ x, z } = pose.dragen);
    }
    // where the day's walking ends, Dragen sits where Draugr will get up from
    r.poseAt(day, SET - 1e-9, pose);
    expect(pose.dragen.x).toBeCloseTo(DRAGEN_AT_CAMP.x, 3);
    expect(pose.dragen.z).toBeCloseTo(DRAGEN_AT_CAMP.z, 3);
  });

  it('keeps the camp on a day too short for a stop', () => {
    const day = round().dayOf(WINTER, 11, 12);
    expect(day.stops).toEqual([]);
    expect(round().poseAt(day, 11.5, makeRoundPose()).activity).toBe(KnallenActivity.CAMP);
  });
});

describe('the walk along a street', () => {
  // a street east, then a right turn south (x east, z south): the right of the way walked is south, then west
  const street = [
    [0, 0],
    [100, 0],
    [100, 100],
  ] as [number, number][];
  const lines = [{ p: street, c: RoadClass.STREET, n: 'Storgatan' }];

  it('keeps off the carriageway round a corner, on the right of the way walked', () => {
    const kept = toVerge(street, roadClassesOf(lines)),
      edge = ROAD_WIDTH_M[RoadClass.STREET] / 2;
    for (const [x, z] of kept) {
      const fromCentre = Math.min(segmentDistance(x, z, 0, 0, 100, 0), segmentDistance(x, z, 100, 0, 100, 100));
      expect(fromCentre).toBeGreaterThan(edge);
    }
    expect(kept[0][1]).toBeGreaterThan(0); // south of the first stretch, walking east
    expect(kept[1][0]).toBeLessThan(100); // the corner, inside the turn
  });

  it('keeps off the carriageway round a left turn too, on the outside of it', () => {
    const left = [
        [0, 0],
        [100, 0],
        [100, -100],
      ] as [number, number][],
      kept = toVerge(left, roadClassesOf([{ p: left, c: RoadClass.STREET, n: 'Storgatan' }])),
      edge = ROAD_WIDTH_M[RoadClass.STREET] / 2;
    for (const [x, z] of kept)
      expect(Math.min(segmentDistance(x, z, 0, 0, 100, 0), segmentDistance(x, z, 100, 0, 100, -100))).toBeGreaterThan(
        edge,
      );
    expect(kept[1][0]).toBeGreaterThan(100); // outside the turn
  });

  it('walks the middle of a path, which has no carriageway', () => {
    const path = [{ p: street, c: RoadClass.PATH, n: '' }];
    expect(toVerge(street, roadClassesOf(path))).toEqual(street);
  });
});

describe('Draugr', () => {
  // a square wood of 300 m round the camp, with nothing in it to bump into
  const W = 150,
    woods = [CAMP.x - W, CAMP.z - W, CAMP.x + W, CAMP.z - W, CAMP.x + W, CAMP.z + W, CAMP.x - W, CAMP.z + W];
  const stalker = () => new DraugrStalker({ woods, collide: () => false });
  const inWoods = (x: number, z: number) => Math.abs(x - CAMP.x) <= W && Math.abs(z - CAMP.z) <= W;
  const fromCamp = (d: { x: number; z: number }) => Math.hypot(d.x - CAMP.x, d.z - CAMP.z);
  // dusk: he gets up from his seat by Knallen and slinks out of the lantern's light, whoever is about
  const outOfTheLight = (s: DraugrStalker) => {
    for (let i = 0; i < 60 * 30 && fromCamp(s.draugr) < LANTERN_SAFE_M; i++) s.update(22, 8, 16, null, DT);
    expect(fromCamp(s.draugr)).toBeGreaterThanOrEqual(LANTERN_SAFE_M);
    return s;
  };
  const DT = 1 / 60;

  it('is away by day, and out in the woods after sunset', () => {
    const s = stalker();
    s.update(12, 8, 16, null, DT);
    expect(s.draugr.state).toBe(DraugrState.AWAY);
    s.update(20, 8, 16, { x: CAMP.x + 100, z: CAMP.z }, DT);
    expect(s.draugr.state).toBe(DraugrState.WANDER);
  });

  it('never leaves the woods, wandering or following a player outside them', () => {
    const s = stalker(),
      player = { x: CAMP.x + W + 30, z: CAMP.z }, // past the treeline
      afar = { x: CAMP.x, z: CAMP.z + W + 60 }; // in reach, out of his sight: he wanders
    for (let i = 0; i < 60 * 600; i++) {
      s.update(22, 8, 16, i < 60 * 300 ? afar : player, DT);
      expect(inWoods(s.draugr.x, s.draugr.z)).toBe(true);
    }
  });

  it('walks back into the woods from outside them, as after a clock set back on his walk home', () => {
    const s = stalker();
    s.update(22, 8, 16, { x: CAMP.x, z: CAMP.z + W + 60 }, DT);
    s.draugr.x = CAMP.x + W + 5; // just past the treeline
    s.draugr.goal.x = CAMP.x;
    s.draugr.goal.z = CAMP.z;
    s.draugr.t = 0;
    const afar = { x: CAMP.x + W, z: CAMP.z + W + 60 }; // in reach, out of his sight
    for (let i = 0; i < 60 * 30; i++) s.update(22, 8, 16, afar, DT);
    expect(inWoods(s.draugr.x, s.draugr.z)).toBe(true);
  });

  it('skulks round a player who stands still: stares, sidles at the same distance in creeps and freezes, stares again', () => {
    const s = outOfTheLight(stalker()),
      start = { x: s.draugr.x, z: s.draugr.z },
      away = Math.atan2(start.x - CAMP.x, -(start.z - CAMP.z)),
      // 22 m further out than him, the way he left the light: well clear of it
      player = { x: start.x + Math.sin(away) * 22, z: start.z - Math.cos(away) * 22 },
      states = new Set<string>();
    let crept = 0,
      froze = 0,
      farthest = 0;
    s.update(22, 8, 16, player, DT);
    for (let i = 0; i < 60 * 40; i++) {
      s.update(22, 8, 16, player, DT);
      const d = s.draugr,
        seen = Math.hypot(d.x - player.x, d.z - player.z);
      states.add(d.state);
      if (d.state === DraugrState.SKULK) {
        if (d.speed > 0) crept++;
        else froze++;
      }
      expect(seen).toBeGreaterThan(TOO_NEAR_M);
      expect(seen).toBeLessThan(30);
      expect(inWoods(d.x, d.z)).toBe(true);
      farthest = Math.max(farthest, Math.hypot(d.x - start.x, d.z - start.z));
    }
    expect(states).toEqual(new Set([DraugrState.WATCH, DraugrState.SKULK]));
    expect(crept).toBeGreaterThan(0);
    expect(froze).toBeGreaterThan(0);
    expect(farthest).toBeGreaterThan(3); // round the player, not on the spot
  });

  it('wanders in fits and starts', () => {
    const s = stalker(),
      afar = { x: CAMP.x, z: CAMP.z + W + 60 };
    let moving = 0,
      still = 0;
    for (let i = 0; i < 60 * 120; i++) {
      s.update(22, 8, 16, afar, DT);
      if (s.draugr.speed > 0) moving++;
      else still++;
    }
    expect(moving).toBeGreaterThan(60);
    expect(still).toBeGreaterThan(60);
  });

  it('watches a player who comes near, and backs away from one who walks at him', () => {
    const s = outOfTheLight(stalker()),
      away = Math.atan2(s.draugr.x - CAMP.x, -(s.draugr.z - CAMP.z)),
      player = { x: s.draugr.x + Math.sin(away) * 35, z: s.draugr.z - Math.cos(away) * 35 };
    s.update(22, 8, 16, player, DT);
    expect(s.draugr.state).toBe(DraugrState.WATCH);
    let nearest = Infinity;
    for (let i = 0; i < 600; i++) {
      const dx = s.draugr.x - player.x,
        dz = s.draugr.z - player.z,
        d = Math.hypot(dx, dz);
      player.x += (dx / d) * 1.4 * DT; // a walk straight at him
      player.z += (dz / d) * 1.4 * DT;
      s.update(22, 8, 16, player, DT);
      nearest = Math.min(nearest, Math.hypot(s.draugr.x - player.x, s.draugr.z - player.z));
    }
    expect(nearest).toBeGreaterThan(TOO_NEAR_M - 1);
  });

  it('follows a player who walks away, in creeps, and stops again 20 to 26 m short of them', () => {
    const s = outOfTheLight(stalker()),
      away = Math.atan2(s.draugr.x - CAMP.x, -(s.draugr.z - CAMP.z)),
      // 22 m further out than him, the way he left the light, then walking on that way for 10 s: to about 36 m
      player = { x: s.draugr.x + Math.sin(away) * 22, z: s.draugr.z - Math.cos(away) * 22 },
      seen = () => Math.hypot(s.draugr.x - player.x, s.draugr.z - player.z);
    s.update(22, 8, 16, player, DT);
    expect(s.draugr.state).toBe(DraugrState.WATCH);
    let followed = 0,
      frozen = 0;
    for (let i = 0; i < 60 * 40; i++) {
      if (i < 60 * 10) {
        player.x += Math.sin(away) * 1.4 * DT;
        player.z -= Math.cos(away) * 1.4 * DT;
      }
      s.update(22, 8, 16, player, DT);
      if (s.draugr.state === DraugrState.FOLLOW) {
        followed++;
        if (!s.draugr.creeping) frozen++;
      }
      expect(inWoods(s.draugr.x, s.draugr.z)).toBe(true);
    }
    expect(followed).toBeGreaterThan(0);
    expect(frozen).toBeGreaterThanOrEqual(30); // in creeps and freezes, not a steady walk: one freeze is 0.5 s at least
    expect(s.draugr.state).not.toBe(DraugrState.FOLLOW); // caught up, he watches again
    expect(seen()).toBeGreaterThanOrEqual(19);
    expect(seen()).toBeLessThanOrEqual(27);
  });

  it('leaves the lantern’s light at dusk, and never comes back into it, even after a player standing by Knallen', () => {
    const s = outOfTheLight(stalker()),
      byKnallen = { x: CAMP.x + 1.5, z: CAMP.z + 1 };
    for (let i = 0; i < 60 * 300; i++) {
      s.update(22, 8, 16, byKnallen, DT);
      expect(fromCamp(s.draugr)).toBeGreaterThanOrEqual(LANTERN_SAFE_M - 0.01);
    }
    expect(s.draugr.state).not.toBe(DraugrState.WANDER); // he's out there at the edge, watching you
  });

  it('goes back to the camp before sunrise', () => {
    const s = stalker();
    const afar = { x: CAMP.x, z: CAMP.z + W + 60 }; // in reach, out of his sight: he wanders
    for (let i = 0; i < 60 * 120; i++) s.update(3, 8, 16, afar, DT); // two minutes of night, wandering
    expect(Math.hypot(s.draugr.x - DRAGEN_AT_CAMP.x, s.draugr.z - DRAGEN_AT_CAMP.z)).toBeGreaterThan(5);
    for (let i = 0; i < 60 * 1200 && s.draugr.state !== DraugrState.AWAY; i++)
      s.update(8 - HOME_BEFORE_RISE_H / 2, 8, 16, afar, DT);
    expect(s.draugr.state).toBe(DraugrState.HOME);
    expect(Math.hypot(s.draugr.x - DRAGEN_AT_CAMP.x, s.draugr.z - DRAGEN_AT_CAMP.z)).toBeLessThan(0.1);
  });
});
