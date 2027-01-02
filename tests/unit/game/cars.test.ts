import { describe, expect, it } from 'vitest';
import {
  boundaryKeep,
  type Car,
  type CarForSale,
  CarMode,
  DRIVING,
  drivenByGame,
  Fleet,
  type FleetDeps,
  NO_FLAT,
  newCar,
  PARK_HALF_LENGTH_M,
  registerFlatTyreCommand,
  type TrafficCar,
  TURBO_AT,
  WHEEL,
} from '#game/cars';
import { Commands } from '#game/commands';
import { CRASH_COOL_S, DMG_MAX } from '#game/health';
import { WHEEL_NODES } from '#game/render/vehicle-registry';
import { AIRTIME } from '#game/sim/airtime';
import { PERSON_RADIUS_M } from '#game/sim/car-body';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { PERFORMANCE } from '#game/sim/parts/performance';
import { Keeper } from '#game/sim/riding';
import { UPGRADES } from '#game/sim/upgrades';
import { type CarType, Locomotion, specFor } from '#game/sim/vehicle-spec';
import { BOATING } from '#game/sim/water-drive';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind, OneWay, ROAD_WIDTH_M, RoadClass, type WorldData } from '#world/data';
import { Decks } from '#world/decks';
import { wrap } from '#world/math';
import { BoundaryIndex, BoundaryKind } from '#world/plot-boundaries';
import { RaceTrackIndex } from '#world/race-track';
import { makeRnd } from '#world/random';
import { nodeKey, RoadNetwork } from '#world/roads';
import { Water } from '#world/water';
import { centred, makeWorld, square } from '../world/fixture';

const DT = 1 / 60;
const SIZE_M = 2000; // big enough that no test reaches the map's edge
// a primary road from south to north along x = 0, and a street across it at z = 0
const MAIN_ROAD = { c: RoadClass.PRIMARY, n: 'Storgatan', p: [0, 900, 0, -900] };
const STREET = { c: RoadClass.STREET, n: 'Gästgivaregatan', p: [-600, 0, 600, 0] };

/** A new car from the real newCar, with the type's first colour: the tests roll nothing for the paint. */
function car(type: CarType, x: number, z: number, h: number, mode: CarMode): Car {
  const T = specFor(type);
  return newCar(type, x, z, h, mode, T, T.cols[0]!);
}

function fleet(
  world: Partial<WorldData> = { r: [MAIN_ROAD] },
  canPark = (_x: number, _z: number) => true,
  boundariesTouching = (_x: number, _z: number, _r: number) => 0,
  onTrack?: (x: number, z: number) => boolean,
  air: Pick<FleetDeps, 'groundAt' | 'canLaunch' | 'offDeck'> = {}, // airtime (#117) and decks (#2602): absent, cars never leave the ground
  paceRnd?: () => number, // traffic drivers' own stream: absent, every driver keeps the limit
) {
  const data = makeWorld({ bounds: centred(SIZE_M), ...world });
  const roads = new RoadNetwork(data, { heightAt: () => 0 });
  const base = makeRnd(1);
  let rolls = 0; // how often the game's main stream was rolled
  const rnd = () => {
    rolls++;
    return base();
  };
  const log = {
    crashes: [] as [Car, Car | null][],
    rammed: [] as Car[],
    onCrash: null as ((c: Car, o: Car | null) => void) | null, // what else a test's crash does, as the game's can
    placed: new Set<Car>(),
    models: [] as (string | null | undefined)[],
    colours: [] as (string | undefined)[],
  };
  const player = { x: 0, z: -800 };
  const walkers: { x: number; z: number; down?: boolean }[] = []; // the crowd: nobody until a test puts someone in
  const you = { riding: false, inCar: false }; // on foot until a test puts you on something
  const cars: Fleet = new Fleet({
    roads,
    onTrack,
    ...air,
    buildings: new BuildingIndex(data),
    water: new Water(data, roads),
    bounds: centred(SIZE_M),
    rnd,
    paceRnd,
    pick: a => a[Math.floor(rnd() * a.length)],
    addCar: (type, x, z, h, mode, model, colour) => {
      log.models.push(model);
      log.colours.push(colour);
      return cars.add(car(type, x, z, h, mode));
    },
    placeCar: c => {
      log.placed.add(c);
    },
    crash: (c, o) => {
      log.crashes.push([c, o]);
      log.onCrash?.(c, o);
    },
    rammed: (_c, o) => {
      log.rammed.push(o);
    },
    canPark,
    boundariesTouching,
    player,
    get riding() {
      return you.riding;
    },
    get inCar() {
      return you.inCar;
    },
    offFirst: () => (you.inCar ? 'Get out of the car first.' : 'Get off the horse first.'), // as Actions.offFirst
    walkers,
  });
  return { cars, log, player, walkers, you, rolls: () => rolls };
}

/** A traffic car of `type` on road 0, `t` m along it from vertex 0, keeping `pace`: every field a TrafficCar needs. */
function trafficCar(type: CarType, x: number, z: number, t: number, pace = 1): TrafficCar {
  const on: Omit<TrafficCar, keyof Car> = { ri: 0, a: 0, dir: 1, t, first: true, pace };
  return Object.assign(car(type, x, z, 0, CarMode.AI), on);
}

/** Drives `c` for `s` seconds with the same inputs every frame. */
function driveFor(f: Fleet, c: Car, s: number, thr: number, steer: number, brake: boolean, canDrift = false) {
  for (let t = 0; t < s; t += DT) f.drive(c, thr, steer, brake, DT, canDrift);
}

describe('drivenByGame', () => {
  it('holds traffic, the police and a crew, and no car a person drives or nobody does', () => {
    const driven = Object.values(CarMode).filter(drivenByGame);
    expect(driven.sort()).toEqual([CarMode.AI, CarMode.CREW, CarMode.POLICE].sort());
  });
});

describe('newCar', () => {
  it('stands still where it is put, nose and line of travel the same way, undamaged and kept by the village', () => {
    const T = specFor('saab'),
      c = newCar('saab', 10, -20, 1.2, CarMode.PARKED, T, '#8c1c1c');
    expect(c).toMatchObject({
      type: 'saab',
      T,
      x: 10,
      z: -20,
      h: 1.2,
      vh: 1.2,
      v: 0,
      mode: 'parked',
      keeper: Keeper.VILLAGE,
      dmg: 0,
      color: '#8c1c1c',
    });
    expect(c.hitAt).toBeLessThan(-CRASH_COOL_S); // a new car can take a hit at once
  });
});

describe('Fleet.pruneAbandoned', () => {
  const at = (cars: Fleet, x: number, mode: CarMode) => cars.add(car('volvo', x, 0, 0, mode));
  const pruned = (cars: Fleet, keep: Car | null = null) => {
    const gone: Car[] = [];
    cars.pruneAbandoned({ x: 0, z: 0 }, keep, c => {
      cars.remove(c);
      gone.push(c);
    });
    return gone;
  };

  it('drops idle cars far from you, and keeps near ones, driven ones and the one you last left', () => {
    const { cars } = fleet();
    const far = at(cars, 500, CarMode.IDLE),
      last = at(cars, -500, CarMode.IDLE);
    at(cars, 100, CarMode.IDLE);
    at(cars, 500, CarMode.PARKED);
    at(cars, 500, CarMode.AI);
    at(cars, 500, CarMode.POLICE);
    expect(pruned(cars, last)).toEqual([far]);
  });

  it('spares a car it is told to, such as one of the village a room shares', () => {
    const { cars } = fleet();
    const shared = at(cars, 500, CarMode.IDLE),
      own = at(cars, 600, CarMode.IDLE);
    const gone: Car[] = [];
    cars.pruneAbandoned(
      { x: 0, z: 0 },
      null,
      c => void gone.push(c),
      c => c === shared,
    );
    expect(gone).toEqual([own]);
  });

  it('keeps a car for sale on Skroten’s lot, and one you bought there', () => {
    const { cars } = fleet();
    at(cars, 500, CarMode.IDLE).saleKr = 9000;
    at(cars, 500, CarMode.IDLE).bought = true;
    expect(pruned(cars)).toEqual([]);
  });

  it('replaces a car it takes away, so the village keeps its parked cars', () => {
    const { cars } = fleet({ r: [STREET] });
    cars.parkCars();
    at(cars, 500, CarMode.IDLE);
    const before = cars.cars.length;
    expect(pruned(cars)).toHaveLength(1);
    expect(cars.cars.length).toBe(before); // one gone, one parked in its place
  });

  it('parks no new car for one added with replaceWhenGone off, such as one made for another player', () => {
    const { cars } = fleet({ r: [STREET] });
    cars.parkCars();
    cars.add(car('volvo', 500, 0, 0, CarMode.IDLE), { replaceWhenGone: false });
    const before = cars.cars.length;
    expect(pruned(cars)).toHaveLength(1);
    expect(cars.cars.length).toBe(before - 1);
  });
});

describe('Fleet.add and remove', () => {
  it('holds every car it is given, and lets go of one when it is removed', () => {
    const { cars } = fleet(),
      a = cars.add(car('volvo', 0, 0, 0, CarMode.PARKED)),
      b = cars.add(car('polis', 5, 0, 0, CarMode.POLICE));
    expect(cars.cars).toEqual([a, b]);
    cars.remove(a);
    expect(cars.cars).toEqual([b]);
    cars.remove(a); // removing it twice changes nothing
    expect(cars.cars).toEqual([b]);
  });
});

