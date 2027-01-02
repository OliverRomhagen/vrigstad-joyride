// A course run with an RC toy (#2068): the plane's rings, or the car's gates on the ground. While the course is
// on (its toy steered, whole, with its challenge picked) it is there to run, and the first ring is its start gate.
// Passing it starts the clock; the last ring stops it, and the run's total is kept as a record (records-store.ts) beside
// the course's par. A crash or the remote put down ends a run, and picking the course again starts the next fresh. The
// rules of a run are in sim/ring-course.ts; this joins them to a toy and the records. Each player runs on their own:
// nothing of a run is sent to a room, only the top ten it made (records-store.ts). No three.js, no DOM.
import { believableTime, isShownRecord, RecordOrder, type RecordsStore, type Standing } from './records-store';
import {
  CourseEvent,
  type CourseState,
  gateAt,
  gateCount,
  newCourseState,
  type RingCourse,
  type RingPoint,
  restartCourse,
  stepCourse,
  totalTimeS,
} from './sim/ring-course';

/** What a step of a run did: a course's events, and a run ended before its last ring by a crash or the remote put down. */
export const RunEvent = { ...CourseEvent, ENDED: 'ended' } as const;
export type RunEvent = (typeof RunEvent)[keyof typeof RunEvent];

/** A finished run, as the finish panel shows it: times in s. */
export interface RunResult {
  totalS: number;
  clockS: number;
  penaltyS: number;
  missed: number;
  parS: number;
  /** s each lap took, on a course with laps */
  lapsS: readonly number[];
  /** the best total after this run, which is this run's when it is a record */
  bestS: number;
  /** the best before this run, null on the first */
  bestBeforeS: number | null;
  isRecord: boolean;
  /** false when the browser refused to save it: the best lasts only this visit */
  kept: boolean;
  /** the course's top ten after this run, yours and in a room the others' (RecordsStore.standings) */
  standings: readonly Standing[];
  /** this run's date in `standings` when it made your top ten, else null */
  latestAt: number | null;
}

/** What a run reads from the rest of the game. */
export interface RingRunDeps {
  /**
   * Who runs it: whether the course is on (its toy steered and whole, its challenge picked), and where the toy is, its
   * height above sea level, and a count of the picks made at the setup screen, so picking the course again starts it
   * fresh; read after the toys' step
   */
  runner: { readonly on: boolean; readonly at: RingPoint; readonly pick?: number };
  groundAt(x: number, z: number): number;
  records: Pick<RecordsStore, 'offer' | 'standings' | 'changes'>;
  /** each event of a run as it happens, `ring` the ring it was at (the one passed or missed), or -1 */
  heard?(event: RunEvent, ring: number): void;
}

/** The record id a course's best total is kept under. */
export const recordIdOf = (course: RingCourse) => `rings.${course.id}`;

export class RingRun {
  private readonly g: RingRunDeps;
  readonly course: RingCourse;
  readonly state: CourseState = newCourseState();
  private isFlying = false;
  private pickSeen: number | undefined; // the runner's pick this run is for
  private readonly last: RingPoint = { x: 0, y: 0, z: 0 }; // where the toy was after the step before
  private resultNow: RunResult | null = null;
  private runs = 0; // finished runs this visit, for the test hook
  private bestChanges = Number.NaN; // the records' changes the best shown was last read for

  constructor(g: RingRunDeps, course: RingCourse) {
    this.g = g;
    this.course = course;
    this.readBest();
  }

  /** Whether the course is on, so it is there to run: the HUD and the next ring's mark show. */
  get flying() {
    return this.isFlying;
  }

  /** The last finished run, until the next starts; null before one. */
  get result(): Readonly<RunResult> | null {
    return this.resultNow;
  }

