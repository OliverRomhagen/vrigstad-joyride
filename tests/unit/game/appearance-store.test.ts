import { describe, expect, it } from 'vitest';
<<<<<<< HEAD
import { AppearanceStore, type LookStorage } from '#game/appearance-store';
import { DEFAULT_APPEARANCE, setPart } from '#game/sim/appearance';

/** An in-memory stand-in for localStorage. */
function memory(): LookStorage & { data: Map<string, string> } {
=======
import { AppearanceStore, STORE_KEY } from '#game/appearance-store';
import type { MacroStorage } from '#game/macros';
import { AppearancePart, DEFAULT_APPEARANCE, Hat, setPart } from '#game/sim/appearance';

/** An in-memory stand-in for localStorage. */
function memory(): MacroStorage & { data: Map<string, string> } {
>>>>>>> origin/feat/character-look-save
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
<<<<<<< HEAD
    const look = setPart(DEFAULT_APPEARANCE, 'hat', 'cap');
=======
    const look = setPart(DEFAULT_APPEARANCE, AppearancePart.HAT, Hat.CAP);
>>>>>>> origin/feat/character-look-save
    expect(new AppearanceStore(() => storage).save(look)).toBe(true);
    expect(new AppearanceStore(() => storage).load()).toEqual(look);
  });

  it('loads the default for a damaged save', () => {
    const storage = memory();
<<<<<<< HEAD
    storage.setItem('joyride.look', '{not json');
=======
    storage.setItem(STORE_KEY, '{not json');
>>>>>>> origin/feat/character-look-save
    expect(new AppearanceStore(() => storage).load()).toEqual(DEFAULT_APPEARANCE);
  });

  it('loads the default, and reports no save, when the storage is blocked', () => {
<<<<<<< HEAD
    const blocked = (): LookStorage => {
=======
    const blocked = (): MacroStorage => {
>>>>>>> origin/feat/character-look-save
      throw new Error('site data is blocked');
    };
    const store = new AppearanceStore(blocked);
    expect(store.load()).toEqual(DEFAULT_APPEARANCE);
    expect(store.save(DEFAULT_APPEARANCE)).toBe(false);
  });
});
