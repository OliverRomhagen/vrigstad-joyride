import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import {
  countOf,
  give,
  HOLD_REFUSAL,
  handsLine,
  hold,
  INVENTORY_REFUSAL,
  ItemKind,
  Items,
  newInventory,
  registerInventoryCommands,
  roomFor,
  stow,
  stowForCar,
  take,
} from '#game/sim/inventory';
import { ridden } from '../ridden';

// a small world of items: a tool for the hands, a tool for the pocket, a counted item with a limit and one without
function world() {
  const items = new Items();
  items.register({ id: 'shovel', name: 'Shovel', kind: ItemKind.TOOL, holdable: true });
  items.register({ id: 'key', name: 'Key', kind: ItemKind.TOOL });
  items.register({ id: 'cat-treat', name: 'Cat treat', kind: ItemKind.COUNTED, max: 9 });
  items.register({ id: 'korv', name: 'Korv', kind: ItemKind.COUNTED, holdable: true });
  return { items, inv: newInventory() };
}

describe('registering items', () => {
  it('lists them in the order registered, and finds one by id', () => {
    const { items } = world();
    expect(items.list.map(d => d.id)).toEqual(['shovel', 'key', 'cat-treat', 'korv']);
    expect(items.get('korv')?.name).toBe('Korv');
    expect(items.get('spade')).toBeUndefined();
  });

  it('refuses an id that is not kebab-case, and one registered twice', () => {
    const { items } = world();
    expect(() => items.register({ id: 'catTreat', name: 'x', kind: ItemKind.COUNTED })).toThrow('kebab-case');
    expect(() => items.register({ id: 'shovel', name: 'x', kind: ItemKind.TOOL })).toThrow('twice');
  });

  it('refuses a max on a tool, and a max that is not a whole number of at least 1', () => {
    const { items } = world();
    expect(() => items.register({ id: 'a', name: 'x', kind: ItemKind.TOOL, max: 2 })).toThrow('max');
    expect(() => items.register({ id: 'b', name: 'x', kind: ItemKind.COUNTED, max: 0 })).toThrow('max');
    expect(() => items.register({ id: 'c', name: 'x', kind: ItemKind.COUNTED, max: 1.5 })).toThrow('max');
  });
});

describe('getting items', () => {
  it('starts with nothing owned and empty hands', () => {
    const { inv } = world();
    expect(inv).toEqual({ counts: {}, held: null, lastHeld: null });
    expect(countOf(inv, 'shovel')).toBe(0);
  });

  it('owns a tool once: a second one is not taken', () => {
    const { items, inv } = world();
    expect(give(items, inv, 'shovel')).toBe(1);
    expect(give(items, inv, 'shovel')).toBe(0);
    expect(countOf(inv, 'shovel')).toBe(1);
    expect(roomFor(items, inv, 'shovel')).toBe(0);
  });

  it('counts a counted item, and takes only what fits under its max', () => {
    const { items, inv } = world();
    expect(give(items, inv, 'cat-treat', 3)).toBe(3);
    expect(give(items, inv, 'cat-treat', 3)).toBe(3);
    expect(roomFor(items, inv, 'cat-treat')).toBe(3);
    expect(give(items, inv, 'cat-treat', 5)).toBe(3); // 6 + 5 would be 11: only 3 fit under 9
    expect(countOf(inv, 'cat-treat')).toBe(9);
    expect(give(items, inv, 'cat-treat')).toBe(0);
  });

  it('has no limit for a counted item without a max', () => {
    const { items, inv } = world();
    expect(give(items, inv, 'korv', 1000)).toBe(1000);
    expect(roomFor(items, inv, 'korv')).toBe(Infinity);
  });

  it('throws for an item nobody registered, and for a count that is not a whole number from 0', () => {
    const { items, inv } = world();
    expect(() => give(items, inv, 'spade')).toThrow('no such item');
    expect(() => give(items, inv, 'korv', -1)).toThrow('whole number');
    expect(() => give(items, inv, 'korv', 0.5)).toThrow('whole number');
    expect(inv.counts).toEqual({});
  });
});

describe('losing items', () => {
  it('takes all that was asked for or nothing', () => {
    const { items, inv } = world();
    give(items, inv, 'cat-treat', 2);
    expect(take(inv, 'cat-treat', 3)).toBe(false);
    expect(countOf(inv, 'cat-treat')).toBe(2);
    expect(take(inv, 'cat-treat')).toBe(true);
    expect(countOf(inv, 'cat-treat')).toBe(1);
  });

  it('leaves no entry for an item you have none of', () => {
    const { items, inv } = world();
    give(items, inv, 'cat-treat', 2);
    take(inv, 'cat-treat', 2);
    expect(inv.counts).toEqual({});
    expect(take(inv, 'cat-treat')).toBe(false);
  });

  it('empties your hands when the last of what you hold goes, not before', () => {
    const { items, inv } = world();
    give(items, inv, 'korv', 2);
    hold(items, inv, 'korv');
    take(inv, 'korv');
    expect(inv.held).toBe('korv');
    take(inv, 'korv');
    expect(inv.held).toBeNull();
  });
});

