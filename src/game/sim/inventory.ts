// The item store (#713): what you own and what you hold in your hands, and the rules for getting, losing, holding and
// stowing. Plain data, so it can be saved (#77) and sent over a network; no three.js or DOM here. Each item is
// registered once, in an Items list, by the module the item belongs to.
import { choice, command, int, optional } from '#game/command-args';
import { type Commands, isKebabCase, refuse } from '#game/commands';
import type { Rideable } from './riding';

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
  /** a holdable item that stays in your hands as you get into a car, as a gun does, fired from the window; anything else goes in your pocket */
  keptInCar?: boolean;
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
  /** the item you last put away, which H takes out again (handsLine); null before you have put any away */
  lastHeld: string | null;
}

export const newInventory = (): Inventory => ({ counts: {}, held: null, lastHeld: null });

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
    if (inv.lastHeld === id) inv.lastHeld = null;
  }
  return true;
}

/** Why an item didn't go into your hands. */
export const HOLD_REFUSAL = {
  UNKNOWN_ITEM: 'unknown-item',
  NOT_OWNED: 'not-owned',
  NOT_HOLDABLE: 'not-holdable',
} as const;
export type HoldRefusal = (typeof HOLD_REFUSAL)[keyof typeof HOLD_REFUSAL];

/**
 * Puts an item you own in your hands, in place of whatever was there, which you keep and H takes out again: you hold
 * one thing at a time. Returns why not, or null when it is now held.
 */
export function hold(items: Items, inv: Inventory, id: string): HoldRefusal | null {
  const def = items.get(id);
  if (!def) return HOLD_REFUSAL.UNKNOWN_ITEM;
  if (!def.holdable) return HOLD_REFUSAL.NOT_HOLDABLE;
  if (countOf(inv, id) < 1) return HOLD_REFUSAL.NOT_OWNED;
  if (inv.held !== null && inv.held !== id) inv.lastHeld = inv.held;
  inv.held = id;
  return null;
}

/** Empties your hands, as getting into a car does, and returns what was in them. You still own it, and H takes it out again. */
export function stow(inv: Inventory): string | null {
  const was = inv.held;
  inv.held = null;
  if (was !== null) inv.lastHeld = was;
  return was;
}

/** The names the item store's commands are registered under, for the code that runs them: H, the plate, the panel. */
export const INVENTORY_COMMANDS = { HOLD: 'hold', STOW: 'stow', GIVE: 'give' } as const;

/**
 * The command H runs on foot: `stow` what you hold, or `hold` what you last put away. Null with empty hands and
 * nothing put away yet, for the caller to choose what comes out first (the weapons take out their first).
 */
export function handsLine(inv: Inventory): string | null {
  if (inv.held !== null) return INVENTORY_COMMANDS.STOW;
  return inv.lastHeld === null ? null : `${INVENTORY_COMMANDS.HOLD} ${inv.lastHeld}`;
}

/**
 * Getting into a car: what you hold goes in your pocket unless it stays in your hands in a car (ItemDef.keptInCar).
 * Returns what was stowed, or null when nothing was.
 */
export function stowForCar(items: Items, inv: Inventory): string | null {
  if (inv.held === null || items.get(inv.held)?.keptInCar) return null;
  return stow(inv);
}

/** Why `hold`, `stow` or `give` didn't happen, beside the HOLD_REFUSAL ones: what a tutorial or a test matches on. */
export const INVENTORY_REFUSAL = {
  /** you drive, and the item doesn't stay in your hands in a car: they are on the wheel */
  IN_CAR: 'in-car',
  /** you ride a horse (lab horses): both hands are on the reins */
  RIDING: 'riding',
  /** `stow` with empty hands */
  NOTHING_HELD: 'nothing-held',
  /** `give` when no more of the item fit */
  NO_ROOM: 'no-room',
} as const;

/** Whose pockets and hands the commands change, and what they ride, if anything. */
export interface Carrier {
  readonly ride: Rideable | null;
  /** what they ride is a car, where a gun stays in their hands; on a horse (lab horses) both hands are on the reins */
  readonly inCar: boolean;
  readonly inventory: Inventory;
}

const HOLD_REASON: Record<HoldRefusal, (name: string) => string> = {
  [HOLD_REFUSAL.UNKNOWN_ITEM]: name => `No item called ${name}.`,
  [HOLD_REFUSAL.NOT_OWNED]: name => `You have no ${name}.`,
  [HOLD_REFUSAL.NOT_HOLDABLE]: name => `${name} stays in your pocket.`,
};

/**
 * The item store's commands: `hold <item>` and `stow` for the player, which a key, the wheel or a panel run too, and
 * `give <item> [count]` for the dev console. `changed` runs after each one that changed what you own or hold, with the
 * item's id, for the HUD.
 */
export function registerInventoryCommands(
  commands: Pick<Commands, 'register'>,
  items: Items,
  who: Carrier,
  changed: (id: string) => void,
): void {
  const item = () => choice('item', () => items.list.map(d => d.id));
  const nameOf = (id: string) => items.get(id)?.name ?? id;
  commands.register(
    INVENTORY_COMMANDS.HOLD,
    command({
      help: 'take an item you own in your hands',
      details:
        'You hold one thing at a time: what you held goes back in your pocket. While you drive, only what stays in your hands in a car, such as a gun.',
      examples: ['hold shovel'],
      access: 'player',
      args: [item()],
      run: ({ item: id }) => {
        if (who.ride && !who.inCar) return refuse(INVENTORY_REFUSAL.RIDING, 'Not while you ride.');
        if (who.ride && !items.get(id)?.keptInCar) return refuse(INVENTORY_REFUSAL.IN_CAR, 'Not while you drive.');
        const why = hold(items, who.inventory, id);
        if (why) return refuse(why, HOLD_REASON[why](nameOf(id)));
        changed(id);
        return `You hold: ${nameOf(id)}.`;
      },
    }),
  );
  commands.register(
    INVENTORY_COMMANDS.STOW,
    command({
      help: 'put what you hold back in your pocket',
      details: 'Getting into a car does it for you, but for what stays in your hands there, such as a gun.',
      examples: ['stow'],
      access: 'player',
      args: [],
      run: () => {
        const was = stow(who.inventory);
        if (was === null) return refuse(INVENTORY_REFUSAL.NOTHING_HELD, 'Your hands are empty.');
        changed(was);
        return `Stowed: ${nameOf(was)}.`;
      },
    }),
  );
  commands.register(
    INVENTORY_COMMANDS.GIVE,
    command({
      help: 'give yourself an item, or a number of them',
      details: 'A tool is owned once, and a counted item only up to what fits in your pockets.',
      examples: ['give cat-treat', 'give cat-treat 5'],
      args: [item(), optional(int('count', { min: 1 }))],
      run: ({ item: id, count }) => {
        const taken = give(items, who.inventory, id, count ?? 1);
        if (!taken) return refuse(INVENTORY_REFUSAL.NO_ROOM, `No room for more: ${nameOf(id)}.`);
        changed(id);
        return `${nameOf(id)}: +${taken}, now ${countOf(who.inventory, id)}.`;
      },
    }),
  );
}