describe('drive', () => {
  it('moves a type that floats on the water model (#2786): never wet, and it glides to a stop off the throttle', () => {
    const { cars } = fleet({ r: [] });
    const T = { ...specFor('crosser'), locomotion: Locomotion.WATER },
      hull = cars.add(newCar('crosser', 0, 0, 0, CarMode.PLAYER, T, T.cols[0]!)),
      wheels = cars.add(car('crosser', 50, 0, 0, CarMode.PLAYER));
    driveFor(cars, hull, 1, -1, 0, false);
    driveFor(cars, wheels, 1, -1, 0, false);
    expect(hull.v).toBeGreaterThanOrEqual(-BOATING.REVERSE_TOP_MS); // its slow reverse bucket, not a car's reverse gear
    expect(wheels.v).toBeLessThan(-BOATING.REVERSE_TOP_MS);
    driveFor(cars, hull, 4, 1, 0, false);
    expect(hull.wet).toBe(false);
    expect(hull.v).toBeGreaterThan(10);
    driveFor(cars, hull, 6, 0, 0, false);
    expect(hull.v).toBe(0);
  });

  it('gives a damaged hull less top speed, and a wrecked one no thrust at all (#2786)', () => {
    const { cars } = fleet({ r: [] });
    const T = { ...specFor('crosser'), locomotion: Locomotion.WATER },
      hull = cars.add(newCar('crosser', 0, 0, 0, CarMode.PLAYER, T, T.cols[0]!));
    hull.dmg = DMG_MAX - 1;
    driveFor(cars, hull, 10, 1, 0, false);
    expect(hull.v).toBeLessThan(T.max * 0.8);
    hull.dmg = DMG_MAX;
    const v0 = hull.v;
    driveFor(cars, hull, DT, 1, 0, false);
    expect(hull.thr).toBe(0);
    expect(hull.v).toBeLessThan(v0);
    driveFor(cars, hull, 10, 1, 0, false);
    expect(hull.v).toBe(0);
  });

  it('speeds up under full throttle, and never past the top speed', () => {
    const { cars } = fleet();
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER);
    let fastest = 0;
    for (let t = 0; t < 20; t += DT) {
      cars.drive(c, 1, 0, false, DT);
      fastest = Math.max(fastest, c.v);
    }
    expect(c.v).toBeGreaterThan(c.T.max * 0.8);
    expect(fastest).toBeLessThanOrEqual(c.T.max);
    expect(c.z).toBeLessThan(800); // heading 0 is north, towards -z
  });

  it('lets speed over the road limit fade out over seconds, not brake at once', () => {
    const { cars } = fleet();
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER);
    c.v = c.T.max * 1.2; // as a turbo that has just ended leaves it
    driveFor(cars, c, 0.5, 1, 0, false);
    expect(c.v).toBeGreaterThan(c.T.max * 1.1); // the old 14 m/s² brake would be at the limit by now
    driveFor(cars, c, 10, 1, 0, false);
    expect(c.v).toBeLessThan(c.T.max * 1.01);
    expect(c.v).toBeGreaterThanOrEqual(c.T.max);
  });

  describe('on a hill', () => {
    // heading 0 is north, towards -z: the ground is lower the further north, so the car drives downhill
    const hill = (grade: number) => ({ groundAt: (_x: number, z: number) => z * grade, canLaunch: () => false });
    const atTop = (grade: number) => {
      const { cars } = fleet(undefined, undefined, undefined, undefined, hill(grade)),
        c = car('volvo', 0, 800, 0, CarMode.PLAYER);
      c.v = c.T.max;
      driveFor(cars, c, 8, 1, 0, false);
      return c;
    };

    it('passes the flat-ground top speed downhill, and not by much more than the hill gives', () => {
      const c = atTop(0.08);
      expect(c.v).toBeGreaterThan(c.T.max + 1);
      expect(c.v).toBeLessThan(c.T.max * 1.2);
    });

    it('slows a coasting car more uphill than on the flat', () => {
      const coast = (grade: number) => {
        const { cars } = fleet(undefined, undefined, undefined, undefined, hill(grade)),
          c = car('volvo', 0, 800, 0, CarMode.PLAYER);
        c.v = 30;
        driveFor(cars, c, 2, 0, 0, false);
        return c.v;
      };
      expect(coast(-0.08)).toBeLessThan(coast(0) - 1);
    });

    it('keeps a braked car standing on a hill still', () => {
      const { cars } = fleet(undefined, undefined, undefined, undefined, hill(0.08)),
        c = car('volvo', 0, 800, 0, CarMode.PLAYER);
      driveFor(cars, c, 5, 0, 0, true);
      expect(c.z).toBe(800);
      expect(c.v).toBe(0);
    });

    it('holds the flat-ground top speed on level ground, as before', () => {
      const c = atTop(0);
      expect(c.v).toBeCloseTo(c.T.max, 5);
    });
  });

  it('still brakes hard to the off-road limit on grass', () => {
    const { cars } = fleet();
    const c = car('volvo', 300, 800, 0, CarMode.PLAYER);
    c.v = c.T.max * 1.2;
    driveFor(cars, c, 3, 1, 0, false); // the old 14 m/s² brake, not the road's fade
    expect(c.v).toBeLessThanOrEqual(c.T.max * c.T.off * 1.01);
  });

  it("brakes to a flat tyre's limit on the road with the throttle held too, as hard as LIMIT_BRAKE_MS2 says", () => {
    const speedAfter = (seconds: number) => {
      const { cars } = fleet();
      const c = car('volvo', 0, 800, 0, CarMode.PLAYER);
      c.flat = WHEEL.FRONT_LEFT;
      c.v = c.T.max * DRIVING.FLAT_TOP * 1.3; // near the limit, so it is there before the flat pulls it off the road
      driveFor(cars, c, seconds, 1, 0, false);
      return { v: c.v, limit: c.T.max * DRIVING.FLAT_TOP };
    };
    const { v, limit } = speedAfter(1);
    expect(v).toBeGreaterThan(limit * 0.95); // held at the limit, not under it
    expect(v).toBeLessThanOrEqual(limit + 1e-6);
    const firm = DRIVING.LIMIT_BRAKE_MS2,
      before = speedAfter(0.3).v;
    DRIVING.LIMIT_BRAKE_MS2 = firm / 2;
    try {
      expect(speedAfter(0.3).v).toBeGreaterThan(before);
    } finally {
      DRIVING.LIMIT_BRAKE_MS2 = firm;
    }
  });

  it("still brakes hard to a flat tyre's limit on the road", () => {
    const { cars } = fleet();
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER);
    c.flat = WHEEL.FRONT_LEFT;
    c.v = c.T.max;
    driveFor(cars, c, 1, 0, 0, false); // the 14 m/s² brake, not the road's fade
    expect(c.v).toBeLessThanOrEqual(c.T.max * DRIVING.FLAT_TOP * 1.01);
  });

  it("goes faster with Plåt-Pelle's engine tune, up to the tuned top speed", () => {
    const { cars } = fleet();
    const tuned = car('volvo', 0, 800, 0, CarMode.PLAYER),
      stock = car('volvo', 0, 800, 0, CarMode.PLAYER);
    tuned.mods.engine = true;
    driveFor(cars, tuned, 3, 1, 0, false);
    driveFor(cars, stock, 3, 1, 0, false);
    expect(tuned.v).toBeGreaterThan(stock.v * 1.15); // quicker off the mark
    driveFor(cars, tuned, 30, 1, 0, false);
    expect(tuned.v).toBeGreaterThan(tuned.T.max);
    expect(tuned.v).toBeLessThanOrEqual(tuned.T.max * UPGRADES.ENGINE_TOP);
  });

  it('steers sooner on sport springs', () => {
    const { cars } = fleet();
    const sprung = car('volvo', 0, 800, 0, CarMode.PLAYER),
      stock = car('volvo', 0, 800, 0, CarMode.PLAYER);
    sprung.mods.springs = true;
    driveFor(cars, sprung, 0.05, 0, 1, false);
    driveFor(cars, stock, 0.05, 0, 1, false);
    expect(sprung.st).toBeGreaterThan(stock.st);
  });

  it('stops with its nose at a wall, not inside it (#201)', () => {
    // a house north of the road's south end, its south wall at z = 700
    const { cars } = fleet({ r: [MAIN_ROAD], b: [{ p: square(-20, 660, 40), h: 5, k: BuildingKind.OTHER }] });
    const c = car('volvo', 0, 712, 0, CarMode.PLAYER); // heading north, 9.6 m from the wall
    driveFor(cars, c, 3, 0.4, 0, false);
    expect(c.z - c.T.lengthM / 2).toBeCloseTo(700, 0); // the nose at the wall: before, it went 0.9 m in
    expect(c.z - c.T.lengthM / 2).toBeGreaterThan(699.8);
  });

  it('is slower off the road', () => {
    const { cars } = fleet();
    const c = car('volvo', 300, 800, 0, CarMode.PLAYER);
    driveFor(cars, c, 20, 1, 0, false);
    expect(c.v).toBeLessThanOrEqual(c.T.max * c.T.off);
  });

  it("tops out between the off-road and the road's speed on the raceway dirt", () => {
    const { cars } = fleet(undefined, undefined, undefined, () => true);
    const c = car('volvo', 300, 800, 0, CarMode.PLAYER);
    driveFor(cars, c, 30, 1, 0, false);
    const dirtTop = c.T.max * (c.T.off + (1 - c.T.off) * DRIVING.DIRT_SHARE);
    expect(c.v).toBeLessThanOrEqual(dirtTop);
    expect(c.v).toBeGreaterThan(dirtTop * 0.95);
    expect(c.v).toBeGreaterThan(c.T.max * c.T.off); // faster than on grass
  });

  it('keeps the road speed on a road over the raceway dirt', () => {
    const { cars } = fleet(undefined, undefined, undefined, () => true);
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER);
    driveFor(cars, c, 20, 1, 0, false);
    expect(c.v).toBeGreaterThan(c.T.max * (c.T.off + (1 - c.T.off) * DRIVING.DIRT_SHARE)); // the road wins over the dirt
  });

  it("leaves the ground off a table's lip wherever the track's 2 m samples fall, at any speed", () => {
    // a rectangular loop 300 m east of the road, its long side along z = 0 with a table in the middle: its width moves
    // where the samples fall relative to the lip
    const rectAt = (w: number) => {
      const pts: number[] = [];
      for (let x = 0; x < w; x += 2) pts.push(300 + x, 0);
      for (let z = 2; z <= 40; z += 2) pts.push(300 + w, z);
      for (let x = w - 2; x >= 0; x -= 2) pts.push(300 + x, 40);
      for (let z = 38; z >= 2; z -= 2) pts.push(300, z);
      return pts;
    };
    for (const w of [100, 101, 102, 103])
      for (const v of [12, 18, 24]) {
        const track = new RaceTrackIndex([{ i: 1, loop: rectAt(w) }], { heightAt: () => 0 });
        const { cars } = fleet(undefined, undefined, undefined, (x, z) => track.onTrack(x, z), {
          groundAt: (x, z) => track.surfaceAt(x, z) ?? 0,
          canLaunch: (x, z) => track.launchAt(x, z),
        });
        const c = car('volvo', 315, 0, Math.PI / 2, CarMode.PLAYER); // heading east, along the side
        c.v = v;
        let highest = 0;
        for (let t = 0; t < 4 && c.x < 300 + w - 15; t += DT) {
          cars.drive(c, 1, 0, false, DT);
          highest = Math.max(highest, c.air);
        }
        expect(highest, `${w} m wide, at ${v} m/s`).toBeGreaterThan(0);
      }
  });

  it('brakes to a stop', () => {
    const { cars } = fleet();
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER);
    c.v = 20;
    driveFor(cars, c, 2, 0, 0, true);
    expect(c.v).toBe(0);
  });

  it('drifts on brake and steering at speed, but only for the player', () => {
    const { cars } = fleet();
    const you = car('volvo', 0, 800, 0, CarMode.PLAYER),
      police = car('polis', 0, 600, 0, CarMode.POLICE);
    you.v = police.v = 20;
    cars.drive(you, 0, 1, true, DT, true);
    cars.drive(police, 0, 1, true, DT);
    expect(you.drift).toBe(1);
    expect(police.drift).toBe(0);
  });

  it('caps the sideways pull of a full-lock turn at speed, but only for the player', () => {
    const { cars } = fleet();
    const you = car('volvo', 0, 800, 0, CarMode.PLAYER),
      police = car('polis', 0, 600, 0, CarMode.POLICE);
    you.v = police.v = 40;
    for (let t = 0; t < 1; t += DT) {
      you.v = police.v = 40; // hold the speed, so only the turn differs
      cars.drive(you, 0, 1, false, DT, true);
      cars.drive(police, 0, 1, false, DT);
    }
    expect(Math.abs(you.yr)).toBeLessThanOrEqual(DRIVING.LAT_MAX_MS2 / you.v + 1e-9);
    expect(Math.abs(police.yr)).toBeGreaterThan(DRIVING.LAT_MAX_MS2 / police.v);
  });

  it('lets the RC car turn far sharper than a road car, held to its own cap', () => {
    const { cars } = fleet();
    const toy = car('rc', 0, 800, 0, CarMode.PLAYER),
      cap = toy.T.handling.latMaxMs2 ?? 0;
    for (let t = 0; t < 1; t += DT) {
      toy.v = 10; // hold the speed, so only the turn counts
      cars.drive(toy, 0, 1, false, DT, true);
    }
    expect(Math.abs(toy.yr)).toBeGreaterThan((2 * DRIVING.LAT_MAX_MS2) / toy.v);
    expect(Math.abs(toy.yr)).toBeLessThanOrEqual(cap / toy.v + 1e-9);
  });

  it('slows the RC car when it brakes in a turn, instead of spinning it', () => {
    const { cars } = fleet();
    const toy = car('rc', 0, 800, 0, CarMode.PLAYER),
      volvo = car('volvo', 0, 600, 0, CarMode.PLAYER),
      maxYaw = toy.T.handling.maxYawRadS ?? 0;
    toy.v = volvo.v = 12;
    let turned = 0;
    for (let t = 0; t < 0.5; t += DT) {
      const h0 = toy.h;
      cars.drive(toy, 0, 1, true, DT, true);
      cars.drive(volvo, 0, 1, true, DT, true);
      turned += Math.abs(wrap(toy.h - h0));
    }
    expect(toy.drift).toBe(0);
    expect(toy.loose).toBe(0);
    expect(toy.spin).toBe(0);
    expect(toy.v).toBeLessThan(12 - 0.5 * DRIVING.BRAKE_MS2 * 0.8); // the plain brake, not a drift's drag
    expect(turned).toBeLessThan(0.5 * maxYaw + 0.05);
    expect(volvo.drift).toBe(1); // a road car still drifts on the same inputs
  });

  it("doesn't break the RC car's rear loose with a weight flick, as it does a road car's", () => {
    const { cars } = fleet();
    const toy = car('rc', 0, 800, 0, CarMode.PLAYER),
      volvo = car('volvo', 0, 600, 0, CarMode.PLAYER);
    let toyLoose = 0,
      volvoLoose = 0;
    for (const steer of [1, -1, 1, -1])
      for (let t = 0; t < DRIVING.FLICK_LOAD_S + 0.05; t += DT) {
        toy.v = volvo.v = 12; // hold the speed, so only the flick counts
        cars.drive(toy, 0, steer, false, DT, true);
        cars.drive(volvo, 0, steer, false, DT, true);
        toyLoose = Math.max(toyLoose, toy.loose);
        volvoLoose = Math.max(volvoLoose, volvo.loose);
      }
    expect(toyLoose).toBe(0);
    expect(volvoLoose).toBeGreaterThan(0);
  });

  it("holds the RC car's nose to its yaw ceiling at every speed", () => {
    const { cars } = fleet();
    const T = specFor('rc'),
      maxYaw = T.handling.maxYawRadS ?? 0,
      cap = T.handling.latMaxMs2 ?? 0;
    expect(maxYaw).toBeGreaterThan(0);
    for (const v of [2, 4.5, 7, 10, 15]) {
      const toy = car('rc', 0, 800, 0, CarMode.PLAYER);
      for (let t = 0; t < 1; t += DT) {
        toy.v = v; // hold the speed, so only the turn counts
        cars.drive(toy, 0, 1, false, DT, true);
      }
      expect(Math.abs(toy.yr), `at ${v} m/s`).toBeLessThanOrEqual(Math.min(maxYaw, cap / toy.v) + 1e-9);
    }
  });

  it('slides a motocross bike less sideways than a car, and still charges its mini-turbo (#299)', () => {
    const { cars } = fleet();
    const bike = car('crosser', 0, 800, 0, CarMode.PLAYER),
      volvo = car('volvo', 0, 600, 0, CarMode.PLAYER);
    bike.v = volvo.v = 20;
    let bikeSlip = 0,
      volvoSlip = 0;
    for (let t = 0; t < 2; t += DT) {
      cars.drive(bike, 1, 1, true, DT, true);
      cars.drive(volvo, 1, 1, true, DT, true);
      bikeSlip = Math.max(bikeSlip, Math.abs(bike.slip));
      volvoSlip = Math.max(volvoSlip, Math.abs(volvo.slip));
    }
    expect(bike.drift).toBe(1);
    expect(bikeSlip).toBeLessThanOrEqual(0.55);
    expect(bikeSlip).toBeLessThan(volvoSlip);
    expect(bike.charge).toBeGreaterThan(TURBO_AT[0]);
  });

  it("makes Space a slide on the bike, never a brake, and hands a car's on as held, for its drive to slide or brake (#299, #2866)", () => {
    const { cars } = fleet();
    const bike = car('crosser', 0, 800, 0, CarMode.PLAYER),
      volvo = car('volvo', 0, 600, 0, CarMode.PLAYER);
    bike.v = volvo.v = 20;
    expect(cars.spaceBrakes(volvo, true, 0)).toBe(true);
    expect(cars.spaceBrakes(bike, true, 0)).toBe(false); // straight on: a hop, not a brake
    expect(cars.spaceBrakes(bike, true, 1)).toBe(true); // steering at speed: a slide
    bike.v = 3;
    expect(cars.spaceBrakes(bike, true, 1)).toBe(false); // too slow to slide
    expect(cars.spaceBrakes(bike, false, 1)).toBe(false);
    bike.v = 20;
    bike.wet = true;
    expect(cars.spaceBrakes(bike, true, 1)).toBe(false); // no slide starts in water, so no brake either
  });

  it('fires a mini-turbo when a long enough slide ends', () => {
    const { cars } = fleet();
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER);
    c.v = 25;
    driveFor(cars, c, 2, 1, 1, true, true);
    expect(c.drift).toBe(1);
    expect(c.charge).toBeGreaterThan(TURBO_AT[0]);
    cars.drive(c, 1, 0, false, DT, true);
    expect(c.drift).toBe(0);
    expect(c.boost).toBeGreaterThan(0);
  });

  it('breaks the rear loose on a flick, steering hard one way and then the other at speed, but not on a tap or for police', () => {
    const looseAfterFlick = (holdS: number, mode: CarMode) => {
      const { cars } = fleet();
      const c = car('volvo', 0, 800, 0, mode);
      const player = mode === CarMode.PLAYER;
      for (let t = 0; t < holdS; t += DT) {
        c.v = 20; // hold the speed, so only the steering differs
        cars.drive(c, 1, -1, false, DT, player);
      }
      expect(c.loose).toBe(0); // steering one way alone never breaks it loose
      cars.drive(c, 1, 1, false, DT, player);
      return c.loose;
    };
    expect(looseAfterFlick(DRIVING.FLICK_LOAD_S + 0.1, CarMode.PLAYER)).toBeCloseTo(DRIVING.FLICK_LOOSE - DT); // less the step it starts in
    expect(looseAfterFlick(DRIVING.FLICK_LOAD_S / 2, CarMode.PLAYER)).toBe(0); // a short tap is a correction
    expect(looseAfterFlick(DRIVING.FLICK_LOAD_S + 0.1, CarMode.POLICE)).toBe(0);
  });

  it('keeps less sideways grip on the dirt than on grass', () => {
    // off the road, a car's line of travel catches up with its nose at the grip's rate: slower on the dirt
    const slipAfterOneStep = (onTrack: boolean) => {
      const { cars } = fleet({ r: [MAIN_ROAD] }, undefined, undefined, () => onTrack);
      const c = car('volvo', 300, 0, 0, CarMode.PLAYER);
      c.v = 10;
      c.vh = -0.3; // the line of travel is off the nose
      cars.drive(c, 0, 0, false, DT, true);
      return Math.abs(c.slip);
    };
    expect(slipAfterOneStep(true)).toBeGreaterThan(slipAfterOneStep(false));
  });

  it("stops shorter on Plåt-Pelle's brakes, and keeps more grip on studded tyres on the dirt", () => {
    const stoppingM = (parts: Car['parts']) => {
      const { cars } = fleet();
      const c = car('volvo', 0, 800, 0, CarMode.PLAYER);
      c.parts = parts;
      c.v = 30;
      const z0 = c.z;
      driveFor(cars, c, 5, 0, 0, true);
      return z0 - c.z;
    };
    const stock = stoppingM({}),
      sport = stoppingM({ brakes: 'sport' }),
      racing = stoppingM({ brakes: 'racing' });
    expect(sport).toBeLessThan(stock * 0.85);
    expect(racing).toBeLessThan(sport * 0.9);
    const slipOnDirt = (parts: Car['parts']) => {
      const { cars } = fleet({ r: [MAIN_ROAD] }, undefined, undefined, () => true);
      const c = car('volvo', 300, 0, 0, CarMode.PLAYER);
      c.parts = parts;
      c.v = 10;
      c.vh = -0.3;
      cars.drive(c, 0, 0, false, DT, true);
      return Math.abs(c.slip);
    };
    expect(slipOnDirt({ tyres: 'studded' })).toBeLessThan(slipOnDirt({}));
    expect(slipOnDirt({ tyres: 'sport' })).toBeLessThan(slipOnDirt({}));
    expect(slipOnDirt({ tyres: 'studded' })).toBeLessThan(slipOnDirt({ tyres: 'sport' })); // only the dirt grip puts studs ahead
  });

  it("lands the bike on long-travel suspension where a stock one's landing throws it off", () => {
    const crashedLanding = (parts: Car['parts']) => {
      const { cars, log } = fleet({ r: [MAIN_ROAD] }, undefined, undefined, undefined, {
        groundAt: () => 0,
        canLaunch: () => false,
      });
      const c = car('crosser', 300, 0, 0, CarMode.PLAYER);
      c.parts = parts;
      // a hair above the ground, falling halfway between the hardest landing that holds stock and the hardest on long travel
      c.air = 0.001;
      c.vy = -(AIRTIME.HARD_LAND_MS + AIRTIME.HARD_LAND_MS / PERFORMANCE.LONG_TRAVEL_LANDING) / 2;
      cars.drive(c, 0, 0, false, DT, true);
      expect(c.air).toBe(0); // it landed in this step
      return log.crashes.length > 0;
    };
    expect(crashedLanding({})).toBe(true);
    expect(crashedLanding({ [PART_SLOTS.BIKE_SUSPENSION]: 'long-travel' })).toBe(false);
  });

  it('keeps the bike on knobbly tyres gripping harder than stock off the road, and less on it', () => {
    const slip = (x: number, parts: Car['parts']) => {
      const { cars } = fleet();
      const c = car('crosser', x, 0, 0, CarMode.PLAYER);
      c.parts = parts;
      c.v = 10;
      c.vh = -0.3; // the line of travel is off the nose
      cars.drive(c, 0, 0, false, DT, true);
      return Math.abs(c.slip);
    };
    const offRoadX = 300,
      onRoadX = 0;
    expect(slip(offRoadX, { [PART_SLOTS.BIKE_TYRES]: 'knobbly' })).toBeLessThan(slip(offRoadX, {}));
    expect(slip(onRoadX, { [PART_SLOTS.BIKE_TYRES]: 'knobbly' })).toBeGreaterThan(slip(onRoadX, {}));
  });

  it('only rolls when it is wrecked', () => {
    const { cars } = fleet();
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER);
    c.dmg = DMG_MAX;
    c.v = 10;
    driveFor(cars, c, 1, 1, 0, false);
    expect(c.v).toBeLessThan(10);
    expect(c.thr).toBe(0);
  });

  it('with a flat tyre on any wheel, pulls to its side and is slower', () => {
    const { cars } = fleet();
    const whole = car('volvo', 0, 800, 0, CarMode.PLAYER);
    driveFor(cars, whole, 10, 1, 0, false);
    expect(whole.h).toBe(0);
    expect(whole.v).toBeGreaterThan(whole.T.max * DRIVING.FLAT_TOP);
    for (const wheel of Object.values(WHEEL)) {
      const c = car('volvo', 0, 800, 0, CarMode.PLAYER);
      c.flat = wheel;
      driveFor(cars, c, 10, 1, 0, false);
      const right = wheel === WHEEL.FRONT_RIGHT || wheel === WHEEL.REAR_RIGHT;
      if (right)
        expect(c.x).toBeGreaterThan(whole.x + 1); // drifted east, to the right of north
      else expect(c.x).toBeLessThan(whole.x - 1);
      expect(Math.abs(c.v)).toBeLessThanOrEqual(c.T.max * DRIVING.FLAT_TOP);
    }
  });

  it('names its wheels in the order of the models’ wheel nodes', () => {
    expect(WHEEL_NODES.indexOf('wheel_fl')).toBe(WHEEL.FRONT_LEFT);
    expect(WHEEL_NODES.indexOf('wheel_fr')).toBe(WHEEL.FRONT_RIGHT);
    expect(WHEEL_NODES.indexOf('wheel_rl')).toBe(WHEEL.REAR_LEFT);
    expect(WHEEL_NODES.indexOf('wheel_rr')).toBe(WHEEL.REAR_RIGHT);
  });

  it('crashes into a car it hits and pushes a parked one away', () => {
    const { cars, log } = fleet();
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER),
      parked = car('saab', 0, 798, 0, CarMode.PARKED);
    cars.add(c);
    cars.add(parked);
    c.v = 10;
    cars.drive(c, 0, 0, false, DT);
    expect(log.crashes).toContainEqual([c, parked]);
    expect(parked.z).toBeLessThan(798);
    expect(log.placed.has(parked)).toBe(true);
  });

  it('never shoves a parked car into a wall', () => {
    // a house north of the road's south end, its south wall at z = 700; the parked car stands with its nose 0.1 m from it
    const { cars, log } = fleet({ r: [MAIN_ROAD], b: [{ p: square(-20, 660, 40), h: 5, k: BuildingKind.OTHER }] });
    const parked = car('saab', 0, 0, 0, CarMode.PARKED),
      c = car('volvo', 0, 0, 0, CarMode.PLAYER);
    parked.z = 700.1 + parked.T.lengthM / 2;
    c.z = parked.z + (parked.T.lengthM + c.T.lengthM) / 2 + 2;
    cars.add(c);
    cars.add(parked);
    driveFor(cars, c, 3, 1, 0, false); // full throttle into its tail, for 3 s
    expect(log.crashes).toContainEqual([c, parked]);
    expect(parked.z - parked.T.lengthM / 2).toBeGreaterThan(699.8); // the same margin as a car you drive into the wall
  });

  it("never shoves a car for sale on Skroten's lot: it can't be pushed out of the yard", () => {
    const { cars } = fleet();
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER),
      forSale = car('saab', 0, 798, 0, CarMode.PARKED);
    forSale.saleKr = 2500;
    cars.add(c);
    cars.add(forSale);
    c.v = 10;
    cars.drive(c, 0, 0, false, DT);
    expect(forSale.z).toBe(798);
    expect(c.z).toBeGreaterThan(798); // yours is pushed back off it instead
  });

  it('shoves a toy aside whole, and neither crashes nor slows the car that hits it', () => {
    const drivenAt10 = (withToy: boolean) => {
      const { cars, log } = fleet();
      const c = car('volvo', 0, 800, 0, CarMode.PLAYER),
        toy = car('rc', 0, 798, 0, CarMode.PARKED);
      cars.add(c);
      if (withToy) cars.add(toy);
      c.v = 10;
      cars.drive(c, 0, 0, false, DT);
      return { c, toy, log };
    };
    const { c, toy, log } = drivenAt10(true);
    expect(log.crashes).toEqual([]);
    expect(toy.z).toBeLessThan(798);
    expect(log.placed.has(toy)).toBe(true);
    expect(c.v).toBe(drivenAt10(false).c.v); // as fast as with nothing in its way
  });

  it('stops a toy that drives into a car, without moving or harming either', () => {
    const { cars, log } = fleet();
    const parked = car('volvo', 0, 790, 0, CarMode.PARKED),
      toy = car('rc', 0, 0, 0, CarMode.PLAYER);
    const touchingZ = parked.z + (parked.T.lengthM + toy.T.lengthM) / 2;
    toy.z = touchingZ - 0.1; // its nose just inside the car's tail
    cars.add(parked);
    cars.add(toy);
    toy.v = 5;
    driveFor(cars, toy, 1, 0, 0, false);
    expect(log.crashes).toEqual([]);
    expect(parked.z).toBe(790);
    expect(log.placed.has(parked)).toBe(false);
    expect(toy.v).toBeLessThan(0.2);
    expect(toy.z).toBeGreaterThan(touchingZ - 0.2); // held at the car's tail, not driven into it
  });

  it('reports ramming a police car only at speed', () => {
    const { cars, log } = fleet();
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER),
      police = car('polis', 0, 798, 0, CarMode.POLICE);
    cars.add(c);
    cars.add(police);
    c.v = 3;
    cars.drive(c, 0, 0, false, DT);
    expect(log.rammed).toEqual([]);
    c.z = 800;
    police.z = 798;
    c.v = 10;
    cars.drive(c, 0, 0, false, DT);
    expect(log.rammed).toEqual([police]);
  });

  it('reports the ram even when the crash stops the car dead (thrown off the bike, #1447)', () => {
    const { cars, log } = fleet();
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER),
      police = car('polis', 0, 798, 0, CarMode.POLICE);
    cars.add(c);
    cars.add(police);
    c.v = 10;
    log.onCrash = hit => {
      hit.v = 0; // as getting off does
    };
    cars.drive(c, 0, 0, false, DT);
    expect(log.crashes.length).toBeGreaterThan(0);
    expect(log.rammed).toEqual([police]);
  });
});

