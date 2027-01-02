// The inventory screen (#713): I, or the Bag plate, pauses the game and shows what you own, a slot to each item in a
// grid, where a tap holds or stows it. A screen in the window store (panels.svelte.ts), like the pause menu: it frees the cursor and sees
// each key first while open. It changes the game only through the item store's commands, so a refusal reads the same
// as in the console. ui/InventoryScreen.svelte draws it and ui/InventoryButton.svelte the plate. Page code: it takes keys.
import type { Outcome } from './commands';
import { EAT_COMMAND } from './drops';
import type { Input } from './input';
import { PanelId, PanelKind, type Panels } from './panels.svelte';
import { OSTKAKA } from './sim/drops';
import { countOf, INVENTORY_COMMANDS, type Inventory, ItemKind, type Items } from './sim/inventory';
import type { Rideable } from './sim/riding';

/** The screen's key: its code, and the letter its plate and close button show. */
export const INVENTORY_KEY = { CODE: 'KeyI', LABEL: 'I' } as const;
/** Eats an ostkaka from your bag without opening it (#2819). */
export const EAT_KEY = { CODE: 'KeyY', LABEL: 'Y' } as const;
/** The other key that closes it, as the close button names it. */
export const CLOSE_KEY = { CODE: 'Escape', LABEL: 'Esc' } as const;

/** One item you own, as the screen lists it. */
export interface InventoryRow {
  id: string;
  name: string;
  /** a counted item's number; null for a tool, which you own once */
  count: number | null;
  isHeld: boolean;
  /** whether a press can put it in your hands now: not a pocket item, nor in a car one that doesn't stay in your hands there (ItemDef.keptInCar) */
  canHold: boolean;
  /** whether a press eats one: an ostkaka */
  canEat: boolean;
}

/** What the inventory screen reads and runs. */
export interface InventoryScreenDeps {
  root: Pick<HTMLElement, 'hidden'>; // #inventory, which the view is mounted into
  behind: Pick<HTMLElement, 'inert'>[]; // the HUD, the menus and the canvas under it: Tab and clicks can't reach them while it's open
  canvas: Pick<HTMLElement, 'focus'>;
  game: {
    readonly started: boolean;
    paused: boolean;
    readonly ride: Rideable | null;
    readonly inCar: boolean;
    readonly inventory: Inventory;
  };
  items: Pick<Items, 'list'>;
  readonly input: Pick<Input, 'releaseKeys' | 'isGameKey'>;
  panels: Pick<Panels, 'register' | 'open' | 'close' | 'screenOpen'>;
  run(line: string): Outcome; // a command, as the screen's buttons run it
  inGarage(): boolean; // the garage tells the store it's open a frame late, so I in that frame is refused here
}

export class InventoryScreen {
  isOpen = $state(false);
  /** what you own, in the order the items were registered */
  rows = $state.raw<InventoryRow[]>([]);
  /** what the last button was told when it was refused, or what eating did, for the screen to show; else '' */
  note = $state('');
  private readonly g: InventoryScreenDeps;
  private pausedBefore = false; // whether the game was paused when the screen opened: closing it puts that back

  constructor(g: InventoryScreenDeps) {
    this.g = g;
    g.panels.register({
      id: PanelId.INVENTORY,
      kind: PanelKind.SCREEN,
      needsCursor: true,
      takeKey: this.takeKey,
      close: this.close,
    });
    this.refresh();
  }

  /** You own something: the Bag plate shows. */
  get hasItems() {
    return this.rows.length > 0;
  }

  /** Reads what you own again; after anything that changed it. */
  refresh() {
    const { items, game } = this.g,
      inv = game.inventory;
    this.rows = items.list
      .filter(def => countOf(inv, def.id) > 0)
      .map(def => ({
        id: def.id,
        name: def.name,
        count: def.kind === ItemKind.COUNTED ? countOf(inv, def.id) : null,
        isHeld: inv.held === def.id,
        canHold: !!def.holdable && (!game.ride || (game.inCar && !!def.keptInCar)), // on a horse (lab horses), nothing
        canEat: def.id === OSTKAKA.id,
      }));
  }

  toggle = () => {
    if (this.isOpen) this.close();
    else this.open();
  };

  open() {
    const { root, game, input, panels } = this.g;
    if (!game.started || this.isOpen || panels.screenOpen || this.g.inGarage()) return;
    this.refresh();
    this.note = '';
    panels.open(PanelId.INVENTORY);
    this.pausedBefore = game.paused;
    game.paused = true;
    input.releaseKeys();
    root.hidden = false;
    this.isOpen = true;
    for (const el of this.g.behind) el.inert = true;
  }

  close = () => {
    if (!this.isOpen) return;
    const { root, game, canvas, panels } = this.g;
    root.hidden = true;
    this.isOpen = false;
    for (const el of this.g.behind) el.inert = false;
    game.paused = this.pausedBefore;
    canvas.focus();
    panels.close(PanelId.INVENTORY); // locks the mouse again if it was locked before
  };

  /** Clears the last refusal, once the keyboard moves on. */
  clearNote() {
    this.note = '';
  }

  hold = (id: string) => this.runCommand(`${INVENTORY_COMMANDS.HOLD} ${id}`);

  stow = () => this.runCommand(INVENTORY_COMMANDS.STOW);

  /** Eats an ostkaka. The toast lies under the screen, so what it did is shown here too. */
  eat = () => {
    this.note = this.g.run(EAT_COMMAND).text;
    this.refresh();
  };

  private runCommand(line: string) {
    const outcome = this.g.run(line);
    this.note = outcome.ok ? '' : outcome.text;
    this.refresh();
  }

  /** Sees each key first: I opens it while nothing else is open; while open, I or Esc closes it and the game keys wait. */
  private takeKey = (e: KeyboardEvent): boolean => {
    if (!this.isOpen) {
      if (e.code !== INVENTORY_KEY.CODE || e.repeat || !this.g.input.isGameKey(e)) return false; // crouch's Option may be held
      this.open(); // which says when it can't open: before Start, under another screen, in the garage
      if (!this.isOpen) return false;
      e.preventDefault();
      return true;
    }
    if ((e.code === CLOSE_KEY.CODE || e.code === INVENTORY_KEY.CODE) && !e.repeat) {
      e.preventDefault();
      this.close();
    }
    return true; // Tab still moves between the buttons: the key isn't prevented
  };
}
