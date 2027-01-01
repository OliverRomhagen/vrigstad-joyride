// Multiplayer prototype (lab: multiplayer, the design in #1457): the players' names in a room (#3001), which the room's
// top tens show beside their entries (room-records.ts). Each player sets their own once (../player-profile.ts) and
// tells the host; the host keeps the one table of who is shown as what, with no two the same, and the room shows only
// its names. Who a name belongs to is the transport's `from`, never a field of the message. No three.js or DOM here.
import { checkName, isShowableName, NameCheck, nameKey, normalName } from '#game/sim/player-name';
import { MAX_ROOM } from './relay-protocol';

/** What a player's name message holds: their own name as they set it, '' for none. At most this many characters */
const MAX_NAME_CHARS = 64;
/** the longest player id a table may hold: past any connector's */
const MAX_ID_CHARS = 64;
// A guest's name rides its first NAME_REPEATS snapshots, again after someone new is heard or it changes, and one every
// NAME_REFRESH_MS: a snapshot may be lost, as a toy's build may (toys.ts BuildSender)
const NAME_REPEATS = 3,
  NAME_REFRESH_MS = 2000,
  // the host's table rides its reliable welcome, the next TABLE_REPEATS snapshots after it changes and one every
  // TABLE_REFRESH_MS, as the room's rules do (session.ts)
  TABLE_REPEATS = 3,
  TABLE_REFRESH_MS = 1000;

/** The host's table: each player's id and the name the room shows them by, the host first, then in the order they came. */
export type NameTable = [id: string, shown: string][];

/** What a player with no name, or one the rules refuse, is shown as: their number in the order they came, the host 1. */
export const unnamed = (n: number) => `Player ${n}`;

const isText = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;

/** Whether a peer's name message is one: a string, short enough. What it says is checked by the host (checkName). */
export const isNameMessage = (v: unknown) => isText(v, MAX_NAME_CHARS);

/** Whether a peer's table is one: at most a room's players, each an id and a name. Only the host's is ever read. */
export const isNameTable = (v: unknown) =>
  Array.isArray(v) &&
  v.length <= MAX_ROOM &&
  v.every(p => Array.isArray(p) && p.length === 2 && isText(p[0], MAX_ID_CHARS) && isText(p[1], MAX_NAME_CHARS));

/** What the names read from the session and tell the game. */
export interface RoomNamesDeps {
  /** this player's id */
  me: string;
  /** this player's name as they set it, '' for none */
  own(): string;
  /**
   * the room's host shows this player as `shown`: their own name (`isOwn`), or another, as theirs was taken or refused;
   * told once each time it changes
   */
  named?(shown: string, isOwn: boolean): void;
}

/** One player's name as the host gave it: what they asked for then, and what they got. */
type Given = { asked: string; shown: string };

/** The names of one room, as the host settles them and every player shows them. */
export class RoomNames {
  private readonly g: RoomNamesDeps;
  // what the room shows each player as, by id: the host's table as last heard, or the host's own; only the ids in it
  private readonly shownById = new Map<string, string>();
  private changeCount = 0; // goes up whenever shownById does: a top ten shown redraws with the new names
  private saidShown = ''; // the name this player was last told they have
  // as a guest: which of the next snapshots carry the name, and when one last did (ms, this clock)
  private nameLeft = NAME_REPEATS;
  private nameSentAt = Number.NEGATIVE_INFINITY;
  private nameSent = '';
  private tableAt = Number.NEGATIVE_INFINITY; // the host's time (ms) of the snapshot whose table was last taken
  // As the host: each guest's name as they asked for it, in the order they were first heard, their number in that order
  // (the host is 1), and what each was given
  private readonly askedById = new Map<string, string>();
  private readonly numberById = new Map<string, number>();
  private nextNumber = 2;
  private readonly givenById = new Map<string, Given>();
  private readonly changedAt = new Map<string, number>(); // when each guest's name last changed (ms, this clock)
  private hostGiven: Given | null = null;
  private table: NameTable = [];
  private tableLeft = 0;
  private tableSentAt = Number.NEGATIVE_INFINITY;

  constructor(g: RoomNamesDeps) {
    this.g = g;
  }

  /** The name the room shows the player `id` by, as the host gave it; null before the host has said. */
  nameOf(id: string): string | null {
    return this.shownById.get(id) ?? null;
  }

  /** Goes up whenever `nameOf` may give something else. */
  get changes() {
    return this.changeCount;
  }

  /** Someone new is heard: this player's name goes with the next snapshots, not up to NAME_REFRESH_MS later. */
  heardNew() {
    this.nameLeft = NAME_REPEATS;
  }

  /** As a guest: this player's name, for the snapshot that goes at `clock` (ms), or undefined when it needn't go. */
  nameToSend(clock: number): string | undefined {
    const name = normalName(this.g.own()).slice(0, MAX_NAME_CHARS);
    if (name !== this.nameSent) this.nameLeft = NAME_REPEATS;
    if (clock - this.nameSentAt >= NAME_REFRESH_MS) this.nameLeft = Math.max(this.nameLeft, 1);
    if (this.nameLeft <= 0) return undefined;
    this.nameLeft--;
    this.nameSentAt = clock;
    this.nameSent = name;
    return name;
  }

  /**
   * As the host: the guest `id` asks at `clock` (ms) to be shown as `name` (checked on arrival: isNameMessage). Their
   * first name is taken at once; a change at most once every NAME_REFRESH_MS, so a guest can't churn the table: one
   * refused comes again with the guest's next refresh.
   */
  fromGuest(id: string, name: string, clock: number) {
    if (!this.numberById.has(id)) this.numberById.set(id, this.nextNumber++);
    const asked = this.askedById.get(id);
    if (asked === name) return;
    if (asked !== undefined && clock - (this.changedAt.get(id) ?? Number.NEGATIVE_INFINITY) < NAME_REFRESH_MS) return;
    this.changedAt.set(id, clock);
    this.askedById.set(id, name);
    this.settle();
  }

