import { describe, expect, it } from 'vitest';
import { Commands, refuse } from '#game/commands';
import { ModeSetupScreen, SETUP_CLOSE_KEY, SETUP_NO_START_ATTR } from '#game/mode-setup-screen.svelte';
import { PanelId, Panels } from '#game/panels.svelte';
import { type ModeSetup, SetupFieldKind } from '#game/sim/mode-setup';

const key = (code: string, target: EventTarget | null = null) =>
  ({ code, repeat: false, target, preventDefault() {} }) as unknown as KeyboardEvent;
// an input as Enter's target sees it: its tag, its type and its attributes
const input = (type: string, attrs: readonly string[] = []) =>
  ({ tagName: 'INPUT', type, hasAttribute: (name: string) => attrs.includes(name) }) as unknown as HTMLInputElement;

const SETUP: ModeSetup = {
  title: 'A mode',
  command: 'mode play',
  start: 'Go',
  fields: [
    {
      kind: SetupFieldKind.CHOICE,
      id: 'course',
      label: 'Course',
      options: [
        { id: 'open', label: 'Open' },
        { id: 'shut', label: 'Shut' },
      ],
    },
  ],
};

// a screen over a real window store and a `mode play` that refuses the shut course
function setup({ started = true } = {}) {
  const game = { started, paused: false };
  const panels = new Panels({ cursor: { holdCursor() {}, releaseCursor() {}, relockLater() {} } });
  const commands = new Commands(),
    ran: string[] = [];
  commands.register('mode', {
    help: 'a mode',
    run: words => {
      ran.push(words.join(' '));
      return words[1] === 'shut' ? refuse('shut', 'That course is shut.') : 'Started.';
    },
  });
  const root = { hidden: true },
    hud = { inert: false },
    said: string[] = [];
  const screen = new ModeSetupScreen({
    root,
    behind: [hud],
    canvas: { focus() {} },
    game,
    input: { releaseKeys() {} },
    panels,
    run: line => commands.execute(line, 'panel'),
    say: text => said.push(text),
  });
  return { screen, game, panels, root, hud, ran, said };
}

describe('ModeSetupScreen', () => {
  it('opens paused over the HUD with what it is given, and closes to the game as it was', () => {
    const { screen, game, panels, root, hud } = setup();
    expect(screen.open(SETUP, { course: 'open' })).toBe(true);
    expect([screen.isOpen, game.paused, root.hidden, hud.inert, panels.isOpen(PanelId.MODE_SETUP)]).toEqual([
      true,
      true,
      false,
      true,
      true,
    ]);
    expect(screen.values).toEqual({ course: 'open' });
    panels.takeKey(key(SETUP_CLOSE_KEY.CODE));
    expect([screen.isOpen, game.paused, root.hidden, hud.inert]).toEqual([false, false, true, false]);
  });

  it('runs its leaveLine on the leave button and closes, saying what it answered, or stays open on a refusal', () => {
    const { screen, game, ran, said } = setup();
    screen.open({ ...SETUP, leaveLine: 'mode off' }, { course: 'open' });
    screen.leave();
    expect([screen.isOpen, game.paused, ran, said]).toEqual([false, false, ['off'], ['Started.']]);
    screen.open({ ...SETUP, leaveLine: 'mode play shut' }, { course: 'open' });
    screen.leave();
    expect([screen.isOpen, screen.note]).toEqual([true, 'That course is shut.']);
    screen.close(); // Esc's close runs nothing
    screen.open(SETUP, { course: 'open' });
    screen.leave(); // no leaveLine: it only closes
    expect([screen.isOpen, ran]).toEqual([false, ['off', 'play shut']]);
  });

  it("runs a field's action on the picks after closing, or opens again on the same picks with why", () => {
    const { screen, game, ran } = setup(),
      action = { label: 'Rebuild', hint: 'Rebuild it.', command: 'mode build' };
    screen.open(SETUP, { course: 'open' });
    screen.act(action);
    expect([screen.isOpen, game.paused, ran]).toEqual([false, false, ['build open']]);
    screen.open(SETUP, { course: 'shut' });
    screen.act(action);
    expect([screen.isOpen, screen.values, screen.note]).toEqual([true, { course: 'shut' }, 'That course is shut.']);
  });

  it("doesn't open before Start, nor over another screen", () => {
    expect(setup({ started: false }).screen.open(SETUP, {})).toBe(false);
    const { screen } = setup();
    screen.open(SETUP, {});
    expect(screen.open(SETUP, {})).toBe(false); // itself is a screen
  });

  it("runs Start's line and closes, or stays open on a refusal and says why", () => {
    const { screen, ran } = setup();
    screen.open(SETUP, { course: 'open' });
    screen.set('course', 'shut');
    screen.start();
    expect([screen.isOpen, screen.note, ran.at(-1)]).toEqual([true, 'That course is shut.', 'play shut']);
    screen.set('course', 'open');
    expect(screen.note).toBe('');
    screen.start();
    expect([screen.isOpen, ran.at(-1)]).toEqual([false, 'play open']);
  });

  it("starts on Enter in a choice, but not in a pick's box nor on a slot button, which picks nothing", () => {
    const { screen, panels, ran } = setup();
    screen.open(SETUP, { course: 'open' });
    panels.takeKey(key('Enter', input('checkbox')));
    panels.takeKey(key('Enter', input('radio', [SETUP_NO_START_ATTR])));
    expect([screen.isOpen, ran.length]).toEqual([true, 0]);
    panels.takeKey(key('NumpadEnter', input('radio')));
    expect([screen.isOpen, ran]).toEqual([false, ['play open']]);
  });
});
