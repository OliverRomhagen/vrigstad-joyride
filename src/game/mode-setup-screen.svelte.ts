// A mode's setup screen: what a player picks before the mode starts (sim/mode-setup.ts describes it as data, the arena
// first: `arena setup`). A screen in the window store (panels.svelte.ts), like the bag: it pauses the game, frees the
// cursor and sees each key first while open. Start runs the one console line the picks make (setupLine), so a refusal
// reads as it would in the console and the screen stays open on it. ui/ModeSetupScreen.svelte draws it. Page code: it
// takes keys.
import type { Outcome } from './commands';
import type { Input } from './input';
import { PanelId, PanelKind, type Panels } from './panels.svelte';
import { type ModeSetup, type SetupValue, type SetupValues, setupLine } from './sim/mode-setup';

/** The key that closes it, as Cancel's title names it. */
export const SETUP_CLOSE_KEY = { CODE: 'Escape', LABEL: 'Esc' } as const;

export interface ModeSetupScreenDeps {
  root: Pick<HTMLElement, 'hidden'>; // #mode-setup, which the view is mounted into
  behind: Pick<HTMLElement, 'inert'>[]; // the HUD, the menus and the canvas under it: Tab and clicks can't reach them while it's open
  canvas: Pick<HTMLElement, 'focus'>;
  game: { readonly started: boolean; paused: boolean };
  readonly input: Pick<Input, 'releaseKeys'>;
  panels: Pick<Panels, 'register' | 'open' | 'close' | 'screenOpen'>;
  run(line: string): Outcome; // Start's command
}

export class ModeSetupScreen {
  isOpen = $state(false);
  /** the setup shown, while open */
  setup = $state.raw<ModeSetup | null>(null);
  /** what is picked, by field id */
  values = $state.raw<SetupValues>({});
  /** what Start was told when it was refused, for the screen to show; '' otherwise */
  note = $state('');
  private readonly g: ModeSetupScreenDeps;
  private pausedBefore = false;

  constructor(g: ModeSetupScreenDeps) {
    this.g = g;
    g.panels.register({
      id: PanelId.MODE_SETUP,
      kind: PanelKind.SCREEN,
      needsCursor: true,
      takeKey: this.takeKey,
      close: this.close,
    });
  }

  /** Opens it on `setup`, holding `values`: false before Start, or with another screen open. */
  open(setup: ModeSetup, values: SetupValues): boolean {
    const { root, game, input, panels } = this.g;
    if (!game.started || panels.screenOpen) return false;
    this.setup = setup;
    this.values = values;
    this.note = '';
    panels.open(PanelId.MODE_SETUP);
    this.pausedBefore = game.paused;
    game.paused = true;
    input.releaseKeys();
    root.hidden = false;
    this.isOpen = true;
    for (const el of this.g.behind) el.inert = true;
    return true;
  }

  /** Cancel or Esc: closed, with nothing started. */
  close = () => {
    if (!this.isOpen) return;
    const { root, game, canvas, panels } = this.g;
    root.hidden = true;
    this.isOpen = false;
    for (const el of this.g.behind) el.inert = false;
    game.paused = this.pausedBefore;
    canvas.focus();
    panels.close(PanelId.MODE_SETUP); // locks the mouse again if it was locked before
  };

  /** Sets a field's value: a choice's option, a pick's options, a level's slider values. */
  set(fieldId: string, value: SetupValue) {
    this.values = { ...this.values, [fieldId]: value };
    this.note = '';
  }

  /**
   * Start: the picks' line run, with the screen still open (the game paused under it); closed when it is done, kept
   * open with its refusal when it isn't. Closing only on success keeps a refusal from locking the cursor and letting it
   * go again, and keeps focus on Start while the note says why.
   */
  start = () => {
    if (!this.setup) return;
    const outcome = this.g.run(setupLine(this.setup, this.values));
    if (outcome.ok) this.close();
    else this.note = outcome.text;
  };

  /** Sees each key first while open: Esc closes it; the game's keys wait. */
  private takeKey = (e: KeyboardEvent): boolean => {
    if (!this.isOpen) return false;
    if (e.code === SETUP_CLOSE_KEY.CODE && !e.repeat) {
      e.preventDefault();
      this.close();
    }
    return true; // Tab still moves between the buttons: the key isn't prevented
  };
}
