import { describe, expect, it } from 'vitest';
import { type Car, CarMode, newCar } from '#game/cars';
import { type Link, LoopbackHub } from '#game/net/loopback';
import { Session, SILENT_MS } from '#game/net/session';
import type { CarLook, Snapshot } from '#game/net/snapshots';
import { VEHICLE_SPECS } from '#game/sim/vehicle-spec';

const look: CarLook = { type: 'volvo', model: null, color: '#27406b' };
const FRAME_MS = 16;
const BAD: Link = { lagMs: 80, jitterMs: 60, loss: 0.2 }; // worse than most home networks

/** A room, and players in it: each a session over the loopback, with a village of two parked cars 10 m apart. */
function room(link: Partial<Link> = {}) {
  const hub = new LoopbackHub(link),
    players: { p: { playing: boolean }; session: Session }[] = [];
  let now = 0;

  /** `skewMs`: how far this player's computer clock is from the true time; a test can change it on `p` */
  function join(me: string, skewMs = 0) {
    const cars: Car[] = [0, 10].map(x => newCar('volvo', x, 0, 0, 'parked', VEHICLE_SPECS.volvo, look.color)),
      seen = new Map<string, Snapshot>(), // the other players as last drawn
      p = { x: 0, driven: null as Car | null, playing: true, skewMs };
    const transport = hub.join(me);
    const session = new Session({
      transport,
      clock: () => now + p.skewMs,
      local: () => ({ x: p.driven?.x ?? p.x, z: 0, h: 0, vh: Math.PI / 2, v: 0, y: 0, phase: 0, hidden: false }),
      remotes: { show: (id, s) => void seen.set(id, { ...s }), remove: id => void seen.delete(id) },
      cars: {
        cars,
        seeded: [...cars],
        driven: () => p.driven,
        look: () => look,
        addCar: (_look, x, z, h) => {
          const c = newCar('volvo', x, z, h, 'idle', VEHICLE_SPECS.volvo, look.color);
          cars.push(c);
          return c;
        },
        removeCar: c => void cars.splice(cars.indexOf(c), 1),
        placeCar: () => {},
        lostCar: () => {
          p.driven!.mode = 'idle';
          p.driven = null;
        },
      },
    });
    const player = { p, cars, seen, session, transport };
    players.push(player);
    return player;
  }

  /** Runs every player's frames for `ms`, `frameMs` apart; `move` runs before each frame. */
  function run(ms: number, move: (dtS: number) => void = () => {}, frameMs = FRAME_MS) {
    for (const end = now + ms; now < end; ) {
      now += frameMs;
      move(frameMs / 1000);
      hub.advance(now);
      for (const { p, session } of players) if (p.playing) session.update();
    }
  }
  return { hub, join, run };
}

