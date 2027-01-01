import { describe, expect, it } from 'vitest';
import type { MacroStorage } from '#game/macros';
import {
  believableTime,
  isShownRecord,
  placeWord,
  RECORDS_KEY,
  RecordOrder,
  RecordsStore,
  standingLines,
  TOP_KEPT,
} from '#game/records-store';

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

/** A clock for the entries' dates that ticks once a read: 1, 2, 3, from `start` */
const clock = (start = 1) => {
  let t = start;
  return () => t++;
};

const SCORE = 'range.program-1',
  TIME = 'heist.bank';

describe('RecordsStore', () => {
  it('has no best before the first result, and takes the first as the record', () => {
    const store = new RecordsStore(() => memory());
    expect(store.best(SCORE)).toBeNull();
    expect(store.offer(SCORE, 12, RecordOrder.HIGHER)).toMatchObject({ isRecord: true, best: 12, kept: true });
    expect(store.best(SCORE)).toBe(12);
  });

  it('keeps a higher score and a lower time, and only when they beat the best', () => {
    const store = new RecordsStore(() => memory());
    store.offer(SCORE, 12, RecordOrder.HIGHER);
    expect(store.offer(SCORE, 12, RecordOrder.HIGHER)).toMatchObject({ isRecord: false, best: 12, kept: true }); // a tie isn't a record
    expect(store.offer(SCORE, 9, RecordOrder.HIGHER).isRecord).toBe(false);
    expect(store.offer(SCORE, 15, RecordOrder.HIGHER).isRecord).toBe(true);
    store.offer(TIME, 80, RecordOrder.LOWER);
    expect(store.offer(TIME, 95, RecordOrder.LOWER).isRecord).toBe(false);
    expect(store.offer(TIME, 71.5, RecordOrder.LOWER)).toMatchObject({ isRecord: true, best: 71.5, kept: true });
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
    expect(store.offer(SCORE, Number.NaN, RecordOrder.HIGHER)).toMatchObject({
      isRecord: false,
      best: null,
      kept: true,
    });
    expect(store.offer(SCORE, Number.POSITIVE_INFINITY, RecordOrder.HIGHER).isRecord).toBe(false);
    expect(store.best(SCORE)).toBeNull();
    expect(storage.data.size).toBe(0);
  });

  it('reads a damaged save, or one in another shape, as no records, and saves over it', () => {
    for (const raw of [
      '{not json',
      'null',
      '[]',
      '{"v":1}',
      '{"v":1,"records":[3]}',
      '{"v":2,"records":[3]}',
      '{"v":0,"records":{}}',
    ]) {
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
      newer = JSON.stringify({ v: 3, records: { [SCORE]: [{ value: 40, at: null }] } });
    storage.setItem(RECORDS_KEY, newer);
    const store = new RecordsStore(() => storage);
    expect(store.best(SCORE)).toBeNull();
    expect(store.offer(SCORE, 7, RecordOrder.HIGHER)).toMatchObject({ isRecord: true, best: 7, kept: false });
    expect(store.best(SCORE)).toBe(7);
    expect(storage.data.get(RECORDS_KEY)).toBe(newer);
  });

  it("leaves a newer game's save alone even when its shape changed", () => {
    const storage = memory(),
      newer = JSON.stringify({ v: 3, records: [] });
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
    expect(two.offer(SCORE, 25, RecordOrder.HIGHER)).toMatchObject({ isRecord: false, best: 30, kept: true }); // the other tab's best counts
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
    expect(store.offer(SCORE, 15, RecordOrder.HIGHER)).toMatchObject({ isRecord: true, best: 15, kept: false });
    expect(store.offer(SCORE, 13, RecordOrder.HIGHER)).toMatchObject({ isRecord: false, best: 15, kept: false });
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
    expect(store.offer(SCORE, 9, RecordOrder.HIGHER)).toMatchObject({ isRecord: true, best: 9, kept: false });
    expect(JSON.parse(data.get(RECORDS_KEY) ?? '')).toEqual({ v: 1, records: { [TIME]: 50 } });
  });

  it('still keeps records for the visit when the storage is blocked, and says they will not last', () => {
    const store = new RecordsStore(blocked);
    expect(store.best(SCORE)).toBeNull();
    expect(store.offer(SCORE, 11, RecordOrder.HIGHER)).toMatchObject({ isRecord: true, best: 11, kept: false });
    expect(store.best(SCORE)).toBe(11);
    expect(store.offer(SCORE, 8, RecordOrder.HIGHER)).toMatchObject({ isRecord: false, best: 11, kept: false });
  });

  it("lets a real time beat a saved best that couldn't be one", () => {
    const storage = memory();
    storage.data.set(RECORDS_KEY, JSON.stringify({ v: 1, records: { [TIME]: -1 } }));
    const store = new RecordsStore(() => storage),
      couldBe = (b: number) => believableTime(b, 60) !== null;
    expect(store.offer(TIME, 70, RecordOrder.LOWER, couldBe)).toMatchObject({ isRecord: true, best: 70 });
    expect(store.offer(TIME, 80, RecordOrder.LOWER, couldBe)).toMatchObject({ isRecord: false, best: 70 });
  });

  it('reads an old save of single bests as top tens of one, and keeps them when it saves', () => {
    const storage = memory();
    storage.setItem(RECORDS_KEY, JSON.stringify({ v: 1, records: { [SCORE]: 20, [TIME]: 64 } }));
    const store = new RecordsStore(() => storage, clock());
    expect(store.top(SCORE)).toEqual([{ value: 20, at: null }]);
    expect(store.offer(TIME, 70, RecordOrder.LOWER)).toEqual({ isRecord: false, best: 64, rank: 1, at: 1, kept: true });
    expect(JSON.parse(storage.data.get(RECORDS_KEY) ?? '')).toEqual({
      v: 2,
      records: {
        [SCORE]: [{ value: 20, at: null }],
        [TIME]: [
          { value: 64, at: null },
          { value: 70, at: 1 },
        ],
      },
    });
    expect(new RecordsStore(() => storage).best(SCORE)).toBe(20);
  });

  it('keeps the ten best of each record, best first, a tie below the one it ties', () => {
    const storage = memory(),
      store = new RecordsStore(() => storage, clock());
    for (const v of [5, 9, 1, 7, 3, 9, 2, 8, 4, 6]) store.offer(SCORE, v, RecordOrder.HIGHER);
    expect(store.top(SCORE).map(e => e.value)).toEqual([9, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(store.top(SCORE)[0]?.at).toBe(2); // the first 9 keeps its place over the second
    expect(store.offer(SCORE, 1, RecordOrder.HIGHER)).toMatchObject({ isRecord: false, rank: null, at: null });
    expect(store.offer(SCORE, 5, RecordOrder.HIGHER)).toMatchObject({ isRecord: false, best: 9, rank: 6 });
    expect(store.top(SCORE)).toHaveLength(TOP_KEPT);
    expect(store.top(SCORE).at(-1)?.value).toBe(2); // the 1 fell off the end
    expect(store.offer(SCORE, 10, RecordOrder.HIGHER)).toMatchObject({ isRecord: true, best: 10, rank: 0 });
    expect(new RecordsStore(() => storage).top(SCORE).map(e => e.value)).toEqual([10, 9, 9, 8, 7, 6, 5, 5, 4, 3]);
  });

  it("merges another tab's results into the top ten it saves", () => {
    const storage = memory(),
      one = new RecordsStore(() => storage, clock()),
      two = new RecordsStore(() => storage, clock(100));
    expect(two.best(TIME)).toBeNull();
    one.offer(TIME, 60, RecordOrder.LOWER);
    one.offer(TIME, 80, RecordOrder.LOWER);
    expect(two.offer(TIME, 70, RecordOrder.LOWER)).toMatchObject({ isRecord: false, rank: 1 });
    expect(new RecordsStore(() => storage).top(TIME)).toEqual([
      { value: 60, at: 1 },
      { value: 70, at: 100 },
      { value: 80, at: 2 },
    ]);
  });

  it('keeps a top ten for the visit while the storage is blocked', () => {
    const store = new RecordsStore(blocked, clock());
    store.offer(TIME, 60, RecordOrder.LOWER);
    expect(store.offer(TIME, 50, RecordOrder.LOWER)).toMatchObject({ isRecord: true, rank: 0, kept: false });
    expect(store.top(TIME).map(e => e.value)).toEqual([50, 60]);
  });

  it('keeps what it read before the storage started refusing', () => {
    const storage = memory();
    let isBlocked = false;
    storage.setItem(RECORDS_KEY, JSON.stringify({ v: 2, records: { [SCORE]: [{ value: 100, at: 1 }] } }));
    const flaky: MacroStorage = {
        getItem: key => {
          if (isBlocked) throw new Error('site data is blocked');
          return storage.getItem(key);
        },
        setItem: (key, value) => storage.setItem(key, value),
      },
      store = new RecordsStore(() => flaky, clock(10));
    expect(store.best(SCORE)).toBe(100);
    isBlocked = true;
    expect(store.offer(SCORE, 50, RecordOrder.HIGHER)).toMatchObject({ isRecord: false, rank: 1, kept: false });
    expect(store.offer(SCORE, 40, RecordOrder.HIGHER)).toMatchObject({ isRecord: false, rank: 2, kept: false });
    expect(store.top(SCORE).map(e => e.value)).toEqual([100, 50, 40]);
    expect(store.offer(SCORE, 60, RecordOrder.HIGHER)).toMatchObject({ isRecord: false, best: 100, rank: 1 });
  });

  it('sorts a saved top ten by its own order, not the order the save holds', () => {
    const storage = memory();
    storage.setItem(
      RECORDS_KEY,
      JSON.stringify({
        v: 2,
        records: {
          [TIME]: [
            { value: 80, at: 1 },
            { value: 60, at: 2 },
            { value: 70, at: 3 },
          ],
        },
      }),
    );
    const store = new RecordsStore(() => storage, clock(10));
    expect(store.offer(TIME, 90, RecordOrder.LOWER)).toMatchObject({ isRecord: false, best: 60, rank: 3 });
    expect(store.top(TIME).map(e => e.value)).toEqual([60, 70, 80, 90]);
  });

  it('drops a saved entry that fails the check, and a malformed one, and reads no more than ten', () => {
    const storage = memory(),
      many = Array.from({ length: 14 }, (_, i) => ({ value: 100 - i, at: i }));
    storage.setItem(
      RECORDS_KEY,
      JSON.stringify({
        v: 2,
        records: {
          [SCORE]: many,
          [TIME]: [{ value: -1, at: 1 }, { value: 'ten' }, null, { value: 65, at: 'today' }, { value: 70, at: 2 }],
        },
      }),
    );
    const store = new RecordsStore(() => storage, clock());
    expect(store.top(SCORE)).toHaveLength(TOP_KEPT);
    expect(store.top(TIME).map(e => e.value)).toEqual([-1, 70]);
    const couldBe = (t: number) => believableTime(t, 60) !== null;
    expect(store.offer(TIME, 75, RecordOrder.LOWER, couldBe)).toMatchObject({ best: 70, rank: 1 });
    expect(store.top(TIME).map(e => e.value)).toEqual([70, 75]);
  });

  it("mixes the others' entries into the standings, sorted by its own order, and names them", () => {
    const store = new RecordsStore(() => memory(), clock()),
      others = {
        changes: 0,
        entries: () => [
          { value: 55, who: 'Mikael' },
          { value: Number.NaN, who: 'Ada' },
          { value: 1, who: 'Ada' },
        ],
      };
    store.offer(TIME, 60, RecordOrder.LOWER);
    const before = store.changes;
    store.others = others;
    expect(store.changes).toBe(before + 1); // a room joined
    const couldBe = (t: number) => believableTime(t, 60) !== null,
      rows = store.standings(TIME, RecordOrder.LOWER, couldBe);
    expect(rows).toEqual([
      { value: 55, who: 'Mikael', at: null },
      { value: 60, who: null, at: 1 },
    ]);
    others.changes++;
    expect(store.changes).toBe(before + 2);
    expect(standingLines(rows, String, 1)).toEqual([
      { text: '1. 55 · Mikael', isYours: false, isLatest: false },
      { text: '2. 60 · You (new)', isYours: true, isLatest: true },
    ]);
    store.others = null;
    expect(store.changes).toBe(before + 3); // and left, whatever the room's own count was
    expect(standingLines(store.standings(TIME, RecordOrder.LOWER), String)).toEqual([
      { text: '1. 60', isYours: true, isLatest: false },
    ]);
  });

  it('lists another player’s result first on a tie, so a tie with them is never your record', () => {
    const store = new RecordsStore(() => memory(), clock());
    store.others = { changes: 0, entries: () => [{ value: 8, who: 'Ada' }] };
    const tie = store.offer(SCORE, 8, RecordOrder.HIGHER),
      rows = store.standings(SCORE, RecordOrder.HIGHER);
    expect(rows.map(r => r.who)).toEqual(['Ada', null]);
    expect(isShownRecord(rows, tie)).toBe(false);
  });

  it('takes a result as a record only when it tops the top ten shown, the room’s in a room', () => {
    const store = new RecordsStore(() => memory(), clock());
    store.others = { changes: 0, entries: () => [{ value: 5000, who: 'Ada' }] };
    const first = store.offer(SCORE, 100, RecordOrder.HIGHER);
    expect(first.isRecord).toBe(true); // your own best
    expect(isShownRecord(store.standings(SCORE, RecordOrder.HIGHER), first)).toBe(false); // but not the room's
    const top = store.offer(SCORE, 6000, RecordOrder.HIGHER);
    expect(isShownRecord(store.standings(SCORE, RecordOrder.HIGHER), top)).toBe(true);
    // one the shown list's check leaves out is a record as the store said
    expect(
      isShownRecord(
        store.standings(SCORE, RecordOrder.HIGHER, v => v < 6000),
        top,
      ),
    ).toBe(true);
  });

  it('says a place as a word', () => {
    expect([0, 1, 2, 3, 9, 10, 11, 12, 20, 21].map(placeWord)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '10th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
    ]);
  });

  it('believes a time of at least a fifth of par and at most an hour', () => {
    expect(believableTime(12, 60)).toBe(12);
    expect(believableTime(11.9, 60)).toBeNull();
    expect(believableTime(3601, 60)).toBeNull();
    expect(believableTime(Number.NaN, 60)).toBeNull();
    expect(believableTime(null, 60)).toBeNull();
  });
});