describe('holding and stowing', () => {
  it('holds one thing at a time, and keeps what was in your hands before', () => {
    const { items, inv } = world();
    give(items, inv, 'shovel');
    give(items, inv, 'korv');
    expect(hold(items, inv, 'shovel')).toBeNull();
    expect(inv.held).toBe('shovel');
    expect(hold(items, inv, 'korv')).toBeNull();
    expect(inv.held).toBe('korv');
    expect(countOf(inv, 'shovel')).toBe(1);
  });

  it('says why an item does not go into your hands, and leaves them as they were', () => {
    const { items, inv } = world();
    give(items, inv, 'shovel');
    give(items, inv, 'key');
    hold(items, inv, 'shovel');
    expect(hold(items, inv, 'spade')).toBe('unknown-item');
    expect(hold(items, inv, 'key')).toBe('not-holdable');
    expect(hold(items, inv, 'korv')).toBe('not-owned');
    expect(hold(items, inv, 'korv')).toBe(HOLD_REFUSAL.NOT_OWNED);
    expect(inv.held).toBe('shovel');
  });

  it('stows what you hold, which you still own, and says what it was', () => {
    const { items, inv } = world();
    give(items, inv, 'shovel');
    hold(items, inv, 'shovel');
    expect(stow(inv)).toBe('shovel');
    expect(inv.held).toBeNull();
    expect(countOf(inv, 'shovel')).toBe(1);
    expect(stow(inv)).toBeNull();
  });

  it('getting into a car stows what you hold, but for what stays in your hands there', () => {
    const { items, inv } = world();
    items.register({ id: 'pistol', name: 'Pistol', kind: ItemKind.TOOL, holdable: true, keptInCar: true });
    give(items, inv, 'shovel');
    give(items, inv, 'pistol');
    hold(items, inv, 'pistol');
    expect(stowForCar(items, inv)).toBeNull();
    expect(inv.held).toBe('pistol');
    hold(items, inv, 'shovel');
    expect(stowForCar(items, inv)).toBe('shovel');
    expect(inv).toEqual({ counts: { shovel: 1, pistol: 1 }, held: null, lastHeld: 'shovel' });
    expect(stowForCar(items, inv)).toBeNull();
  });

  it('H stows what you hold, then takes it out again; with nothing put away yet it leaves the choice to the caller', () => {
    const { items, inv } = world();
    give(items, inv, 'shovel');
    give(items, inv, 'korv', 2);
    expect(handsLine(inv)).toBeNull();
    hold(items, inv, 'shovel');
    expect(handsLine(inv)).toBe('stow');
    stow(inv);
    expect(handsLine(inv)).toBe('hold shovel');
    hold(items, inv, 'shovel');
    hold(items, inv, 'korv'); // holding another puts the shovel in your pocket, as the one H takes out next
    expect(inv.lastHeld).toBe('shovel');
    expect(handsLine(inv)).toBe('stow');
    stow(inv);
    expect(handsLine(inv)).toBe('hold korv');
  });

  it('forgets what you last put away once you no longer own it', () => {
    const { items, inv } = world();
    give(items, inv, 'korv', 2);
    hold(items, inv, 'korv');
    stow(inv);
    take(inv, 'korv');
    expect(inv.lastHeld).toBe('korv');
    take(inv, 'korv');
    expect(inv.lastHeld).toBeNull();
    expect(handsLine(inv)).toBeNull();
  });

  it('is plain data: a copy through JSON is the same inventory', () => {
    const { items, inv } = world();
    give(items, inv, 'shovel');
    give(items, inv, 'cat-treat', 4);
    hold(items, inv, 'shovel');
    expect(JSON.parse(JSON.stringify(inv))).toEqual(inv);
  });
});

