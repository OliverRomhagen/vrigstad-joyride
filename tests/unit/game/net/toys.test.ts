import { describe, expect, it } from 'vitest';
import { type Car, CarMode, newCar } from '#game/cars';
import { LoopbackHub } from '#game/net/loopback';
import { REBUILD_MS, RemoteToys, SHOTS_SEEN_M, type ToyPlaneMesh } from '#game/net/remote-toys';
import { ToyHits } from '#game/net/room-rules';
import { Session, type SessionDeps, SILENT_MS, type ToyRoom } from '#game/net/session';
import { blankSnapshot, SnapshotBuffer, sentSnapshot } from '#game/net/snapshots';
import {
  BUILD_REFRESH_MS,
  BUILD_REPEATS,
  BuildSender,
  MAX_SEATS,
  pickSeat,
  type ToyHeliState,
  type Toys,
} from '#game/net/toys';
import { RcLab, standFor } from '#game/rc-lab';
import { AmmoId } from '#game/sim/ammo';
import { heliTopMs } from '#game/sim/rc-heli';
import { type GunShot, HELI_GUNS, missileShot, ShotStream, toyShotSeed } from '#game/sim/toy-guns';
import { RANGE_M, ToyKind } from '#game/sim/toy-kinds';
import {
  buildToy,
  carSpecOf,
  DEFAULT_BUILDS,
  heliSpecOf,
  type ToyBuild,
  ToySlot,
  VARIANT_BUILDS,
} from '#game/sim/toy-parts';
import { specFor } from '#game/sim/vehicle-spec';

const DT = 1 / 60;
const FRAME_MS = 16;
const STAND = { x: 0, z: 0 },
  EAST = Math.PI / 2;

/** An RC lab on flat open ground, its first stand at STAND facing east, with a player beside it. */
function rcLab(cars: Car[] = []) {
  const player = { x: -1, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: EAST, speed: 0, phase: 0 },
    trigger = { held: false, missile: false }, // the left button or X, and the right button or C
    seeds: number[] = [], // the colour rolls of the shots its plane and helicopter fired
    fired: (GunShot & { ammo: AmmoId })[] = []; // and the shots, with their ammo
  const lab = new RcLab(
    {
      coarse: false,
      mouseFlies: false,
      invertClimb: false,
      turn: 0,
      get missileHeld() {
        return trigger.missile;
      },
      descending: false,
      game: { started: true, inCar: false, pcar: null, onRoof: false, titleCardT: 0 },
      view: { camYaw: EAST, camPitch: 0.3, lookOff: 0 },
      player,
      inside: false,
      drive: (c: Car, thr: number, _steer: number, _brake: boolean, dt: number) => {
        c.v = thr * 10;
        c.x += Math.sin(c.h) * c.v * dt;
        c.z -= Math.cos(c.h) * c.v * dt;
      },
      addCar: (type, x, z, h, mode, _model, colour) => {
        const c = newCar(type, x, z, h, mode, specFor(type), colour);
        cars.push(c);
        return c;
      },
      placeCar: () => {},
      collide: () => false,
      world: { groundAt: () => 0, roofAbove: () => Number.NEGATIVE_INFINITY, inWater: () => false },
      toast: () => {},
      get fireHeld() {
        return trigger.held;
      },
      rnd: () => 0.5,
      soundBreak: () => {},
      soundHit: () => {},
      fireShot: (shot, _sizeK, seed, ammo) => {
        seeds.push(seed);
        fired.push({ ...shot, ammo });
      },
    },
    STAND,
    EAST,
  );
  lab.lend(); // lent, as Lillebror's screen or go rc does: the toys at their stand, to take
  return { lab, player, trigger, seeds, fired };
}

/** What a remote plane mesh was last told: where, spinning or not, broken or not. */
type DrawnPlane = { x: number; y: number; z: number; pitch: number; roll: number; spin: number; broken: boolean };
/** What a remote helicopter mesh was last told, as a plane's is. */
type DrawnHeli = DrawnPlane & { h: number; hidden: boolean };
/** A shot another player's toy fired here: where and how fast, its colour's roll, and for a missile how it homes. */
type SeenShot = GunShot & { seed: number; missile: boolean; homing: boolean };

/**
 * A player in a room over the loopback: an RC lab, a session, and the others' toys drawn into `others` (cars) and
 * `planes` (the last place each plane mesh was drawn at).
 */
function player(hub: LoopbackHub, me: string, now: () => number) {
  const toasts: string[] = [];
  const { lab, player: you, trigger, seeds, fired } = rcLab(),
    { remote, cars: others, planes, helis, shotsSeen } = remoteToys(now);
  const toys: ToyRoom = {
    local: () => lab.toys,
    seat: n => {
      lab.stand = n;
    },
    show: (id, t, at) => remote.show(id, t, at),
    remove: id => remote.remove(id),
    struck: (ammo, gun, hits, seed, damages) => lab.struck(ammo, gun, hits, seed, damages),
    toast: line => void toasts.push(line),
  };
  const deps = quietDeps(hub, me, now),
    session = new Session({ ...deps, toys });
  return {
    lab,
    you,
    session,
    others,
    planes,
    helis,
    remote,
    transport: deps.transport,
    trigger,
    seeds,
    shotsSeen,
    toasts,
    fired,
  };
}

/**
 * The others' toys drawn on the clock `now`: their cars in `cars`, each plane and helicopter mesh's last place in
 * `planes` and `helis`, how many of each were ever made in `made`, and the shots the others' toys fired here in
 * `shotsSeen`, with you standing at `you`.
 */
function remoteToys(now: () => number) {
  const cars: Car[] = [],
    planes: DrawnPlane[] = [],
    helis: DrawnHeli[] = [],
    made = { cars: 0, planes: 0, helis: 0 },
    shotsSeen: SeenShot[] = [],
    you = { x: 0, z: 0 };
  const remote = new RemoteToys({
    addCar: (x, z, h) => {
      const c = newCar('rc', x, z, h, CarMode.REMOTE, specFor('rc'), '#2f6fd0');
      cars.push(c);
      made.cars++;
      return c;
    },
    removeCar: c => void cars.splice(cars.indexOf(c), 1),
    placeCar: () => {},
    fitCar: () => {},
    makePlane: (): ToyPlaneMesh => {
      const drawn: DrawnPlane = { x: 0, y: 0, z: 0, pitch: 0, roll: 0, spin: 0, broken: false };
      planes.push(drawn);
      made.planes++;
      return {
        update: (at, spin, broken) => void Object.assign(drawn, at, { spin, broken }),
        build: () => {},
        mark: () => {},
        remove: () => void planes.splice(planes.indexOf(drawn), 1),
      };
    },
    makeHeli: () => {
      const drawn: DrawnHeli = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0, spin: 0, broken: false, hidden: false };
      helis.push(drawn);
      made.helis++;
      return {
        update: (at, spin, broken) => void Object.assign(drawn, at, { spin, broken, hidden: false }),
        build: () => {},
        hide: () => {
          drawn.hidden = true;
        },
        remove: () => void helis.splice(helis.indexOf(drawn), 1),
      };
    },
    groundAt: () => 0,
    clock: now,
    fireShot: (shot, _sizeK, seed, _ammo, _flare, flight) =>
      void shotsSeen.push({ ...shot, seed, missile: !!flight, homing: !!flight?.homing }),
    rnd: () => 0.5,
    youAt: () => you,
  });
  return { remote, cars, planes, helis, made, shotsSeen, you };
}

/** A session's deps with no cars and nobody drawn: only the toys travel. */
function quietDeps(hub: LoopbackHub, me: string, now: () => number): SessionDeps {
  return {
    transport: hub.join(me),
    clock: now,
    local: () => ({ x: -1, z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false }),
    carrier: () => null,
    drawnAt: () => {},
    remotes: { show: () => {}, remove: () => {} },
    cars: {
      cars: [],
      seeded: [],
      seededAt: [],
      replacementOf: () => null,
      canSell: () => true,
      driven: () => null,
      look: () => ({ type: 'volvo', model: null, color: '#27406b' }),
      modelOf: () => null,
      replaces: () => true,
      setReplaceable: () => {},
      addCar: () => {
        throw new Error('no cars in this room');
      },
      removeCar: () => {},
      rebuilt: () => {},
      placeCar: () => {},
      placeAfterSteps: () => {},
      lostCar: () => {},
    },
  };
}

