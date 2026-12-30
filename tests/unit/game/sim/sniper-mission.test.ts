// Prickskytt's rules: a watcher's mind (seen long enough is the alarm, a glimpse is let go, a noise makes him look),
// a funktionär's sweep, a round of stops, the verdict, and the exercise at the inn laid where it can be played.
import { describe, expect, it } from 'vitest';
import {
  coverRunFrom,
  headingTo,
  MissionRating,
  newRound,
  newWatch,
  PartyRole,
  ratingOf,
  SEE_DOWN_DWELL_S,
  SEE_YOU_DWELL_S,
  type Sensed,
  SUSPICIOUS_S,
  stepRound,
  stepWatch,
  sweepHeading,
  VARDSHUSET,
  WatchState,
} from '#game/sim/sniper-mission';
import { CHURCH, INN, landmarkPoint } from '#world/landmarks';

const DT = 1 / 60;
const nothing = (): Sensed => ({ youShare: 0, downShare: 0, heard: null });
const run = (w: ReturnType<typeof newWatch>, sensed: Sensed, s: number) => {
  let state = w.state;
  for (let t = 0; t < s - 1e-9; t += DT) state = stepWatch(w, sensed, DT);
  return state;
};

describe('stepWatch', () => {
  it('sounds the alarm once he has seen you plainly for the dwell, not before', () => {
    const w = newWatch(),
      seen = { ...nothing(), youShare: 1 };
    expect(run(w, seen, SEE_YOU_DWELL_S - 0.1)).toBe(WatchState.WATCHING);
    expect(run(w, seen, 0.15)).toBe(WatchState.ALARMED);
  });

  it('lets a glimpse go: seen time drains away out of sight', () => {
    const w = newWatch();
    run(w, { ...nothing(), youShare: 1 }, SEE_YOU_DWELL_S * 0.7);
    run(w, nothing(), 3);
    expect(w.youS).toBe(0);
    expect(run(w, { ...nothing(), youShare: 1 }, SEE_YOU_DWELL_S * 0.7)).toBe(WatchState.WATCHING);
  });

  it('takes a head alone for less than plainly seen', () => {
    expect(run(newWatch(), { ...nothing(), youShare: 0.4 }, 5)).toBe(WatchState.WATCHING);
  });

  it('sounds the alarm at a painted gubbe seen lying there for its dwell', () => {
    expect(run(newWatch(), { ...nothing(), downShare: 1 }, SEE_DOWN_DWELL_S + 0.05)).toBe(WatchState.ALARMED);
  });

  it('turns suspicious at a noise, looks where it came from, and calms after SUSPICIOUS_S', () => {
    const w = newWatch();
    expect(stepWatch(w, { ...nothing(), heard: { x: 5, z: -7 } }, DT)).toBe(WatchState.SUSPICIOUS);
    expect([w.heardX, w.heardZ]).toEqual([5, -7]);
    expect(run(w, nothing(), SUSPICIOUS_S - 0.5)).toBe(WatchState.SUSPICIOUS);
    expect(run(w, nothing(), 1)).toBe(WatchState.WATCHING);
  });

  it('stays alarmed', () => {
    const w = newWatch();
    run(w, { ...nothing(), youShare: 1 }, SEE_YOU_DWELL_S + 0.1);
    expect(run(w, nothing(), 10)).toBe(WatchState.ALARMED);
  });
});

describe('sweepHeading', () => {
  const sweep = { fromH: 0, toH: 1, periodS: 10 };
  it('swings from fromH to toH over half its period and back', () => {
    expect(sweepHeading(sweep, 0)).toBeCloseTo(0, 6);
    expect(sweepHeading(sweep, 5)).toBeCloseTo(1, 6);
    expect(sweepHeading(sweep, 2.5)).toBeCloseTo(0.5, 6);
    expect(sweepHeading(sweep, 10)).toBeCloseTo(0, 6);
  });

  it('starts further in with startAt', () => {
    expect(sweepHeading(sweep, 0, 0.25)).toBeCloseTo(0.5, 6);
  });

  it('swings the short way across north', () => {
    const across = { fromH: 3, toH: -3, periodS: 10 };
    expect(Math.abs(sweepHeading(across, 2.5))).toBeGreaterThan(3);
  });
});

