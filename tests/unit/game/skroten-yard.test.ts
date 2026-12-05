import RAPIER from '@dimforge/rapier3d-compat';
import { describe, expect, it } from 'vitest';
import { VEHICLES } from '#game/render/vehicle-registry';
import { PhysicsWorld } from '#game/sim/physics-world';
import { specFor } from '#game/sim/vehicle-spec';
import {
  FENCE_PANEL_M,
  floorAt,
  hallLevels,
  inYard,
  OWNER_UV,
  RAMP_M,
  RING_UV,
  SKROT_HALL,
  WORKSHOP_DOOR,
  worldToYard,
  YARD,
  YARD_CAR_MODELS,
  type YardCar,
  type YardSolid,
  yardFloorAt,
  yardLayout,
  yardToWorld,
} from '#game/skroten-yard';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind } from '#world/data';
import { pointInPolygon, segmentDistance } from '#world/polygon';
import { makeWorld } from '../world/fixture';

// the hall that becomes the workshop, as data/vrigstad.json has it, among two other buildings
const HALL = [
  922.7, 73.4, 932.3, 73.5, 932.2, 79.0, 967.3, 79.5, 967.2, 90.2, 961.5, 90.1, 961.5, 94.4, 956.1, 94.4, 956.0, 98.7,
  931.7, 98.4, 931.7, 92.2, 922.5, 92.1,
];
// and the long carport behind the yard
const CARPORT = [890.7, 134.5, 890.3, 113.0, 934.9, 112.0, 935.3, 133.6];
const FOOTPRINTS = [{ p: [0, 0, 10, 0, 10, 10, 0, 10] }, { p: HALL }, { p: CARPORT }];
const CAR_R_M = 1.5; // a car's collision radius (cars.ts)

// how far the world point (x, z) is from the nearest outline you collide with; 0 inside one
function clearanceXZ(outlines: number[][], x: number, z: number) {
  let best = 1e9;
  for (const p of outlines) {
    if (pointInPolygon(p, x, z)) return 0;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
      best = Math.min(best, segmentDistance(x, z, p[j], p[j + 1], p[i], p[i + 1]));
  }
  return best;
}
const clearance = (outlines: number[][], u: number, v: number) => {
  const { x, z } = yardToWorld(u, v);
  return clearanceXZ(outlines, x, z);
};