/** A room's toys that never fight: no plane is hit, and nothing is said. */
const NO_FIGHTS = { struck: () => false, toast: () => {} };

/** A whole, plausible helicopter, resting by its stand, as a player sends it. */
const goodHeli = (): ToyHeliState => ({
  x: 3,
  y: 0,
  z: 0.2,
  h: EAST,
  pitch: 0,
  roll: 0,
  aim: 0,
  rotor: 0,
  broken: false,
  shots: 0,
  missiles: 0,
  home: false,
  build: DEFAULT_BUILDS.RC_HELI,
});

/** A whole, plausible set of toys, as a player sends them; with no helicopter, as a tab from before it travelled. */
const goodToys = (): Toys => ({
  seat: 0,
  remote: null,
  car: { x: 3, z: -3, h: EAST, v: 0, dmg: 0, build: DEFAULT_BUILDS.RC_CAR },
  plane: {
    x: 3,
    y: 0.12,
    z: -1.4,
    h: EAST,
    pitch: 0,
    roll: 0,
    v: 0,
    motor: false,
    broken: false,
    shots: 0,
    wear: 0,
    paint: 0,
    paintAmmo: null,
    build: DEFAULT_BUILDS.RC_PLANE,
  },
});

describe('rc toys in a room: the stands', () => {
  it('puts every stand in a room apart from every other, the car, the plane and the helicopter of each clear of the rest', () => {
    const toys: { x: number; z: number }[] = [];
    for (let seat = 0; seat < MAX_SEATS; seat++) {
      const car = standFor(STAND, EAST, seat);
      // the plane 1.6 m to the right of an east-facing stand, the helicopter 3.2 m
      toys.push(car, { x: car.x, z: car.z + 1.6 }, { x: car.x, z: car.z + 3.2 });
    }
    expect(standFor(STAND, EAST, 0)).toEqual(STAND); // alone, the stand is where it always was
    for (let i = 0; i < toys.length; i++)
      for (let j = i + 1; j < toys.length; j++)
        expect(Math.hypot(toys[i].x - toys[j].x, toys[i].z - toys[j].z)).toBeGreaterThan(1.5);
  });

  it('moves toys waiting at their stand to the new one, and leaves one that is out where it is', () => {
    const { lab, player } = rcLab();
    lab.stand = 1;
    const at = standFor(STAND, EAST, 1);
    expect(lab.car.x).toBeCloseTo(at.x);
    expect(lab.car.z).toBeCloseTo(at.z);
    expect(lab.plane.z).toBeCloseTo(at.z + 1.6);
    expect(lab.heli.x).toBeCloseTo(at.x);
    expect(lab.heli.z).toBeCloseTo(at.z + 3.2);
    // the car driven off: the stand moving doesn't move it
    player.z = at.z;
    expect(lab.press()).toBe(true);
    for (let i = 0; i < 30; i++) lab.step(DT, 1, 0, false);
    lab.press();
    const { x, z } = lab.car;
    lab.stand = 2;
    expect(lab.car.x).toBe(x);
    expect(lab.car.z).toBe(z);
    expect(lab.toys.seat).toBe(2);
  });

  it('moves the car waiting at its stand while you fly the plane, and leaves the plane in the air', () => {
    const { lab, player } = rcLab();
    player.z = 1.6; // beside the plane
    lab.take(ToyKind.PLANE);
    for (let i = 0; i < 30; i++) lab.step(DT, 0, 0, false);
    const { x, z } = lab.plane;
    lab.stand = 1;
    const at = standFor(STAND, EAST, 1);
    expect(lab.car.z).toBeCloseTo(at.z);
    expect(lab.plane.x).toBe(x);
    expect(lab.plane.z).toBe(z);
  });

  it("opens the build mode on the toy at this player's own stand, and closes it when the stand moves", () => {
    const { lab, player } = rcLab(),
      at = standFor(STAND, EAST, 1);
    lab.stand = 1;
    player.x = at.x - 1; // beside the car at stand 1, far from stand 0
    player.z = at.z;
    expect(lab.openWorkshop()).toBe(true);
    expect(lab.building).toBe(ToyKind.CAR);
    const pose = { x: 0, y: 0, z: 0, h: 0 };
    expect(lab.drawnAt(1, pose)).toBe(true);
    expect(pose.x).toBeCloseTo(at.x); // the camera goes round the car at stand 1
    expect(pose.z).toBeCloseTo(at.z);
    // the room moves the toys to another stand: the car leaves your hands, and the build mode closes
    lab.stand = 2;
    lab.step(DT, 0, 0, false);
    expect(lab.workshop.isOpen).toBe(false);
    expect(lab.building).toBeNull();
    expect(lab.camera).toBeNull();
  });

  it('keeps the stand of the host, and of the lower id between two guests; the other takes the lowest free one', () => {
    // two guests on stand 0: the lower id keeps it
    expect(pickSeat('a', 0, [['b', 0]], 'h')).toBe(0);
    expect(pickSeat('b', 0, [['a', 0]], 'h')).toBe(1);
    // the host keeps theirs, whatever their id
    expect(pickSeat('z', 0, [['a', 0]], 'z')).toBe(0);
    expect(pickSeat('a', 0, [['z', 0]], 'z')).toBe(1);
    // the lowest stand nobody holds
    expect(
      pickSeat(
        'c',
        0,
        [
          ['a', 0],
          ['b', 1],
        ],
        'a',
      ),
    ).toBe(2);
    // a stand nobody else holds is kept
    expect(pickSeat('c', 3, [['a', 0]], 'a')).toBe(3);
  });
});

/** whether a session takes a snapshot that carries `toys`: it shows the sender, and their toys */
function takes(toys: unknown) {
  const hub = new LoopbackHub(),
    peer = hub.join('peer'),
    shown: string[] = [];
  const room: ToyRoom = {
    local: () => null,
    seat: () => {},
    show: id => void shown.push(id),
    remove: () => {},
    ...NO_FIGHTS,
  };
  const session = new Session({ ...quietDeps(hub, 'me', () => 1000), toys: room });
  peer.send({ snap: { ...blankSnapshot(), t: 1, toys } }, false);
  hub.advance(1);
  session.update();
  return session.peers === 1 && shown.includes('peer');
}

