import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Commands } from '#game/commands';
import { MouseButton } from '#game/input';
import { handsLabel, Pickadoll, type PickadollDeps } from '#game/pickadoll';
import { AMMOS, AmmoId } from '#game/sim/ammo';
import { FIGHTER, newFighter, Team } from '#game/sim/fighter';
import { GUN_BUILDS, GunMuzzle } from '#game/sim/gun-builds';
import { countOf, give, hold, Items, newInventory } from '#game/sim/inventory';
import { HitKind, WEAPONS, WeaponId } from '#game/sim/shots';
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
function weapons(over: object = {}) {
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
    ragdolls: { bodies: [] }, // update() reads who lies on the ground (syncLying)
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
  const pull = () => {
    trigger.held = true;
    controls[0].press?.();
  };
  const letGo = () => {
    trigger.held = false;
  };
  // C: aiming on until it is pressed again
  const pressAim = () => controls.find(c => c.codes?.includes(LAB_KEYS.AIM.code))?.press?.();
  return { p, g: deps, inventory, pull, letGo, pressAim };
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

  it('lends a gun built at the bench and puts it in your hands, as the exercise lends the Älgstudsare', () => {
    const { p, inventory } = weapons();
    const build = GUN_BUILDS[WeaponId.ALGSTUDSARE]!;
    expect(p.fit(WeaponId.ALGSTUDSARE, { ...build, muzzle: GunMuzzle.SUPPRESSOR })).toBe(true);
    expect(() => p.lendKit([WeaponId.ALGSTUDSARE], WeaponId.ALGSTUDSARE)).not.toThrow();
    expect(inventory.held).toBe(WeaponId.ALGSTUDSARE);
    p.returnKit();
    expect(countOf(inventory, WeaponId.ALGSTUDSARE)).toBe(0);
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

describe('a shot through the scope', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: element });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // looking north from 1.6 m up, through the Älgstudsare's scope: the line of sight runs straight out of your eye
  it('leaves from under the sight, on the line of sight, not from the arm out to the right, and leaves no puff', () => {
    const puff = vi.fn();
    let pullTrigger = () => {};
    const aim = { held: false, hold() {}, dropAll() {} };
    const { p } = weapons({
      input: {
        keys: {},
        addControl: (c: { mouseButton?: number; press?: () => void }) => {
          if (c.mouseButton === MouseButton.LEFT) pullTrigger = c.press as () => void;
          if (c.mouseButton === MouseButton.RIGHT) return aim;
          return { held: false, hold() {}, dropAll() {} };
        },
      },
      fx: new Proxy({ puff, sightLine: (_y: number, line: object) => line } as Record<string | symbol, unknown>, {
        get: (t, key) => t[key] ?? anything,
      }),
      view: { camYaw: 0, camPitch: 0 },
      calmMotion: { matches: true }, // straight into the aim, with no kick to move the view
      eye: { x: 0, y: 1.6, z: 0 },
      feet: { x: 0, z: 0 },
      bodyY: 0,
      player: { x: 0, y: 0, z: 0, h: 0, mesh: { rotation: { x: 0, y: 0 } } },
      waterLevelAt: () => -Infinity,
    });
    // where each shot leaves, as it is let go: it flies on, and may land, in the same frame
    type At = { x: number; y: number; z: number };
    const shots = (p as unknown as { shots: At[] }).shots,
      left: At[] = [];
    shots.push = (...s: At[]) => {
      for (const { x, y, z } of s) left.push({ x, y, z });
      return Array.prototype.push.apply(shots, s);
    };
    p.borrow(WeaponId.ALGSTUDSARE);
    p.ownedChanged();
    aim.held = true;
    const frame = () => {
      p.update(1 / 60);
      p.aimCamera(); // the scope goes on where the camera is placed, after the frame's update (main.ts)
    };
    for (let i = 0; i < 3; i++) frame();
    expect(p.state.scoped).toBe(true);
    pullTrigger();
    frame();
    expect(p.state.fired).toBe(1);
    const shot = left[0]!;
    expect(Math.abs(shot.x)).toBeLessThan(0.05); // the arm's barrel stands about 0.3 m to your right
    expect(shot.y).toBeCloseTo(1.6 - 0.05, 1);
    expect(puff).not.toHaveBeenCalled();
  });
});

describe('a shot that lands on someone lying on the ground', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: element });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // a pickadoll's gegga, which knocks and splats, landing on the crowd's first person: Halmgubben, at full health.
  // What it paints on a body lying down is counted; everything else it draws does nothing
  function landOn(down: boolean) {
    const fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP),
      halmgubbe = { x: 0, z: -10, scale: 1, down, fighter },
      paintedOnBody = vi.fn(),
      fx = new Proxy({}, { get: (_t, key) => (key === 'splatOnBox' ? paintedOnBody : anything) }),
      { p } = weapons({
        crowd: { npcs: [halmgubbe], stare: () => false },
        ragdolls: { bodies: [], push() {} },
        meshOf: () => null,
        fx,
        lyingPartNear: () => true, // the shot met the body where it lies
      });
    const shot = {
        x: 0,
        y: 1,
        z: -10,
        vx: 0,
        vy: 0,
        vz: -60,
        ageS: 0.2,
        bounced: 0,
        lifeS: 0.2,
        lying: false,
        weapon: WEAPONS.findIndex(w => w.id === WeaponId.PICKADOLL),
        ammo: AMMOS.findIndex(a => a.id === AmmoId.GEGGA),
        seed: 1,
        from: null,
        sizeK: 1,
        isMine: true,
        fromToy: false,
        hitsPlanes: false,
        isTracer: false,
      },
      hit = {
        kind: HitKind.PERSON,
        x: 0,
        y: 1,
        z: -10,
        nx: 0,
        ny: 0,
        nz: 1,
        dx: 0,
        dz: -1,
        target: 0,
        fliesOn: false,
        wentOff: false,
        reLocked: false,
      };
    // land is private: what a shot does once it meets something, which only a whole frame of flying shots would reach
    (p as unknown as { land(s: typeof shot, h: typeof hit): void }).land(shot, hit);
    return { hp: fighter.hp, painted: paintedOnBody.mock.calls.length };
  }

  it('takes no health from them, where it would from someone standing', () => {
    expect(landOn(true).hp).toBe(FIGHTER.DUMMY_HP);
    expect(landOn(false).hp).toBeLessThan(FIGHTER.DUMMY_HP);
  });

  it('paints the body where it met it', () => {
    expect(landOn(true).painted).toBe(1);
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
