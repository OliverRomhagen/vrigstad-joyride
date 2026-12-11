import { describe, expect, it } from 'vitest';
import {
  BURST,
  CONTROL,
  MessageRate,
  newRoomId,
  news,
  passOn,
  RATE_PER_S,
  RelayNews,
  ROOM_ID,
  ROOM_ID_LENGTH,
  readRelay,
  readRoomPath,
  roomPath,
} from '#game/net/relay-protocol';

describe('room paths', () => {
  it('reads back the build and room it was made from', () => {
    expect(roomPath('d42976b', 'abcdefghjk23')).toBe('/v1/d42976b/room/abcdefghjk23');
    expect(readRoomPath(roomPath('d42976b', 'abcdefghjk23'))).toEqual({ build: 'd42976b', room: 'abcdefghjk23' });
  });

  it('refuses another version, a short or odd room id, and anything more', () => {
    expect(readRoomPath('/v2/d42976b/room/abcdefghjk23')).toBeNull();
    expect(readRoomPath('/v1/d42976b/room/short')).toBeNull();
    expect(readRoomPath('/v1/d42976b/room/ABCDEFGHJK23')).toBeNull();
    expect(readRoomPath('/v1/d42976b/room/abcdefghjk23/x')).toBeNull();
    expect(readRoomPath('/v1/a b/room/abcdefghjk23')).toBeNull();
    expect(readRoomPath('/')).toBeNull();
  });
});

describe('newRoomId', () => {
  it('makes an id the relay takes, one letter per byte', () => {
    const id = newRoomId(Array.from({ length: ROOM_ID_LENGTH }, (_, i) => i * 37));
    expect(id).toHaveLength(ROOM_ID_LENGTH);
    expect(ROOM_ID.test(id)).toBe(true);
  });

  it('leaves out letters read as each other', () => {
    expect(newRoomId(Array.from({ length: 256 }, (_, i) => i))).not.toMatch(/[lo01]/);
  });
});

describe('readRelay', () => {
  it("reads a player's message as the relay passed it on", () => {
    expect(readRelay(passOn('id-a', '{"snap":1}'))).toEqual({ from: 'id-a', text: '{"snap":1}' });
  });

  it("keeps a sender's id the relay's: a message can't name another sender", () => {
    expect(readRelay(passOn('id-a', '1\n"from":"id-b"'))).toEqual({ from: 'id-a', text: '1\n"from":"id-b"' });
  });

  it("reads the relay's news", () => {
    const welcome: RelayNews = { t: RelayNews.WELCOME, me: 'id-a', peers: ['id-b'] };
    expect(readRelay(news(welcome))).toEqual({ news: welcome });
    expect(readRelay(news({ t: RelayNews.LEAVE, id: 'id-b' }))).toEqual({ news: { t: 'leave', id: 'id-b' } });
  });

  it('drops what it cannot read', () => {
    expect(readRelay('no line break')).toBeNull();
    expect(readRelay('\nno sender')).toBeNull();
    expect(readRelay(CONTROL + 'not json')).toBeNull();
    expect(readRelay(CONTROL + '{"t":"welcome","me":"id-a"}')).toBeNull();
    expect(readRelay(CONTROL + '{"t":"join","id":5}')).toBeNull();
    expect(readRelay(CONTROL + '{"t":"party"}')).toBeNull();
  });
});

describe('MessageRate', () => {
  it('lets a burst through, then the steady rate', () => {
    const limit = new MessageRate(0);
    for (let i = 0; i < BURST; i++) expect(limit.take(0)).toBe(true);
    expect(limit.take(0)).toBe(false);
    // a second later, a second's worth again
    let passed = 0;
    for (let i = 0; i < 2 * RATE_PER_S; i++) if (limit.take(1000)) passed++;
    expect(passed).toBe(RATE_PER_S);
  });

  it("lets the game's own rate through for good", () => {
    const limit = new MessageRate(0);
    // 15 snapshots and up to 20 other messages a second, for a minute
    for (let t = 0; t < 60_000; t += 1000 / 35) expect(limit.take(t)).toBe(true);
  });
});
