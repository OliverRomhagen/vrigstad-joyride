import { describe, expect, it } from 'vitest';
import { isRecordsMessage, MAX_RECORD_IDS, RoomRecords } from '#game/net/room-records';
import { couldBeDive } from '#game/record-ids';
import { believableTime, RecordOrder } from '#game/records-store';
import { room } from './room-fixture';

const TRIAL = 'rings.torget-trial',
  DIVE = 'dive.top';
const couldBe = (t: number) => believableTime(t, 60) !== null;

describe('Top tens in a room', () => {
  it('checks the others’ values as it checks its own, with the record’s own check', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada');
    run(1500); // past b's own first records, a second before
    b.transport.send({ records: { full: true, byId: [[DIVE, [99, 8]]] } }, true); // no dive scores 99
    run(1000);
    expect(a.records.standings(DIVE, RecordOrder.HIGHER, couldBeDive).map(s => s.value)).toEqual([8]);
  });

  it('shows each player the room’s top ten, the others by the host’s names, sorted by the receiver’s own order', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada');
    a.records.offer(TRIAL, 50, RecordOrder.LOWER);
    b.records.offer(TRIAL, 45, RecordOrder.LOWER);
    b.records.offer(TRIAL, 70, RecordOrder.LOWER);
    run(1000);
    expect(a.records.standings(TRIAL, RecordOrder.LOWER, couldBe)).toEqual([
      { value: 45, who: 'Ada', at: null },
      { value: 50, who: null, at: expect.any(Number) },
      { value: 70, who: 'Ada', at: null },
    ]);
    expect(b.records.standings(TRIAL, RecordOrder.LOWER).map(s => [s.value, s.who])).toEqual([
      [45, null],
      [50, 'Bo'],
      [70, null],
    ]);
  });

  it('sends a new result within a few seconds, and the whole table to someone new', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada');
    run(1000);
    b.records.offer(DIVE, 7, RecordOrder.HIGHER);
    run(2500);
    expect(a.records.standings(DIVE, RecordOrder.HIGHER).map(s => s.value)).toEqual([7]);
    const c = join('c', 'Cissi');
    run(3000);
    expect(c.records.standings(DIVE, RecordOrder.HIGHER)).toEqual([{ value: 7, who: 'Ada', at: null }]);
  });

  it('shows nothing of a player the host has not named yet', () => {
    const records = new RoomRecords({ own: { tables: () => [] }, nameOf: () => null, nameChanges: () => 0 });
    records.from('b', { full: true, byId: [[DIVE, [3]]] }, 0);
    expect(records.entries(DIVE)).toEqual([]);
  });

  it('keeps only the records this build shows, refuses a second message within a second, and counts only changes', () => {
    const records = new RoomRecords({ own: { tables: () => [] }, nameOf: () => 'Ada', nameChanges: () => 0 }),
      before = records.changes;
    records.from(
      'b',
      {
        full: true,
        byId: [
          ['dive.nowhere', [3]],
          [DIVE, [4]],
        ],
      },
      0,
    );
    expect([records.entries('dive.nowhere'), records.entries(DIVE)]).toEqual([[], [{ value: 4, who: 'Ada' }]]);
    expect(records.changes).toBe(before + 1);
    records.from('b', { full: false, byId: [[DIVE, [9]]] }, 500); // too soon after the last
    expect(records.entries(DIVE)).toEqual([{ value: 4, who: 'Ada' }]);
    records.from('b', { full: true, byId: [[DIVE, [4]]] }, 1500); // the same again
    expect(records.changes).toBe(before + 1);
    records.from('b', { full: false, byId: [[TRIAL, [50]]] }, 3000);
    expect(records.entries(DIVE)).toHaveLength(1); // a change keeps the rest
    expect(records.entries(TRIAL)).toEqual([{ value: 50, who: 'Ada' }]);
    records.drop('b');
    expect(records.entries(DIVE)).toEqual([]);
    expect(records.changes).toBe(before + 3);
  });

  it('drops a player’s entries when they leave, and everyone else’s when the room ends with its host', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada'),
      c = join('c', 'Cissi');
    b.records.offer(DIVE, 7, RecordOrder.HIGHER);
    a.records.offer(DIVE, 5, RecordOrder.HIGHER);
    run(1000);
    expect(c.records.standings(DIVE, RecordOrder.HIGHER).map(s => s.who)).toEqual(['Ada', 'Bo']);
    b.session.leave();
    run(1000);
    expect(c.records.standings(DIVE, RecordOrder.HIGHER)).toEqual([{ value: 5, who: 'Bo', at: null }]);
    a.session.leave();
    run(100);
    expect(c.records.standings(DIVE, RecordOrder.HIGHER)).toEqual([]);
  });

  it('drops a malformed records message whole, and never lets an id reach an object’s fields', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada');
    run(1000);
    const values = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
    for (const records of [
      { full: true, byId: [['__proto__', [1]]] },
      { full: true, byId: [['constructor', 'x']] },
      { full: 'yes', byId: [] },
      { full: true, byId: { [DIVE]: [1] } },
      { full: true, byId: [[DIVE, values(11)]] },
      { full: true, byId: [[DIVE, [Number.NaN]]] },
      { full: true, byId: [['Dive.Top', [1]]] },
      { full: true, byId: [[`a${'b'.repeat(48)}`, [1]]] },
      { full: true, byId: Array.from({ length: MAX_RECORD_IDS + 1 }, (_, i) => [`dive.${i}`, [1]]) },
    ]) {
      expect(isRecordsMessage(records), JSON.stringify(records).slice(0, 80)).toBe(false);
      b.transport.send({ records }, true);
    }
    // JSON.parse makes "__proto__" an own key, not the prototype: sent raw, it is still dropped
    b.transport.send(
      JSON.parse('{"records":{"full":true,"byId":[["__proto__",[1]]]},"__proto__":{"polluted":1}}'),
      true,
    );
    run(1000);
    expect(a.records.standings(DIVE, RecordOrder.HIGHER)).toEqual([]);
    expect(a.records.standings('__proto__', RecordOrder.HIGHER)).toEqual([]);
    expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
    expect(isRecordsMessage({ full: false, byId: [[DIVE, values(10)]] })).toBe(true);
  });

  it('sends only what changed after the first, at most once every 2 s, rounded to a thousandth', () => {
    const tables: [string, number[]][] = [[DIVE, [7]]],
      records = new RoomRecords({ own: { tables: () => tables }, nameOf: () => 'Ada', nameChanges: () => 0 });
    expect(records.toSend(0)).toEqual({ full: true, byId: [[DIVE, [7]]] }); // the first is the whole table
    tables.push([TRIAL, [51.23456]]);
    expect(records.toSend(1000)).toBeUndefined(); // too soon after the last
    expect(records.toSend(2000)).toEqual({ full: false, byId: [[TRIAL, [51.235]]] });
    expect(records.toSend(4500)).toBeUndefined(); // nothing changed
    records.heardNew();
    expect(records.toSend(5000)).toEqual({
      full: true,
      byId: [
        [DIVE, [7]],
        [TRIAL, [51.235]],
      ],
    });
    expect(records.toSend(20000)).toBeUndefined(); // nothing changed, and the whole table went 15 s ago
    expect(records.toSend(25000)).toMatchObject({ full: true }); // and again 20 s after, whatever changed
  });

  it('brings back what the host dropped of a guest who went quiet, though neither sees anyone new', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada');
    b.records.offer(DIVE, 7, RecordOrder.HIGHER);
    run(3000);
    expect(a.records.standings(DIVE, RecordOrder.HIGHER).map(s => s.value)).toEqual([7]);
    run(5000, [b]); // b's page sends nothing for 5 s: the host drops them, and b never drops the host
    expect(a.records.standings(DIVE, RecordOrder.HIGHER)).toEqual([]);
    run(30000);
    expect(a.session.nameOf('b')).toBe('Ada');
    expect(a.records.standings(DIVE, RecordOrder.HIGHER)).toEqual([{ value: 7, who: 'Ada', at: null }]);
  });

  it('sends the whole table when its frames run again after a silence, though only one record changed', () => {
    const { join, run } = room(),
      a = join('a', 'Bo'),
      b = join('b', 'Ada');
    b.records.offer(DIVE, 7, RecordOrder.HIGHER);
    run(3000);
    run(5000, [b]); // b's page in the background: the host drops them
    expect(a.records.standings(DIVE, RecordOrder.HIGHER)).toEqual([]);
    b.records.offer(TRIAL, 50, RecordOrder.LOWER); // a new record, the one change since the last message
    run(3000); // well within the 20 s whole-table refresh
    expect(a.records.standings(DIVE, RecordOrder.HIGHER)).toEqual([{ value: 7, who: 'Ada', at: null }]);
    expect(a.records.standings(TRIAL, RecordOrder.LOWER)).toEqual([{ value: 50, who: 'Ada', at: null }]);
  });

  it('brings back a change refused as too soon with the next whole table', () => {
    const tables: [string, number[]][] = [[DIVE, [7]]],
      sender = new RoomRecords({ own: { tables: () => tables }, nameOf: () => 'Ada', nameChanges: () => 0 }),
      receiver = new RoomRecords({ own: { tables: () => [] }, nameOf: () => 'Ada', nameChanges: () => 0 });
    for (let t = 0; t <= 25000; t += 2000) {
      if (t === 2000) tables[0] = [DIVE, [8]];
      if (t === 4000) tables[0] = [DIVE, [9]];
      const m = sender.toSend(t);
      // the message of 4 s comes in bunched, right after the one of 2 s: refused
      if (m) receiver.from('ada', m, t === 4000 ? 2500 : t);
    }
    expect(receiver.entries(DIVE)).toEqual([{ value: 9, who: 'Ada' }]);
  });
});