describe('rc toys in a room: what a snapshot may say of them', () => {
  it('takes whole toys, and a snapshot with none', () => {
    expect(takes(goodToys())).toBe(true);
    expect(takes({ ...goodToys(), remote: ToyKind.PLANE })).toBe(true);
  });

  it('drops a snapshot whose toys are not whole, in range and named as the toys are', () => {
    const g = goodToys();
    for (const bad of [
      'toys',
      { ...g, seat: -1 },
      { ...g, seat: 1.5 },
      { ...g, seat: MAX_SEATS }, // past the stands there are
      { ...g, remote: 'tank' },
      { ...g, car: null },
      { ...g, car: { ...g.car, x: 1e6 } },
      { ...g, car: { ...g.car, v: 9000 } },
      { ...g, car: { ...g.car, dmg: -5 } },
      { ...g, car: { ...g.car, build: 'buggy' } }, // a build is part ids by slot
      { ...g, car: { ...g.car, build: { wheels: 'buggy' } } }, // in a slot there is none of
      { ...g, car: { ...g.car, build: { [ToySlot.CHASSIS]: 7 } } },
      { ...g, car: { ...g.car, build: { [ToySlot.CHASSIS]: 'x'.repeat(200) } } },
      { ...g, plane: { ...g.plane, y: 1e4 } },
      { ...g, plane: { ...g.plane, pitch: null } }, // what NaN becomes on the wire
      { ...g, plane: { ...g.plane, roll: 100 } },
      { ...g, plane: { ...g.plane, motor: 1 } },
      { ...g, plane: { ...g.plane, broken: 'no' } },
      { ...g, plane: { ...g.plane, v: 9000 } },
      { ...g, plane: { ...g.plane, shots: -1 } },
      { ...g, plane: { ...g.plane, shots: 2.5 } },
    ])
      expect(takes(bad), JSON.stringify(bad)).toBe(false);
  });

  it('takes a plane from a tab before its guns, with no airspeed or shots, as one that fired none', () => {
    const g = goodToys(),
      { v: _v, shots: _shots, ...older } = g.plane;
    expect(takes({ ...g, plane: older })).toBe(true);
  });

  it('draws no toy whose build this game refuses, or that is not the kind it is sent as', () => {
    let now = 0;
    const { remote, cars, planes } = remoteToys(() => now),
      g = goodToys(),
      owner = { x: 0, z: 0 };
    remote.show('p', g, owner);
    expect([cars.length, planes.length]).toEqual([1, 1]);
    // a part nobody has, and the plane's parts on the car: neither is drawn
    now += REBUILD_MS;
    remote.show(
      'p',
      {
        ...g,
        car: { ...g.car, build: { [ToySlot.CHASSIS]: 'hovercraft', [ToySlot.MOTOR]: 'can-motor' } },
        plane: { ...g.plane, build: DEFAULT_BUILDS.RC_CAR },
      },
      owner,
    );
    expect([cars.length, planes.length]).toEqual([0, 0]);
    now += REBUILD_MS;
    remote.show('p', g, owner);
    expect([cars.length, planes.length]).toEqual([1, 1]);
    remote.remove('p');
    expect([cars.length, planes.length]).toEqual([0, 0]);
  });

  it('draws no toy before its build has come', () => {
    const { remote, cars, planes } = remoteToys(() => 0),
      g = goodToys();
    remote.show('p', { ...g, car: { ...g.car, build: undefined }, plane: { ...g.plane, build: undefined } }, g.car);
    expect([cars.length, planes.length]).toEqual([0, 0]);
  });

  it('takes toys sent without their builds, as every snapshot but a few is', () => {
    const g = goodToys();
    expect(takes({ ...g, car: { ...g.car, build: undefined }, plane: { ...g.plane, build: undefined } })).toBe(true);
  });

  it("makes a peer's toy again at most once every REBUILD_MS, whatever builds they flip between", () => {
    let now = 0;
    const { remote, made } = remoteToys(() => now),
      g = goodToys(),
      refused: ToyBuild = { [ToySlot.CHASSIS]: 'hovercraft' };
    // every snapshot for 3 s, a build this game takes and one it refuses, in turn
    for (let i = 0; i < 45; i++, now += 1000 / 15) {
      const ok = i % 2 === 0;
      remote.show(
        'p',
        {
          ...g,
          car: { ...g.car, build: ok ? g.car.build : refused },
          plane: { ...g.plane, build: ok ? g.plane.build : refused },
        },
        g.car,
      );
    }
    expect(made.cars).toBeLessThanOrEqual(2); // made at 0 s, then at most once more in the next two checks, a second apart
    expect(made.planes).toBeLessThanOrEqual(2);
  });
});

describe("rc toys in a room: another player's car hits only as fast as it can go", () => {
  /** the speed a peer's car is drawn at, sent going `v`, held by a player at `owner` who holds `remote` */
  function drawnSpeed(v: number, owner: { x: number; z: number }, remote: ToyKind | null = ToyKind.CAR) {
    const { remote: toys, cars } = remoteToys(() => 0),
      g = goodToys();
    toys.show('p', { ...g, remote, car: { ...g.car, v } }, owner);
    return cars[0].v;
  }
  const top = () => {
    const n = buildToy(DEFAULT_BUILDS.RC_CAR).numbers;
    if (!n) throw new Error('the RC car is built');
    return Math.sqrt(n.thrustN / n.dragKgPerM); // as carSpecOf has it
  };

  it('moves while its owner steers it from within its range', () => {
    const car = goodToys().car;
    expect(drawnSpeed(5, { x: car.x - 1, z: car.z })).toBe(5);
    expect(drawnSpeed(-3, { x: car.x - RANGE_M[ToyKind.CAR], z: car.z })).toBe(-3);
  });

  it('stands still when its owner is out of range, or holds no remote, or the plane’s', () => {
    const car = goodToys().car;
    expect(drawnSpeed(5, { x: car.x - RANGE_M[ToyKind.CAR] - 50, z: car.z })).toBe(0);
    expect(drawnSpeed(5, car, null)).toBe(0);
    expect(drawnSpeed(5, car, ToyKind.PLANE)).toBe(0);
  });

  it("goes no faster than a little past its build's top speed, either way", () => {
    const car = goodToys().car;
    expect(top()).toBeGreaterThan(5);
    expect(drawnSpeed(149, car)).toBeCloseTo(top() * 1.1);
    expect(drawnSpeed(-149, car)).toBeCloseTo(-top() * 1.1);
  });
});

describe("rc toys in a room: another player's plane fires its shots here", () => {
  // shows a plane `shots` have been fired from, every frame for `ms`
  function fly(remote: RemoteToys, clock: { now: number }, shots: number, ms: number) {
    const g = goodToys();
    for (let t = 0; t < ms; t += FRAME_MS) {
      clock.now += FRAME_MS;
      remote.show('p', { ...g, plane: { ...g.plane, y: 20, v: 15, motor: true, shots } }, g.car);
    }
  }

  it('fires as many as its player did, and none still owed after a count that went back, as after a reload', () => {
    const clock = { now: 0 },
      { remote, shotsSeen } = remoteToys(() => clock.now);
    fly(remote, clock, 0, 100);
    fly(remote, clock, 10, 1000);
    expect(shotsSeen).toHaveLength(10);
    fly(remote, clock, 20, FRAME_MS); // ten more owed; one fires
    const before = shotsSeen.length;
    fly(remote, clock, 3, 1000); // their tab reloaded: it counts from naught again
    expect(shotsSeen.length - before).toBeLessThanOrEqual(1);
    fly(remote, clock, 5, 1000); // and fires only what it fired since
    expect(shotsSeen.length - before).toBeLessThanOrEqual(3);
    expect(shotsSeen.length - before).toBeGreaterThanOrEqual(2);
  });

  it('lets your shots pass a plane just thrown, which its owner would take no hit on, as one on its wheels', () => {
    const clock = { now: 0 },
      { remote } = remoteToys(() => clock.now),
      g = goodToys(),
      show = (immune: boolean) => {
        clock.now += FRAME_MS;
        remote.show('p', { ...g, plane: { ...g.plane, y: 20, v: 15, motor: true, immune } }, g.car);
      },
      through = () => remote.planeHit({ x: g.plane.x, y: 20.08, z: -5 }, { x: g.plane.x, y: 20.08, z: 5 });
    show(true);
    expect(through()).toBeNull();
    show(false);
    expect(through()).toBe('p');
  });

  it('counts off, unfired, the shots of a plane further than SHOTS_SEEN_M from you', () => {
    const clock = { now: 0 },
      { remote, shotsSeen, you } = remoteToys(() => clock.now);
    you.x = SHOTS_SEEN_M + 10;
    fly(remote, clock, 0, 100);
    fly(remote, clock, 10, 1000);
    expect(shotsSeen).toHaveLength(0);
    you.x = 0; // come nearer: those are gone, and the next fire
    fly(remote, clock, 10, 1000);
    expect(shotsSeen).toHaveLength(0);
    fly(remote, clock, 12, 1000);
    expect(shotsSeen).toHaveLength(2);
  });
});