  /** One fixed step, after the toys': the toy's move this step through the course. */
  step(dt: number) {
    const { runner } = this.g;
    this.readBest();
    if (!runner.on) {
      if (this.isFlying) this.end();
      return;
    }
    const p = runner.at;
    if (this.isFlying && runner.pick !== this.pickSeen) this.end(); // picked again: the toy was sent home, mid-run
    if (!this.isFlying) {
      this.pickSeen = runner.pick;
      // the remote just taken: a fresh run, from where the toy is
      this.isFlying = true;
      restartCourse(this.state);
      this.remember(p);
      return;
    }
    const s = this.state,
      ring = s.next,
      bestBefore = s.bestS,
      event = stepCourse(s, this.course, this.last, p, dt, this.g.groundAt);
    this.remember(p);
    if (event === CourseEvent.NONE) return;
    if (event === CourseEvent.STARTED) this.resultNow = null;
    if (event === CourseEvent.FINISHED) this.finish(bestBefore);
    // a miss by skipping a ring is at the ring skipped, the one that was next
    this.g.heard?.(event, ring);
  }

  /**
   * For the test hook: the ring to fly through next (0-based) with its centre (heights above sea level) and the heading
   * it's flown, the clock and penalties (s), the best total kept, and the last finished run.
   */
  get report() {
    const s = this.state,
      r = gateAt(this.course, s.next);
    return {
      flying: this.isFlying,
      started: s.started,
      next: s.next,
      nextAt: r ? { x: r.x, y: this.g.groundAt(r.x, r.z) + r.y, z: r.z, h: r.h } : null,
      rings: gateCount(this.course),
      lapsS: s.lapTimesS.map(t => Math.round(t * 100) / 100),
      clockS: Math.round(s.clockS * 100) / 100,
      penaltyS: s.penaltyS,
      missed: s.missed,
      bestS: s.bestS,
      runs: this.runs,
      result: this.resultNow,
    };
  }

  // the best shown, read again whenever the records change, a room's joining or leaving included: the first of the top
  // ten that could be a run's, the room's in a room, so a bad first entry hides none after it
  private readBest() {
    const { records } = this.g;
    if (records.changes === this.bestChanges) return;
    this.bestChanges = records.changes;
    this.state.bestS =
      records.standings(
        recordIdOf(this.course),
        RecordOrder.LOWER,
        t => believableTime(t, this.course.parTimeS) !== null,
      )[0]?.value ?? null;
  }

  private remember(p: RingPoint) {
    this.last.x = p.x;
    this.last.y = p.y;
    this.last.z = p.z;
  }

  // the last ring is behind you: the total offered as a record, and the course ready at its first ring again
  private finish(bestBefore: number | null) {
    const s = this.state,
      total = totalTimeS(s),
      id = recordIdOf(this.course),
      couldBe = (b: number) => believableTime(b, this.course.parTimeS) !== null,
      outcome = this.g.records.offer(id, total, RecordOrder.LOWER, couldBe);
    const standings = this.g.records.standings(id, RecordOrder.LOWER, couldBe),
      // a record is the first place of the top ten shown, the room's in a room, which bestBefore was the best of
      isRecord = isShownRecord(standings, outcome);
    s.bestS = standings[0]?.value ?? total;
    this.bestChanges = this.g.records.changes; // read as of this run: a total the check leaves out still shows
    this.resultNow = {
      totalS: total,
      clockS: s.clockS,
      penaltyS: s.penaltyS,
      missed: s.missed,
      parS: this.course.parTimeS,
      lapsS: [...s.lapTimesS],
      bestS: s.bestS,
      bestBeforeS: bestBefore,
      isRecord,
      kept: outcome.kept,
      standings,
      latestAt: outcome.at ?? null,
    };
    this.runs++;
    restartCourse(s);
  }

  // the toy crashed, its remote was put down or its challenge left: a run under way is over, with nothing kept
  private end() {
    this.isFlying = false;
    const wasRunning = this.state.started;
    restartCourse(this.state);
    if (wasRunning) this.g.heard?.(RunEvent.ENDED, -1);
  }
}
