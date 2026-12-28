// Keeps the player's best results between visits (#1747): the shooting range's best score first (#545), a best time
// later. Saved as JSON under one key, as the look and the macros are. Pure: no DOM. The page passes in where it's kept
// (localStorage) as a getter, which throws where site data is blocked, so the rules run in a unit test with a stub.
import type { MacroStorage } from './macros';

export const RECORDS_KEY = 'vrigstad-joyride.records';
/** The save's shape: bump it when the shape changes, and read the old one or start over. */
const RECORDS_VERSION = 1;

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

/** What offering a result did: whether it's the new best, and whether the bests will last past this visit. */
export interface RecordOutcome {
  isRecord: boolean;
  /** the best after this result, which is the result itself when it's a record; null while there is none */
  best: number | null;
  /** false when the storage is blocked or full, or holds a newer game's records: the bests last only this visit */
  kept: boolean;
}

/** The save as read: its bests, or why it can't be written over. */
interface Read {
  bestById: Map<string, number>;
  /** false when the storage can't be read, or holds what a newer game saved: writing would lose what's there */
  writable: boolean;
}

/**
 * The best results, by id (`range.program-1`). Each result is checked against the save as it is now, not as it was
 * when the page loaded, so another tab's record isn't written over. While the storage refuses, the bests still last
 * the visit.
 */
export class RecordsStore {
  private readonly bestById = new Map<string, number>(); // this visit's view: the save, and what the storage refused
  private hasRead = false;
  private persists = true; // whether the bests are saved: false while the storage refuses
  // the ids whose best this visit is better than the save's, as the storage refused it, and which way each is better
  private readonly unsavedIds = new Set<string>();
  private readonly orderById = new Map<string, RecordOrder>();

  constructor(private readonly storage: () => MacroStorage) {}

  /** The best result for `id`, or null when there is none yet. */
  best(id: string): number | null {
    if (!this.hasRead) this.refresh();
    return this.bestById.get(id) ?? null;
  }

  /**
   * Offers a result for `id`, better as `order` says: kept, and saved, only when it beats the best. A saved best that
   * fails `couldBe` counts as none, so a value edited into the save can't hold the record for good.
   */
  offer(id: string, value: number, order: RecordOrder, couldBe?: (best: number) => boolean): RecordOutcome {
    this.orderById.set(id, order);
    const read = this.refresh(),
      saved = this.bestById.get(id),
      was = saved !== undefined && couldBe && !couldBe(saved) ? undefined : saved;
    if (!Number.isFinite(value)) return { isRecord: false, best: was ?? null, kept: this.persists };
    const isRecord = was === undefined || beats(value, was, order);
    if (!isRecord) return { isRecord, best: was, kept: this.persists };
    this.bestById.set(id, value);
    this.unsavedIds.add(id);
    if (read.writable) {
      // with it, every best the storage refused before: each beats what's saved, or the refresh dropped it
      for (const unsaved of this.unsavedIds) read.bestById.set(unsaved, this.bestById.get(unsaved) as number);
      if (this.write(read.bestById)) this.unsavedIds.clear();
    }
    this.persists = read.writable && this.unsavedIds.size === 0;
    return { isRecord, best: value, kept: this.persists };
  }

  // the save as it is now, over this visit's view: what's saved wins, as another tab may have beaten a best since,
  // except over a best the storage refused, which stays while it's the better one
  private refresh(): Read {
    const read = this.read();
    this.hasRead = true;
    for (const [id, value] of read.bestById) {
      const order = this.orderById.get(id),
        mine = this.bestById.get(id);
      if (this.unsavedIds.has(id) && mine !== undefined && order && beats(mine, value, order)) continue;
      this.unsavedIds.delete(id);
      this.bestById.set(id, value);
    }
    this.persists = read.writable && this.unsavedIds.size === 0;
    return read;
  }

  // a damaged save, or one in another shape, reads as no records and is written over; a newer game's save never is
  private read(): Read {
    const bestById = new Map<string, number>();
    let raw: string | null;
    try {
      raw = this.storage().getItem(RECORDS_KEY);
    } catch {
      return { bestById, writable: false };
    }
    if (raw === null) return { bestById, writable: true };
    let saved: unknown;
    try {
      saved = JSON.parse(raw);
    } catch {
      return { bestById, writable: true };
    }
    if (typeof saved !== 'object' || saved === null) return { bestById, writable: true };
    // the version first: a newer game may have changed the shape, and its save must survive an older tab
    const { v, records } = saved as { v?: unknown; records?: unknown };
    if (typeof v === 'number' && v > RECORDS_VERSION) return { bestById, writable: false };
    if (v !== RECORDS_VERSION || typeof records !== 'object' || records === null || Array.isArray(records))
      return { bestById, writable: true };
    for (const [id, value] of Object.entries(records))
      if (typeof value === 'number' && Number.isFinite(value)) bestById.set(id, value);
    return { bestById, writable: true };
  }

  private write(bestById: Map<string, number>): boolean {
    try {
      this.storage().setItem(
        RECORDS_KEY,
        JSON.stringify({ v: RECORDS_VERSION, records: Object.fromEntries(bestById) }),
      );
      return true;
    } catch {
      return false;
    }
  }
}

const beats = (value: number, best: number, order: RecordOrder) =>
  order === RecordOrder.HIGHER ? value > best : value < best;