describe('brake lights (#304)', () => {
  it('light while braking, and go out once stopped and released', () => {
    const { cars } = fleet();
    const c = car('volvo', 0, 800, 0, 'player');
    driveFor(cars, c, 4, 1, 0, false);
    expect(c.brk).toBe(false); // accelerating
    cars.drive(c, 0, 0, true, DT);
    expect(c.brk).toBe(true);
    driveFor(cars, c, 3, 0, 0, true);
    expect(c.v).toBe(0);
    expect(c.brk).toBe(true); // held on at a stop, as a foot on the pedal
    cars.drive(c, 0, 0, false, DT);
    expect(c.brk).toBe(false);
  });

  it('stay out when coasting, and light when slowing by reverse throttle', () => {
    const { cars } = fleet();
    const c = car('volvo', 0, 800, 0, 'player');
    driveFor(cars, c, 4, 1, 0, false);
    driveFor(cars, c, 1, 0, 0, false);
    expect(c.v).toBeGreaterThan(5);
    expect(c.brk).toBe(false); // lifting off on the road
    driveFor(cars, c, 0.3, -1, 0, false);
    expect(c.brk).toBe(true); // S at speed slows harder than coasting
  });

  it('drive(), which traffic and the police drive on, still slows on S at driving.counter-brake (#2866)', () => {
    const { cars } = fleet();
    const c = car('volvo', 0, 800, 0, CarMode.PLAYER);
    driveFor(cars, c, 4, 1, 0, false);
    c.thr = -1; // S already full, past the throttle's easing
    const v0 = c.v;
    driveFor(cars, c, 0.2, -1, 0, false);
    expect((v0 - c.v) / 0.2).toBeGreaterThan(0.9 * DRIVING.COUNTER_MS2);
    expect((v0 - c.v) / 0.2).toBeLessThan(1.2 * DRIVING.COUNTER_MS2);
  });

  it('stay out when the ground slows the car: off-road drag and the off-road speed cap', () => {
    const { cars } = fleet();
    const c = car('volvo', 0, 800, 0, 'player');
    driveFor(cars, c, 6, 1, 0, false);
    expect(c.v).toBeGreaterThan(c.T.max * c.T.off); // faster than the car may go off the road
    c.x = 200; // off the road, which runs along x = 0: the cap slows it by 14 m/s²
    for (let t = 0; t < 1; t += DT) {
      cars.drive(c, 1, 0, false, DT);
      expect(c.brk).toBe(false);
    }
    for (let t = 0; t < 1; t += DT) {
      cars.drive(c, 0, 0, false, DT); // coasting on grass: 5 m/s² of drag, no foot on the pedal
      expect(c.brk).toBe(false);
    }
  });

  it('show on a traffic car slowing for a parked one, and stay on while it waits', () => {
    const { cars } = fleet();
    const c = trafficCar('volvo', 0, 500, 400);
    cars.add(c);
    for (let t = 0; t < 3; t += DT) cars.updateTraffic(c, DT); // up to speed
    expect(c.brk).toBe(false);
    cars.add(car('saab', c.x + Math.sin(c.h) * 10, c.z - Math.cos(c.h) * 10, c.h, 'parked')); // inside LOOK_CAR_M
    cars.updateTraffic(c, DT);
    expect(c.v).toBeGreaterThan(0);
    expect(c.brk).toBe(true);
    for (let t = 0; t < 2; t += DT) cars.updateTraffic(c, DT);
    expect(c.v).toBe(0);
    expect(c.brk).toBe(true);
  });
});