describe('the hold, stow and give commands', () => {
  // you, on foot with empty pockets; `drawn` lists the item the HUD was told changed, each time it was
  function rig(riding = false) {
    const { items, inv } = world();
    const who = {
        ride: riding ? ridden() : null,
        get inCar() {
          return !!this.ride; // what they ride here is a car
        },
        inventory: inv,
      },
      commands = new Commands();
    const drawn: string[] = [];
    registerInventoryCommands(commands, items, who, id => void drawn.push(id));
    return { who, inv, items, run: (line: string) => commands.execute(line, 'test'), drawn: () => drawn };
  }

  it('give adds an item, one unless a count is given, and says how many you now have', () => {
    const c = rig();
    expect(c.run('give shovel')).toMatchObject({ ok: true, text: 'Shovel: +1, now 1.' });
    expect(c.run('give korv 4')).toMatchObject({ ok: true, text: 'Korv: +4, now 4.' });
    expect(c.inv.counts).toEqual({ shovel: 1, korv: 4 });
    expect(c.drawn()).toEqual(['shovel', 'korv']);
  });

  it('give takes only what fits, and refuses when nothing does', () => {
    const c = rig();
    expect(c.run('give cat-treat 12')).toMatchObject({ ok: true, text: 'Cat treat: +9, now 9.' });
    expect(c.run('give cat-treat')).toMatchObject({ ok: false, code: 'no-room' });
    expect(c.run('give shovel')).toMatchObject({ ok: true });
    expect(c.run('give shovel')).toMatchObject({ ok: false, code: 'no-room' });
    expect(c.drawn()).toEqual(['cat-treat', 'shovel']);
  });

  it('give and hold answer an item that does not exist, or a count below one, with their usage', () => {
    const c = rig();
    expect(c.run('give spade')).toMatchObject({ ok: false, code: 'usage' });
    expect(c.run('give korv 0')).toMatchObject({ ok: false, code: 'usage' });
    expect(c.run('hold spade')).toMatchObject({ ok: false, code: 'usage' });
    expect(c.inv).toEqual(newInventory());
  });

  it('hold puts an item you own in your hands, and stow puts it back', () => {
    const c = rig();
    c.run('give shovel');
    expect(c.run('hold shovel')).toMatchObject({ ok: true, text: 'You hold: Shovel.' });
    expect(c.inv.held).toBe('shovel');
    expect(c.run('stow')).toMatchObject({ ok: true, text: 'Stowed: Shovel.' });
    expect(c.inv).toEqual({ counts: { shovel: 1 }, held: null, lastHeld: 'shovel' });
    expect(c.drawn()).toEqual(['shovel', 'shovel', 'shovel']);
  });

  it('hold refuses an item you do not own, one that stays in the pocket, and one that does not stay in your hands in a car while you drive', () => {
    const c = rig();
    expect(c.run('hold shovel')).toMatchObject({ ok: false, code: 'not-owned' });
    c.run('give key');
    expect(c.run('hold key')).toMatchObject({ ok: false, code: 'not-holdable' });
    c.run('give shovel');
    c.who.ride = ridden();
    expect(c.run('hold shovel')).toMatchObject({ ok: false, code: 'in-car' });
    expect(c.run('hold shovel')).toMatchObject({ code: INVENTORY_REFUSAL.IN_CAR });
    expect(c.inv.held).toBeNull();
  });

  it('hold refuses anything on a horse, even what stays in your hands in a car: both hands are on the reins', () => {
    const c = rig();
    c.items.register({ id: 'pistol', name: 'Pistol', kind: ItemKind.TOOL, holdable: true, keptInCar: true });
    c.run('give pistol');
    Object.defineProperty(c.who, 'inCar', { get: () => false }); // what they ride is a horse
    c.who.ride = ridden();
    expect(c.run('hold pistol')).toMatchObject({ ok: false, code: 'riding' });
    expect(c.inv.held).toBeNull();
  });

  it('hold takes out what stays in your hands in a car while you drive', () => {
    const c = rig();
    c.items.register({ id: 'pistol', name: 'Pistol', kind: ItemKind.TOOL, holdable: true, keptInCar: true });
    c.run('give pistol');
    c.who.ride = ridden();
    expect(c.run('hold pistol')).toMatchObject({ ok: true });
    expect(c.inv.held).toBe('pistol');
  });

  it('stow refuses with empty hands', () => {
    const c = rig();
    expect(c.run('stow')).toMatchObject({ ok: false, code: 'nothing-held' });
    expect(c.drawn()).toEqual([]);
  });

  it('hold and stow are for players, give only for dev mode', () => {
    const { items, inv } = world();
    const commands = new Commands({ allowed: access => access === 'player' });
    registerInventoryCommands(commands, items, { ride: null, inCar: false, inventory: inv }, () => {});
    expect(commands.execute('give shovel', 'test')).toMatchObject({ ok: false, code: 'not-allowed' });
    expect(commands.execute('stow', 'test')).toMatchObject({ ok: false, code: 'nothing-held' });
  });
});