describe('rc toys in a room: what goes on the wire', () => {
  it('sends a build in the next BUILD_REPEATS snapshots after it changed and every BUILD_REFRESH_MS, and none between', () => {
    const sender = new BuildSender(),
      toys = goodToys(),
      has = (t: Toys) => [!!t.car.build, !!t.plane.build],
      frames = (from: number, n: number) =>
        Array.from({ length: n }, (_, i) => has(sender.toSend(toys, from + i * 66)));
    // the first: both, in as many snapshots in a row as a lost or late one needs
    expect(frames(0, BUILD_REPEATS)).toEqual(Array(BUILD_REPEATS).fill([true, true]));
    expect(frames(300, 2)).toEqual([
      [false, false],
      [false, false],
    ]);
    // a new car: only its build goes, and the same parts in a new object count as no change
    toys.car.build = { ...DEFAULT_BUILDS.RC_PLANE };
    toys.plane.build = { ...DEFAULT_BUILDS.RC_PLANE };
    expect(frames(500, BUILD_REPEATS + 1)).toEqual([...Array(BUILD_REPEATS).fill([true, false]), [false, false]]);
    expect(frames(BUILD_REFRESH_MS, BUILD_REPEATS + 1)).toEqual([
      ...Array(BUILD_REPEATS).fill([true, true]),
      [false, false],
    ]);
    sender.refresh(); // someone came in
    expect(frames(BUILD_REFRESH_MS + 500, BUILD_REPEATS + 1)).toEqual([
      ...Array(BUILD_REPEATS).fill([true, true]),
      [false, false],
    ]);
    expect(toys.car.build).toBeDefined(); // what it was given is left as it is
  });

  it('leaves a build out as undefined, which the wire drops and a receiver takes', () => {
    const sender = new BuildSender(),
      toys = goodToys();
    for (let i = 0; i < BUILD_REPEATS; i++) sender.toSend(toys, i);
    const out = sender.toSend(toys, BUILD_REPEATS);
    expect(out.car.build).toBeUndefined();
    expect(JSON.parse(JSON.stringify(out)).car).not.toHaveProperty('build');
  });

  it('leaves a plane’s wear, paint and paint’s ammo out while it has none, and the hits out while it landed none', () => {
    const toys = goodToys(),
      wire = (t: Toys) => JSON.parse(JSON.stringify(sentSnapshot({ ...blankSnapshot(), t: 0, toys: t }))).toys.plane;
    const clean = wire(toys);
    for (const key of ['wear', 'paint', 'paintAmmo', 'hitsOn', 'downedBy', 'immune'])
      expect(clean).not.toHaveProperty(key);
    expect(wire({ ...toys, plane: { ...toys.plane, immune: false } })).not.toHaveProperty('immune');
    expect(wire({ ...toys, plane: { ...toys.plane, immune: true } })).toMatchObject({ immune: true });
    const hit = wire({
      ...toys,
      plane: {
        ...toys.plane,
        wear: 0.4,
        paint: 0.5,
        paintAmmo: AmmoId.PANG,
        hitsOn: { b: { n: 3, ammo: AmmoId.PANG } },
      },
    });
    expect(hit).toMatchObject({
      wear: 0.4,
      paint: 0.5,
      paintAmmo: AmmoId.PANG,
      hitsOn: { b: { n: 3, ammo: AmmoId.PANG } },
    });
  });
});

describe('rc toys in a room: the stands hold', () => {
  it("moves this player's toys to another stand at most once every few seconds, however a peer claims theirs", () => {
    const hub = new LoopbackHub(),
      peer = hub.join('a'); // the first in, and so the room's host: 'a' keeps any stand it claims
    let now = 0;
    const { lab } = rcLab(),
      stands: number[] = [];
    const room: ToyRoom = {
      local: () => lab.toys,
      seat: n => {
        lab.stand = n;
        stands.push(n);
      },
      show: () => {},
      remove: () => {},
      ...NO_FIGHTS,
    };
    const session = new Session({ ...quietDeps(hub, 'm', () => now), toys: room });
    for (; now < 10_000; now += FRAME_MS) {
      // every frame, a claims the stand m has now
      peer.send({ snap: { ...blankSnapshot(), t: now, toys: { ...goodToys(), seat: lab.stand } } }, false);
      hub.advance(now);
      session.update();
    }
    expect(stands.length).toBeGreaterThan(0);
    expect(stands.length).toBeLessThanOrEqual(3); // at 0 s, then no more than once every 4 s
  });
});

describe('rc toys in a room: the stands hold for each peer', () => {
  it("moves this player's toys at once when a second peer claims the new stand, though the first just moved them", () => {
    const hub = new LoopbackHub(),
      host = hub.join('a'), // the host: keeps any stand it claims
      guest = hub.join('b'); // a lower id than 'm': keeps a stand from m too
    let now = 0;
    const { lab } = rcLab(),
      stands: number[] = [];
    const room: ToyRoom = {
      local: () => lab.toys,
      seat: n => {
        lab.stand = n;
        stands.push(n);
      },
      show: () => {},
      remove: () => {},
      ...NO_FIGHTS,
    };
    const session = new Session({ ...quietDeps(hub, 'm', () => now), toys: room });
    let aSeat = 0,
      bSeat = 5; // b starts far off
    const run = (ms: number) => {
      for (const end = now + ms; now < end; now += FRAME_MS) {
        host.send({ snap: { ...blankSnapshot(), t: now, toys: { ...goodToys(), seat: aSeat } } }, false);
        guest.send({ snap: { ...blankSnapshot(), t: now, toys: { ...goodToys(), seat: bSeat } } }, false);
        hub.advance(now);
        session.update();
      }
    };
    run(500); // a holds stand 0, m's: m moves to the lowest stand nobody holds
    expect(stands).toEqual([1]);
    bSeat = 1; // b claims it within a second
    run(500);
    expect(stands).toEqual([1, 2]);
    aSeat = 2; // a, which moved m less than SEAT_HOLD_MS ago, claims that one too: m waits
    run(1500);
    expect(stands).toEqual([1, 2]);
    run(3000); // then moves
    expect(stands.length).toBe(3);
    expect(stands[2]).not.toBe(2);
  });
});

describe('rc toys in a room: two players over the loopback connector', () => {
  it('gives each player a stand of their own, and shows each the toys the other flies and drives', () => {
    const hub = new LoopbackHub({ lagMs: 40, jitterMs: 30, loss: 0.1 });
    let now = 0;
    const a = player(hub, 'a', () => now),
      b = player(hub, 'b', () => now);
    let bHere = true;
    const run = (ms: number, move: () => void = () => {}) => {
      for (const end = now + ms; now < end; ) {
        now += FRAME_MS;
        move();
        hub.advance(now);
        a.session.update();
        if (bHere) b.session.update();
      }
    };
    run(1000);
    // both came in on stand 0; one keeps it, the other moved, and its toys with it
    expect([a.lab.stand, b.lab.stand].sort()).toEqual([0, 1]);
    const mover = a.lab.stand === 1 ? a : b,
      at = standFor(STAND, EAST, 1);
    expect(mover.lab.car.x).toBeCloseTo(at.x);
    expect(mover.lab.car.z).toBeCloseTo(at.z);
    // each sees the other's car and plane, standing where the other's are
    expect(a.others).toHaveLength(1);
    expect(a.planes).toHaveLength(1);
    expect(a.others[0].x).toBeCloseTo(b.lab.car.x, 1);
    expect(a.others[0].z).toBeCloseTo(b.lab.car.z, 1);

    // a throws the plane and flies it; b drives the car off
    a.lab.take(ToyKind.PLANE);
    b.lab.take(ToyKind.CAR);
    run(3000, () => {
      a.lab.remember();
      a.lab.step(FRAME_MS / 1000, 0.2, 0, false); // a gentle climb
      b.lab.remember();
      b.lab.step(FRAME_MS / 1000, 1, 0, false);
    });
    expect(a.lab.plane.onGround).toBe(false);
    expect(a.lab.toys.remote).toBe(ToyKind.PLANE);
    // b draws a's plane in the air, a little behind where a has it (drawn in the past), with its motor running
    const seen = b.planes[0];
    expect(seen.y).toBeGreaterThan(1);
    expect(Math.hypot(seen.x - a.lab.plane.x, seen.z - a.lab.plane.z)).toBeLessThan(5);
    expect(seen.spin).toBe(1);
    // a fires its guns for a second: b fires as many from where it draws a's plane, ahead of it and as fast
    a.lab.remember();
    a.trigger.held = true;
    run(1000, () => {
      a.lab.remember();
      a.lab.step(FRAME_MS / 1000, 0, 0, false);
    });
    a.trigger.held = false;
    run(1000, () => {
      a.lab.remember();
      a.lab.step(FRAME_MS / 1000, 0, 0, false);
    });
    const fired = a.lab.toys.plane.shots;
    expect(fired).toBeGreaterThan(10);
    expect(b.shotsSeen).toHaveLength(fired);
    // each the colour it is on a's screen, from a's stand and its number: b's own stream isn't rolled for them
    expect(b.shotsSeen.map(s => s.seed)).toEqual(a.seeds);
    const first = b.shotsSeen[0];
    expect(Math.hypot(first.vx, first.vy, first.vz)).toBeGreaterThan(45);
    expect(a.shotsSeen).toHaveLength(0); // b fired none
    // and a draws b's car where b drove it
    expect(Math.hypot(a.others[0].x - b.lab.car.x, a.others[0].z - b.lab.car.z)).toBeLessThan(3);
    expect(a.others[0].x).toBeGreaterThan(10);

    // b leaves: a's room takes b's toys away, once the snapshots still on their way have come and gone quiet too
    b.session.leave();
    bHere = false;
    run(SILENT_MS + 500);
    expect(a.others).toHaveLength(0);
    expect(a.planes).toHaveLength(0);
  });
});

