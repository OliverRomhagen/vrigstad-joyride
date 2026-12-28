import { describe, expect, it } from 'vitest';
import {
  BURST,
  CONTROL,
  MAX_DROPPED,
  MAX_MESSAGE_BYTES,
  MessageRate,
  type News,
  newRoomId,
  news,
  passOn,
  RATE_PER_S,
  RateVerdict,
  RelayNews,
  ROOM_ID,
  ROOM_ID_LENGTH,
  readRelay,
  readRoomPath,
  roomPath,
  tooBig,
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
    const welcome: News = { t: RelayNews.WELCOME, me: 'id-a', host: 'id-b', peers: ['id-b'] };
    expect(readRelay(news(welcome))).toEqual({ news: welcome });
    expect(readRelay(news({ t: RelayNews.LEAVE, id: 'id-b' }))).toEqual({ news: { t: 'leave', id: 'id-b' } });
  });

  it('drops what it cannot read', () => {
    expect(readRelay('no line break')).toBeNull();
    expect(readRelay('\nno sender')).toBeNull();
    expect(readRelay(CONTROL + 'not json')).toBeNull();
    expect(readRelay(CONTROL + '{"t":"welcome","me":"id-a","host":"id-a"}')).toBeNull();
    // a host who isn't in the room, and a relay from before it named one
    expect(readRelay(CONTROL + '{"t":"welcome","me":"id-a","host":"id-c","peers":["id-b"]}')).toBeNull();
    expect(readRelay(CONTROL + '{"t":"welcome","me":"id-a","peers":["id-b"]}')).toBeNull();
    expect(readRelay(CONTROL + '{"t":"join","id":5}')).toBeNull();
    expect(readRelay(CONTROL + '{"t":"party"}')).toBeNull();
  });
});

describe('MessageRate', () => {
  it('lets a burst through, then the steady rate', () => {
    const rate = new MessageRate(0);
    for (let i = 0; i < BURST; i++) expect(rate.take(0)).toBe(RateVerdict.PASS);
    expect(rate.take(0)).toBe(RateVerdict.DROP);
    // a second later, a second's worth again
    let passed = 0;
    for (let i = 0; i < 2 * RATE_PER_S; i++) if (rate.take(1000) === RateVerdict.PASS) passed++;
    expect(passed).toBe(RATE_PER_S);
  });

  it("lets the game's own rate through for good", () => {
    const rate = new MessageRate(0);
    // 15 snapshots and up to 20 other messages a second, for a minute
    for (let t = 0; t < 60_000; t += 1000 / 35) expect(rate.take(t)).toBe(RateVerdict.PASS);
  });

  it('calls a flood a flood, and never a session of short bursts', () => {
    const flood = new MessageRate(0);
    const verdicts = Array.from({ length: BURST + MAX_DROPPED + 1 }, () => flood.take(0));
    expect(verdicts.at(-2)).toBe(RateVerdict.DROP);
    expect(verdicts.at(-1)).toBe(RateVerdict.FLOOD);
    // a burst of 300 every 20 s for an hour drops 100 each time: 18,000 in all, never 1,000 in one window
    const bursty = new MessageRate(0);
    for (let t = 0; t < 3_600_000; t += 20_000)
      for (let i = 0; i < 300; i++) expect(bursty.take(t)).not.toBe(RateVerdict.FLOOD);
  });
});

describe('tooBig', () => {
  it('counts bytes, not characters', () => {
    expect(tooBig('a'.repeat(MAX_MESSAGE_BYTES))).toBe(false);
    expect(tooBig('a'.repeat(MAX_MESSAGE_BYTES + 1))).toBe(true);
    // three bytes each in UTF-8
    expect(tooBig('ö€'.repeat(MAX_MESSAGE_BYTES / 4))).toBe(true);
    // an emoji is 4 bytes, two characters
    expect(tooBig('🚗'.repeat(MAX_MESSAGE_BYTES / 4))).toBe(false);
    expect(tooBig('🚗'.repeat(MAX_MESSAGE_BYTES / 4 + 1))).toBe(true);
  });
});
