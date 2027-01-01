// Keeps the player's results between visits (#1747): a top ten for each record (#3001), the shooting range's scores, the
// RC courses' times, the dives' and the donuts' scores. Saved as JSON under one key, as the look and the macros are.
// Pure: no DOM. The page passes in where it's kept (localStorage) as a getter, which throws where site data is blocked,
// so the rules run in a unit test with a stub. In a multiplayer room, the others' entries are mixed into each top ten
// for showing (`others`, net/room-records.ts), and never saved.
import type { MacroStorage } from './macros';

export const RECORDS_KEY = 'vrigstad-joyride.records';
/**
 * The save's shape: bump it when the shape changes, and read the old one or start over. 1 kept one best number per id;
 * 2 keeps a top ten of entries per id, best first.
 */
const RECORDS_VERSION = 2;
/** the save before top tens: one best number per id, read in as a top ten of one */
const RECORDS_V1 = 1;
/** How many results each record keeps: a top ten. */
export const TOP_KEPT = 10;

/** Which way a record is better: a score higher, a time lower. */
export const RecordOrder = { HIGHER: 'higher', LOWER: 'lower' } as const;
export type RecordOrder = (typeof RecordOrder)[keyof typeof RecordOrder];

/** s past which a saved best time can't be a run's: one edited by hand, or broken. A run's total is under it by far */
const BEST_MAX_S = 3600;
/** Of a course's par, the share no run can beat: a saved best under it was edited, as no toy is five times as fast */
const BEST_MIN_OF_PAR = 0.2;

/** A saved best time that could be a run's on a course with par `parS`, or null: none, too fast, or over an hour. */
export const believableTime = (s: number | null, parS: number): number | null =>
  s !== null && Number.isFinite(s) && s >= parS * BEST_MIN_OF_PAR && s <= BEST_MAX_S ? s : null;

/** One result in a top ten. */
interface RecordEntry {
  value: number;
  /** when it was made (ms since 1970, the computer's clock); null for one kept from before top tens, which had no date */
  at: number | null;
}

/** One line of a top ten as shown: yours, or in a multiplayer room another player's. */
export interface Standing {
  value: number;
  /** the other player's name as the room's host gave it; null for your own */
  who: string | null;
  /** your own entry's date, which finds the result just offered (RecordOutcome.at); null for another player's */
  at: number | null;
}

/** The others' entries in a multiplayer room, mixed into a top ten for showing: net/room-records.ts. */
export interface OthersRecords {
  /** each other player's values for `id`, with their name */
  entries(id: string): readonly { value: number; who: string }[];
  /** goes up whenever `entries` would give something else, a name included */
  readonly changes: number;
}

/** What offering a result did: whether it's the new best, its place, and whether the results will last past this visit. */
export interface RecordOutcome {
  isRecord: boolean;
  /** the best after this result, which is the result itself when it's a record; null while there is none */
  best: number | null;
  // rank and at are left out by a stand-in that keeps no top ten, as the shooting range's tests have
  /** the result's place in your top ten, 0 for the best; null when it didn't make it, or wasn't a number */
  rank?: number | null;
  /** the result's date, as its entry keeps it (RecordEntry.at): finds it in `standings`; null when it wasn't kept */
  at?: number | null;
  /** false when the storage is blocked or full, or holds a newer game's records: the results last only this visit */
  kept: boolean;
}

/** The save as read: its top tens, or why it can't be written over. */
interface Read {
  topById: Map<string, RecordEntry[]>;
  /** false when the storage can't be read, or holds what a newer game saved: writing would lose what's there */
  writable: boolean;
}

/**
 * The top ten results, by id (`range.program-1`), best first. Each result is checked against the save as it is now,
 * not as it was when the page loaded, so another tab's results aren't written over: the two lists are merged. While
 * the storage refuses, the results still last the visit.
 */
