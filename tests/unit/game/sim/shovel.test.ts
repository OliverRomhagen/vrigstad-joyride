import { describe, expect, it } from 'vitest';
import { give, hold, Items, newInventory, stowForCar } from '#game/sim/inventory';
import { SHOVEL, SHOVEL_OFF_GRIP_M, SHOVEL_PARTS } from '#game/sim/shovel';

describe('the shovel', () => {
  it('is owned once, held in your hands, and put away as you get into a car', () => {
    const items = new Items(),
      inv = newInventory();
    items.register(SHOVEL);
    expect(give(items, inv, SHOVEL.id, 2)).toBe(1);
    expect(hold(items, inv, SHOVEL.id)).toBeNull();
    expect(stowForCar(items, inv)).toBe(SHOVEL.id);
    expect(inv.held).toBeNull();
  });

  it('lies along −z from its grip, and the other hand holds it on the shaft', () => {
    const ends = SHOVEL_PARTS.map(([, , sz, , , z]) => z - sz / 2);
    expect(Math.max(...SHOVEL_PARTS.map(([, , sz, , , z]) => z + sz / 2))).toBeLessThan(0.02); // nothing behind the grip
    expect(Math.min(...ends)).toBeCloseTo(-1.23, 2); // the blade's edge, where the leaning shovel stands (pickup-props.ts)
    expect(SHOVEL_OFF_GRIP_M).toBeGreaterThan(0.15);
    expect(SHOVEL_OFF_GRIP_M).toBeLessThan(0.9);
  });
});
