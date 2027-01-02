// What named characters remember of you between visits (#3029): each player's own, by conversation id, saved as JSON
// under one key, as the records are (records-store.ts). Pure: no DOM. The page passes in where it's kept (localStorage)
// as a getter, which throws where site data is blocked, so the rules run in a unit test with a stub.
//
// A memory only grows (you have met, a flag is set), so a save is merged with what's there rather than written over it:
// what another tab was told since is kept. The dev console's `talk-forget` is what takes one out again (#3129).
import type { MacroStorage } from '#game/macros';
import { newMemory, type TalkMemory } from './conversation';

export const MEMORIES_KEY = 'vrigstad-joyride.talks';
/** The save's shape: bump it when the shape changes, and read the old one or start over. */
const MEMORIES_VERSION = 1;

export class TalkMemories {
  private readonly byId = new Map<string, TalkMemory>();
  // started over for this visit (fresh): what is saved of them stays out of the memory in play
  private readonly freshIds = new Set<string>();

  constructor(private readonly storage: () => MacroStorage) {}

  /** What the character whose conversation is `id` remembers of you: the same object every time, to write into. */
  of(id: string): TalkMemory {
    let memory = this.byId.get(id);
    if (!memory) {
      memory = newMemory();
      this.byId.set(id, memory);
      merge(memory, this.read()?.get(id));
    }
    return memory;
  }

  /** Saves what is remembered now. Where the storage refuses, it still lasts the visit. */
  keep() {
    const saved = this.read();
    if (!saved) return;
    for (const [id, memory] of this.byId) {
      const all = this.freshIds.has(id) ? { met: memory.met, flags: [...memory.flags] } : memory;
      merge(all, saved.get(id));
      saved.set(id, all);
    }
    this.write(saved);
  }

  /** `id` remembers nothing of you for the rest of the visit, as on a first meeting; what is saved stays saved. */
  fresh(id: string) {
    this.freshIds.add(id);
    clear(this.of(id));
  }

  /** Forgets `id`, or everyone, here and in the save; false when the save couldn't be changed. */
  forget(id?: string): boolean {
    for (const [known, memory] of this.byId) {
      if (id !== undefined && known !== id) continue;
      clear(memory);
      this.freshIds.delete(known);
    }
    const saved = this.read();
    if (!saved) return false;
    if (id === undefined) saved.clear();
    else saved.delete(id);
    return this.write(saved);
  }

  private write(saved: ReadonlyMap<string, TalkMemory>): boolean {
    try {
      this.storage().setItem(MEMORIES_KEY, JSON.stringify({ v: MEMORIES_VERSION, talks: Object.fromEntries(saved) }));
      return true;
    } catch {
      return false; // blocked or full: it lasts this visit
    }
  }

  // null when the save mustn't be written over: it can't be read, or a newer game wrote it. A damaged one is empty
  private read(): Map<string, TalkMemory> | null {
    const byId = new Map<string, TalkMemory>();
    let raw: string | null;
    try {
      raw = this.storage().getItem(MEMORIES_KEY);
    } catch {
      return null;
    }
    let saved: unknown;
    try {
      saved = JSON.parse(raw ?? 'null');
    } catch {
      return byId;
    }
    if (typeof saved !== 'object' || saved === null) return byId;
    const { v, talks } = saved as { v?: unknown; talks?: unknown };
    if (typeof v === 'number' && v > MEMORIES_VERSION) return null;
    if (v !== MEMORIES_VERSION || typeof talks !== 'object' || talks === null) return byId;
    for (const [id, entry] of Object.entries(talks)) {
      const { met, flags } = (entry ?? {}) as { met?: unknown; flags?: unknown };
      byId.set(id, {
        met: met === true,
        flags: Array.isArray(flags) ? flags.filter((f): f is string => typeof f === 'string') : [],
      });
    }
    return byId;
  }
}

// emptied in place: the object is the one already handed out
function clear(memory: TalkMemory) {
  memory.met = false;
  memory.flags.length = 0;
}

function merge(into: TalkMemory, from: TalkMemory | undefined) {
  if (!from) return;
  into.met ||= from.met;
  for (const f of from.flags) if (!into.flags.includes(f)) into.flags.push(f);
}
