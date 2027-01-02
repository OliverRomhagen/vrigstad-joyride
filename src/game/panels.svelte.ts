// What is open over the game (#335, step 1 of docs/plans/panels.md): the dev console, the pause menu, the menu plate and
// the garage register here, and the game asks the store which are open instead of asking each of them. The window on
// top sees each key first, and the cursor is held through Input while any of them is open. Page code: it routes
// keyboard events. Layout (where a window is, how big) comes with the floating frame, in step 2.

import type { Input } from './input';

/** Every window and screen that registers, by the id it registers with. Kebab-case: layouts will save them (step 2). */
export const PanelId = {
  CONSOLE: 'console',
  PAUSE: 'pause',
  MENU_PLATE: 'menu-plate',
  GARAGE: 'garage',
  TOY_WORKSHOP: 'toy-workshop',
  GUN_BENCH: 'gun-bench',
  BUILD: 'build',
  LOOK: 'look',
  INVENTORY: 'inventory',
  MODE_SETUP: 'mode-setup',
  NOTE: 'note',
  SLOT_MACHINE: 'slot-machine',
  TUNE: 'tune',
  MINIMAP_LAYERS: 'minimap-layers',
} as const;
export type PanelId = (typeof PanelId)[keyof typeof PanelId];

/**
 * A window shows while the game runs on (the console). A screen fills or blocks the view (the pause menu, the garage,
 * and the menu plate, which counts as one in every "is something open" check): it is always above every window, and
 * opening it closes them.
 */
export const PanelKind = { WINDOW: 'window', SCREEN: 'screen' } as const;
export type PanelKind = (typeof PanelKind)[keyof typeof PanelKind];

/**
 * A panel: content that mounts itself into an element it is given, and doesn't know where that is shown. The contract
 * is docs/console.md's ("Panels and plugins"); the menu's tabs are the first panels (#1471), and the console's come
 * next. `mount` may return what unmounts it.
 */
export interface Panel<Id extends string = string> {
  readonly id: Id;
  readonly title: string;
  // biome-ignore lint/suspicious/noConfusingVoidType: a panel with nothing to undo returns nothing, as docs/console.md's do
  mount(el: HTMLElement): void | (() => void);
}

/** What a window or screen tells the store when it registers. */
export interface PanelEntry {
  readonly id: PanelId;
  readonly kind: PanelKind;
  /** It needs the mouse free: a locked mouse is let go while it is open, and locked again once nothing needs it. */
  readonly needsCursor: boolean;
  /** Sees a key, open or not (§ opens the console, P your pets); true when it used it. */
  takeKey(e: KeyboardEvent): boolean;
  /** Closes it, as when a screen opens over a window. */
  close(): void;
}

export interface PanelsDeps {
  /** A getter: Input sees keys through the store, so it's made after it. */
  readonly cursor: Pick<Input, 'holdCursor' | 'releaseCursor' | 'relockLater'>;
}

export class Panels {
  private readonly g: PanelsDeps;
  private readonly entries = new Map<PanelId, PanelEntry>();
  /** The open ones, the one on top last. */
  private stack = $state<PanelId[]>([]);

  constructor(g: PanelsDeps) {
    this.g = g;
  }

  /** Adds a window or screen. It can come late: a lab's loads with `import()`. */
  register(entry: PanelEntry) {
    if (this.entries.has(entry.id)) throw new Error(`Panels: ${entry.id} is already registered`);
    this.entries.set(entry.id, entry);
  }

  isOpen(id: PanelId) {
    return this.stack.includes(id);
  }

  /** Anything open, a window or a screen. */
  get anyOpen() {
    return this.stack.length > 0;
  }

  /** A screen is open: the pause menu, the menu plate or the garage. */
  get screenOpen() {
    // An index loop, not .some() or for-of: the weapons read this every frame, and those allocate a closure or an iterator
    const { stack } = this;
    for (let i = 0; i < stack.length; i++) if (this.entry(stack[i]).kind === PanelKind.SCREEN) return true;
    return false;
  }

  /**
   * Called by a window or screen as it opens; nothing if it's open already. `lockLost`: Esc let go of a locked mouse
   * just before (the browser keeps that Esc), so the mouse is locked again when the last one closes.
   */
  open(id: PanelId, lockLost = false) {
    const entry = this.entry(id),
      { cursor } = this.g;
    if (!this.isOpen(id)) {
      if (entry.needsCursor) cursor.holdCursor(); // before the windows below close, so their release doesn't lock it
      this.stack = entry.kind === PanelKind.SCREEN ? [...this.stack, id] : this.withWindow(id);
    }
    if (lockLost && entry.needsCursor) cursor.relockLater();
    if (entry.kind === PanelKind.SCREEN)
      for (const other of this.stack) if (this.entry(other).kind === PanelKind.WINDOW) this.entry(other).close();
  }

  /** Called by a window or screen as it closes; nothing if it isn't open. */
  close(id: PanelId) {
    if (!this.isOpen(id)) return;
    this.stack = this.stack.filter(open => open !== id);
    if (this.entry(id).needsCursor) this.g.cursor.releaseCursor();
  }

  /** Each key, before the game's own: the open ones from the top, then the closed ones; true when one used it. */
  takeKey = (e: KeyboardEvent) => {
    for (let i = this.stack.length - 1; i >= 0; i--) if (this.entry(this.stack[i]).takeKey(e)) return true;
    for (const entry of this.entries.values()) if (!this.isOpen(entry.id) && entry.takeKey(e)) return true;
    return false;
  };

  /** The stack with a window added on top of the other windows, under every screen. */
  private withWindow(id: PanelId) {
    const firstScreen = this.stack.findIndex(open => this.entry(open).kind === PanelKind.SCREEN);
    if (firstScreen < 0) return [...this.stack, id];
    return [...this.stack.slice(0, firstScreen), id, ...this.stack.slice(firstScreen)];
  }

  private entry(id: PanelId) {
    const entry = this.entries.get(id);
    if (!entry) throw new Error(`Panels: ${id} isn't registered`);
    return entry;
  }
}