describe('traffic throttle (#1181)', () => {
  const throttleCar = () => {
    const { cars } = fleet();
    const c = trafficCar('volvo', 0, 500, 400);
    cars.add(c);
    return { cars, c };
  };

  it('is down pulling away and holding its speed', () => {
    const { cars, c } = throttleCar();
    cars.updateTraffic(c, DT);
    expect(c.thr).toBe(1); // pulling away at full traffic acceleration
    for (let t = 0; t < 6; t += DT) cars.updateTraffic(c, DT); // up to the limit and holding it
    expect(c.v).toBeGreaterThan(10);
    expect(c.thr).toBe(1); // still down: the engine's sound eases it to a cruise from the speed (followLoad)
  });

  it('is up braking for a parked car and standing behind it', () => {
    const { cars, c } = throttleCar();
    for (let t = 0; t < 3; t += DT) cars.updateTraffic(c, DT);
    cars.add(car('saab', c.x + Math.sin(c.h) * 10, c.z - Math.cos(c.h) * 10, c.h, 'parked')); // inside LOOK_CAR_M
    cars.updateTraffic(c, DT);
    expect(c.brk).toBe(true);
    expect(c.thr).toBe(0); // braking
    for (let t = 0; t < 2; t += DT) cars.updateTraffic(c, DT);
    expect(c.v).toBe(0);
    expect(c.thr).toBe(0); // standing
  });
});

