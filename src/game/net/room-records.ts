// Multiplayer prototype (lab: multiplayer, the design in #1457): the room's top tens (#3001). Each player sends the
// values of their own top tens (../records-store.ts), and keeps everyone else's, which the places that show a top ten
// mix in with the player's own, by the host's names (room-names.ts). What a peer sends is only ever shown, never
// saved: each list is sorted and checked by the receiver's own order and rules (RecordsStore.standings), so the
// sender's order is never trusted, and only the records this build shows are kept (record-ids.ts). A player's entries
// go when they leave: one who reloads comes back with another id, and would show twice. No three.js or DOM here.
import { KNOWN_RECORD_IDS } from '#game/record-ids';
import { type OthersRecords, type RecordsStore, TOP_KEPT } from '#game/records-store';

/** The most records one message may hold: past the game's, with room for more */
export const MAX_RECORD_IDS = 64;
/** What a record's id may be, as the game makes them (`rings.torget-trial`, `dive.top`): a letter or digit first */
const RECORD_ID = /^[a-z0-9][a-z0-9.-]{0,47}$/;
/** ms between two messages with this player's records, at the least: they go reliably, in a snapshot's place */
const RECORDS_GAP_MS = 2000;
/** ms within which a second message of a peer's records is refused: half the gap they're sent at, for a late one */
const RECEIVE_GAP_MS = RECORDS_GAP_MS / 2;
/**
 * ms between two whole tables of this player's records, at the most: what the room missed of them comes back, a change
 * refused as too soon (RECEIVE_GAP_MS) or the entries a host dropped while this player was silent to it (session.ts drop)
 */
const FULL_REFRESH_MS = 20000;
/** how finely a value goes: to a thousandth, a time's ms */
const SENT_PER_UNIT = 1000;

/**
 * A player's top tens as sent: the whole table (`full`), which takes the place of what was heard of them before, or
 * only the records that changed. Arrays of [id, values], not an object keyed by id, so no id can be a field's name.
 */
export interface RecordsMessage {
  full: boolean;
  byId: [id: string, values: number[]][];
}

const isValues = (v: unknown) =>
  Array.isArray(v) && v.length <= TOP_KEPT && v.every(n => typeof n === 'number' && Number.isFinite(n));

/** Whether a peer's records are a RecordsMessage: few enough ids of the game's shape, each with a top ten of numbers. */
export const isRecordsMessage = (v: unknown): v is RecordsMessage => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const { full, byId } = v as { full?: unknown; byId?: unknown };
  return (
    typeof full === 'boolean' &&
    Array.isArray(byId) &&
    byId.length <= MAX_RECORD_IDS &&
    byId.every(
      p => Array.isArray(p) && p.length === 2 && typeof p[0] === 'string' && RECORD_ID.test(p[0]) && isValues(p[1]),
    )
  );
};

/** What the room's records read from the session and the game. */
interface RoomRecordsDeps {
  /** this player's own top tens */
  own: Pick<RecordsStore, 'tables'>;
  /** the name the room shows a player by, as the host gave it; null before the host has said */
  nameOf(id: string): string | null;
  /** goes up whenever nameOf may give something else */
  nameChanges(): number;
}

/** The others' top tens in one room, and which of this player's to tell them next. */
export class RoomRecords implements OthersRecords {
  private readonly g: RoomRecordsDeps;
  private readonly byPeer = new Map<string, Map<string, number[]>>(); // each other player's values, by record id
  private readonly heardAt = new Map<string, number>(); // when each peer's records last came in (ms, this clock)
  private readonly sentById = new Map<string, string>(); // what the room last heard of each of this player's, as JSON
  private fullDue = false; // someone new is to hear the whole table
  private sentAt = Number.NEGATIVE_INFINITY;
  private fullSentAt = Number.NEGATIVE_INFINITY; // when the whole table last went
  private changeCount = 0;

  constructor(g: RoomRecordsDeps) {
    this.g = g;
  }

  /** Goes up whenever `entries` may give something else, a name included. */
  get changes() {
    return this.changeCount + this.g.nameChanges();
  }

  /** Someone new is heard: they get the whole table with the next message that may carry it. */
  heardNew() {
    this.fullDue = true;
  }

  /**
   * This player's records for the snapshot that goes at `clock` (ms), or undefined when none need go: the whole table
   * after someone new was heard and every FULL_REFRESH_MS, else those that changed since they last went, at most once
   * every RECORDS_GAP_MS.
   */
  toSend(clock: number): RecordsMessage | undefined {
    if (clock - this.sentAt < RECORDS_GAP_MS) return undefined;
    const full = this.fullDue || clock - this.fullSentAt >= FULL_REFRESH_MS,
      byId: RecordsMessage['byId'] = [];
    for (const [id, values] of this.g.own.tables()) {
      if (!KNOWN_RECORD_IDS.has(id)) continue; // another's the room wouldn't show
      const sent = values.slice(0, TOP_KEPT).map(v => Math.round(v * SENT_PER_UNIT) / SENT_PER_UNIT),
        text = JSON.stringify(sent);
      if (!full && this.sentById.get(id) === text) continue;
      if (byId.length >= MAX_RECORD_IDS) break;
      byId.push([id, sent]);
      this.sentById.set(id, text);
    }
    if (!full && !byId.length) return undefined;
    this.fullDue = false;
    this.sentAt = clock;
    if (full) this.fullSentAt = clock;
    return { full, byId };
  }

  /**
   * The records the player `peer` sent at `clock` (ms; checked on arrival: isRecordsMessage): only those this build
   * shows, at most MAX_RECORD_IDS of them, and none when they come within RECEIVE_GAP_MS of the last.
   */
  from(peer: string, m: RecordsMessage, clock: number) {
    if (clock - (this.heardAt.get(peer) ?? Number.NEGATIVE_INFINITY) < RECEIVE_GAP_MS) return;
    this.heardAt.set(peer, clock);
    const old = this.byPeer.get(peer),
      table = m.full || !old ? new Map<string, number[]>() : new Map(old);
    for (const [id, values] of m.byId) {
      if (!KNOWN_RECORD_IDS.has(id)) continue;
      if (!values.length) table.delete(id);
      else if (table.has(id) || table.size < MAX_RECORD_IDS) table.set(id, [...values]);
    }
    if (sameTable(old, table)) return;
    this.byPeer.set(peer, table);
    this.changeCount++;
  }

  /** The player `peer` left: their entries go, as their name does (room-names.ts). */
  drop(peer: string) {
    this.heardAt.delete(peer);
    if (this.byPeer.delete(peer)) this.changeCount++;
  }

  /** Each other player's values for `id`, with the name the host gave them; none for a player the host hasn't named. */
  entries(id: string) {
    const out: { value: number; who: string }[] = [];
    for (const [peer, table] of this.byPeer) {
      const values = table.get(id),
        who = values && this.g.nameOf(peer);
      if (!values || !who) continue;
      for (const value of values) out.push({ value, who });
    }
    return out;
  }

  /** The room ended, or this player is in another: nobody else's records, and the whole table goes to the next. */
  reset() {
    this.byPeer.clear();
    this.heardAt.clear();
    this.sentById.clear();
    this.fullDue = true;
    this.changeCount++;
  }
}

// whether two peers' tables hold the same values for the same ids
function sameTable(a: ReadonlyMap<string, number[]> | undefined, b: ReadonlyMap<string, number[]>) {
  if (!a) return !b.size;
  if (a.size !== b.size) return false;
  for (const [id, values] of b) {
    const was = a.get(id);
    if (!was || was.length !== values.length || was.some((v, i) => v !== values[i])) return false;
  }
  return true;
}
