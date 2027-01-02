import { describe, expect, it } from 'vitest';
import { command } from '#game/command-args';
import { Commands } from '#game/commands';
import { EAT_COMMAND } from '#game/drops';
import { INVENTORY_KEY, InventoryScreen } from '#game/inventory-screen.svelte';
import { PanelId, PanelKind, Panels } from '#game/panels.svelte';
import { OSTKAKA } from '#game/sim/drops';
import { give, ItemKind, Items, newInventory, registerInventoryCommands, take } from '#game/sim/inventory';
import type { Rideable } from '#game/sim/riding';
import { ridden } from './ridden';

const key = (code: string, repeat = false) => ({ code, repeat, preventDefault() {} }) as KeyboardEvent;

// A screen over a real store, real commands and two items: a shovel you can hold and cat treats you can't
function setup({ started = true } = {}) {
  const items = new Items();
  items.register({ id: 'shovel', name: 'Shovel', kind: ItemKind.TOOL, holdable: true });
  items.register({ id: 'cat-treat', name: 'Cat treats', kind: ItemKind.COUNTED, max: 9 });
  const game = {
    started,
    paused: false,
    ride: null as Rideable | null,
    get inCar() {
      return !!this.ride; // what you ride here is a car
    },
    inventory: newInventory(),
  };
  const panels = new Panels({ cursor: { holdCursor() {}, releaseCursor() {}, relockLater() {} } });
  const commands = new Commands();
  registerInventoryCommands(commands, items, game, () => {});
  const root = { hidden: true },
    hud = { inert: false };
  const screen = new InventoryScreen({
    root,
    behind: [hud],
    canvas: { focus() {} },
    game,
    items,
    input: { releaseKeys() {}, isGameKey: () => true },
    panels,
    run: line => commands.execute(line, 'panel'),
    inGarage: () => false,
  });
  return { screen, game, items, commands, panels, root, hud };
}

describe('InventoryScreen', () => {
  it('lists what you own, a counted item with its number, a tool without', () => {
    const { screen, game, items } = setup();
    expect(screen.hasItems).toBe(false);
    give(items, game.inventory, 'cat-treat', 3);
    give(items, game.inventory, 'shovel');
    screen.refresh();
    expect(screen.rows).toEqual([
      { id: 'shovel', name: 'Shovel', count: null, isHeld: false, canHold: true, canEat: false },
      { id: 'cat-treat', name: 'Cat treats', count: 3, isHeld: false, canHold: false, canEat: false },
    ]);
  });

  it('eats an ostkaka, and shows what the command said', () => {
    const { screen, game, items, commands } = setup();
    items.register(OSTKAKA);
    give(items, game.inventory, OSTKAKA.id);
    commands.register(
      EAT_COMMAND,
      command({ help: 'a stand-in', args: [], run: () => `${take(game.inventory, OSTKAKA.id) && 'Eaten.'}` }),
    );
    screen.refresh();
    expect(screen.rows.map(r => r.canEat)).toEqual([true]);
    screen.eat();
    expect([screen.note, screen.rows]).toEqual(['Eaten.', []]);
  });

  it('in a car, offers to hold only what stays in your hands there, as a gun does', () => {
    const { screen, game, items } = setup();
    items.register({ id: 'pickadoll', name: 'Pickadoll', kind: ItemKind.TOOL, holdable: true, keptInCar: true });
    give(items, game.inventory, 'shovel');
    give(items, game.inventory, 'pickadoll');
    game.ride = ridden();
    screen.open();
    expect(screen.rows.map(r => [r.id, r.canHold])).toEqual([
      ['shovel', false],
      ['pickadoll', true],
    ]);
    screen.hold('shovel');
    expect([game.inventory.held, screen.note]).toEqual([null, 'Not while you drive.']);
    screen.hold('pickadoll');
    expect([game.inventory.held, screen.note]).toEqual(['pickadoll', '']);
  });

  it('opens on I, pauses the game and makes the HUD inert; I or Esc closes it', () => {
    const { screen, game, panels, root, hud } = setup();
    panels.takeKey(key(INVENTORY_KEY.CODE));
    expect([screen.isOpen, game.paused, root.hidden, hud.inert]).toEqual([true, true, false, true]);
    expect(panels.isOpen(PanelId.INVENTORY)).toBe(true);
    expect(panels.takeKey(key('KeyW'))).toBe(true); // the game's keys wait
    panels.takeKey(key('Escape'));
    expect([screen.isOpen, game.paused, root.hidden, hud.inert]).toEqual([false, false, true, false]);
    panels.takeKey(key(INVENTORY_KEY.CODE));
    panels.takeKey(key(INVENTORY_KEY.CODE));
    expect(screen.isOpen).toBe(false);
  });

  it('leaves the game paused on close when it was paused before it opened', () => {
    const { screen, game } = setup();
    game.paused = true;
    screen.open();
    screen.close();
    expect(game.paused).toBe(true);
  });

  it('stays shut before Start, on a held key, and under another screen', () => {
    expect(setup({ started: false }).panels.takeKey(key(INVENTORY_KEY.CODE))).toBe(false);
    const { screen, panels } = setup();
    expect(panels.takeKey(key(INVENTORY_KEY.CODE, true))).toBe(false);
    panels.register({ id: PanelId.PAUSE, kind: PanelKind.SCREEN, needsCursor: true, takeKey: () => false, close() {} });
    panels.open(PanelId.PAUSE);
    panels.takeKey(key(INVENTORY_KEY.CODE));
    expect(screen.isOpen).toBe(false);
    expect(panels.takeKey(key(INVENTORY_KEY.CODE))).toBe(false); // refused: the key goes on to the game
  });

  it('holds and stows through the commands, and shows a refusal', () => {
    const { screen, game, items } = setup();
    give(items, game.inventory, 'shovel');
    screen.open();
    screen.hold('shovel');
    expect(game.inventory.held).toBe('shovel');
    expect(screen.rows[0].isHeld).toBe(true);
    expect(screen.note).toBe('');
    screen.stow();
    expect(game.inventory.held).toBe(null);
    game.ride = ridden();
    screen.hold('shovel');
    expect(game.inventory.held).toBe(null);
    expect(screen.note).toBe('Not while you drive.');
    game.ride = null;
    give(items, game.inventory, 'cat-treat', 2);
    screen.hold('cat-treat');
    expect(screen.note).toBe('Cat treats stays in your pocket.');
  });
});
