import { describe, expect, it, vi } from 'vitest';
import { type Car, newCar } from '#game/cars';
import { type Link, LoopbackHub } from '#game/net/loopback';
import { MAX_ROOM, MessageRate, RateVerdict, tooBig } from '#game/net/relay-protocol';
import { RoomEvents } from '#game/net/room-events';
import { FriendGunBuilds, GUN_BUILDS_REFRESH_MS } from '#game/net/room-guns';
import { Session, type SessionDeps, SILENT_MS } from '#game/net/session';
import { type CarLook, INTERP_DELAY_MS, type Snapshot } from '#game/net/snapshots';
import { type CarHold, carry, holdCar, type PlayerState } from '#game/player';
import { Smoothing } from '#game/render/smoothing';
import { EventOrigin, GameEvents } from '#game/sim/events';
import { FixedStep, STEP_S, stepTimeMs } from '#game/sim/fixed-step';
import { GUN_BUILDS, type GunBuild, GunMuzzle } from '#game/sim/gun-builds';
import { WEAPONS, WeaponId } from '#game/sim/shots';
import { VEHICLE_SPECS } from '#game/sim/vehicle-spec';

const look: CarLook = { type: 'volvo', model: null, color: '#27406b' };
const FRAME_MS = 16;
/** a frame's move that drives the car `who` drives at 15 m/s (54 km/h) along x */
const drive = (who: { p: { driven: Car | null } }) => (dt: number) => {
  who.p.driven!.x += 15 * dt;
};
const BAD: Link = { lagMs: 80, jitterMs: 60, loss: 0.2 }; // worse than most home networks

