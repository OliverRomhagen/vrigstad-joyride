import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Commands } from '#game/commands';
import { MouseButton } from '#game/input';
import { handsLabel, Pickadoll, type PickadollDeps } from '#game/pickadoll';
import { countOf, give, hold, Items, newInventory } from '#game/sim/inventory';
import { WeaponId } from '#game/sim/shots';
import { SHOVEL } from '#game/sim/shovel';
import { newGameState } from '#game/state';
import { makeRnd } from '#world/random';

// Node has no DOM, and Svelte mounts nothing there: the wheel and the HUD are stand-ins that do nothing
vi.mock('#game/ui/weapon-wheel.svelte', () => ({
  WeaponWheel: class {
    open = false;
    show() {}
    hide() {}
  },
}));
vi.mock('#game/ui/weapon-hud.svelte', () => ({
  // what it is told is kept, and every method does nothing
  WeaponHud: function WeaponHud() {
    const kept: Record<string | symbol, unknown> = {};
    return new Proxy(kept, { get: (_t, key) => (key in kept ? kept[key] : () => {}) });
  },
}));

// anything the weapons only draw, sound or ask about: every property is a function doing nothing
const anything: unknown = new Proxy(() => undefined, { get: (_t, key) => (key === 'then' ? undefined : anything) });
const element = () => ({
  hidden: true,
  id: '',
  className: '',
  style: { setProperty() {} },
  classList: { toggle() {} },
  append() {},
  after() {},
});

// The weapons on foot, with the shovel in your hands and nothing else owned but what the range lends
function weapons(over: object = {}) {
  const items = new Items(),
    inventory = newInventory(),
    game = newGameState();
  items.register(SHOVEL);
  game.started = true;
  const g = {
    input: { addControl: () => anything, keys: {} },
    commands: new Commands(),
    items,
    inventory,
    itemsChanged() {},
    canvas: { focus() {}, after() {}, clientWidth: 640, clientHeight: 360 },
    $: () => element(),
    coarse: false,
    bodySizeK: 1,
    game,
    player: { mesh: {} },
    world: { groundAt: () => 0, collide: () => null },
    crowd: { npcs: [], stare: () => false },
    cars: [],
    fx: anything,
    sounds: anything,
    rnd: makeRnd(1),
    physics: null,
    firstPerson: { on: false, pitch: 0 },
    firstPersonMuzzle: () => false,
    now: () => 0,
  } as Record<string, unknown>;
  Object.defineProperties(g, Object.getOwnPropertyDescriptors(over)); // keeps a getter a getter
  const deps = g as unknown as PickadollDeps; // only what building the weapons and the range's loans touch
  const p = new Pickadoll(deps);
  give(items, inventory, SHOVEL.id);
  hold(items, inventory, SHOVEL.id);
  return { p, inventory };
}

describe('the range lends and gives back what you held', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: element });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('gives back the shovel and takes the pickadoll after a round', () => {
    const { p, inventory } = weapons();
    p.lend();
    expect(inventory.held).toBe(WeaponId.PICKADOLL);
    p.giveBack();
    expect(inventory.held).toBe(SHOVEL.id);
    expect(countOf(inventory, WeaponId.PICKADOLL)).toBe(0);
  });

  it('gives back the shovel and takes the gun from the table after practice', () => {
    const { p, inventory } = weapons();
    expect(p.borrow(WeaponId.MINIGUN)).toBe(true);
    expect(inventory.held).toBe(WeaponId.MINIGUN);
    p.putBack();
    expect(inventory.held).toBe(SHOVEL.id);
    expect(countOf(inventory, WeaponId.MINIGUN)).toBe(0);
  });

  it('puts the first gun back on the table as you take the next', () => {
    const { p, inventory } = weapons();
    p.borrow(WeaponId.PICKADOLL);
    p.borrow(WeaponId.MINIGUN);
    expect(countOf(inventory, WeaponId.PICKADOLL)).toBe(0);
    p.putBack();
    expect(inventory.held).toBe(SHOVEL.id);
    expect(countOf(inventory, WeaponId.MINIGUN)).toBe(0);
  });

  it('lets you keep a borrowed or lent gun one like it was picked up for: the loan ends without taking it back', () => {
    const { p, inventory } = weapons();
    p.borrow(WeaponId.MINIGUN);
    expect(p.isOnLoan(WeaponId.MINIGUN)).toBe(true);
    p.keepLoaned(WeaponId.MINIGUN);
    expect(p.isOnLoan(WeaponId.MINIGUN)).toBe(false);
    p.putBack();
    expect(countOf(inventory, WeaponId.MINIGUN)).toBe(1);
    p.lend();
    expect(p.isOnLoan(WeaponId.PICKADOLL)).toBe(true);
    p.keepLoaned(WeaponId.PICKADOLL);
    p.giveBack();
    expect(countOf(inventory, WeaponId.PICKADOLL)).toBe(1);
    expect(p.isOnLoan(WeaponId.PICKADOLL)).toBe(false);
    p.lendKit([WeaponId.HAGELBOSSA, WeaponId.KPISTEN], null); // the arena's rack
    p.keepLoaned(WeaponId.HAGELBOSSA);
    p.returnKit();
    expect(countOf(inventory, WeaponId.HAGELBOSSA)).toBe(1);
    expect(countOf(inventory, WeaponId.KPISTEN)).toBe(0);
  });

  it('gives back the shovel when practice takes over from a round, as the range does', () => {
    const { p, inventory } = weapons();
    p.lend();
    p.giveBack(); // `practice` during a round gives the round's loan back first (shooting-gallery.ts)
    p.borrow(WeaponId.MINIGUN);
    p.putBack();
    p.lend(); // and a round still running lends its pickadoll again
    p.giveBack();
    expect(inventory.held).toBe(SHOVEL.id);
    expect(countOf(inventory, WeaponId.PICKADOLL)).toBe(0);
    expect(countOf(inventory, WeaponId.MINIGUN)).toBe(0);
  });
});