describe('rc toys in a room: a build tried in the build mode', () => {
  it('reaches the other player at once, who draws the toy with its numbers', () => {
    const hub = new LoopbackHub({ lagMs: 40, jitterMs: 30 });
    let now = 0;
    const a = player(hub, 'a', () => now),
      b = player(hub, 'b', () => now),
      run = (ms: number) => {
        for (const end = now + ms; now < end; ) {
          now += FRAME_MS;
          hub.advance(now);
          a.session.update();
          b.session.update();
        }
      };
    run(3000);
    // whichever moved, b tries the fan buggy on its car and the glider on its plane, at its own stand
    const buildAt = (kind: ToyKind, i: number) => {
      const toy = kind === ToyKind.CAR ? b.lab.car : b.lab.plane;
      b.you.x = toy.x - 1;
      b.you.z = toy.z;
      expect(b.lab.openWorkshop()).toBe(true);
      expect(b.lab.building).toBe(kind);
      b.lab.workshop.pick(i);
      b.lab.workshop.close();
      expect(b.lab.workshop.tryOn()).not.toBeNull();
      b.lab.step(DT, 0, 0, false);
    };
    buildAt(ToyKind.CAR, 1); // the fan buggy
    buildAt(ToyKind.PLANE, 3); // the glider
    expect(b.lab.buildOf(ToyKind.CAR)).toEqual(VARIANT_BUILDS.FAN_BUGGY.build);
    expect(b.lab.buildOf(ToyKind.PLANE)).toEqual(VARIANT_BUILDS.GLIDER.build);
    // well before the next refresh: a change goes with the next snapshot
    run(300);
    const [seen] = a.remote.report,
      fan = buildToy(VARIANT_BUILDS.FAN_BUGGY.build).numbers;
    if (!fan) throw new Error('the fan buggy is built');
    expect(seen.seat).toBe(b.lab.stand);
    expect(seen.carBuild).toEqual(VARIANT_BUILDS.FAN_BUGGY.build);
    expect(seen.planeBuild).toEqual(VARIANT_BUILDS.GLIDER.build);
    // the test hook's copy: changing it changes nothing the session keeps
    (seen.carBuild as Record<string, string>)[ToySlot.CHASSIS] = 'nothing';
    expect(a.remote.report[0].carBuild).toEqual(VARIANT_BUILDS.FAN_BUGGY.build);
    // a's copy of b's car has the fan buggy's top speed, as b's own has
    expect(a.others[0].T.max).toBeCloseTo(carSpecOf(specFor('rc'), fan).max);
    expect(a.others[0].T.max).toBeCloseTo(b.lab.car.T.max);
    expect(a.others[0].T.max).toBeLessThan(carSpecOf(specFor('rc'), buildToy(DEFAULT_BUILDS.RC_CAR).numbers!).max);
  });
});

describe('rc toys in a room: a player who comes in later', () => {
  it("sees the others' toys within BUILD_REFRESH_MS, though most snapshots carry no build", () => {
    const hub = new LoopbackHub({ lagMs: 40, jitterMs: 30, loss: 0.1 });
    let now = 0;
    const a = player(hub, 'a', () => now),
      b = player(hub, 'b', () => now),
      run = (ms: number, all: { session: Session }[]) => {
        for (const end = now + ms; now < end; ) {
          now += FRAME_MS;
          hub.advance(now);
          for (const p of all) p.session.update();
        }
      };
    run(3000, [a, b]);
    // c comes in: c counts what a sends
    const c = player(hub, 'c', () => now),
      heard = c.transport.receive,
      count = { snaps: 0, builds: 0 };
    c.transport.receive = (from, data) => {
      const toys = (data as { snap?: { toys?: Toys } }).snap?.toys;
      if (from === 'a' && toys) {
        count.snaps++;
        if (toys.car.build) count.builds++;
      }
      heard(from, data);
    };
    run(BUILD_REFRESH_MS, [a, b, c]);
    expect(c.others).toHaveLength(2);
    expect(c.planes).toHaveLength(2);
    run(4000, [a, b, c]);
    expect(count.builds).toBeGreaterThan(0);
    expect(count.builds).toBeLessThan(count.snaps / 5);
  });
});

describe('rc toys in a room: drawn between two snapshots', () => {
  it('moves a toy smoothly between two snapshots, and puts one back at its stand without sliding it there', () => {
    const buffer = new SnapshotBuffer(),
      out = blankSnapshot(),
      first = goodToys(),
      flying = { ...first.plane, x: 20, y: 10 },
      later = { ...first.plane, x: 21, y: 11 },
      home = goodToys().plane;
    buffer.push(sentSnapshot({ ...blankSnapshot(), t: 0, toys: { ...first, plane: flying } }));
    buffer.push(sentSnapshot({ ...blankSnapshot(), t: 100, toys: { ...first, plane: later } }));
    buffer.push(sentSnapshot({ ...blankSnapshot(), t: 200, toys: { ...first, plane: home } }));
    buffer.sample(50, out);
    expect(out.toys?.plane.x).toBeCloseTo(20.5);
    expect(out.toys?.plane.y).toBeCloseTo(10.5);
    buffer.sample(150, out);
    expect(out.toys?.plane.x).toBe(21); // not halfway home across the field
  });

  it('sends no toys field at all without toys', () => {
    expect('toys' in sentSnapshot(blankSnapshot())).toBe(false);
  });
});

