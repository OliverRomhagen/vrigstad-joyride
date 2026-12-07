// The item store (#713): what you own and what you hold in your hands, and the rules for getting, losing, holding and
// stowing. Plain data, so it can be saved (#77) and sent over a network; no three.js or DOM here. Each item is
// registered once, in an Items list, by the module the item belongs to.
import { isKebabCase } from '#game/commands';

/** What sort of thing an item is. */
export const ItemKind = {
  /** owned once, or not: a shovel, a camera, a weapon */
  TOOL: 'tool',
  /** owned as a number of them: ammo, cat treats, a korv */
  COUNTED: 'counted',
} as const;
export type ItemKind = (typeof ItemKind)[keyof typeof ItemKind];

/** One item as it is registered. */
export interface ItemDef {
  /** the name people type and code matches on, kebab-case: `cat-treat` */
  id: string;
  /** the name players read */
  name: string;
  kind: ItemKind;
  /** a counted item: the most that fit in your pockets. No limit when left out */
  max?: number;
  /** whether it can be in your hands */
  holdable?: boolean;
}

/** Every item there is, by id. Built once, as each module registers its own, then only read. */
export class Items {
  private readonly byId = new Map<string, ItemDef>();

  register(def: ItemDef): void {
    if (!isKebabCase(def.id)) throw new Error('item ids are kebab-case: ' + def.id);
    if (this.byId.has(def.id)) throw new Error('item registered twice: ' + def.id);
    if (def.max !== undefined && (def.kind !== ItemKind.COUNTED || !Number.isInteger(def.max) || def.max < 1))
      throw new Error('only a counted item has a max, a whole number of at least 1: ' + def.id);
    this.byId.set(def.id, def);
  }

  get(id: string): ItemDef | undefined {
    return this.byId.get(id);
  }

  /** The items in the order they were registered. */
  get list(): readonly ItemDef[] {
    return [...this.byId.values()];
  }
}

/** What one person owns and holds. */
export interface Inventory {
  /** how many of each item, by id; an item you have none of has no entry */
  counts: Record<string, number>;
  /** the id of the item in your hands, or null with empty hands */
  held: string | null;
}

export const newInventory = (): Inventory => ({ counts: {}, held: null });

/** How many of an item you own: 0 or 1 for a tool. */
export const countOf = (inv: Inventory, id: string): number => inv.counts[id] ?? 0;

function known(items: Items, id: string): ItemDef {
  const def = items.get(id);
  if (!def) throw new Error('no such item: ' + id);
  return def;
}

/** How many more of an item fit: 1 or 0 for a tool, up to its max for a counted item, Infinity with no max. */
export function roomFor(items: Items, inv: Inventory, id: string): number {
  const def = known(items, id);
  const most = def.kind === ItemKind.TOOL ? 1 : (def.max ?? Infinity);
  return Math.max(0, most - countOf(inv, id));
}

/**
 * Gives you `n` of an item and returns how many you took: fewer than `n` when your pockets filled up, 0 for a tool
 * you already own. A shop reads the number to charge for what was taken, or checks roomFor first.
 */
export function give(items: Items, inv: Inventory, id: string, n = 1): number {
  if (!Number.isInteger(n) || n < 0) throw new Error('give a whole number, 0 or more: ' + n);
  const taken = Math.min(n, roomFor(items, inv, id));
  if (taken > 0) inv.counts[id] = countOf(inv, id) + taken;
  return taken;
}

/**
 * Takes `n` of an item from you, all or nothing: false, and nothing taken, when you own fewer. Losing the last of the
 * item in your hands empties them.
 */
export function take(inv: Inventory, id: string, n = 1): boolean {
  if (!Number.isInteger(n) || n < 0) throw new Error('take a whole number, 0 or more: ' + n);
  const left = countOf(inv, id) - n;
  if (left < 0) return false;
  if (left > 0) inv.counts[id] = left;
  else {
    delete inv.counts[id];
    if (inv.held === id) inv.held = null;
  }
  return true;
}

/** Why an item didn't go into your hands. */
export const HoldRefusal = {
  UNKNOWN_ITEM: 'unknown-item',
  NOT_OWNED: 'not-owned',
  NOT_HOLDABLE: 'not-holdable',
} as const;
export type HoldRefusal = (typeof HoldRefusal)[keyof typeof HoldRefusal];

/**
 * Puts an item you own in your hands, in place of whatever was there, which you keep: you hold one thing at a time.
 * Returns why not, or null when it is now held.
 */
export function hold(items: Items, inv: Inventory, id: string): HoldRefusal | null {
  const def = items.get(id);
  if (!def) return HoldRefusal.UNKNOWN_ITEM;
  if (!def.holdable) return HoldRefusal.NOT_HOLDABLE;
  if (countOf(inv, id) < 1) return HoldRefusal.NOT_OWNED;
  inv.held = id;
  return null;
}

/** Empties your hands, as getting into a car does, and returns what was in them. You still own it. */
export function stow(inv: Inventory): string | null {
  const was = inv.held;
  inv.held = null;
  return was;
}
