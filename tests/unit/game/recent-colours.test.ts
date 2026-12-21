import { describe, expect, it } from 'vitest';
import { parseRecentColours, RECENT_COLOURS_KEY, RECENT_COLOURS_MAX, RecentColours } from '#game/recent-colours';

const stub = (initial?: string) => {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(RECENT_COLOURS_KEY, initial);
  return {
    data,
    storage: { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) },
  };
};

describe('parseRecentColours', () => {
  it('keeps valid colours, drops the rest and repeats', () => {
    expect(parseRecentColours(['#aabbcc', 'red', 3, '#AABBCC', '#aabbcc', '#112233'])).toEqual(['#aabbcc', '#112233']);
  });
  it('takes nothing but a list', () => {
    expect(parseRecentColours('#aabbcc')).toEqual([]);
    expect(parseRecentColours(null)).toEqual([]);
    expect(parseRecentColours({ 0: '#aabbcc' })).toEqual([]);
  });
  it('keeps the newest few', () => {
    const many = Array.from({ length: 12 }, (_, i) => `#0000${i.toString(16).padStart(2, '0')}`);
    expect(parseRecentColours(many)).toHaveLength(RECENT_COLOURS_MAX);
  });
});

describe('RecentColours', () => {
  it('is empty with nothing saved, damaged JSON or blocked storage', () => {
    expect(new RecentColours(() => stub().storage).list()).toEqual([]);
    expect(new RecentColours(() => stub('{nope').storage).list()).toEqual([]);
    expect(
      new RecentColours(() => {
        throw new Error('blocked');
      }).list(),
    ).toEqual([]);
  });
  it('puts a colour first, once, and saves it for the next visit', () => {
    const s = stub('["#111111","#222222"]'),
      r = new RecentColours(() => s.storage);
    r.add('#222222');
    r.add('#333333');
    expect(r.list()).toEqual(['#333333', '#222222', '#111111']);
    expect(new RecentColours(() => s.storage).list()).toEqual(['#333333', '#222222', '#111111']);
  });
  it('ignores what is not a colour', () => {
    const r = new RecentColours(() => stub().storage);
    r.add('red');
    expect(r.list()).toEqual([]);
  });
  it('keeps the colours for the visit when saving fails', () => {
    const r = new RecentColours(() => ({
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
    }));
    r.add('#123456');
    expect(r.list()).toEqual(['#123456']);
  });
});
