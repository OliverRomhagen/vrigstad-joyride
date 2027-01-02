// Multiplayer prototype (lab: multiplayer): the time of day in a room, which is the host's (#1307). The host's clock
// rides its snapshots now and then, as the moment it shows at the snapshot's stamp and how fast it runs. A guest works
// out the host's moment from that and the delay it sees on the host's snapshots (session.ts), and runs its own clock
// there by its computer's clock, not by the game's steps, whose time runs slow below 15 fps (docs/multiplayer.md, "No
// shared clock"). No three.js or DOM here.
import {
  CEST_H,
  CET_H,
  type DayClock,
  type DayPace,
  MAX_SPEED,
  MIN_SPEED,
  momentOf,
  setToUtc,
  swedishUtcOffsetH,
} from '#game/day-cycle';

// how many snapshots in a row carry the host's time after it jumps, or someone new comes in: one may be lost
const TIME_REPEATS = 3,
  // ms between two snapshots that carry it when nothing jumped: it corrects what the host's own steps lost below
  // 15 fps, and a guest who lost all of the TIME_REPEATS still follows within a second or so. About 60 bytes a second
  TIME_REFRESH_MS = 1000,
  // game ms the host's clock may be off from where its last word had it before that counts as a jump (`time 16:30`),
  // sent again at once: at 200× and a host drawing 10 frames a second its steps lose about a minute a second
  JUMP_MS = 60_000,
  // game ms a guest's clock may be off from the host's word before it jumps there instead of easing: a `time` of the
  // host's, or the first word
  SNAP_MS = 5 * 60_000,
  // ms of this computer's clock a smaller correction is eased over, so the sun never jumps: a share 1/e is left after it
  EASE_MS = 1500,
  // what a peer may say: a moment up to about the year 2286, on Swedish winter or summer time (hours ahead of UTC)
  MAX_MOMENT_MS = 1e13,
  OFFSETS_H: readonly number[] = [CET_H, CEST_H];

/** The host's clock, as a snapshot carries it. */
export interface RoomTime {
  /** the moment the host's clock shows at the snapshot's stamp, ms since 1970 UTC */
  at: number;
  /** how many hours the host's clock is ahead of UTC: Swedish winter or summer time */
  offsetH: number;
  running: boolean;
  /** how many times faster than real time it runs */
  speed: number;
  /** whether it follows Swedish time, the host's computer's clock */
  swedish: boolean;
}

/** Whether `t`, from a peer, is a whole time with every field in range. */
export const isRoomTime = (t: unknown): t is RoomTime => {
  if (!t || typeof t !== 'object') return false;
  const { at, offsetH, running, speed, swedish } = t as RoomTime;
  return (
    Number.isFinite(at) &&
    at >= 0 &&
    at <= MAX_MOMENT_MS &&
    OFFSETS_H.includes(offsetH) &&
    typeof running === 'boolean' &&
    Number.isFinite(speed) &&
    speed >= MIN_SPEED &&
    speed <= MAX_SPEED &&
    typeof swedish === 'boolean'
  );
};

/** game ms a clock that moves this way runs in one ms: Swedish time at the real pace, held not at all */
const rateOf = (t: Pick<RoomTime, 'running' | 'speed' | 'swedish'>) => (t.running ? (t.swedish ? 1 : t.speed) : 0);

/** The game's clock, as a room reads and sets it. */
export interface RoomClock {
  clock: DayClock;
  pace: DayPace;
  /**
   * this computer's clock, ms since 1970 UTC (Date.now): a host on Swedish time sends the moment from it, as a page in
   * the background draws no frames that would set the clock from it, while its snapshots still go out
   */
  utcNow(): number;
  /** the room's time moved this player's clock; `jumped` when it went there at once rather than easing */
  moved(jumped: boolean): void;
  /** whether the game has started: before Start the game moves no clock but Swedish time, which the page sets */
  started(): boolean;
}

/** As the host: which snapshots carry the time, and what it says. */
export class TimeSender {
  private left = 0; // snapshots that still carry it since it jumped
  private sentAt = Number.NEGATIVE_INFINITY; // this computer's clock when a snapshot last carried it
  private last: RoomTime | null = null; // what it said then

  /** someone new is in the room: the next snapshots carry the time */
  refresh() {
    this.left = TIME_REPEATS;
  }

