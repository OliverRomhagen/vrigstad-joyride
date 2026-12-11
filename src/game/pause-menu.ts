// The pause menu (part of #78): Esc, or the Menu button, stops the game and shows the settings. DOM over the canvas.
// The settings themselves are the store's (src/game/settings.svelte.ts), shown by a Svelte panel the page mounts in it.
import type { Input } from './input';
import { PanelId, PanelKind, type Panels } from './panels.svelte';
import type { GameState } from './state';

/** What the pause menu reads from the rest of the game. */
export interface PauseMenuDeps {
  root: HTMLElement; // #pause, with #resume inside
  canvas: Pick<HTMLElement, 'focus'>;
  behind: Pick<HTMLElement, 'inert'>[]; // the HUD and menus under the panel: Tab and clicks can't reach them while it's open
  game: Pick<GameState, 'started' | 'paused'>;
  readonly input: Pick<Input, 'releaseKeys'>;
  panels: Pick<Panels, 'register' | 'open' | 'close'>; // frees the cursor while it's open
}

export class PauseMenu {
  private readonly g: PauseMenuDeps;

  constructor(g: PauseMenuDeps) {
    this.g = g;
    g.root.querySelector('#resume')!.addEventListener('click', this.resume);
    g.panels.register({
      id: PanelId.PAUSE,
      kind: PanelKind.SCREEN,
      needsCursor: true,
      takeKey: this.key,
      close: this.resume,
    });
  }

  get isOpen() {
    return !this.g.root.hidden;
  }

  /** lockLost: Esc freed a locked mouse (the browser keeps that Esc), so Resume takes the lock back. */
  open(lockLost = false) {
    const { root, game, input, panels } = this.g;
    if (this.isOpen && lockLost) panels.open(PanelId.PAUSE, true); // a browser that also sends the Esc that freed the lock
    if (!game.started || this.isOpen) return;
    panels.open(PanelId.PAUSE, lockLost);
    game.paused = true;
    input.releaseKeys();
    root.hidden = false;
    for (const el of this.g.behind) el.inert = true;
    root.querySelector<HTMLElement>('#resume')!.focus();
  }

  resume = () => {
    const { root, game, canvas, panels } = this.g;
    root.hidden = true;
    for (const el of this.g.behind) el.inert = false;
    game.paused = false;
    canvas.focus();
    panels.close(PanelId.PAUSE); // locks the mouse again if it was locked before
  };

  /** Sees each key first while open: Esc resumes, the game keys wait. True when the menu took the key. */
  private key = (e: KeyboardEvent) => {
    if (!this.isOpen) return false;
    if (e.code === 'Escape' && !e.repeat) {
      e.preventDefault();
      this.resume();
    }
    return true;
  };
}

/** Opens the pause menu when the tab is hidden, so the police can't catch you while you're away (#78). */
export function pauseWhenHidden(doc: Pick<Document, 'addEventListener' | 'hidden'>, pause: Pick<PauseMenu, 'open'>) {
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) pause.open();
  });
}
