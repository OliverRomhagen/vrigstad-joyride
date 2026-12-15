import { describe, expect, it } from 'vitest';
import { MAX_ROSTER, MAX_SDP_CHARS, mayAnswer, readSignal, toOffer } from '#game/net/introductions';

describe('readSignal', () => {
  it('takes a roster, an offer to pass on and an answer passed on', () => {
    expect(readSignal({ peers: ['a', 'b'] })).toEqual({ peers: ['a', 'b'] });
    expect(readSignal({ to: 'b', type: 'offer', sdp: 'v=0' })).toEqual({ to: 'b', type: 'offer', sdp: 'v=0' });
    expect(readSignal({ from: 'a', type: 'answer', sdp: 'v=0' })).toEqual({ from: 'a', type: 'answer', sdp: 'v=0' });
  });

  it('drops what is not whole or in range', () => {
    expect(readSignal(null)).toBeNull();
    expect(readSignal('peers')).toBeNull();
    expect(readSignal({ peers: 'a' })).toBeNull();
    expect(readSignal({ peers: [1] })).toBeNull();
    expect(readSignal({ peers: [''] })).toBeNull();
    expect(readSignal({ peers: Array.from({ length: MAX_ROSTER + 1 }, (_, i) => `p${i}`) })).toBeNull();
    expect(readSignal({ to: 'b', type: 'pranswer', sdp: 'v=0' })).toBeNull();
    expect(readSignal({ to: 'b', type: 'offer', sdp: 'x'.repeat(MAX_SDP_CHARS + 1) })).toBeNull();
    expect(readSignal({ to: 'x'.repeat(80), type: 'offer', sdp: 'v=0' })).toBeNull();
    expect(readSignal({ type: 'offer', sdp: 'v=0' })).toBeNull();
  });

  it("drops a message that names both who it is to and who it is from: the sender can't say who they are", () => {
    expect(readSignal({ to: 'b', from: 'a', type: 'offer', sdp: 'v=0' })).toBeNull();
  });
});

describe('toOffer', () => {
  const none = () => false;

  it('offers only to higher ids, so two players never offer to each other', () => {
    expect(toOffer(['a', 'c', 'd'], 'b', none)).toEqual(['c', 'd']);
    expect(toOffer(['b'], 'c', none)).toEqual([]);
  });

  it('leaves out this player, and players linked or being linked', () => {
    expect(toOffer(['b', 'c', 'd'], 'b', id => id === 'c')).toEqual(['d']);
  });

  it('offers once to a player a roster names twice', () => {
    expect(toOffer(['c', 'c', 'd', 'c'], 'b', none)).toEqual(['c', 'd']);
  });

  it('meets everyone across two rooms that join: each pair has exactly one offerer', () => {
    const room = ['a', 'b', 'c', 'd'];
    const offers = room.flatMap(me => toOffer(room, me, none).map(to => me + to));
    expect(offers.sort()).toEqual(['ab', 'ac', 'ad', 'bc', 'bd', 'cd']);
  });
});

describe('mayAnswer', () => {
  it('answers only a lower id that is not linked yet', () => {
    expect(mayAnswer('a', 'b', () => false)).toBe(true);
    expect(mayAnswer('c', 'b', () => false)).toBe(false);
    expect(mayAnswer('b', 'b', () => false)).toBe(false);
    expect(mayAnswer('a', 'b', id => id === 'a')).toBe(false);
  });
});
