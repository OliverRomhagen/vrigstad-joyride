// The Map layers list by the minimap: a round button that opens a list of switches, one per layer of the minimap
// (minimap-layers.ts), saved as the settings `minimap-<layer>`. A window in the window store (panels.svelte.ts): the game
// runs on while it is open, it frees a locked mouse, and it sees each key first, so Esc closes it before the pause menu
// takes Esc and a key pressed in the list never reaches the game. ./MinimapLayersButton.svelte draws it.
import type { MinimapLayer } from '#game/minimap-layers';
import { PanelId, PanelKind, type Panels } from '#game/panels.svelte';
import { minimapSetting, type Settings } from '#game/settings.svelte';

/** The key that closes the list, as its code. */
const CLOSE_CODE = 'Escape';

/** Where focus goes when the list closes: back to the button for the keyboard, to the game after a click or a tap. */
export const FocusTo = { BUTTON: 'button', GAME: 'game' } as const;
export type FocusTo = (typeof FocusTo)[keyof typeof FocusTo];

export interface MinimapLayersMenuDeps {
  panels: Pick<Panels, 'register' | 'open' | 'close'>;
  settings: Pick<Settings, 'get' | 'set'>;
  canvas: Pick<HTMLElement, 'focus'>; // the game, which gets focus back after a click outside the list
}

/** What the view gives the store once it's drawn: where it is, and its button. */
export interface MinimapLayersView {
  root: Pick<HTMLElement, 'contains'>;
  button: Pick<HTMLElement, 'focus'>;
}

export class MinimapLayersMenu {
  isOpen = $state(false);
  private readonly g: MinimapLayersMenuDeps;
  private view: MinimapLayersView | null = null;

  constructor(g: MinimapLayersMenuDeps) {
    this.g = g;
    g.panels.register({
      id: PanelId.MINIMAP_LAYERS,
      kind: PanelKind.WINDOW,
      needsCursor: true,
      takeKey: this.takeKey,
      close: () => this.close(FocusTo.GAME), // a screen opened over it, and takes focus itself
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

  toggle = () => {
    if (this.isOpen) this.close(FocusTo.BUTTON);
    else this.open();
  };

  open() {
    if (this.isOpen) return;
    this.g.panels.open(PanelId.MINIMAP_LAYERS); // lets go of a locked mouse
    this.isOpen = true;
  }

  close(to: FocusTo) {
    if (!this.isOpen) return;
    this.isOpen = false;
    if (to === FocusTo.BUTTON) this.view?.button.focus();
    else this.g.canvas.focus();
    this.g.panels.close(PanelId.MINIMAP_LAYERS); // locks the mouse again if it was locked before
  }

  /** A press anywhere: one outside the list and its button closes it, and focus goes to the game. */
  pressed(target: EventTarget | null) {
    if (this.isOpen && !this.inside(target)) this.close(FocusTo.GAME);
  }

  // while it is open: Esc closes it, and a key pressed in it (Space on a switch, Tab) is its own, not the game's
  private takeKey = (e: KeyboardEvent) => {
    if (!this.isOpen) return false;
    if (e.code === CLOSE_CODE) {
      e.preventDefault();
      this.close(FocusTo.BUTTON);
      return true;
    }
    return this.inside(e.target);
  };

  private inside(target: EventTarget | null) {
    return !!this.view && target !== null && this.view.root.contains(target as Node);
  }
}
