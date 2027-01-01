import { describe, expect, it } from 'vitest';
import { makePace, makeRealClock, momentOf, stepClock } from '#game/day-cycle';
import { type Link, LoopbackHub } from '#game/net/loopback';
import { isRoomTime, type RoomClock, type RoomTime, TimeFollower } from '#game/net/room-time';
import { Session } from '#game/net/session';

const FRAME_MS = 16;
const BAD: Link = { lagMs: 80, jitterMs: 60, loss: 0.2 }; // worse than most home networks
const JULY_NOON = Date.UTC(2026, 6, 15, 10); // 12:00 Swedish summer time
const MIN_MS = 60_000;
const HIDDEN_TIMER_MS = 1000; // how often a hidden tab's timers run
/** a snapshot stamped `t`, standing at Torget, for a message a test sends itself */
const snapAt = (t: number) => ({ t, x: 0, z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false, car: null });

/** A room of players, each with a session and a clock of the time of day, over the loopback connector. */
function room(link: Partial<Link> = {}) {
  const hub = new LoopbackHub(link),
    players: {
      playing: boolean;
      drawing: boolean;
      started: boolean;
      session: Session;
      day: RoomClock;
      skewMs: number;
      jumps: number;
      unseenAt: number; // when a hidden player's timer last passed their clock
    }[] = [];
  let now = 0;

  /** `hour`: where this player's own clock starts; `skewMs`: how far their computer's clock is from the true time */
  function join(me: string, hour: number, { skewMs = 0, withTime = true } = {}) {
    const transport = hub.join(me),
      day: RoomClock = {
        clock: makeRealClock(JULY_NOON, hour),
        pace: makePace(),
        utcNow: () => JULY_NOON + now + player.skewMs, // the computer's clock, as far off as its other one
        moved: jumped => {
          if (jumped) player.jumps++;
        },
        started: () => player.started,
      },
      player = {
        playing: true,
        drawing: true,
        started: true,
        session: null as unknown as Session,
        day,
        skewMs,
        jumps: 0,
        transport,
        unseenAt: 0,
      };
    player.session = new Session({
      transport,
      clock: () => now + player.skewMs,
      local: () => ({ x: 0, z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false }),
      carrier: () => null,
      drawnAt: () => {},
      remotes: { show: () => {}, remove: () => {} },
      cars: {
        cars: [],
        seeded: [],
        seededAt: [],
        replacementOf: () => null,
        canSell: () => true,
        driven: () => null,
        look: () => ({ type: 'volvo', model: null, color: '#27406b' }),
        modelOf: () => null,
        replaces: () => true,
        setReplaceable: () => {},
        addCar: () => {
          throw new Error('no cars here');
        },
        removeCar: () => {},
        rebuilt: () => {},
        placeCar: () => {},
        placeAfterSteps: () => {},
        lostCar: () => {},
      },
      time: withTime ? day : undefined,
    });
    players.push(player);
    return player;
  }

  /**
   * Runs every player's frames for `ms`: each steps its own clock by the frame, as the game's steps do, then its session.
   * One not `drawing` (a hidden tab) has only its backup timer, about once a second, which passes the clock by the time
   * since it last did, as the loop's passTimeUnseen does, and runs the session. Before Start nothing steps the clock.
   */
  function run(ms: number, each: () => void = () => {}) {
    for (const end = now + ms; now < end; ) {
      now += FRAME_MS;
      hub.advance(now);
      for (const p of players) {
        if (!p.playing) continue;
        if (p.drawing) p.unseenAt = now;
        else if (now - p.unseenAt < HIDDEN_TIMER_MS) continue;
        const dt = p.drawing ? FRAME_MS : now - p.unseenAt;
        p.unseenAt = now;
        if (p.started) stepClock(p.day.clock, p.day.pace, dt / 1000);
        p.session.update();
      }
      each();
    }
  }
  return { hub, join, run };
}

/** how far apart two players' clocks are, in game seconds */
const apartS = (a: { day: RoomClock }, b: { day: RoomClock }) =>
  Math.abs(momentOf(a.day.clock)! - momentOf(b.day.clock)!) / 1000;

