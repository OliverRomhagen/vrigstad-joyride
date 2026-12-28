// The weapon wheel's slots (#526): each slot is a loadout, a weapon with one ammo, or Hands with none.
// Holding Q or the weapon button opens the wheel; the page module (../pickadoll.ts) draws it (../ui/WeaponWheel.svelte) and
// carries out a pick through the `slot` command. Plain data: which slot is pointed at, which is held, which you own.
import { AmmoId } from './ammo';
import { type Inventory, type ItemDef, ItemKind, stow } from './inventory';
import { WEAPONS, WeaponId } from './shots';

/** What is in your hand: a weapon and the ammo it fires, or Hands (weapon and ammo null). */
export interface Loadout {
  weapon: WeaponId | null;
  ammo: AmmoId | null;
}

const HANDS: Loadout = { weapon: null, ammo: null };

/**
 * The wheel's slots, clockwise from the top. The same weapon can sit in two slots with different ammo, so a slot
 * stands for picking a weapon and its ammo at once; its slots sit side by side, so they read as one weapon with two
 * ammos. Ten fit a ring a thumb can point at, one for each number key (1 to 9, then 0); the slots of weapons you don't
 * own are left out (ownedSlots).
 */
export const DEFAULT_SLOTS: readonly Loadout[] = [
  HANDS,
  { weapon: WeaponId.PICKADOLL, ammo: AmmoId.GEGGA },
  { weapon: WeaponId.PICKADOLL, ammo: AmmoId.DANS },
  { weapon: WeaponId.HAGELBOSSA, ammo: AmmoId.PANG },
  { weapon: WeaponId.HAGELBOSSA, ammo: AmmoId.GEGGA },
  { weapon: WeaponId.REPAN, ammo: AmmoId.GEGGA },
  { weapon: WeaponId.MINIGUN, ammo: AmmoId.GEGGA },
  { weapon: WeaponId.ALGSTUDSARE, ammo: AmmoId.GEGGA },
  { weapon: WeaponId.GRANAT, ammo: AmmoId.PANG },
  { weapon: WeaponId.FOTANGLAR, ammo: AmmoId.FOTANGLAR },
];

/** The two hold the same weapon with the same ammo, or are both Hands. */
export function sameLoadout(a: Loadout, b: Loadout): boolean {
  return a.weapon === b.weapon && (a.weapon === null || a.ammo === b.ammo);
}

/** The slots you can pick: Hands always, and a weapon's only when you own it. */
export function ownedSlots(slots: readonly Loadout[], owns: (weapon: WeaponId) => boolean): Loadout[] {
  return slots.filter(s => s.weapon === null || owns(s.weapon));
}

/**
 * A weapon as an item in the inventory (#713): owned once, under the weapon's id. The weapon out is the one in your
 * hands (Inventory.held), where it stays as you get into a car, to fire from the window. The dev console's
 * `give <weapon>` gives one.
 */
export function weaponItem(weapon: { id: WeaponId; name: string }): ItemDef {
  return { id: weapon.id, name: weapon.name, kind: ItemKind.TOOL, holdable: true, keptInCar: true };
}

/**
 * Empties your hands of anything but a weapon, for Leka with your cat, which refuses a weapon. A rule of its own, by what a
 * weapon is: a tool that one day stays in your hands in a car (ItemDef.keptInCar) isn't refused for it. Returns what was
 * stowed, or null when nothing was.
 */
export function stowUnlessWeapon(inv: Inventory): string | null {
  return WEAPONS.some(w => w.id === inv.held) ? null : stow(inv);
}

/**
 * What Q changes to: the next weapon you may hold, or the one before with `back`, as indices in `held`'s own terms
 * (WEAPONS). From Hands the cycle starts at the first weapon (the last with `back`) and comes back to Hands past the
 * end; null is Hands. With nothing to hold it is always Hands.
 */
export function stepWeapon(held: readonly number[], current: number, holstered: boolean, back: boolean): number | null {
  if (!held.length) return null;
  const at = held.indexOf(current);
  if (back) return holstered ? held[held.length - 1] : at <= 0 ? null : held[at - 1];
  return holstered ? held[0] : at === held.length - 1 ? null : held[at + 1];
}

/**
 * What H takes out of Hands: the weapon held last while you may still hold it, else the first you may (one a round at
 * the range lent you is taken back after it), or undefined with none.
 */
export function weaponToTakeOut(held: readonly number[], last: number): number | undefined {
  return held.includes(last) ? last : held[0];
}

/** The slot that holds what is in your hand, or -1 when none does (Q and G can make a loadout no slot has). */
export function heldSlot(slots: readonly Loadout[], held: Loadout): number {
  return slots.findIndex(s => sameLoadout(s, held));
}

/**
 * The slot pointed at by a move of dx, dy (px, y down) from the middle of a wheel of `count` slots, the first at the
 * top and the rest clockwise; -1 inside the dead zone, where letting go picks nothing.
 */
export function pointedSlot(dx: number, dy: number, count: number, deadPx: number): number {
  if (count <= 0 || Math.hypot(dx, dy) < deadPx) return -1;
  const turn = Math.atan2(dx, -dy) / (2 * Math.PI); // 0 at the top, a quarter to the right
  return ((Math.round(turn * count) % count) + count) % count;
}

/** How much of a turn each ammo of the fan takes: the ammos a slot can hold fan out beyond the ring, side by side. */
export const FAN_ITEM_TURN = 0.07;

/** How far past either end of the fan (a share of a turn) a pointer still takes that end's ammo; beyond, it points away. */
export const FAN_MARGIN_TURN = FAN_ITEM_TURN;

/**
 * The ammo pointed at in the fan of `count` ammos round the slot at `slotTurn` (a share of a turn clockwise from the
 * top), by a pointer at dx, dy: the one nearest its direction, so a pointer a little past either end takes that end's.
 * -1 for a pointer further round, such as on the far side of the wheel, which points away from the fan.
 */
export function pointedFan(dx: number, dy: number, slotTurn: number, count: number): number {
  if (count <= 0) return -1;
  let off = Math.atan2(dx, -dy) / (2 * Math.PI) - slotTurn;
  off -= Math.round(off); // the shorter way round, from -½ to ½ a turn
  if (Math.abs(off) > (count * FAN_ITEM_TURN) / 2 + FAN_MARGIN_TURN) return -1;
  const i = Math.round(off / FAN_ITEM_TURN + (count - 1) / 2);
  return Math.min(count - 1, Math.max(0, i));
}

/** The slots with slot i's ammo changed: a slot is changed by its own choice, so the others are left as they are. */
export function withAmmo(slots: readonly Loadout[], i: number, ammo: AmmoId): Loadout[] {
  return slots.map((s, k) => (k === i && s.weapon !== null ? { ...s, ammo } : s));
}

/** Where the wheel's pointer goes after a move: it follows the mouse or the finger, but no further out than reachPx. */
export function movePointer(p: { x: number; y: number }, dx: number, dy: number, reachPx: number): void {
  p.x += dx;
  p.y += dy;
  const d = Math.hypot(p.x, p.y);
  if (d > reachPx) {
    p.x *= reachPx / d;
    p.y *= reachPx / d;
  }
}

/**
 * What you held before and what you hold now, for swapping back. `changeTo` is called with each new loadout, from the
 * wheel, Q, G or the console alike, so the one before is always the last you held.
 */
export interface LoadoutHistory {
  now: Loadout;
  last: Loadout | null;
}

export function changeTo(h: LoadoutHistory, next: Loadout): void {
  if (sameLoadout(h.now, next)) return;
  h.last = h.now;
  h.now = { ...next };
}
