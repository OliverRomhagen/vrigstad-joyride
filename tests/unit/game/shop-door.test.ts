import { describe, expect, it } from 'vitest';
import { HUT_DOOR } from '#game/home-walk';
import { ShopDoor, salonDoorstep } from '#game/shop-door';
import { PIZZERIA_DOOR, PIZZERIA_DOOR_LEAF, pizzeriaPoint, pizzeriaRoom } from '#world/pizzeria';
import { inFrame } from '#world/polygon';
import { SALON_DOOR, SALON_DOOR_LEAF, salonPoint, salonRoom } from '#world/salon';

const room = salonRoom({ heightAt: () => 0 }),
  MID_U = (SALON_DOOR.fromM + SALON_DOOR.toM) / 2,
  STEP_S = 1 / 60;

function setUp({ isOpen = true, v = -2, riding = false } = {}) {
  const you = salonPoint(MID_U, v),
    g = { room, door: SALON_DOOR, leaf: SALON_DOOR_LEAF, isOpen, you, riding },
    door = new ShopDoor(g);
  const run = (s: number) => {
    for (let t = 0; t < s; t += STEP_S) door.update(STEP_S);
  };
  const moveTo = (u: number, toV: number) => Object.assign(you, salonPoint(u, toV));
  return { g, door, you, run, moveTo };
}

describe("the salon's door", () => {
  it('starts where you are, without swinging: open by it, shut away from it', () => {
    expect(setUp({ v: -1 }).door.openShare).toBe(0); // before the first step
    const by = setUp({ v: -1 });
    by.door.update(STEP_S);
    expect(by.door.openShare).toBe(1);
    const away = setUp({ v: -10 });
    away.door.update(STEP_S);
    expect(away.door.openShare).toBe(0);
  });

  it("swings open as you come up to it in its hours, at the pace of a resident's door, and shuts behind you", () => {
    const { door, run, moveTo } = setUp({ v: -10 });
    run(STEP_S);
    moveTo(MID_U, -(HUT_DOOR.openM - 0.5));
    run(HUT_DOOR.swingS / 2);
    expect(door.openShare).toBeGreaterThan(0.4);
    expect(door.openShare).toBeLessThan(0.6);
    run(HUT_DOOR.swingS);
    expect(door.openShare).toBe(1);
    moveTo(MID_U, 4); // in, past it, and on into the shop
    run(HUT_DOOR.swingS + STEP_S);
    expect(door.openShare).toBe(0);
  });

  it('stays shut in a car', () => {
    const { door, run } = setUp({ v: -1, riding: true });
    run(1);
    expect(door.openShare).toBe(0);
  });

  it('is locked from outside out of hours: it stays shut, and stops you in the doorway', () => {
    const { door, run } = setUp({ isOpen: false, v: -1 });
    run(1);
    expect(door.openShare).toBe(0);
    const o = salonPoint(MID_U, SALON_DOOR_LEAF.v - 0.1),
      r = 0.5;
    expect(door.collide(o, r)).toBe(true);
    expect(inFrame(room, o.x, o.z).v).toBeCloseTo(SALON_DOOR_LEAF.v - SALON_DOOR_LEAF.thickM / 2 - r);
    expect(door.collide(salonPoint(MID_U, -2), r)).toBe(false); // clear of it, on the pavement
  });

  it('never shuts you in: out of hours it opens for you from inside, and lets you through while open', () => {
    const { door, run, moveTo } = setUp({ isOpen: false, v: 4 });
    run(STEP_S);
    expect(door.openShare).toBe(0);
    moveTo(MID_U, 1);
    run(HUT_DOOR.swingS + STEP_S);
    expect(door.openShare).toBe(1);
    expect(door.collide(salonPoint(MID_U, SALON_DOOR_LEAF.v), 0.5)).toBe(false);
    moveTo(MID_U, -1.5); // out on the step: it shuts behind you, locked
    run(HUT_DOOR.swingS + STEP_S);
    expect(door.openShare).toBe(0);
  });

  it('puts a circle inside back in, on the shop side of the shut leaf', () => {
    const { door, run } = setUp({ isOpen: false, v: -10 });
    run(STEP_S);
    const o = salonPoint(MID_U, SALON_DOOR_LEAF.v + 0.1);
    expect(door.collide(o, 0.5)).toBe(true);
    expect(inFrame(room, o.x, o.z).v).toBeCloseTo(SALON_DOOR_LEAF.v + SALON_DOOR_LEAF.thickM / 2 + 0.5);
  });

  it('lets a cat through the shut door: yours follows you out behind you', () => {
    const { door, run } = setUp({ isOpen: false, v: -10 });
    run(STEP_S);
    expect(door.collide(salonPoint(MID_U, SALON_DOOR_LEAF.v), 0.25)).toBe(false);
  });

  it('leaves what is beside the doorway to the walls', () => {
    const { door, run } = setUp({ isOpen: false, v: -10 });
    run(STEP_S);
    expect(door.collide(salonPoint(SALON_DOOR.toM + 0.3, SALON_DOOR_LEAF.v), 0.5)).toBe(false);
  });
});

describe('where the police wait while you are in the salon (#2946)', () => {
  const at = (u: number, v: number) => salonDoorstep(room, salonPoint(u, v));

  it('is on Torget, just outside the door, wherever in the room you are', () => {
    const door = at(1, 7)!;
    expect(at(10, 1)).toEqual(door);
    const { u, v } = inFrame(room, door.x, door.z, { u: 0, v: 0 });
    expect(u).toBeCloseTo(MID_U);
    expect(v).toBeLessThan(-0.5);
    expect(v).toBeGreaterThan(-2);
  });

  it('is nowhere while you are outside it, the doorway included', () => {
    expect(at(MID_U, -0.1)).toBeNull();
    expect(at(-1, 4)).toBeNull(); // the rest of the long house
    expect(at(5, 9)).toBeNull();
  });
});

describe("the pizzeria's door", () => {
  const pizzeria = pizzeriaRoom({ heightAt: () => 0 }),
    midU = (PIZZERIA_DOOR.fromM + PIZZERIA_DOOR.toM) / 2;

  it("swings open as you come up to it and shuts behind you, a barrier while shut, as the salon's", () => {
    const you = pizzeriaPoint(midU, -10),
      door = new ShopDoor({
        room: pizzeria,
        door: PIZZERIA_DOOR,
        leaf: PIZZERIA_DOOR_LEAF,
        isOpen: true,
        you,
        riding: false,
      }),
      run = (s: number) => {
        for (let t = 0; t < s; t += STEP_S) door.update(STEP_S);
      };
    run(STEP_S);
    expect(door.openShare).toBe(0);
    const o = pizzeriaPoint(midU, PIZZERIA_DOOR_LEAF.v - 0.1);
    expect(door.collide(o, 0.5)).toBe(true);
    expect(inFrame(pizzeria, o.x, o.z).v).toBeCloseTo(PIZZERIA_DOOR_LEAF.v - PIZZERIA_DOOR_LEAF.thickM / 2 - 0.5);
    Object.assign(you, pizzeriaPoint(midU, -1));
    run(HUT_DOOR.swingS + STEP_S);
    expect(door.openShare).toBe(1);
    Object.assign(you, pizzeriaPoint(midU, 4)); // in, past it, and on to the machines
    run(HUT_DOOR.swingS + STEP_S);
    expect(door.openShare).toBe(0);
  });
});