  /** The host's time to go with a snapshot stamped `stamp` (ms, this computer's clock), or null when none is due. */
  due(c: RoomClock, stamp: number): RoomTime | null {
    const { pace } = c,
      swedishNow = pace.real && pace.running,
      at = swedishNow ? c.utcNow() : momentOf(c.clock);
    if (at === null) return null; // the game's own day has no moment to share
    // on the title screen a running game-day clock stands, whatever its pace says: nothing goes until Start, so a guest
    // keeps its own, and isn't left with a held clock should the host leave before Start
    if (pace.running && !swedishNow && !c.started()) return null;
    const now: RoomTime = {
        at: Math.round(at),
        offsetH: swedishNow ? swedishUtcOffsetH(at) : c.clock.real!.utcOffsetH,
        running: pace.running,
        speed: pace.speed,
        swedish: !!pace.real,
      },
      { last } = this;
    if (
      !last ||
      last.running !== now.running ||
      last.speed !== now.speed ||
      last.swedish !== now.swedish ||
      last.offsetH !== now.offsetH ||
      Math.abs(last.at + (stamp - this.sentAt) * rateOf(last) - now.at) > JUMP_MS
    )
      this.left = TIME_REPEATS;
    if (this.left <= 0 && stamp - this.sentAt < TIME_REFRESH_MS) return null;
    this.left = Math.max(0, this.left - 1);
    this.sentAt = stamp;
    this.last = now;
    return now;
  }
}

/** As a guest: the host's time as last heard, and the clock run there. */
export class TimeFollower {
  private word: RoomTime | null = null; // the newest the host said
  private wordAt = 0; // this computer's clock at that word's stamp
  private takenT = Number.NEGATIVE_INFINITY; // the host's stamp of it: a word that comes late is older, and left
  private errMs = 0; // game ms this clock still runs off the host's word, eased away from errAt
  private errAt = 0;
  private jump = false; // the next write goes straight there
  private written = Number.NaN; // the moment last written into the clock

  /**
   * The host said `time` with a snapshot stamped `t` on its clock; `delay` is the shortest gap seen lately between the
   * host's stamps and their arrival (this clock minus theirs), so the stamp was about `t + delay` here. `now`: this clock.
   */
  heard(time: RoomTime, t: number, delay: number, now: number) {
    if (t <= this.takenT) return;
    const before = this.word ? this.shownAt(now) : Number.NaN;
    this.takenT = t;
    const { at, offsetH, running, speed, swedish } = time; // the known fields only
    this.word = { at, offsetH, running, speed, swedish };
    this.wordAt = t + delay;
    const err = before - this.targetAt(now);
    if (!(Math.abs(err) <= SNAP_MS)) this.jump = true; // NaN too: the first word
    this.errMs = this.jump ? 0 : err;
    this.errAt = now;
  }

  /** the host's moment at `now`, by their last word */
  private targetAt(now: number) {
    const w = this.word!;
    return w.at + (now - this.wordAt) * rateOf(w);
  }

  /** the moment this clock shows at `now`: the host's, and what is left of the last correction */
  private shownAt(now: number) {
    return this.targetAt(now) + this.errMs * Math.exp(-(now - this.errAt) / EASE_MS);
  }

  /** Writes the host's time, as `now` (this computer's clock) has it, into the clock and its pace, when there is a word. */
  apply(c: RoomClock, now: number) {
    const w = this.word;
    if (!w) return;
    const at = this.shownAt(now),
      { pace } = c;
    pace.running = w.running;
    pace.speed = w.speed;
    pace.real = w.swedish;
    pace.fromHost = true; // the steps and this computer's clock leave it alone
    if (at === this.written) return;
    this.written = at;
    setToUtc(c.clock, at, w.offsetH);
    const { jump } = this;
    this.jump = false;
    c.moved(jump);
  }

  /**
   * No host's time any more (the host left, or this player did): the clock plays on from where the room had it, at the
   * room's pace, and is this player's own again.
   */
  release(c: RoomClock | undefined) {
    if (this.word && c) c.pace.fromHost = false;
    this.word = null;
    this.takenT = Number.NEGATIVE_INFINITY;
    this.errMs = 0;
    this.jump = false;
    this.written = Number.NaN;
  }
}