describe('traffic', () => {
  it('turns back at the end of a road', () => {
    const { cars } = fleet();
    const at = { ri: 0, a: 0, dir: 1 }; // the road has two vertices, so a + dir is its end
    cars.advance(at);
    expect(at).toEqual({ ri: 0, a: 1, dir: -1 });
  });

  describe('on one-way roads (#851)', () => {
    // an arm from the south joins a square roundabout at (0, 20); vertices run counter-clockwise seen from above
    const ARM = { c: RoadClass.PRIMARY, n: 'Storgatan', p: [0, 100, 0, 20] };
    const RING = { c: RoadClass.PRIMARY, n: '', p: [0, 20, 20, 0, 0, -20, -20, 0, 0, 20], ow: OneWay.FORWARD };
    /** The directions a car takes round the ring (road 1) in 400 steps, and how often it left it for the arm. */
    function roundTheRing(ow: OneWay) {
      const { cars } = fleet({ r: [ARM, { ...RING, ow }] });
      const at = { ri: 0, a: 0, dir: 1 };
      const dirs = new Set<number>();
      let exits = 0;
      for (let i = 0; i < 400; i++) {
        const was = at.ri;
        cars.advance(at);
        if (at.ri === 1) dirs.add(at.dir);
        else if (was === 1) exits++;
      }
      return { dirs: [...dirs], exits };
    }

    it('goes round a roundabout one way only, past where the ring closes, and leaves it', () => {
      const { dirs, exits } = roundTheRing(OneWay.FORWARD);
      expect(dirs).toEqual([1]);
      expect(exits).toBeGreaterThan(10);
    });

    it('goes on round more often than it leaves where the ring closes', () => {
      for (const [ow, a, dir] of [
        [OneWay.FORWARD, 3, 1],
        [OneWay.BACKWARD, 1, -1],
      ] as const) {
        const { cars } = fleet({ r: [ARM, { ...RING, ow }] });
        let exits = 0;
        for (let i = 0; i < 1000; i++) {
          const at = { ri: 1, a, dir }; // the next vertex is where the ring closes, and the arm joins
          cars.advance(at);
          if (at.ri === 0) exits++;
        }
        expect(exits / 1000).toBeLessThan(0.25); // 0.35 × ½ ≈ 17.5%; half the time without straight on
      }
    });

    it('follows a way tagged against its own direction', () => {
      const { dirs, exits } = roundTheRing(OneWay.BACKWARD);
      expect(dirs).toEqual([-1]);
      expect(exits).toBeGreaterThan(10);
    });

    it('turns back where the only road on is one-way towards it', () => {
      const against = { c: RoadClass.STREET, n: '', p: [0, -60, 0, 20], ow: OneWay.FORWARD }; // ends where the arm does
      const { cars } = fleet({ r: [ARM, against] });
      const at = { ri: 0, a: 0, dir: 1 };
      cars.advance(at);
      expect(at).toEqual({ ri: 0, a: 1, dir: -1 });
    });

    it('lets a walker go against it', () => {
      const { cars } = fleet({ r: [RING] });
      const at = { ri: 0, a: 2, dir: -1 };
      cars.advance(at, new Map([[nodeKey([20, 0]), [0, 1]]])); // vertex 1
      expect(at).toEqual({ ri: 0, a: 1, dir: -1 });
    });

    it('spawns facing the right way, with road ahead of it', () => {
      for (const ow of [OneWay.FORWARD, OneWay.BACKWARD]) {
        const { cars } = fleet({ r: [{ ...STREET, p: [-600, 0, 0, 0, 600, 0], ow }] });
        for (let i = 0; i < 2; i++) cars.spawnTraffic(null);
        expect(cars.cars).toHaveLength(2);
        for (const c of cars.cars as TrafficCar[]) {
          expect(c.dir).toBe(ow);
          expect([0, 1, 2]).toContain(c.a + c.dir);
        }
      }
    });
  });

  it('spawns on a driveable road, away from the given point', () => {
    const { cars, player } = fleet();
    const c = cars.spawnTraffic(player);
    expect(c).toBeDefined();
    expect(c?.mode).toBe('ai');
    expect(Math.hypot(c!.x - player.x, c!.z - player.z)).toBeGreaterThanOrEqual(260);
    expect(cars.cars).toEqual([c]);
  });

  it('spawns away from whichever player it is given (#723)', () => {
    // traffic starts at this road's first or second vertex, never its last: x = -600 or x = 0
    const road = { ...STREET, p: [-600, 0, 0, 0, 600, 0] };
    for (const [at, x] of [
      [{ x: -600, z: 0 }, 0],
      [{ x: 0, z: 0 }, -600],
    ] as const) {
      const { cars } = fleet({ r: [road] });
      expect(cars.spawnTraffic(at)?.x).toBe(x);
    }
  });

  it('spawns only where no other car stands, parked or in traffic (#409)', () => {
    // traffic spawns at a road's vertices: five of them, 20 m apart, the first one taken by a parked car
    const { cars } = fleet({ r: [{ c: RoadClass.PRIMARY, n: 'Storgatan', p: [0, 40, 0, 20, 0, 0, 0, -20, 0, -40] }] });
    cars.add(car('volvo', 1, 40, 0, CarMode.PARKED));
    for (let i = 0; i < 10; i++) cars.spawnTraffic(null);
    expect(cars.cars).toHaveLength(4); // the last vertex is never a spawn, so three are left, and the parked car
    for (const c of cars.cars)
      for (const o of cars.cars) if (o !== c) expect(Math.hypot(o.x - c.x, o.z - c.z)).toBeGreaterThanOrEqual(7);
  });

  it('waits behind a car, and drives through it after 6 s', () => {
    const { cars } = fleet();
    // 400 m along the main road from its south end, heading north
    const c = trafficCar('volvo', 0, 500, 400);
    cars.add(c);
    cars.updateTraffic(c, DT); // the first frame puts it in its lane
    cars.add(car('saab', c.x + Math.sin(c.h) * 6, c.z - Math.cos(c.h) * 6, c.h, CarMode.PARKED));
    for (let t = 0; t < 5; t += DT) cars.updateTraffic(c, DT);
    expect(c.v).toBe(0);
    for (let t = 0; t < 2; t += DT) cars.updateTraffic(c, DT);
    expect(c.ghost).toBeGreaterThan(0);
    expect(c.v).toBeGreaterThan(0);
  });
});

describe('traffic pace', () => {
  // a primary road along x = 0 with a vertex every 20 m, so many cars can spawn on it
  const LONG_ROAD = {
    c: RoadClass.PRIMARY,
    n: 'Storgatan',
    p: Array.from({ length: 91 }, (_, i) => [0, 900 - i * 20]).flat(),
  };
  const PRIMARY_LIMIT_MS = 13.9;
  const spawned = (paceRnd?: () => number) => {
    const f = fleet({ r: [LONG_ROAD] }, undefined, undefined, undefined, {}, paceRnd);
    for (let i = 0; i < 30; i++) f.cars.spawnTraffic(null);
    return { ...f, traffic: f.cars.cars as TrafficCar[] };
  };
  /** A volvo on LONG_ROAD heading north, `t` m from its south end, keeping `pace`. */
  const onRoad = (t: number, pace: number) => trafficCar('volvo', 0, 900 - t, t, pace);

  it('gives each driver a pace from 0.85 to 1.1 of the limit, the same for the same seed', () => {
    const a = spawned(makeRnd(4117)).traffic.map(c => c.pace),
      b = spawned(makeRnd(4117)).traffic.map(c => c.pace);
    expect(a.length).toBeGreaterThan(20);
    for (const p of a) {
      expect(p).toBeGreaterThanOrEqual(0.85);
      expect(p).toBeLessThan(1.1);
    }
    expect(new Set(a).size).toBe(a.length); // each driver their own
    expect(b).toEqual(a);
  });

  it("rolls the pace on its own stream, so the game's rolls and the cars it spawns stay as they were", () => {
    const without = spawned(),
      with_ = spawned(makeRnd(4117));
    expect(with_.rolls()).toBe(without.rolls());
    expect(with_.traffic.map(c => [c.x, c.z, c.type])).toEqual(without.traffic.map(c => [c.x, c.z, c.type]));
    for (const c of without.traffic) expect(c.pace).toBe(1);
  });

  it("drives at its pace's share of the limit", () => {
    for (const pace of [0.9, 1.05]) {
      const { cars } = fleet({ r: [LONG_ROAD] });
      const c = onRoad(100, pace);
      cars.add(c);
      for (let t = 0; t < 8; t += DT) cars.updateTraffic(c, DT);
      expect(c.v).toBeCloseTo(Math.min(PRIMARY_LIMIT_MS * pace, c.T.max), 5);
    }
  });

  it('follows a slower car ahead at its speed, without stopping or driving through it', () => {
    const { cars } = fleet({ r: [LONG_ROAD] });
    const slow = onRoad(130, 0.85),
      fast = onRoad(100, 1.1);
    cars.add(slow);
    cars.add(fast);
    let minV = Infinity;
    for (let t = 0; t < 30; t += DT) {
      cars.updateTraffic(slow, DT);
      cars.updateTraffic(fast, DT);
      if (t > 3) minV = Math.min(minV, fast.v);
    }
    const gap = Math.hypot(slow.x - fast.x, slow.z - fast.z);
    expect(gap).toBeGreaterThan(5); // behind it, not through it
    expect(gap).toBeLessThan(11); // caught up, and keeping to it
    expect(fast.v).toBeCloseTo(slow.v, 1);
    expect(minV).toBeGreaterThan(5); // no stop-and-go behind it
    expect(fast.ghost).toBe(0);
  });

  it('stops for the slower car once it stands, and drives through it only after 6 s', () => {
    const { cars } = fleet({ r: [LONG_ROAD] });
    const slow = onRoad(130, 0.85),
      fast = onRoad(100, 1.1);
    cars.add(slow);
    cars.add(fast);
    for (let t = 0; t < 30; t += DT) {
      cars.updateTraffic(slow, DT);
      cars.updateTraffic(fast, DT);
    } // following it
    slow.pace = 0; // its driver stops
    let blockedAt = -1,
      ghostAt = -1,
      gapStopped = 0;
    for (let t = 0; t < 12 && ghostAt < 0; t += DT) {
      cars.updateTraffic(slow, DT);
      cars.updateTraffic(fast, DT);
      if (blockedAt < 0 && fast.blocked > 0) blockedAt = t;
      if (fast.ghost > 0) ghostAt = t;
      else if (fast.v === 0) gapStopped = Math.hypot(slow.x - fast.x, slow.z - fast.z);
    }
    expect(blockedAt).toBeGreaterThanOrEqual(0);
    expect(gapStopped).toBeGreaterThan(5); // stopped behind it
    expect(gapStopped).toBeLessThan(11);
    expect(ghostAt - blockedAt).toBeGreaterThan(5);
    expect(ghostAt - blockedAt).toBeLessThan(6.5);
  });

  it('stops for a car sliding back towards it, wherever its nose points', () => {
    const { cars } = fleet({ r: [LONG_ROAD] });
    const c = onRoad(100, 1);
    cars.add(c);
    for (let t = 0; t < 3; t += DT) cars.updateTraffic(c, DT); // up to speed, heading north
    // the player's car 8 m ahead, its nose north, away from traffic, but sliding south towards it at 3 m/s
    const spun = car('saab', c.x + Math.sin(c.h) * 8, c.z - Math.cos(c.h) * 8, c.h, CarMode.PLAYER);
    spun.vh = c.h + Math.PI;
    spun.v = 3;
    cars.add(spun);
    for (let t = 0; t < 3; t += DT) cars.updateTraffic(c, DT);
    expect(c.v).toBe(0);
  });
});

