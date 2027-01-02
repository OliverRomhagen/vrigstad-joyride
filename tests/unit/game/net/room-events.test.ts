import { describe, expect, it } from 'vitest';
import {
  EVENT_REPEATS,
  EVENTS_PER_MESSAGE,
  OUTBOX_MAX,
  PEER_EVENTS_BURST,
  PEER_EVENTS_PER_S,
  PEER_EVENTS_WAITING_MAX,
  RoomEvents,
  type SentEvent,
} from '#game/net/room-events';
import { EventOrigin, GameEvents } from '#game/sim/events';
import { RadioEvent } from '#game/sim/police-radio';

/** One player's game: its bus, its room events, and what its listeners got. */
function game() {
  const bus = new GameEvents(),
    warned: string[] = [],
    got: string[] = [];
  bus.on('caught', (e, origin, peer) => got.push(`caught ${e.fineKr} ${origin} ${peer}`), { peers: true });
  bus.on('star-added', (e, origin, peer) => got.push(`star ${e.stars} ${e.why} ${origin} ${peer}`), {
    peers: true,
  });
  const room = new RoomEvents(bus, line => warned.push(line));
  return { bus, room, got, warned };
}

const caught = (fineKr: number) => ({ stars: 1, fineKr, x: 10, z: -20 });

