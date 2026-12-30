// Lillebror's laps (sim/rc-laps.ts) driven by the real Fleet.drive, whose contacts damp a pinned car's speed while the
// throttle tops it up: what the laps' own stub car can't show.
import { describe, expect, it } from 'vitest';
import { type Car, CarMode, Fleet, newCar } from '#game/cars';
import { bodyRadius, nearestBetweenSpines } from '#game/sim/car-body';
import { RC_STAND_SPOT } from '#game/sim/gateways';
import { carInLapWay, LAP_LOOP, LapBlock, type LapIntent, lapBacking, lapStep, newLapState } from '#game/sim/rc-laps';
import { TORGET_TRIAL } from '#game/sim/ring-course';
import { type CarType, specFor } from '#game/sim/vehicle-spec';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind, type WorldData } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { landmarkSolids, withLandmarks } from '#world/landmarks';
import { crossesOutline, pointInPolygon, segmentDistance } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import { Water } from '#world/water';
import raw from '../../../../data/vrigstad.json';
import { centred, makeWorld, square } from '../../world/fixture';

const DT = 1 / 60;
const SIZE_M = 400;

function car(type: CarType, x: number, z: number, h: number, mode: CarMode): Car {
  const T = specFor(type);
  return newCar(type, x, z, h, mode, T, T.cols[0]!);
}

// halfway between the loop's gates 2 and 3, 1.2 m off its line, and the heading across it
const g2 = TORGET_TRIAL.rings[2]!,
  g3 = TORGET_TRIAL.rings[3]!,
  len = Math.hypot(g3.x - g2.x, g3.z - g2.z),
  ON_WAY = {
    x: (g2.x + g3.x) / 2 - ((g3.z - g2.z) / len) * 1.2,
    z: (g2.z + g3.z) / 2 + ((g3.x - g2.x) / len) * 1.2,
    across: Math.atan2(g3.x - g2.x, -(g3.z - g2.z)) + Math.PI / 2,
  };

const _onToy = { x: 0, z: 0 },
  _onOther = { x: 0, z: 0 };

/** The village as the game builds it, with what stands on Torget that stops a car: its houses, and Torggrillen's tables and bins. */
const VILLAGE = withLandmarks(raw as unknown as WorldData),
  SOLIDS = landmarkSolids().map(s => s.p);

/**
 * Laps from Lillebror's stand for up to `secs` with `parked` in the world: whether it went home, backed out, and how far
 * it got. In a small world of `world`'s, or with `village`, in the real one.
 */
function lap(world: Partial<WorldData>, parked: CarType | null, secs: number, village = false) {
  const data = village ? VILLAGE : makeWorld({ bounds: centred(SIZE_M), ...world }),
    roads = village ? new RoadNetwork(data, new Heightfield(data)) : new RoadNetwork(data, { heightAt: () => 0 }),
    buildings = new BuildingIndex(data);
  if (village) for (const p of SOLIDS) buildings.addSolid(p);
  const f: Fleet = new Fleet({
    roads,
    buildings,
    water: new Water(data, roads),
    bounds: village ? data.bounds : centred(SIZE_M),
    rnd: () => 0.5,
    pick: a => a[0]!,
    addCar: (type, x, z, h, mode) => f.add(car(type, x, z, h, mode)),
    placeCar: () => {},
    crash: () => {},
    rammed: () => {},
    canPark: () => true,
    boundariesTouching: () => 0,
    player: { x: 0, z: village ? -1000 : -SIZE_M / 2 },
    inCar: false,
  });
  const toy = f.add(car('rc', RC_STAND_SPOT.x, RC_STAND_SPOT.z, RC_STAND_SPOT.h, CarMode.PLAYER)),
    other = parked ? f.add(car(parked, ON_WAY.x, ON_WAY.z, ON_WAY.across, CarMode.PARKED)) : null,
    s = newLapState(),
    o: LapIntent = { throttle: 0, steer: 0, brake: false };
  let home = false,
    backed = false,
    laps = 0, // times round, by passing from the loop's last segment to its first
    blockedT = -1, // s when a car was first in its way, and when it first backed out
    backT = -1,
    waitGapM = Infinity, // m between its body and the car's, the least while it waited for it
    segs = 0,
    t = 0;
  for (; t < secs && !home; t += DT) {
    const seg = s.seg,
      h = lapBacking(s) ? toy.h + Math.PI : toy.h,
      blocked = other && carInLapWay(toy, h, other) ? LapBlock.CAR : LapBlock.CLEAR;
    if (blocked === LapBlock.CAR && blockedT < 0) blockedT = t;
    if (other && blocked === LapBlock.CAR && !lapBacking(s)) {
      nearestBetweenSpines(toy, other, _onToy, _onOther);
      const gap = Math.hypot(_onToy.x - _onOther.x, _onToy.z - _onOther.z) - bodyRadius(toy) - bodyRadius(other);
      waitGapM = Math.min(waitGapM, gap);
    }
    home = !lapStep(toy, s, blocked, DT, o);
    if (lapBacking(s) && !backed) {
      backed = true;
      backT = t;
    }
    if (s.seg !== seg) segs++;
    if (s.seg === 1 && seg !== 1) laps++;
    if (!home) f.drive(toy, o.throttle, o.steer, o.brake, DT, false);
  }
  return { home, backed, segs, laps, t, blockedT, backT, waitGapM };
}