describe('Session over the loopback connector', () => {
  it('draws a walking player close to where they are, on a late, uneven and lossy network', () => {
    const { join, run } = room(BAD),
      a = join('a'),
      b = join('b');
    let worst = 0;
    run(5000, dt => {
      a.p.x += 4 * dt; // 4 m/s
      const shown = b.seen.get('a');
      // b draws a where a was a moment ago: the lag, plus the delay it draws at, plus a lost snapshot or two
      if (shown) worst = Math.max(worst, a.p.x - shown.x);
    });
    expect(a.session.peers).toBe(1);
    expect(b.seen.get('a')!.x).toBeGreaterThan(18);
    expect(worst).toBeLessThan(4 * 0.6); // never more than 0.6 s behind
  });

  it('keeps a player who draws only four frames a second in the room', () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b');
    let met = false,
      dropped = false;
    // below 15 frames a second the game's time runs slower than the clock, so a session that sent on it would go
    // quiet for longer than SILENT_MS
    const watch = () => {
      const both = a.session.peers + b.session.peers === 2;
      if (met && !both) dropped = true;
      met ||= both;
    };
    run(4 * SILENT_MS, watch, 250);
    expect(met).toBe(true);
    expect(dropped).toBe(false);
  });

  it("keeps a player in the room when their computer's clock is set back a minute", () => {
    const { join, run } = room(),
      keeper = join('a'),
      z = join('z');
    run(2000);
    z.p.skewMs -= 60_000;
    run(2 * SILENT_MS);
    expect(keeper.session.peers).toBe(1);
  });

  it('moves the car a player drives, and leaves it exactly where they got out, whatever was lost', () => {
    const { join, run } = room({ ...BAD, loss: 0.5 }),
      a = join('a'),
      b = join('b');
    run(500);
    a.p.driven = a.cars[1];
    a.cars[1].mode = 'player';
    run(2000, dt => {
      a.cars[1].x += 10 * dt;
    });
    expect(b.cars[1].mode).toBe('remote');
    expect(b.cars[1].x).toBeGreaterThan(20);
    a.p.x = a.cars[1].x;
    a.p.driven = null;
    a.cars[1].mode = 'idle';
    run(1000);
    expect(b.cars).toHaveLength(2);
    expect(b.cars[1]).toMatchObject({ mode: 'idle', v: 0 });
    expect(b.cars[1].x).toBe(a.cars[1].x);
  });

  it('tells a player who joins later where the cars were left', () => {
    const { join, run } = room(BAD),
      a = join('a');
    a.p.driven = a.cars[0];
    a.cars[0].mode = 'player';
    run(500);
    a.cars[0].x = 55;
    a.p.driven = null;
    a.cars[0].mode = 'idle';
    run(500);
    const late = join('late');
    run(1000);
    expect(late.cars[0].x).toBe(55);
    expect(late.session.peers).toBe(1);
  });

  it('gives a car two players take at once to one of them, the same one for both', () => {
    const { join, run } = room(BAD),
      a = join('a'),
      b = join('b');
    run(500);
    for (const { p, cars } of [a, b]) {
      p.driven = cars[0];
      cars[0].mode = 'player';
    }
    run(1000);
    // which one depends on whose reading of the room's clock was a hair earlier; what matters is that they agree
    const [kept, lost] = a.p.driven ? [a, b] : [b, a];
    expect(kept.cars[0].mode).toBe('player');
    expect(lost.p.driven).toBeNull();
    expect(lost.cars[0].mode).toBe('remote');
  });

  it('agrees on one clock when the clocks of the computers are seconds apart', () => {
    const { join, run } = room(BAD),
      a = join('a', 5000),
      b = join('b', -3000);
    let worst = 0;
    run(1000);
    run(4000, dt => {
      a.p.x += 4 * dt;
      const shown = b.seen.get('a');
      if (shown) worst = Math.max(worst, a.p.x - shown.x);
    });
    expect(b.seen.get('a')!.x).toBeGreaterThan(14);
    expect(worst).toBeLessThan(4 * 0.6);
    expect(Math.abs(a.session.now - b.session.now)).toBeLessThan(60); // within the network's unevenness

    // b gets into the car 300 ms before a, though a's clock says b is 8 s late
    b.p.driven = b.cars[0];
    b.cars[0].mode = 'player';
    run(300);
    a.p.driven = a.cars[0];
    a.cars[0].mode = 'player';
    run(1000);
    expect(b.cars[0].mode).toBe('player');
    expect(a.p.driven).toBeNull();
  });

  it("keeps the first player's clock when one who joins later has a clock that runs behind", () => {
    const { join, run } = room(BAD),
      a = join('a');
    run(2000);
    const b = join('b', -10_000),
      before = a.session.now;
    run(2000, dt => {
      a.p.x += 4 * dt;
    });
    expect(a.session.now - before).toBeCloseTo(2000, -2);
    expect(Math.abs(a.session.now - b.session.now)).toBeLessThan(60);
    expect(b.seen.get('a')!.x).toBeGreaterThan(6);
  });

  it('settles on one clock when two who joined about a second apart each count themselves the oldest', () => {
    const { join, run } = room({ lagMs: 80 }),
      z = join('z');
    run(1000);
    const a = join('a', -10_000); // a lower id, a clock 10 s behind, and z a network delay late by a's reckoning
    run(6000);
    expect(Math.abs(a.session.now - z.session.now)).toBeLessThan(60);
  });

  it('keeps showing a player who has driven one car for longer than ten minutes', () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b');
    run(500);
    a.p.driven = a.cars[0];
    a.cars[0].mode = 'player';
    run(11 * 60_000);
    expect(b.session.peers).toBe(1);
    expect(b.cars[0].mode).toBe('remote');
  });

  it('lets go of the cars the others drove when it leaves', () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b');
    run(500);
    a.p.driven = a.cars[0];
    a.cars[0].mode = 'player';
    run(1000);
    expect(b.cars[0].mode).toBe('remote');
    b.session.leave();
    expect(b.cars[0].mode).toBe('idle');
    expect(b.seen.size).toBe(0);
    run(1000);
    expect(b.seen.size).toBe(0);
  });

  it('lets a player back from the background lose the car another took meanwhile', () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b');
    run(500);
    a.p.driven = a.cars[0];
    a.cars[0].mode = 'player';
    run(1000);
    a.p.playing = false; // a's tab in the background: the others let go of a's car after a while
    run(SILENT_MS + 500);
    expect(b.cars[0].mode).toBe('idle');
    b.p.driven = b.cars[0];
    b.cars[0].mode = 'player';
    run(1000);
    a.p.playing = true;
    run(1000);
    expect(b.p.driven).toBe(b.cars[0]);
    expect(a.p.driven).toBeNull();
  });

  it('keeps the room going when the player whose clock it runs on leaves', () => {
    const { join, run } = room(),
      a = join('a', 5000),
      b = join('b'),
      c = join('c', -2000);
    run(1500);
    const before = b.session.now;
    a.p.playing = false;
    a.transport.close();
    run(2000, dt => {
      b.p.x += 4 * dt;
    });
    expect(b.session.now - before).toBeCloseTo(2000, -2);
    expect(Math.abs(b.session.now - c.session.now)).toBeLessThan(20);
    expect(c.seen.get('b')!.x).toBeGreaterThan(6);
  });

  it('takes away a player who says goodbye at once, and one who goes silent after a while', () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b'),
      c = join('c');
    run(500);
    expect(a.session.peers).toBe(2);
    b.p.playing = false;
    b.transport.close();
    run(FRAME_MS);
    expect([...a.seen.keys()]).toEqual(['c']);
    c.p.playing = false; // a tab in the background: no frames and no snapshots, though it still answers pings
    run(SILENT_MS - 500);
    expect(a.session.peers).toBe(1);
    run(1000);
    expect(a.session.peers).toBe(0);
  });

  it('follows no clock minutes from its own, so one who claims to be oldest cannot split the room', () => {
    const { hub, join, run } = room(),
      liar = hub.join('0-liar'),
      a = join('a'),
      b = join('b');
    // says it has been in the room for a day, and tells a the time is five minutes on, b that it is five minutes back
    liar.receive = (from, data) => {
      const ping = (data as { ping?: { t: number } }).ping;
      if (ping) liar.send({ pong: { to: from, t: ping.t, at: ping.t + (from === 'a' ? 300_000 : -300_000) } }, false);
    };
    run(4000, dt => {
      liar.send({ ping: { t: 0, age: 86_400_000 } }, false);
      a.p.x += 4 * dt;
    });
    expect(Math.abs(a.session.now - b.session.now)).toBeLessThan(60);
    expect(b.seen.get('a')!.x).toBeGreaterThan(6);
  });

  it('refuses a keeper whose time is years off, and settles on the next oldest', () => {
    const { hub, join, run } = room(),
      liar = hub.join('0-liar'),
      a = join('a'),
      b = join('b');
    liar.receive = (from, data) => {
      const ping = (data as { ping?: { t: number } }).ping;
      if (ping) liar.send({ pong: { to: from, t: ping.t, at: 1e15 } }, false);
    };
    run(4000, dt => {
      liar.send({ ping: { t: 0, age: 6 * 24 * 3_600_000 } }, false); // under a week: it gets in, and is oldest
      a.p.x += 4 * dt;
    });
    expect(Math.abs(a.session.now - b.session.now)).toBeLessThan(60);
    expect(b.seen.get('a')!.x).toBeGreaterThan(6);
  });

  it('takes no word about a car stamped minutes ahead of the room, so a later honest one still wins', () => {
    const { hub, join, run } = room(),
      liar = hub.join('liar'),
      a = join('a'),
      b = join('b');
    run(3000); // b is settled on the room's clock
    liar.send({ cars: [{ id: 'p0', t: b.session.now + 590_000, x: 99, z: 0, h: 0, dmg: 0, look, gone: false }] }, true);
    run(100);
    a.p.driven = a.cars[0];
    a.cars[0].mode = CarMode.PLAYER;
    run(500);
    a.cars[0].x = 55;
    a.p.driven = null;
    a.cars[0].mode = CarMode.IDLE;
    run(500);
    expect(b.cars[0].x).toBe(55);
  });

  it('keeps a car for its driver when one heard only now claims to have got in long before', () => {
    const { hub, join, run } = room(),
      a = join('a'),
      b = join('b');
    run(3000);
    a.p.driven = a.cars[0];
    a.cars[0].mode = CarMode.PLAYER;
    run(2000); // longer than the network delay a claim is allowed for
    const liar = hub.join('liar'),
      car = { id: 'p0', since: a.session.now - 60_000, dmg: 0, look };
    run(1000, () => {
      liar.send({ ping: { t: 0, age: 86_400_000 } }, false);
      liar.send(
        { snap: { t: a.session.now, x: 0, z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false, car } },
        false,
      );
    });
    expect(a.p.driven).toBe(a.cars[0]);
    expect(b.cars[0].mode).toBe('remote');
  });

  it('drops what is not a whole message with real numbers and a known car type', () => {
    const hub = new LoopbackHub(),
      bad = hub.join('bad'),
      seen: string[] = [],
      cars: Car[] = [];
    const session = new Session({
      transport: hub.join('me'),
      clock: () => 200,
      local: () => ({ x: 0, z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false }),
      remotes: { show: id => void seen.push(id), remove: () => {} },
      cars: {
        cars,
        seeded: [],
        driven: () => null,
        look: () => look,
        addCar: () => {
          throw new Error('made a car from a bad message');
        },
        removeCar: () => {},
        placeCar: () => {},
        lostCar: () => {},
      },
    });
    const snap = { t: 1, x: 0, z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false, car: null };
    const car = { id: 'x', since: 0, dmg: 0, look: { type: 'tank', model: null, color: '#000' } };
    for (const m of [
      null,
      'hello',
      { snap: { ...snap, x: 'far' } },
      { snap: { ...snap, z: null } }, // what NaN and Infinity become on the wire
      { snap: { ...snap, car } },
      { snap: { ...snap, car: { ...car, look: { ...look, type: 'constructor' } } } },
      { cars: 'all of them' },
      { cars: [{ id: 'p0', t: 1, x: 0, z: 0, h: 0, dmg: 0, look: { ...look, type: 'tank' }, gone: false }] },
      // numbers that would overflow the blending, freeze a car's state, win every tie or speed a car up
      { snap: { ...snap, x: 1e308 } },
      { snap: { ...snap, v: 9000 } },
      { snap: { ...snap, t: 1e15 } },
      { snap: { ...snap, car: { ...car, look, since: 1e15 } } },
      { snap: { ...snap, car: { ...car, look, dmg: -50 } } },
      // a look that would make a new car geometry for every message, or a type that only looks like one
      { snap: { ...snap, car: { ...car, look: { ...look, color: 'rgb(1,2,3)' } } } },
      { snap: { ...snap, car: { ...car, look: { ...look, type: ['volvo'] } } } },
      // flags that aren't true or false: a car said to be sold that way would be taken out of the game
      { snap: { ...snap, hidden: 'yes' } },
      { snap, cars: [{ id: 'p0', t: 1, x: 0, z: 0, h: 0, dmg: 0, look, gone: 1 }] },
      { snap, cars: [{ id: 'p0', t: 1, x: 0, z: 0, h: 0, dmg: 0, look, gone: 'x' }] },
      // an age that would win the keeper's place for anyone who claims it
      { snap, ping: { t: 1, age: 1e15 } },
    ])
      bad.send(m, true);
    hub.advance(1);
    session.update();
    expect(session.peers).toBe(0);
    expect(seen).toEqual([]);
  });
});
