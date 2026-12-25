import { describe, expect, it } from 'vitest';
import { AmmoId, accepts } from '#game/sim/ammo';
import { countOf, give, hold, ItemKind, Items, newInventory, stowForCar } from '#game/sim/inventory';
import {
  changeTo,
  DEFAULT_SLOTS,
  FAN_ITEM_TURN,
  FAN_MARGIN_TURN,
  heldSlot,
  type Loadout,
  type LoadoutHistory,
  movePointer,
  ownedSlots,
  pointedFan,
  pointedSlot,
  sameLoadout,
  stepWeapon,
  stowUnlessWeapon,
  weaponItem,
  weaponToTakeOut,
  withAmmo,
} from '#game/sim/loadout';
import { WEAPONS, WeaponId } from '#game/sim/shots';

const HANDS: Loadout = { weapon: null, ammo: null };
const pick = (ammo: AmmoId): Loadout => ({ weapon: WeaponId.PICKADOLL, ammo });

describe('the default slots', () => {
  it('start with Hands, and each weapon fires the ammo its slot gives it', () => {
    expect(DEFAULT_SLOTS[0]).toEqual(HANDS);
    for (const s of DEFAULT_SLOTS.slice(1)) {
      const w = WEAPONS.find(x => x.id === s.weapon);
      expect(w, String(s.weapon)).toBeDefined();
      expect(accepts(w!, s.ammo!), `${s.weapon} ${s.ammo}`).toBe(true);
    }
  });

  it('can hold one weapon twice, with different ammo, but never the same loadout twice', () => {
    expect(DEFAULT_SLOTS.filter(s => s.weapon === WeaponId.PICKADOLL)).toHaveLength(2);
    for (const [i, s] of DEFAULT_SLOTS.entries()) expect(heldSlot(DEFAULT_SLOTS, s)).toBe(i);
  });
});

describe('which slot holds what is in your hand', () => {
  it('matches the weapon and its ammo, and Hands whatever ammo was picked last', () => {
    expect(heldSlot(DEFAULT_SLOTS, pick(AmmoId.DANS))).toBe(2);
    expect(heldSlot(DEFAULT_SLOTS, { weapon: null, ammo: AmmoId.PANG })).toBe(0);
  });

  it('is none for a loadout Q and G made that no slot has', () => {
    expect(heldSlot(DEFAULT_SLOTS, pick(AmmoId.PANG))).toBe(-1);
  });
});

describe('the slots you own', () => {
  it('skip a weapon you do not own, and always keep Hands', () => {
    const slots = ownedSlots(DEFAULT_SLOTS, w => w === WeaponId.PICKADOLL);
    expect(slots).toEqual([HANDS, pick(AmmoId.GEGGA), pick(AmmoId.DANS)]);
    expect(ownedSlots(DEFAULT_SLOTS, () => false)).toEqual([HANDS]);
  });

  it('are only Hands with an empty inventory, and a weapon given there adds its slots', () => {
    const items = new Items();
    for (const w of WEAPONS) items.register(weaponItem(w));
    const inv = newInventory(),
      owns = (w: WeaponId) => countOf(inv, w) > 0;
    expect(ownedSlots(DEFAULT_SLOTS, owns)).toEqual([HANDS]);
    expect(give(items, inv, WeaponId.PICKADOLL)).toBe(1);
    expect(ownedSlots(DEFAULT_SLOTS, owns)).toEqual([HANDS, pick(AmmoId.GEGGA), pick(AmmoId.DANS)]);
    expect(give(items, inv, WeaponId.PICKADOLL)).toBe(0); // a weapon is owned once: nothing changes
  });

  it('are items owned once, held in your hands, where they stay as you get into a car', () => {
    const items = new Items();
    items.register(weaponItem(WEAPONS[0]));
    const inv = newInventory();
    expect(give(items, inv, WEAPONS[0].id, 2)).toBe(1);
    expect(hold(items, inv, WEAPONS[0].id)).toBeNull();
    expect(inv.held).toBe(WEAPONS[0].id);
    expect(stowForCar(items, inv)).toBeNull();
    expect(inv.held).toBe(WEAPONS[0].id);
  });

  it('stay in your hands for the cat game too, which puts any tool away, also one that stays there in a car (#2324)', () => {
    const items = new Items(),
      inv = newInventory();
    items.register(weaponItem(WEAPONS[0]));
    items.register({ id: 'phone', name: 'Phone', kind: ItemKind.TOOL, holdable: true, keptInCar: true });
    expect(stowUnlessWeapon(inv)).toBeNull();
    for (const id of [WEAPONS[0].id, 'phone']) give(items, inv, id);
    hold(items, inv, WEAPONS[0].id);
    expect(stowUnlessWeapon(inv)).toBeNull();
    expect(inv.held).toBe(WEAPONS[0].id);
    hold(items, inv, 'phone');
    expect(stowForCar(items, inv)).toBeNull();
    expect(stowUnlessWeapon(inv)).toBe('phone');
    expect(inv.held).toBeNull();
  });
});