describe("Lillebror's laps on the real driving", () => {
  it('backs out from a wall on its loop and gets past it', () => {
    const r = lap({ b: [{ p: square(ON_WAY.x - 1.5, ON_WAY.z - 1.5, 3), h: 3, k: BuildingKind.OTHER }] }, null, 120);
    expect(r.backed).toBe(true);
    expect(r.home).toBe(false);
    expect(r.segs).toBeGreaterThan(TORGET_TRIAL.rings.length); // round the loop, past the wall
  });

  it('waits for a car parked across its loop, then backs out to go round it or goes home', () => {
    // the Volvo's end is 1.2 m off the loop's line on one side: with the wheel turned as it backs out, the RC car's
    // handling may find the way round that end (it does with its grip and steering now), or not, and go home
    const r = lap({}, 'volvo', 180);
    expect(r.blockedT).toBeGreaterThan(0);
    expect(r.backT - r.blockedT).toBeGreaterThan(4.9); // waits its five seconds before it first backs out
    expect(r.waitGapM).toBeGreaterThan(0); // short of the car, not touching it
    expect(r.home || r.segs > TORGET_TRIAL.rings.length).toBe(true); // never held there for good
  });

  it('goes home when a car closes its way between two walls, and it can never get past', () => {
    // walls 3 m thick and 10 m long out from each end of the Volvo, across the way: round them is past HOME_M
    const fx = Math.sin(ON_WAY.across),
      fz = -Math.cos(ON_WAY.across),
      wall = (end: number) => {
        const x = ON_WAY.x + fx * 2.4 * end,
          z = ON_WAY.z + fz * 2.4 * end,
          z0 = end * fz > 0 ? z + 0.05 : z - 10.05;
        return { p: [x - 1.5, z0, x + 1.5, z0, x + 1.5, z0 + 10, x - 1.5, z0 + 10], h: 3, k: BuildingKind.OTHER };
      };
    const r = lap({ b: [wall(1), wall(-1)] }, 'volvo', 180);
    expect(r.backed).toBe(true);
    expect(r.home).toBe(true);
  });
});

/** m from the straight leg a–b to the outline p, 0 where they cross or the leg ends inside it */
function legClearM(a: readonly number[], b: readonly number[], p: readonly number[]): number {
  const [ax, az] = a as [number, number],
    [bx, bz] = b as [number, number];
  if (crossesOutline(p, { x: ax, z: az }, { x: bx, z: bz }) || pointInPolygon(p, ax, az) || pointInPolygon(p, bx, bz))
    return 0;
  let m = Infinity;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    m = Math.min(m, segmentDistance(p[i]!, p[i + 1]!, ax, az, bx, bz));
    m = Math.min(m, segmentDistance(ax, az, p[j]!, p[j + 1]!, p[i]!, p[i + 1]!));
    m = Math.min(m, segmentDistance(bx, bz, p[j]!, p[j + 1]!, p[i]!, p[i + 1]!));
  }
  return m;
}

describe("Lillebror's laps in the real village", () => {
  it('keeps every leg of its loop clear of the houses and of what stands on Torget', () => {
    // the car steers along the straight legs, a little inside each turn: half its width (0.15 m) and some room
    const clearM = 0.5,
      outlines = [...VILLAGE.b.map(b => b.p), ...SOLIDS],
      tight: string[] = [];
    for (let i = 1; i < LAP_LOOP.length - 1; i++)
      for (const p of outlines) {
        const d = legClearM(LAP_LOOP[i - 1]!, LAP_LOOP[i]!, p);
        if (d < clearM)
          tight.push(`leg ${i} ${LAP_LOOP[i - 1]} to ${LAP_LOOP[i]}: ${d.toFixed(2)} m from ${p.slice(0, 4)}…`);
      }
    expect(tight).toEqual([]);
  });

  it('laps Torget from its stand without backing out or being sent home', () => {
    const r = lap({}, null, 120, true);
    expect(r.backed).toBe(false);
    expect(r.home).toBe(false);
    expect(r.laps).toBeGreaterThanOrEqual(3); // about 28 s a lap
  });
});
