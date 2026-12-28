// A moose herd for the tests: flat dry ground with a configurable lake (north of LAKE_Z by default), a road along x
// at z = 0, and an optional solid region; no cars until a test adds them. Mirrors cat-colony.ts.
import { describe, expect, it } from 'vitest';
import { MOOSE_HALF_LENGTH_M } from '#game/cast/moose';
import {
  FLEE_MS,
  FLEE_S,
  HIT_COOL_S,
  MOOSE_FAR,
  MOOSE_MAX,
  MOOSE_MAX_COARSE,
  MOOSE_R_M,
  type Moose,
  type MooseDeps,
  MooseHerd,
  MooseState,
  ROAD_BAND_M,
  ROAD_KEEP_M,
  SHORE_BAND_M,
  WALK_MS,
  YARD_KEEP_M,
  YARD_SPAWN_KEEP_M,
} from '#game/moose';
import { bodyRadius, type CarBody, nearestBetweenSpines, nearestOnSpine } from '#game/sim/car-body';
import { nearYard, YARD, yardToWorld } from '#game/skroten-yard';

const STEP_S = 1 / 30;
const LAKE_Z = 30; // water north of this line (m)
const HOUSE_NEAR_M = 30; // how near a house nearHouse sees one (m)
const ROAD_HALF_M = 3; // the road along x at z = 0: half its width (m)

type World = {
  water?: (x: number, z: number) => boolean;
  solid?: (x: number, z: number) => boolean;
  houses?: { x: number; z: number }[]; // buildings as points: nearHouse finds one within HOUSE_NEAR_M
  road?: (x: number, z: number) => { d: number; ri: number };
  coarse?: boolean;
};

/** A world with lakeside and roadside habitat around the origin, unless overridden. */
function habitatWorld(over: World = {}) {
  const water = over.water ?? ((_x: number, z: number) => z > LAKE_Z);
  const solid = over.solid ?? (() => false);
  const road = over.road ?? ((_x: number, z: number) => ({ d: Math.abs(z) - ROAD_HALF_M, ri: 0 }));
  const hits: { m: Moose; car: CarBody }[] = [];
  const drive = { cars: [] as CarBody[] };
  const deps: MooseDeps = {
    inWater: water,
    nearestRoad: (x, z, out) => {
      const r = road(x, z);
      if (out) {
        out.d = r.d;
        out.ri = r.ri;
        return out;
      }
      return { ...r };
    },
    collide: (o, _r) => solid(o.x, o.z),
    nearHouse: (x, z) => (over.houses ?? []).some(h => Math.hypot(h.x - x, h.z - z) < HOUSE_NEAR_M),
    nearYard,
    bounds: [-1100, -1100, 1100, 1100],
    coarse: over.coarse ?? false,
    cars: drive.cars,
    hit: (m, car) => {
      hits.push({ m, car });
    },
  };
  const herd = new MooseHerd(deps);
  const run = (T: { x: number; z: number }, s: number) => {
    for (let n = Math.round(s / STEP_S); n > 0; n--) herd.update(T, STEP_S);
  };
  return { herd, deps, hits, drive, water, solid, road, run };
}

/** A world with no moose habitat at all: nothing spawns unless a test places a moose itself. */
function openWorld() {
  return habitatWorld({
    water: () => false,
    road: () => ({ d: 1e9, ri: -1 }),
  });
}

function mooseAt(x: number, z: number, over: Partial<Moose> = {}): Moose {
  return {
    x,
    z,
    h: 0,
    state: MooseState.GRAZE,
    t: 100,
    speed: 0,
    want: 0,
    phase: 0,
    hitCool: 0,
    size: 1,
    ...over,
  };
}

/** A car body as long as it is wide, so its spine is a point and overlap is plain distance. */
function carAt(x: number, z: number, over: Partial<CarBody> = {}): CarBody {
  return { x, z, h: 0, T: { lengthM: 1.8, widthM: 1.8 }, ...over };
}

// habitat as the herd's rule defines it: dry and near water (lakeside) or off the carriageway but near a road (roadside)
const lakeside = (_x: number, z: number) => z < LAKE_Z && LAKE_Z - z < SHORE_BAND_M;
const roadside = (_x: number, z: number) => {
  const d = Math.abs(z) - ROAD_HALF_M;
  return d > ROAD_KEEP_M && d <= ROAD_BAND_M;
};