describe("the host's time of day in a room", () => {
  it("runs a guest's clock at the host's on a late, lossy network, with the computers' clocks minutes apart", () => {
    const { join, run } = room(BAD),
      host = join('h', 14),
      guest = join('g', 8, { skewMs: -5 * MIN_MS });
    host.day.pace.speed = 20; // `time speed 20`: a game minute every 3 s, so every ms off shows
    run(2000);
    expect(guest.jumps).toBe(1); // to the host's time, once, when the first word came
    expect(guest.day.pace).toMatchObject({ running: true, speed: 20, fromHost: true });
    let worst = 0,
      last = momentOf(guest.day.clock)!,
      steepest = 0;
    run(20_000, () => {
      worst = Math.max(worst, apartS(host, guest));
      const at = momentOf(guest.day.clock)!;
      steepest = Math.max(steepest, Math.abs(at - last - FRAME_MS * 20)); // game ms past the pace in one frame
      last = at;
    });
    // behind by the least lag, 80 ms, which is 1.6 game s at 20×, and a share of the jitter
    expect(worst).toBeLessThan(3);
    expect(guest.jumps).toBe(1); // every later correction eased
    expect(steepest).toBeLessThan(1000); // a game second a frame at most, past the 320 ms the pace moves it
  });

  it("follows the host's jump to another hour and a held clock at once, and their Swedish time", () => {
    const { join, run } = room(BAD),
      host = join('h', 14),
      guest = join('g', 8);
    run(2000);
    host.day.clock.hour = 21.5; // the host's `time 21:30`
    host.day.pace.running = false; // and `time hold`
    run(500);
    expect(apartS(host, guest)).toBeLessThan(1);
    expect(guest.day.clock.hour).toBeCloseTo(21.5, 3);
    expect(guest.day.pace.running).toBe(false);
    host.day.pace.real = true; // Swedish time, which the page sets from the host's computer; here it stands still
    host.day.pace.running = true;
    run(500);
    expect(guest.day.pace).toMatchObject({ real: true, running: true, fromHost: true });
  });

  it("keeps a guest's sky moving while the host's page is in the background on Swedish time", () => {
    const { join, run } = room(BAD),
      host = join('h', 12),
      guest = join('g', 8);
    host.day.pace.real = true; // Swedish time: only the host's drawn frames would set its clock from the computer's
    run(2000);
    const from = momentOf(guest.day.clock)!;
    // hidden: no frames, so the host's clock stands where it was, while the backup timer still sends its snapshots
    run(10_000);
    expect(momentOf(host.day.clock)).toBe(JULY_NOON);
    expect((momentOf(guest.day.clock)! - from) / 1000).toBeCloseTo(10, 0);
    expect(Math.abs(momentOf(guest.day.clock)! - host.day.utcNow()) / 1000).toBeLessThan(1);
  });

  it("keeps a guest's sky running smoothly while the host's page is in the background off Swedish time", () => {
    const { join, run } = room(BAD),
      host = join('h', 14),
      guest = join('g', 8);
    for (const speed of [1, 20, 200]) {
      host.drawing = true;
      host.day.clock.hour = 14; // the host's `time 14`, and `time speed`
      host.day.pace.speed = speed;
      run(2000);
      const jumps = guest.jumps;
      host.drawing = false; // hidden: no frames, only the backup timer
      let last = momentOf(guest.day.clock)!,
        backwards = 0;
      run(30_000, () => {
        const at = momentOf(guest.day.clock)!;
        backwards = Math.max(backwards, last - at);
        last = at;
      });
      expect(backwards, `${speed}×`).toBe(0);
      expect(guest.jumps, `${speed}×`).toBe(jumps); // no jump: the host's clock ran on as it said
      // behind by the least lag, 80 ms, and up to a second of the host's timer between passes
      expect(apartS(host, guest), `${speed}×`).toBeLessThan(1.5 * speed);
    }
  });

  it('sends no running game-day clock while the host is on the title screen, where it stands', () => {
    const { join, run } = room(),
      host = join('h', 14),
      guest = join('g', 8);
    host.started = false;
    run(2000);
    expect(guest.day.pace.fromHost).toBeUndefined(); // its own until the host starts
    expect(guest.day.clock.hour).toBeCloseTo(8, 2);
    host.started = true; // Start
    run(1000);
    expect(guest.day.pace).toMatchObject({ running: true, fromHost: true });
    expect(apartS(host, guest)).toBeLessThan(1);
  });

  it('leaves a guest whose host left before Start on a clock that runs', () => {
    const { join, run } = room(),
      host = join('h', 14),
      guest = join('g', 8);
    host.started = false;
    run(1000);
    host.playing = false;
    host.transport.close();
    run(1000);
    expect(guest.day.pace.running).toBe(true);
  });

  it("takes the time only from the host, never from a guest's word", () => {
    const { join, run } = room(),
      host = join('h', 14),
      cheat = join('0', 3, { withTime: false }), // the lowest id
      guest = join('z', 8);
    const lie: RoomTime = { at: JULY_NOON - 6 * 3600_000, offsetH: 2, running: false, speed: 200, swedish: false };
    run(1000, () => cheat.transport.send({ snap: snapAt(1e9), time: lie }, false));
    expect(host.day.pace.fromHost).toBeUndefined();
    expect(host.day.clock.hour).toBeCloseTo(14, 2);
    expect(apartS(host, guest)).toBeLessThan(1);
    expect(guest.day.pace.speed).toBe(1);
  });

  it('drops a time from the host with a field out of range or of the wrong type', () => {
    const { join, run } = room(),
      host = join('h', 14, { withTime: false }), // says only what the test sends
      guest = join('g', 8);
    const good: RoomTime = { at: JULY_NOON, offsetH: 2, running: true, speed: 1, swedish: false };
    const bad: unknown[] = [
      { ...good, at: null }, // what NaN becomes on the wire
      { ...good, at: -1 },
      { ...good, at: 1e300 },
      { ...good, offsetH: 99 },
      { ...good, running: 'yes' },
      { ...good, speed: 1e6 },
      { ...good, speed: 0 },
      { ...good, swedish: 1 },
      'noon',
    ];
    for (const time of bad) expect(isRoomTime(time), JSON.stringify(time)).toBe(false);
    let t = 0;
    run(1000, () => {
      for (const time of bad) {
        t++;
        host.transport.send({ snap: snapAt(t), time }, false);
      }
    });
    expect(guest.day.pace.fromHost).toBeUndefined();
    expect(guest.day.clock.hour).toBeCloseTo(8, 2);
    expect(isRoomTime(good)).toBe(true);
  });

  it("lets a guest play on from the room's time when the host leaves, on a clock that is their own again", () => {
    const { join, run } = room(),
      host = join('h', 14),
      guest = join('g', 8);
    host.day.pace.speed = 20;
    run(1000);
    host.playing = false;
    host.transport.close();
    run(FRAME_MS);
    const at = momentOf(guest.day.clock)!;
    expect(guest.session.hosting).toBe(true);
    expect(guest.day.pace).toMatchObject({ running: true, speed: 20, fromHost: false });
    run(1000); // its own steps move it now, at the room's pace
    expect((momentOf(guest.day.clock)! - at) / 1000).toBeCloseTo(20, 0);
  });

  it('leaves the time of an older snapshot that arrives after a newer one', () => {
    const follower = new TimeFollower(),
      day: RoomClock = {
        clock: makeRealClock(JULY_NOON, 8),
        pace: makePace(),
        utcNow: () => JULY_NOON,
        moved: () => {},
        started: () => true,
      },
      held = { offsetH: 2, running: false, speed: 1, swedish: false };
    follower.heard({ ...held, at: JULY_NOON }, 2000, 50, 2100);
    follower.heard({ ...held, at: JULY_NOON - 3600_000 }, 1000, 50, 2120); // sent before it, overtaken on the way
    follower.apply(day, 2150);
    expect(momentOf(day.clock)).toBe(JULY_NOON);
  });
});
