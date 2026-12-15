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
  WorkshopPropKind,
  worldToYard,
  YARD,
  YARD_CAR_MODELS,
  YARD_GATE,
  type YardSolid,
  yardLayout,
  yardToWorld,
} from '#game/skroten-yard';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind } from '#world/data';
import { pointInPolygon, segmentDistance } from '#world/polygon';
import { makeWorld } from '../world/fixture';

// the treatment plant's hall, whose front becomes the workshop, as data/vrigstad.json has it, after another building
const HALL = [-503.0, 1003.8, -493.1, 995.7, -465.0, 1029.9, -474.8, 1038.0];
const FOOTPRINTS = [{ p: [0, 0, 10, 0, 10, 10, 0, 10] }, { p: HALL }];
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
    expect(b.z).toBeLessThan(o.z); // into the yard is north-westwards, away from the road
    expect(b.x).toBeLessThan(o.x);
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
    expect(w.castRay(-520, 2, 1017, 1, 0, 0, 60)).toBeNull(); // across the hall, through the workshop
    expect(w.castRay(-520, 2, 1001, 1, 0, 0, 60)).toBeNull(); // and through its back, which is yard now
    w.dispose();
  });

  it('opens the yard onto the workshop, whose hall stops colliding as a block and gets walls with a door instead', () => {
    const y = yardLayout(FOOTPRINTS);
    expect(y.passable).toEqual([1]);
    expect(pointInPolygon(HALL, SKROT_HALL.x, SKROT_HALL.z)).toBe(true);
    const ws = y.workshop!;
    expect(ws.doorTo - ws.doorFrom).toBeCloseTo(WORKSHOP_DOOR.w);
    const out = { u: 0, v: 0 };
    worldToYard(YARD_GATE.x + ws.doorWall.nx, YARD_GATE.z + ws.doorWall.nz, out);
    expect(out.v).toBeLessThan(-0.99); // the end facing the road
    // the hall's front, 25 m deep, inside the hall and inside the fence
    expect(ws.walls.map(w => Math.round(w.len)).sort((a, b) => a - b)).toEqual([13, 13, 25, 25]);
    const o = ws.outline,
      cx = (o[0]! + o[2]! + o[4]! + o[6]!) / 4,
      cz = (o[1]! + o[3]! + o[5]! + o[7]!) / 4;
    for (let i = 0; i < o.length; i += 2) {
      const x = o[i]!,
        z = o[i + 1]!,
        d = Math.hypot(cx - x, cz - z); // each corner pulled 10 cm towards the middle, off the hall's own walls
      expect(pointInPolygon(HALL, x + ((cx - x) / d) * 0.1, z + ((cz - z) / d) * 0.1), `corner ${x}, ${z}`).toBe(true);
      expect(inYard(y, x, z)).toBe(true);
    }
    // no fence between the yard and the door: a car fits through it
    const mid = (ws.doorFrom + ws.doorTo) / 2,
      dx = ws.doorWall.x0 + ws.doorWall.ux * mid,
      dz = ws.doorWall.z0 + ws.doorWall.uz * mid;
    expect(clearanceXZ(y.outlines, dx, dz)).toBeGreaterThan(CAR_R_M);
    expect(pointInPolygon(HALL, dx - ws.doorWall.nx, dz - ws.doorWall.nz)).toBe(true); // a metre in from it is in the hall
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
    expect(ws.props.filter(p => p.kind === WorkshopPropKind.POST)).toHaveLength(2);
  });

  it("hangs the tool board on the back wall and puts the people's door on the gate side, whichever way the outline runs", () => {
    const reversed: number[] = [];
    for (let i = HALL.length - 2; i >= 0; i -= 2) reversed.push(HALL[i]!, HALL[i + 1]!);
    for (const hall of [HALL, reversed]) {
      const ws = yardLayout([{ p: hall }]).workshop!,
        bench = ws.props.find(p => p.kind === WorkshopPropKind.BENCH)!,
        // the bench's local -z, where its tool board is, from the yard's frame (u, v) into the world
        o = yardToWorld(0, 0),
        b = yardToWorld(-Math.sin(bench.turn), -Math.cos(bench.turn));
      expect((b.x - o.x) * ws.bay.inX + (b.z - o.z) * ws.bay.inZ, 'board towards the back wall').toBeGreaterThan(0.99);
      const toGate = (s: number) =>
        Math.hypot(
          ws.doorWall.x0 + ws.doorWall.ux * s - YARD_GATE.x,
          ws.doorWall.z0 + ws.doorWall.uz * s - YARD_GATE.z,
        );
      expect(toGate(ws.peopleDoor), "people's door nearer the gate").toBeLessThan(
        toGate((ws.doorFrom + ws.doorTo) / 2) - 2,
      );
    }
  });

  it('knows what is in the yard: inside the fence, the workshop too, not the road or the ground outside', () => {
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
    expect(inYard(full, -497, 1001)).toBe(true); // behind the workshop, where the hall went on
    const past = yardToWorld(YARD.uMax + 1, 20);
    expect(inYard(full, past.x, past.z)).toBe(false); // past the plot's far side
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

  it('builds no workshop without the hall, and fences the same plot', () => {
    const y = yardLayout([]);
    expect(y.workshop).toBeNull();
    expect(y.passable).toEqual([]);
    expect(Math.max(...y.fence.flatMap(f => [f.u0, f.u1]))).toBe(YARD.uMax);
  });

  it('keeps a hall with no wall facing the road solid, since it gets no walls of its own', () => {
    // every wall at 45° to the yard's frame, so none faces the road
    const c = worldToYard(SKROT_HALL.x, SKROT_HALL.z),
      diamond = [
        [7, 0],
        [0, 7],
        [-7, 0],
        [0, -7],
      ].flatMap(([du, dv]) => {
        const p = yardToWorld(c.u + du!, c.v + dv!);
        return [p.x, p.z];
      }),
      y = yardLayout([{ p: [0, 0, 10, 0, 10, 10, 0, 10] }, { p: diamond }]);
    expect(y.workshop).toBeNull();
    expect(y.passable).toEqual([]);
  });

  it('gives the workshop an even floor clear of bumpy, rising ground, with a ramp from the door down to the yard', () => {
    const ground = (x: number, z: number) => 0.09 * (x + 500) + 0.3 * Math.sin(x / 7) * Math.cos(z / 5), // rises east, bumpy
      ws = yardLayout(FOOTPRINTS, ground).workshop!,
      floor = (x: number, z: number) => floorAt(ws, x, z, ground);
    let inside = 0;
    for (let x = ws.bounds.x0; x < ws.bounds.x1; x += 1.3)
      for (let z = ws.bounds.z0; z < ws.bounds.z1; z += 1.3) {
        if (!pointInPolygon(ws.outline as number[], x, z)) continue; // the bounds are a box round a turned rectangle
        const f = floor(x, z)!;
        inside++;
        expect(f).toBeGreaterThanOrEqual(ground(x, z));
        expect(f - ground(x, z)).toBeLessThan(1); // just clear of it, not a plinth
      }
    expect(inside).toBeGreaterThan(100);
    // even: halfway between two points, the floor is halfway between their heights
    const { bay } = ws,
      far = { x: bay.x + bay.inX * 12, z: bay.z + bay.inZ * 12 },
      a = floor(bay.x, bay.z)!,
      b = floor(far.x, far.z)!;
    expect(floor((bay.x + far.x) / 2, (bay.z + far.z) / 2)).toBeCloseTo((a + b) / 2, 6);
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

  it('stands the cars for sale straight, in rows between the ring and the workshop, clear of the way to its door and of the wrecks', () => {
    const y = yardLayout(FOOTPRINTS),
      ws = y.workshop!,
      wrecks = y.yardCars.filter(c => c.model !== 'traktor'), // the yard's own props are all wrecks; the cars for sale are in forSale
      fresh = y.forSale;
    expect(fresh.length).toBeGreaterThanOrEqual(7);
    expect(fresh.filter(c => c.model === 'traktor')).toHaveLength(1); // the green tractor, the one that still runs
    // in its type's only paint, so Plåt-Pelle offers no respray that its baked-paint model couldn't show
    expect(specFor('traktor').cols).toEqual(fresh.filter(c => c.model === 'traktor').map(c => c.colour));
    const mid = (ws.doorFrom + ws.doorTo) / 2,
      door = worldToYard(ws.doorWall.x0 + ws.doorWall.ux * mid, ws.doorWall.z0 + ws.doorWall.uz * mid),
      wall = Math.min(...[0, 2, 4, 6].map(i => worldToYard(ws.outline[i]!, ws.outline[i + 1]!).u));
    for (const c of fresh) {
      expect(c.tilt).toBe(0);
      expect(c.pitch).toBe(0);
      expect(c.stack).toBe(0);
      expect(c.u).toBeGreaterThan(RING_UV.u + 2); // clear of the drive from the gate to the ring
      expect(c.u).toBeLessThan(wall - 3); // a car's length short of the workshop's side
      // the cars for sale are fleet cars, not outlines, so the clear way above doesn't see them: 3 m clear of the line from the ring
      // to the door, a car's radius each
      const t = Math.max(
        0,
        Math.min(
          1,
          ((c.u - RING_UV.u) * (door.u - RING_UV.u) + (c.v - RING_UV.v) * (door.v - RING_UV.v)) /
            ((door.u - RING_UV.u) ** 2 + (door.v - RING_UV.v) ** 2),
        ),
      );
      expect(
        Math.hypot(c.u - RING_UV.u - t * (door.u - RING_UV.u), c.v - RING_UV.v - t * (door.v - RING_UV.v)),
      ).toBeGreaterThan(3);
      for (const w of wrecks) expect(Math.hypot(w.u - c.u, w.v - c.v)).toBeGreaterThan(5);
    }
    expect(wrecks.some(c => c.tilt !== 0)).toBe(true);
  });

  it('leaves the front row of cars for sale a clear way out towards the ring, with nothing standing in front of it', () => {
    const y = yardLayout(FOOTPRINTS),
      front = Math.min(...y.forSale.map(c => c.v));
    for (const c of y.forSale.filter(c => c.v === front))
      for (let v = front - 3; v >= RING_UV.v; v -= 0.5) expect(clearance(y.outlines, c.u, v)).toBeGreaterThan(CAR_R_M);
  });

  it('hangs the TILL SALU board flat on the workshop wall that faces the cars for sale, between their rows', () => {
    const y = yardLayout(FOOTPRINTS),
      sign = y.saleSign!,
      { x, z } = yardToWorld(sign.u, sign.v);
    expect(clearanceXZ([y.workshop!.outline as number[]], x, z)).toBeCloseTo(0, 5); // on the wall's middle line
    expect(Math.sin(sign.turn)).toBeLessThan(-0.95); // its front faces down the yard, towards the lot (-u)
    const vs = y.forSale.map(c => c.v);
    expect(sign.v).toBeGreaterThan(Math.min(...vs));
    expect(sign.v).toBeLessThan(Math.max(...vs));
    expect(yardLayout([]).saleSign).toBeNull();
  });

  it('keeps every car, heap and stack of tyres inside the fence and out of the workshop', () => {
    const y = yardLayout(FOOTPRINTS),
      ws = y.workshop!,
      inside = 0.15 + 0.05; // half the fence's thickness, and a little
    // a heap's solid is two squares, one turned by 45°, which reach r · 0.8 · √2 from its middle
    for (const h of y.heaps) {
      const reach = h.r * 0.8 * Math.SQRT2;
      expect(h.u - reach, `heap at ${h.u}, ${h.v}`).toBeGreaterThan(YARD.uMin + inside);
      expect(h.u + reach, `heap at ${h.u}, ${h.v}`).toBeLessThan(YARD.uMax - inside);
      expect(h.v - reach, `heap at ${h.u}, ${h.v}`).toBeGreaterThan(inside);
      expect(h.v + reach, `heap at ${h.u}, ${h.v}`).toBeLessThan(YARD.depth - inside);
    }
    for (const c of [...y.yardCars, ...y.forSale, ...y.heaps, ...y.tyres]) {
      const { x, z } = yardToWorld(c.u, c.v);
      expect(inYard(y, x, z), `${c.u}, ${c.v}`).toBe(true);
      expect(clearanceXZ([ws.outline as number[]], x, z), `${c.u}, ${c.v}`).toBeGreaterThan(1);
    }
  });

  it('has one broken tractor, leaning, with its wheel on the ground beside it', () => {
    const y = yardLayout(FOOTPRINTS),
      broken = y.yardCars.filter(c => c.model === 'traktor');
    expect(broken).toHaveLength(1);
    expect(broken[0]!.tilt).not.toBe(0);
    expect(Math.hypot(y.looseWheel!.u - broken[0]!.u, y.looseWheel!.v - broken[0]!.v)).toBeLessThan(3.5);
  });

  it('stands an oil drum and a stack of tyres inside the workshop, against its walls', () => {
    const ws = yardLayout(FOOTPRINTS).workshop!;
    const dressing = ws.props.filter(p => p.kind === WorkshopPropKind.DRUM || p.kind === WorkshopPropKind.STACK);
    expect(dressing.map(p => p.kind).sort()).toEqual(['drum', 'stack']);
    for (const p of dressing) {
      const { x, z } = yardToWorld(p.u, p.v);
      expect(pointInPolygon(ws.outline as number[], x, z)).toBe(true);
    }
  });
});
