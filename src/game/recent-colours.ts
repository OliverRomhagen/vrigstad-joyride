// The colours the player painted a car in lately (#1044), kept between visits as a short list of #rrggbb under one key, so
// they come back as presets in the colour picker. The car's own colour isn't saved: no car is yet (#433). Pure: the page
// passes in where it's kept (localStorage), as AppearanceStore does, so the rules run in a unit test with a stub.
import type { MacroStorage } from './macros';
import { isHexColour } from './sim/colour';

export const RECENT_COLOURS_KEY = 'vrigstad-joyride.recent-colours';
export const RECENT_COLOURS_MAX = 6;

/** The colours in a saved value, newest first: anything that isn't a list of #rrggbb is dropped, and so are repeats. */
export function parseRecentColours(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const v of raw) if (isHexColour(v) && !out.includes(v) && out.length < RECENT_COLOURS_MAX) out.push(v);
  return out;
}

export class RecentColours {
  private colours: string[] | null = null;

  constructor(private readonly storage: () => MacroStorage) {}

  /** The colours, newest first; empty when none is saved, the save is damaged, or the storage is blocked. */
  list(): readonly string[] {
    if (this.colours) return this.colours;
    try {
      const raw = this.storage().getItem(RECENT_COLOURS_KEY);
      this.colours = raw === null ? [] : parseRecentColours(JSON.parse(raw));
    } catch {
      this.colours = [];
    }
    return this.colours;
  }

  /** Puts a colour first, and saves. It stays in the list for this visit when the storage is blocked or full. */
  add(hex: string) {
    if (!isHexColour(hex)) return;
    this.colours = [hex, ...this.list().filter(c => c !== hex)].slice(0, RECENT_COLOURS_MAX);
    try {
      this.storage().setItem(RECENT_COLOURS_KEY, JSON.stringify(this.colours));
    } catch {
      // the colours last for this visit only
    }
  }
}
