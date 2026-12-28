import { describe, expect, it } from 'vitest';
import type { DayClock } from '#game/day-cycle';
import { KnallenLab } from '#game/knallen-lab';
import { CAMP, DraugrState, KNALLEN_AT_CAMP, KnallenActivity, ROUND_STOPS } from '#game/knallen-round';
import { LandUse } from '#world/data';

// the woods round the camp, no roads (straight walks), nothing to bump into; the clock on 21 December 2026, whose sun
// rises at about 08:45 and sets at about 15:00
const W = 200;
const lab = (clock: DayClock, you: { x: number; z: number } | null = null) =>
  new KnallenLab({
    data: {
      l: [
        {
          k: LandUse.FOREST,
          p: [CAMP.x - W, CAMP.z - W, CAMP.x + W, CAMP.z - W, CAMP.x + W, CAMP.z + W, CAMP.x - W, CAMP.z + W],
        },
      ],
      b: [],
    },
    roads: { lines: [], nearestRoad: () => ({ d: 1e9, ri: -1 }) },
    collide: () => false,
    inWater: () => false,
    clock,
    walkOffset: () => 0,
    trees: [],
    views: () => [],
    clearLine: () => true,
    groundAt: () => 0,
    treeStanding: () => true,
    treeCopyable: () => true,
    you: () => you,
    onFoot: () => true,
  });
const at = (hour: number): DayClock => ({ hour, night: 0, real: { year: 2026, day: 355, utcOffsetH: 1 } });

describe('the knallen lab', () => {
  it('has them out on the round at midday, with Draugr away', () => {
    const run = lab(at(12));
    run.step(1 / 60);
    const r = run.report;
    expect(r.night).toBe(false);
    expect(r.stops.length).toBeGreaterThan(0);
    expect(r.activity).not.toBe(KnallenActivity.CAMP);
    expect(r.draugr.state).toBe(DraugrState.AWAY);
    const meet = run.meetAt();
    expect(Math.hypot(meet.x - r.knallen.x, meet.z - r.knallen.z)).toBeLessThan(10);
    if (r.stop && r.activity === KnallenActivity.STOP) expect(meet.name).toContain(ROUND_STOPS[r.stop].name);
  });

  it('keeps Knallen at the camp at night, with Draugr out in the woods', () => {
    const run = lab(at(22), { x: CAMP.x + 30, z: CAMP.z });
    run.step(1 / 60);
    expect(run.report.night).toBe(true);
    expect(run.report.knallen).toEqual({ x: KNALLEN_AT_CAMP.x, z: KNALLEN_AT_CAMP.z });
    expect(run.report.draugr.state).not.toBe(DraugrState.AWAY);
    // out of the lantern's light, he sees you 30 m from the camp: he watches, sidles round you or follows
    for (let i = 0; i < 60 * 20; i++) run.step(1 / 60);
    expect([DraugrState.WATCH, DraugrState.SKULK, DraugrState.FOLLOW]).toContain(run.report.draugr.state);
  });

  it('sends you to Knallen at the camp at night once Draugr is caught', () => {
    const you = { x: CAMP.x + 30, z: CAMP.z },
      run = lab(at(22), you);
    run.step(1 / 60);
    expect(run.meetAt().name).toContain('Draugr');
    // stand right on him, step after step, until the catch counts
    for (let i = 0; i < 60 * 10 && !run.report.draugr.caught; i++) {
      you.x = run.report.draugr.x + 0.3;
      you.z = run.report.draugr.z;
      run.step(1 / 60);
    }
    expect(run.report.draugr.state).toBe(DraugrState.GONE);
    const meet = run.meetAt();
    expect(meet.name).toBe('Knallen, at their camp');
    expect(Math.hypot(meet.x - KNALLEN_AT_CAMP.x, meet.z - KNALLEN_AT_CAMP.z)).toBeLessThan(10);
  });

  it('works on a clock of the game’s own day, which has no date', () => {
    const run = lab({ hour: 12, night: 0 });
    run.step(1 / 60);
    expect(run.report.night).toBe(false);
  });
});
