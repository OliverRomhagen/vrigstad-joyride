import { describe, expect, it } from 'vitest';
import { isNameTable, RoomNames, unnamed } from '#game/net/room-names';
import { room } from './room-fixture';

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

  it('shows a name the rules refuse, or none, as Player n, by the order they came', () => {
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
    expect(b.p.told).toEqual(['Player 2']);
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
    b.p.name = 'Cissi'; // a name of their own again, heard with the next snapshots: the host takes a change every 2 s
    run(3000);
    expect(a.session.nameOf('b')).toBe('Cissi');
  });

  it('takes the names only from the host: a guest’s table, or a name it sends for another, changes nothing', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada'),
      c = join('c', 'Cissi');
    run(2500); // past the 2 s the host waits between two names of one guest
    b.transport.send({ names: [['a', 'Fejk']] }, true);
    b.transport.send({ name: 'Bo', from: 'c' }, true); // a `from` in the message is no sender
    run(1000);
    expect(c.session.nameOf('a')).toBe('Bo');
    expect(a.session.nameOf('c')).toBe('Cissi');
    expect(a.session.nameOf('b')).toBe('Bo 2');
  });

  it('drops a name too long, or a table too big, with the message it came in; a long name set is Player n', () => {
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

  it('forgets the name of one who left, and every name when the room ends with its host', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada'),
      c = join('c', 'Cissi');
    run(1000);
    b.session.leave();
    run(1000);
    expect([a.session.nameOf('b'), c.session.nameOf('b'), c.session.nameOf('a')]).toEqual([null, null, 'Bo']);
    a.session.leave();
    run(100);
    expect([c.session.nameOf('a'), c.session.nameOf('b')]).toEqual([null, null]);
  });
  it('takes back a name told in a room once the host leaves it', () => {
    const { join, run } = room(),
      a = join('a', 'Mikael'),
      b = join('b', 'Mikael');
    run(1000);
    expect(b.p.told).toEqual(['Mikael 2']);
    a.session.leave();
    run(1000);
    expect(b.p.told).toEqual(['Mikael 2', '(own) ']); // nobody shows them as Mikael 2 any more
  });
});

describe('RoomNames', () => {
  it('takes a guest’s change of name at most once every 2 s, their first at once', () => {
    const names = new RoomNames({ me: 'host', own: () => 'Bo' });
    names.fromGuest('g', 'Ada', 0);
    names.fromGuest('g', 'Cissi', 500);
    expect(names.nameOf('g')).toBe('Ada'); // refused: too soon
    names.fromGuest('g', 'Cissi', 2500);
    expect(names.nameOf('g')).toBe('Cissi');
    names.fromGuest('g', 'Doris', 3000);
    expect(names.nameOf('g')).toBe('Cissi');
  });

  it('shows a name from the host only when it could be one, and the player’s number by their place when not', () => {
    const guest = new RoomNames({ me: 'g', own: () => 'Ada' });
    guest.fromHost(
      [
        ['h', 'Bo'],
        ['x', '<img src=x>'],
        ['y', 'Y'.repeat(30)],
        ['g', 'Ada'],
      ],
      null,
    );
    expect(['h', 'x', 'y', 'g'].map(id => guest.nameOf(id))).toEqual(['Bo', unnamed(2), unnamed(3), 'Ada']);
    expect(unnamed(2)).toBe('Player 2');
  });

  it('shows only the names in the host’s last table: an older one can’t bring back one who left for good', () => {
    const guest = new RoomNames({ me: 'g', own: () => 'Ada' }),
      withX: [string, string][] = [
        ['h', 'Bo'],
        ['x', 'Cissi'],
        ['g', 'Ada'],
      ];
    guest.fromHost(withX, 1000);
    guest.left('x'); // dropped here first
    guest.fromHost(withX, 1100); // a table the host sent before it dropped them too
    expect(guest.nameOf('x')).toBe('Cissi');
    const before = guest.changes;
    guest.fromHost(
      [
        ['h', 'Bo'],
        ['g', 'Ada'],
      ],
      1200,
    );
    expect(guest.nameOf('x')).toBeNull();
    expect(guest.changes).toBeGreaterThan(before);
  });

  it('keeps a key like __proto__ out of the table’s workings: ids are map keys, never object fields', () => {
    const names = new RoomNames({ me: 'host', own: () => 'Bo' });
    names.fromGuest('__proto__', 'Ada', 0);
    names.fromGuest('constructor', 'Ada', 0);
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
