import { describe, expect, it } from 'vitest';
import { type Car, newCar } from '#game/cars';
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
      p = { x: 0, driven: null as Car | null, on: null as Car | null, playing: true, skewMs, lost: 0 };
    const transport = hub.join(me);
    const session = new Session({
      transport,
      clock: () => now + p.skewMs,
      local: () => ({ x: p.driven?.x ?? p.x, z: 0, h: 0, vh: Math.PI / 2, v: 0, y: 0, phase: 0, hidden: false }),
      carrier: () => (p.on ? { car: p.on, above: 0 } : null),
      drawnAt: (c, out) => void Object.assign(out, { x: c.x, z: c.z, h: c.h }),
      remotes: { show: (id, s) => void seen.set(id, { ...s }), remove: id => void seen.delete(id) },
      cars: {
        cars,
        seeded: [...cars],
        seededAt: cars.map(c => ({ x: c.x, z: c.z, h: c.h, dmg: c.dmg })),
        replacementOf: () => null,
        canSell: () => true,
        driven: () => p.driven,
        look: () => look,
        modelOf: () => null,
        replaces: () => true,
        setReplaceable: () => {},
        addCar: (_look, x, z, h) => {
          const c = newCar('volvo', x, z, h, 'idle', VEHICLE_SPECS.volvo, look.color);
          cars.push(c);
          return c;
        },
        removeCar: c => void cars.splice(cars.indexOf(c), 1),
        rebuilt: () => {},
        placeCar: () => {},
        lostCar: () => {
          p.lost++;
          p.driven!.mode = 'idle';
          p.driven = null;
        },
      },
    });
    const getIn = (c: Car) => {
      p.driven = c;
      c.mode = 'player';
    };
    const getOut = () => {
      p.driven!.mode = 'idle';
      p.x = p.driven!.x;
      p.driven = null;
    };
    const player = { p, cars, seen, session, transport, getIn, getOut };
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

  it("draws a player riding on a car on its roof on the driver's screen, not where the car was a moment ago", () => {
    const { join, run } = room(BAD),
      a = join('a'),
      b = join('b');
    run(500);
    a.getIn(a.cars[0]);
    run(500);
    let worst = 0;
    run(3000, dt => {
      a.p.driven!.x += 15 * dt; // 54 km/h
      // b stands on the car as b's screen shows it, a metre to its left
      b.p.on = b.cars[0];
      b.p.x = b.cars[0].x - 1;
      const shown = a.seen.get('b');
      if (shown?.on) worst = Math.max(worst, Math.abs(shown.x - (a.cars[0].x - 1)));
    });
    expect(a.seen.get('b')!.on?.id).toBe('p0');
    // at most a frame behind the car as a draws it, against 3 m behind by where b was
    expect(worst).toBeLessThan(15 * (FRAME_MS / 1000) + 1e-6);
  });

  it('sends a player on a car the room does not share, such as traffic, by where they are', () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b');
    b.p.on = newCar('volvo', 50, 0, 0, 'ai', VEHICLE_SPECS.volvo, look.color);
    b.p.x = 50;
    run(1000);
    expect(a.seen.get('b')!.on).toBeNull();
    expect(a.seen.get('b')!.x).toBe(50);
  });

  it("draws a player as smoothly when the two computers' clocks are minutes apart", () => {
    const { join, run } = room(BAD),
      a = join('a', 7 * 60_000),
      b = join('b', -3 * 60_000);
    let worst = 0;
    run(5000, dt => {
      a.p.x += 4 * dt;
      const shown = b.seen.get('a');
      if (shown) worst = Math.max(worst, a.p.x - shown.x);
    });
    expect(b.seen.get('a')!.x).toBeGreaterThan(18);
    expect(worst).toBeLessThan(4 * 0.6);
  });

  // BAD loses and reorders some, which the relay's WebSocket never does; the lossless one is what the relay gives
  it.each([
    ['a late, uneven and lossy network', BAD],
    ['a late network that loses nothing', { lagMs: 80 }],
  ])(
    'catches up at once, never backwards, when a stalled downlink brings seconds of snapshots in one go, on %s',
    (_name, link) => {
      const { join, run } = room(link),
        a = join('a'),
        b = join('b');
      // b's downlink stalls, as a phone's can, then hands over everything it held, in order, in one go: the relay
      // passes every snapshot on, without skipping any for a slow player
      const STALL_MS = 2400, // under SILENT_MS, so b still counts a as in the room
        held: [string, unknown][] = [],
        deliver = b.transport.receive;
      let stalled = false;
      b.transport.receive = (from, data) => (stalled ? void held.push([from, data]) : deliver(from, data));
      const walk = (dt: number) => {
        a.p.x += 4 * dt; // 4 m/s
      };
      run(2000, walk);
      stalled = true;
      run(STALL_MS, walk);
      expect(held.length).toBeGreaterThan(20); // seconds of snapshots, not a few
      // each frame reads what the frame before drew, then delivers: everything held comes in the first frame
      let last = b.seen.get('a')!.x, // where the stall left a drawn
        released = false,
        back = 0, // the furthest a was drawn going backwards from one frame to the next
        worst = 0; // the furthest behind a was drawn after the burst
      run(1500, dt => {
        if (released) {
          const shown = b.seen.get('a')!.x;
          back = Math.max(back, last - shown);
          worst = Math.max(worst, a.p.x - shown);
          last = shown;
        }
        walk(dt);
        if (!released) {
          stalled = false;
          for (const [from, data] of held.splice(0)) deliver(from, data);
          released = true;
        }
      });
      expect(back).toBe(0);
      expect(worst).toBeLessThan(4 * 0.6);
    },
  );

  // Fails today: the delay a player is drawn at is the least seen in the last DELAY_WINDOW_MS, so when the old, shorter
  // delays leave the window it grows by the whole queue in one frame, and the time drawn steps back as far. Here by
  // 0.16 m, as these players send no speed and so aren't drawn coasting ahead; a car at 30 m/s jumped 8.7 m. Skipped
  // until the time drawn can't go backwards (#1901)
  it.skip('never draws a player backwards when the downlink stays late after a stall', () => {
    const { join, run } = room({ lagMs: 80 }),
      a = join('a'),
      b = join('b');
    const QUEUE_MS = 600, // from the stall on, everything reaches b this much later: a queue that doesn't drain
      held: [number, string, unknown][] = [],
      deliver = b.transport.receive;
    let t = 0,
      queued = false;
    b.transport.receive = (from, data) => (queued ? void held.push([t + QUEUE_MS, from, data]) : deliver(from, data));
    const walk = (dt: number) => {
      a.p.x += 4 * dt; // 4 m/s
      t += dt * 1000;
      while (held.length && held[0][0] <= t) {
        const [, from, data] = held.shift()!;
        deliver(from, data);
      }
    };
    run(2000, walk);
    queued = true;
    let last = b.seen.get('a')!.x,
      back = 0;
    run(6000, dt => {
      walk(dt);
      const shown = b.seen.get('a')!.x;
      back = Math.max(back, last - shown);
      last = shown;
    });
    expect(back).toBeLessThan(0.1);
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

  it('makes one host of two players who meet, the same one for both, and a third joins them', () => {
    const { join, run } = room(BAD),
      b = join('b'),
      c = join('c');
    run(1000);
    expect([b.session.hosting, c.session.hosting]).toEqual([true, false]); // two alone: the lower id keeps it
    const a = join('a'); // a lower id, but alone: the host with a guest keeps the place
    run(1000);
    expect([a.session.hosting, b.session.hosting, c.session.hosting]).toEqual([false, true, false]);
  });

  it('moves the car a player drives, and leaves it where they got out to the centimetre, whatever was lost', () => {
    const { join, run } = room({ ...BAD, loss: 0.5 }),
      a = join('a'),
      b = join('b');
    run(500);
    for (const guestFirst of [true, false]) {
      const [driver, other] = guestFirst ? [b, a] : [a, b];
      driver.getIn(driver.cars[1]);
      run(2000, dt => {
        driver.cars[1].x += 10 * dt;
      });
      expect(other.cars[1].mode).toBe('remote');
      expect(other.cars[1].x).toBeGreaterThan(20);
      driver.getOut();
      run(1000);
      expect(other.cars).toHaveLength(2);
      expect(other.cars[1]).toMatchObject({ mode: 'idle', v: 0 });
      // sent to the centimetre: the driver keeps their own car where it stopped
      expect(Math.abs(other.cars[1].x - driver.cars[1].x)).toBeLessThanOrEqual(0.0051);
    }
  });

  it('sends what it says rounded, keeps its own numbers, and is still drawn within a centimetre', () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b'),
      sent: { snap?: Snapshot; cars?: { x: number; z: number; h: number; dmg: number }[] }[] = [],
      send = a.transport.send;
    a.transport.send = (m, reliable) => {
      sent.push(m as (typeof sent)[number]);
      send(m, reliable);
    };
    const toCm = (v: number) => Number.isInteger(Math.round(v * 100 * 1e6) / 1e6);
    const toMrad = (v: number) => Number.isInteger(Math.round(v * 1000 * 1e6) / 1e6);
    run(500);
    const car = a.cars[1];
    a.getIn(car);
    car.h = 0.123456789;
    car.dmg = 12.3456789;
    run(1000, dt => {
      car.x += Math.PI * dt;
    });
    a.getOut();
    a.p.x += 1 / 3;
    run(1000, () => {}, FRAME_MS + 1 / 7); // a clock with fractions of a millisecond
    const snaps = sent.flatMap(m => (m.snap ? [m.snap] : []));
    expect(snaps.some(s => s.car)).toBe(true);
    for (const s of snaps) {
      expect(Number.isInteger(s.t)).toBe(true);
      for (const v of [s.x, s.z, s.y, s.v]) expect(toCm(v)).toBe(true);
      for (const v of [s.h, s.vh, s.phase]) expect(toMrad(v)).toBe(true);
      if (s.car) expect(s.car.dmg).toBe(12.34); // rounded down
    }
    const left = sent.flatMap(m => m.cars ?? []);
    expect(left.length).toBeGreaterThan(0);
    for (const r of left)
      expect([toCm(r.x), toCm(r.z), toMrad(r.h), r.dmg === 12.34]).toEqual([true, true, true, true]);
    // the sender's own are as they were
    expect(car.h).toBe(0.123456789);
    expect(car.dmg).toBe(12.3456789);
    expect(toCm(car.x)).toBe(false);
    // and the others draw them within a centimetre
    expect(Math.abs(b.seen.get('a')!.x - a.p.x)).toBeLessThanOrEqual(0.0051);
    expect(Math.abs(b.cars[1].x - car.x)).toBeLessThanOrEqual(0.0051);
    expect(Math.abs(b.cars[1].h - car.h)).toBeLessThanOrEqual(0.00051);
  });

  it('tells a player who joins later where the cars were left', () => {
    const { join, run } = room(BAD),
      a = join('a'),
      b = join('b');
    run(500);
    b.getIn(b.cars[0]); // a guest's car: the host keeps where it was left
    run(500, dt => {
      b.cars[0].x = Math.min(55, b.cars[0].x + 40 * dt);
    });
    run(500, dt => {
      b.cars[0].x = Math.min(55, b.cars[0].x + 40 * dt);
    });
    b.getOut();
    run(500);
    const late = join('late');
    run(1000);
    expect(late.cars[0].x).toBe(b.cars[0].x);
    expect(late.cars[0].x).toBeGreaterThan(40);
    expect(late.session.peers).toBe(2);
    expect(a.session.hosting).toBe(true);
  });

  it('gives a car two players take at once to one of them, the same one for both', () => {
    const { join, run } = room(BAD),
      a = join('a'),
      b = join('b');
    run(500);
    a.getIn(a.cars[0]);
    b.getIn(b.cars[0]);
    run(1000);
    // the host's own request reached its table first
    expect(a.p.driven).toBe(a.cars[0]);
    expect(b.p.driven).toBeNull();
    expect(b.p.lost).toBe(1);
    expect(b.cars[0].mode).toBe('remote');
  });

  it('gives a car to the guest whose request reached the host first', () => {
    const { join, run } = room({ lagMs: 40 }),
      a = join('a'),
      b = join('b');
    run(500);
    b.getIn(b.cars[0]);
    run(60); // b's request is at the host, b's first snapshot in the car not yet drawn there
    a.getIn(a.cars[0]);
    run(1000);
    expect(a.p.driven).toBeNull();
    expect(a.p.lost).toBe(1);
    expect(b.p.driven).toBe(b.cars[0]);
    expect(a.cars[0].mode).toBe('remote');
  });

  it('keeps a guest in their car when a table about another car overtakes their request', () => {
    const { join, run } = room({ lagMs: 40 }),
      a = join('a'),
      b = join('b');
    run(500);
    b.getIn(b.cars[0]);
    a.getIn(a.cars[1]); // the host's table goes out before b's request arrives
    run(1000);
    expect(b.p.driven).toBe(b.cars[0]);
    expect(a.p.driven).toBe(a.cars[1]);
    expect(b.p.lost + a.p.lost).toBe(0);
  });

  it('lets a player who drove off alone keep their car when another player joins and hosts', () => {
    const { join, run } = room(BAD),
      b = join('b');
    b.getIn(b.cars[0]);
    run(2000, dt => {
      b.cars[0].x = Math.min(60, b.cars[0].x + 40 * dt);
    });
    const a = join('a'); // alone too, with the lower id: b gives way, and asks a for the car it drives
    run(1500);
    expect([a.session.hosting, b.session.hosting]).toEqual([true, false]);
    expect(b.p.driven).toBe(b.cars[0]);
    expect(b.p.lost).toBe(0);
    expect(a.cars[0].mode).toBe('remote');
    expect(a.cars[0].x).toBeGreaterThan(55);
  });

  it('keeps showing a player who has driven one car for longer than ten minutes', () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b');
    run(500);
    a.getIn(a.cars[0]);
    run(11 * 60_000);
    expect(b.session.peers).toBe(1);
    expect(b.cars[0].mode).toBe('remote');
  });

  it('lets go of the cars the others drove when it leaves', () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b');
    run(500);
    a.getIn(a.cars[0]);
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
    b.getIn(b.cars[0]);
    run(1000);
    b.p.playing = false; // b's tab in the background: the host lets go of b's car after a while
    run(SILENT_MS + 500);
    expect(a.cars[0].mode).toBe('idle');
    a.getIn(a.cars[0]);
    run(1000);
    b.p.playing = true;
    run(1000);
    expect(a.p.driven).toBe(a.cars[0]);
    expect(b.p.driven).toBeNull();
    expect(a.session.hosting).toBe(true);
  });

  it('carries on with the cars where they stood when the host leaves, and the guest hosts', () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b'),
      c = join('c');
    run(1000);
    b.getIn(b.cars[0]);
    run(1000, dt => {
      b.cars[0].x = Math.min(30, b.cars[0].x + 40 * dt);
    });
    b.getOut();
    run(500);
    a.p.playing = false;
    a.transport.close();
    run(1000);
    expect([b.session.hosting, c.session.hosting]).toEqual([true, false]);
    expect(c.cars[0].x).toBe(30);
    c.p.x = 30;
    run(500);
    c.getIn(c.cars[0]);
    run(1000);
    expect(c.p.driven).toBe(c.cars[0]);
    expect(b.cars[0].mode).toBe('remote');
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
    c.p.playing = false; // a tab in the background: no frames and no snapshots
    run(SILENT_MS - 500);
    expect(a.session.peers).toBe(1);
    run(1000);
    expect(a.session.peers).toBe(0);
  });

  it('settles two hosts who gave way to each other at once on the lower id of the two', () => {
    // a and b host a guest each; each hears the other's guest but not its own yet, so each counts the other as
    // followed by more, and follows them
    const crossed = (me: string, other: string, othersGuest: string) => {
      const hub = new LoopbackHub(),
        session = new Session({
          transport: hub.join(me),
          clock: () => 0,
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
            look: () => look,
            modelOf: () => null,
            replaces: () => true,
            setReplaceable: () => {},
            addCar: () => {
              throw new Error('no car is made here');
            },
            removeCar: () => {},
            rebuilt: () => {},
            placeCar: () => {},
            lostCar: () => {},
          },
        }),
        from = (id: string, host: string) => hub.join(id).send({ host }, true);
      from(othersGuest, other);
      from(other, other);
      hub.advance(1);
      expect(session.hosting).toBe(false); // gave way
      from(other, me); // and the other gave way to this one
      hub.advance(2);
      return session.hosting;
    };
    expect(crossed('a', 'b', 'c')).toBe(true);
    expect(crossed('b', 'a', 'd')).toBe(false);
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
      carrier: () => null,
      drawnAt: () => {},
      remotes: { show: id => void seen.push(id), remove: () => {} },
      cars: {
        cars,
        seeded: [],
        seededAt: [],
        replacementOf: () => null,
        canSell: () => true,
        driven: () => null,
        look: () => look,
        modelOf: () => null,
        replaces: () => true,
        setReplaceable: () => {},
        addCar: () => {
          throw new Error('made a car from a bad message');
        },
        removeCar: () => {},
        rebuilt: () => {},
        placeCar: () => {},
        lostCar: () => {},
      },
    });
    const host = 'bad',
      snap = { t: 1, x: 0, z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false, car: null },
      car = { id: 'x', dmg: 0, look: { type: 'tank', model: null, color: '#000' } },
      rest = { id: 'p0', x: 0, z: 0, h: 0, dmg: 0, look, gone: false };
    for (const m of [
      null,
      'hello',
      { snap }, // whose word they follow is missing
      { host, snap: { ...snap, x: 'far' } },
      { host, snap: { ...snap, z: null } }, // what NaN and Infinity become on the wire
      { host, snap: { ...snap, car } },
      { host, snap: { ...snap, car: { ...car, look: { ...look, type: 'constructor' } } } },
      { host, cars: 'all of them' },
      { host, cars: [{ ...rest, look: { ...look, type: 'tank' } }] },
      // a toy (lab rc), which a player without the lab has no model for
      { host, snap: { ...snap, car: { ...car, look: { ...look, type: 'rc' } } } },
      // numbers that would overflow the blending or speed a car up
      { host, snap: { ...snap, x: 1e308 } },
      { host, snap: { ...snap, v: 9000 } },
      { host, snap: { ...snap, car: { ...car, look, dmg: -50 } } },
      // a look that would make a new car geometry for every message, or a type that only looks like one
      { host, snap: { ...snap, car: { ...car, look: { ...look, color: 'rgb(1,2,3)' } } } },
      { host, snap: { ...snap, car: { ...car, look: { ...look, type: ['volvo'] } } } },
      // flags that aren't true or false: a car said to be sold that way would be taken out of the game
      { host, snap: { ...snap, hidden: 'yes' } },
      // a place on a car far off it, or no place at all
      { host, snap: { ...snap, on: { id: 'p0', x: 1e6, z: 0, y: 0, h: 0 } } },
      { host, snap: { ...snap, on: 'roof' } },
      { host, snap, cars: [{ ...rest, gone: 1 }] },
      { host, snap, cars: [{ ...rest, gone: 'x' }] },
      // requests and tables that aren't counted or paired as they should be
      { host, snap, enter: { seq: -1, car: { ...car, look }, x: 0, z: 0, h: 0 } },
      { host, snap, enter: { seq: 0.5, car: { ...car, look }, x: 0, z: 0, h: 0 } },
      { host, snap, exit: { seq: 1, rest: { ...rest, gone: 'no' } } },
      { host, snap, drivers: { table: [['p0']], settled: [] } },
      { host, snap, drivers: { table: [], settled: [['me', 'one']] } },
    ])
      bad.send(m, true);
    hub.advance(1);
    session.update();
    expect(session.peers).toBe(0);
    expect(seen).toEqual([]);
  });
});