describe('Skroten yard', () => {
  it('is laid out the same on every load', () => {
    expect(yardLayout(FOOTPRINTS)).toEqual(yardLayout(FOOTPRINTS));
    expect(yardLayout(FOOTPRINTS).yardCars.length).toBeGreaterThan(20);
  });

  it("dresses its yardCars in the game's car models, and a tractor or two", () => {
    const ids = VEHICLES.map(v => v.id as string);
    for (const m of YARD_CAR_MODELS) expect(ids).toContain(m);
    const models = new Set(yardLayout(FOOTPRINTS).yardCars.map(w => w.model));
    expect(models.size).toBeGreaterThanOrEqual(5);
    expect(models.has('traktor')).toBe(true);
    const tractors = yardLayout(FOOTPRINTS).yardCars.filter(w => w.model === 'traktor');
    expect(new Set(tractors.map(t => t.colour)).size).toBe(tractors.length); // no two the same colour
  });

  it('stacks a car only on one standing alone below it', () => {
    const { yardCars } = yardLayout(FOOTPRINTS);
    yardCars.forEach((w, i) => {
      if (w.stack === 2) expect(yardCars[i - 1]!.stack).toBe(1);
    });
  });

  it('turns the frame without stretching it: u runs along the road, v into the yard, both in metres', () => {
    const o = yardToWorld(0, 0),
      a = yardToWorld(10, 0),
      b = yardToWorld(0, 10);
    expect(Math.hypot(a.x - o.x, a.z - o.z)).toBeCloseTo(10, 2);
    expect(Math.hypot(b.x - o.x, b.z - o.z)).toBeCloseTo(10, 2);
    expect(b.z).toBeGreaterThan(o.z); // into the yard is southwards, away from Stockarydsvägen
    const back = worldToYard(yardToWorld(-12, 30).x, yardToWorld(-12, 30).z);
    expect(back.u).toBeCloseTo(-12, 2);
    expect(back.v).toBeCloseTo(30, 2);
  });

  it('leaves the drive from the road through the gate to the ring clear for a car', () => {
    const { outlines } = yardLayout(FOOTPRINTS);
    for (let v = -5; v <= RING_UV.v + 4; v += 0.5)
      expect(clearance(outlines, RING_UV.u, v)).toBeGreaterThan(CAR_R_M + 0.1);
  });

  it('puts Plåt-Pelle beside the ring, not on it', () => {
    const d = Math.hypot(OWNER_UV.u - RING_UV.u, OWNER_UV.v - RING_UV.v);
    expect(d).toBeGreaterThan(5.5); // the ring for a car is 3.75 m across its middle
    expect(d).toBeLessThan(9);
  });

  it('opens in Rapier the buildings the yard passes, by their place in data.b, and walls every other', async () => {
    // main.ts gives yardLayout the footprints of a BuildingIndex, and Rapier counts data.b: the two must count alike
    await RAPIER.init();
    const data = makeWorld({ b: FOOTPRINTS.map(({ p }) => ({ p, h: 5, k: BuildingKind.OTHER })) }),
      y = yardLayout(new BuildingIndex(data).footprints),
      // ground only at the origin: every ray runs 2 m up, clear of it
      flat = {
        nx: 2,
        nz: 2,
        sampleCoordX: (i: number) => i,
        sampleCoordZ: (j: number) => j,
        sampleHeight: () => 0,
        heightAt: () => 0,
      },
      w = new PhysicsWorld(RAPIER, {
        data,
        heightfield: flat,
        props: [],
        passable: y.passable,
      });
    expect(w.castRay(-20, 2, 5, 1, 0, 0, 40)).toBeCloseTo(20, 2); // the house, first in data.b, keeps its walls
    expect(w.castRay(900, 2, 88, 1, 0, 0, 40)).toBeNull(); // into the hall through its west wall
    expect(w.castRay(870, 2, 123, 1, 0, 0, 30)).toBeNull(); // into the carport through its west end
    w.dispose();
  });

  it('opens the yard onto the workshop, whose hall stops colliding as a block and gets walls with a door instead', () => {
    const y = yardLayout(FOOTPRINTS);
    expect(y.passable).toEqual([1, 2]);
    expect(worldToYard(SKROT_HALL.x, SKROT_HALL.z).u).toBeGreaterThan(YARD.uMax);
    const ws = y.workshop!;
    expect(ws.doorTo - ws.doorFrom).toBeCloseTo(WORKSHOP_DOOR.w);
    expect(ws.doorWall.nx).toBeLessThan(-0.9); // the west wall, facing the yard
    // no fence between the yard and the door: a car fits through it
    const mid = (ws.doorFrom + ws.doorTo) / 2,
      dx = ws.doorWall.x0 + ws.doorWall.ux * mid,
      dz = ws.doorWall.z0 + ws.doorWall.uz * mid;
    expect(clearanceXZ(y.outlines, dx, dz)).toBeGreaterThan(CAR_R_M);
    expect(pointInPolygon(HALL, dx + 1, dz)).toBe(true);
  });

  it('keeps a clear way from the ring to the door and on in to the bay between the lift posts', () => {
    const y = yardLayout(FOOTPRINTS),
      ws = y.workshop!,
      mid = (ws.doorFrom + ws.doorTo) / 2,
      door = { x: ws.doorWall.x0 + ws.doorWall.ux * mid, z: ws.doorWall.z0 + ws.doorWall.uz * mid },
      ring = yardToWorld(RING_UV.u, RING_UV.v),
      // in a line from the ring to 4 m in front of the door, then straight in to the bay
      front = { x: door.x + ws.doorWall.nx * 4, z: door.z + ws.doorWall.nz * 4 };
    for (const [a, b] of [
      [ring, front],
      [front, ws.bay],
    ] as const)
      for (let t = 0.1; t <= 1; t += 0.05) {
        const x = a.x + (b.x - a.x) * t,
          z = a.z + (b.z - a.z) * t;
        expect(clearanceXZ(y.outlines, x, z), `at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(CAR_R_M);
      }
    expect(ws.props.filter(p => p.kind === 'post')).toHaveLength(2);
  });

  it('knows what is in the yard: inside the fence, the workshop and the carport, not the road or the ground outside', () => {
    for (const layout of [yardLayout(FOOTPRINTS), yardLayout([{ p: HALL }]), yardLayout([])]) {
      const at = (u: number, v: number) => {
        const { x, z } = yardToWorld(u, v);
        return inYard(layout, x, z);
      };
      expect(at(RING_UV.u, RING_UV.v)).toBe(true);
      expect(at(OWNER_UV.u, OWNER_UV.v)).toBe(true);
      expect(at(YARD.uMin + 1, 20)).toBe(true);
      expect(at(0, 0.5)).toBe(true); // just inside the gate
      expect(at(0, -0.5)).toBe(false); // and just outside it
      expect(at(YARD.uMin - 1, 20)).toBe(false);
    }
    const full = yardLayout(FOOTPRINTS),
      { bay } = full.workshop!;
    expect(inYard(full, bay.x, bay.z)).toBe(true); // on the lift
    expect(inYard(full, 913, 123)).toBe(true); // under the carport
    expect(inYard(full, 1000, 88)).toBe(false); // past the hall
  });

  it('stands every solid up from the ground: the fence a panel at a time on a slope, the hall to one level top, tyres below a person', () => {
    const slope = (x: number, z: number) => 0.05 * x + 0.02 * z,
      y = yardLayout(FOOTPRINTS, slope),
      above = (s: YardSolid) => s.topY.map((top, k) => top - slope(s.p[k * 2]!, s.p[k * 2 + 1]!));
    for (const s of y.solids.filter(s => s.bottomY === undefined))
      for (const h of above(s)) expect(h).toBeGreaterThan(0.2);
    // the fence's pieces stand 2.9 m over the ground at every corner, split as render/skroten.ts splits a run into panels
    const fence = y.solids.filter(s => above(s).every(h => Math.abs(h - 2.9) < 1e-9)),
      runLength = (f: (typeof y.fence)[number]) => Math.hypot(f.u1 - f.u0, f.v1 - f.v0);
    expect(fence).toHaveLength(y.fence.reduce((n, f) => n + Math.max(1, Math.round(runLength(f) / FENCE_PANEL_M)), 0));
    // the hall's walls, the door wall's two sides and the wall over the door reach its level top; that one starts at the
    // door's top and is no outline, so cars drive in
    const levels = hallLevels(y.workshop!),
      over = y.solids.filter(s => s.bottomY !== undefined);
    expect(y.solids.filter(s => s.topY.every(top => top === levels.top))).toHaveLength(y.workshop!.walls.length + 2);
    expect(over).toHaveLength(1);
    expect(over[0]!.bottomY).toBeCloseTo(levels.doorTop, 9);
    expect(y.outlines).not.toContainEqual(over[0]!.p);
    // the game's own collisions keep one outline per run of fence, its whole length, and every other solid's outline
    y.fence.forEach((f, k) => {
      const o = y.outlines[k]!;
      expect(Math.hypot(o[2]! - o[0]!, o[3]! - o[1]!)).toBeCloseTo(runLength(f), 2); // to the centimetre: through the yard's frame, a 30 m run comes out 0.7 mm longer
    });
    expect(y.outlines).toHaveLength(y.solids.length - fence.length + y.fence.length - 1);
    expect(Math.min(...y.solids.flatMap(above))).toBeLessThan(1); // a stack of three tyres
  });

  it('closes the fence at uMax without the hall', () => {
    const y = yardLayout([]);
    expect(y.workshop).toBeNull();
    expect(y.passable).toEqual([]);
    expect(Math.max(...y.fence.flatMap(f => [f.u0, f.u1]))).toBe(YARD.uMax);
  });

  it('keeps a hall with no wall facing the yard solid, since it gets no walls of its own', () => {
    const diamond = [935, 88, 945, 78, 955, 88, 945, 98], // every wall at 45°, so none faces back along u
      y = yardLayout([{ p: [0, 0, 10, 0, 10, 10, 0, 10] }, { p: diamond }, { p: CARPORT }]);
    expect(y.workshop).toBeNull();
    expect(y.passable).toEqual([2]); // the carport only
  });

  it('opens the yard onto the carport: a car drives from the ring into an empty bay between its posts', () => {
    const y = yardLayout(FOOTPRINTS),
      cp = y.carport!;
    expect(cp.posts).toHaveLength(7);
    expect(cp.front.nz).toBeLessThan(-0.9); // open to the north, towards the yard and the road
    const ring = yardToWorld(RING_UV.u, RING_UV.v),
      s = cp.front.len * (2.5 / 6), // the third bay, left empty
      mouth = {
        x: cp.front.x0 + cp.front.ux * s + cp.front.nx * 3,
        z: cp.front.z0 + cp.front.uz * s + cp.front.nz * 3,
      },
      inside = { x: mouth.x - cp.front.nx * 9, z: mouth.z - cp.front.nz * 9 };
    for (const [a, b] of [
      [ring, mouth],
      [mouth, inside],
    ] as const)
      for (let t = 0.1; t <= 1; t += 0.05) {
        const x = a.x + (b.x - a.x) * t,
          z = a.z + (b.z - a.z) * t;
        expect(clearanceXZ(y.outlines, x, z), `at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(CAR_R_M);
      }
    const inCarport = (w: YardCar) => pointInPolygon(CARPORT, yardToWorld(w.u, w.v).x, yardToWorld(w.u, w.v).z);
    expect(y.forSale.filter(inCarport).filter(w => w.model !== 'traktor')).toHaveLength(4); // cars for sale
    expect(y.forSale.filter(inCarport).filter(w => w.model === 'traktor')).toHaveLength(1); // and the green tractor
    expect(y.yardCars.filter(inCarport)).toEqual([]);
  });

  it('gives the workshop an even floor clear of bumpy, rising ground, with a ramp from the door down to the yard', () => {
    const ground = (x: number, z: number) => 0.09 * (x - 900) + 0.3 * Math.sin(x / 7) * Math.cos(z / 5), // rises east, bumpy
      ws = yardLayout(FOOTPRINTS, ground).workshop!,
      floor = (x: number, z: number) => floorAt(ws, x, z, ground);
    for (let x = 923; x < 967; x += 1.3)
      for (let z = 74; z < 98; z += 1.3) {
        const f = floor(x, z);
        if (f === null) continue; // outside the outline's notches
        expect(f).toBeGreaterThanOrEqual(ground(x, z));
        expect(f - ground(x, z)).toBeLessThan(1); // just clear of it, not a plinth
      }
    // even: halfway between two points, the floor is halfway between their heights
    const a = floor(930, 85)!,
      b = floor(950, 90)!;
    expect(floor(940, 87.5)).toBeCloseTo((a + b) / 2, 6);
    // the ramp: from the sill to the yard's ground over RAMP_M, nothing past it or beside the door
    const w = ws.doorWall,
      mid = (ws.doorFrom + ws.doorTo) / 2,
      at = (out: number, s = mid) => [w.x0 + w.ux * s + w.nx * out, w.z0 + w.uz * s + w.nz * out] as const,
      [ex, ez] = at(RAMP_M - 0.001);
    expect(floor(ex, ez)).toBeCloseTo(ground(ex, ez), 2);
    expect(floor(...at(RAMP_M + 0.5))).toBeNull();
    expect(floor(...at(1, ws.doorFrom - 1))).toBeNull();
    expect(floor(10, 10)).toBeNull();
  });

  it('keeps the wrecks on the west side and the cars for sale, standing straight, by the workshop and under the carport', () => {
    const y = yardLayout(FOOTPRINTS),
      wrecks = y.yardCars.filter(c => c.model !== 'traktor'), // the yard's own props are all wrecks; the cars for sale are in forSale
      fresh = y.forSale;
    expect(fresh.length).toBeGreaterThanOrEqual(8);
    expect(fresh.filter(c => c.model === 'traktor')).toHaveLength(1); // the green tractor, the one that still runs
    // in its type's only paint, so Plåt-Pelle offers no respray that its baked-paint model couldn't show
    expect(specFor('traktor').cols).toEqual(fresh.filter(c => c.model === 'traktor').map(c => c.colour));
    for (const c of fresh) {
      expect(c.tilt).toBe(0);
      expect(c.pitch).toBe(0);
      expect(c.stack).toBe(0);
      expect(c.u).toBeGreaterThan(0); // east of every wreck
    }
    for (const c of wrecks) expect(c.u).toBeLessThan(0);
    expect(wrecks.some(c => c.tilt !== 0)).toBe(true);
  });

  it('has one broken tractor, leaning, with its wheel on the ground beside it', () => {
    const y = yardLayout(FOOTPRINTS),
      broken = y.yardCars.filter(c => c.model === 'traktor');
    expect(broken).toHaveLength(1);
    expect(broken[0]!.tilt).not.toBe(0);
    expect(Math.hypot(y.looseWheel!.u - broken[0]!.u, y.looseWheel!.v - broken[0]!.v)).toBeLessThan(3.5);
  });

  it('gives the carport an even floor too, with a ramp along its whole open front', () => {
    const ground = (x: number, z: number) => 0.06 * (x - 890) + 0.2 * Math.sin(z / 3),
      y = yardLayout(FOOTPRINTS, ground),
      cp = y.carport!,
      f = cp.front;
    for (let x = 892; x < 934; x += 2.1)
      for (let z = 114; z < 133; z += 2.1) {
        const h = yardFloorAt(y, x, z, ground);
        expect(h).not.toBeNull();
        expect(h!).toBeGreaterThanOrEqual(ground(x, z));
      }
    // the ramp reaches the yard's ground at both ends of the front, and in the middle
    for (const s of [0.5, f.len / 2, f.len - 0.5]) {
      const x = f.x0 + f.ux * s + f.nx * (RAMP_M - 0.001),
        z = f.z0 + f.uz * s + f.nz * (RAMP_M - 0.001);
      expect(floorAt(cp, x, z, ground)).toBeCloseTo(ground(x, z), 2);
    }
    expect(yardFloorAt(y, 860, 70, ground)).toBeNull(); // the yard itself is just ground
  });

  it('stands an oil drum and a stack of tyres inside the workshop, against its walls', () => {
    const ws = yardLayout(FOOTPRINTS).workshop!;
    const dressing = ws.props.filter(p => p.kind === 'drum' || p.kind === 'stack');
    expect(dressing.map(p => p.kind).sort()).toEqual(['drum', 'stack']);
    for (const p of dressing) {
      const { x, z } = yardToWorld(p.u, p.v);
      expect(pointInPolygon(ws.outline as number[], x, z)).toBe(true);
    }
  });
});