describe('traffic and people walking', () => {
  // who stands in the road: a pedestrian from the crowd, or you on foot
  const Walker = { SOMEONE: 'someone', YOU: 'you' } as const;
  type Walker = (typeof Walker)[keyof typeof Walker];
  // a traffic car up to speed, and someone `ahead` m in front of it and `side` m to its right (its left is (-cos h, -sin h))
  const withWalker = (ahead: number, side: number, down = false, who: Walker = Walker.SOMEONE) => {
    const { cars, walkers, player, you } = fleet();
    const c = trafficCar('volvo', 0, 500, 400);
    cars.add(c);
    for (let t = 0; t < 3; t += DT) cars.updateTraffic(c, DT); // up to speed
    const fx = Math.sin(c.h),
      fz = -Math.cos(c.h);
    const at = { x: c.x + fx * ahead - fz * side, z: c.z + fz * ahead + fx * side };
    if (who === Walker.YOU) Object.assign(player, at);
    else walkers.push({ ...at, down });
    return { cars, c, you, walker: who === Walker.YOU ? player : walkers[0]! };
  };

  it.each([Walker.SOMEONE, Walker.YOU])(
    'stops for %s in its lane rather than push them along, and drives on once they have crossed',
    who => {
      const { cars, c, walker } = withWalker(8, 0.5, false, who);
      for (let t = 0; t < 2; t += DT) cars.updateTraffic(c, DT);
      expect(c.v).toBe(0);
      // they step on across, to 3 m on its right: clear of its path, and of its driver's door, where it waits for you
      walker.x += Math.cos(c.h) * 2.5;
      walker.z += Math.sin(c.h) * 2.5;
      for (let t = 0; t < 1; t += DT) cars.updateTraffic(c, DT);
      expect(c.v).toBeGreaterThan(1);
    },
  );

  it('stops for you on a horse in its lane, but not for you in your car, which it sees among the cars', () => {
    const onHorse = withWalker(8, 0.5, false, Walker.YOU);
    onHorse.you.riding = true;
    for (let t = 0; t < 2; t += DT) onHorse.cars.updateTraffic(onHorse.c, DT);
    expect(onHorse.c.v).toBe(0);
    // in your car where you stand: the car, not you, is what it stops for (none here, so it drives on)
    const inCar = withWalker(8, 0.5, false, Walker.YOU);
    inCar.you.riding = inCar.you.inCar = true;
    const v = inCar.c.v;
    inCar.cars.updateTraffic(inCar.c, DT);
    expect(inCar.c.v).toBeGreaterThanOrEqual(v);
  });

  it('stops short of someone standing in its lane on a main road, from its top speed there', () => {
    const { cars, c, walker } = withWalker(40, 0);
    let nearestM = Infinity;
    for (let t = 0; t < 5; t += DT) {
      cars.updateTraffic(c, DT);
      nearestM = Math.min(nearestM, c.z - walker.z); // it drives north: negative once past them
    }
    expect(c.v).toBe(0);
    expect(nearestM).toBeGreaterThan(c.T.lengthM / 2 + PERSON_RADIUS_M); // its bumper never touches them
  });

  it('drives on past someone on the pavement, and past someone lying knocked over', () => {
    for (const w of [withWalker(8, 2.2), withWalker(8, 0, true)]) {
      const v = w.c.v;
      w.cars.updateTraffic(w.c, DT);
      expect(w.c.v).toBeGreaterThanOrEqual(v);
    }
  });

  it.each([Walker.SOMEONE, Walker.YOU])(
    'drives on past %s on the pavement beyond a bend, straight ahead but in no road',
    who => {
      const { cars, walkers, player } = fleet({ r: [{ ...STREET, p: [-600, 0, 0, 0, 0, -600] }] });
      const c = trafficCar('volvo', -30, 0, 570);
      cars.add(c);
      const at = { x: 3.8, z: 1 }; // 3.8 m off the second leg
      if (who === Walker.YOU) Object.assign(player, at);
      else walkers.push(at);
      let stoodS = 0;
      for (let t = 0; t < 8; t += DT) {
        cars.updateTraffic(c, DT);
        stoodS = Math.max(stoodS, c.blocked);
      }
      expect(stoodS).toBe(0);
    },
  );
});

describe('traffic and you at its door (#1763)', () => {
  // a traffic car standing 400 m along the main road, heading north, and you `side` metres to its left (its driver's side)
  const standing = (side: number) => {
    const { cars, player } = fleet();
    const c = trafficCar('volvo', 0, 500, 400);
    cars.add(c);
    cars.updateTraffic(c, 0); // the first frame puts it in its lane
    player.x = c.x - Math.cos(c.h) * side;
    player.z = c.z - Math.sin(c.h) * side;
    return { cars, c, player };
  };

  it('waits for you at its driver’s door, so you can take it', () => {
    const { cars, c } = standing(1.5);
    for (let t = 0; t < 2; t += DT) cars.updateTraffic(c, DT);
    expect(c.v).toBe(0);
  });

  it('pulls away from you a few metres off its side', () => {
    const { cars, c } = standing(5);
    for (let t = 0; t < 2; t += DT) cars.updateTraffic(c, DT);
    expect(c.v).toBeGreaterThan(0);
  });

  it('stops for go traffic, which stands you at its driver’s door, and waits there for you', () => {
    const { cars, c, player } = standing(50);
    for (let t = 0; t < 3; t += DT) cars.updateTraffic(c, DT); // up to speed
    const at = cars.stopNearestTraffic(player)!;
    expect(c.v).toBe(0);
    expect(Math.hypot(at.x - (c.x - Math.cos(c.h) * 1.8), at.z - (c.z - Math.sin(c.h) * 1.8))).toBeLessThan(1e-9);
    player.x = at.x;
    player.z = at.z;
    for (let t = 0; t < 2; t += DT) cars.updateTraffic(c, DT);
    expect(c.v).toBe(0);
  });

  it('has nowhere to send go traffic without traffic', () => {
    const { cars, player } = fleet();
    expect(cars.stopNearestTraffic(player)).toBeNull();
  });

  it('drives on past you when it is already faster than 6 m/s', () => {
    const { cars, c, player } = standing(50);
    for (let t = 0; t < 3; t += DT) cars.updateTraffic(c, DT); // up to speed
    expect(c.v).toBeGreaterThan(6);
    // you step up to its door as it passes
    player.x = c.x - Math.cos(c.h) * 1.5;
    player.z = c.z - Math.sin(c.h) * 1.5;
    const v = c.v;
    cars.updateTraffic(c, DT);
    expect(c.v).toBeGreaterThanOrEqual(v);
  });
});

describe('parkCars', () => {
  it('parks cars along the kerb of streets, at least 7 m apart', () => {
    const { cars } = fleet({ r: [STREET] });
    cars.parkCars();
    const kerbM = ROAD_WIDTH_M[RoadClass.STREET] / 2 + 1.35;
    expect(cars.cars.length).toBeGreaterThan(10);
    for (const c of cars.cars) {
      expect(c.mode).toBe('parked');
      expect(Math.abs(c.z)).toBeCloseTo(kerbM);
      for (const o of cars.cars) if (o !== c) expect(Math.hypot(o.x - c.x, o.z - c.z)).toBeGreaterThanOrEqual(7);
    }
  });

  it('parks none on a crossing road, only on the street whose kerb it picked', () => {
    const { cars } = fleet({ r: [MAIN_ROAD, STREET] });
    cars.parkCars();
    expect(cars.cars.length).toBeGreaterThan(10);
    for (const c of cars.cars)
      expect(Math.abs(c.x)).toBeGreaterThan(ROAD_WIDTH_M[RoadClass.PRIMARY] / 2 + PARK_HALF_LENGTH_M); // not even the car's end on the asphalt
  });

  it('parks only where canPark allows', () => {
    const { cars } = fleet({ r: [STREET] }, (_x, z) => z < 0); // as if the south side of the street were pavement
    cars.parkCars();
    expect(cars.cars.length).toBeGreaterThan(5);
    for (const c of cars.cars) expect(c.z).toBeLessThan(0);
  });

  it('replaces a sold car with one parked out of sight', () => {
    const { cars } = fleet({ r: [STREET] });
    cars.parkCars();
    const sold = cars.cars.pop()!,
      before = cars.cars.length,
      you = { x: 0, z: 0 };
    cars.replaceSold(sold, you);
    expect(cars.cars.length).toBe(before + 1);
    const c = cars.cars[before]!;
    expect(c.mode).toBe('parked');
    expect(Math.hypot(c.x - you.x, c.z - you.z)).toBeGreaterThanOrEqual(260);
  });

  it('parks no replacement in sight of you', () => {
    const { cars } = fleet({ r: [STREET] }, (x, z) => Math.hypot(x, z) < 260); // only spots within sight are free
    cars.parkCars();
    const sold = cars.cars.pop()!,
      before = cars.cars.length;
    cars.replaceSold(sold, { x: 0, z: 0 });
    expect(cars.cars.length).toBe(before);
  });

  it('parks no replacement for a car you took from traffic, which was already replaced', () => {
    const { cars } = fleet({ r: [MAIN_ROAD, STREET] }), // traffic on the main road, parking on the street
      you = { x: 0, z: 0 },
      taken = cars.spawnTraffic(null)!,
      before = cars.cars.length;
    cars.replaceTaken(taken, you);
    expect(cars.cars.length).toBe(before + 1);
    cars.remove(taken);
    cars.replaceSold(taken, you);
    expect(cars.cars.length).toBe(before);
  });

  it('parks none along a primary road', () => {
    const { cars } = fleet();
    cars.parkCars();
    expect(cars.cars).toEqual([]);
  });
});