describe('the slot pointed at', () => {
  it('is the first straight up, and goes on clockwise', () => {
    expect(pointedSlot(0, -50, 4, 20)).toBe(0);
    expect(pointedSlot(50, 0, 4, 20)).toBe(1);
    expect(pointedSlot(0, 50, 4, 20)).toBe(2);
    expect(pointedSlot(-50, 0, 4, 20)).toBe(3);
  });

  it('is the nearest slot between two', () => {
    // with 9 slots, each is 40° wide: 30° right of up is still the second, 10° left of up still the first
    const at = (deg: number) =>
      pointedSlot(Math.sin((deg * Math.PI) / 180) * 50, -Math.cos((deg * Math.PI) / 180) * 50, 9, 20);
    expect(at(30)).toBe(1);
    expect(at(-10)).toBe(0);
    expect(at(-30)).toBe(8);
  });

  it('is none inside the dead zone, or on a wheel with no slots', () => {
    expect(pointedSlot(10, -10, 4, 20)).toBe(-1);
    expect(pointedSlot(0, -50, 0, 20)).toBe(-1);
  });
});

describe("the wheel's pointer", () => {
  it('follows the moves, but stops at the reach', () => {
    const p = { x: 0, y: 0 };
    movePointer(p, 30, 0, 90);
    expect(p).toEqual({ x: 30, y: 0 });
    movePointer(p, 0, -400, 90);
    expect(Math.hypot(p.x, p.y)).toBeCloseTo(90);
    expect(p.y).toBeLessThan(0);
  });
});

describe('swapping back', () => {
  it('remembers the loadout before the one you hold, from any change', () => {
    const h: LoadoutHistory = { now: HANDS, last: null };
    changeTo(h, pick(AmmoId.GEGGA));
    changeTo(h, pick(AmmoId.DANS)); // G: a new ammo is a new loadout
    expect(h.last).toEqual(pick(AmmoId.GEGGA));
    expect(h.now).toEqual(pick(AmmoId.DANS));
  });

  it('ignores a change to what you already hold', () => {
    const h: LoadoutHistory = { now: HANDS, last: null };
    changeTo(h, pick(AmmoId.GEGGA));
    changeTo(h, pick(AmmoId.GEGGA));
    expect(h.last).toEqual(HANDS);
    expect(sameLoadout(HANDS, { weapon: null, ammo: AmmoId.GEGGA })).toBe(true);
  });
});

