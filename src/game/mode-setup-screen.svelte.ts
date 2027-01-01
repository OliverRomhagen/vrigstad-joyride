// A mode's setup screen: what a player picks before the mode starts (sim/mode-setup.ts describes it as data, the arena
// first: `arena setup`). A screen in the window store (panels.svelte.ts), like the bag: it pauses the game, frees the
// cursor and sees each key first while open. Start runs the one console line the picks make (setupLine), so a refusal
// reads as it would in the console and the screen stays open on it. ui/ModeSetupScreen.svelte draws it. Page code: it
// takes keys.
import type { Outcome } from './commands';
import type { Input } from './input';
import { PanelId, PanelKind, type Panels } from './panels.svelte';
import {
  type ModeSetup,
  type SetupAction,
  SetupFieldKind,
  type SetupValue,
  type SetupValues,
  setupLine,
  shownPicks,
} from './sim/mode-setup';

/** The key that closes it, as the close button's title names it. */
export const SETUP_CLOSE_KEY = { CODE: 'Escape', LABEL: 'Esc' } as const;
/** ms between clearing the note and writing the same refusal again: long enough for a screen reader to see it go */
const NOTE_AGAIN_MS = 100;
/** The keys that press Start from a field (a radio, a checkbox, a slider), as a form's Enter would. */
const SETUP_START_CODES: readonly string[] = ['Enter', 'NumpadEnter'];
/**
 * The attribute that marks an input Enter doesn't start from: the loadout's slot buttons, which choose which slot you
 * fill rather than pick anything (ui/SetupLoadout.svelte).
 */
export const SETUP_NO_START_ATTR = 'data-no-start';

/** A box that shows an item in 3D: what the page hands the screen for a loadout of items (render/gun-preview.ts). */
export interface ItemPreview {
  /** shows `item`; whether it has a model to show */
  show(item: string | null): boolean;
  stop(): void;
}

/**
 * Whether Enter on `target` presses Start: on a choice or a slider, as a form's Enter would, but not on a pick's box,
 * where someone ticking with Space may press Enter out of habit before they are done, nor on an input marked
 * SETUP_NO_START_ATTR, which picks nothing.
 */
function isStartField(target: EventTarget | null): boolean {
  const el = target as HTMLInputElement | null;
  return el?.tagName === 'INPUT' && el.type !== 'checkbox' && !el.hasAttribute(SETUP_NO_START_ATTR);
}

export interface ModeSetupScreenDeps {
  root: Pick<HTMLElement, 'hidden'>; // #mode-setup, which the view is mounted into
  behind: Pick<HTMLElement, 'inert'>[]; // the HUD, the menus and the canvas under it: Tab and clicks can't reach them while it's open
  /** what a setup with a stage hides while open, so only the game's view shows beside the card: the HUD, the prompt, a toast */
  hud?: Pick<HTMLElement, 'style'>[];
  canvas: Pick<HTMLElement, 'focus'>;
  game: { readonly started: boolean; paused: boolean };
  readonly input: Pick<Input, 'releaseKeys'>;
  panels: Pick<Panels, 'register' | 'open' | 'close' | 'screenOpen'>;
  run(line: string): Outcome; // Start's command
  /** shows what the leave button's line answered, as the console would; left out, nothing */
  say?(text: string): void;
  /** starts a 3D box in `host` for a loadout of items; left out, a loadout shows none */
  startItemPreview?: (host: HTMLElement) => ItemPreview;
  /** told, as the screen opens, every item its loadouts can hold, so their HUD pictures are drawn before the mode lends them */
  itemsOffered?(items: readonly string[]): void;
  /**
   * For a setup with a stage: centres the game's view in `clear`, the part of the screen the card leaves, or back to the
   * whole canvas with null
   */
  frameStage?(clear: StageRect | null): void;
}

/** A part of the screen, in CSS px from the window's top left, as an element's bounding box is. */
export interface StageRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Every item the loadouts of `setup` can hold: the options of its slots. */
function offeredItems(setup: ModeSetup): string[] {
  return setup.fields.flatMap(f =>
    f.kind === SetupFieldKind.SLOTS ? f.slots.flatMap(slot => slot.options.map(o => o.id)) : [],
  );
}

export class ModeSetupScreen {
  isOpen = $state(false);
  /** the setup shown, while open */
  setup = $state.raw<ModeSetup | null>(null);
  /** what is picked, by field id */
  values = $state.raw<SetupValues>({});
  /** what Start was told when it was refused, for the screen to show; '' otherwise */
  note = $state('');
  /** the field whose action button takes focus as it opens, coming back from what that action opened; null for none */
  focusOn = $state<string | null>(null);
  private readonly g: ModeSetupScreenDeps;
  private pausedBefore = false;

