import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { newWallet } from '#game/economy';
import { Weekday } from '#game/opening-hours';
import { PANT_COMMAND, PANT_STAND_AT, Pantmaskin, PantRefusal } from '#game/pant';
import { TOMBURK } from '#game/sim/cans';
import { countOf, give, Items, newInventory } from '#game/sim/inventory';
import { FEED_S, SPIT_ODDS } from '#game/sim/pant';

const items = new Items();
items.register(TOMBURK);

function setUp(hour = 12, weekday: Weekday = Weekday.MONDAY) {
  const game = { inCar: false, inventory: newInventory() },
    player = { x: PANT_STAND_AT.x, z: PANT_STAND_AT.z },
    wallet = newWallet(),
    toasts: string[] = [],
    menus: { title: string; pick: (k: string) => void }[] = [],
    clock = { hour, weekday },
    commands = new Commands();
  const machine = new Pantmaskin({
    game,
    player,
    wallet,
    now: () => clock,
    rnd: () => SPIT_ODDS + 0.01, // reads every can
    toast: m => toasts.push(m),
    openMenu: (_kind, title, _items, pick) => menus.push({ title, pick }),
    clunk: () => {},
    cansChanged: () => {},
  });
  machine.registerCommands(commands);
  return { game, player, wallet, toasts, menus, clock, commands, machine };
}

describe("Hemköp's pantmaskin", () => {
  it('feeds your cans one at a time, then offers the receipt, which pays a krona a can', () => {
    const t = setUp();
    give(items, t.game.inventory, TOMBURK.id, 4);
    expect(t.machine.interaction.offer()?.label).toBe('Return 4 cans');
    expect(t.commands.execute(PANT_COMMAND.NAME, 'input').ok).toBe(true);
    for (let i = 0; i < 5; i++) t.machine.step(FEED_S);
    expect(countOf(t.game.inventory, TOMBURK.id)).toBe(0);
    expect(t.machine.screen).toBe('4');
    expect(t.menus).toHaveLength(1);
    const before = t.wallet.kr;
    t.menus[0]!.pick('ok');
    expect(t.wallet.kr).toBe(before + 4);
    expect(t.toasts.at(-1)).toContain('Pantkvitto');
  });

  it('gives the sum to Vrigstads IF instead, from the same choice or by command', () => {
    const t = setUp();
    give(items, t.game.inventory, TOMBURK.id, 2);
    t.commands.execute(PANT_COMMAND.NAME, 'input');
    t.machine.step(FEED_S * 3);
    const before = t.wallet.kr;
    expect(t.commands.execute(`${PANT_COMMAND.NAME} ${PANT_COMMAND.DONATE}`, 'input').ok).toBe(true);
    expect(t.wallet.kr).toBe(before);
    expect(t.toasts.at(-1)).toContain('Vrigstads IF');
  });

  it('is shut outside Hemköp’s hours, and says when it opens', () => {
    const t = setUp(10, Weekday.SUNDAY);
    give(items, t.game.inventory, TOMBURK.id, 1);
    expect(t.machine.open).toBe(false);
    expect(t.machine.interaction.offer()).toMatchObject({ label: 'Closed · opens 11:00', noKey: true });
    const out = t.commands.execute(PANT_COMMAND.NAME, 'input');
    expect(out).toMatchObject({ ok: false, code: PantRefusal.CLOSED, text: '”Stängt. Öppnar 11:00.”' });
    t.clock.hour = 15.5;
    expect(t.machine.interaction.offer()?.label).toBe('Closed · opens tomorrow 09:00');
  });

  it('offers nothing out of reach, and keeps the sum when you walk away before choosing', () => {
    const t = setUp();
    give(items, t.game.inventory, TOMBURK.id, 1);
    t.commands.execute(PANT_COMMAND.NAME, 'input');
    t.player.x += 5;
    t.machine.step(FEED_S * 2);
    expect(t.menus).toHaveLength(0);
    expect(t.machine.interaction.offer()).toBeNull();
    t.player.x -= 5;
    expect(t.machine.interaction.offer()?.label).toBe('Take the receipt · 1 riksdaler');
  });
});
