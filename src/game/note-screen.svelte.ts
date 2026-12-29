// A handwritten note open to read (sim/notes.ts, #2677): the paper on screen, in the writer's hand (Caveat) or in print
// (the Handwriting setting), with what the note leads to, if anything, under it. A screen in the window store
// (panels.svelte.ts), as a mode's setup screen is: it pauses the game, frees the cursor and sees each key first while
// open. The first is Gunnar's notice at Torget, whose action is the arena's way in (gateways.ts). ui/NoteScreen.svelte
// draws it. Page code: it takes keys.
import { GAME_KEY } from './car-keys';
import type { Input } from './input';
import { PanelId, PanelKind, type Panels } from './panels.svelte';
import type { Note } from './sim/notes';

/** The key that puts it back, as its button names it. E and F, the keys that picked it up, put it back too. */
export const NOTE_CLOSE_KEY = { CODE: 'Escape', LABEL: 'Esc' } as const;
/** The key that takes the note's action, as its button names it: Enter, which is one of the game's E keys outside it. */
export const NOTE_ACTION_KEY = { CODES: ['Enter', 'NumpadEnter'], LABEL: 'Enter' } as const;
const ACTION_CODES: readonly string[] = NOTE_ACTION_KEY.CODES;
// Esc, and the game's E keys but Enter, which takes the note's action here
const CLOSE_CODES: readonly string[] = [
  NOTE_CLOSE_KEY.CODE,
  ...GAME_KEY.ACTION.CODES.filter(code => !ACTION_CODES.includes(code)),
];

/** What a note leads to: its button's label, and what pressing it does once the note is put back. */
export interface NoteAction {
  label: string;
  run(): void;
}

export interface NoteScreenDeps {
  root: Pick<HTMLElement, 'hidden'>; // #note-screen, which the view is mounted into
  behind: Pick<HTMLElement, 'inert'>[]; // the HUD, the menus and the canvas under it
  canvas: Pick<HTMLElement, 'focus'>;
  game: { readonly started: boolean; paused: boolean };
  readonly input: Pick<Input, 'releaseKeys'>;
  panels: Pick<Panels, 'register' | 'open' | 'close' | 'screenOpen'>;
  /** the Handwriting setting: false shows notes in print */
  handwriting(): boolean;
}

export class NoteScreen {
  isOpen = $state(false);
  /** the note shown, while open */
  note = $state.raw<Note | null>(null);
  action = $state.raw<NoteAction | null>(null);
  /** in the writer's hand, or in print */
  handwritten = $state(true);
  private readonly g: NoteScreenDeps;
  private pausedBefore = false;

  constructor(g: NoteScreenDeps) {
    this.g = g;
    g.panels.register({
      id: PanelId.NOTE,
      kind: PanelKind.SCREEN,
      needsCursor: true,
      takeKey: this.takeKey,
      close: this.close,
    });
  }

  /** the id of the note open, for the test hook, or null */
  get reading() {
    return this.note?.id ?? null;
  }

  /** Opens `note` to read, with `action` under it if it leads somewhere: false before Start, or with another screen open. */
  open(note: Note, action: NoteAction | null = null): boolean {
    const { root, game, input, panels } = this.g;
    if (!game.started || panels.screenOpen) return false;
    this.note = note;
    this.action = action;
    this.handwritten = this.g.handwriting();
    panels.open(PanelId.NOTE);
    this.pausedBefore = game.paused;
    game.paused = true;
    input.releaseKeys();
    root.hidden = false;
    this.isOpen = true;
    for (const el of this.g.behind) el.inert = true;
    return true;
  }

  /** Put it back: closed, with nothing done. */
  close = () => {
    if (!this.isOpen) return;
    const { root, game, canvas, panels } = this.g;
    root.hidden = true;
    this.isOpen = false;
    this.note = this.action = null;
    for (const el of this.g.behind) el.inert = false;
    game.paused = this.pausedBefore;
    canvas.focus();
    panels.close(PanelId.NOTE); // locks the mouse again if it was locked before
  };

  /** The note's button: put back, then its action, with the game running again, as E at its gateway would. */
  act = () => {
    const a = this.action;
    this.close();
    a?.run();
  };

  /**
   * Sees each key first while open: Esc or E puts it back, Enter takes its action, but on a button Enter stays the
   * button's, so Tab to Put it back and Enter puts it back; the game's keys wait.
   */
  private takeKey = (e: KeyboardEvent): boolean => {
    if (!this.isOpen) return false;
    if (e.repeat) return true;
    if (CLOSE_CODES.includes(e.code)) {
      e.preventDefault();
      this.close();
    } else if (this.action && ACTION_CODES.includes(e.code) && (e.target as Element | null)?.tagName !== 'BUTTON') {
      e.preventDefault();
      this.act();
    }
    return true;
  };
}
