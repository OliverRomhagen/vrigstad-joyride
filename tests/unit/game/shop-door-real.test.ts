// Where the police wait outside each shop, on the real map (data/vrigstad.json): out on open ground, not in its house.
import { describe, expect, it } from 'vitest';
import { ShopDoor } from '#game/shop-door';
import { BuildingIndex } from '#world/buildings';
import type { WorldData } from '#world/data';
import { PIZZERIA_DOOR, PIZZERIA_DOOR_LEAF, PIZZERIA_FRONT_U_M, pizzeriaPoint, pizzeriaRoom } from '#world/pizzeria';
import { SALON_DOOR, SALON_DOOR_LEAF, salonPoint, salonRoom } from '#world/salon';
import data from '../../../data/vrigstad.json';

const CAR_HALF_WIDTH_M = 0.9;

describe.each([
  { shop: 'salon', room: salonRoom({ heightAt: () => 0 }), door: SALON_DOOR, leaf: SALON_DOOR_LEAF, point: salonPoint },
  {
    shop: 'pizzeria',
    room: pizzeriaRoom({ heightAt: () => 0 }),
    door: PIZZERIA_DOOR,
    leaf: PIZZERIA_DOOR_LEAF,
    frontM: PIZZERIA_FRONT_U_M,
    point: pizzeriaPoint,
  },
])("the police's spot outside the $shop (#3132)", shop => {
  // against the house as mapped, not with its room cut out: the doorway's passage through it is no place for a car
  it('is clear of every house', () => {
    const buildings = new BuildingIndex(data as unknown as WorldData);
    const you = shop.point(2, 3),
      spot = new ShopDoor({ ...shop, isOpen: true, you, riding: false }).doorstep()!;
    expect(buildings.collide({ ...spot }, CAR_HALF_WIDTH_M)).toBe(false);
  });
});
