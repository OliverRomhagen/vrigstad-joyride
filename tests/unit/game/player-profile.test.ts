import { describe, expect, it } from 'vitest';
import type { MacroStorage } from '#game/macros';
import { PlayerProfile, PROFILE_KEY } from '#game/player-profile';

/** An in-memory stand-in for localStorage. */
function memory(): MacroStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

const ids = () => {
  let n = 0;
  return () => `${++n}`.padStart(32, 'a');
};

describe('PlayerProfile', () => {
  it('has no name at first, and keeps a name set, tidied, with its id, across a reload', () => {
    const storage = memory(),
      profile = new PlayerProfile(() => storage, ids());
    expect(profile.name).toBe('');
    expect(profile.setName('  Ada   L ')).toBe(true);
    expect(profile.name).toBe('Ada L');
    expect(JSON.parse(storage.data.get(PROFILE_KEY) ?? '')).toEqual({ v: 1, id: profile.id, name: 'Ada L' });
    const again = new PlayerProfile(() => storage, ids());
    expect([again.name, again.id]).toEqual(['Ada L', profile.id]);
  });

  it('reads a damaged save as a new profile, and saves over it', () => {
    for (const raw of [
      '{not json',
      'null',
      '[]',
      '{"v":1,"id":"xyz!","name":"Ada"}',
      '{"v":1,"id":"abcdef12","name":3}',
    ]) {
      const storage = memory();
      storage.setItem(PROFILE_KEY, raw);
      const profile = new PlayerProfile(() => storage, ids());
      expect(profile.name, raw).toBe('');
      expect(profile.setName('Bo'), raw).toBe(true);
      expect(new PlayerProfile(() => storage, ids()).name, raw).toBe('Bo');
    }
  });

  it("leaves a newer game's save alone: the name lasts only the visit", () => {
    const storage = memory(),
      newer = JSON.stringify({ v: 2, id: 'abcdef12', names: ['Ada'] });
    storage.setItem(PROFILE_KEY, newer);
    const profile = new PlayerProfile(() => storage, ids());
    expect(profile.setName('Bo')).toBe(false);
    expect(profile.name).toBe('Bo');
    expect(storage.data.get(PROFILE_KEY)).toBe(newer);
  });

  it('keeps the name for the visit while the storage is blocked', () => {
    const profile = new PlayerProfile(() => {
      throw new Error('site data is blocked');
    }, ids());
    expect(profile.setName('Bo')).toBe(false);
    expect([profile.name, profile.saved]).toEqual(['Bo', false]);
  });
});