describe('the ammo fan', () => {
  // a slot a quarter turn round, to the right, with three ammos fanned out round it
  const at = (turn: number): [number, number] => [Math.sin(turn * 2 * Math.PI), -Math.cos(turn * 2 * Math.PI)];
  it('takes the middle ammo straight out from the slot, and its neighbours one fan width either side', () => {
    expect(pointedFan(...at(0.25), 0.25, 3)).toBe(1);
    expect(pointedFan(...at(0.25 - FAN_ITEM_TURN), 0.25, 3)).toBe(0);
    expect(pointedFan(...at(0.25 + FAN_ITEM_TURN), 0.25, 3)).toBe(2);
  });
  it("takes an end's ammo a little past that end, also across the top of the wheel", () => {
    expect(pointedFan(...at(0.4), 0.25, 3)).toBe(2);
    expect(pointedFan(...at(0.95), 0, 3)).toBe(0); // just left of the top: before the first slot's middle
    expect(pointedFan(...at(0.05), 0, 3)).toBe(2);
  });
  it('points away from the fan further round, such as on the far side of the wheel', () => {
    expect(pointedFan(...at(0.75), 0.25, 3)).toBe(-1);
    expect(pointedFan(...at(0.25 + 1.5 * FAN_ITEM_TURN + FAN_MARGIN_TURN + 0.01), 0.25, 3)).toBe(-1);
    expect(pointedFan(...at(0.5), 0, 3)).toBe(-1);
  });
  it('points at nothing with no ammo to fan out', () => {
    expect(pointedFan(...at(0), 0, 0)).toBe(-1);
  });
  it("changes only that slot's ammo, and never Hands'", () => {
    const slots = withAmmo(DEFAULT_SLOTS, 1, AmmoId.PANG);
    expect(slots[1]).toEqual(pick(AmmoId.PANG));
    expect(slots.filter((s, i) => s !== DEFAULT_SLOTS[i])).toHaveLength(1);
    expect(withAmmo(DEFAULT_SLOTS, 0, AmmoId.PANG)[0]).toEqual(HANDS);
  });
});

describe('Q steps through the weapons you may hold, Hands among them', () => {
  const held = [2, 5, 7]; // indices in WEAPONS
  it('goes from Hands to the first, on through each, and back to Hands past the last', () => {
    expect(stepWeapon(held, 2, true, false)).toBe(2);
    expect(stepWeapon(held, 2, false, false)).toBe(5);
    expect(stepWeapon(held, 5, false, false)).toBe(7);
    expect(stepWeapon(held, 7, false, false)).toBeNull();
  });
  it('steps back with Shift: from Hands to the last, and from the first to Hands', () => {
    expect(stepWeapon(held, 2, true, true)).toBe(7);
    expect(stepWeapon(held, 7, false, true)).toBe(5);
    expect(stepWeapon(held, 2, false, true)).toBeNull();
  });
  it('from a weapon you may no longer hold, goes on to the first, or back to Hands', () => {
    expect(stepWeapon(held, 0, false, false)).toBe(2);
    expect(stepWeapon(held, 0, false, true)).toBeNull();
  });
  it("comes back to a range round's lent pickadoll, which is in the list while it is lent", () => {
    expect(stepWeapon([0], 0, true, false)).toBe(0);
    expect(stepWeapon([0, 3], 3, true, true)).toBe(3);
    expect(stepWeapon([0, 3], 3, false, false)).toBeNull();
    expect(stepWeapon([0, 3], 0, true, false)).toBe(0);
  });
  it('is always Hands with nothing to hold', () => {
    expect(stepWeapon([], 0, true, false)).toBeNull();
    expect(stepWeapon([], 0, false, true)).toBeNull();
  });
});

describe('H takes a weapon out of Hands', () => {
  it('takes out the weapon held last while you may still hold it', () => {
    expect(weaponToTakeOut([2, 5], 5)).toBe(5);
  });
  it('takes out the first you may hold when the last was lent and taken back, or never yours', () => {
    expect(weaponToTakeOut([2, 5], 0)).toBe(2);
  });
  it('has nothing to take out with no weapon', () => {
    expect(weaponToTakeOut([], 0)).toBeUndefined();
  });
});