/** A room, and players in it: each a session over the loopback, with a village of two parked cars 10 m apart. */
function room(link: Partial<Link> = {}, warn: (line: string) => void = () => {}) {
  const hub = new LoopbackHub(link),
    players: {
      p: { playing: boolean; skewMs: number; beforeStep: (() => void) | null; afterStep: (() => void) | null };
      session: Session;
      steps: FixedStep;
      lastFrameAt: number;
    }[] = [];
  let now = 0;

  /** `skewMs`: how far this player's computer clock is from the true time; a test can change it on `p`. `events`: the room's events, with the game's bus. `guns`: their gun builds and the others' */
  function join(me: string, skewMs = 0, events?: RoomEvents, guns?: SessionDeps['guns']) {
    const cars: Car[] = [0, 10].map(x => newCar('volvo', x, 0, 0, 'parked', VEHICLE_SPECS.volvo, look.color)),
      seen = new Map<string, Snapshot>(), // the other players as last drawn
      p = {
        x: 0,
        driven: null as Car | null,
        on: null as Car | null,
        playing: true,
        skewMs,
        lost: 0,
        beforeStep: null as (() => void) | null, // runs before each fixed step's stepCars, as the loop remembers poses
        afterStep: null as (() => void) | null, // runs after it, as the game's rules do
      };
    const transport = hub.join(me, warn);
    const session = new Session({
      transport,
      events,
      guns,
      clock: () => now + p.skewMs,
      local: () => ({
        x: p.driven?.x ?? p.x,
        z: p.driven?.z ?? 0,
        h: p.driven?.h ?? 0,
        vh: Math.PI / 2,
        v: 0,
        y: 0,
        phase: 0,
        hidden: false,
      }),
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
        placeAfterSteps: () => {},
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
    const player = { p, cars, seen, session, transport, getIn, getOut, steps: new FixedStep(), lastFrameAt: now };
    players.push(player);
    return player;
  }

  /** Runs every player's frames for `ms`, `frameMs` apart, with the fixed steps each frame holds, as the game's loop does; `move` runs before each frame. */
  function run(ms: number, move: (dtS: number) => void = () => {}, frameMs = FRAME_MS) {
    for (const end = now + ms; now < end; ) {
      now += frameMs;
      move(frameMs / 1000);
      hub.advance(now);
      for (const player of players) {
        const { p, session, steps } = player;
        if (!p.playing) continue;
        // the time since this player's last frame: a player who wasn't playing has a long one
        const frameS = (now - player.lastFrameAt) / 1000;
        player.lastFrameAt = now;
        for (let n = steps.advance(frameS); n > 0; n--) {
          p.beforeStep?.();
          session.stepCars(stepTimeMs(now + p.skewMs, n - 1, steps.alpha)); // as loop.ts times its steps
          p.afterStep?.();
        }
        session.update();
      }
    }
  }
  return { hub, join, run };
}

describe('Session over the loopback connector', () => {
  it('gives each player a game event from another exactly once, over a lossy network, and never sends it on', () => {
    const { join, run } = room(BAD),
      buses = ['a', 'b', 'c'].map(() => new GameEvents()),
      got = buses.map(() => [] as string[]);
    buses.forEach((bus, i) => {
      bus.on('caught', (e, origin, peer) => got[i].push(`${origin} ${peer} ${e.fineKr}`), { peers: true });
    });
    const rooms = buses.map(bus => new RoomEvents(bus, () => {}));
    join('a', 0, rooms[0]);
    join('b', 0, rooms[1]);
    join('c', 0, rooms[2]);
    run(1000);
    buses[0].emit('caught', { stars: 2, fineKr: 400, x: 120, z: -40 });
    buses[0].flush(); // the step that raised it is over: it goes with a's next snapshots
    for (let t = 0; t < 30; t++) {
      run(100);
      for (const bus of buses) bus.flush();
    }
    expect(got[0]).toEqual([`${EventOrigin.LOCAL} undefined 400`]);
    expect(got[1]).toEqual([`${EventOrigin.PEER} a 400`]);
    expect(got[2]).toEqual([`${EventOrigin.PEER} a 400`]); // from a only: b never sent it on
    expect(rooms[1].toSend()).toBeUndefined();
  });

  it('draws a player’s shots as their gun builds at the others’, a late one’s too, and forgets them when they leave', () => {
    const { join, run } = room(BAD),
      standard = GUN_BUILDS[WeaponId.ALGSTUDSARE] as GunBuild,
      mine = new Map<WeaponId, GunBuild>(),
      friends = { a: new FriendGunBuilds(), b: new FriendGunBuilds(), c: new FriendGunBuilds() },
      stock = WEAPONS.findIndex(w => w.id === WeaponId.ALGSTUDSARE);
    const a = join('a', 0, undefined, { mine: () => mine, friends: friends.a });
    join('b', 0, undefined, { mine: () => new Map(), friends: friends.b });
    run(1000);
    expect(friends.b.weaponOf('a', WeaponId.ALGSTUDSARE)).toBe(stock); // nothing refitted, nothing sent
    mine.set(WeaponId.ALGSTUDSARE, { ...standard, muzzle: GunMuzzle.SUPPRESSOR });
    run(1000);
    const fitted = friends.b.weaponOf('a', WeaponId.ALGSTUDSARE);
    expect(fitted).toBeGreaterThanOrEqual(WEAPONS.length);
    // someone new has it long before the next refresh would bring it
    join('c', 0, undefined, { mine: () => new Map(), friends: friends.c });
    run(GUN_BUILDS_REFRESH_MS / 2);
    expect(friends.c.weaponOf('a', WeaponId.ALGSTUDSARE)).toBe(fitted);
    a.session.leave();
    run(SILENT_MS + 500);
    expect(friends.b.weaponOf('a', WeaponId.ALGSTUDSARE)).toBe(stock);
  });

  it('keeps a game event once when its sender goes silent partway through its repeats and comes back', () => {
    const { join, run } = room(),
      buses = ['a', 'b'].map(() => new GameEvents()),
      got: string[] = [];
    buses[0].on('caught', (e, origin, peer) => got.push(`${origin} ${peer} ${e.fineKr}`), { peers: true });
    const rooms = buses.map(bus => new RoomEvents(bus, () => {}));
    const a = join('a', 0, rooms[0]),
      b = join('b', 0, rooms[1]);
    run(1000);
    buses[1].emit('caught', { stars: 1, fineKr: 200, x: 0, z: 0 });
    buses[1].flush();
    run(70); // one or two of its EVENT_REPEATS snapshots go out
    buses[0].flush();
    b.p.playing = false; // the tab hidden: a drops b after SILENT_MS
    run(SILENT_MS + 500);
    expect(a.session.peers).toBe(0);
    b.p.playing = true; // back: the rest of its repeats come in
    for (let t = 0; t < 10; t++) {
      run(100);
      buses[0].flush();
    }
    expect(a.session.peers).toBe(1);
    expect(got).toEqual([`${EventOrigin.PEER} b 200`]);
  });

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
      // b stands on the car as b's screen shows it, a metre to its left, carried along by each step
      b.p.on = b.cars[0];
      b.p.afterStep = () => {
        b.p.x = b.cars[0].x - 1;
      };
      const shown = a.seen.get('b');
      if (shown?.on) worst = Math.max(worst, Math.abs(shown.x - (a.cars[0].x - 1)));
    });
    expect(a.seen.get('b')!.on?.id).toBe('p0');
    // at most a frame behind the car as a draws it, against 3 m behind by where b was
    expect(worst).toBeLessThan(15 * (FRAME_MS / 1000) + 1e-6);
  });

  it("moves a friend's car on every fixed step, by the same distance when one frame runs two steps", () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b');
    run(500);
    a.getIn(a.cars[0]);
    run(1000);
    const stepped: number[] = [];
    b.p.afterStep = () => void stepped.push(b.cars[0].x);
    // frames of 33 ms: most run two steps. Moved once a frame, the car would stand still for one of them and move twice
    // as far in the other
    run(2000, drive(a), 33);
    expect(stepped.length).toBeGreaterThan(100);
    let least = Infinity,
      most = 0;
    for (let i = 20; i < stepped.length; i++) {
      const d = stepped[i] - stepped[i - 1];
      least = Math.min(least, d);
      most = Math.max(most, d);
    }
    // 15 m/s for a step is 0.25 m; snapshots carry places to the centimetre
    expect(least).toBeGreaterThan(15 * STEP_S - 0.02);
    expect(most).toBeLessThan(15 * STEP_S + 0.02);
  });

  it("puts a friend's car where its driver was a moment ago after this player's frames stall, not behind by the stall", () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b');
    run(500);
    a.getIn(a.cars[0]);
    run(1000, drive(a));
    b.p.playing = false; // half a second without a frame: a whole tab's worth of work, or a slow phone
    run(500, drive(a));
    b.p.playing = true;
    run(FRAME_MS, drive(a)); // one frame of 516 ms, which runs only four steps
    // drawn the snapshots' delay in the past, and a frame's lag on the loopback: about 2 m behind, not 9.5 m
    const behind = a.cars[0].x - b.cars[0].x;
    expect(behind).toBeGreaterThan(15 * (INTERP_DELAY_MS / 1000) - 0.5);
    expect(behind).toBeLessThan(15 * (INTERP_DELAY_MS / 1000 + 0.05));
  });

  it("carries a player standing on a friend's car and draws them on the same place on it, frame after frame", () => {
    const { join, run } = room(BAD),
      a = join('a'),
      b = join('b');
    run(500);
    a.getIn(a.cars[0]);
    run(500);
    const car = b.cars[0],
      rider: PlayerState = { x: car.x - 1, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0 },
      hold: CarHold<Car> = { car: null, x: 0, z: 0, h: 0 },
      smoothing = new Smoothing(),
      carAt = { x: 0, z: 0, h: 0 },
      riderAt = { x: 0, z: 0, h: 0 };
    holdCar(hold, car);
    // as the game's loop: where both stood is remembered, the car moves, then the step carries the rider by its move
    b.p.beforeStep = () => smoothing.remember([car, rider]);
    b.p.afterStep = () => {
      carry(rider, hold);
      holdCar(hold, car);
    };
    let worst = 0;
    // frames of 7 ms, as a 144 Hz screen draws: most run no step, and the two are drawn between their last two steps
    run(
      3000,
      dt => {
        a.p.driven!.x += 15 * dt;
        smoothing.between(car, b.steps.alpha, carAt);
        smoothing.between(rider, b.steps.alpha, riderAt);
        worst = Math.max(worst, Math.abs(riderAt.x - carAt.x + 1), Math.abs(riderAt.z - carAt.z));
      },
      7,
    );
    expect(car.x).toBeGreaterThan(30); // it drove off, with the rider on it
    expect(worst).toBeLessThan(1e-9);
  });

  it("carries a player standing on a turning friend's car round with it, on the same place on it as drawn", () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b');
    run(500);
    a.getIn(a.cars[0]);
    run(500);
    const car = b.cars[0],
      // a metre to the car's left and half a metre back, in its own frame (carry's: x right, z back, at heading 0)
      off = { x: -1, z: 0.5 },
      rider: PlayerState = {
        x: car.x - 1,
        z: car.z + 0.5,
        y: 0,
        vy: 0,
        floor: 0,
        landedMs: 0,
        h: 0.3,
        speed: 0,
        phase: 0,
      },
      hold: CarHold<Car> = { car: null, x: 0, z: 0, h: 0 },
      smoothing = new Smoothing(),
      carAt = { x: 0, z: 0, h: 0 },
      riderAt = { x: 0, z: 0, h: 0 };
    holdCar(hold, car);
    b.p.beforeStep = () => smoothing.remember([car, rider]);
    b.p.afterStep = () => {
      carry(rider, hold);
      holdCar(hold, car);
    };
    let worst = 0,
      worstH = 0;
    run(
      4000,
      dt => {
        // round a circle of 30 m at 15 m/s: its heading changes on every step
        const c = a.p.driven!;
        c.h += 0.5 * dt;
        c.x += Math.sin(c.h) * 15 * dt;
        c.z -= Math.cos(c.h) * 15 * dt;
        smoothing.between(car, b.steps.alpha, carAt);
        smoothing.between(rider, b.steps.alpha, riderAt);
        // the rider as drawn, in the car's own frame as drawn (carry turns by +h: x' = x cos - z sin)
        const dx = riderAt.x - carAt.x,
          dz = riderAt.z - carAt.z,
          cs = Math.cos(carAt.h),
          sn = Math.sin(carAt.h);
        worst = Math.max(worst, Math.hypot(dx * cs + dz * sn - off.x, -dx * sn + dz * cs - off.z));
        worstH = Math.max(worstH, Math.abs(riderAt.h - carAt.h - 0.3));
      },
      7,
    );
    expect(car.h).toBeGreaterThan(1.5); // it turned most of a quarter round and more, with the rider on it
    // both drawn straight between their last two steps: the rider's chord falls inside the car's arc by about a
    // micrometre a step at this turn, nothing anyone sees
    expect(worst).toBeLessThan(1e-4);
    expect(worstH).toBeLessThan(1e-9);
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

  it('has the one who made the room as its host, whatever the ids of those who join', () => {
    const { join, run } = room(BAD),
      c = join('c'),
      b = join('b');
    run(1000);
    expect([b.session.hosting, c.session.hosting]).toEqual([false, true]);
    const a = join('a');
    run(1000);
    expect([a.session.hosting, b.session.hosting, c.session.hosting]).toEqual([false, false, true]);
  });

  it("ignores a guest's claim to be the host, and what it says as one", () => {
    const { join, run } = room(),
      host = join('m'),
      cheat = join('0'), // the lowest id, which used to win the place between two players
      guest = join('z');
    host.getIn(host.cars[1]);
    run(1000);
    expect(guest.cars[1].mode).toBe('remote');
    const sold = [0, 1].map(i => ({ id: 'p' + i, x: 0, z: 0, h: 0, dmg: 0, look, gone: true })),
      table = [
        ['p0', '0'],
        ['p1', '0'],
      ];
    // as a guest who changed their game would say it: that they host, that the others follow them, that every car is
    // sold and that they drive both
    run(1000, () => {
      for (const hostId of ['0', 'm', 'z'])
        cheat.transport.send({ host: hostId, cars: sold, drivers: { table, settled: [['m', 99]] } }, true);
    });
    expect([host, cheat, guest].map(p => p.session.hosting)).toEqual([true, false, false]);
    for (const p of [host, guest]) {
      expect(p.cars).toHaveLength(2);
      expect(p.p.lost).toBe(0);
    }
    expect(host.p.driven).toBe(host.cars[1]);
    expect(guest.cars[1].mode).toBe('remote'); // still m's
    guest.getIn(guest.cars[0]); // and m still settles who gets a car
    run(1000);
    expect(guest.p.driven).toBe(guest.cars[0]);
    expect(host.cars[0].mode).toBe('remote');
  });

  it('keeps the host, and what they settled, while they are silent for a while', () => {
    const { join, run } = room(BAD),
      a = join('a'),
      b = join('b'),
      c = join('c');
    run(500);
    a.getIn(a.cars[1]);
    b.getIn(b.cars[0]);
    run(1000);
    a.p.playing = false; // their phone locked: nothing sent, and nothing said of leaving
    run(2 * SILENT_MS, drive(b));
    expect(b.cars[1]).toMatchObject({ mode: 'remote', v: 0 });
    expect([b.session.hosting, c.session.hosting]).toEqual([false, false]);
    expect(b.seen.has('a')).toBe(false); // not drawn meanwhile
    expect(b.seen.has('c')).toBe(true);
    a.p.playing = true;
    run(1500);
    expect([a, b, c].map(p => p.session.hosting)).toEqual([true, false, false]);
    expect(b.p.driven).toBe(b.cars[0]);
    expect(b.p.lost).toBe(0);
    expect(b.cars[1].mode).toBe('remote'); // a's, as before
    expect(a.cars[0].mode).toBe('remote');
    expect(Math.abs(a.cars[0].x - b.cars[0].x)).toBeLessThan(1);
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

  it('gives a guest the car they got into while the host was frozen, though the backlog was over the rate', () => {
    const { join, run } = room(),
      a = join('a'),
      b = join('b');
    run(1000);
    // the page of the host is frozen for 20 s, and then hears all that b sent at once: more than a burst's 200
    const held: [string, unknown][] = [],
      deliver = a.transport.receive;
    a.p.playing = false;
    a.transport.receive = (from, data) => void held.push([from, data]);
    run(18_000);
    expect(held.length).toBeGreaterThan(200);
    b.getIn(b.cars[1]); // asked past the 200th
    run(2000);
    a.transport.receive = deliver;
    for (const [from, data] of held) deliver(from, data);
    a.p.playing = true;
    run(1000);
    expect(b.p.driven).toBe(b.cars[1]);
    expect(a.cars[1].mode).toBe('remote');
  });

  it('lets a player who drove off alone keep their car when they join a room another player made', () => {
    const { hub, join, run } = room(BAD),
      b = join('b');
    b.getIn(b.cars[0]);
    run(2000, dt => {
      b.cars[0].x = Math.min(60, b.cars[0].x + 40 * dt);
    });
    const a = join('a');
    hub.maker = 'a'; // as over WebRTC, where b hosts alone until they accept a's invite: b asks a for the car it drives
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

  it('ends the room when the host leaves: each plays on alone, with the cars where they stood', () => {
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
    c.getIn(c.cars[1]);
    run(500);
    a.p.playing = false;
    a.transport.close();
    run(1000);
    expect([b.session.hosting, c.session.hosting]).toEqual([true, true]);
    expect([b.session.peers, c.session.peers]).toEqual([0, 0]);
    expect([b.seen.size, c.seen.size]).toEqual([0, 0]);
    expect(c.cars[0].x).toBe(30);
    expect(c.p.driven).toBe(c.cars[1]); // keeps the car they sat in
    expect(b.cars[1].mode).toBe('idle'); // where nobody is in it for b
    c.getOut();
    c.p.x = 30;
    c.getIn(c.cars[0]);
    run(1000);
    expect(c.p.driven).toBe(c.cars[0]);
    expect(b.cars[0].mode).toBe('idle');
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
        placeAfterSteps: () => {},
        lostCar: () => {},
      },
    });
    const snap = { t: 1, x: 0, z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false, car: null },
      car = { id: 'x', dmg: 0, look: { type: 'tank', model: null, color: '#000' } },
      rest = { id: 'p0', x: 0, z: 0, h: 0, dmg: 0, look, gone: false };
    for (const m of [
      null,
      'hello',
      { snap: { ...snap, x: 'far' } },
      { snap: { ...snap, z: null } }, // what NaN and Infinity become on the wire
      { snap: { ...snap, car } },
      { snap: { ...snap, car: { ...car, look: { ...look, type: 'constructor' } } } },
      { cars: 'all of them' },
      { cars: [{ ...rest, look: { ...look, type: 'tank' } }] },
      // a toy, which travels in the toys' own messages (net/toys.ts), never as a car someone drives
      { snap: { ...snap, car: { ...car, look: { ...look, type: 'rc' } } } },
      // the bus, which only stands at its stop
      { snap: { ...snap, car: { ...car, look: { ...look, type: 'buss' } } } },
      // numbers that would overflow the blending or speed a car up
      { snap: { ...snap, x: 1e308 } },
      { snap: { ...snap, v: 9000 } },
      { snap: { ...snap, car: { ...car, look, dmg: -50 } } },
      // a look that would make a new car geometry for every message, or a type that only looks like one
      { snap: { ...snap, car: { ...car, look: { ...look, color: 'rgb(1,2,3)' } } } },
      { snap: { ...snap, car: { ...car, look: { ...look, type: ['volvo'] } } } },
      // flags that aren't true or false: a car said to be sold that way would be taken out of the game
      { snap: { ...snap, hidden: 'yes' } },
      // a place on a car far off it, or no place at all
      { snap: { ...snap, on: { id: 'p0', x: 1e6, z: 0, y: 0, h: 0 } } },
      { snap: { ...snap, on: 'roof' } },
      { snap, cars: [{ ...rest, gone: 1 }] },
      { snap, cars: [{ ...rest, gone: 'x' }] },
      // requests and tables that aren't counted or paired as they should be
      { snap, enter: { seq: -1, car: { ...car, look }, x: 0, z: 0, h: 0 } },
      { snap, enter: { seq: 0.5, car: { ...car, look }, x: 0, z: 0, h: 0 } },
      { snap, exit: { seq: 1, rest: { ...rest, gone: 'no' } } },
      { snap, drivers: { table: [['p0']], settled: [] } },
      { snap, drivers: { table: [], settled: [['me', 'one']] } },
    ])
      bad.send(m, true);
    hub.advance(1);
    session.update();
    expect(session.peers).toBe(0);
    expect(seen).toEqual([]);
  });

  it("drops a flooding peer's messages past the relay's rate, says so once, and keeps the room in step", () => {
    const warn = vi.fn(),
      { hub, join, run } = room({}, warn),
      a = join('a'),
      b = join('b'),
      flooder = hub.join('flooder');
    run(1000);
    let x = 0; // where the flooder says it is: one step further with each message, 1 ms apart by its own clock
    const flood = (n: number) => {
      const still = { z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false, car: null };
      for (let i = 0; i < n; i++) {
        x++;
        flooder.send({ snap: { ...still, x: x / 100, t: x } }, true);
      }
    };
    flood(200); // the whole of a burst's allowance, at once
    run(2100); // and time to have it back
    expect([a, b].map(p => p.seen.get('flooder')!.x)).toEqual([2, 2]);
    expect(warn).not.toHaveBeenCalled();
    flood(201); // one over
    run(500);
    expect([a, b].map(p => p.seen.get('flooder')!.x)).toEqual([4, 4]); // the 400th, not the 401st
    expect(warn).toHaveBeenCalledTimes(2); // once in each window
    // the flood goes on, 10 times over the rate, while a guest drives a car, leaves it, and the host takes it
    b.getIn(b.cars[1]);
    run(2000, dt => {
      b.cars[1].x += 10 * dt;
      flood(16);
    });
    expect(a.cars[1].mode).toBe('remote');
    b.getOut();
    run(500, () => flood(16));
    expect(a.cars[1].mode).toBe('idle');
    expect(Math.abs(a.cars[1].x - b.cars[1].x)).toBeLessThanOrEqual(0.0051);
    a.getIn(a.cars[1]);
    run(500, () => flood(16));
    expect(b.cars[1].mode).toBe('remote');
    expect(a.p.lost + b.p.lost).toBe(0);
    expect(a.session.hosting).toBe(true);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  // Each guest keeps within the rate the relay lets a player send at. What the host answers mustn't pass it, or the
  // relay cuts the host off and the room ends
  it.each([
    ['taking and selling a new car with every message', { sells: true, handsOver: 0 }],
    ['leaving new cars, and handing over ten with every message', { sells: false, handsOver: 10 }],
  ])('answers a full room of guests, all but two %s, within the relay’s rate', (_name, { sells, handsOver }) => {
    const ANSWER_MS = 1000;
    const { hub, join, run } = room(),
      host = join('m'),
      honest = join('z'),
      watcher = join('y'), // hears of it only from the host
      cheats = Array.from({ length: MAX_ROOM - 3 }, (_, i) => hub.join('c' + i)),
      rate = new MessageRate(0),
      send = host.transport.send;
    let now = 0,
      sent = 0,
      over = 0;
    host.transport.send = (m, reliable) => {
      sent++;
      if (rate.take(now) !== RateVerdict.PASS) over++;
      if (tooBig(JSON.stringify(m))) over++;
      send(m, reliable);
    };
    run(500);
    const snap = { x: 0, z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false, car: null };
    let n = 0;
    const attack = (id: string) => {
      const long = '\u0001'.repeat(65), // the longest names a session takes: six bytes a character as JSON
        car = { id: long + id + n, dmg: 0, look: { ...look, model: long } },
        at = { x: 0, z: 0, h: 0 },
        rest = { ...car, ...at, gone: sells };
      return {
        cars: Array.from({ length: handsOver }, (_, i) => ({ ...rest, id: rest.id + '.' + i })),
        enter: { seq: 2 * n, car, ...at },
        exit: { seq: 2 * n + 1, rest },
      };
    };
    const flood = () => {
      now += 10;
      n++;
      // 100 a second each; and every 4 s each goes quiet for long enough to be let go, and is welcomed again
      cheats.forEach((c, i) => {
        if ((now + i * 100) % 8000 < 4000) c.send({ snap: { ...snap, t: now }, ...attack('c' + i) }, true);
      });
    };
    run(5000, flood, 10);
    const [car, sold] = honest.cars,
      seen = [host, watcher].map(p => p.cars[0]);
    for (let i = 0; i < 2; i++) {
      honest.getIn(car);
      run(ANSWER_MS, flood, 10);
      expect(honest.p.driven).toBe(car);
      expect(seen.map(c => c.mode)).toEqual(['remote', 'remote']);
      car.x += 5;
      run(200, flood, 10);
      honest.getOut();
      run(ANSWER_MS, flood, 10);
      expect(seen.map(c => c.mode)).toEqual(['idle', 'idle']);
      expect(seen.map(c => c.x)).toEqual([car.x, car.x]);
    }
    const shared = [host, watcher].map(p => p.cars[1]);
    honest.getIn(sold);
    run(ANSWER_MS, flood, 10);
    honest.cars.splice(honest.cars.indexOf(sold), 1);
    honest.getOut();
    run(ANSWER_MS, flood, 10);
    expect([host, watcher].map((p, i) => p.cars.includes(shared[i]))).toEqual([false, false]);
    expect(honest.p.lost).toBe(0);
    expect(over).toBe(0);
    expect(sent / (now / 1000)).toBeLessThan(50); // a second, against the relay's 100
  });
});
