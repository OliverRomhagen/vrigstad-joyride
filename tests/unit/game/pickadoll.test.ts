import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Commands } from '#game/commands';
import { Pickadoll, type PickadollDeps } from '#game/pickadoll';
import { countOf, give, hold, Items, newInventory } from '#game/sim/inventory';
import { WeaponId } from '#game/sim/shots';
import { SHOVEL } from '#game/sim/shovel';
import { newGameState } from '#game/state';
import { LAB_KEYS } from '#game/weapon-keys';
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
function weapons(deps: Partial<PickadollDeps> = {}) {
  const controls: Parameters<PickadollDeps['input']['addControl']>[0][] = [],
    idle = () => ({ held: false, hold() {}, dropAll() {} }),
    trigger = idle(),
    items = new Items(),
    inventory = newInventory(),
    game = newGameState();
  items.register(SHOVEL);
  game.started = true;
  const g = {
    input: {
      // the trigger is the first control the weapons add
      addControl: (spec: (typeof controls)[number]) => (controls.push(spec) === 1 ? trigger : idle()),
      keys: {},
    },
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
    ...deps,
  } as unknown as PickadollDeps; // only what building the weapons and the range's loans touch
  const p = new Pickadoll(g);
  give(items, inventory, SHOVEL.id);
  hold(items, inventory, SHOVEL.id);
  const pull = () => {
    trigger.held = true;
    controls[0].press?.();
  };
  const letGo = () => {
    trigger.held = false;
  };
  // C: aiming on until it is pressed again
  const pressAim = () => controls.find(c => c.codes?.includes(LAB_KEYS.AIM.code))?.press?.();
  return { p, g, inventory, pull, letGo, pressAim };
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

// the weapons on foot, played: a shot needs the game's loop, so the few things it reads for numbers are stand-ins
function shooting(deps: Partial<PickadollDeps> = {}) {
  const recoilBody = vi.fn(),
    nothing = () => anything,
    fx = new Proxy(
      {
        // the camera looks level, east
        sightLine: (_y: number, line: object) => Object.assign(line, { x: 0, y: 1.5, z: 0, dx: 1, dy: 0, dz: 0 }),
        gunReachM: 1,
        gunAboveArmM: 0.1,
      },
      { get: (t, key) => (key in t ? t[key as keyof typeof t] : nothing) },
    );
  const w = weapons({
    fx: fx as unknown as PickadollDeps['fx'],
    player: { x: 0, y: 0, z: 0, h: 0, mesh: { rotation: { x: 0, y: 0 } } } as unknown as PickadollDeps['player'],
    view: { camYaw: 1, camPitch: 0 },
    calmMotion: { matches: false },
    eye: { x: 0, y: 2, z: 0 },
    crowd: { npcs: [], stare: () => false },
    recoilBody,
    ...deps,
  });
  const steps = (n: number) => {
    for (let i = 0; i < n; i++) w.p.update(1 / 60);
  };
  return { ...w, recoilBody, steps };
}

describe('your body and your shots on foot', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: element });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('drops the aim and holds fire while you are knocked down, and fires again once you are up', () => {
    let knockedDown = false;
    const { p, g, pull, letGo, pressAim, steps } = shooting();
    Object.defineProperty(g, 'knockedDown', { get: () => knockedDown });
    p.borrow(WeaponId.ALGSTUDSARE);
    steps(2); // the weapons wait a frame after Start
    pressAim();
    steps(60); // long enough for the camera to get over the shoulder, or back
    expect(p.aimShare).toBe(1);
    knockedDown = true;
    pull();
    steps(1);
    letGo();
    steps(60);
    expect(p.state.fired).toBe(0);
    expect(p.aimShare).toBe(0);
    knockedDown = false;
    pull();
    steps(1);
    expect(p.state.fired).toBe(1);
    steps(60);
    expect(p.aimShare).toBe(1);
  });

  it('knocks your body back with a heavy shot, the way you fired', () => {
    const { p, recoilBody, pull, steps } = shooting();
    p.borrow(WeaponId.ALGSTUDSARE);
    steps(2);
    pull();
    steps(1);
    expect(recoilBody).toHaveBeenCalledExactlyOnceWith(expect.anything(), expect.closeTo(Math.PI / 2));
  });

  it('leaves your body be for a throw and for a shot from a car', () => {
    const thrown = shooting();
    thrown.p.borrow(WeaponId.GRANAT);
    thrown.steps(2);
    thrown.pull();
    thrown.steps(1);
    thrown.letGo();
    thrown.steps(1);
    expect(thrown.p.state.fired).toBe(1);
    expect(thrown.recoilBody).not.toHaveBeenCalled();

    const driving = shooting();
    driving.p.borrow(WeaponId.ALGSTUDSARE);
    driving.g.game.inCar = true;
    driving.g.game.pcar = {
      x: 0,
      z: 0,
      h: 0,
      vh: 0,
      v: 0,
      T: { twoWheel: false },
    } as unknown as PickadollDeps['game']['pcar'];
    driving.steps(2);
    driving.pull();
    driving.steps(1);
    expect(driving.p.state.fired).toBe(1);
    expect(driving.recoilBody).not.toHaveBeenCalled();
  });
});
