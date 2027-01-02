import { describe, expect, it } from 'vitest';
import { type Car, newCar } from '#game/cars';
import type { MacroStorage } from '#game/macros';
import { RcLab } from '#game/rc-lab';
import { RECORDS_KEY, RecordOrder, RecordsStore } from '#game/records-store';
import { finishLines, spokenTime, stopwatchText } from '#game/ring-course-hud';
import { RingRun, RunEvent, recordIdOf } from '#game/ring-run';
import { RC_STAND_SPOT } from '#game/sim/gateways';
import { MISS_PENALTY_S, type RingPoint, TORGET_RINGS } from '#game/sim/ring-course';
import { RANGE_M, ToyKind } from '#game/sim/toy-kinds';
import { specFor } from '#game/sim/vehicle-spec';

const DT = 1 / 60;
/** m/s the scripted flight flies at: the plane's own cruise */
const SPEED_MS = 15;
/** m before and after a ring the scripted flight lines up with it */
const LINE_UP_M = 12;

/** An in-memory stand-in for localStorage. */
function memory(): MacroStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

// the RC toys' stand behind Torggrillen, where the game puts it, on flat ground with no houses; a roof as high as `roofM` says,
// to crash the plane into
function setup(storage = memory()) {
  const stand = RC_STAND_SPOT,
    game = { started: true, ride: null, onRoof: false, titleCardT: 0 },
    view = { camYaw: 0, camPitch: 0.3, lookOff: 0 },
    player = { x: stand.x, z: stand.z + 2.6, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0 },
    world = { roofM: Number.NEGATIVE_INFINITY };
  const lab = new RcLab(
    {
      coarse: false,
      mouseFlies: false,
      invertClimb: false,
      turn: 0,
      missileHeld: false,
      game,
      view,
      player,
      inside: false,
      drive: () => {},
      addCar: (type, x, z, h, mode, _model, colour) => newCar(type, x, z, h, mode, specFor(type), colour) as Car,
      placeCar: () => {},
      collide: () => false,
      world: { groundAt: () => 0, roofAbove: () => world.roofM, inWater: () => false },
      toast: () => {},
      descending: false,
      fireHeld: false,
      rnd: () => 0.5,
      soundBreak: () => {},
      soundHit: () => {},
      fireShot: () => {},
    },
    stand,
    stand.h,
  );
  lab.lend(); // lent, as Lillebror's screen does
  const picks = { count: 0 },
    heard: RunEvent[] = [],
    run = new RingRun(
      {
        // the plane, whole and in hand, as main.ts gives it while its challenge is picked
        runner: {
          get on() {
            return lab.steering === ToyKind.PLANE && !lab.planeBroken;
          },
          get at() {
            return lab.plane;
          },
          get pick() {
            return picks.count;
          },
        },
        groundAt: () => 0,
        records: new RecordsStore(() => storage),
        heard: e => heard.push(e),
      },
      TORGET_RINGS,
    );
  // one step of the game: the toys' step, then the run's, as the loop runs them
  const step = (at?: RingPoint) => {
    lab.remember();
    lab.step(DT, 0, 0, false);
    if (at) Object.assign(lab.plane, at, { pitch: 0, roll: 0 });
    run.step(DT);
  };
  return { lab, run, heard, step, world, storage, picks };
}

// the flight the script flies: lined up behind each ring, through its middle and out the other side, in order
function courseWaypoints(): RingPoint[] {
  const pts: RingPoint[] = [];
  for (const r of TORGET_RINGS.rings) {
    const nx = Math.sin(r.h),
      nz = -Math.cos(r.h);
    pts.push({ x: r.x - nx * LINE_UP_M, y: r.y, z: r.z - nz * LINE_UP_M });
    pts.push({ x: r.x + nx * LINE_UP_M, y: r.y, z: r.z + nz * LINE_UP_M });
  }
  return pts;
}

// flies the plane along `pts` at SPEED_MS, a step at a time, from where it is
function flyAlong(step: (at: RingPoint) => void, from: RingPoint, pts: readonly RingPoint[]) {
  let at = { ...from };
  for (const to of pts) {
    const len = Math.hypot(to.x - at.x, to.y - at.y, to.z - at.z),
      n = Math.max(1, Math.ceil(len / (SPEED_MS * DT)));
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      step({ x: at.x + (to.x - at.x) * k, y: at.y + (to.y - at.y) * k, z: at.z + (to.z - at.z) * k });
    }
    at = { ...to };
  }
}