describe('what Fire says on Hands, the weapons put away', () => {
  it('swings the shovel, shoves with empty hands and fires anything else', () => {
    expect(handsLabel(SHOVEL.id)).toBe('Swing');
    expect(handsLabel(null)).toBe('Shove');
    expect(handsLabel(WeaponId.PICKADOLL)).toBe('Fire');
  });
});

describe('swimming puts the weapon away (#92)', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: element });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hides it and fires nothing in the water, and has it back in your hand ashore', () => {
    const holsterGun = vi.fn(),
      gunLook = vi.fn((_weapon: WeaponId | null) => null);
    let pullTrigger = () => {};
    const afloat = { swimming: false };
    const { p } = weapons({
      input: {
        keys: {},
        addControl: (c: { mouseButton?: number; press?: () => void }) => {
          if (c.mouseButton === MouseButton.LEFT) pullTrigger = c.press as () => void;
          return { held: false, hold() {}, dropAll() {} };
        },
      },
      fx: new Proxy({ holsterGun, sightLine: (_y: number, line: object) => line } as Record<string | symbol, unknown>, {
        get: (t, key) => t[key] ?? anything,
      }),
      gunLook,
      get handsBusy() {
        return afloat.swimming;
      },
      view: { camYaw: 0, camPitch: 0 },
      calmMotion: { matches: false },
      player: { x: 0, y: 0, z: 0, h: 0, mesh: { rotation: { x: 0, y: 0 } } },
      waterLevelAt: () => -Infinity,
    });
    const frames = () => {
      for (let i = 0; i < 3; i++) p.update(1 / 60);
    };
    const showFor = vi.fn();
    (p as unknown as { hud: { showFor: typeof showFor } }).hud.showFor = showFor;
    p.borrow(WeaponId.PICKADOLL);
    p.ownedChanged(); // the game's itemsChanged does this, and the stand-in doesn't
    frames();

    afloat.swimming = true;
    frames();
    expect(showFor).toHaveBeenLastCalledWith(false, false); // no Fire, Aim or weapon button in the water
    expect(holsterGun).toHaveBeenLastCalledWith(true);
    expect(gunLook.mock.lastCall?.[0]).toBeNull();
    pullTrigger();
    frames();
    expect(p.state.fired).toBe(0);

    afloat.swimming = false;
    frames();
    expect(showFor).toHaveBeenLastCalledWith(true, false);
    expect(holsterGun).toHaveBeenLastCalledWith(false);
    expect(gunLook.mock.lastCall?.[0]).toBe(WeaponId.PICKADOLL);
    pullTrigger();
    frames();
    expect(p.state.fired).toBe(1);
  });
});

describe('both hands on a ladder (#2603)', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: element });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('starts no swing on a press, and swings again once off it', () => {
    const press = vi.fn(() => false);
    let pullTrigger = () => {};
    const ladder = { on: true };
    const { p } = weapons({
      input: {
        keys: {},
        addControl: (c: { mouseButton?: number; press?: () => void }) => {
          if (c.mouseButton === MouseButton.LEFT) pullTrigger = c.press as () => void;
          return { held: false, hold() {}, dropAll() {} };
        },
      },
      fx: new Proxy({ sightLine: (_y: number, line: object) => line } as Record<string | symbol, unknown>, {
        get: (t, key) => t[key] ?? anything,
      }),
      melee: { press },
      get handsBusy() {
        return ladder.on;
      },
      view: { camYaw: 0, camPitch: 0 },
      calmMotion: { matches: false },
      player: { x: 0, y: 0, z: 0, h: 0, mesh: { rotation: { x: 0, y: 0 } } },
      waterLevelAt: () => -Infinity,
    });
    const frames = () => {
      for (let i = 0; i < 3; i++) p.update(1 / 60);
    };
    frames();
    pullTrigger();
    expect(press).not.toHaveBeenCalled();

    ladder.on = false;
    frames();
    pullTrigger();
    expect(press).toHaveBeenCalledTimes(1);
  });
});