export class RecordsStore {
  private readonly topById = new Map<string, RecordEntry[]>(); // this visit's view: the save, and what the storage refused
  private hasRead = false;
  private readCount = 0; // reads and results offered, for `changes`
  private persists = true; // whether the results are saved: false while the storage refuses
  // the entries this visit made that the storage refused, by id, and which way each id's results are better
  private readonly unsavedById = new Map<string, RecordEntry[]>();
  private readonly orderById = new Map<string, RecordOrder>();
  private othersNow: OthersRecords | null = null;
  private othersBase = 0; // keeps `changes` going up when the others are swapped: see `others`

  /** `now` gives the date an entry keeps (ms since 1970) */
  constructor(
    private readonly storage: () => MacroStorage,
    private readonly now: () => number = () => Date.now(),
  ) {}

  /** the other players' entries, in a multiplayer room: shown in `standings`, never saved. Set by net/start.ts */
  get others(): OthersRecords | null {
    return this.othersNow;
  }

  // a room joined or left changes what `standings` gives, so `changes` goes up by one, whatever either room's count was
  set others(others: OthersRecords | null) {
    if (others === this.othersNow) return;
    this.othersBase += (this.othersNow?.changes ?? 0) + 1 - (others?.changes ?? 0);
    this.othersNow = others;
  }

  /** Goes up whenever `standings` may give something else: a list shown redraws only then. */
  get changes() {
    return this.readCount + this.othersBase + (this.othersNow?.changes ?? 0);
  }

  /** The best result for `id`, or null when there is none yet. */
  best(id: string): number | null {
    return this.top(id)[0]?.value ?? null;
  }

  /** Your top ten for `id`, best first: empty when there is none yet. */
  top(id: string): readonly RecordEntry[] {
    if (!this.hasRead) this.refresh();
    return this.topById.get(id) ?? [];
  }

  /** Every id with a result, and its values best first: what a multiplayer room hears of yours (net/room-records.ts). */
  tables(): [string, number[]][] {
    if (!this.hasRead) this.refresh();
    return [...this.topById].map(([id, list]) => [id, list.map(e => e.value)]);
  }

  /**
   * The top ten for `id` as shown, better as `order` says: yours, and in a multiplayer room the others' too, best first.
   * A value that fails `couldBe` is left out, yours or theirs, as is one that isn't a number: the others' are sorted
   * here, by this order, whatever order they came in. On a tie with another player, theirs goes first, so a tie is
   * never your record (RecordsStore.offer keeps the same rule among your own): the room can't say who set it first.
   */
  standings(id: string, order: RecordOrder, couldBe?: (value: number) => boolean): Standing[] {
    const rows: Standing[] = [];
    for (const e of this.others?.entries(id) ?? []) rows.push({ value: e.value, who: e.who, at: null });
    for (const e of this.top(id)) rows.push({ value: e.value, who: null, at: e.at });
    // a stable sort: on a tie the others first, in the order they came, then yours in your top ten's order
    return rows
      .filter(r => Number.isFinite(r.value) && (!couldBe || couldBe(r.value)))
      .sort((a, b) => compare(a.value, b.value, order))
      .slice(0, TOP_KEPT);
  }

