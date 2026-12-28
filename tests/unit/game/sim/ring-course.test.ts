import { describe, expect, it } from 'vitest';
import { RC_PLANE } from '#game/sim/rc-plane';
import {
  CourseEvent,
  MISS_PENALTY_S,
  MISS_REACH_M,
  newCourseState,
  type RingCourse,
  type RingPoint,
  restartCourse,
  stepCourse,
  TORGET_RINGS,
  totalTimeS,
} from '#game/sim/ring-course';

const DT = 1 / 60;
const flat = () => 0;
// three rings in a row along north (−z), 50 m apart, 10 m up, each flown heading north
const line: RingCourse = {
  id: 'test-line',
  name: 'Test',
  parTimeS: 10,
  rings: [0, -50, -100].map(z => ({ x: 0, y: 10, z, h: 0, radiusM: 3 })),
};
const at = (x: number, y: number, z: number): RingPoint => ({ x, y, z });

// flies a straight line at `speedMs` from `start` toward `end`, collecting every event that isn't NONE
function fly(course: RingCourse, start: RingPoint, end: RingPoint, speedMs: number, state = newCourseState()) {
  const len = Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z),
    steps = Math.ceil(len / (speedMs * DT));
  const events: CourseEvent[] = [];
  let prev = start;
  for (let i = 1; i <= steps; i++) {
    const k = Math.min(1, (i * speedMs * DT) / len),
      p = at(start.x + (end.x - start.x) * k, start.y + (end.y - start.y) * k, start.z + (end.z - start.z) * k);
    const e = stepCourse(state, course, prev, p, DT, flat);
    if (e !== CourseEvent.NONE) events.push(e);
    prev = p;
  }
  return { state, events };
}

describe('stepCourse', () => {
  it('starts at the first ring, counts each and finishes at the last with the time between them', () => {
    const { state, events } = fly(line, at(0, 10, 20), at(0, 10, -130), 15);
    expect(events).toEqual([CourseEvent.STARTED, CourseEvent.PASSED, CourseEvent.FINISHED]);
    expect(state.finished).toBe(true);
    expect(state.missed).toBe(0);
    // 100 m from the first ring to the last at 15 m/s
    expect(state.clockS).toBeCloseTo(100 / 15, 6);
    expect(totalTimeS(state)).toBeCloseTo(100 / 15, 6);
    expect(state.bestS).toBeCloseTo(100 / 15, 6);
  });

  it('keeps the best time across runs', () => {
    const state = newCourseState();
    fly(line, at(0, 10, 20), at(0, 10, -130), 15, state);
    restartCourse(state);
    fly(line, at(0, 10, 20), at(0, 10, -130), 10, state);
    expect(state.finished).toBe(true);
    expect(state.clockS).toBeCloseTo(10, 6);
    expect(state.bestS).toBeCloseTo(100 / 15, 6);
  });

  it("doesn't start until the flyer goes through the first hoop", () => {
    const { state, events } = fly(line, at(5, 10, 20), at(5, 10, -10), 15);
    expect(events).toEqual([]);
    expect(state.started).toBe(false);
  });

  it('misses a ring passed outside its hoop and adds the penalty', () => {
    const state = newCourseState();
    fly(line, at(0, 10, 20), at(0, 10, -20), 15, state);
    // 6 m above the middle ring's centre, twice its radius
    const { events } = fly(line, at(0, 16, -20), at(0, 16, -80), 15, state);
    expect(events).toEqual([CourseEvent.MISSED]);
    expect(state.missed).toBe(1);
    expect(state.next).toBe(2);
    fly(line, at(0, 10, -80), at(0, 10, -130), 15, state);
    expect(state.finished).toBe(true);
    expect(state.clockS).toBeCloseTo(100 / 15, 1);
    expect(totalTimeS(state)).toBeCloseTo(100 / 15 + MISS_PENALTY_S, 1);
  });

  it("doesn't miss a ring whose plane it crosses farther away than the reach", () => {
    const state = newCourseState();
    fly(line, at(0, 10, 20), at(0, 10, -20), 15, state);
    const wide = MISS_REACH_M + 5;
    const { events } = fly(line, at(wide, 10, -20), at(wide, 10, -80), 15, state);
    expect(events).toEqual([]);
    expect(state.missed).toBe(0);
    expect(state.next).toBe(1);
  });

  it('counts a ring skipped for the one after it as missed', () => {
    const course: RingCourse = {
      ...line,
      rings: [
        { x: 0, y: 10, z: 0, h: 0, radiusM: 3 },
        // off to the side, far outside the reach of a miss
        { x: 60, y: 10, z: -50, h: 0, radiusM: 3 },
        { x: 0, y: 10, z: -100, h: 0, radiusM: 3 },
      ],
    };
    const { state, events } = fly(course, at(0, 10, 20), at(0, 10, -130), 15);
    expect(events).toEqual([CourseEvent.STARTED, CourseEvent.FINISHED]);
    expect(state.missed).toBe(1);
    expect(totalTimeS(state)).toBeCloseTo(100 / 15 + MISS_PENALTY_S, 6);
  });

  it("doesn't count a ring flown through backwards", () => {
    const { state, events } = fly(line, at(0, 10, -20), at(0, 10, 20), 15);
    expect(events).toEqual([]);
    expect(state.started).toBe(false);
  });

  it('counts a fast flyer whose step jumps right across the ring', () => {
    const state = newCourseState();
    // a 40 m step: neither end is near the hoop, the segment between them goes through it
    const e = stepCourse(state, line, at(0, 10, 20), at(0, 10, -20), 1, flat);
    expect(e).toBe(CourseEvent.STARTED);
    expect(state.clockS).toBeCloseTo(0.5, 6);
  });

  it('measures a ring from the ground under it', () => {
    const state = newCourseState();
    const hill = () => 30;
    expect(stepCourse(state, line, at(0, 10, 1), at(0, 10, -1), DT, hill)).toBe(CourseEvent.NONE);
    expect(stepCourse(state, line, at(0, 40, 1), at(0, 40, -1), DT, hill)).toBe(CourseEvent.STARTED);
  });
});

