import { describe, expect, it } from 'vitest';
import type { MacroStorage } from '#game/macros';
import { DEFAULT_BUILDS, ToySlot, VARIANT_BUILDS } from '#game/sim/toy-parts';
import { MAX_OWN_BUILDS, TOY_BUILDS_KEY, ToyBuildsStore } from '#game/toy-builds-store';

/** An in-memory stand-in for localStorage; `refuses` makes every write throw, as a browser with site data blocked does. */
function memory(refuses = false): MacroStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => {
      if (refuses) throw new Error('blocked');
      data.set(key, value);
    },
  };
}

describe('your saved toy builds', () => {
  it('keeps a build under the next name, and reads it back on the next visit', () => {
    const storage = memory(),
      kept = new ToyBuildsStore(() => storage).keep(VARIANT_BUILDS.GLIDER.build);
    expect(kept).toMatchObject({ isNew: true, kept: true, build: { id: 'own-1', name: 'Mitt bygge 1' } });
    const again = new ToyBuildsStore(() => storage);
    expect(again.list().map(b => b.id)).toEqual(['own-1']);
    expect(again.byId('own-1')?.build).toEqual(VARIANT_BUILDS.GLIDER.build);
  });

  it('keeps the same parts once', () => {
    const storage = memory(),
      store = new ToyBuildsStore(() => storage);
    store.keep(DEFAULT_BUILDS.RC_HELI);
    expect(store.keep({ ...DEFAULT_BUILDS.RC_HELI })).toMatchObject({ isNew: false, build: { id: 'own-1' } });
    expect(store.list()).toHaveLength(1);
  });

  it('gives a new build a number past the newest kept, not one that dropped off the shelf', () => {
    const storage = memory(),
      builds = Array.from({ length: MAX_OWN_BUILDS }, (_, i) => ({
        id: `own-${i + 2}`,
        name: `Mitt bygge ${i + 2}`,
        build: VARIANT_BUILDS.GLIDER.build,
      }));
    storage.data.set(TOY_BUILDS_KEY, JSON.stringify({ v: 1, builds }));
    const kept = new ToyBuildsStore(() => storage).keep(DEFAULT_BUILDS.RC_CAR);
    expect(kept?.build.id).toBe(`own-${MAX_OWN_BUILDS + 2}`);
  });

  it("refuses a build that can't be made", () => {
    const store = new ToyBuildsStore(() => memory());
    expect(store.keep({ [ToySlot.CHASSIS]: 'no-such-part' })).toBeNull();
    expect(store.list()).toEqual([]);
  });

  it('keeps only the newest when there are too many', () => {
    const storage = memory(),
      builds = Array.from({ length: MAX_OWN_BUILDS }, (_, i) => ({
        id: `own-${i + 1}`,
        name: `Mitt bygge ${i + 1}`,
        build: VARIANT_BUILDS.GLIDER.build,
      }));
    storage.data.set(TOY_BUILDS_KEY, JSON.stringify({ v: 1, builds }));
    const store = new ToyBuildsStore(() => storage);
    expect(store.keep(DEFAULT_BUILDS.RC_HELI)?.build.id).toBe(`own-${MAX_OWN_BUILDS + 1}`);
    expect(store.list()).toHaveLength(MAX_OWN_BUILDS);
    expect(store.list()[0]!.id).toBe('own-2'); // the oldest went
  });

  it('lasts only this visit while the browser refuses to save, and says so', () => {
    const storage = memory(true),
      store = new ToyBuildsStore(() => storage);
    expect(store.keep(VARIANT_BUILDS.GLIDER.build)).toMatchObject({ isNew: true, kept: false });
    expect(store.list()).toHaveLength(1);
    expect(store.kept).toBe(false);
  });

  it("reads a damaged or tampered save as far as it can be trusted: only the slots, a known ammo and our ids' shape", () => {
    const storage = memory();
    storage.data.set(
      TOY_BUILDS_KEY,
      JSON.stringify({
        v: 1,
        builds: [
          { id: 'own-1', name: 'Fine', build: { ...VARIANT_BUILDS.GLIDER.build, ammo: 'laser', extra: 'x' } },
          { id: '__proto__', name: 'Bad id', build: VARIANT_BUILDS.GLIDER.build },
          { id: 'own-2', name: 'x'.repeat(200), build: VARIANT_BUILDS.GLIDER.build },
          { id: 'own-3', name: 'Broken', build: { [ToySlot.CHASSIS]: 'no-such-part' } },
          'not a build',
        ],
      }),
    );
    const builds = new ToyBuildsStore(() => storage).list();
    // a saved name is made again from the id, so only our own names show
    expect(builds.map(b => [b.id, b.name])).toEqual([
      ['own-1', 'Mitt bygge 1'],
      ['own-2', 'Mitt bygge 2'],
    ]);
    expect(builds[0]!.build).toEqual(VARIANT_BUILDS.GLIDER.build);
    storage.data.set(TOY_BUILDS_KEY, '{not json');
    expect(new ToyBuildsStore(() => storage).list()).toEqual([]);
  });

  it("never writes over a newer game's save", () => {
    const storage = memory(),
      newer = JSON.stringify({ v: 99, builds: [] });
    storage.data.set(TOY_BUILDS_KEY, newer);
    const store = new ToyBuildsStore(() => storage);
    expect(store.keep(VARIANT_BUILDS.GLIDER.build)?.kept).toBe(false);
    expect(storage.data.get(TOY_BUILDS_KEY)).toBe(newer);
  });
});
