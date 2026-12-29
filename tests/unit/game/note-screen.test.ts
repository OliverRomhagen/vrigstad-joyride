import { describe, expect, it } from 'vitest';
import { NoteScreen } from '#game/note-screen.svelte';
import { PanelId, Panels } from '#game/panels.svelte';
import { NOTES, NoteId } from '#game/sim/notes';

const key = (code: string, target: { tagName: string } | null = null, repeat = false) =>
  ({ code, repeat, target, preventDefault() {} }) as unknown as KeyboardEvent;
const NOTE = NOTES[NoteId.GILLET];

// a note screen over a real window store, and an action that says whether a screen was still open when it ran
function setup({ started = true, paused = false, handwriting = true } = {}) {
  const game = { started, paused };
  const panels = new Panels({ cursor: { holdCursor() {}, releaseCursor() {}, relockLater() {} } });
  const root = { hidden: true },
    hud = { inert: false },
    ran: boolean[] = [];
  const screen = new NoteScreen({
    root,
    behind: [hud],
    canvas: { focus() {} },
    game,
    input: { releaseKeys() {} },
    panels,
    handwriting: () => handwriting,
  });
  const action = { label: 'Go', run: () => ran.push(panels.screenOpen) };
  return { screen, game, panels, root, hud, ran, action };
}

describe('NoteScreen', () => {
  it('opens paused over the HUD, and puts the note back to the game as it was', () => {
    const { screen, game, panels, root, hud } = setup();
    expect(screen.open(NOTE)).toBe(true);
    expect([screen.reading, game.paused, root.hidden, hud.inert, panels.isOpen(PanelId.NOTE)]).toEqual([
      'gillet',
      true,
      false,
      true,
      true,
    ]);
    screen.close();
    expect([screen.reading, game.paused, root.hidden, hud.inert, panels.isOpen(PanelId.NOTE)]).toEqual([
      null,
      false,
      true,
      false,
      false,
    ]);
  });

  it('gives back a pause it found', () => {
    const { screen, game } = setup({ paused: true });
    screen.open(NOTE);
    screen.close();
    expect(game.paused).toBe(true);
  });

  it("doesn't open before Start, nor over another screen", () => {
    expect(setup({ started: false }).screen.open(NOTE)).toBe(false);
    const { screen } = setup();
    screen.open(NOTE);
    expect(screen.open(NOTE)).toBe(false); // itself is a screen
  });

  it('shows the note in print with the Handwriting setting off', () => {
    const { screen } = setup({ handwriting: false });
    screen.open(NOTE);
    expect(screen.handwritten).toBe(false);
  });

  it('puts the note back on Esc, E or F, with nothing done', () => {
    for (const code of ['Escape', 'KeyE', 'KeyF']) {
      const { screen, panels, ran, action } = setup();
      screen.open(NOTE, action);
      panels.takeKey(key(code));
      expect([screen.isOpen, ran]).toEqual([false, []]);
    }
  });

  it('takes the action on Enter, once the note is put back, so its screen can open', () => {
    const { screen, panels, ran, action } = setup();
    screen.open(NOTE, action);
    panels.takeKey(key('Enter'));
    expect([screen.isOpen, ran]).toEqual([false, [false]]);
  });

  it("leaves Enter on a button to the button, and ignores a held key's repeats", () => {
    const { screen, panels, ran, action } = setup();
    screen.open(NOTE, action);
    panels.takeKey(key('Enter', { tagName: 'BUTTON' }));
    panels.takeKey(key('Escape', null, true));
    expect([screen.isOpen, ran]).toEqual([true, []]);
  });

  it('does nothing on Enter with no action', () => {
    const { screen, panels } = setup();
    screen.open(NOTE);
    panels.takeKey(key('Enter'));
    expect(screen.isOpen).toBe(true);
  });
});