describe('rc toys in a room: a dogfight over the loopback connector', () => {
  const GRAVITY_MS2 = 9.8,
    BEHIND_M = 10;

  /**
   * Two players, a and b, each throwing their plane, a's loaded with `ammo`, in a room that `rules` sets (by a, its
   * host). Then a flies BEHIND_M behind b and fires: each of a's shots flies as the weapons' do, and a tells b of the
   * ones that pass b's plane as a draws it, as the game does (pickadoll.ts, main.ts).
   */
  function dogfight(ammo: AmmoId, hitsDamage = true) {
    const hub = new LoopbackHub({ lagMs: 40, jitterMs: 20, loss: 0.05 });
    let now = 0;
    const a = player(hub, 'a', () => now),
      b = player(hub, 'b', () => now);
    const inAir: (GunShot & { ammo: AmmoId })[] = [];
    let downedAt: number | null = null;
    const frame = () => {
      now += FRAME_MS;
      hub.advance(now);
      a.session.update();
      b.session.update();
    };
    const run = (ms: number, move: () => void) => {
      for (const end = now + ms; now < end; ) {
        move();
        frame();
      }
    };
    for (let t = 0; t < 1000; t += FRAME_MS) frame(); // they meet: a, the first in, hosts
    expect(a.session.hosting).toBe(true);
    // what each sends from here on besides its snapshots: the fight rides those, so nothing
    const extra = { a: 0, b: 0 };
    for (const [who, p] of [
      ['a', a],
      ['b', b],
    ] as const) {
      const send = p.transport.send.bind(p.transport);
      p.transport.send = (data, reliable) => {
        if (reliable || !(data as { snap?: unknown }).snap) extra[who]++;
        send(data, reliable);
      };
    }
    if (!hitsDamage) a.session.setRules({ toyHits: ToyHits.PAINT });
    expect(a.lab.applyBuild(ToyKind.PLANE, { ...DEFAULT_BUILDS.RC_PLANE, ammo })).toBe(true);
    a.lab.take(ToyKind.PLANE);
    b.lab.take(ToyKind.PLANE);
    // each climbs out of the throw, b well up, and then flies on with the keys let go, levelling itself
    const fly = (who: typeof a, climb = 0.15) => {
      who.lab.remember();
      who.lab.step(FRAME_MS / 1000, climb, 0, false);
    };
    run(3000, () => {
      fly(a);
      fly(b, 0.5);
    });
    expect(b.lab.plane.y).toBeGreaterThan(10);
    // a's shots in the air, stepped as the weapons' own; one through b's plane as a draws it is a hit
    const shoot = () => {
      a.fired.length = 0;
      const p = b.lab.plane,
        flat = Math.cos(p.pitch) * BEHIND_M; // behind along its nose, climbing or diving
      Object.assign(a.lab.plane, {
        x: p.x - Math.sin(p.h) * flat,
        y: p.y - Math.sin(p.pitch) * BEHIND_M,
        z: p.z + Math.cos(p.h) * flat,
        h: p.h,
        pitch: p.pitch,
        roll: 0,
        v: p.v,
      });
      fly(b, 0);
      fly(a);
      inAir.push(...a.fired);
      const dt = FRAME_MS / 1000;
      for (let i = inAir.length - 1; i >= 0; i--) {
        const s = inAir[i],
          from = { x: s.x, y: s.y, z: s.z };
        s.vy -= GRAVITY_MS2 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        const id = a.remote.planeHit(from, s);
        if (id) a.session.toyHit(id, s.ammo);
        if (id || s.y < 0) inAir.splice(i, 1);
      }
      if (downedAt === null && b.lab.plane.downed) downedAt = now;
    };
    return { a, b, run, shoot, extra, now: () => now, downedAt: () => downedAt };
  }

  it("shoots b's plane down with a's pang in a few seconds of steady hits, and both are told", () => {
    const { a, b, run, shoot, extra, now, downedAt } = dogfight(AmmoId.PANG);
    const from = now();
    a.trigger.held = true;
    run(6000, shoot);
    const tookS = (downedAt()! - from) / 1000; // 3.6 s here: 46 hits at a pair's 13 a second
    expect(downedAt()).not.toBeNull();
    expect(tookS).toBeGreaterThanOrEqual(3);
    expect(tookS).toBeLessThanOrEqual(5);
    expect(b.toasts.filter(t => /^Pang! Your plane was shot down by player \d\.$/.test(t))).toHaveLength(1);
    run(1000, () => {}); // the down reaches a with b's next snapshots, and a draws it a moment later
    expect(a.toasts.filter(t => /^Pang! You shot down player \d's plane\.$/.test(t))).toHaveLength(1); // once a down
    expect(extra).toEqual({ a: 0, b: 0 }); // one message a tick each: the snapshot
    // and a draws b's plane shot down: worn through, painted in soot, its propeller standing still
    expect(b.lab.toys.plane.wear).toBe(1);
    expect(b.lab.toys.plane.paintAmmo).toBe(AmmoId.PANG);
    expect(a.planes[0].spin).toBe(0);
  });

  it('spirals the plane shot down to the ground, where it breaks, and has it back at its stand mended', () => {
    const { a, b, run, shoot, downedAt } = dogfight(AmmoId.PANG);
    a.trigger.held = true;
    run(6000, () => {
      if (downedAt() === null) shoot();
      else
        run(FRAME_MS, () => {
          b.lab.remember();
          b.lab.step(FRAME_MS / 1000, 0, 0, false);
        });
    });
    expect(downedAt()).not.toBeNull();
    a.trigger.held = false;
    let broke = false;
    run(9000, () => {
      b.lab.remember();
      b.lab.step(FRAME_MS / 1000, 1, -1, false); // its owner pulls up and out with all they have: it spirals on
      if (b.lab.planeBroken) broke = true;
      if (!broke) expect(Math.abs(b.lab.plane.roll)).toBeLessThan(1);
    });
    expect(broke).toBe(true);
    expect(b.lab.report.breaks).toBe(1);
    expect(b.lab.planeBroken).toBe(false); // back at the stand
    expect(b.lab.plane.onGround).toBe(true);
    expect([b.lab.plane.wear, b.lab.plane.downed]).toEqual([0, false]);
  });

  it('only paints b’s plane with gegga, however long a fires', () => {
    const { a, b, run, shoot, downedAt } = dogfight(AmmoId.GEGGA);
    a.trigger.held = true;
    run(5000, shoot);
    expect(downedAt()).toBeNull();
    expect(b.lab.plane.wear).toBe(0);
    expect(b.lab.plane.paint).toBeGreaterThan(0.5);
    expect(b.lab.plane.paintAmmo).toBe(AmmoId.GEGGA);
  });

  it('only paints with pang too, in a room whose host has hits only paint', () => {
    const { a, b, run, shoot, downedAt } = dogfight(AmmoId.PANG, false);
    expect(b.session.rules.toyHits).toBe(ToyHits.PAINT); // the host's word reached the guest
    a.trigger.held = true;
    run(5000, shoot);
    expect(downedAt()).toBeNull();
    expect(b.lab.plane.wear).toBe(0);
    expect(b.lab.plane.paint).toBeGreaterThan(0.5);
  });
});

describe('rc toys in a room: the room’s rules', () => {
  function room(...ids: string[]) {
    const hub = new LoopbackHub({ lagMs: 40, jitterMs: 20, loss: 0.05 });
    let now = 0;
    const players = new Map(ids.map(id => [id, player(hub, id, () => now)]));
    const run = (ms: number) => {
      for (const end = now + ms; now < end; ) {
        now += FRAME_MS;
        hub.advance(now);
        for (const p of players.values()) p.session.update();
      }
    };
    return {
      hub,
      players,
      run,
      now: () => now,
      join: (id: string) =>
        players.set(
          id,
          player(hub, id, () => now),
        ),
    };
  }

  it('reaches a guest with the next snapshots when the host changes them, and one who comes later with the welcome', () => {
    const { players, run, join } = room('a', 'b'),
      a = players.get('a')!;
    run(1000);
    expect(a.session.setRules({ toyHits: ToyHits.PAINT })).toBe(true);
    expect(players.get('b')!.session.setRules({ toyHits: ToyHits.DAMAGE })).toBe(false); // a guest's are refused
    run(500);
    expect(players.get('b')!.session.rules.toyHits).toBe(ToyHits.PAINT);
    join('c');
    run(1500);
    expect(players.get('c')!.session.rules.toyHits).toBe(ToyHits.PAINT);
  });

  it('reaches a guest who lost every snapshot that repeated a change, with a later one', () => {
    const { players, run } = room('a', 'b'),
      a = players.get('a')!,
      b = players.get('b')!;
    run(1000);
    let lose = true;
    const send = a.transport.send.bind(a.transport);
    a.transport.send = (data, reliable) => {
      if (lose && !reliable && (data as { rules?: unknown }).rules) return; // the fast channel lost it
      send(data, reliable);
    };
    a.session.setRules({ toyHits: ToyHits.PAINT });
    run(500);
    expect(b.session.rules.toyHits).toBe(ToyHits.DAMAGE); // every repeat lost
    lose = false;
    run(1500);
    expect(b.session.rules.toyHits).toBe(ToyHits.PAINT);
  });

  it('sends no rules in a room without the toys, in the welcome or the snapshots', () => {
    const hub = new LoopbackHub();
    let now = 0;
    const a = quietDeps(hub, 'a', () => now),
      b = quietDeps(hub, 'b', () => now);
    let rulesSent = 0;
    const send = a.transport.send.bind(a.transport);
    a.transport.send = (data, reliable) => {
      if ((data as { rules?: unknown }).rules) rulesSent++;
      send(data, reliable);
    };
    const host = new Session(a),
      guest = new Session(b);
    for (; now < 3000; now += FRAME_MS) {
      hub.advance(now);
      host.update();
      guest.update();
    }
    expect(host.hosting).toBe(true);
    expect(rulesSent).toBe(0);
  });

  it('keeps the host’s rules for the guest who plays on alone when the host leaves', () => {
    const { players, run } = room('a', 'b'),
      a = players.get('a')!,
      b = players.get('b')!;
    run(1000);
    a.session.setRules({ toyHits: ToyHits.PAINT });
    run(500);
    a.session.leave();
    players.delete('a');
    run(5000);
    expect(b.session.hosting).toBe(true);
    expect(b.session.rules.toyHits).toBe(ToyHits.PAINT);
  });
});

describe('rc toys in a room: the host’s rules arrive out of order', () => {
  it('keeps the rules of the newest snapshot, whatever comes late, and a welcome only before any', () => {
    const hub = new LoopbackHub();
    let now = 0;
    const host = hub.join('a'), // the first in: the host
      m = player(hub, 'm', () => now);
    const send = (msg: object) => {
      host.send({ ...msg }, false);
      now += FRAME_MS;
      hub.advance(now);
      m.session.update();
    };
    const snap = (t: number) => ({ ...blankSnapshot(), t });
    send({ snap: snap(0) });
    expect(m.session.hosting).toBe(false);
    send({ snap: snap(200), rules: { toyHits: ToyHits.PAINT } });
    send({ snap: snap(100), rules: { toyHits: ToyHits.DAMAGE } }); // sent earlier, came late
    expect(m.session.rules.toyHits).toBe(ToyHits.PAINT);
    send({ rules: { toyHits: ToyHits.DAMAGE } }); // a welcome after a snapshot's rules: older
    expect(m.session.rules.toyHits).toBe(ToyHits.PAINT);
    send({ snap: snap(300), rules: { toyHits: ToyHits.DAMAGE } });
    expect(m.session.rules.toyHits).toBe(ToyHits.DAMAGE);
  });
});

describe("rc toys in a room: what a snapshot may say of a player's helicopter", () => {
  it('takes a whole helicopter, and toys from a tab before the helicopter travelled, with none', () => {
    expect(takes({ ...goodToys(), heli: goodHeli() })).toBe(true);
    expect(takes(goodToys())).toBe(true);
    expect(takes({ ...goodToys(), heli: { ...goodHeli(), build: undefined } })).toBe(true); // sent without its build
  });

  it('drops a snapshot whose helicopter is not whole and in range', () => {
    const g = goodToys(),
      h = goodHeli();
    for (const bad of [
      { ...h, x: 1e6 },
      { ...h, y: 1e4 },
      { ...h, y: null }, // what NaN becomes on the wire
      { ...h, pitch: 100 },
      { ...h, aim: 2 }, // past straight up
      { ...h, aim: '0' },
      { ...h, rotor: 1.5 },
      { ...h, broken: 'no' },
      { ...h, shots: -1 },
      { ...h, shots: 2.5 },
      { ...h, missiles: 'many' },
      { ...h, home: 1 },
      { ...h, build: 'heli' },
      'heli',
    ])
      expect(takes({ ...g, heli: bad }), JSON.stringify(bad)).toBe(false);
  });

  it('sends its build in the next BUILD_REPEATS snapshots, then none, and the receiver keeps the one it heard', () => {
    const sender = new BuildSender(),
      toys = { ...goodToys(), heli: goodHeli() };
    const sent = Array.from({ length: BUILD_REPEATS + 2 }, (_, i) => !!sender.toSend(toys, i * 66).heli?.build);
    expect(sent).toEqual([...Array(BUILD_REPEATS).fill(true), false, false]);
    toys.heli = { ...toys.heli, build: { ...VARIANT_BUILDS.ROCKET_HELI.build } }; // a new build goes at once
    expect(sender.toSend(toys, 400).heli?.build).toEqual(VARIANT_BUILDS.ROCKET_HELI.build);

    // the receiver: the build in the first snapshot, kept through the next ones, which carry none
    const hub = new LoopbackHub(),
      peer = hub.join('peer'),
      builds: (ToyBuild | undefined)[] = [];
    const room: ToyRoom = {
      local: () => null,
      seat: () => {},
      show: (_id, t) => void builds.push(t.heli?.build),
      remove: () => {},
      ...NO_FIGHTS,
    };
    const session = new Session({ ...quietDeps(hub, 'me', () => 1000), toys: room });
    const send = (t: number, heli: ToyHeliState) => {
      peer.send({ snap: sentSnapshot({ ...blankSnapshot(), t, toys: { ...goodToys(), heli } }) }, false);
      hub.advance(t);
      session.update();
    };
    send(1, goodHeli());
    send(2, { ...goodHeli(), build: undefined });
    send(3, JSON.parse(JSON.stringify({ ...goodHeli(), build: undefined })));
    expect(builds.length).toBeGreaterThan(0);
    for (const b of builds) expect(b).toEqual(DEFAULT_BUILDS.RC_HELI);
  });

  it('goes on the wire rounded, and a snapshot without one carries none', () => {
    const wire = (t: Toys) => JSON.parse(JSON.stringify(sentSnapshot({ ...blankSnapshot(), t: 0, toys: t }))).toys;
    const heli = wire({ ...goodToys(), heli: { ...goodHeli(), y: 1.23456, aim: -0.12345, rotor: 0.756 } }).heli;
    expect(heli).toMatchObject({ y: 1.23, aim: -0.123, rotor: 0.76, shots: 0, missiles: 0, home: false });
    expect(wire(goodToys())).not.toHaveProperty('heli');
  });

  it('is drawn between two snapshots, its aim too, and put back at its stand without sliding there', () => {
    const buffer = new SnapshotBuffer(),
      out = blankSnapshot(),
      g = goodToys(),
      at = (heli: Partial<ToyHeliState>) => ({ ...g, heli: { ...goodHeli(), ...heli } });
    buffer.push(sentSnapshot({ ...blankSnapshot(), t: 0, toys: at({ x: 20, y: 10, aim: 0 }) }));
    buffer.push(sentSnapshot({ ...blankSnapshot(), t: 100, toys: at({ x: 21, y: 11, aim: -0.4 }) }));
    buffer.push(sentSnapshot({ ...blankSnapshot(), t: 200, toys: at({}) }));
    buffer.sample(50, out);
    expect(out.toys?.heli?.x).toBeCloseTo(20.5);
    expect(out.toys?.heli?.y).toBeCloseTo(10.5);
    expect(out.toys?.heli?.aim).toBeCloseTo(-0.2);
    buffer.sample(150, out);
    expect(out.toys?.heli?.x).toBe(21); // not halfway home across the field
    // and from a tab before the helicopter travelled, the buffer's copy has none
    buffer.push(sentSnapshot({ ...blankSnapshot(), t: 300, toys: g }));
    buffer.sample(300, out);
    expect(out.toys?.heli).toBeUndefined();
  });
});

describe("rc toys in a room: another player's helicopter is drawn and fires here", () => {
  // shows a helicopter as `heli` has it (in the air by default), every frame for `ms`
  function hover(remote: RemoteToys, clock: { now: number }, heli: Partial<ToyHeliState>, ms: number) {
    const g = goodToys();
    for (let t = 0; t < ms; t += FRAME_MS) {
      clock.now += FRAME_MS;
      remote.show('p', { ...g, heli: { ...goodHeli(), y: 10, rotor: 0.75, ...heli } }, g.car);
    }
  }

  it('draws it where it is sent, lying broken when it is, and takes it away with its player', () => {
    const clock = { now: 0 },
      { remote, helis } = remoteToys(() => clock.now);
    hover(remote, clock, { x: 5 }, 100);
    expect(helis).toHaveLength(1);
    expect(helis[0]).toMatchObject({ x: 5, y: 10, spin: 0.75, broken: false });
    hover(remote, clock, { y: 0, rotor: 0, broken: true }, 100);
    expect(helis[0].broken).toBe(true);
    expect(remote.report[0]).toMatchObject({ heli: true, heliBuild: DEFAULT_BUILDS.RC_HELI });
    remote.remove('p');
    expect(helis).toHaveLength(0);
  });

  it('hides it, and makes no new one, while snapshots flip between one with it and one without', () => {
    const clock = { now: 0 },
      { remote, helis, made } = remoteToys(() => clock.now),
      g = goodToys();
    for (let i = 0; i < 30; i++) {
      clock.now += 1000 / 15;
      remote.show('p', i % 2 ? g : { ...g, heli: { ...goodHeli(), y: 10 } }, g.car);
      expect(helis[0].hidden).toBe(i % 2 === 1);
    }
    expect(made.helis).toBe(1);
  });

  // the speed east that a shot of a helicopter carries, fired as it shows at x 0 and then, `ms` later, at `x`
  function carriedAfter(x: number, ms: number) {
    const clock = { now: 0 },
      seen = (moving: boolean) => {
        const { remote, shotsSeen } = remoteToys(() => clock.now),
          g = goodToys();
        remote.show('p', { ...g, heli: { ...goodHeli(), x: moving ? 0 : x, y: 10, shots: 0 } }, g.car);
        clock.now += ms;
        remote.show('p', { ...g, heli: { ...goodHeli(), x, y: 10, shots: 1 } }, g.car);
        return shotsSeen[0].vx;
      };
    return seen(true) - seen(false);
  }

  it('gives its shots the speed it moved at over the real time between two shows, after a stall too', () => {
    // 4 m in half a second: 8 m/s, though a frame's time is capped at a tenth of a second
    expect(carriedAfter(4, 500)).toBeCloseTo(8, 1);
  });

  it('gives its shots no more speed than its build flies, however far it moved in a moment', () => {
    const n = buildToy(DEFAULT_BUILDS.RC_HELI).numbers;
    if (!n) throw new Error('the default helicopter adds up');
    const top = heliTopMs(heliSpecOf(n));
    const carried = carriedAfter(9, 100); // 90 m/s, as drawn
    expect(carried).toBeGreaterThan(top);
    expect(carried).toBeLessThan(top * 1.2); // a little over its top speed, for a dive
  });

  it('draws none from a tab before the helicopter travelled, nor one whose build is not a helicopter', () => {
    const clock = { now: 0 },
      { remote, helis } = remoteToys(() => clock.now),
      g = goodToys();
    remote.show('p', g, g.car);
    expect(helis).toHaveLength(0);
    hover(remote, clock, { build: DEFAULT_BUILDS.RC_PLANE }, 100);
    expect(helis).toHaveLength(0);
  });

  it('fires as many shots as its player did, each the colour it is there, and none for a count that went back', () => {
    const clock = { now: 0 },
      { remote, shotsSeen } = remoteToys(() => clock.now);
    hover(remote, clock, { shots: 4 }, 100); // the first count heard: none owed
    hover(remote, clock, { shots: 10 }, 1000);
    expect(shotsSeen.map(s => s.seed)).toEqual([4, 5, 6, 7, 8, 9].map(n => toyShotSeed(0, n, ShotStream.HELI_GUNS)));
    expect(shotsSeen.every(s => !s.missile)).toBe(true);
    hover(remote, clock, { shots: 3 }, 1000); // their tab reloaded
    expect(shotsSeen).toHaveLength(6);
  });

  it('fires none of what it owes once it lies broken', () => {
    const clock = { now: 0 },
      { remote, shotsSeen } = remoteToys(() => clock.now);
    hover(remote, clock, { shots: 0, missiles: 0 }, 100);
    hover(remote, clock, { shots: 10, missiles: 2, broken: true }, 1000);
    expect(shotsSeen).toHaveLength(0);
  });

  it('fires its shots along its guns, tilted by its aim and carrying its speed', () => {
    const clock = { now: 0 },
      { remote, shotsSeen } = remoteToys(() => clock.now),
      g = goodToys();
    // flying east at 6 m/s, its guns tilted down
    for (let t = 0; t < 500; t += FRAME_MS) {
      clock.now += FRAME_MS;
      const shots = t < 200 ? 0 : 1;
      remote.show('p', { ...g, heli: { ...goodHeli(), x: (6 * t) / 1000, y: 10, aim: -0.5, shots } }, g.car);
    }
    expect(shotsSeen).toHaveLength(1);
    const [shot] = shotsSeen;
    expect(shot.vy).toBeLessThan(0); // down, as its guns tilt
    expect(shot.vx).toBeGreaterThan(0); // east, ahead of it
    // the same tilt, standing still: its shot is slower east by the helicopter's speed
    const still = remoteToys(() => clock.now);
    for (let t = 0; t < 500; t += FRAME_MS) {
      clock.now += FRAME_MS;
      still.remote.show('p', { ...g, heli: { ...goodHeli(), y: 10, aim: -0.5, shots: t < 200 ? 0 : 1 } }, g.car);
    }
    expect(shot.vx - still.shotsSeen[0].vx).toBeCloseTo(6, 0);
  });

  it('fires its missiles of the kind its player picked, from that kind of pod, each the colour it is there', () => {
    const clock = { now: 0 },
      { remote, shotsSeen } = remoteToys(() => clock.now);
    hover(remote, clock, { missiles: 0 }, 100);
    hover(remote, clock, { missiles: 1, home: false }, 2000);
    hover(remote, clock, { missiles: 2, home: true }, 2000);
    expect(shotsSeen.map(s => [s.missile, s.homing])).toEqual([
      [true, false],
      [true, true],
    ]);
    expect(shotsSeen.map(s => s.seed)).toEqual([0, 1].map(n => toyShotSeed(0, n, ShotStream.HELI_MISSILES)));
    // the straight rocket from the left pylon and the homing one from the right: facing east, left is north (−z)
    expect(shotsSeen[0].z).toBeLessThan(goodHeli().z);
    expect(shotsSeen[1].z).toBeGreaterThan(goodHeli().z);
  });

  it('fires a run of missiles from its pods of one kind in turn, as its player did, at their pace', () => {
    const clock = { now: 0 },
      { remote, shotsSeen } = remoteToys(() => clock.now),
      build = VARIANT_BUILDS.ROCKET_HELI.build,
      { launchers } = buildToy(build).numbers ?? { launchers: [] };
    hover(remote, clock, { build, missiles: 5 }, 100);
    hover(remote, clock, { build, missiles: 7 }, 300);
    expect(shotsSeen).toHaveLength(1); // the second waits for the pod's half second
    hover(remote, clock, { build, missiles: 7 }, 1000);
    // missile 5 from the second pod, 6 from the first, as its player's pickLauncher had them
    const pose = { x: goodHeli().x, y: 10, z: goodHeli().z, h: EAST, pitch: 0, roll: 0 },
      from = (slot: ToySlot) =>
        missileShot(
          pose,
          { x: 0, y: 0, z: 0 },
          launchers.find(l => l.slot === slot) ?? launchers[0],
          { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
          HELI_GUNS,
        );
    expect(shotsSeen.map(s => s.z)).toEqual([from(ToySlot.RIGHT_PYLON)?.z, from(ToySlot.LEFT_PYLON)?.z]);
  });

  it('counts off, unfired, the shots and missiles of a helicopter further than SHOTS_SEEN_M from you', () => {
    const clock = { now: 0 },
      { remote, shotsSeen, you } = remoteToys(() => clock.now);
    you.x = SHOTS_SEEN_M + 10;
    hover(remote, clock, {}, 100);
    hover(remote, clock, { shots: 6, missiles: 2 }, 2000);
    expect(shotsSeen).toHaveLength(0);
  });

  it('rolls other colours for the helicopter than for the plane, from the same stand and number', () => {
    const seeds = new Set<number>();
    for (const stream of Object.values(ShotStream))
      for (let seat = 0; seat < 4; seat++) for (let n = 0; n < 50; n++) seeds.add(toyShotSeed(seat, n, stream));
    expect(seeds.size).toBe(Object.values(ShotStream).length * 4 * 50);
    expect(toyShotSeed(2, 7)).toBe(toyShotSeed(2, 7, ShotStream.PLANE_GUNS)); // the plane's as they were
  });
});

describe("rc toys in a room: a player's helicopter over the loopback connector", () => {
  it('shows the other player the helicopter flying, with its shots and missiles the colours they are there', () => {
    const hub = new LoopbackHub({ lagMs: 40, jitterMs: 30 });
    let now = 0;
    const a = player(hub, 'a', () => now),
      b = player(hub, 'b', () => now);
    const run = (ms: number, lift: boolean) => {
      for (const end = now + ms; now < end; ) {
        now += FRAME_MS;
        a.lab.remember();
        a.lab.step(FRAME_MS / 1000, 0, 0, lift); // the brake is the collective up
        hub.advance(now);
        a.session.update();
        b.session.update();
      }
    };
    run(1000, false);
    expect(b.helis).toHaveLength(1);
    a.lab.take(ToyKind.HELI);
    run(2000, true);
    expect(a.lab.heli.onGround).toBe(false);
    const seen = b.helis[0];
    expect(seen.y).toBeGreaterThan(1);
    expect(Math.hypot(seen.x - a.lab.heli.x, seen.z - a.lab.heli.z)).toBeLessThan(2);
    expect(seen.spin).toBeGreaterThan(0.5);
    // a fires its guns and a missile, then lets go: b fires as many, each the colour it is on a's screen
    a.trigger.held = a.trigger.missile = true;
    run(300, false);
    a.trigger.held = a.trigger.missile = false;
    run(1500, false);
    const heli = a.lab.toys.heli;
    expect(heli?.shots).toBeGreaterThan(2);
    expect(heli?.missiles).toBeGreaterThan(0);
    expect(b.shotsSeen).toHaveLength(a.seeds.length);
    expect(b.shotsSeen.map(s => s.seed).sort()).toEqual([...a.seeds].sort());
    expect(b.shotsSeen.filter(s => s.missile)).toHaveLength(heli?.missiles ?? -1);
  });
});
