// A moose herd for the tests: flat dry ground with a configurable lake (north of LAKE_Z by default), a road along x
// at z = 0, and an optional solid region; the player at the origin, on foot, with no cars. Mirrors cat-colony.ts.
import { describe, expect, it } from 'vitest';
import {
  MOOSE_FAR,
  MOOSE_MAX,
  MOOSE_MAX_COARSE,
  type Moose,
  type MooseDeps,
  MooseHerd,
  MooseState,
  mooseParts,
  ROAD_BAND_M,
  ROAD_KEEP_M,
  SHORE_BAND_M,
  WALK_MS,
} from '#game/moose';
import type { CarBody } from '#game/sim/car-body';

const STEP_S = 1 / 30;
const LAKE_Z = 30; // water north of this line (m)
const ROAD_HALF_M = 3; // the road along x at z = 0: half its width (m)

type World = {
  water?: (x: number, z: number) => boolean;
  solid?: (x: number, z: number) => boolean;
  road?: (x: number, z: number) => { d: number; ri: number };
  coarse?: boolean;
};

/** A world with lakeside and roadside habitat around the origin, unless overridden. */
function habitatWorld(over: World = {}) {
  const water = over.water ?? ((_x: number, z: number) => z > LAKE_Z);
  const solid = over.solid ?? (() => false);
  const road = over.road ?? ((_x: number, z: number) => ({ d: Math.abs(z) - ROAD_HALF_M, ri: 0 }));
  const hits: { m: Moose; car: CarBody }[] = [];
  const player = { x: 0, z: 0 };
  const drive = { inCar: false, pcar: null as CarBody | null, cars: [] as CarBody[] };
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
    bounds: [-1100, -1100, 1100, 1100],
    coarse: over.coarse ?? false,
    cars: drive.cars,
    player,
    get inCar() {
      return drive.inCar;
    },
    get pcar() {
      return drive.pcar;
    },
    hit: (m, car) => {
      hits.push({ m, car });
    },
  };
  const herd = new MooseHerd(deps);
  const run = (T: { x: number; z: number }, s: number) => {
    for (let n = Math.round(s / STEP_S); n > 0; n--) herd.update(T, STEP_S);
  };
  return { herd, deps, hits, player, drive, water, solid, road, run };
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

describe('mooseParts', () => {
  it('stands on y = 0 with its nose toward -z and antlers on top', () => {
    const parts = mooseParts();
    expect(parts.length).toBeGreaterThan(0);
    let lowest = Infinity,
      frontZ = Infinity,
      frontY = 0,
      highest = -Infinity;
    for (const [sx, sy, sz, _x, y, z, colour] of parts) {
      expect(sx).toBeGreaterThan(0);
      expect(sy).toBeGreaterThan(0);
      expect(sz).toBeGreaterThan(0);
      expect(colour).toMatch(/^#[0-9a-f]{6}$/i);
      lowest = Math.min(lowest, y - sy / 2);
      highest = Math.max(highest, y + sy / 2);
      if (z - sz / 2 < frontZ) {
        frontZ = z - sz / 2;
        frontY = y;
      }
    }
    expect(lowest).toBeCloseTo(0, 6);
    expect(frontY).toBeGreaterThan(1); // the nose is on the head, not on the feet
    expect(highest).toBeGreaterThan(1.9); // antlers above the head
  });
});