  /**
   * Offers a result for `id`, better as `order` says: kept, and saved, when it makes the top ten. A tie goes below the
   * results it ties with, which came first, so a tie isn't a record. A saved result that fails `couldBe` counts as
   * none, and goes, so a value edited into the save can't hold a place for good.
   */
  offer(id: string, value: number, order: RecordOrder, couldBe?: (value: number) => boolean): RecordOutcome {
    this.orderById.set(id, order);
    const read = this.refresh();
    if (couldBe) this.drop(id, read, e => !couldBe(e.value));
    const list = this.topById.get(id) ?? [];
    if (!Number.isFinite(value))
      return { isRecord: false, best: list[0]?.value ?? null, rank: null, at: null, kept: this.persists };
    let rank = list.findIndex(e => beats(value, e.value, order));
    if (rank < 0) rank = list.length;
    if (rank >= TOP_KEPT) return { isRecord: false, best: list[0].value, rank: null, at: null, kept: this.persists };
    // later than every entry in the list, by a ms if it must: the date finds this result in `standings`, and two results
    // in one ms, or in two tabs, would be one
    let at = this.now();
    for (const e of list) if (e.at !== null && e.at >= at) at = e.at + 1;
    const entry: RecordEntry = { value, at };
    list.splice(rank, 0, entry);
    list.length = Math.min(list.length, TOP_KEPT);
    this.topById.set(id, list);
    const unsaved = this.unsavedById.get(id) ?? [];
    unsaved.push(entry);
    this.unsavedById.set(id, unsaved);
    if (read.writable) {
      // with it, every entry the storage refused before: each still in its top ten, or the refresh dropped it
      for (const [unsavedId, entries] of this.unsavedById)
        read.topById.set(unsavedId, merged(read.topById.get(unsavedId) ?? [], entries, this.orderById.get(unsavedId)));
      if (this.write(read.topById)) this.unsavedById.clear();
    }
    this.persists = read.writable && this.unsavedById.size === 0;
    return { isRecord: rank === 0, best: list[0].value, rank, at: entry.at, kept: this.persists };
  }

  // the entries of `id` that `gone` picks taken out of this visit's view and the save as read, so the next write drops
  // them too; and from what the storage refused
  private drop(id: string, read: Read, gone: (e: RecordEntry) => boolean) {
    for (const lists of [this.topById, read.topById, this.unsavedById]) {
      const list = lists.get(id);
      if (!list?.some(gone)) continue;
      const kept = list.filter(e => !gone(e));
      if (kept.length || lists !== this.unsavedById) lists.set(id, kept);
      else lists.delete(id);
    }
  }

  // the save as it is now, with this visit's results the storage refused merged in: another tab may have saved results
  // since, and each id keeps the best ten of both. When the save couldn't be read (blocked, or a newer game's), what
  // this visit already holds stands in for it, so a result read before the storage refused isn't lost
  private refresh(): Read {
    const read = this.read();
    this.hasRead = true;
    this.readCount++;
    const ids = new Set([...read.topById.keys(), ...this.unsavedById.keys()]);
    for (const id of ids) {
      const saved = (read.writable ? read.topById.get(id) : this.topById.get(id)) ?? [],
        unsaved = this.unsavedById.get(id),
        order = this.orderById.get(id);
      if (!unsaved || !order) {
        this.topById.set(id, [...saved]);
        continue;
      }
      const list = merged(saved, unsaved, order),
        still = unsaved.filter(e => list.includes(e)); // one pushed out of the top ten needn't be saved any more
      this.topById.set(id, list);
      if (still.length) this.unsavedById.set(id, still);
      else this.unsavedById.delete(id);
    }
    this.persists = read.writable && this.unsavedById.size === 0;
    return read;
  }

  // a damaged save, or one in another shape, reads as no records and is written over; a newer game's save never is
  private read(): Read {
    const topById = new Map<string, RecordEntry[]>();
    let raw: string | null;
    try {
      raw = this.storage().getItem(RECORDS_KEY);
    } catch {
      return { topById, writable: false };
    }
    if (raw === null) return { topById, writable: true };
    let saved: unknown;
    try {
      saved = JSON.parse(raw);
    } catch {
      return { topById, writable: true };
    }
    if (typeof saved !== 'object' || saved === null) return { topById, writable: true };
    // the version first: a newer game may have changed the shape, and its save must survive an older tab
    const { v, records } = saved as { v?: unknown; records?: unknown };
    if (typeof v === 'number' && v > RECORDS_VERSION) return { topById, writable: false };
    if ((v !== RECORDS_VERSION && v !== RECORDS_V1) || typeof records !== 'object' || records === null)
      return { topById, writable: true };
    if (Array.isArray(records)) return { topById, writable: true };
    for (const [id, value] of Object.entries(records)) {
      // the old save's best, a top ten of one with no date: nobody loses a record to the upgrade
      if (v === RECORDS_V1) {
        if (isValue(value)) topById.set(id, [{ value, at: null }]);
        continue;
      }
      if (!Array.isArray(value)) continue;
      const list: RecordEntry[] = [];
      for (const e of value.slice(0, TOP_KEPT)) {
        if (typeof e !== 'object' || e === null) continue;
        const { value: n, at } = e as { value?: unknown; at?: unknown };
        if (isValue(n) && (at === null || isValue(at))) list.push({ value: n, at });
      }
      // best first by this game's order, once it knows it, whatever order the save holds them in; a tie keeps its place
      const order = this.orderById.get(id);
      if (order) list.sort((a, b) => compare(a.value, b.value, order));
      if (list.length) topById.set(id, list);
    }
    return { topById, writable: true };
  }

