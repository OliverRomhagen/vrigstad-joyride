import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { SLOT_COIN_KR } from '#game/economy';
import { INTERACTION_REFUSAL } from '#game/interactions';
import { JanneVegas } from '#game/janne-vegas';
import { pizzeriaPoint, SLOTS_A_FRONT, SLOTS_B_FRONT } from '#world/pizzeria';

// you in front of machine A, with money, at opening time; `open` says which machine's screen was asked for
function setup({
  started = true,
  ride = null as object | null,
  knockedDown = false,
  isOpen = true,
  kr = 100,
  screenOpen = false,
  opens = true,
  at = pizzeriaPoint(SLOTS_A_FRONT.u, SLOTS_A_FRONT.v),
} = {}) {
  const opened: string[] = [];
  const machines = new JanneVegas({
    game: { ride, started },
    isOpen,
    knockedDown,
    player: { x: at.x, z: at.z },
    wallet: { kr },
    screenOpen,
    open: id => {
      opened.push(id);
      return opens;
    },
  });
  const commands = new Commands();
  machines.registerCommands(commands);
  const play = (line = 'janne-vegas') => commands.execute(line, 'input');
  return { machines, play, opened };
}

describe('Janne Vegas', () => {
  it('opens the machine you stand at', () => {
    const { play, opened } = setup();
    expect(play().ok).toBe(true);
    expect(opened).toEqual(['a']);
  });

  it('offers the nearer machine when both are in reach, and its command opens that one', () => {
    // a little towards B from A's spot: both are within reach, A nearer
    const nearA = setup({ at: pizzeriaPoint(SLOTS_A_FRONT.u + 0.1, SLOTS_A_FRONT.v) });
    expect(nearA.machines.interaction.offer()?.run).toBe('janne-vegas a');
    expect(nearA.play().ok).toBe(true);
    expect(nearA.opened).toEqual(['a']);
    const nearB = setup({ at: pizzeriaPoint(SLOTS_B_FRONT.u - 0.1, SLOTS_B_FRONT.v) });
    expect(nearB.machines.interaction.offer()?.run).toBe('janne-vegas b');
    expect(nearB.play('janne-vegas a').ok).toBe(true);
    expect(nearB.opened).toEqual(['a']); // named, the farther one in reach still opens
  });

  it('offers nothing, and refuses, out of reach or from a ride', () => {
    const far = setup({ at: pizzeriaPoint(SLOTS_A_FRONT.u, SLOTS_A_FRONT.v - 3) });
    expect(far.machines.interaction.offer()).toBeNull();
    expect(far.play()).toMatchObject({ ok: false, code: INTERACTION_REFUSAL.NOT_IN_REACH });
    const riding = setup({ ride: {} });
    expect(riding.machines.interaction.offer()).toBeNull();
    expect(riding.play()).toMatchObject({ ok: false, code: INTERACTION_REFUSAL.ALREADY_DRIVING });
  });

  it('refuses before Start and while knocked down', () => {
    expect(setup({ started: false }).play()).toMatchObject({ ok: false, code: 'not-started' });
    expect(setup({ knockedDown: true }).play()).toMatchObject({ ok: false, code: 'knocked-down' });
  });

  it('is switched off outside the pizzeria’s hours', () => {
    const { play, opened } = setup({ isOpen: false });
    expect(play()).toMatchObject({ ok: false, code: 'shut' });
    expect(opened).toEqual([]);
  });

  it('takes nobody with less than a coin', () => {
    expect(setup({ kr: SLOT_COIN_KR - 1 }).play()).toMatchObject({ ok: false, code: 'broke' });
    expect(setup({ kr: SLOT_COIN_KR }).play().ok).toBe(true);
  });

  it('waits while another screen is open, or the screen could not open', () => {
    const over = setup({ screenOpen: true });
    expect(over.play()).toMatchObject({ ok: false, code: INTERACTION_REFUSAL.MENU_OPEN });
    expect(over.opened).toEqual([]);
    expect(setup({ opens: false }).play()).toMatchObject({ ok: false, code: INTERACTION_REFUSAL.MENU_OPEN });
  });
});
