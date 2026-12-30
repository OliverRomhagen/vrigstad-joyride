// The Map layers list by the minimap: a round button, or O, opens a list of switches, one per layer of the minimap
// (minimap-layers.ts), saved as the settings `minimap-<layer>`. A window in the window store (panels.svelte.ts): the game
// runs on while it is open, it frees a locked mouse, and it sees each key first. Esc closes it before the pause menu takes
// Esc, and the keys a switch and Tab use (Tab, Space) are its own while focus is in it. The movement keys, E, R and V
// still reach the game; the modules' own controls (firing, holster, crouch) and M wait while it holds the cursor, as
// under any window that does. ./MinimapLayersButton.svelte draws it.
import type { Input } from '#game/input';
import type { MinimapLayer } from '#game/minimap-layers';
import { PanelId, PanelKind, type Panels } from '#game/panels.svelte';
import { minimapSetting, type Settings } from '#game/settings.svelte';

/** The key that opens and closes the list: its code, and the letter its button shows. */
export const LAYERS_KEY = { CODE: 'KeyO', LABEL: 'O' } as const;
/** The other key that closes it, as its code. */
const CLOSE_CODE = 'Escape';
/** The brake: held into the list, its repeats would arm the switch under focus. */
const SPACE_CODE = 'Space';
/** The keys a focused switch and Tab use, which the game doesn't get while focus is in the list. */
const LIST_KEYS: ReadonlySet<string> = new Set(['Tab', SPACE_CODE]);

/** Where focus goes when the list closes. */
export const FocusTo = {
  BUTTON: 'button', // back to the button: Esc, or a keyboard press of the button
  GAME: 'game', // to the game: O, a click or tap outside the list, or one on the button
  NONE: 'none', // left where it went: Tab out of the list, or a screen that opened over it
} as const;
export type FocusTo = (typeof FocusTo)[keyof typeof FocusTo];

export interface MinimapLayersMenuDeps {
  panels: Pick<Panels, 'register' | 'open' | 'close' | 'screenOpen'>;
  settings: Pick<Settings, 'get' | 'set'>;
  canvas: Pick<HTMLElement, 'focus'>; // the game, which gets focus back after a click outside the list
  readonly input: Pick<Input, 'isGameKey'>; // a getter: Input is made after the window store
  readonly started: boolean; // O does nothing before Start
  readonly mapHidden: boolean; // the minimap isn't shown (the training room has none): nothing opens its list
}

/** What the view gives the store once it's drawn: where it is, and its button. */
export interface MinimapLayersView {
  root: Pick<HTMLElement, 'contains'>;
  button: Pick<HTMLElement, 'focus'>;
}

export class MinimapLayersMenu {
  isOpen = $state(false);
  /** it was opened from the keyboard: the first switch takes focus, so the keyboard starts inside the list */
  focusList = $state(false);
  private readonly g: MinimapLayersMenuDeps;
  // where focus goes when Esc closes it: where it was opened from, the button only for the keyboard there, so Enter (an
  // action key) pressed after it never lands on the button and opens it again
  private escTo: FocusTo = FocusTo.GAME;
  private view: MinimapLayersView | null = null;

  constructor(g: MinimapLayersMenuDeps) {
    this.g = g;
    g.panels.register({
      id: PanelId.MINIMAP_LAYERS,
      kind: PanelKind.WINDOW,
      needsCursor: true,
      takeKey: this.takeKey,
      close: () => this.close(FocusTo.NONE), // a screen opened over it, and takes focus itself
    });
  }

  attach(view: MinimapLayersView) {
    this.view = view;
  }

  /** Whether a layer is on. */
  shows(layer: MinimapLayer): boolean {
    return this.g.settings.get(minimapSetting(layer));
  }

  /** Shows or hides a layer, saved as its setting. */
  show(layer: MinimapLayer, on: boolean) {
    this.g.settings.set(minimapSetting(layer), on);
  }

  /** The button was pressed; `byKeyboard` when Enter or Space pressed it, which moves focus into the list. Only a keyboard
   *  press hands focus back to the button on closing: after a click, Enter (an action key) would land on it and open it again. */
  toggle(byKeyboard: boolean) {
    if (this.isOpen) this.close(byKeyboard ? FocusTo.BUTTON : FocusTo.GAME);
    else this.open(byKeyboard, byKeyboard ? FocusTo.BUTTON : FocusTo.GAME);
  }

  /** Opens it; `focusList` moves focus into it, and `escTo` is where Esc sends focus back. */
  open(focusList = false, escTo: FocusTo = FocusTo.GAME) {
    if (this.isOpen || this.g.panels.screenOpen || this.g.mapHidden) return;
    this.g.panels.open(PanelId.MINIMAP_LAYERS); // lets go of a locked mouse
    this.focusList = focusList;
    this.escTo = escTo;
    this.isOpen = true;
  }

  close(to: FocusTo) {
    if (!this.isOpen) return;
    this.isOpen = false;
    if (to === FocusTo.BUTTON) this.view?.button.focus();
    else if (to === FocusTo.GAME) this.g.canvas.focus();
    this.g.panels.close(PanelId.MINIMAP_LAYERS); // locks the mouse again if it was locked before
  }

  /** A press anywhere: one outside the list and its button closes it, and focus goes to the game. */
  pressed(target: EventTarget | null) {
    if (this.isOpen && !this.inside(target)) this.close(FocusTo.GAME);
  }

  /** Focus moved to `to`: out of the list and its button closes it, leaving focus there. Null (a click on the list's plate) doesn't. */
  focusMoved(to: EventTarget | null) {
    if (this.isOpen && to !== null && !this.inside(to)) this.close(FocusTo.NONE);
  }

  // O opens and closes it; while open, Esc closes it, and the keys the list uses are its own while focus is in it
  private takeKey = (e: KeyboardEvent) => {
    if (e.code === LAYERS_KEY.CODE && !e.repeat && this.g.input.isGameKey(e)) {
      if (this.isOpen) this.close(FocusTo.GAME);
      else {
        if (this.g.started) this.open(true); // which refuses under a screen, or with the minimap hidden
        if (!this.isOpen) return false;
      }
      e.preventDefault();
      return true;
    }
    if (!this.isOpen) return false;
    if (e.code === CLOSE_CODE) {
      e.preventDefault();
      this.close(this.escTo);
      return true;
    }
    if (!this.inside(e.target)) return false;
    if (e.code === SPACE_CODE && e.repeat) {
      e.preventDefault(); // the brake held on: it goes on braking, and never flips the switch
      return false;
    }
    return LIST_KEYS.has(e.code);
  };

  private inside(target: EventTarget | null) {
    return !!this.view && target !== null && this.view.root.contains(target as Node);
  }
}
