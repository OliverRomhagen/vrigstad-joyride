import { describe, expect, it } from 'vitest';
import {
  countOf,
  give,
  HoldRefusal,
  hold,
  ItemKind,
  Items,
  newInventory,
  roomFor,
  stow,
  take,
} from '#game/sim/inventory';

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
    expect(inv).toEqual({ counts: {}, held: null });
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
    expect(hold(items, inv, 'korv')).toBe(HoldRefusal.NOT_OWNED);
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

  it('is plain data: a copy through JSON is the same inventory', () => {
    const { items, inv } = world();
    give(items, inv, 'shovel');
    give(items, inv, 'cat-treat', 4);
    hold(items, inv, 'shovel');
    expect(JSON.parse(JSON.stringify(inv))).toEqual(inv);
  });
});
