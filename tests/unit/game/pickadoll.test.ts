import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Commands } from '#game/commands';
import { MouseButton } from '#game/input';
import { handsLabel, Pickadoll, type PickadollDeps } from '#game/pickadoll';
import { JoltBy } from '#game/ragdolls';
import { AMMOS, AmmoId } from '#game/sim/ammo';
import { FIGHTER, isUtslagen, newFighter, Team } from '#game/sim/fighter';
import { GUN_BUILDS, GunMuzzle } from '#game/sim/gun-builds';
import { countOf, give, hold, Items, newInventory } from '#game/sim/inventory';
import { NOISE_RADIUS_M, NoiseKind, NoiseSource } from '#game/sim/senses';
import { downJoltMsOf, fitWeapon, HitKind, knockbackOf, WEAPONS, WeaponId } from '#game/sim/shots';
import { SHOVEL } from '#game/sim/shovel';
import { OTHERS_SHOTS_MAX } from '#game/sim/toy-guns';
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
/** the row (gunAt) of `id` as it comes, which a friend's shot is drawn as until their build of it comes */
const rowOf = (id: string) => WEAPONS.findIndex(w => w.id === id);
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

describe('whether your shot is a crime is judged as it leaves (#34)', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: element });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps what it was where it was fired or thrown, wherever you stand when it lands', () => {
    let pullTrigger = () => {};
    const here = { isCrime: true };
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
      gunLook: () => null,
      view: { camYaw: 0, camPitch: 0 },
      calmMotion: { matches: false },
      player: { x: 0, y: 0, z: 0, h: 0, mesh: { rotation: { x: 0, y: 0 } } },
      waterLevelAt: () => -Infinity,
      shootingIsCrime: () => here.isCrime,
    });
    // shots is private: the ones in the air
    const inAir = () => (p as unknown as { shots: { isCrime: boolean }[] }).shots;
    p.borrow(WeaponId.PICKADOLL);
    p.ownedChanged();
    p.update(1 / 60);
    pullTrigger(); // in the village
    p.update(1 / 60);
    expect(inAir().map(s => s.isCrime)).toEqual([true]);
    here.isCrime = false; // you step onto the firing line while it flies
    p.update(1 / 60);
    expect(inAir()[0]?.isCrime).toBe(true);
    for (let i = 0; i < 120; i++) p.update(1 / 60); // the gun ready again
    pullTrigger(); // from the firing line
    p.update(1 / 60);
    expect(inAir().at(-1)?.isCrime).toBe(false);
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
  function landOn(down: boolean, hp: number = FIGHTER.DUMMY_HP, isFriends = false) {
    const fighter = newFighter(Team.TARGETS, hp),
      halmgubbe = { x: 0, z: -10, scale: 1, down, fighter },
      paintedOnBody = vi.fn(),
      landed = vi.fn(),
      nudge = vi.fn(() => true),
      shotPerson = vi.fn(),
      knockedOutLying = vi.fn(),
      fx = new Proxy({}, { get: (_t, key) => (key === 'splatOnBox' ? paintedOnBody : anything) }),
      { p } = weapons({
        sounds: new Proxy({}, { get: (_t, key) => (key === 'landed' ? landed : anything) }),
        crowd: { npcs: [halmgubbe], stare: () => false },
        ragdolls: { bodies: [], push() {}, nudge, hipsOf: () => false, knockedOutLying },
        meshOf: () => null,
        fx,
        lyingPartNear: () => true, // the shot met the body where it lies
        shotPerson,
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
        isCrime: true, // fired in the village
        fromToy: false,
        hitsPlanes: false,
        isTracer: false,
        isFriends,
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
    return {
      halmgubbe,
      fighter,
      hp: fighter.hp,
      knockedOut: knockedOutLying.mock.calls as unknown[][],
      painted: paintedOnBody.mock.calls.length,
      nudges: nudge.mock.calls as unknown[][],
      told: shotPerson.mock.calls as unknown[][],
      sounded: landed.mock.calls.length,
    };
  }

  it('takes the health from a fighter lying there that it would from one standing', () => {
    const lying = landOn(true).hp;
    expect(lying).toBeLessThan(FIGHTER.DUMMY_HP);
    expect(lying).toBe(landOn(false).hp);
  });

  it('knocks out a fighter lying there with the shot that takes the last of his health, with what he drops', () => {
    const { halmgubbe, fighter, knockedOut } = landOn(true, 1);
    expect(isUtslagen(fighter)).toBe(true);
    expect(knockedOut).toEqual([[halmgubbe, true]]); // your shot: what a knock-out drops is yours
    expect(landOn(true).knockedOut).toEqual([]); // one with health left isn't out
  });

  it('paints the body where it met it', () => {
    expect(landOn(true).painted).toBe(1);
  });

  it('takes no health from anyone when it is a friend’s in a room (#1305): each game’s people are its own', () => {
    expect(landOn(false, FIGHTER.DUMMY_HP, true).hp).toBe(FIGHTER.DUMMY_HP);
  });

  it('is silent on a person when it is a friend’s: no thud of someone knocked over, as nobody is', () => {
    expect(landOn(false).sounded).toBe(1);
    expect(landOn(false, FIGHTER.DUMMY_HP, true).sounded).toBe(0);
    expect(landOn(false, FIGHTER.DUMMY_HP, true).told).toEqual([]); // nor tells the witnesses of it
  });

  it('jolts the body along the shot, by its push, as no crime of its own (#2909)', () => {
    const { halmgubbe, nudges, told } = landOn(true);
    expect(told).toEqual([[halmgubbe, true, false]]); // the shot's victim, as anyone it hits, fired where it is a crime, and no blast's
    expect(nudges.length).toBe(1);
    const [, dx, dz, speedMs, by] = nudges[0]!;
    expect([dx, dz]).toEqual([0, -1]); // the shot's way along the ground
    expect(speedMs).toBeCloseTo(downJoltMsOf(knockbackOf(WEAPONS.find(w => w.id === WeaponId.PICKADOLL)!)), 9);
    expect(by).toBe(JoltBy.YOUR_SHOT); // its crime is the shot's: no knock-down of its own
    expect(landOn(false).nudges.length).toBe(0); // someone standing is knocked as before
  });

  // a grenade that goes off on the ground 1 m from a villager lying there, out of the blast's reach where they stood:
  // whom the blast jolts, how, and whom it tells the witnesses of. `over`: whose it is, and where it was thrown
  function blastNearBody(over: { isMine?: boolean; fromToy?: boolean; isCrime?: boolean } = {}) {
    const villager = { x: 6, z: -10, scale: 1, down: true },
      nudge = vi.fn(() => true),
      shotPerson = vi.fn(),
      { p } = weapons({
        crowd: { npcs: [villager], stare: () => false },
        ragdolls: {
          bodies: [],
          push() {},
          nudge,
          hipsOf: (_n: unknown, out: { x: number; z: number }) => {
            out.x = 1;
            out.z = -10;
            return true;
          },
        },
        meshOf: () => null,
        fx: new Proxy({}, { get: () => anything }),
        shotPerson,
      });
    const granat = {
        x: 0,
        y: 0,
        z: -10,
        vx: 0,
        vy: 0,
        vz: 0,
        ageS: 2.2,
        bounced: 0,
        lifeS: 2.2,
        lying: true,
        weapon: WEAPONS.findIndex(w => w.id === WeaponId.GRANAT),
        ammo: AMMOS.findIndex(a => a.id === AmmoId.PANG),
        seed: 1,
        from: null,
        sizeK: 1,
        isMine: over.isMine ?? true,
        isCrime: over.isCrime ?? true, // thrown in the village, unless said
        fromToy: over.fromToy ?? false,
        hitsPlanes: false,
        isTracer: false,
      },
      wentOff = {
        kind: HitKind.GROUND,
        x: 0,
        y: 0,
        z: -10,
        nx: 0,
        ny: 1,
        nz: 0,
        dx: 0,
        dz: -1,
        target: -1,
        fliesOn: false,
        wentOff: true,
        reLocked: false,
      };
    (p as unknown as { land(s: typeof granat, h: typeof wentOff): void }).land(granat, wentOff);
    return { villager, nudges: nudge.mock.calls as unknown[][], told: shotPerson.mock.calls as unknown[][] };
  }

  it("jolts a body lying in your grenade's blast away from it, from where the body lies, as the blast's victim", () => {
    const { villager, nudges, told } = blastNearBody();
    expect(nudges.length).toBe(1);
    const [n, dx, dz, speedMs, by] = nudges[0]!;
    expect(n).toBe(villager);
    expect([dx, dz]).toEqual([1, 0]); // east, away from the blast, from the hips rather than where they stood
    expect(speedMs).toBeGreaterThan(0);
    expect(by).toBe(JoltBy.YOUR_SHOT); // the blast's crime: the jolt adds no knock-down of its own
    expect(told).toEqual([[villager, true, true]]); // a victim of the blast, who reports it
  });

  it('thrown where shooting is free, its victim lying there is told so', () => {
    const { villager, nudges, told } = blastNearBody({ isCrime: false });
    expect(told).toEqual([[villager, false, true]]);
    expect(nudges[0]![4]).toBe(JoltBy.YOUR_SHOT);
  });

  it("another player's blast jolts the body as nobody's, and a toy's none: neither tells the witnesses", () => {
    const others = blastNearBody({ isMine: false });
    expect(others.nudges.length).toBe(1);
    expect(others.nudges[0]![4]).toBe(JoltBy.OTHER);
    expect(others.told).toEqual([]);
    const toy = blastNearBody({ fromToy: true });
    expect(toy.nudges).toEqual([]); // a toy's ammo throws and knocks nobody (TOY_AMMOS)
    expect(toy.told).toEqual([]);
  });
});