describe('moose herd', () => {
  it('spawns only on dry, open, lakeside or roadside ground', () => {
    const w = habitatWorld({ solid: (x, z) => x > 0 && x < 60 && z > 5 && z < 25 });
    const T = { x: 0, z: 0 };
    w.run(T, 3);
    expect(w.herd.moose.length).toBeGreaterThan(0);
    expect(w.herd.moose.length).toBeLessThanOrEqual(MOOSE_MAX);
    w.run(T, 15);
    expect(w.herd.moose.length).toBe(MOOSE_MAX);
    for (const m of w.herd.moose) {
      expect(w.water(m.x, m.z), 'in water').toBe(false);
      expect(w.solid(m.x, m.z), 'in a solid').toBe(false);
      expect(Math.abs(m.x), 'x out of bounds').toBeLessThan(1100);
      expect(Math.abs(m.z), 'z out of bounds').toBeLessThan(1100);
      expect(w.road(m.x, m.z).d, 'on or too near the carriageway').toBeGreaterThan(ROAD_KEEP_M);
      expect(lakeside(m.x, m.z) || roadside(m.x, m.z), 'not in habitat').toBe(true);
    }
  });

  it('keeps fewer moose on a touch screen', () => {
    const fine = habitatWorld(),
      coarse = habitatWorld({ coarse: true }),
      T = { x: 0, z: 0 };
    fine.run(T, 15);
    coarse.run(T, 15);
    expect(MOOSE_MAX_COARSE).toBeLessThan(MOOSE_MAX);
    expect(fine.herd.moose.length).toBe(MOOSE_MAX);
    expect(coarse.herd.moose.length).toBe(MOOSE_MAX_COARSE);
  });

  it('despawns moose the player leaves beyond MOOSE_FAR behind', () => {
    const w = habitatWorld(),
      T = { x: 0, z: 0 };
    w.run(T, 15);
    const before = [...w.herd.moose];
    expect(before.length).toBe(MOOSE_MAX);
    // still in range 60 m south: the same moose stay
    w.run({ x: 0, z: -60 }, 1);
    for (const m of before) expect(w.herd.moose).toContain(m);
    // far away and over the lake, with no habitat nearby: all are despawned and none replaced
    w.run({ x: 0, z: MOOSE_FAR + 120 }, 1);
    expect(w.herd.moose.length).toBe(0);
  });

  it('spawns no moose near a house, so they keep out of the village', () => {
    // a row of houses along the road's west half: only its east half is left for moose
    const houses = Array.from({ length: 12 }, (_, i) => ({ x: -10 - i * 8, z: 8 }));
    const w = habitatWorld({ houses });
    w.run({ x: 0, z: 0 }, 1); // where they spawn, before any of them walks
    expect(w.herd.moose.length).toBeGreaterThan(0);
    for (const m of w.herd.moose)
      for (const h of houses) expect(Math.hypot(h.x - m.x, h.z - m.z)).toBeGreaterThanOrEqual(HOUSE_NEAR_M);
  });

  it('spawns no moose in Skroten or close around it', () => {
    const w = habitatWorld({ water: () => false, road: () => ({ d: ROAD_BAND_M, ri: 0 }) }); // roadside everywhere
    // the player just outside the fence, so the spawn ring covers the yard and the ground around it
    const T = yardToWorld(YARD.uMin - 30, YARD.depth / 2);
    let spawned = 0;
    for (let n = 0; n < 100; n++) {
      w.herd.moose.length = 0;
      w.run(T, 0.6);
      for (const m of w.herd.moose) expect(nearYard(m.x, m.z, YARD_SPAWN_KEEP_M)).toBe(false);
      spawned += w.herd.moose.length;
    }
    expect(spawned).toBeGreaterThan(50);
  });

  it.each([MooseState.WALK, MooseState.FLEE])('turns away before it gets into Skroten by the gate (%s)', state => {
    const w = openWorld(); // nothing solid: only the yard itself stops it
    const start = yardToWorld(0, -YARD_KEEP_M - 3),
      into = yardToWorld(0, 10),
      h = Math.atan2(into.x - start.x, -(into.z - start.z));
    const m = mooseAt(start.x, start.z, { state, h, want: h });
    w.herd.moose.push(m);
    let cameUp = false;
    for (let n = 0; n < 10 / STEP_S; n++) {
      w.herd.update(start, STEP_S);
      expect(nearYard(m.x, m.z, YARD_KEEP_M)).toBe(false);
      cameUp ||= nearYard(m.x, m.z, YARD_KEEP_M + 0.5);
    }
    expect(cameUp).toBe(true); // or the test shows nothing
  });

  it('keeps moose out of water, solids and off the carriageway while they move', () => {
    const w = habitatWorld({ solid: (x, z) => x > 0 && x < 60 && z > 5 && z < 25 }),
      T = { x: 0, z: 0 };
    const seen = new Set<Moose>();
    w.run(T, 5);
    for (const m of w.herd.moose) seen.add(m);
    for (let i = 0; i < 30 * 30; i++) {
      w.herd.update(T, STEP_S);
      for (const m of w.herd.moose) {
        seen.add(m);
        expect(w.water(m.x, m.z), 'in water').toBe(false);
        expect(w.solid(m.x, m.z), 'in a solid').toBe(false);
        expect(w.road(m.x, m.z).d, 'on or too near the carriageway').toBeGreaterThan(ROAD_KEEP_M);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(MOOSE_MAX);
    expect(
      [...seen].some(m => m.phase > 0),
      'no moose ever walked',
    ).toBe(true);
  });

  it('grazes still, then ambles at WALK_MS', () => {
    const w = openWorld(),
      T = { x: 0, z: 0 },
      m = mooseAt(0, 0, { state: MooseState.GRAZE, t: 0.1 });
    w.herd.moose.push(m);
    w.herd.update(T, STEP_S);
    expect(m.speed).toBe(0);
    w.run(T, 0.2);
    expect(m.state).toBe(MooseState.WALK);
    expect(m.speed).toBeCloseTo(WALK_MS, 5);
    w.run(T, 1);
    expect(Math.hypot(m.x, m.z)).toBeGreaterThan(0.5);
  });

  it('makes the same moose from the same seed and player path', () => {
    const a = habitatWorld(),
      b = habitatWorld(),
      T = { x: 0, z: 0 };
    for (let i = 0; i < 30 * 10; i++) {
      T.x = i * 0.2;
      a.herd.update(T, STEP_S);
      b.herd.update(T, STEP_S);
    }
    expect(a.herd.moose.length).toBeGreaterThan(0);
    expect(b.herd.moose).toEqual(a.herd.moose);
  });
});

describe('moose hit and flee', () => {
  it('hits once when a car overlaps a moose and sends it fleeing away from the car', () => {
    const w = openWorld(),
      T = { x: 0, z: 0 },
      m = mooseAt(0, 0),
      car = carAt(-1, 0);
    w.herd.moose.push(m);
    w.drive.cars.push(car);
    w.herd.update(T, STEP_S);
    expect(w.hits).toHaveLength(1);
    expect(w.hits[0]).toEqual({ m, car });
    expect(m.state).toBe(MooseState.FLEE);
    expect(m.t).toBeGreaterThan(0);
    expect(m.hitCool).toBeGreaterThan(0);
    // away from the car: forward (sin h, -cos h) points along +x
    expect(Math.sin(m.h)).toBeGreaterThan(0.9);
    expect(Math.abs(Math.cos(m.h))).toBeLessThan(0.1);
    // pushed clear of the car's body
    nearestOnSpine(car, m.x, m.z, _on);
    expect(Math.hypot(m.x - _on.x, m.z - _on.z)).toBeGreaterThanOrEqual(bodyRadius(car) + MOOSE_R_M - 1e-6);
  });

  it('calls hit only once per contact, and again only after HIT_COOL_S and renewed contact', () => {
    const w = openWorld(),
      T = { x: 0, z: 0 },
      m = mooseAt(0, 0),
      car = carAt(-1, 0);
    w.herd.moose.push(m);
    w.drive.cars.push(car);
    w.herd.update(T, STEP_S);
    expect(w.hits).toHaveLength(1);
    // the car is moved away: no more hits while it stays clear
    car.x = 500;
    car.z = 500;
    w.run(T, HIT_COOL_S - 0.1);
    expect(w.hits).toHaveLength(1);
    // overlap again before the cooldown ends: still no hit
    car.x = m.x - 1;
    car.z = m.z;
    w.herd.update(T, STEP_S);
    expect(w.hits).toHaveLength(1);
    // wait out the rest of the cooldown, then overlap again: a second hit
    car.x = 500;
    car.z = 500;
    w.run(T, 0.3);
    car.x = m.x - 1;
    car.z = m.z;
    w.herd.update(T, STEP_S);
    expect(w.hits).toHaveLength(2);
  });

  it('does not hit a car that is near but not overlapping', () => {
    const w = openWorld(),
      T = { x: 0, z: 0 },
      m = mooseAt(0, 0),
      // long enough that the bounding check passes; its body edge is still 0.5 m clear of the moose
      car = carAt(2.2, 0, { T: { lengthM: 4.4, widthM: 1.8 } });
    w.herd.moose.push(m);
    w.drive.cars.push(car);
    w.run(T, 1);
    expect(w.hits).toHaveLength(0);
  });

  it('is hit along its whole length, hindquarters and nose, not only at its middle', () => {
    const w = openWorld(),
      T = { x: 0, z: 0 },
      // heading 0 looks along -z, so the tail is towards +z: a car crossing side on, its spine 2 m behind the middle
      // and its flank 1.1 m behind it, in the drawn rump (the tail is at 1.54 m), past a circle at the middle's reach
      m = mooseAt(0, 0, { size: 1 }),
      car = carAt(0, 2, { h: -Math.PI / 2, T: { lengthM: 4.4, widthM: 1.8 } });
    w.herd.moose.push(m);
    w.drive.cars.push(car);
    w.herd.update(T, STEP_S);
    expect(w.hits).toHaveLength(1);
    // pushed clear of the car's body, nose to tail
    nearestBetweenSpines(car, mooseBody(m), _on, _onMoose);
    expect(Math.hypot(_onMoose.x - _on.x, _onMoose.z - _on.z)).toBeGreaterThanOrEqual(
      bodyRadius(car) + MOOSE_R_M - 1e-6,
    );
  });

  it('is clear of the car right after the hit, once it has turned to bolt', () => {
    const w = openWorld(),
      T = { x: 0, z: 0 },
      m = mooseAt(0, 0, { size: 1 }),
      // driving west (-x), its nose into the moose's flank: the moose turns to bolt west, its rump towards the car
      car = carAt(2.5, 0, { h: -Math.PI / 2, T: { lengthM: 4.4, widthM: 1.8 } });
    w.herd.moose.push(m);
    w.drive.cars.push(car);
    w.herd.update(T, STEP_S);
    expect(w.hits).toHaveLength(1);
    expect(Math.sin(m.h)).toBeLessThan(-0.9);
    nearestBetweenSpines(car, mooseBody(m), _on, _onMoose);
    expect(Math.hypot(_onMoose.x - _on.x, _onMoose.z - _on.z)).toBeGreaterThanOrEqual(
      bodyRadius(car) + MOOSE_R_M - 1e-6,
    );
  });

  it('stops a car coming at its nose at the nose, not inside its head', () => {
    const w = openWorld(),
      T = { x: 0, z: 0 },
      m = mooseAt(0, 0, { size: 1 }),
      // a car head on, its nose 1.2 m ahead of the moose's middle: 0.33 m into the drawn head (the nose is at 1.54 m),
      // where a circle at the middle wouldn't reach it yet
      car = carAt(0, -3.4, { h: Math.PI, T: { lengthM: 4.4, widthM: 1.8 } });
    w.herd.moose.push(m);
    w.drive.cars.push(car);
    w.herd.update(T, STEP_S);
    expect(w.hits).toHaveLength(1);
  });

  it('runs at FLEE_MS when fleeing and settles back to grazing after FLEE_S', () => {
    const w = openWorld(),
      T = { x: 0, z: 0 },
      m = mooseAt(0, 0, { state: MooseState.FLEE, t: FLEE_S, h: Math.PI / 2, want: Math.PI / 2 });
    w.herd.moose.push(m);
    w.herd.update(T, STEP_S);
    expect(m.speed).toBeCloseTo(FLEE_MS, 5);
    w.run(T, FLEE_S + 0.1);
    expect(m.state).toBe(MooseState.GRAZE);
    expect(m.speed).toBe(0);
  });

  it('never flees into water, a solid or the carriageway', () => {
    const w = habitatWorld({ solid: (x, z) => x > 8 && x < 20 && z > -20 && z < 20 }),
      T = { x: 0, z: 0 },
      m = mooseAt(0, 10, { state: MooseState.FLEE, t: FLEE_S, h: Math.PI / 2, want: Math.PI / 2 });
    w.herd.moose.push(m);
    for (let i = 0; i < Math.round((FLEE_S + 0.2) / STEP_S); i++) {
      w.herd.update(T, STEP_S);
      expect(w.water(m.x, m.z), 'in water').toBe(false);
      expect(w.solid(m.x, m.z), 'in a solid').toBe(false);
      expect(w.road(m.x, m.z).d, 'on or too near the carriageway').toBeGreaterThan(ROAD_KEEP_M);
    }
  });

  it('walks off the carriageway or out of the water a car shoved it onto, grazing or fleeing', () => {
    const w = habitatWorld(),
      T = { x: 0, z: 0 },
      onRoad = mooseAt(0, 1), // grazing in the middle of the road
      inLake = mooseAt(40, LAKE_Z + 2, { state: MooseState.FLEE, t: FLEE_S }); // fleeing, 2 m out in the lake
    w.herd.moose.push(onRoad, inLake);
    w.run(T, 3);
    expect(w.road(onRoad.x, onRoad.z).d).toBeGreaterThan(ROAD_KEEP_M);
    expect(w.water(inLake.x, inLake.z)).toBe(false);
    // once out, the road and the lake are kept to as ever
    w.run(T, 5);
    for (const m of [onRoad, inLake]) {
      expect(w.road(m.x, m.z).d).toBeGreaterThan(ROAD_KEEP_M);
      expect(w.water(m.x, m.z)).toBe(false);
    }
  });

  it('a car shoving a moose onto the carriageway leaves it there only until it walks off', () => {
    const w = habitatWorld(),
      T = { x: 0, z: 0 },
      m = mooseAt(0, -6), // roadside, 3 m off the carriageway's edge
      car = carAt(0, -6.05); // just south of it, so the shove is north, deep onto the road
    w.herd.moose.push(m);
    w.drive.cars.push(car);
    w.herd.update(T, STEP_S);
    expect(w.hits).toHaveLength(1);
    expect(w.road(m.x, m.z).d).toBeLessThan(ROAD_KEEP_M - 1); // shoved well onto the road
    car.x = 500;
    w.run(T, 3);
    expect(w.road(m.x, m.z).d).toBeGreaterThan(ROAD_KEEP_M);
  });

  it('goes the other way off the road when a railing blocks the nearest way', () => {
    const w = habitatWorld(),
      T = { x: 0, z: 0 },
      m = mooseAt(0, -1, { state: MooseState.FLEE, t: FLEE_S }); // the south verge is nearer than the north one
    // a railing along the south edge of the road, 1 m deep, that pushes back north whatever crosses it
    w.deps.collide = o => {
      if (Math.abs(o.x) > 20 || o.z >= -3 || o.z <= -4) return false;
      o.z = -3;
      return true;
    };
    w.herd.moose.push(m);
    w.run(T, 5);
    expect(w.road(m.x, m.z).d).toBeGreaterThan(ROAD_KEEP_M);
    expect(m.z).toBeGreaterThan(0); // out on the north side
  });

  it('gets round a car parked between it and the verge', () => {
    const w = habitatWorld(),
      T = { x: 0, z: 0 },
      m = mooseAt(0, -2);
    w.drive.cars.push(carAt(0, -4.5));
    w.herd.moose.push(m);
    w.run(T, 5);
    expect(w.road(m.x, m.z).d).toBeGreaterThan(ROAD_KEEP_M);
  });

  it('stays put, unhurt, with nowhere to stand within reach', () => {
    const w = habitatWorld({ road: () => ({ d: 0, ri: 0 }) }), // carriageway everywhere
      T = { x: 0, z: 0 },
      m = mooseAt(3, 4);
    w.herd.moose.push(m);
    w.run(T, 2);
    expect(m.x).toBe(3);
    expect(m.z).toBe(4);
    expect(m.speed).toBe(0);
  });
});

const _on = { x: 0, z: 0 },
  _onMoose = { x: 0, z: 0 };
/** The moose as the herd collides it: a capsule along its heading, nose to tail. */
const mooseBody = (m: Moose): CarBody => ({
  x: m.x,
  z: m.z,
  h: m.h,
  T: { lengthM: 2 * MOOSE_HALF_LENGTH_M * m.size, widthM: 2 * MOOSE_R_M },
});
