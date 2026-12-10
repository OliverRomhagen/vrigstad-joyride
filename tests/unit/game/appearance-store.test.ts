import { describe, expect, it } from 'vitest';
import { AppearanceStore, type LookStorage } from '#game/appearance-store';
import { DEFAULT_APPEARANCE, setPart } from '#game/sim/appearance';

/** An in-memory stand-in for localStorage. */
function memory(): LookStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe('AppearanceStore', () => {
  it('loads the default when nothing is saved', () => {
    expect(new AppearanceStore(() => memory()).load()).toEqual(DEFAULT_APPEARANCE);
  });

  it('keeps a saved look across a new store, as after a reload', () => {
    const storage = memory();
    const look = setPart(DEFAULT_APPEARANCE, 'hat', 'cap');
    expect(new AppearanceStore(() => storage).save(look)).toBe(true);
    expect(new AppearanceStore(() => storage).load()).toEqual(look);
  });

  it('loads the default for a damaged save', () => {
    const storage = memory();
    storage.setItem('joyride.look', '{not json');
    expect(new AppearanceStore(() => storage).load()).toEqual(DEFAULT_APPEARANCE);
  });

  it('loads the default, and reports no save, when the storage is blocked', () => {
    const blocked = (): LookStorage => {
      throw new Error('site data is blocked');
    };
    const store = new AppearanceStore(blocked);
    expect(store.load()).toEqual(DEFAULT_APPEARANCE);
    expect(store.save(DEFAULT_APPEARANCE)).toBe(false);
  });
});