describe('the car command', () => {
  const MODELS = new Map<string, CarType>([
    ['volvo240', 'volvo'],
    ['traktor', 'traktor'],
  ]);
  const volvoRed = specFor('volvo').cols[0]!;
  // a name two paints share, only one of them the Volvo's own; and a special paint
  const PAINTS = new Map<string, readonly string[]>([
    ['röd', ['#010101', volvoRed]],
    ['guldmetallic', ['#d9c25a']],
  ]);
  const withCommand = (o: Parameters<typeof fleet>[0] = undefined) => {
    const f = fleet(o),
      c = new Commands();
    f.cars.registerCommands(
      c,
      MODELS,
      PAINTS,
      () => 0,
      x => x.T.name,
      makeRnd(1),
    );
    return { ...f, c };
  };

  it('parks a car of that model next to you, already yours, in one of its own paints', () => {
    const { cars, log, player, c } = withCommand();
    expect(c.run('car Volvo240')).toBe('Parked a ' + specFor('volvo').name + ' next to you.');
    const parked = cars.cars.at(-1)!;
    expect(parked.keeper).toBe('player');
    expect(Math.hypot(parked.x - player.x, parked.z - player.z)).toBeCloseTo(3.5);
    expect(log.models.at(-1)).toBe('volvo240');
    expect(specFor('volvo').cols).toContain(log.colours.at(-1)); // one of the type's own, rolled by the command
    c.run('car traktor');
    expect(log.models.at(-1)).toBeUndefined(); // a type: main.ts picks one of its models
  });

  it('parks nothing while you ride, and says to get off what you ride first', () => {
    const { cars, you, c } = withCommand(),
      before = cars.cars.length;
    you.riding = true; // on a horse
    expect(c.run('car volvo240')).toBe('Get off the horse first.');
    expect(cars.cars).toHaveLength(before);
  });

  it("parks someone's car, not yours, with someones, in any order: taking it is a theft", () => {
    const { cars, c } = withCommand();
    expect(c.run('car someones volvo240')).toBe("Parked someone's " + specFor('volvo').name + ' next to you.');
    expect(cars.cars.at(-1)!.keeper).toBe(Keeper.VILLAGE);
    c.run('car volvo240 guldmetallic someones');
    expect(cars.cars.at(-1)!.keeper).toBe(Keeper.VILLAGE);
  });

  it('parks a tractor in John Deere green every time, and in another of its paints when you name one', () => {
    const [green, red] = specFor('traktor').cols as [string, string];
    const { cars, log } = fleet(),
      c = new Commands();
    cars.registerCommands(
      c,
      MODELS,
      new Map([['röd', [volvoRed, red]]]),
      () => 0,
      x => x.T.name,
      makeRnd(1),
    );
    for (let i = 0; i < 12; i++) {
      c.run('car traktor');
      expect(log.colours.at(-1)).toBe(green);
    }
    c.run('car traktor röd');
    expect(log.colours.at(-1)).toBe(red);
  });

  it('parks a car of that model in that paint', () => {
    const { log, c } = withCommand();
    expect(c.run('car volvo240 guldmetallic')).toBe(
      'Parked a ' + specFor('volvo').name + ' in guldmetallic next to you.',
    );
    expect(log.models.at(-1)).toBe('volvo240');
    expect(log.colours.at(-1)).toBe('#d9c25a');
  });

  it('rolls the model when only a paint is given, and both when neither is', () => {
    const { log, c } = withCommand();
    c.run('car guldmetallic');
    expect(['volvo240', undefined]).toContain(log.models.at(-1)); // traktor, a type: main.ts picks one of its models
    expect(log.colours.at(-1)).toBe('#d9c25a');
    c.run('car');
    expect(log.models).toHaveLength(2);
    expect(log.colours.at(-1)).toBeDefined(); // rolled by the command, so addCar needn't
  });

  it("picks with its own stream, not the game's, and a different seed gives different models (#908)", () => {
    const picks = (seed: number) => {
      const f = fleet(undefined),
        c = new Commands();
      f.cars.registerCommands(
        c,
        new Map<string, CarType>([...MODELS, ['volvo240b', 'volvo'], ['volvo240c', 'volvo']]),
        PAINTS,
        () => 0,
        x => x.T.name,
        makeRnd(seed),
      );
      const before = f.rolls();
      for (let k = 0; k < 12; k++) c.run('car');
      expect(f.rolls()).toBe(before);
      return f.log.models.join();
    };
    expect(picks(1)).toBe(picks(1));
    expect(picks(1)).not.toBe(picks(2));
  });

  it('paints the tractor like any car, now that its model has a paint part (#1065)', () => {
    const { log, c } = withCommand();
    expect(c.run('car traktor guldmetallic')).toBe(
      'Parked a ' + specFor('traktor').name + ' in guldmetallic next to you.',
    );
    expect(log.models.at(-1)).toBeUndefined(); // a type: main.ts picks one of its models
    expect(log.colours.at(-1)).toBe('#d9c25a');
  });

  it('rolls a type once, not again for its model, when both are on the list (#662)', () => {
    const f = fleet(undefined),
      c = new Commands();
    f.cars.registerCommands(
      c,
      new Map([...MODELS, ['jd6820', 'traktor']]),
      PAINTS,
      () => 0,
      x => x.T.name,
      makeRnd(1),
    );
    for (let k = 0; k < 30; k++) c.run('car');
    expect(f.log.models).not.toContain('jd6820'); // the tractor comes as its type, which picks its model
    expect(c.run('car jd6820')).toContain('Parked'); // named, it still parks
    expect(c.run('car jd6820 guldmetallic')).toContain('Parked'); // the model asked for, by name, takes a paint too
  });

  it('with drop, takes away the car it parked on the same spot before, but not one moved off it', () => {
    const f = fleet(undefined),
      c = new Commands(),
      dropped: unknown[] = [];
    f.cars.registerCommands(
      c,
      MODELS,
      PAINTS,
      () => 0,
      x => x.T.name,
      makeRnd(1),
      car => {
        dropped.push(car);
        f.cars.remove(car);
      },
    );
    const count = f.cars.cars.length;
    c.run('car volvo240 someones');
    const first = f.cars.cars.at(-1)!;
    c.run('car volvo240 someones'); // a mode run twice, as E at Bakgården after ?mode=witness
    expect(dropped).toEqual([first]);
    expect(f.cars.cars.length).toBe(count + 1);
    const second = f.cars.cars.at(-1)!;
    second.x += 10; // driven off the spot
    c.run('car volvo240');
    expect(dropped).toEqual([first]);
    expect(f.cars.cars).toContain(second);
  });

  it('with drop, keeps a car it parked that someone got into, even left back on its spot', () => {
    const f = fleet(undefined),
      c = new Commands(),
      dropped: unknown[] = [];
    f.cars.registerCommands(
      c,
      MODELS,
      PAINTS,
      () => 0,
      x => x.T.name,
      makeRnd(1),
      car => {
        dropped.push(car);
        f.cars.remove(car);
      },
    );
    c.run('car volvo240');
    const driven = f.cars.cars.at(-1)!;
    driven.mode = CarMode.PLAYER; // got in, as actions.ts does
    driven.mode = CarMode.IDLE; // and out again where it was parked, as leaveCar does
    c.run('car volvo240');
    expect(dropped).toEqual([]);
    expect(f.cars.cars).toContain(driven);
  });

  it("takes the car's own of the paints a name shares", () => {
    const { log, c } = withCommand();
    c.run('car volvo240 röd');
    expect(log.colours.at(-1)).toBe(volvoRed);
  });

  it('takes the paint before the model too, but not two of either', () => {
    const { log, c } = withCommand();
    expect(c.run('car röd volvo240')).toBe('Parked a ' + specFor('volvo').name + ' in röd next to you.');
    expect(log.models).toEqual(['volvo240']);
    expect(log.colours).toEqual([volvoRed]);
    expect(c.run('car guldmetallic röd')).toContain('No model called röd.');
    expect(c.run('car volvo240 traktor')).toContain('No paint called traktor.');
    expect(log.models).toHaveLength(1);
  });

  it('says in help that the order is free, and names the models and the paints apart', () => {
    expect(withCommand().c.run('help car')).toBe(
      'car [model] [paint] [owner]: park a car next to you\n' +
        '  - model (optional): traktor|volvo240 (traktor is a car type, which picks its model)\n' +
        '  - paint (optional): guldmetallic|röd\n' +
        '  - owner (optional): someones\n' +
        'Give the model and paint in either order, or one, or neither: what is left out is randomized. It is yours, unless you add ' +
        'someones: then taking it is a theft, for whoever sees it.\n' +
        'Examples:\n  car\n  car volvo240\n  car guldmetallic\n  car volvo240 guldmetallic\n  car volvo240 someones',
    );
  });

  it('refuses a name it does not know, and Tab offers the models and paints it does', () => {
    const { c } = withCommand();
    expect(c.run('car lada')).toBe(
      'No model called lada. Pick one of: traktor, volvo240. No paint called lada. Pick one of: guldmetallic, röd. No owner called lada. Pick one of: someones. Usage: car [model] [paint] [owner]',
    );
    expect(c.complete('car ')).toEqual(['guldmetallic', 'röd', 'someones', 'traktor', 'volvo240']);
    expect(c.complete('car volvo240 ')).toEqual(['guldmetallic', 'röd', 'someones']);
    expect(c.complete('car röd ')).toEqual(['someones', 'traktor', 'volvo240']);
  });

  it('gets no replacement when it is sold, so the cheat adds no cars to the village', () => {
    const { cars, c } = withCommand({ r: [STREET] });
    c.run('car volvo240');
    const sold = cars.cars.pop()!;
    cars.replaceSold(sold, { x: 0, z: 0 });
    expect(cars.cars).toEqual([]);
  });
});

describe("Skroten's lot", () => {
  // two spots side by side, as close as the yard's fresh row puts them, far from the fixture's player at (0, -800);
  // the parked cars roll no paint, so their colour is the type's first
  const LOT: CarForSale[] = [
    { x: 100, z: 0, h: 0.5, type: 'volvo', model: 'volvo240', colour: '#123456', kr: 2000 },
    { x: 102.9, z: 0, h: 0.5, type: 'saab', model: 'micra-k11', colour: '#654321', kr: 1000 },
  ];

  it('parks each car for sale on its spot at its price, and selling one back parks no replacement', () => {
    const { cars, log } = fleet({ r: [STREET] });
    cars.parkForSale(LOT);
    expect(cars.cars.map(c => [c.type, c.x, c.z, c.h, c.mode, c.saleKr])).toEqual([
      ['volvo', 100, 0, 0.5, 'parked', 2000],
      ['saab', 102.9, 0, 0.5, 'parked', 1000],
    ]);
    expect(log.models).toEqual(['volvo240', 'micra-k11']);
    const sold = cars.cars.pop()!;
    cars.replaceSold(sold, { x: 0, z: 0 });
    expect(cars.cars.length).toBe(1);
  });
});

