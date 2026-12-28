import { describe, expect, it } from 'vitest';
import type { MacroStorage } from '#game/macros';
import { believableTime, RECORDS_KEY, RecordOrder, RecordsStore } from '#game/records-store';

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

const blocked = (): MacroStorage => {
  throw new Error('site data is blocked');
};

const SCORE = 'range.program-1',
  TIME = 'heist.bank';

describe('RecordsStore', () => {
  it('has no best before the first result, and takes the first as the record', () => {
    const store = new RecordsStore(() => memory());
    expect(store.best(SCORE)).toBeNull();
    expect(store.offer(SCORE, 12, RecordOrder.HIGHER)).toEqual({ isRecord: true, best: 12, kept: true });
    expect(store.best(SCORE)).toBe(12);
  });

  it('keeps a higher score and a lower time, and only when they beat the best', () => {
    const store = new RecordsStore(() => memory());
    store.offer(SCORE, 12, RecordOrder.HIGHER);
    expect(store.offer(SCORE, 12, RecordOrder.HIGHER)).toEqual({ isRecord: false, best: 12, kept: true }); // a tie isn't a record
    expect(store.offer(SCORE, 9, RecordOrder.HIGHER).isRecord).toBe(false);
    expect(store.offer(SCORE, 15, RecordOrder.HIGHER).isRecord).toBe(true);
    store.offer(TIME, 80, RecordOrder.LOWER);
    expect(store.offer(TIME, 95, RecordOrder.LOWER).isRecord).toBe(false);
    expect(store.offer(TIME, 71.5, RecordOrder.LOWER)).toEqual({ isRecord: true, best: 71.5, kept: true });
    expect([store.best(SCORE), store.best(TIME)]).toEqual([15, 71.5]);
  });

  it('keeps the records across a new store, as after a reload', () => {
    const storage = memory();
    new RecordsStore(() => storage).offer(SCORE, 20, RecordOrder.HIGHER);
    const again = new RecordsStore(() => storage);
    expect(again.best(SCORE)).toBe(20);
    expect(again.offer(SCORE, 18, RecordOrder.HIGHER).isRecord).toBe(false);
  });

  it('never takes a result that is not a number', () => {
    const storage = memory(),
      store = new RecordsStore(() => storage);
    expect(store.offer(SCORE, Number.NaN, RecordOrder.HIGHER)).toEqual({ isRecord: false, best: null, kept: true });
    expect(store.offer(SCORE, Number.POSITIVE_INFINITY, RecordOrder.HIGHER).isRecord).toBe(false);
    expect(store.best(SCORE)).toBeNull();
    expect(storage.data.size).toBe(0);
  });

  it('reads a damaged save, or one in another shape, as no records, and saves over it', () => {
    for (const raw of ['{not json', 'null', '[]', '{"v":1}', '{"v":1,"records":[3]}']) {
      const storage = memory();
      storage.setItem(RECORDS_KEY, raw);
      const store = new RecordsStore(() => storage);
      expect(store.best(SCORE), raw).toBeNull();
      expect(store.offer(SCORE, 5, RecordOrder.HIGHER).kept, raw).toBe(true);
      expect(new RecordsStore(() => storage).best(SCORE), raw).toBe(5);
    }
  });

  it('skips a saved record that is not a number, and keeps the others', () => {
    const storage = memory();
    storage.setItem(RECORDS_KEY, JSON.stringify({ v: 1, records: { [SCORE]: 'ten', [TIME]: 64 } }));
    const store = new RecordsStore(() => storage);
    expect([store.best(SCORE), store.best(TIME)]).toEqual([null, 64]);
  });

  it("leaves a newer game's save alone: the records last only the visit", () => {
    const storage = memory(),
      newer = JSON.stringify({ v: 2, records: { [SCORE]: 40 } });
    storage.setItem(RECORDS_KEY, newer);
    const store = new RecordsStore(() => storage);
    expect(store.best(SCORE)).toBeNull();
    expect(store.offer(SCORE, 7, RecordOrder.HIGHER)).toEqual({ isRecord: true, best: 7, kept: false });
    expect(store.best(SCORE)).toBe(7);
    expect(storage.data.get(RECORDS_KEY)).toBe(newer);
  });

  it("leaves a newer game's save alone even when its shape changed", () => {
    const storage = memory(),
      newer = JSON.stringify({ v: 2, records: [] });
    storage.setItem(RECORDS_KEY, newer);
    expect(new RecordsStore(() => storage).offer(SCORE, 3, RecordOrder.HIGHER).kept).toBe(false);
    expect(storage.data.get(RECORDS_KEY)).toBe(newer);
  });

  it("keeps another tab's record when this one saves its own", () => {
    const storage = memory(),
      one = new RecordsStore(() => storage),
      two = new RecordsStore(() => storage);
    expect(two.best(SCORE)).toBeNull(); // both tabs have read the save
    one.offer(SCORE, 30, RecordOrder.HIGHER);
    two.offer(TIME, 60, RecordOrder.LOWER);
    const after = new RecordsStore(() => storage);
    expect([after.best(SCORE), after.best(TIME)]).toEqual([30, 60]);
    expect(two.offer(SCORE, 25, RecordOrder.HIGHER)).toEqual({ isRecord: false, best: 30, kept: true }); // the other tab's best counts
  });

  it('keeps a best the storage refused over an older saved one, and saves it once it can', () => {
    const storage = memory();
    let isFull = false;
    const full: MacroStorage = {
        getItem: key => storage.getItem(key),
        setItem: (key, value) => {
          if (isFull) throw new Error('quota exceeded');
          storage.setItem(key, value);
        },
      },
      store = new RecordsStore(() => full);
    store.offer(SCORE, 12, RecordOrder.HIGHER);
    isFull = true;
    expect(store.offer(SCORE, 15, RecordOrder.HIGHER)).toEqual({ isRecord: true, best: 15, kept: false });
    expect(store.offer(SCORE, 13, RecordOrder.HIGHER)).toEqual({ isRecord: false, best: 15, kept: false });
    isFull = false;
    expect(store.offer(TIME, 60, RecordOrder.LOWER).kept).toBe(true); // the next save takes the refused best with it
    expect(new RecordsStore(() => storage).best(SCORE)).toBe(15);
  });

  it('never writes over a save it could not read', () => {
    const data = new Map([[RECORDS_KEY, JSON.stringify({ v: 1, records: { [TIME]: 50 } })]]),
      unreadable: MacroStorage = {
        getItem: () => {
          throw new Error('read refused');
        },
        setItem: (key, value) => {
          data.set(key, value);
        },
      },
      store = new RecordsStore(() => unreadable);
    expect(store.offer(SCORE, 9, RecordOrder.HIGHER)).toEqual({ isRecord: true, best: 9, kept: false });
    expect(JSON.parse(data.get(RECORDS_KEY) ?? '')).toEqual({ v: 1, records: { [TIME]: 50 } });
  });

  it('still keeps records for the visit when the storage is blocked, and says they will not last', () => {
    const store = new RecordsStore(blocked);
    expect(store.best(SCORE)).toBeNull();
    expect(store.offer(SCORE, 11, RecordOrder.HIGHER)).toEqual({ isRecord: true, best: 11, kept: false });
    expect(store.best(SCORE)).toBe(11);
    expect(store.offer(SCORE, 8, RecordOrder.HIGHER)).toEqual({ isRecord: false, best: 11, kept: false });
  });

  it("lets a real time beat a saved best that couldn't be one", () => {
    const storage = memory();
    storage.data.set(RECORDS_KEY, JSON.stringify({ v: 1, records: { [TIME]: -1 } }));
    const store = new RecordsStore(() => storage),
      couldBe = (b: number) => believableTime(b, 60) !== null;
    expect(store.offer(TIME, 70, RecordOrder.LOWER, couldBe)).toMatchObject({ isRecord: true, best: 70 });
    expect(store.offer(TIME, 80, RecordOrder.LOWER, couldBe)).toMatchObject({ isRecord: false, best: 70 });
  });

  it('believes a time of at least a fifth of par and at most an hour', () => {
    expect(believableTime(12, 60)).toBe(12);
    expect(believableTime(11.9, 60)).toBeNull();
    expect(believableTime(3601, 60)).toBeNull();
    expect(believableTime(Number.NaN, 60)).toBeNull();
    expect(believableTime(null, 60)).toBeNull();
  });
});