  /** a 3D box for a loadout of items, in `host`, or null when the page gives none */
  startItemPreview(host: HTMLElement): ItemPreview | null {
    return this.g.startItemPreview?.(host) ?? null;
  }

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

  /**
   * Opens it on `setup`, holding `values`: false before Start, or with another screen open. `focusOn` names a field
   * whose action button takes focus, when it opens again after that action.
   */
  open(setup: ModeSetup, values: SetupValues, focusOn: string | null = null): boolean {
    const { root, game, input, panels } = this.g;
    if (!game.started || panels.screenOpen) return false;
    this.focusOn = focusOn;
    this.setup = setup;
    this.values = shownPicks(setup, values);
    this.note = '';
    panels.open(PanelId.MODE_SETUP);
    this.pausedBefore = game.paused;
    game.paused = true;
    input.releaseKeys();
    root.hidden = false;
    this.isOpen = true;
    for (const el of this.g.behind) el.inert = true;
    this.g.itemsOffered?.(offeredItems(setup));
    if (setup.stage) {
      for (const el of this.g.hud ?? []) el.style.visibility = 'hidden';
      setup.stage.show(this.values);
    }
    return true;
  }

  /** Cancel or Esc: closed, with nothing started. */
  close = () => {
    if (!this.isOpen) return;
    const { root, game, canvas, panels } = this.g;
    if (this.setup?.stage) {
      for (const el of this.g.hud ?? []) el.style.visibility = '';
      this.g.frameStage?.(null);
      this.setup.stage.stop();
    }
    root.hidden = true;
    this.isOpen = false;
    this.setup = null; // the view goes with it, and its 3D box with its WebGL context, until the next open
    for (const el of this.g.behind) el.inert = false;
    game.paused = this.pausedBefore;
    canvas.focus();
    panels.close(PanelId.MODE_SETUP); // locks the mouse again if it was locked before
  };

  /**
   * The leave button: closed, after its leaveLine is run when the setup has one, as Start runs its own: refused, the
   * screen stays open on why; done, what it answered is said, as the console would show it.
   */
  leave = () => {
    const line = this.setup?.leaveLine;
    if (!line) return this.close();
    const outcome = this.g.run(line);
    if (!outcome.ok) {
      this.say(outcome.text);
      return;
    }
    this.close();
    if (outcome.text) this.g.say?.(outcome.text);
  };

  // the note, in its polite live line: the same refusal again is cleared first and written a moment later, so a
  // screen reader reads it again rather than hearing nothing new
  private say(text: string) {
    if (text !== this.note) {
      this.note = text;
      return;
    }
    this.note = '';
    setTimeout(() => {
      if (this.isOpen && !this.note) this.note = text;
    }, NOTE_AGAIN_MS);
  }

  /**
   * A field's action button: the screen closes, as its command opens another (the build mode), and the picks' line runs
   * under the action's command. Refused, the screen opens again on the same picks with why.
   */
  act = (action: SetupAction) => {
    const setup = this.setup;
    if (!setup) return;
    const values = this.values;
    this.close();
    const outcome = this.g.run(setupLine(setup, values, action.command));
    if (outcome.ok || !this.open(setup, values)) return;
    this.say(outcome.text);
  };

  /** Sets a field's value: a choice's option, a pick's options, a level's slider values. */
  set(fieldId: string, value: SetupValue) {
    const next = { ...this.values, [fieldId]: value };
    this.values = this.setup ? shownPicks(this.setup, next) : next;
    this.note = '';
    this.setup?.stage?.show(this.values);
  }

  /** A drag over the stage, `dx` px right and `dy` px down: turns what it shows. */
  spinStage(dx: number, dy: number) {
    this.setup?.stage?.spin(dx, dy);
  }

  /** Where the stage is on the screen now, as it is laid out and on each resize: the game's view is centred in it. */
  placeStage(clear: StageRect) {
    if (this.setup?.stage) this.g.frameStage?.(clear);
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
    else this.say(outcome.text);
  };

  /** Sees each key first while open: Esc closes it, Enter in a field starts; the game's keys wait. */
  private takeKey = (e: KeyboardEvent): boolean => {
    if (!this.isOpen) return false;
    if (e.code === SETUP_CLOSE_KEY.CODE && !e.repeat) {
      e.preventDefault();
      this.close();
    } else if (SETUP_START_CODES.includes(e.code) && !e.repeat && isStartField(e.target)) {
      e.preventDefault(); // on a button or Advanced, Enter stays theirs
      this.start();
    }
    return true; // Tab still moves between the buttons: the key isn't prevented
  };
}