describe('hedges, fences and walls round the plots', () => {
  // a hedge across the main road at z 700, and a stone wall along its middle from z 600 to 500
  const index = new BoundaryIndex([
    { kind: BoundaryKind.HEDGE, p: [-20, 700, 20, 700], inward: 1 },
    { kind: BoundaryKind.WALL, p: [0, 600, 0, 500], inward: 1 },
  ]);
  const touching = (x: number, z: number, r: number) => index.touching(x, z, r);

  it('lets a car through a hedge, losing some speed, never pushed out', () => {
    const { cars, log } = fleet(undefined, undefined, touching);
    const c = car('volvo', 0, 720, 0, CarMode.PLAYER);
    c.v = 14; // 50 km/h, north, on the throttle through the hedge at z 700
    driveFor(cars, c, 2, 1, 0, false);
    const free = car('volvo', 300, 720, 0, CarMode.PLAYER);
    free.v = 14;
    driveFor(cars, free, 2, 1, 0, false);
    expect(c.z).toBeLessThan(690); // through
    expect(c.v).toBeLessThan(free.v);
    expect(c.v).toBeGreaterThan(free.v * 0.75); // on the throttle, it keeps most
    expect(log.crashes).toEqual([]);
  });

  it('slows a car that drives into a hedge from its street side too', () => {
    // the same hedge, its plot to the north: the car at z 720 comes at it from the street
    const street = new BoundaryIndex([{ kind: BoundaryKind.HEDGE, p: [-20, 700, 20, 700], inward: -1 }]);
    const { cars } = fleet(undefined, undefined, (x, z, r) => street.touching(x, z, r));
    const c = car('volvo', 0, 720, 0, CarMode.PLAYER);
    c.v = 14;
    driveFor(cars, c, 2, 1, 0, false);
    const free = car('volvo', 300, 720, 0, CarMode.PLAYER);
    free.v = 14;
    driveFor(cars, free, 2, 1, 0, false);
    expect(c.z).toBeLessThan(690);
    expect(c.v).toBeLessThan(free.v);
  });

  it('keeps more of a car’s speed along a hedge than another car or a house would, and the hardest kind wins', () => {
    const body = (z: number) => car('volvo', 0, z, 0, CarMode.PLAYER);
    const inHedge = boundaryKeep(body(700), touching),
      onWall = boundaryKeep(body(550), touching);
    expect(inHedge).toBeGreaterThan(0.05); // car against car
    expect(inHedge).toBeLessThan(1);
    expect(onWall).toBeLessThan(inHedge); // a stone wall is harder
    expect(onWall).toBeGreaterThan(0.05);
    expect(boundaryKeep(body(800), touching)).toBe(1);
  });

  it('slows a car in a field’s stone wall as in a plot’s, and less in a roundpole fence', () => {
    const fields = new BoundaryIndex([
      { kind: BoundaryKind.FIELD_WALL, p: [0, 600, 0, 500], inward: 1 },
      { kind: BoundaryKind.ROUNDPOLE, p: [-20, 700, 20, 700], inward: 1 },
    ]);
    const keep = (z: number, at: BoundaryIndex) =>
      boundaryKeep(car('volvo', 0, z, 0, CarMode.PLAYER), (x, y, r) => at.touching(x, y, r));
    expect(keep(550, fields)).toBeCloseTo(keep(550, index));
    expect(keep(700, fields)).toBeGreaterThan(keep(550, fields));
    expect(keep(700, fields)).toBeLessThan(1);
    expect(keep(800, fields)).toBe(1);
  });
});

describe('the flat command', () => {
  it('bursts a tyre of the car you drive, mends it with off, and asks you to get in a car on foot', () => {
    const c = new Commands(),
      driven = car('volvo', 0, 800, 0, CarMode.PLAYER);
    registerFlatTyreCommand(c, () => driven);
    expect(c.run('flat rear-left')).toBe('Flat tyre: rear-left.');
    expect(driven.flat).toBe(WHEEL.REAR_LEFT);
    expect(c.run('flat off')).toBe('Tyres whole.');
    expect(driven.flat).toBe(NO_FLAT);
    const onFoot = new Commands();
    registerFlatTyreCommand(onFoot, () => null);
    expect(onFoot.run('flat front-left')).toBe('Get in a car first.');
  });
});

describe('a car at a jetty (#2602)', () => {
  // the lake north of z = 0, its bed 1.2 m under the level at 0, the shore south of it at 0.2 m; a deck 3 m wide out
  // north from the shore over 20 m of it, its top 0.4 m over the water (angle π turns its v north)
  const decks = new Decks([{ x: 0, z: 0, angle: Math.PI, planks: [{ u0: -1.5, u1: 1.5, v0: -1, v1: 20 }] }], () => 0);
  const groundAt = (x: number, z: number) => decks.deckAt(x, z) ?? (z < 0 ? -1.2 : 0.2);
  const offDeck = (o: { x: number; z: number }, x0: number, z0: number, above: number) =>
    decks.keepOff(o, x0, z0, groundAt(x0, z0) + above);
  const AWAY = { r: [{ c: RoadClass.STREET, n: 'Slättsjövägen', p: [-600, 800, 600, 800] }] };
  const atJetty = (withDecks: boolean) =>
    fleet(AWAY, undefined, undefined, undefined, {
      groundAt,
      canLaunch: () => false,
      offDeck: withDecks ? offDeck : undefined,
    });

  it("stops a car wading in the lake at the deck's side, with no crash, and it never gets up onto it", () => {
    const { cars, log } = atJetty(true);
    const c = car('volvo', 5, -10, -Math.PI / 2, CarMode.PLAYER); // in the lake east of the deck, nose west at it
    c.v = 2.5;
    for (let t = 0; t < 3; t += DT) {
      cars.drive(c, 1, 0, false, DT, true);
      expect(decks.onDeck(c.x - c.T.lengthM / 2, c.z)).toBe(false); // its nose, west of it
    }
    const side = 1.5 + c.T.lengthM / 2; // where the nose meets the side
    expect(c.x).toBeGreaterThan(side);
    expect(c.x).toBeLessThan(side + 0.1);
    expect(Math.abs(c.v)).toBeLessThan(2); // held there, as by a wall: what full throttle adds back each step
    expect(log.crashes).toHaveLength(0);
  });

  it.each([
    ['along it', 3, -0.15],
    ['at 45°', 5, -Math.PI / 4],
  ])("keeps its corners out from under the deck's side when driven into it %s", (_, x0, h) => {
    const { cars } = atJetty(true);
    const c = car('volvo', x0, -8, h, CarMode.PLAYER); // in the lake east of the deck, nose north-west at it
    c.v = 2.5;
    let nearest = Infinity; // the westmost any corner got
    for (let t = 0; t < 4; t += DT) {
      cars.drive(c, 1, 0, false, DT, true);
      for (const end of [-1, 1])
        for (const side of [-1, 1]) {
          const along = (end * c.T.lengthM) / 2,
            out = (side * c.T.widthM) / 2,
            x = c.x + Math.sin(c.h) * along + Math.cos(c.h) * out,
            z = c.z - Math.cos(c.h) * along + Math.sin(c.h) * out;
          expect(decks.onDeck(x, z)).toBe(false);
          nearest = Math.min(nearest, x);
        }
    }
    expect(nearest).toBeLessThan(1.6); // it did reach the side
  });

  it('drives onto the deck from the shore', () => {
    const { cars } = atJetty(true);
    const c = car('volvo', 0, 6, 0, CarMode.PLAYER); // on the shore south of the deck, nose north along it
    driveFor(cars, c, 2, 1, 0, false, true);
    expect(decks.onDeck(c.x, c.z)).toBe(true);
  });

  it('drives off its far end at speed just as it would with no deck rule: no jolt, no braking, no crash', () => {
    const run = (withDecks: boolean) => {
      const { cars, log } = atJetty(withDecks);
      const c = car('volvo', 0, -15, 0, CarMode.PLAYER); // on the deck, 5 m from its end, nose north
      c.v = 20;
      const path: number[] = [];
      for (let t = 0; t < 1.5; t += DT) {
        cars.drive(c, 1, 0, false, DT, true);
        path.push(c.x, c.z, c.v);
      }
      expect(log.crashes).toHaveLength(0);
      return path;
    };
    const path = run(true);
    expect(path.at(-2)!).toBeLessThan(-25); // well out past the end
    expect(path).toEqual(run(false));
  });

  it('never holds a car on the deck whose nose swings out over the side', () => {
    const run = (withDecks: boolean) => {
      const c = car('volvo', 0, -10, 0.6, CarMode.PLAYER); // on the deck, nose north-east, turning further
      c.v = 1;
      driveFor(atJetty(withDecks).cars, c, 0.5, 1, 1, false, true);
      expect(decks.onDeck(c.x, c.z)).toBe(true);
      expect(decks.onDeck(c.x + (Math.sin(c.h) * c.T.lengthM) / 2, c.z)).toBe(false); // its nose, out over the water
      return [c.x, c.z, c.v];
    };
    expect(run(true)).toEqual(run(false));
  });

  it('lets a car in the air come down on the deck from over the water', () => {
    const { cars } = atJetty(true);
    const c = car('volvo', 6, -10, -Math.PI / 2, CarMode.PLAYER); // over the lake east of the deck, flying west at it
    c.air = 3;
    c.v = 15;
    driveFor(cars, c, 0.4, 0, 0, false, true);
    expect(decks.onDeck(c.x, c.z)).toBe(true);
  });
});

describe('the cargo moped', () => {
  it('reaches 30 km/h, never drifts, turns tight at walking pace and brakes to a stop', () => {
    const { cars } = fleet({ r: [MAIN_ROAD] });
    const c = car('flakmoped', 0, 300, 0, CarMode.PLAYER);
    driveFor(cars, c, 20, 1, 0, false, true);
    expect(c.v * 3.6).toBeGreaterThan(28);
    expect(c.v * 3.6).toBeLessThanOrEqual(30.1);
    driveFor(cars, c, 0.5, 1, 1, true, true); // brake and full lock at speed: a car would start a drift
    expect(c.drift).toBe(0);
    driveFor(cars, c, 10, 0, 0, true, true);
    expect(c.v).toBeCloseTo(0, 1);
    driveFor(cars, c, 1, 1, 1, false, true);
    expect(c.yr).toBeGreaterThan(0.6); // rad/s: a few metres of turning circle at walking pace
  });
});