describe('the Torget course', () => {
  const rings = TORGET_RINGS.rings;
  const g = RC_PLANE.GRAVITY_MS2;
  // the tightest circle the plane flies at 15 m/s, banked as far as it goes, and never tighter than its turn rate allows
  const v = 15,
    minTurnM = Math.max(v ** 2 / (g * Math.tan(RC_PLANE.BANK_MAX_RAD)), v / RC_PLANE.TURN_MAX_RAD_S);
  const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

  it('has 8 to 10 rings within 250 m of the toys, 8 to 40 m up', () => {
    expect(rings.length).toBeGreaterThanOrEqual(8);
    expect(rings.length).toBeLessThanOrEqual(10);
    for (const r of rings) {
      expect(Math.hypot(r.x + 7, r.z - 27)).toBeLessThan(250);
      expect(r.y).toBeGreaterThanOrEqual(8);
      expect(r.y).toBeLessThanOrEqual(40);
    }
    expect(TORGET_RINGS.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('keeps each pair of rings far enough apart, with a turn between them the plane makes at 15 m/s', () => {
    for (let i = 0; i + 1 < rings.length; i++) {
      const a = rings[i],
        b = rings[i + 1],
        d = Math.hypot(b.x - a.x, b.z - a.z),
        chord = Math.atan2(b.x - a.x, -(b.z - a.z));
      expect(d).toBeGreaterThanOrEqual(40);
      // the circle leaving a along its heading that reaches b, and the one reaching b along its heading from a: each is
      // d / (2 sin θ) across, θ the angle between the heading and the line from a to b
      for (const off of [angle(chord - a.h), angle(b.h - chord)]) {
        expect(Math.abs(off)).toBeLessThan(Math.PI / 2);
        if (Math.abs(off) > 1e-6) expect(d / (2 * Math.abs(Math.sin(off)))).toBeGreaterThanOrEqual(minTurnM);
      }
      // and a climb or dive no steeper than the plane's nose goes, with room to spare
      expect(Math.abs(b.y - a.y) / d).toBeLessThan(Math.tan(RC_PLANE.PITCH_MAX_RAD) / 2);
    }
  });
});

describe('a course with laps', () => {
  // two gates on the ground 50 m apart, both driven north, two laps: round the loop back south of the first and through
  // it again, which closes each lap
  const loop: RingCourse = {
    id: 'test-loop',
    name: 'Test loop',
    parTimeS: 30,
    laps: 2,
    rings: [0, -50].map(z => ({ x: 0, y: 0, z, h: 0, radiusM: 3 })),
  };
  const round = (state: ReturnType<typeof newCourseState>, from: RingPoint) => {
    const events = [
      ...fly(loop, from, at(0, 0, -60), 10, state).events,
      ...fly(loop, at(0, 0, -60), at(20, 0, -60), 10, state).events,
      ...fly(loop, at(20, 0, -60), at(20, 0, 20), 10, state).events,
      ...fly(loop, at(20, 0, 20), at(0, 0, 20), 10, state).events,
    ];
    return events;
  };

  it('runs each gate once a lap and finishes back through the first, with the time of each lap', () => {
    const state = newCourseState();
    const events = [...round(state, at(0, 0, 10)), ...round(state, at(0, 0, 20))];
    events.push(...fly(loop, at(0, 0, 20), at(0, 0, -10), 10, state).events);
    expect(events).toEqual([
      CourseEvent.STARTED,
      CourseEvent.PASSED,
      CourseEvent.PASSED,
      CourseEvent.PASSED,
      CourseEvent.FINISHED,
    ]);
    expect(state.lapTimesS).toHaveLength(2);
    expect(state.lapTimesS[0]! + state.lapTimesS[1]!).toBeCloseTo(state.clockS, 6);
    expect(state.lapTimesS[1]).toBeCloseTo(state.lapTimesS[0]!, 1); // the same loop at the same speed
  });

  it('forgets its laps when it starts again', () => {
    const state = newCourseState();
    round(state, at(0, 0, 10));
    round(state, at(0, 0, 20));
    expect(state.lapTimesS).toHaveLength(1);
    restartCourse(state);
    expect(state.lapTimesS).toEqual([]);
  });
});