  /** The player `id` left: their name goes, and as the host, from the table, which may free it for another. */
  left(id: string) {
    if (this.shownById.delete(id)) this.changeCount++;
    this.changedAt.delete(id);
    if (!this.askedById.delete(id)) return;
    this.givenById.delete(id);
    this.settle();
  }

  /**
   * As the host: the table, for the snapshot that goes at `clock` (ms), or undefined when it needn't go. Notices the
   * host's own name changing, too.
   */
  tableToSend(clock: number): NameTable | undefined {
    if (this.hostGiven?.asked !== normalName(this.g.own())) this.settle();
    if (this.tableLeft <= 0 && clock - this.tableSentAt < TABLE_REFRESH_MS) return undefined;
    this.tableLeft = Math.max(0, this.tableLeft - 1);
    this.tableSentAt = clock;
    return this.table;
  }

  /** As the host: the whole table, for the welcome of someone new. */
  welcome(): NameTable {
    if (!this.hostGiven) this.settle();
    return this.table;
  }

  /**
   * As a guest: the host's table, from a snapshot sent at `t` on their clock, or from the welcome (`t` null): taken in
   * the same order as the host's rules are (session.ts hostRulesFrom). Checked on arrival (isNameTable).
   */
  fromHost(table: NameTable, t: number | null) {
    if (t === null ? this.tableAt !== Number.NEGATIVE_INFINITY : t <= this.tableAt) return;
    if (t !== null) this.tableAt = t;
    // a name of the characters a name may have, and no longer than one with a number after it; the host is trusted
    // with no more, and any other shows as a player's number by their place in the table
    const shown: NameTable = table.map(([id, name], i) => [id, isShowableName(name) ? name : unnamed(i + 1)]);
    this.show(shown);
    const mine = shown.find(([id]) => id === this.g.me);
    if (mine) this.tell(mine[1]);
  }

  /** The room ended, or this player is in another: no names, and the host's next table is taken whatever its time. */
  reset() {
    this.shownById.clear();
    this.changeCount++;
    this.askedById.clear();
    this.numberById.clear();
    this.changedAt.clear();
    this.givenById.clear();
    this.nextNumber = 2;
    this.hostGiven = null;
    this.table = [];
    this.tableLeft = 0;
    this.tableSentAt = this.tableAt = this.nameSentAt = Number.NEGATIVE_INFINITY;
    this.nameLeft = NAME_REPEATS;
    // a name told in the room ended is taken back, as when the host is left alone (settle)
    if (this.saidShown) {
      this.saidShown = '';
      this.g.named?.('', true);
    }
  }

  // As the host: who is shown as what. The host's own name always stands; then each guest keeps the name they were
  // given while they ask for the same and nobody before them holds it, so the first to come keeps the plain name. The
  // rest get theirs, or the first free of "Mikael 2", "Mikael 3"…; one whose name the rules refuse, or who set none, is
  // "Player n", by the order they came
  private settle() {
    const taken = new Set<string>(),
      own = normalName(this.g.own()),
      hostShown = checkName(own) === NameCheck.OK ? own : unnamed(1);
    this.hostGiven = { asked: own, shown: hostShown };
    taken.add(nameKey(hostShown));
    const order = [...this.askedById.keys()],
      kept = new Set<string>();
    for (const id of order) {
      const given = this.givenById.get(id);
      if (!given || given.asked !== this.askedById.get(id) || taken.has(nameKey(given.shown))) continue;
      taken.add(nameKey(given.shown));
      kept.add(id);
    }
    for (const id of order) {
      if (kept.has(id)) continue;
      const asked = this.askedById.get(id) ?? '',
        base = checkName(asked) === NameCheck.OK ? normalName(asked) : unnamed(this.numberById.get(id) ?? 0);
      let shown = base;
      for (let n = 2; taken.has(nameKey(shown)); n++) shown = `${base} ${n}`;
      taken.add(nameKey(shown));
      this.givenById.set(id, { asked, shown });
    }
    const table: NameTable = [[this.g.me, hostShown]];
    for (const id of order) table.push([id, this.givenById.get(id)?.shown ?? '']);
    const changed = JSON.stringify(table) !== JSON.stringify(this.table);
    this.table = table;
    this.show(table);
    if (changed) this.tableLeft = TABLE_REPEATS;
    // alone, the host is shown to nobody: nothing to tell, and a name told in a room is taken back
    if (this.askedById.size) this.tell(hostShown);
    else if (this.saidShown) {
      this.saidShown = '';
      this.g.named?.('', true);
    }
  }

  // the names in `table` as the room shows them, and no others: an id the host's table no longer has is nobody's, though
  // an older table brought it back after the player left
  private show(table: NameTable) {
    const ids = new Set(table.map(([id]) => id));
    for (const id of this.shownById.keys()) {
      if (ids.has(id)) continue;
      this.shownById.delete(id);
      this.changeCount++;
    }
    for (const [id, shown] of table) {
      if (this.shownById.get(id) === shown) continue;
      this.shownById.set(id, shown);
      this.changeCount++;
    }
  }

  // this player is shown as `shown`: told the game when it changes
  private tell(shown: string) {
    if (shown === this.saidShown) return;
    this.saidShown = shown;
    this.g.named?.(shown, shown === normalName(this.g.own()));
  }
}