describe('RoomEvents', () => {
  it('sends this game’s event in EVENT_REPEATS snapshots, then nothing', () => {
    const a = game();
    a.bus.emit('caught', caught(400));
    expect(a.room.toSend()).toBeUndefined(); // not before the flush that delivers it
    a.bus.flush();
    const sent: (SentEvent[] | undefined)[] = [];
    for (let n = 0; n < EVENT_REPEATS + 1; n++) sent.push(a.room.toSend());
    expect(sent.slice(0, EVENT_REPEATS)).toEqual(Array(EVENT_REPEATS).fill([['caught', 0, caught(400)]]));
    expect(sent[EVENT_REPEATS]).toBeUndefined();
  });

  it('leaves out the fields only this game reads, such as the star’s toast text', () => {
    const a = game();
    a.bus.emit('star-added', { stars: 2, why: 'A neighbour called the police.', radio: RadioEvent.STAR_2 });
    a.bus.flush();
    expect(a.room.toSend()).toEqual([['star-added', 0, { stars: 2, radio: RadioEvent.STAR_2 }]]);
  });

  it('delivers a peer’s event once at the next flush, with its origin and the peer’s id, though it comes three times', () => {
    const a = game(),
      b = game();
    a.bus.emit('caught', caught(400));
    a.bus.flush();
    for (let n = 0; n < EVENT_REPEATS; n++) b.room.received('a', a.room.toSend(), 0);
    expect(b.got).toEqual([]); // queued, not delivered inside the transport's callback
    b.bus.flush();
    expect(b.got).toEqual([`caught 400 ${EventOrigin.PEER} a`]);
    expect(b.room.toSend()).toBeUndefined(); // never sent on
  });

  it('sends at most EVENTS_PER_MESSAGE in one snapshot, the rest in the next, in order', () => {
    const a = game();
    for (let n = 0; n < 10; n++) a.bus.emit('caught', caught(n));
    a.bus.flush();
    const seqs: number[][] = [];
    for (let s = a.room.toSend(); s; s = a.room.toSend()) seqs.push(s.map(e => e[1]));
    expect(seqs.every(m => m.length <= EVENTS_PER_MESSAGE)).toBe(true);
    const b = game();
    // every event, each once, in the order raised
    const order = [...new Set(seqs.flat())];
    expect(order).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(seqs.flat().length).toBe(10 * EVENT_REPEATS);
    b.room.received('a', [['caught', 9, caught(9)]], 0);
    b.bus.flush();
    expect(b.got).toEqual([`caught 9 ${EventOrigin.PEER} a`]);
  });

  it('drops the oldest past OUTBOX_MAX waiting, and warns once', () => {
    const a = game();
    for (let n = 0; n < OUTBOX_MAX + 5; n++) a.bus.emit('caught', caught(n));
    a.bus.flush();
    expect(a.room.toSend()?.[0][1]).toBe(5);
    expect(a.warned).toHaveLength(1);
  });

  it('drops a list too long whole, and alone each event unknown, out of range, too big or malformed', () => {
    const b = game();
    b.room.received('a', Array(EVENTS_PER_MESSAGE + 1).fill(['caught', 0, caught(1)]), 0);
    b.room.received(
      'a',
      [
        ['sold-car', 1, caught(2)], // a newer build's event
        ['caught', 2, { ...caught(3), fineKr: -5 }],
        ['caught', 3, { ...caught(4), x: 1e9 }],
        ['caught', 4, { ...caught(5), pad: 'x'.repeat(300) }],
        ['caught', -1, caught(6)],
        ['caught', 5],
        'caught',
        ['caught', 6, caught(7)],
      ],
      0,
    );
    b.room.received('a', { 0: ['caught', 7, caught(8)] }, 0);
    b.bus.flush();
    expect(b.got).toEqual([`caught 7 ${EventOrigin.PEER} a`]);
  });

  it('builds a peer’s payload again from the known fields only', () => {
    const b = game();
    b.room.received('a', [['star-added', 0, { stars: 1, radio: RadioEvent.STAR_1, why: 'Sneaked in.' }]], 0);
    b.room.received('a', [['caught', 1, JSON.parse('{"stars":1,"fineKr":0,"x":0,"z":0,"__proto__":{"god":true}}')]], 0);
    const seen: object[] = [];
    b.bus.on('caught', e => seen.push(e), { peers: true });
    b.bus.flush();
    expect(b.got[0]).toBe(`star 1 undefined ${EventOrigin.PEER} a`);
    expect(Object.keys(seen[0])).toEqual(['stars', 'fineKr', 'x', 'z']);
    expect((seen[0] as { god?: boolean }).god).toBeUndefined();
  });

  it('forgets a peer who left, so a later player with that id starts afresh', () => {
    const b = game();
    b.room.received('a', [['caught', 0, caught(1)]], 0);
    b.room.forget('a');
    b.room.received('a', [['caught', 0, caught(2)]], 0);
    b.bus.flush();
    expect(b.got).toEqual([`caught 1 ${EventOrigin.PEER} a`, `caught 2 ${EventOrigin.PEER} a`]);
  });

  it('drops an event older than any kept, as from a snapshot that came late', () => {
    const b = game();
    b.room.received('a', [['caught', 100, caught(1)]], 0);
    b.room.received('a', [['caught', 10, caught(2)]], 0);
    b.bus.flush();
    expect(b.got).toEqual([`caught 1 ${EventOrigin.PEER} a`]);
  });

  it('keeps a peer to PEER_EVENTS_BURST new events at once, then PEER_EVENTS_PER_S, each peer apart', () => {
    const b = game();
    let seq = 0;
    const send = (from: string, n: number, at: number) => {
      for (let i = 0; i < n; i++) b.room.received(from, [['caught', seq++, caught(seq)]], at);
    };
    send('a', 20, 0);
    send('c', 1, 0);
    b.bus.flush();
    expect(b.got.filter(line => line.endsWith(' a'))).toHaveLength(PEER_EVENTS_BURST);
    expect(b.got.filter(line => line.endsWith(' c'))).toHaveLength(1);
    b.got.length = 0;
    send('a', 20, 1000); // a second later: the budget has grown by PEER_EVENTS_PER_S
    b.bus.flush();
    expect(b.got).toHaveLength(PEER_EVENTS_PER_S);
  });

  it('takes no more of the peers’ events once PEER_EVENTS_WAITING_MAX wait for the bus, as in a hidden tab', () => {
    const b = game();
    let seq = 0;
    for (let s = 0; s < 100; s++) b.room.received('a', [['caught', seq++, caught(s)]], s * 1000);
    expect(b.bus.pending).toBe(PEER_EVENTS_WAITING_MAX);
  });

  it('stops sending once stopped', () => {
    const a = game();
    a.room.stop();
    a.bus.emit('caught', caught(1));
    a.bus.flush();
    expect(a.room.toSend()).toBeUndefined();
  });
});