// takes the plane's remote and flies it up to behind the first ring
function takeOff(t: ReturnType<typeof setup>) {
  t.lab.take(ToyKind.PLANE);
  t.step();
  const p = t.lab.plane;
  return { x: p.x, y: p.y, z: p.z };
}

describe('ring course run with the RC plane', () => {
  it('is there to fly only while you fly the plane, from its first ring', () => {
    const t = setup();
    t.step();
    expect(t.run.flying).toBe(false);
    takeOff(t);
    expect(t.run.flying).toBe(true);
    expect(t.run.state.started).toBe(false);
    expect(t.run.state.next).toBe(0);
  });

  it('counts a scripted flight through the course ring by ring, in order, and finishes with its time', () => {
    const t = setup(),
      from = takeOff(t),
      seen: number[] = [];
    // the next ring after every step, to check the rings are passed one at a time and in order
    const step = (at: RingPoint) => {
      t.step(at);
      if (seen.at(-1) !== t.run.state.next) seen.push(t.run.state.next);
    };
    flyAlong(step, from, courseWaypoints());
    const rings = TORGET_RINGS.rings.length;
    expect(t.heard).toEqual([RunEvent.STARTED, ...Array(rings - 2).fill(RunEvent.PASSED), RunEvent.FINISHED]);
    expect(seen).toEqual([0, ...Array.from({ length: rings - 1 }, (_, k) => k + 1), 0]); // back at the start gate after
    const r = t.run.result;
    expect(r).not.toBeNull();
    expect(r?.missed).toBe(0);
    expect(r?.penaltyS).toBe(0);
    expect(r?.isRecord).toBe(true);
    expect(r?.bestBeforeS).toBeNull();
    // the flight from the first ring's middle to the last's, at SPEED_MS
    let len = 0;
    const pts = courseWaypoints().slice(1, -1);
    len += LINE_UP_M * 2; // through the first ring and into the last
    for (let k = 1; k < pts.length; k++)
      len += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y, pts[k].z - pts[k - 1].z);
    // each leg of the script rounds up to a whole step, so a little slower than SPEED_MS: at most a step a leg
    const legs = pts.length + 1;
    expect(r?.totalS).toBeGreaterThanOrEqual(len / SPEED_MS - 1e-6);
    expect(r?.totalS).toBeLessThanOrEqual(len / SPEED_MS + legs * DT);
    expect(t.run.state.started).toBe(false); // ready for the next run
  });

  it('adds the penalty for a ring flown past, and keeps the run going', () => {
    const t = setup(),
      from = takeOff(t),
      pts = courseWaypoints(),
      r2 = TORGET_RINGS.rings[2];
    // past the third ring, 8 m to its side: its plane crossed outside the hoop but within the reach
    const side = { x: Math.cos(r2.h) * 8, z: Math.sin(r2.h) * 8 };
    pts[4] = { ...pts[4], x: pts[4].x + side.x, z: pts[4].z + side.z };
    pts[5] = { ...pts[5], x: pts[5].x + side.x, z: pts[5].z + side.z };
    flyAlong(t.step, from, pts);
    expect(t.heard.filter(e => e === RunEvent.MISSED)).toHaveLength(1);
    expect(t.heard.at(-1)).toBe(RunEvent.FINISHED);
    expect(t.run.result?.missed).toBe(1);
    expect(t.run.result?.penaltyS).toBe(MISS_PENALTY_S);
  });

  it('ends the run when the plane crashes, and starts afresh when the remote is taken again', () => {
    const t = setup(),
      from = takeOff(t),
      pts = courseWaypoints().slice(0, 4); // through the first two rings
    flyAlong(t.step, from, pts);
    expect(t.run.state.started).toBe(true);
    expect(t.run.state.next).toBe(2);
    t.world.roofM = 500; // a wall as high as the sky in front of it
    t.step();
    expect(t.lab.planeBroken).toBe(true);
    expect(t.heard.at(-1)).toBe(RunEvent.ENDED);
    expect(t.run.flying).toBe(false);
    expect(t.run.state.started).toBe(false);
    expect(t.run.state.next).toBe(0);
    expect(t.run.state.clockS).toBe(0);
    // the plane is back at its stand a moment later, and the remote taken again starts a fresh run
    t.world.roofM = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < 4 / DT && t.lab.planeBroken; i++) t.step();
    expect(t.lab.planeBroken).toBe(false);
    for (let i = 0; i < 60 && !t.lab.near(); i++) t.step();
    takeOff(t);
    expect(t.run.flying).toBe(true);
    expect(t.run.state.next).toBe(0);
    expect(t.run.state.penaltyS).toBe(0);
  });

  it('starts afresh when the course is picked again mid-run, with no miss for the trip home', () => {
    const t = setup(),
      from = takeOff(t);
    flyAlong(t.step, from, courseWaypoints().slice(0, 4));
    expect(t.run.state.next).toBe(2);
    t.picks.count++; // picked again at the setup screen: the plane sent home in the same moment
    t.step();
    expect(t.run.flying).toBe(true);
    expect(t.run.state.started).toBe(false);
    expect(t.run.state.next).toBe(0);
    expect(t.run.state.penaltyS).toBe(0);
  });

  it('is not there to fly with the helicopter: flying it through the first ring starts no clock', () => {
    const t = setup();
    t.lab.take(ToyKind.HELI);
    t.step();
    expect(t.lab.steering).toBe(ToyKind.HELI);
    expect(t.run.flying).toBe(false);
    let at = { x: t.lab.heli.x, y: t.lab.heli.y, z: t.lab.heli.z };
    const fly = (to: RingPoint) => {
      t.lab.remember();
      t.lab.step(DT, 0, 0, false);
      Object.assign(t.lab.heli, to);
      t.run.step(DT);
    };
    for (const to of courseWaypoints().slice(0, 2)) {
      const n = Math.ceil(Math.hypot(to.x - at.x, to.y - at.y, to.z - at.z) / (SPEED_MS * DT));
      for (let i = 1; i <= n; i++) {
        const k = i / n;
        fly({ x: at.x + (to.x - at.x) * k, y: at.y + (to.y - at.y) * k, z: at.z + (to.z - at.z) * k });
      }
      at = { ...to };
    }
    expect(t.run.flying).toBe(false);
    expect(t.run.state.started).toBe(false);
    expect(t.run.state.clockS).toBe(0);
    expect(t.heard).toEqual([]);
  });

  it('ends the run when the remote is put down', () => {
    const t = setup(),
      from = takeOff(t);
    flyAlong(t.step, from, courseWaypoints().slice(0, 2));
    expect(t.run.state.started).toBe(true);
    t.lab.putDown();
    t.step();
    expect(t.heard.at(-1)).toBe(RunEvent.ENDED);
    expect(t.run.flying).toBe(false);
    expect(t.run.state.started).toBe(false);
  });

  it('keeps the best total between visits, under the course’s id, and only a better run beats it', () => {
    const storage = memory(),
      first = setup(storage);
    flyAlong(first.step, takeOff(first), courseWaypoints());
    const best = first.run.result?.totalS ?? Number.NaN;
    expect(JSON.parse(storage.data.get(RECORDS_KEY) ?? '{}').records[recordIdOf(TORGET_RINGS)][0].value).toBeCloseTo(
      best,
      6,
    );
    // the next visit: a new page reads the best back
    const again = setup(storage);
    expect(again.run.state.bestS).toBeCloseTo(best, 6);
    // a slower run, with a ring missed, keeps the best as it was
    const pts = courseWaypoints(),
      r2 = TORGET_RINGS.rings[2];
    pts[4] = { ...pts[4], x: pts[4].x + Math.cos(r2.h) * 8, z: pts[4].z + Math.sin(r2.h) * 8 };
    pts[5] = { ...pts[5], x: pts[5].x + Math.cos(r2.h) * 8, z: pts[5].z + Math.sin(r2.h) * 8 };
    flyAlong(again.step, takeOff(again), pts);
    expect(again.run.result?.isRecord).toBe(false);
    expect(again.run.result?.bestS).toBeCloseTo(best, 6);
    expect(again.run.result?.bestBeforeS).toBeCloseTo(best, 6);
    expect(again.run.state.bestS).toBeCloseTo(best, 6);
    // both runs in the course's top ten, the best first, the slower one marked as the run just made
    const { standings, latestAt } = again.run.result!;
    expect(standings.map(s => s.value)).toEqual([best, again.run.result?.totalS]);
    expect(latestAt).toBe(standings[1]?.at);
  });

  it('reads a saved best that no run could have made as none', () => {
    for (const bad of [0, -4, 3601, 1e12]) {
      const storage = memory();
      storage.setItem(RECORDS_KEY, JSON.stringify({ v: 1, records: { [recordIdOf(TORGET_RINGS)]: bad } }));
      expect(setup(storage).run.state.bestS).toBeNull();
    }
  });

  it('shows the best that could be a run’s, past a first entry no run could have made', () => {
    const storage = memory(),
      id = recordIdOf(TORGET_RINGS);
    storage.setItem(
      RECORDS_KEY,
      JSON.stringify({
        v: 2,
        records: {
          [id]: [
            { value: 1, at: 1 },
            { value: 50, at: 2 },
          ],
        },
      }),
    );
    expect(setup(storage).run.state.bestS).toBe(50);
  });

  it('shows the room’s best once in a room, and your own again when you leave it, with no run between', () => {
    const records = new RecordsStore(() => memory()),
      run = new RingRun({ runner: { on: false, at: { x: 0, y: 0, z: 0 } }, groundAt: () => 0, records }, TORGET_RINGS),
      id = recordIdOf(TORGET_RINGS);
    records.offer(id, 60, RecordOrder.LOWER);
    run.step(DT);
    expect(run.state.bestS).toBe(60);
    const others = { changes: 0, entries: (of: string) => (of === id ? [{ value: 50, who: 'Ada' }] : []) };
    records.others = others; // a room joined, after the run was made at load
    run.step(DT);
    expect(run.state.bestS).toBe(50);
    records.others = null;
    run.step(DT);
    expect(run.state.bestS).toBe(60);
  });

  it('keeps the course within the plane’s remote range of its stand', () => {
    for (const r of TORGET_RINGS.rings)
      expect(Math.hypot(r.x - RC_STAND_SPOT.x, r.z - RC_STAND_SPOT.z) + LINE_UP_M).toBeLessThan(RANGE_M[ToyKind.PLANE]);
  });
});