describe('stepRound', () => {
  const stops = [
    { x: 0, z: 0, waitS: 1 },
    { x: 0, z: -2, waitS: 0 },
  ];

  it('walks to a stop, waits there, and goes on round the loop', () => {
    const o = { x: 0, z: 0 },
      r = newRound();
    for (let t = 0; t < 1; t += DT) stepRound(o, r, stops, 1, DT);
    expect(r.i).toBe(1);
    let h: number | null = null;
    for (let t = 0; t < 1; t += DT) h = stepRound(o, r, stops, 1, DT);
    expect(o.z).toBeCloseTo(-1, 1);
    expect(h).toBeCloseTo(0, 6); // walking north
  });

  it('stands at a single stop, facing its own way', () => {
    const o = { x: 0, z: 0 },
      r = newRound();
    expect(stepRound(o, r, [{ x: 0, z: 0, waitS: 0, h: 2 }], 1, DT)).toBe(2);
    expect(r.i).toBe(0);
  });
});

describe('ratingOf', () => {
  it('reads tyst, ren and slarvig', () => {
    expect(ratingOf(false, 0)).toBe(MissionRating.TYST);
    expect(ratingOf(true, 0)).toBe(MissionRating.REN);
    expect(ratingOf(false, 2)).toBe(MissionRating.SLARVIG);
  });
});

describe('VARDSHUSET', () => {
  const tower = landmarkPoint(CHURCH, 5, -42);
  const innUV = (x: number, z: number) => {
    const c = Math.cos(INN.angle),
      s = Math.sin(INN.angle);
    return { u: (x - INN.x) * c + (z - INN.z) * s, v: (z - INN.z) * c - (x - INN.x) * s };
  };
  const insideMass = (u: number, v: number) =>
    Object.values(INN.masses).some(m => u > m.u0 && u < m.u1 && v > m.v0 && v < m.v1);

  it('has one Målgubbe and three funktionärer', () => {
    expect(VARDSHUSET.party.filter(p => p.role === PartyRole.TARGET)).toHaveLength(1);
    expect(VARDSHUSET.party.filter(p => p.role === PartyRole.GUARD)).toHaveLength(3);
  });

  it('puts every stop 75 to 200 m from the tower', () => {
    for (const p of VARDSHUSET.party)
      for (const s of p.stops) {
        const d = Math.hypot(s.x - tower.x, s.z - tower.z);
        expect(d).toBeGreaterThan(75);
        expect(d).toBeLessThan(200);
      }
  });

  it('walks nobody through the inn’s walls', () => {
    for (const p of VARDSHUSET.party)
      p.stops.forEach((a, i) => {
        const b = p.stops[(i + 1) % p.stops.length]!;
        for (let k = 0; k <= 20; k++) {
          const { u, v } = innUV(a.x + ((b.x - a.x) * k) / 20, a.z + ((b.z - a.z) * k) / 20);
          expect(insideMass(u, v), `${p.role} stop ${i}, ${k}/20 at u ${u.toFixed(1)} v ${v.toFixed(1)}`).toBe(false);
        }
      });
  });

  it('runs Målgubben to cover round the inn, not through it, from wherever on his round the alarm finds him', () => {
    const target = VARDSHUSET.party.find(p => p.role === PartyRole.TARGET)!,
      { coverRun } = VARDSHUSET;
    for (const from of target.stops) {
      const path = [from, ...coverRun.slice(coverRunFrom(coverRun, from.x, from.z))];
      for (let i = 1; i < path.length; i++)
        for (let k = 0; k <= 20; k++) {
          const a = path[i - 1]!,
            b = path[i]!,
            { u, v } = innUV(a.x + ((b.x - a.x) * k) / 20, a.z + ((b.z - a.z) * k) / 20);
          expect(insideMass(u, v), `from u ${innUV(from.x, from.z).u.toFixed(1)}: ${k}/20 of leg ${i}`).toBe(false);
        }
    }
  });

  it('faces you from the perch towards the inn', () => {
    const inn = landmarkPoint(INN, 45, -50),
      want = headingTo(inn.x - tower.x, inn.z - tower.z);
    expect(Math.abs(VARDSHUSET.perch.h - want)).toBeLessThan(0.05);
  });
});

describe('coverRunFrom', () => {
  it('runs from his stop by the road straight to the porch, not back east to the run’s middle first', () => {
    const { coverRun } = VARDSHUSET,
      stops = VARDSHUSET.party.find(p => p.role === PartyRole.TARGET)!.stops,
      byRoad = stops[stops.length - 1]!;
    expect(coverRunFrom(coverRun, byRoad.x, byRoad.z)).toBe(coverRun.length - 1);
    expect(coverRunFrom(coverRun, coverRun[0]!.x, coverRun[0]!.z)).toBe(0); // on the run's start, from there
  });
});
