import { describe, expect, it } from 'vitest';
import {
  CAMP,
  DRAGEN_AT_CAMP,
  DraugrStalker,
  DraugrState,
  EARLIEST_START_H,
  HOME_BEFORE_RISE_H,
  KnallenActivity,
  KnallenRound,
  makeRoundPose,
  ROUND_STOPS,
  TOO_NEAR_M,
  WALK_MS,
} from '#game/knallen-round';

// no roads: every walk is the straight line between two spots, which keeps the timeline worked out by hand
const round = () => new KnallenRound({ lines: [], nearestRoad: () => ({ d: 1e9, ri: -1 }) });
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
      expect([pose.x, pose.z]).toEqual([CAMP.x, CAMP.z]);
    }
    expect(r.poseAt(day, SET - 0.01, pose).night).toBe(false);
    expect(r.poseAt(day, SET, pose).night).toBe(true);
    const start = Math.max(RISE + 0.5, EARLIEST_START_H);
    expect(r.poseAt(day, start + 0.01, pose).activity).toBe(KnallenActivity.WALK);
    expect(day.pieces.at(-1)?.fromH).toBeCloseTo(SET, 6); // the last walk ends at the camp as the sun sets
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

  it('keeps the camp on a day too short for a stop', () => {
    const day = round().dayOf(WINTER, 11, 12);
    expect(day.stops).toEqual([]);
    expect(round().poseAt(day, 11.5, makeRoundPose()).activity).toBe(KnallenActivity.CAMP);
  });
});

describe('Draugr', () => {
  // a square wood of 300 m round the camp, with nothing in it to bump into
  const W = 150,
    woods = [CAMP.x - W, CAMP.z - W, CAMP.x + W, CAMP.z - W, CAMP.x + W, CAMP.z + W, CAMP.x - W, CAMP.z + W];
  const stalker = () => new DraugrStalker({ woods, collide: () => false });
  const inWoods = (x: number, z: number) => Math.abs(x - CAMP.x) <= W && Math.abs(z - CAMP.z) <= W;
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
      player = { x: CAMP.x + W + 30, z: CAMP.z }; // past the treeline
    for (let i = 0; i < 60 * 600; i++) {
      s.update(22, 8, 16, i < 60 * 300 ? null : player, DT);
      expect(inWoods(s.draugr.x, s.draugr.z)).toBe(true);
    }
  });

  it('watches a player who comes near, and backs away from one who walks at him', () => {
    const s = stalker(),
      player = { x: CAMP.x + 35, z: CAMP.z };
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

  it('goes back to the camp before sunrise', () => {
    const s = stalker();
    for (let i = 0; i < 60 * 120; i++) s.update(3, 8, 16, null, DT); // two minutes of night, wandering
    for (let i = 0; i < 60 * 1200 && s.draugr.state !== DraugrState.AWAY; i++)
      s.update(8 - HOME_BEFORE_RISE_H / 2, 8, 16, null, DT);
    expect(s.draugr.state).toBe(DraugrState.HOME);
    expect(Math.hypot(s.draugr.x - DRAGEN_AT_CAMP.x, s.draugr.z - DRAGEN_AT_CAMP.z)).toBeLessThan(0.1);
  });
});
