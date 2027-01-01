// The player's profile (#3001): the name they set once in the menu's Friends tab, kept between visits and used in
// every room, and an id of their own, for a leaderboard between players later (#2696): nothing reads it yet, and no
// entry of the records keeps it. Saved as JSON under its own key, as the records are (records-store.ts). Pure: no DOM.
// The page passes in where it's kept (localStorage) as a getter, which throws where site data is blocked, and how to
// make an id (net/random-id.ts), so the rules run in a unit test with stubs.
import type { MacroStorage } from './macros';
import { normalName } from './sim/player-name';

export const PROFILE_KEY = 'vrigstad-joyride.player';
/** The save's shape: bump it when the shape changes, and read the old one or start over. */
const PROFILE_VERSION = 1;
/** the longest name read back from the save, in characters: past any name the rules let through */
const SAVED_NAME_MAX = 64;

/** The profile as the game holds it. */
interface Profile {
  id: string;
  name: string;
}

/**
 * The player's name and id. The name is kept as typed, tidied (normalName): the Friends tab warns of a name that
 * breaks the rules (sim/player-name.ts), and a room's host shows such a name as "Spelare n". While the storage refuses,
 * the name lasts the visit.
 */
export class PlayerProfile {
  private profile: Profile | null = null;
  private kept = true; // whether the profile is saved: false while the storage refuses, or holds a newer game's

  constructor(
    private readonly storage: () => MacroStorage,
    private readonly newId: () => string,
  ) {}

  /** the player's name, '' until they set one */
  get name() {
    return this.read().name;
  }

  /** the player's own id, made the first time the profile is read, and kept with the name */
  get id() {
    return this.read().id;
  }

  /** whether the name lasts past this visit: false while the storage refuses */
  get saved() {
    this.read();
    return this.kept;
  }

  /** Sets the name, tidied, and saves it; returns whether it lasts past this visit. */
  setName(raw: string): boolean {
    const p = this.read();
    p.name = normalName(raw).slice(0, SAVED_NAME_MAX);
    if (!this.kept) return false;
    try {
      this.storage().setItem(PROFILE_KEY, JSON.stringify({ v: PROFILE_VERSION, id: p.id, name: p.name }));
    } catch {
      this.kept = false;
    }
    return this.kept;
  }

  // the save, read once: a damaged one, or one in another shape, reads as a new profile and is written over; a newer
  // game's save never is
  private read(): Profile {
    if (this.profile) return this.profile;
    const fresh = (): Profile => ({ id: this.newId(), name: '' });
    let raw: string | null = null;
    try {
      raw = this.storage().getItem(PROFILE_KEY);
    } catch {
      this.kept = false;
    }
    let saved: unknown = null;
    try {
      saved = raw === null ? null : JSON.parse(raw);
    } catch {
      saved = null; // damaged: a new profile
    }
    const { v, id, name } = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>;
    if (typeof v === 'number' && v > PROFILE_VERSION) this.kept = false;
    this.profile =
      v === PROFILE_VERSION && typeof id === 'string' && /^[0-9a-f]{8,64}$/.test(id) && typeof name === 'string'
        ? { id, name: normalName(name).slice(0, SAVED_NAME_MAX) }
        : fresh();
    return this.profile;
  }
}
