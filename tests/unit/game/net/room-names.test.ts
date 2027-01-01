import { describe, expect, it } from 'vitest';
import { LoopbackHub } from '#game/net/loopback';
import { isNameTable, RoomNames, unnamed } from '#game/net/room-names';
import { Session } from '#game/net/session';
import type { CarLook } from '#game/net/snapshots';

const look: CarLook = { type: 'volvo', model: null, color: '#27406b' };
const FRAME_MS = 16;

/** A room of players who stand still at Torget, with no cars: each a session over the loopback, with a name of their own. */
function room() {
  const hub = new LoopbackHub();
  let now = 0;
  const players: { session: Session }[] = [];
  function join(me: string, name: string) {
    const p = { name, told: [] as string[] },
      transport = hub.join(me),
      session = new Session({
        transport,
        clock: () => now,
        local: () => ({ x: 0, z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false }),
        carrier: () => null,
        drawnAt: () => {},
        remotes: { show: () => {}, remove: () => {} },
        cars: {
          cars: [],
          seeded: [],
          seededAt: [],
          replacementOf: () => null,
          canSell: () => false,
          driven: () => null,
          look: () => look,
          modelOf: () => null,
          replaces: () => false,
          setReplaceable: () => {},
          addCar: () => {
            throw new Error('no cars in this room');
          },
          removeCar: () => {},
          rebuilt: () => {},
          placeCar: () => {},
          placeAfterSteps: () => {},
          lostCar: () => {},
        },
        names: { own: () => p.name, named: (shown, isOwn) => void p.told.push(isOwn ? `(own) ${shown}` : shown) },
      }),
      player = { p, session, transport };
    players.push(player);
    return player;
  }
  function run(ms: number) {
    for (const end = now + ms; now < end; ) {
      now += FRAME_MS;
      hub.advance(now);
      for (const { session } of players) session.update();
    }
  }
  return { join, run };
}

describe('Names in a room', () => {
  it('shows each player by the host’s table: the first to come keeps a name, the next get a number', () => {
    const { join, run } = room(),
      a = join('a', 'Mikael'),
      b = join('b', 'Mikael'),
      c = join('c', ' mikael ');
    expect(b.session.nameOf('a')).toBeNull(); // before the host has said, nobody is named
    run(1000);
    for (const { session } of [a, b, c]) {
      expect(session.nameOf('a')).toBe('Mikael');
      expect(session.nameOf('b')).toBe('Mikael 2');
      expect(session.nameOf('c')).toBe('mikael 3');
    }
    expect(b.p.told).toEqual(['Mikael 2']); // told once, for a toast
    expect(a.p.told).toEqual(['(own) Mikael']);
  });

  it('shows a name the rules refuse, or none, as Spelare n, by the order they came', () => {
    const { join, run } = room();
    join('a', '');
    const b = join('b', 'Fuck'),
      c = join('c', 'A\u202eB'); // a bidi override
    run(1000);
    expect([c.session.nameOf('a'), c.session.nameOf('b'), c.session.nameOf('c')]).toEqual([
      unnamed(1),
      unnamed(2),
      unnamed(3),
    ]);
    expect(b.p.told).toEqual(['Spelare 2']);
  });

  it('lets the host’s own name win, and a guest keeps their saved name when renamed', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada');
    run(1000);
    expect(a.session.nameOf('b')).toBe('Ada');
    a.p.name = 'Ada';
    run(1000);
    expect([b.session.nameOf('a'), b.session.nameOf('b')]).toEqual(['Ada', 'Ada 2']);
    expect(b.p.told).toEqual(['(own) Ada', 'Ada 2']);
    expect(b.p.name).toBe('Ada');
    b.p.name = 'Cissi'; // a name of their own again, heard with the next snapshots
    run(1000);
    expect(a.session.nameOf('b')).toBe('Cissi');
  });

  it('takes the names only from the host: a guest’s table, or a name it sends for another, changes nothing', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada'),
      c = join('c', 'Cissi');
    run(1000);
    b.transport.send({ names: [['a', 'Fejk']] }, true);
    b.transport.send({ name: 'Bo', from: 'c' }, true); // a `from` in the message is no sender
    run(1000);
    expect(c.session.nameOf('a')).toBe('Bo');
    expect(a.session.nameOf('c')).toBe('Cissi');
    expect(a.session.nameOf('b')).toBe('Bo 2');
  });

  it('drops a name too long, or a table too big, with the message it came in; a long name set is Spelare n', () => {
    expect(isNameTable([['a', 'Bo']])).toBe(true);
    expect(isNameTable(Array.from({ length: 100 }, (_, i) => [`p${i}`, 'Bo']))).toBe(false);
    expect(isNameTable([['a', 3]])).toBe(false);
    expect(isNameTable({ a: 'Bo' })).toBe(false);
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada');
    join('c', 'x'.repeat(200)); // sent cut short, which the rules refuse
    run(1000);
    b.transport.send({ name: 'Cissi'.repeat(20) }, true);
    run(500);
    expect([a.session.nameOf('b'), a.session.nameOf('c')]).toEqual(['Ada', unnamed(3)]);
  });

  it('keeps the names of those who left until the room ends with its host', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada'),
      c = join('c', 'Cissi');
    run(1000);
    b.session.leave();
    run(1000);
    expect([a.session.nameOf('b'), c.session.nameOf('b')]).toEqual(['Ada', 'Ada']);
    a.session.leave();
    run(100);
    expect([c.session.nameOf('a'), c.session.nameOf('b')]).toEqual([null, null]);
  });
});

describe('RoomNames', () => {
  it('keeps a key like __proto__ out of the table’s workings: ids are map keys, never object fields', () => {
    const names = new RoomNames({ me: 'host', own: () => 'Bo' });
    names.fromGuest('__proto__', 'Ada');
    names.fromGuest('constructor', 'Ada');
    expect(names.welcome()).toEqual([
      ['host', 'Bo'],
      ['__proto__', 'Ada'],
      ['constructor', 'Ada 2'],
    ]);
    expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
    const guest = new RoomNames({ me: 'g', own: () => '' });
    guest.fromHost([['__proto__', 'Ada']], null);
    expect(guest.nameOf('__proto__')).toBe('Ada');
    expect(guest.nameOf('toString')).toBeNull();
  });
});