describe('who your shot hits, for the witnesses (#34)', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: element });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // a shot of `weapon` landing on Halmgubben, with someone else standing 2 m off, inside a grenade's blast: who it hits
  // and who `shotPerson` is told of, by their names (with `:free` where it was fired where shooting is free), and what
  // `blastWentOff` is told as it lands
  function hitBy(weapon: WeaponId, shotOver: { isMine?: boolean; fromToy?: boolean; isCrime?: boolean } = {}) {
    const halmgubbe = { name: 'halmgubbe', x: 0, z: -10, scale: 1, down: false, mad: 0 },
      passerBy = { name: 'passer-by', x: 2, z: -10, scale: 1, down: false, mad: 0 },
      shotPerson = vi.fn((n: { name: string }, isCrime: boolean) => (isCrime ? n.name : `${n.name}:free`)),
      blastWentOff = vi.fn((x: number, z: number, thrownAgoS: number) => ({ x, z, thrownAgoS })),
      { p } = weapons({
        crowd: { npcs: [halmgubbe, passerBy], stare: () => false },
        ragdolls: { bodies: [], push() {} },
        meshOf: () => null,
        holdPicture() {},
        shake() {},
        shotPerson,
        blastWentOff,
      }),
      // hitPerson is private: whom the shot, or its blast, reached
      hitPerson = vi.spyOn(p as unknown as { hitPerson(n: { name: string }): void }, 'hitPerson');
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
        weapon: WEAPONS.findIndex(w => w.id === weapon),
        ammo: shotOver.fromToy ? 0 : AMMOS.findIndex(a => a.id === AmmoId.GEGGA),
        seed: 1,
        from: null,
        sizeK: 1,
        isMine: shotOver.isMine ?? true,
        isCrime: shotOver.isCrime ?? true,
        fromToy: shotOver.fromToy ?? false,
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
        wentOff: true,
        reLocked: false,
      };
    (p as unknown as { land(s: typeof shot, h: typeof hit): void }).land(shot, hit);
    return {
      hit: hitPerson.mock.calls.map(([n]) => n.name),
      told: shotPerson.mock.results.map(r => r.value),
      blasts: blastWentOff.mock.results.map(r => r.value),
    };
  }

  it('tells of the one your gun hits, once, and of nobody beside them; the shot was told of as it was fired, not here', () => {
    expect(hitBy(WeaponId.PICKADOLL)).toEqual({ hit: ['halmgubbe'], told: ['halmgubbe'], blasts: [] });
  });

  it("tells of nobody a toy's shot or another player's shot hits", () => {
    expect(hitBy(WeaponId.PICKADOLL, { fromToy: true })).toEqual({ hit: ['halmgubbe'], told: [], blasts: [] });
    expect(hitBy(WeaponId.PICKADOLL, { isMine: false })).toEqual({ hit: ['halmgubbe'], told: [], blasts: [] });
  });

  it('tells of your grenade going off, heard, once, and of everyone it hits or its blast pushes', () => {
    expect(hitBy(WeaponId.GRANAT)).toEqual({
      hit: ['halmgubbe', 'passer-by'],
      told: ['halmgubbe', 'passer-by'],
      blasts: [{ x: 0, z: -10, thrownAgoS: 0.2 }], // where it went off, and how long since it was thrown
    });
  });

  it('thrown from the range or in the arena, its blast is no crime wherever it goes off, and its knock-downs free', () => {
    expect(hitBy(WeaponId.GRANAT, { isCrime: false })).toEqual({
      hit: ['halmgubbe', 'passer-by'],
      told: ['halmgubbe:free', 'passer-by:free'],
      blasts: [],
    });
  });

  it("tells of nothing for another player's grenade", () => {
    expect(hitBy(WeaponId.GRANAT, { isMine: false })).toEqual({
      hit: ['halmgubbe', 'passer-by'],
      told: [],
      blasts: [],
    });
  });

  it('tells of nothing for a thrown fotangel, which never goes off', () => {
    expect(hitBy(WeaponId.FOTANGLAR).blasts).toEqual([]);
  });

  it("tells of everyone a gun's blast pushes, the one it hit first", () => {
    // no gun has a blast yet: the pickadoll is given the grenade's for this test
    const gun = WEAPONS.find(w => w.id === WeaponId.PICKADOLL) as { blastM: number },
      was = gun.blastM;
    gun.blastM = 5;
    try {
      expect(hitBy(WeaponId.PICKADOLL).told).toEqual(['halmgubbe', 'passer-by']);
    } finally {
      gun.blastM = was;
    }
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

describe('what your shot sounds like to those around', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: element });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    // Tysta Tora is Kaparen's own, in the Älgstudsare's place
    [WeaponId.TYSTA_TORA, NoiseKind.QUIET_SHOT, [{ weapon: WeaponId.TYSTA_TORA, replaces: WeaponId.ALGSTUDSARE }]],
    [WeaponId.ALGSTUDSARE, NoiseKind.SHOT, []],
  ])('raises one noise for a shot of %s: %s', (weapon, kind, ownWeapons) => {
    const raise = vi.fn(),
      { p, pull, steps } = shooting({ noises: { raise }, ownWeapons });
    p.borrow(weapon);
    steps(2); // the weapons wait a frame after Start
    pull();
    steps(1);
    expect(raise).toHaveBeenCalledExactlyOnceWith(
      expect.any(Number),
      expect.any(Number),
      NOISE_RADIUS_M[kind],
      kind,
      NoiseSource.PLAYER,
    );
  });
});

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

  it('tells the room each pull of the trigger, with the weapon, the ammo and the aim (lab multiplayer, #1305)', () => {
    const firedShot = vi.fn(),
      { p, pull, letGo, steps } = shooting({ firedShot });
    p.borrow(WeaponId.ALGSTUDSARE);
    steps(2);
    pull();
    steps(1);
    letGo();
    expect(firedShot).toHaveBeenCalledExactlyOnceWith(
      WeaponId.ALGSTUDSARE,
      expect.any(String),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.closeTo(Math.PI / 2), // east, where the sight line looks
      expect.any(Number),
    );
    expect(Object.values(AmmoId)).toContain(firedShot.mock.calls[0][1]);
  });

  it('fires a friend’s shot with its sound, as none of yours: it counts for nothing here', () => {
    const fired = vi.fn(),
      sounds = new Proxy({ fired }, { get: (t, key) => (key === 'fired' ? t.fired : anything) }),
      { p, steps } = shooting({ sounds: sounds as unknown as PickadollDeps['sounds'] });
    steps(2);
    p.fireFriends(rowOf(WeaponId.HAGELBOSSA), AmmoId.GEGGA, 0, 1.4, 0, 0, 0, 0, 0, null);
    expect(fired).toHaveBeenCalledExactlyOnceWith(WeaponId.HAGELBOSSA, 0, 1.4, 0);
    p.fireFriends(rowOf(WeaponId.ENTRAHAKEN), AmmoId.GEGGA, 0, 1.4, 0, 0, 0, 0, 0, null); // a hook's line is its own player's to draw
    expect(fired).toHaveBeenCalledOnce();
    steps(120);
    expect(p.state.fired).toBe(0);
  });

  it('fires a friend’s suppressed build with no bang, and their gun as it comes with one', () => {
    const fired = vi.fn(),
      sounds = new Proxy({ fired }, { get: (t, key) => (key === 'fired' ? t.fired : anything) }),
      { p, steps } = shooting({ sounds: sounds as unknown as PickadollDeps['sounds'] });
    steps(2);
    const standard = GUN_BUILDS[WeaponId.ALGSTUDSARE];
    if (!standard) throw new Error('the älgstudsare is built from parts');
    const quiet = fitWeapon(WeaponId.ALGSTUDSARE, { ...standard, muzzle: GunMuzzle.SUPPRESSOR });
    if (quiet === null) throw new Error('a suppressor fits the älgstudsare');
    const shots = (p as unknown as { shots: unknown[] }).shots;
    p.fireFriends(quiet, AmmoId.GEGGA, 0, 1.4, 0, 0, 0, 0, 0, null);
    expect(shots.length).toBeGreaterThan(0); // its pellets fly
    expect(fired).not.toHaveBeenCalled();
    p.fireFriends(rowOf(WeaponId.TYSTA_TORA), AmmoId.GEGGA, 0, 1.4, 0, 0, 0, 0, 0, null);
    expect(fired).not.toHaveBeenCalled();
    p.fireFriends(rowOf(WeaponId.HAGELBOSSA), AmmoId.GEGGA, 0, 1.4, 0, 0, 0, 0, 0, null);
    expect(fired).toHaveBeenCalledExactlyOnceWith(WeaponId.HAGELBOSSA, 0, 1.4, 0);
  });

  it('fires a friend’s caltrops as caltrops, and any other ammo as the weapon’s own when it fires only that', () => {
    const { p, steps } = shooting();
    steps(2);
    const shots = (p as unknown as { shots: { ammo: number }[] }).shots;
    p.fireFriends(rowOf(WeaponId.FOTANGLAR), AmmoId.FOTANGLAR, 0, 1.4, 0, 0, 0.3, 0, 0, null);
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.every(s => AMMOS[s.ammo].id === AmmoId.FOTANGLAR)).toBe(true);
    shots.length = 0;
    p.fireFriends(rowOf(WeaponId.FOTANGLAR), AmmoId.GEGGA, 0, 1.4, 0, 0, 0.3, 0, 0, null); // not an ammo it throws
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.every(s => AMMOS[s.ammo].id === AmmoId.FOTANGLAR)).toBe(true);
  });

  it('keeps a friend’s split shots to the others’ share of the air, so your gun can still fire', () => {
    const { p, pull, steps } = shooting();
    p.borrow(WeaponId.ARTPUFFRA);
    steps(2);
    // the Ärtpuffra's peas split as they top their lob, seven each: thirty fired up by friends would be 210
    for (let i = 0; i < 30; i++) p.fireFriends(rowOf(WeaponId.ARTPUFFRA), AmmoId.GEGGA, 0, 1.4, 0, 0, 0.6, 0, 0, null);
    const shots = (p as unknown as { shots: { scattered: boolean }[] }).shots;
    let most = 0,
      split = 0;
    for (let i = 0; i < 240; i++) {
      steps(1);
      most = Math.max(most, shots.length);
      split = Math.max(split, shots.filter(s => s.scattered).length);
    }
    expect(split).toBeGreaterThan(0); // they did split
    expect(most).toBeLessThanOrEqual(OTHERS_SHOTS_MAX);
    pull();
    steps(1);
    expect(p.state.fired).toBe(1);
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

describe('a shot at a bus shelter whose glass is out (#3057)', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: element });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // a gegga landing on prop `target`: prop 0 is the shelter 'osm:1', whose pane at the hit is out, prop 1 a bin.
  // Returns how many times it knocked the prop it landed on
  function landOnProp(target: number, brokeOnTheWay: string | null = null) {
    const knockProp = vi.fn(),
      { p } = weapons({
        physics: { knockProp, isTarget: () => false, isLoose: () => false },
        glass: { shot: () => null, brokenPaneAt: () => (target === 0 ? 'osm:1' : null) },
        propPlacementId: (i: number) => (i === 0 ? 'osm:1' : 'osm:bin'),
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
        isCrime: true,
        fromToy: false,
        hitsPlanes: false,
        isTracer: false,
      },
      hit = {
        kind: HitKind.PROP,
        x: 0,
        y: 1,
        z: -10,
        nx: 0,
        ny: 0,
        nz: 1,
        dx: 0,
        dz: -1,
        target,
        fliesOn: false,
        wentOff: false,
        reLocked: false,
      };
    // what the frame's flight found on its way this step: the shelter whose pane it broke, or none
    (p as unknown as { glassPlacement: string | null }).glassPlacement = brokeOnTheWay;
    // land is private: what a shot does once it meets something, which only a whole frame of flying shots would reach
    (p as unknown as { land(s: typeof shot, h: typeof hit): void }).land(shot, hit);
    return knockProp.mock.calls.length;
  }

  // Your Älgstudsare fired east through the real frame of flying shots, at a shelter's frame across its way at x = 5,
  // from 0.2 m to 2.2 m up (prop 0, 'osm:1'), and a bin behind it at x = 10 (prop 1). `pane` is the pane in the frame:
  // out from the start, whole till the shot breaks it on its way, or whole and left so. Returns what the shot knocked
  function fireAtShelter(pane: 'out' | 'breaks' | 'whole') {
    let isOut = pane === 'out';
    const knockProp = vi.fn(),
      wall = (x: number, prop: number) => ({ x, prop }),
      walls = [wall(5, 0), wall(10, 1)],
      castSegment = (
        x0: number,
        y0: number,
        z0: number,
        x1: number,
        y1: number,
        z1: number,
        _skip: unknown,
        out: Record<string, unknown>,
      ) => {
        for (const w of walls) {
          if (!(x0 < w.x && x1 >= w.x)) continue;
          const t = (w.x - x0) / (x1 - x0),
            y = y0 + (y1 - y0) * t;
          if (y < 0.2 || y > 2.2) continue;
          Object.assign(out, {
            kind: HitKind.PROP,
            x: w.x,
            y,
            z: z0 + (z1 - z0) * t,
            nx: -1,
            ny: 0,
            nz: 0,
            car: null,
            person: null,
            prop: w.prop,
            block: -1,
          });
          return true;
        }
        return false;
      },
      near = (x: number) => Math.abs(x - 5) < 0.1,
      { p, pull, steps } = shooting({
        physics: {
          castSegment,
          knockProp,
          isTarget: () => false,
          isLoose: () => false,
          moversNow() {},
          boardsNow() {},
        } as unknown as PickadollDeps['physics'],
        glass: {
          // the pane breaks under a shot whose way this step crosses it
          shot: (ax: number, _ay: number, _az: number, bx: number) => {
            if (pane !== 'breaks' || isOut || !(ax < 5 && bx >= 4.95)) return null;
            isOut = true;
            return 'osm:1';
          },
          brokenPaneAt: (x: number) => (isOut && near(x) ? 'osm:1' : null),
          paneAt: (x: number) => (near(x) ? 'osm:1' : null),
        },
        propPlacementId: (i: number) => (i === 0 ? 'osm:1' : 'osm:bin'),
        holdPicture() {},
        targetMesh: () => null,
        meshOf: () => null,
      } as unknown as Partial<PickadollDeps>);
    p.borrow(WeaponId.ALGSTUDSARE);
    steps(2); // the weapons wait a frame after Start
    pull();
    steps(60);
    expect(p.state.fired).toBe(1);
    return knockProp.mock.calls.map(c => c[0]);
  }

  it('flies on through the frame where a pane is out, in the frame of flying shots, to what lies beyond', () => {
    expect(fireAtShelter('out')).toEqual([1]); // the bin, not the shelter
  });

  it('flies on through a pane it breaks on the same step', () => {
    expect(fireAtShelter('breaks')).toEqual([1]);
  });

  it('is stopped by the frame where the pane stays whole', () => {
    expect(fireAtShelter('whole')).toEqual([0]);
  });

  it('goes through the opening where a pane is out: the shelter stays standing', () => {
    expect(landOnProp(0)).toBe(0);
  });

  it('leaves the shelter whose pane it broke on its way standing, and knocks anything else it lands on', () => {
    expect(landOnProp(0, 'osm:1')).toBe(0);
    expect(landOnProp(1)).toBe(1);
    expect(landOnProp(1, 'osm:1')).toBe(1); // the pane it broke was the shelter's, not the bin's
  });
});