  private write(topById: Map<string, RecordEntry[]>): boolean {
    try {
      this.storage().setItem(RECORDS_KEY, JSON.stringify({ v: RECORDS_VERSION, records: Object.fromEntries(topById) }));
      return true;
    } catch {
      return false;
    }
  }
}

const isValue = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const beats = (value: number, best: number, order: RecordOrder) =>
  order === RecordOrder.HIGHER ? value > best : value < best;

// for a sort, best first
const compare = (a: number, b: number, order: RecordOrder) => (order === RecordOrder.HIGHER ? b - a : a - b);

// `saved` with `mine` among it, in place, best first, the ten best; on a tie the saved one first, as another tab may have
// made it first. `saved` is kept sorted by the game that wrote it; with no order known it stays as it is
function merged(saved: readonly RecordEntry[], mine: readonly RecordEntry[], order: RecordOrder | undefined) {
  const list = saved.filter(e => !mine.includes(e));
  for (const e of mine) {
    let i = order ? list.findIndex(s => beats(e.value, s.value, order)) : -1;
    if (i < 0) i = list.length;
    list.splice(i, 0, e);
  }
  return list.slice(0, TOP_KEPT);
}

/** A place in a top ten, 0 for the first, as said: 1st, 2nd, 3rd, 4th. */
export function placeWord(rank: number) {
  const n = rank + 1,
    tens = n % 100;
  return `${n}${tens >= 11 && tens <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;
}

/** Where in `rows` your result with the date `at` (RecordOutcome.at) is, 0 for the first; -1 when it isn't there. */
export const placeOf = (rows: readonly Standing[], at: number | null) =>
  at === null ? -1 : rows.findIndex(r => r.who === null && r.at === at);

/**
 * Whether a result offered (`outcome`) is a record as `rows`, the top ten shown after it, has it: its first place, the
 * room's in a room. A result `rows` leaves out (one its check refuses) is a record as the store said.
 */
export const isShownRecord = (rows: readonly Standing[], outcome: Pick<RecordOutcome, 'isRecord' | 'at'>) => {
  const place = placeOf(rows, outcome.at ?? null);
  return place < 0 ? outcome.isRecord : place === 0;
};

/** One line of a top ten as a list shows it: its place and value, and who made it, yours marked. */
interface StandingLine {
  text: string;
  isYours: boolean;
  /** the result just offered, marked as the one the player made now */
  isLatest: boolean;
}

/**
 * The lines of a top ten, for a list: `shown` writes a value (a time as a stopwatch, a score as it is), and `latestAt`
 * is the date of the result just offered (RecordOutcome.at), marked. Outside a room every line is yours, and names none.
 */
export function standingLines(
  rows: readonly Standing[],
  shown: (value: number) => string,
  latestAt: number | null = null,
) {
  const inRoom = rows.some(r => r.who !== null);
  return rows.map((r, i): StandingLine => {
    const isLatest = latestAt !== null && r.who === null && r.at === latestAt;
    // the run just made says so in words too, not only by the colour a list gives it
    const who = inRoom ? ` · ${r.who ?? 'You'}` : '';
    return { text: `${i + 1}. ${shown(r.value)}${who}${isLatest ? ' (new)' : ''}`, isYours: r.who === null, isLatest };
  });
}