describe('ring course HUD text', () => {
  it('shows a time as a stopwatch does', () => {
    expect(stopwatchText(0)).toBe('0:00.0');
    expect(stopwatchText(43.27)).toBe('0:43.2');
    expect(stopwatchText(65.05)).toBe('1:05.0');
  });

  it('stops at 99:59.9, and shows nothing it can’t read as 0', () => {
    expect(stopwatchText(1e9)).toBe('99:59.9');
    expect(stopwatchText(Number.POSITIVE_INFINITY)).toBe('99:59.9');
    expect(stopwatchText(Number.NaN)).toBe('0:00.0');
    expect(stopwatchText(-3)).toBe('0:00.0');
  });

  it('says a time in words for a screen reader', () => {
    expect(spokenTime(51.23)).toBe('51.2 seconds');
    expect(spokenTime(65)).toBe('1 minute 5.0 seconds');
    expect(spokenTime(130.5)).toBe('2 minutes 10.5 seconds');
  });

  it('says a finish against the best and the par', () => {
    const base = { clockS: 40, penaltyS: 0, missed: 0, parS: 45, kept: true, lapsS: [], standings: [], latestAt: null };
    expect(finishLines({ ...base, totalS: 40, bestS: 40, bestBeforeS: null, isRecord: true })).toMatchObject({
      total: '0:40.0',
      missed: 'No ring missed',
      best: 'Your first time: kept as your best',
    });
    const slow = finishLines({
      ...base,
      totalS: 50,
      penaltyS: 5,
      missed: 1,
      bestS: 40,
      bestBeforeS: 40,
      isRecord: false,
    });
    expect(slow.missed).toBe('1 missed · +5.0 s');
    expect(slow.best).toBe('Best 0:40.0');
    expect(slow.par).toBe('5.0 s over par (0:45.0)');
    // the live region's words, with no stopwatch in them
    const said = finishLines(
      { ...base, totalS: 50, penaltyS: 5, missed: 1, bestS: 40, bestBeforeS: 40, isRecord: false },
      { time: spokenTime, diff: spokenTime },
    );
    expect(said.total).toBe('50.0 seconds');
    expect(said.par).toBe('5.0 seconds over par (45.0 seconds)');
    expect([said.top, said.place]).toEqual([[], '']); // no list of one, nor of none
  });

  it('lists the top ten on the finish, the room’s with its names, and says the run’s place', () => {
    const lines = finishLines({
      clockS: 50,
      penaltyS: 0,
      missed: 0,
      parS: 45,
      kept: true,
      lapsS: [],
      totalS: 50,
      bestS: 40,
      bestBeforeS: 40,
      isRecord: false,
      standings: [
        { value: 40, who: 'Ada', at: null },
        { value: 50, who: null, at: 7 },
      ],
      latestAt: 7,
    });
    expect(lines.top).toEqual([
      { text: '1. 0:40.0 · Ada', isYours: false, isLatest: false },
      { text: '2. 0:50.0 · You (new)', isYours: true, isLatest: true },
    ]);
    expect(lines.place).toBe('2nd in the top ten');
  });
});
