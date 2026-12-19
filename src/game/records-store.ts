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

/** What offering a result did: whether it's the new best, and whether the bests will last past this visit. */
export interface RecordOutcome {
  isRecord: boolean;
  /** the best after this result, which is the result itself when it's a record */
  best: number;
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

  constructor(private readonly storage: () => MacroStorage) {}

  /** The best result for `id`, or null when there is none yet. */
  best(id: string): number | null {
    if (!this.hasRead) this.refresh();
    return this.bestById.get(id) ?? null;
  }

  /** Offers a result for `id`, better as `order` says: kept, and saved, only when it beats the best. */
  offer(id: string, value: number, order: RecordOrder): RecordOutcome {
    const read = this.refresh(),
      was = this.bestById.get(id);
    if (!Number.isFinite(value)) return { isRecord: false, best: was ?? value, kept: this.persists };
    const isRecord = was === undefined || (order === RecordOrder.HIGHER ? value > was : value < was);
    if (!isRecord) return { isRecord, best: was, kept: this.persists };
    this.bestById.set(id, value);
    if (read.writable) {
      read.bestById.set(id, value);
      this.persists = this.write(read.bestById);
    }
    return { isRecord, best: value, kept: this.persists };
  }

  // the save as it is now, over this visit's view: what's saved wins, as another tab may have beaten a best since
  private refresh(): Read {
    const read = this.read();
    this.hasRead = true;
    this.persists = read.writable;
    for (const [id, value] of read.bestById) this.bestById.set(id, value);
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
