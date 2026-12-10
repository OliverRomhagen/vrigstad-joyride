// Keeps the player's look between visits (#18): saved as JSON under one key. Pure: no DOM. The page passes in where it's
// kept (localStorage), as the macros do, so the rules run in a unit test with a stub.
<<<<<<< HEAD
import { type Appearance, DEFAULT_APPEARANCE, parseAppearance } from './sim/appearance';

/** Where the look is kept: localStorage in the page. Reading or writing it may throw (blocked storage). */
export interface LookStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const STORE_KEY = 'joyride.look';

export class AppearanceStore {
  constructor(private readonly storage: () => LookStorage) {}
=======
import type { MacroStorage } from './macros';
import { type Appearance, DEFAULT_APPEARANCE, parseAppearance } from './sim/appearance';

export const STORE_KEY = 'vrigstad-joyride.look';

export class AppearanceStore {
  constructor(private readonly storage: () => MacroStorage) {}
>>>>>>> origin/feat/character-look-save

  /** The saved look, or the default when none is saved, the save is damaged, or the storage is blocked. */
  load(): Appearance {
    try {
      const raw = this.storage().getItem(STORE_KEY);
      return raw === null ? { ...DEFAULT_APPEARANCE } : parseAppearance(JSON.parse(raw));
    } catch {
      return { ...DEFAULT_APPEARANCE };
    }
  }

  /** Saves the look. False when the storage is blocked or full, so the caller can say the look won't last. */
  save(look: Appearance): boolean {
    try {
      this.storage().setItem(STORE_KEY, JSON.stringify(look));
      return true;
    } catch {
      return false;
    }
  }
}
