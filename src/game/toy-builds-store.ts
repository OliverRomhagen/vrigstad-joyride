// The RC toys' builds you made yourself (lab rc): a build put on a toy with Prova that is none of the ready-made ones is
// kept under a name of its own, "Mitt bygge 1" and on, so the builds shelf and the toys' setup screen at Lillebror list
// it next visit too. Saved as JSON under one key, as the records are (records-store.ts), and read again before each
// write, so another tab's builds aren't written over. Pure: no DOM. The page passes in where it's kept (localStorage)
// as a getter, which throws where site data is blocked, so the rules run in a unit test with a stub.
import type { MacroStorage } from './macros';
import { AMMOS, type AmmoId } from './sim/ammo';
import { buildToy, type NamedBuild, sameBuild, TOY_PARTS, type ToyBuild, type ToyPart, ToySlot } from './sim/toy-parts';

export const TOY_BUILDS_KEY = 'vrigstad-joyride.toy-builds';
/** The save's shape: bump it when the shape changes, and read the old one or start over. */
const TOY_BUILDS_VERSION = 1;
/** the most builds kept: past it the oldest goes, so the shelf stays a shelf */
export const MAX_OWN_BUILDS = 12;
/** What a build of your own is called, with its number after. */
const OWN_NAME = 'Mitt bygge';
/** the start of an own build's id, as the setup screen's command line names it: `own-3` */
const OWN_ID_PREFIX = 'own-';
/** the highest number an own build's id has, as the saved ids' shape allows (four digits) */
const MAX_OWN_ID = 9999;

/** A build of your own: its id in a command line, its name, and its parts. */
export interface OwnBuild extends NamedBuild {
  readonly id: string;
}

/** What keeping a build did: the build kept (or the one it already was), and whether it lasts past this visit. */
export interface KeepOutcome {
  build: OwnBuild;
  isNew: boolean;
  kept: boolean;
}

export class ToyBuildsStore {
  private builds: OwnBuild[] = []; // this visit's view: the save, and what the storage refused
  private hasRead = false;
  private persists = true;

  constructor(
    private readonly storage: () => MacroStorage,
    private readonly parts: readonly ToyPart[] = TOY_PARTS,
  ) {}

  /** Your builds, oldest first. */
  list(): readonly OwnBuild[] {
    if (!this.hasRead) this.refresh();
    return this.builds;
  }

  /** The build of yours with id `id`, or undefined. */
  byId(id: string): OwnBuild | undefined {
    return this.list().find(b => b.id === id);
  }

  /** Whether your builds are saved: false while the browser refuses, when they last only this visit. */
  get kept() {
    return this.persists;
  }

  /**
   * Keeps `build` as one of yours under the next free name, unless it is one already (the same parts and ammo), or
   * can't be made. Null for a build that can't be made.
   */
  keep(build: ToyBuild): KeepOutcome | null {
    if (buildToy(build, this.parts).refusal) return null;
    const writable = this.refresh(),
      had = this.builds.find(b => sameBuild(b.build, build));
    if (had) return { build: had, isNew: false, kept: this.persists };
    // past the newest number kept, so an id dropped off the shelf isn't given to another build the screen may remember;
    // back to 1 once the numbers run out
    const newest = Math.max(0, ...this.builds.map(b => Number(b.id.slice(OWN_ID_PREFIX.length))));
    let n = newest < MAX_OWN_ID ? newest + 1 : 1;
    while (this.builds.some(b => b.id === OWN_ID_PREFIX + n)) n++;
    const own: OwnBuild = { id: OWN_ID_PREFIX + n, name: `${OWN_NAME} ${n}`, build: { ...build } };
    this.builds = [...this.builds, own].slice(-MAX_OWN_BUILDS);
    this.persists = writable && this.write();
    return { build: own, isNew: true, kept: this.persists };
  }

  // the save as it is now: what's saved wins, as another tab may have kept builds since; a build kept this visit that
  // the storage refused stays too. Returns whether the save may be written over
  private refresh(): boolean {
    const read = this.read();
    this.hasRead = true;
    if (!read) {
      this.persists = false;
      return false;
    }
    const unsaved = this.persists ? [] : this.builds.filter(b => !read.some(r => r.id === b.id));
    this.builds = [...read, ...unsaved].slice(-MAX_OWN_BUILDS);
    return true;
  }

  // null when the storage can't be read or holds a newer game's save, which must not be written over; a damaged save
  // reads as none
  private read(): OwnBuild[] | null {
    let raw: string | null;
    try {
      raw = this.storage().getItem(TOY_BUILDS_KEY);
    } catch {
      return null;
    }
    if (raw === null) return [];
    let saved: unknown;
    try {
      saved = JSON.parse(raw);
    } catch {
      return [];
    }
    if (typeof saved !== 'object' || saved === null) return [];
    const { v, builds } = saved as { v?: unknown; builds?: unknown };
    if (typeof v === 'number' && v > TOY_BUILDS_VERSION) return null;
    if (v !== TOY_BUILDS_VERSION || !Array.isArray(builds)) return [];
    const out: OwnBuild[] = [];
    for (const b of builds) {
      const own = this.checked(b);
      if (own && !out.some(o => o.id === own.id)) out.push(own);
    }
    return out;
  }

  // a saved build as it may be used: an id of the shape we write, and parts that make a toy. Its name is made again from
  // the id's number, as no build is renamed yet, so a name edited into the save never shows
  private checked(b: unknown): OwnBuild | null {
    if (typeof b !== 'object' || b === null) return null;
    const { id, build } = b as { id?: unknown; build?: unknown },
      n = typeof id === 'string' ? /^own-(\d{1,4})$/.exec(id)?.[1] : undefined;
    if (typeof id !== 'string' || n === undefined) return null;
    if (typeof build !== 'object' || build === null || Array.isArray(build)) return null;
    // only the slots and the ammo there are, each read by its own name, never the saved object's own keys
    const from = build as Record<string, unknown>,
      parts: Partial<Record<ToySlot, string>> & { ammo?: AmmoId } = {};
    for (const slot of Object.values(ToySlot)) {
      const part = from[slot];
      if (typeof part === 'string') parts[slot] = part;
    }
    const ammo = AMMOS.find(a => a.id === from.ammo);
    if (ammo) parts.ammo = ammo.id;
    if (buildToy(parts, this.parts).refusal) return null;
    return { id, name: `${OWN_NAME} ${Number(n)}`, build: parts };
  }

  private write(): boolean {
    try {
      this.storage().setItem(TOY_BUILDS_KEY, JSON.stringify({ v: TOY_BUILDS_VERSION, builds: this.builds }));
      return true;
    } catch {
      return false;
    }
  }
}
