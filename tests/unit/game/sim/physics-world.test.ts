import RAPIER from '@dimforge/rapier3d-compat';
import { beforeAll, describe, expect, it } from 'vitest';
import type { CarBody } from '#game/sim/car-body';
import { STEP_S } from '#game/sim/fixed-step';
import { PHYSICS } from '#game/sim/physics-tunables';
import {
  CHASSIS_GROUPS,
  DRIVEN_OBSTACLE_GROUPS,
  newSegmentHit,
  PhysicsWorld,
  type PhysicsWorldOptions,
  type PropPose,
  type PropSpec,
  speedAfterPushBack,
} from '#game/sim/physics-world';
import { BuildingKind } from '#world/data';
import { Decks } from '#world/decks';
import { landmarkPoint } from '#world/landmarks';
import { makeWorld, square } from '../../world/fixture';

beforeAll(() => RAPIER.init());

// A terrain as the heightfield hands it to its mesh: samples every 5 m over a 200 m square, no refined cells. Between
// samples the mesh is flat triangles, so `heightAt` is exact only where the ground is a plane.
function field(heightAt: (x: number, z: number) => number): PhysicsWorldOptions['heightfield'] {
  const half = 100,
    step = 5,
    coord = (i: number) => -half + i * step;
  return {
    nx: (half * 2) / step + 1,
    nz: (half * 2) / step + 1,
    sampleCoordX: coord,
    sampleCoordZ: coord,
    sampleHeight: (i, j) => heightAt(coord(i), coord(j)),
    heightAt,
  };
}
// ground that slopes both ways, so a grid listed the wrong way round shows
const sloped = field((x, z) => 0.1 * x + 0.02 * z);
const flat = field(() => 0);
// hills a few metres high and tens of metres apart, as in the village
const bumpy = field((x, z) => 3 * Math.sin(x / 13) + 2 * Math.cos(z / 7));
describe("the driven car's patch of the ground as drawn (#2166)", () => {
  // the ground as drawn: a road 1 m over the flat terrain west of x 10, and east of it a river, its surface at 0 and its
  // bed, where a car in it is drawn, 0.55 m under that
  const drawn = (x: number) => (x > 10 ? 0 : 1);
  const make = (railings: PhysicsWorldOptions['railings'] = []) =>
    new PhysicsWorld(RAPIER, {
      data: makeWorld({}),
      heightfield: flat,
      groundAt: drawn,
      waterBed: { inWater: x => x > 10, sinkM: 0.55 },
      railings,
      props: [],
    });
  // where a ray down from 10 m, filtered as the chassis's wheels cast theirs, meets something; null for nothing
  const wheelRay = (w: PhysicsWorld, x: number, z: number) => {
    const hit = w.world.castRay(
      new RAPIER.Ray({ x, y: 10, z }, { x: 0, y: -1, z: 0 }),
      20,
      true,
      undefined,
      CHASSIS_GROUPS,
    );
    return hit ? 10 - hit.timeOfImpact : null;
  };

  it('lets the chassis pass through the terrain, and stands it on the ground as drawn, the bed in water', () => {
    const w = make();
    expect(wheelRay(w, 0, 0)).toBeNull();
    w.followDrivenGround(0, 0);
    w.step(); // a new collider reaches the ray casts with the next step
    expect(wheelRay(w, 0, 0)).toBeCloseTo(1, 3);
    expect(wheelRay(w, 20, 3)).toBeCloseTo(-0.55, 3);
    expect(w.drivenGroundAt(20, 3)).toBeCloseTo(-0.55, 3);
    expect(w.drivenGroundAt(60, 0)).toBeNaN(); // off the patch
    // what isn't the chassis still meets the terrain, and the patch counts as ground for a shot
    expect(w.castRay(0, 10, 0, 0, -1, 0, 20)).toBeCloseTo(9, 3);
    w.dispose();
  });

  it('eases the bed in from the shore, so driving out of the water meets no step, and keeps the land as drawn', () => {
    const w = make();
    w.followDrivenGround(0, 0);
    // how far under the ground as drawn the wheels stand, from two samples short of the water out to the bed: none on
    // the land, then a fifth of the sink more at each metre's sample in the water, not all of it at once
    const sink = [9, 10, 11, 12, 13].map(x => drawn(x) - w.drivenGroundAt(x, 0));
    expect(sink.map(m => m / 0.55)).toEqual([0, 0, 3, 4, 5].map(fifths => expect.closeTo(fifths / 5, 3)));
    w.dispose();
  });

  it('moves with the car once it nears the edge, and only then, and goes when no car is driven', () => {
    const w = make(),
      before = w.world.colliders.len();
    w.followDrivenGround(0, 0);
    w.step();
    const withPatch = w.world.colliders.len();
    expect(withPatch).toBe(before + 1);
    w.followDrivenGround(8, -8); // still well inside: the same patch
    expect(w.world.colliders.len()).toBe(withPatch);
    expect(wheelRay(w, 40, 0)).toBeNull(); // past the patch's 24 m
    w.followDrivenGround(30, 0);
    w.step();
    expect(wheelRay(w, 40, 0)).toBeCloseTo(-0.55, 3);
    expect(w.world.colliders.len()).toBe(withPatch + 1); // the old patch stays while the new one reaches the ray casts
    for (let i = 0; i < 3; i++) {
      w.followDrivenGround(30, 0);
      w.step();
    }
    expect(w.world.colliders.len()).toBe(withPatch); // and then goes, before the car can reach its edge
    w.setDynamicDriven(null);
    expect(w.world.colliders.len()).toBe(before);
    w.dispose();
  });

  it('samples the next patch ahead of the car a little each step, so the move itself samples little', () => {
    let calls = 0;
    const w = new PhysicsWorld(RAPIER, {
      data: makeWorld({}),
      heightfield: flat,
      groundAt: () => {
        calls++;
        return 0;
      },
      props: [],
    });
    w.followDrivenGround(0, 0);
    expect(calls).toBe(49 * 49); // the first patch, all at once
    let mostInAStep = 0;
    for (let x = 1; x <= 13; x++) {
      calls = 0;
      w.followDrivenGround(x, 0);
      w.step();
      mostInAStep = Math.max(mostInAStep, calls);
    }
    expect(w.drivenGroundAt(40, 0)).toBe(0); // moved ahead: the first patch reached only to x 24
    expect(mostInAStep).toBeLessThan(200);
    w.dispose();
  });

  it('carries a bridge deck out one sample past its edge, so the deck stays level up to its railing', () => {
    // a deck 2 m over a river for |z| < 3.5, its edge between two samples
    const deckAt = (_x: number, z: number) => (Math.abs(z) < 3.5 ? 2 : null);
    const w = new PhysicsWorld(RAPIER, {
      data: makeWorld({}),
      heightfield: flat,
      groundAt: (x, z) => deckAt(x, z) ?? 0,
      decks: { deckAt },
      waterBed: { inWater: (_x, z) => Math.abs(z) >= 3.5, sinkM: 0.55 }, // a river under it
      props: [],
    });
    w.followDrivenGround(0, 0);
    expect(w.drivenGroundAt(0, 2)).toBeCloseTo(2, 3); // the river beside it doesn't sink the deck as it does a shore
    expect(w.drivenGroundAt(0, 3.6)).toBeCloseTo(2, 3); // just off the deck, where the railing stands: still level
    expect(w.drivenGroundAt(0, 5)).toBeLessThan(0); // further out, the river's bed
    w.dispose();
  });

  it("stands a jetty's planks as boxes over the lake bed, with no ground past their edges (#2602)", () => {
    // a jetty shaped as Slättsjön's diving jetty, at the origin, its top 0.4 m over a lake whose bed is 1.2 m under the level
    const deck = {
        x: 0,
        z: 0,
        angle: -2.2704,
        planks: [
          { u0: -0.6, u1: 0.6, v0: 0, v1: 8.75 },
          { u0: -1.05, u1: 1.05, v0: 8.75, v1: 42.1 },
          { u0: 1.05, u1: 5.2, v0: 12.75, v1: 15 },
          { u0: -1.05, u1: 5.7, v0: 37, v1: 42.1 },
        ],
      },
      jetty = new Decks([deck], () => 0),
      w = new PhysicsWorld(RAPIER, {
        data: makeWorld({}),
        heightfield: field(() => -1.2),
        groundAt: (x, z) => jetty.deckAt(x, z) ?? -1.2, // the ground as drawn, the planks in it, as the game's
        waterBed: { inWater: () => true, sinkM: 0.55 },
        jetties: jetty,
        props: [],
      }),
      at = (u: number, v: number) => landmarkPoint(deck, u, v);
    const end = at(0, 40);
    w.followDrivenGround(end.x, end.z);
    w.step();
    const ray = (p: { x: number; z: number }) => wheelRay(w, p.x, p.z) ?? Number.NaN;
    expect(ray(at(0, 39.5))).toBeCloseTo(0.4, 3); // the planks
    expect(ray(at(-0.8, 30))).toBeCloseTo(0.4, 3); // across the whole stem, out to its edge
    // 0.3 m past the end and off the side: the bed, unsunk as off a shore, so a car rolled off meets it with its wheels
    expect(ray(at(0, 42.4))).toBeCloseTo(-1.2, 1);
    expect(ray(at(-1.35, 30))).toBeCloseTo(-1.2, 1);
    expect(ray(at(0, 52))).toBeCloseTo(-1.75, 2); // a car's length and two samples more out: sunk as anywhere in the lake
    expect(w.drivenGroundAt(end.x, end.z)).toBeCloseTo(0.4, 3); // a car put on it is set down on its planks
    // a car in the water beside it meets the planks' side where they are drawn
    const side = at(-3, 30),
      across = landmarkPoint({ ...deck, x: 0, z: 0 }, 1, 0),
      hit = w.world.castRay(
        new RAPIER.Ray({ x: side.x, y: 0.2, z: side.z }, { x: across.x, y: 0, z: across.z }),
        5,
        true,
        undefined,
        CHASSIS_GROUPS,
      );
    expect(hit?.timeOfImpact).toBeCloseTo(3 - 1.05, 2);
    // to a loose thing (a ragdoll, a thrown box, a car in traffic) the planks are as any box: one slid along them stops
    const body = w.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(at(0, 30).x, 0.65, at(0, 30).z)
        .setLinvel(across.z * 3, 0, -across.x * 3), // along the stem, at 3 m/s
    );
    w.world.createCollider(RAPIER.ColliderDesc.cuboid(0.25, 0.25, 0.25), body);
    for (let i = 0; i < 90; i++) w.step();
    expect(Math.hypot(body.linvel().x, body.linvel().z)).toBeLessThan(0.1);
    w.dispose();
  });

  it("raises the car's ground to a jetty's top where it starts on dry land, so it drives up without a step (#2602)", () => {
    // a jetty along +z from the origin, its first 5 m over dry ground 0.3 m under its top, then the lake
    const deck = { x: 0, z: 0, angle: 0, planks: [{ u0: -1, u1: 1, v0: 0, v1: 20 }] },
      jetty = new Decks([deck], () => 0),
      dry = (z: number) => z < 5,
      bed = (z: number) => (dry(z) ? 0.1 : -1.2),
      w = new PhysicsWorld(RAPIER, {
        data: makeWorld({}),
        heightfield: field((_x, z) => bed(z)),
        groundAt: (x, z) => jetty.deckAt(x, z) ?? bed(z),
        waterBed: { inWater: (_x, z) => !dry(z), sinkM: 0.55 },
        jetties: jetty,
        props: [],
      });
    w.followDrivenGround(0, 0);
    expect(w.drivenGroundAt(0, -1)).toBeCloseTo(0.4, 3); // a sample out from its shore end: up to its top already
    expect(w.drivenGroundAt(0, -2)).toBeCloseTo(0.1, 3); // and then the shore
    expect(w.drivenGroundAt(0, 10)).toBeCloseTo(0.4, 3); // set down on it over the water
    w.dispose();
  });

  it('stops the chassis at a railing, but lets a shot through it', () => {
    // a railing across x 5, 0.2 m thick and 1.1 m over the road
    const w = make([{ p: [4.9, -5, 5.1, -5, 5.1, 5, 4.9, 5], topY: [2.1, 2.1, 2.1, 2.1], bottomY: 0.5 }]);
    w.step();
    const across = w.world.castRay(
      new RAPIER.Ray({ x: 0, y: 1.5, z: 0 }, { x: 1, y: 0, z: 0 }),
      20,
      true,
      undefined,
      CHASSIS_GROUPS,
    );
    expect(across?.timeOfImpact).toBeCloseTo(4.9, 2);
    const hit = newSegmentHit();
    expect(w.castSegment(0, 1.5, 0, 9, 1.5, 0, null, hit)).toBe(false);
    w.dispose();
  });

  it('stops the chassis at a trunk only it meets, but lets a shot and a look through it', () => {
    // a trunk 5 m along x, as driven-obstacles.ts stands one near the player's car
    const w = make();
    w.world.createCollider(
      RAPIER.ColliderDesc.cylinder(1.75, 0.3).setTranslation(5, 1.25, 0).setCollisionGroups(DRIVEN_OBSTACLE_GROUPS),
    );
    w.step();
    const across = w.world.castRay(
      new RAPIER.Ray({ x: 0, y: 1.5, z: 0 }, { x: 1, y: 0, z: 0 }),
      20,
      true,
      undefined,
      CHASSIS_GROUPS,
    );
    expect(across?.timeOfImpact).toBeCloseTo(4.7, 2);
    const hit = newSegmentHit();
    expect(w.castSegment(0, 1.5, 0, 9, 1.5, 0, null, hit)).toBe(false);
    expect(w.castRay(0, 1.5, 0, 1, 0, 0, 9)).toBeNull();
    w.dispose();
  });

  it('stops the chassis at a driven-only solid, but lets a shot and a look over a low wall through it', () => {
    // a landmark's low wall across x 5, stood up to a car's 1.1 m over the road though it is drawn lower
    const w = new PhysicsWorld(RAPIER, {
      data: makeWorld({}),
      heightfield: flat,
      groundAt: drawn,
      drivenSolids: [{ p: [4.9, -5, 5.1, -5, 5.1, 5, 4.9, 5], topY: [2.1, 2.1, 2.1, 2.1] }],
      props: [],
    });
    w.step();
    const across = w.world.castRay(
      new RAPIER.Ray({ x: 0, y: 1.5, z: 0 }, { x: 1, y: 0, z: 0 }),
      20,
      true,
      undefined,
      CHASSIS_GROUPS,
    );
    expect(across?.timeOfImpact).toBeCloseTo(4.9, 2);
    expect(w.castSegment(0, 1.5, 0, 9, 1.5, 0, null, newSegmentHit())).toBe(false);
    expect(w.castRay(0, 1.5, 0, 1, 0, 0, 9)).toBeNull();
    w.dispose();
  });
});

const mailbox = (x: number, z: number): PropSpec => ({
  x,
  z,
  baseY: 0,
  rotationY: 0,
  widthM: 0.34,
  depthM: 0.2,
  heightM: 1.3,
  massKg: 12,
});
// a Volvo-sized car heading east along z = `z`: the game's heading h points a car at (sin h, -cos h)
const car = (x: number, z = 0): CarBody => ({ x, z, h: Math.PI / 2, T: { lengthM: 4.8, widthM: 1.75 } });
const pose = (): PropPose => ({ x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 });
const world = (heightfield: PhysicsWorldOptions['heightfield'], props: PropSpec[] = []) =>
  new PhysicsWorld(RAPIER, { data: makeWorld({}), heightfield, props });
// drives a car east from x 0 at `speed` (m/s) for 1.5 s, a step at a time, along z = `z`; returns how far the mailbox at (10, 0) went
function drive(speed: number, z = 0) {
  const w = world(flat, [mailbox(10, 0)]),
    c = car(0, z);
  for (let t = 0; t < 1.5; t += STEP_S) {
    c.x += speed * STEP_S;
    w.follow([c], null, c, null);
    w.step();
  }
  const p = w.propPose(0, pose());
  w.dispose();
  return Math.hypot(p.x - 10, p.z);
}

// a round bale lying across a car heading east, at (10, 0), and a roadside post
const bale = (): PropSpec => ({
  ...mailbox(10, 0),
  rotationY: Math.PI / 2,
  widthM: 1.2,
  depthM: 1.2,
  heightM: 1.2,
  massKg: 700,
  round: true,
});
// a car driving east from x 0 at 25 m/s (90 km/h) into `prop`, stopping once its front is past where the prop stood,
// then 6 s for the prop to settle: the game's cars aren't slowed by what they hit here
function driveInto(prop: PropSpec) {
  const w = world(flat, [prop]),
    c = car(0);
  for (let k = 0; k < 360; k++) {
    if (c.x < 8) c.x += 25 / 60;
    w.follow([c], null, c, null);
    w.step();
  }
  const p = w.propPose(0, pose());
  w.dispose();
  return p;
}

// a heavy block, as heavy as a round bale, in the way of a car heading east, at (10, 0), and a light post
const heavy = (): PropSpec => ({ ...mailbox(10, 0), widthM: 1.2, depthM: 1.2, heightM: 1.2, massKg: 700 });
const post = (): PropSpec => ({ ...mailbox(10, 0), widthM: 0.12, depthM: 0.12, heightM: 1.05, massKg: 3 });
// a car coasting east from x 0 at 25 m/s (90 km/h) into `prop`, for 6 s, slowed by what pushes back as the game slows it
function coastInto(prop: PropSpec) {
  const w = world(flat, [prop]),
    c = { ...car(0), v: 25 },
    speeds: number[] = [];
  for (let k = 0; k < 360; k++) {
    c.x += c.v / 60;
    w.follow([c], null, c, null);
    w.step();
    c.v = speedAfterPushBack(c.v, w.takePushBack(c), PHYSICS.CAR_MASS_KG);
    speeds.push(c.v);
  }
  const p = w.propPose(0, pose());
  w.dispose();
  return { speeds, prop: p };
}

describe('speedAfterPushBack', () => {
  it('slows a car by the push back over its mass, toward a stop, never turning it round', () => {
    expect(speedAfterPushBack(20, 15_000, 1500)).toBeCloseTo(10);
    expect(speedAfterPushBack(-20, 15_000, 1500)).toBeCloseTo(-10);
    expect(speedAfterPushBack(5, 15_000, 1500)).toBe(0);
    expect(speedAfterPushBack(10, 0, 1500)).toBe(10);
  });
});

describe('PhysicsWorld', () => {
  it('stops only the chassis at the person who stands in the way, and not once they have gone (#2041)', () => {
    const w = world(flat),
      across = () =>
        w.world.castRay(
          new RAPIER.Ray({ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }),
          20,
          true,
          undefined,
          CHASSIS_GROUPS,
        );
    w.followSolidPerson(0, { x: 5, z: 0 }, 0.35);
    w.step();
    expect(across()?.timeOfImpact).toBeCloseTo(4.65, 2);
    // only the chassis: a shot and the police's sight (castSegment) pass him, as they did before he had a body
    expect(w.castSegment(0, 1, 0, 9, 1, 0, null, newSegmentHit())).toBe(false);
    w.followSolidPerson(0, null, 0.35);
    w.step();
    expect(across()).toBeNull();
    w.dispose();
  });

  it('stops the chassis at each solid person, Plåt-Pelle and Galne Gunnar, apart, and not at one who has gone in', () => {
    const w = world(flat),
      along = (z: number) =>
        w.world.castRay(new RAPIER.Ray({ x: 0, y: 1, z }, { x: 1, y: 0, z: 0 }), 20, true, undefined, CHASSIS_GROUPS);
    w.followSolidPerson(0, { x: 5, z: 0 }, 0.35);
    w.followSolidPerson(1, { x: 8, z: 10 }, 0.4);
    w.step();
    expect(along(0)?.timeOfImpact).toBeCloseTo(4.65, 2);
    expect(along(10)?.timeOfImpact).toBeCloseTo(7.6, 2);
    // the second goes indoors: only his body leaves, the first still stands
    w.followSolidPerson(1, null, 0.4);
    w.step();
    expect(along(10)).toBeNull();
    expect(along(0)?.timeOfImpact).toBeCloseTo(4.65, 2);
    w.dispose();
  });

  it('lays the ground where the terrain is, both ways round', () => {
    const w = world(sloped);
    for (const [x, z] of [
      [60, -40],
      [-30, 70],
      [0, 0],
    ]) {
      const down = w.castRay(x, 100, z, 0, -1, 0, 500);
      expect(down, `at (${x}, ${z})`).not.toBeNull();
      expect(100 - (down ?? 0), `at (${x}, ${z})`).toBeCloseTo(sloped.heightAt(x, z), 2);
    }
    w.dispose();
  });

  it("stands a building's walls up from its outline", () => {
    const data = makeWorld({ b: [{ p: square(20, -5, 10), h: 5, k: BuildingKind.OTHER }] });
    const w = new PhysicsWorld(RAPIER, { data, heightfield: flat, props: [] });
    // from the west, 2 m up, towards the wall at x 20
    expect(w.castRay(0, 2, 0, 1, 0, 0, 100)).toBeCloseTo(20, 2);
    // over the roof's edge, nothing
    expect(w.castRay(0, 8, 0, 1, 0, 0, 100)).toBeNull();
    w.dispose();
  });

  it("stands a solid up from its outline to its top over each corner, as Skroten's fence and heaps", () => {
    // a fence 0.3 m thick across x 20, 2.9 m tall over the ground at each corner, on ground that slopes up to the east
    const fence = [20, -10, 20.3, -10, 20.3, 10, 20, 10],
      topY = [0, 1, 2, 3].map(k => sloped.heightAt(fence[k * 2]!, fence[k * 2 + 1]!) + 2.9);
    const w = new PhysicsWorld(RAPIER, {
      data: makeWorld({}),
      heightfield: sloped,
      props: [],
      solids: [{ p: fence, topY }],
    });
    const foot = sloped.heightAt(20, 0);
    expect(w.castRay(0, foot + 2.5, 0, 1, 0, 0, 100)).toBeCloseTo(20, 2);
    expect(w.castRay(0, foot + 3.5, 0, 1, 0, 0, 25)).toBeNull(); // over its top, short of where the slope rises to meet the ray
    expect(w.castRay(0, foot + 2.5, 15, 1, 0, 0, 25)).toBeNull(); // past its end
    w.dispose();
  });

  it('stands a fence panel up the slope to its top over each end, so neither end sinks or floats', () => {
    // one 3 m panel running east, up ground that rises 0.3 m along it; a hull with one top height would miss one end
    const panel = [20, -0.15, 23, -0.15, 23, 0.15, 20, 0.15],
      topY = [0, 1, 2, 3].map(k => sloped.heightAt(panel[k * 2]!, panel[k * 2 + 1]!) + 2.9);
    const w = new PhysicsWorld(RAPIER, {
      data: makeWorld({}),
      heightfield: sloped,
      props: [],
      solids: [{ p: panel, topY }],
    });
    for (const x of [20.2, 22.8]) {
      const foot = sloped.heightAt(x, 0);
      expect(w.castRay(x, foot + 2.8, -10, 0, 0, 1, 20)).toBeCloseTo(9.85, 2); // just under its top
      expect(w.castRay(x, foot + 0.1, -10, 0, 0, 1, 20)).toBeCloseTo(9.85, 2); // just over the ground
      expect(w.castRay(x, foot + 3, -10, 0, 0, 1, 20)).toBeNull(); // just over its top
    }
    w.dispose();
  });

  it("stands a solid with a bottom clear of the ground, as the wall over Skroten's door, so a shot passes under it", () => {
    const w = new PhysicsWorld(RAPIER, {
      data: makeWorld({}),
      heightfield: flat,
      props: [],
      solids: [{ p: [20, -3, 20.3, -3, 20.3, 3, 20, 3], topY: [6, 6, 6, 6], bottomY: 3.8 }],
    });
    expect(w.castRay(0, 2, 0, 1, 0, 0, 100)).toBeNull(); // through the door
    expect(w.castRay(0, 5, 0, 1, 0, 0, 100)).toBeCloseTo(20, 2); // the wall over it
    w.dispose();
  });

  it("leaves out the walls of a building the solids replace, so a shot goes in at Skroten's door", () => {
    const data = makeWorld({ b: [{ p: square(20, -5, 10), h: 5, k: BuildingKind.OTHER }] });
    const w = new PhysicsWorld(RAPIER, { data, heightfield: flat, props: [], passable: [0] });
    expect(w.castRay(0, 2, 0, 1, 0, 0, 100)).toBeNull();
    w.dispose();
  });

  it("builds the walls again from the builder's houses: an added one stands, a moved one leaves its old place", () => {
    const w = new PhysicsWorld(RAPIER, { data: makeWorld({}), heightfield: flat, props: [] });
    expect(w.castRay(0, 2, 0, 1, 0, 0, 100)).toBeNull();
    // a house added at x 20, seen from the next step
    w.replaceWalls({ b: [{ p: square(20, -5, 10), h: 5, k: BuildingKind.OTHER }] }, []);
    w.step();
    expect(w.castRay(0, 2, 0, 1, 0, 0, 100)).toBeCloseTo(20, 2);
    // moved to x 40: nothing is left at x 20
    w.replaceWalls({ b: [{ p: square(40, -5, 10), h: 5, k: BuildingKind.OTHER }] }, []);
    w.step();
    expect(w.castRay(0, 2, 0, 1, 0, 0, 100)).toBeCloseTo(40, 2);
    // and one the solids replace stays out
    w.replaceWalls({ b: [{ p: square(40, -5, 10), h: 5, k: BuildingKind.OTHER }] }, [0]);
    w.step();
    expect(w.castRay(0, 2, 0, 1, 0, 0, 100)).toBeNull();
    w.dispose();
  });

  it('lays a knocked prop to rest on the pavement it stood on, a curb above the terrain, not on the terrain under it', () => {
    const CURB_M = 0.15,
      pavement = (x: number, z: number) => (x > 0 && x < 20 && z > -10 && z < 10 ? CURB_M : 0);
    // knocks a mailbox over where it stands, at (10, 0), and lets it settle; returns how high it lies, and the world
    const settle = (groundAt?: (x: number, z: number) => number) => {
      const w = new PhysicsWorld(RAPIER, {
        data: makeWorld({}),
        heightfield: flat,
        groundAt,
        props: [{ ...mailbox(10, 0), baseY: groundAt ? CURB_M : 0, isTarget: true }],
      });
      w.knockProp(0, 10, 1.2, 0, 8, 0, 0); // a push at the top, along x
      // a frame a step, as at 60 fps: the cells beside its own are built a frame at a time
      for (let t = 0; t < 3; t += 1 / 60) {
        w.step();
        w.buildRaisedGround();
      }
      return { y: w.propPose(0, pose()).y, w };
    };
    // lying on any side, its middle is at least half its thinnest side (0.2 m deep) above what it lies on
    const onTerrain = settle(),
      onPavement = settle(pavement);
    expect(onTerrain.y).toBeLessThan(CURB_M + 0.1);
    expect(onPavement.y).toBeGreaterThan(CURB_M + 0.1 - 0.01);
    // and a shot that meets the pavement meets the ground
    const hit = newSegmentHit();
    expect(onPavement.w.castSegment(5, 3, 5, 5, -1, 5, null, hit)).toBe(true);
    expect(hit.y).toBeCloseTo(CURB_M, 2);
    expect(hit.kind).toBe('ground');
    // once it is back on its stand, nothing needs the pavement, and it goes: a cast meets the terrain
    for (let t = 0; t < 120 && onPavement.w.loosened.length; t += 1 / 60) onPavement.w.step();
    expect(onPavement.w.loosened).toEqual([]);
    for (let t = 0; t < 2; t += 1 / 60) onPavement.w.step();
    expect(onPavement.w.castRay(5, 3, 5, 0, -1, 0, 10)).toBeCloseTo(3, 2);
    onTerrain.w.dispose();
    onPavement.w.dispose();
  });

  it('builds the pavement under a prop at once though an earlier knock queued its cell', () => {
    const CURB_M = 0.15,
      pavement = (x: number, z: number) => (x > 40 && z > 40 ? CURB_M : 0),
      w = new PhysicsWorld(RAPIER, {
        data: makeWorld({}),
        heightfield: flat,
        groundAt: pavement,
        props: [
          { ...mailbox(31, 31), isTarget: true }, // on the terrain, in cell (1, 1)
          { ...mailbox(50, 50), baseY: CURB_M, isTarget: true }, // on the pavement, in cell (3, 3): the last the first queues
        ],
      });
    // a car knocks both in one step: the first knock queues the second's cell among its neighbours, built one a frame,
    // and the second's own cell must still be built before it falls
    w.knockProp(0, 31, 1.2, 31, 8, 0, 0);
    w.knockProp(1, 50, 1.2 + CURB_M, 50, 8, 0, 0);
    w.step();
    expect(w.castRay(60, 3, 60, 0, -1, 0, 10)).toBeCloseTo(3 - CURB_M, 2); // the pavement in its cell, beside it
    w.dispose();
  });

  it("builds the cells round a knocked prop from the frame after its own, so the knock's frame doesn't pay for both", () => {
    const CURB_M = 0.15,
      w = new PhysicsWorld(RAPIER, {
        data: makeWorld({}),
        heightfield: flat,
        groundAt: () => CURB_M,
        props: [{ ...mailbox(8, 8), baseY: CURB_M, isTarget: true }], // in the middle of cell (0, 0)
      });
    // the four cells beside its own, by where a ray down their middles meets the pavement rather than the terrain
    const besideBuilt = () =>
      [
        [-8, 8],
        [24, 8],
        [8, -8],
        [8, 24],
      ].filter(([x, z]) => (w.castRay(x, 3, z, 0, -1, 0, 10) ?? 10) < 3 - CURB_M / 2).length;
    // a ray meets what was built only after the next step, which brings Rapier's queries up to date
    w.knockProp(0, 8, 1.2 + CURB_M, 8, 8, 0, 0);
    w.step();
    w.buildRaisedGround(); // the knock's frame: its own cell only
    w.step();
    expect(w.castRay(2, 3, 2, 0, -1, 0, 10)).toBeCloseTo(3 - CURB_M, 2); // its own, clear of the mailbox
    expect(besideBuilt()).toBe(0);
    w.buildRaisedGround(); // the next frame: one from the queue
    w.step();
    expect(besideBuilt()).toBe(1);
    w.dispose();
  });

  it('brings a few props into the world a step as a car comes near many, and those within its reach at once', () => {
    // 24 mailboxes in a ring 11 m round where the car stops, and one 3 m beside it
    const ring = Array.from({ length: 24 }, (_, k) =>
        mailbox(11 * Math.cos((k / 24) * 2 * Math.PI), 11 * Math.sin((k / 24) * 2 * Math.PI)),
      ),
      w = world(flat, [...ring, mailbox(0, 3)]),
      c = car(-0.5);
    w.follow([c], null, c, null);
    c.x += 0.5; // the car moves: it comes near all of them in one step
    w.follow([c], null, c, null);
    expect(w.joined).toContain(24); // the one beside it, however many joined before it
    expect(w.joined.length).toBe(9); // 8 of the ring, and that one, at once or past the 8
    w.step();
    c.x += 0.01;
    w.follow([c], null, c, null);
    expect(w.joined.length).toBe(17); // 8 more
    for (let i = 0; i < 3; i++) {
      w.step();
      c.x += 0.01;
      w.follow([c], null, c, null);
    }
    expect(w.joined.length).toBe(25); // the rest over the next steps
    w.dispose();
  });

  it('lets a prop leave with someone standing beside it, as people knock nothing loose', () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(8, 0);
    w.follow([c], null, c, null);
    c.x += 1; // the car comes near: the mailbox joins, anchored
    w.follow([c], null, c, null);
    expect(w.joined).toEqual([0]);
    c.x = -90; // it drives off, and someone stands at the mailbox, 100 m from it
    w.follow([c], null, c, null);
    w.followPeople([{ x: 10.6, z: 0, scale: 1 }], c);
    for (let i = 0; i < 60; i++) w.step();
    expect(w.joined).toEqual([]);
    w.dispose();
  });

  it('takes a prop out of the world again once no car is near it, and keeps one that was knocked', () => {
    const w = world(flat, [mailbox(10, 0), mailbox(10, 15)]),
      c = car(8, 7.5);
    w.follow([c], null, c, null);
    c.x += 1; // a car passes between them: both join, anchored
    w.follow([c], null, c, null);
    expect([...w.joined].sort()).toEqual([0, 1]);
    // the second is knocked, away from the first; the car drives off, out of the join distance and its margin
    w.knockProp(1, 10, 0.6, 15, 0, 0, 30);
    c.x = -90;
    w.follow([c], null, c, null);
    for (let i = 0; i < 60; i++) w.step();
    expect(w.joined).toEqual([1]); // the anchored one has left; the knocked one stays until it's back on its stand
    expect(w.propPose(0, pose()).x).toBe(10); // back to data, standing where it's drawn
    w.dispose();
  });

  it('keeps an anchored prop in the world while a knocked one lies beside it', () => {
    const w = world(flat, [mailbox(10, 0), mailbox(10, 1.5)]),
      c = car(-1, 4);
    w.follow([c], null, c, null);
    c.x += 1;
    w.follow([c], null, c, null);
    w.knockProp(1, 10, 0.6, 1.5, 0, 0, 5); // tipped over beside the first
    c.x = -90;
    w.follow([c], null, c, null);
    for (let i = 0; i < 60; i++) w.step();
    expect([...w.joined].sort()).toEqual([0, 1]); // else the knocked one could slide through where the first stood
    w.dispose();
  });

  it('draws a falling prop between its last two steps, as far as the frame is into the next', () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(-1);
    w.follow([c], null, c, null);
    c.x += 1;
    w.follow([c], null, c, null);
    w.knockProp(0, 10, 1.2, 0, 0, 20, 30); // up and away
    for (let i = 0; i < 5; i++) w.step();
    const before = w.propPose(0, pose());
    w.step();
    const after = w.propPose(0, pose());
    const drawn = w.drawnPose(0, 0.5, pose()); // half way to the next step: a 120 Hz frame with no step in it
    expect(after.z).not.toBeCloseTo(before.z, 2); // it moved in that step
    expect(drawn.z).toBeCloseTo((before.z + after.z) / 2, 6);
    expect(drawn.y).toBeCloseTo((before.y + after.y) / 2, 6);
    expect(Math.hypot(drawn.qx, drawn.qy, drawn.qz, drawn.qw)).toBeCloseTo(1, 6);
    w.dispose();
  });

  it('leaves the props out of the world until a car drives near, not the player', () => {
    const w = world(bumpy, [mailbox(10, 0), mailbox(60, 0)]);
    for (let i = 0; i < 30; i++) w.step();
    w.follow([], { x: 0, z: 0 }, { x: 0, z: 0 }, null);
    expect(w.joined).toEqual([]);
    const c = car(-1);
    w.follow([c], null, c, null); // a car that has just come into the world hasn't moved yet
    c.x += 1;
    w.follow([c], null, c, null);
    expect(w.joined).toEqual([0]); // 10 m away, not the one 60 m away
    w.dispose();
  });

  it('anchors a prop that joins on uneven ground where it stands, until something knocks it', () => {
    // 25 mailboxes on a 3 m grid round a car that drives in and stops, none in its way, turned every which way
    const props = Array.from({ length: 25 }, (_, i) => {
      const x = 20 + (i % 5) * 3,
        z = 4 + Math.floor(i / 5) * 3;
      return { ...mailbox(x, z), baseY: bumpy.heightAt(x, z), rotationY: i };
    });
    const w = world(bumpy, props),
      c = car(15);
    for (let i = 0; i < 10; i++) {
      c.x += 0.5;
      w.follow([c], null, c, null);
      w.step();
    }
    for (let i = 0; i < 180; i++) w.step();
    expect(w.joined.length).toBeGreaterThan(10);
    expect(w.loosened).toEqual([]);
    expect(w.awakeProps).toBe(0);
    w.dispose();
  });

  it('sends a mailbox flying when a car drives through it', () => {
    const w = world(flat, [mailbox(10, 0)]);
    const c = car(0);
    // 15 m/s, about 54 km/h, for a second
    for (let i = 0; i < 60; i++) {
      c.x += 15 * STEP_S;
      w.follow([c], null, c, null);
      w.step();
    }
    const p = w.propPose(0, pose());
    expect(Math.hypot(p.x - 10, p.z)).toBeGreaterThan(2); // knocked metres from where it stood
    expect(Math.abs(p.qw)).toBeLessThan(0.99); // and turned over
    expect(w.loosened).toEqual([0]);
    w.dispose();
  });

  it.each([
    [8, 0],
    [25, 0],
    [45, 0],
    [8, 0.6],
    [25, 0.6],
    [45, 0.6],
  ])(
    "knocks a mailbox away at %d m/s, %d m off the car's middle, rather than letting the car pass through it",
    (speed, off) => {
      expect(drive(speed, off)).toBeGreaterThan(1);
    },
  );

  it('lets the player walk into a mailbox that stands, and leaves it standing', () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(0),
      player = { x: 9.3, z: 0 };
    for (let i = 0; i < 6; i++) {
      c.x += 0.5; // the car brings it into the world
      player.x += 0.1; // the player walks into it: 0.4 m round, they reach its face at 9.83 on the second step
      w.follow([c], player, player, null);
      w.step();
    }
    expect(w.joined).toEqual([0]);
    expect(w.loosened).toEqual([]);
    w.dispose();
  });

  it("puts the player's body where the player stands the first time it hears of them, not a sweep up from below", () => {
    const w = world(flat),
      player = { x: 20, z: 5 };
    w.follow([], player, player, null);
    // biome-ignore lint/complexity/useLiteralKeys: playerBody is private, so w.playerBody would not compile
    const at = w['playerBody'].translation();
    expect([at.x, at.z]).toEqual([20, 5]);
    expect(at.y).toBeCloseTo(0.9); // a person 1.8 m tall, standing on the ground
    // the first step it takes moves its body that step's length, not the 1000 m up from where it waited
    player.x += 0.05;
    w.follow([], player, player, null);
    w.step();
    // biome-ignore lint/complexity/useLiteralKeys: playerBody is private, so w.playerBody would not compile
    expect(Math.hypot(w['playerBody'].linvel().x, w['playerBody'].linvel().y)).toBeLessThan(5);
    w.dispose();
  });

  it("lays a car's capsule where its body is, ahead of its origin on a model whose body is off-centre", () => {
    // the game's heading h points a car at (sin h, -cos h): east, then north, so both parts of the offset are tried
    for (const [h, fx, fz] of [
      [Math.PI / 2, 1, 0],
      [0, 0, -1],
    ]) {
      const w = world(flat),
        c = { ...car(0), h };
      c.T.bodyAheadM = 0.5;
      w.follow([c], null, c, null);
      w.step(); // ray casts read the broad phase, which a step builds
      const y = c.T.widthM / 2, // the capsule's middle
        // how far along the car's heading a ray from 10 m ahead, or behind, first meets it
        meets = (from: number) => {
          const d = w.castRay(fx * from, y, fz * from, -fx * Math.sign(from), 0, -fz * Math.sign(from), 20) ?? 0;
          return from - Math.sign(from) * d;
        };
      // its nose is half its length ahead of the body's middle, its tail as far behind
      expect(meets(10), `nose, heading ${h}`).toBeCloseTo(0.5 + c.T.lengthM / 2, 2);
      expect(meets(-10), `tail, heading ${h}`).toBeCloseTo(0.5 - c.T.lengthM / 2, 2);
      w.dispose();
    }
  });

  it("brings a prop into the world by how near the car's body is, not its middle", () => {
    const joinM = PHYSICS.PROP_JOIN_M;
    PHYSICS.PROP_JOIN_M = 4;
    try {
      // 6 m ahead of the car's middle once it has moved, 3.6 m from its nose
      const w = world(flat, [mailbox(6.5, 0)]),
        c = car(0);
      w.follow([c], null, c, null);
      c.x += 0.5;
      w.follow([c], null, c, null);
      expect(w.joined).toEqual([0]);
      w.dispose();
    } finally {
      PHYSICS.PROP_JOIN_M = joinM;
    }
  });

  it('flies a car in the air over a mailbox it passes above, and knocks it over on the ground', () => {
    const pass = (air: number) => {
      const w = world(flat, [mailbox(10, 0)]),
        c = { ...car(0), air }; // air: m off the ground, off a lip
      for (let t = 0; t < 1.5; t += STEP_S) {
        c.x += 20 * STEP_S;
        w.follow([c], null, c, null);
        w.step();
      }
      const p = w.propPose(0, pose());
      w.dispose();
      return Math.hypot(p.x - 10, p.z);
    };
    expect(pass(0)).toBeGreaterThan(1);
    expect(pass(3)).toBeLessThan(0.01); // the capsule's underside is 3 m up, over the 1.3 m mailbox
  });

  it('turns a car that has just come into the world the way it faces, before it ever moves', () => {
    const w = world(flat),
      c = car(0); // facing east
    w.follow([c], null, c, null);
    // the body turns π - h about y, so its capsule's z, the car's length, lies along x
    // biome-ignore lint/complexity/useLiteralKeys: carBodies is private, so w.carBodies would not compile
    const q = w['carBodies'].get(c)?.rotation();
    expect(q?.y).toBeCloseTo(Math.sin((Math.PI - c.h) / 2));
    expect(q?.w).toBeCloseTo(Math.cos((Math.PI - c.h) / 2));
  });

  it('leaves the externally driven car without a kinematic body, and gives it one again once released', () => {
    const w = world(flat),
      a = car(0),
      b = car(-20);
    // biome-ignore lint/complexity/useLiteralKeys: carBodies is private, so w.carBodies would not compile
    const bodies = w['carBodies'];
    w.follow([a, b], null, a, null);
    expect(bodies.has(a)).toBe(true);
    w.setDynamicDriven(a);
    expect(bodies.has(a)).toBe(false); // the kinematic body already made for it is removed
    w.follow([a, b], null, a, null);
    expect(bodies.has(a)).toBe(false);
    expect(bodies.has(b)).toBe(true);
    w.setDynamicDriven(null);
    w.follow([a, b], null, a, null);
    expect(bodies.has(a)).toBe(true);
    w.dispose();
  });

  it("jumps a car that is put somewhere far, so it doesn't sweep across the village and launch what it touches", () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(-60);
    w.follow([c], null, c, null);
    w.step();
    c.x = 50; // a respawn: past the mailbox, in one frame
    w.follow([c], null, c, null);
    w.step();
    expect(w.loosened).toEqual([]);
    w.dispose();
  });

  it('puts a knocked mailbox back on its stand 90 s after the knock, once the player is far from it', () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(0);
    for (let i = 0; i < 60; i++) {
      c.x += 15 * STEP_S;
      w.follow([c], null, c, null);
      w.step();
    }
    expect(w.loosened).toEqual([0]);
    // the car is put 500 m away at once, out of sight of both where the mailbox lies and where it stood
    c.x = 500;
    w.follow([c], null, c, null);
    const seconds = (s: number) => {
      for (let i = 0; i < s * 60; i++) w.step();
    };
    seconds(84); // 85 s since the start, 84 and a bit since the knock: still down
    expect(w.loosened).toEqual([0]);
    seconds(7); // 91 s since the knock: back, anchored where it stood
    expect(w.loosened).toEqual([]);
    expect(w.isLoose(0)).toBe(false);
    const p = w.propPose(0, pose());
    expect([p.x, p.y, p.z]).toEqual([10, expect.closeTo(0.65, 5), 0]);
    w.dispose();
  });

  it('leaves a mailbox the player knocked over with the car they drive down, however long and far away', () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(0);
    for (let i = 0; i < 60; i++) {
      c.x += 15 * STEP_S;
      w.follow([c], null, c, c);
      w.step();
    }
    expect(w.loosened).toEqual([0]);
    c.x = 500;
    w.follow([c], null, c, c);
    for (let i = 0; i < 300 * 60; i++) w.step(); // five minutes, 500 m away
    expect(w.loosened).toEqual([0]);
    w.dispose();
  });

  it('puts back a mailbox traffic knocked over while the player drives another car', () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(0),
      mine = car(-50, 20);
    for (let i = 0; i < 60; i++) {
      c.x += 15 * STEP_S;
      w.follow([c, mine], null, mine, mine);
      w.step();
    }
    expect(w.loosened).toEqual([0]);
    c.x = 500;
    mine.x = -500;
    w.follow([c, mine], null, mine, mine);
    for (let i = 0; i < 100 * 60; i++) w.step();
    expect(w.loosened).toEqual([]);
    w.dispose();
  });

  it('puts the oldest props the player knocked over back once more than PHYSICS.PROPS_KEPT_MAX lie down', () => {
    const was = PHYSICS.PROPS_KEPT_MAX;
    PHYSICS.PROPS_KEPT_MAX = 1;
    try {
      const w = world(flat, [mailbox(10, 0), mailbox(40, 0)]),
        c = car(0);
      // the first mailbox at about 0.4 s, the second 2 s later
      for (let i = 0; i < 4 * 60; i++) {
        c.x += 15 * STEP_S;
        w.follow([c], null, c, c);
        w.step();
      }
      expect(w.loosened).toEqual([0, 1]);
      c.x = 500;
      w.follow([c], null, c, c);
      for (let i = 0; i < 100 * 60; i++) w.step();
      expect(w.loosened).toEqual([1]); // the older went back as traffic's do; the newer stays
      w.dispose();
    } finally {
      PHYSICS.PROPS_KEPT_MAX = was;
    }
  });

  // puts the cars 500 m away, out of sight of every stand, and runs `s` seconds
  const awayFor = (w: PhysicsWorld, cars: CarBody[], s: number) => {
    for (const c of cars) c.x = 500;
    w.follow(cars, null, cars[0] ?? { x: 500, z: 0 }, null);
    for (let i = 0; i < s * 60; i++) w.step();
  };

  it('leaves a mailbox the player shot over down', () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(8, 4);
    w.follow([c], null, c, null);
    c.x += 1; // traffic passes: it joins, anchored
    w.follow([c], null, c, null);
    w.knockProp(0, 10, 1.2, 0, 0, 0, 20);
    awayFor(w, [c], 100);
    expect(w.loosened).toEqual([0]);
    w.dispose();
  });

  it("lets a knocked mailbox fly through the driven car's trunks, which stand only for its chassis", () => {
    const flight = (obstacle: boolean) => {
      const w = world(flat, [mailbox(10, 0)]),
        c = car(8, 4);
      w.follow([c], null, c, null);
      c.x += 1; // traffic passes: it joins, anchored
      w.follow([c], null, c, null);
      // a trunk 1 m east of the mailbox, as driven-obstacles.ts stands one near the player's car
      if (obstacle)
        w.world.createCollider(
          RAPIER.ColliderDesc.cylinder(1.75, 0.3)
            .setTranslation(11, 1.25, 0)
            .setCollisionGroups(DRIVEN_OBSTACLE_GROUPS),
        );
      w.knockProp(0, 10, 0.65, 0, 120, 0, 0); // 10 m/s east
      for (let k = 0; k < 30; k++) w.step();
      const x = w.propPose(0, pose()).x;
      w.dispose();
      return x;
    };
    const past = flight(true);
    expect(past).toBeGreaterThan(12);
    expect(past).toBeCloseTo(flight(false), 3);
  });

  it('keeps a mailbox down that one the player shot over knocks over in turn', () => {
    // with room for one kept prop, the second, kept by the chain and the newer, sends the shot one back; were it not
    // kept, the shot one, still kept and lying on its stand, would hold it down and neither would go back
    const was = PHYSICS.PROPS_KEPT_MAX;
    PHYSICS.PROPS_KEPT_MAX = 1;
    try {
      const w = world(flat, [mailbox(10, 0), mailbox(10, 1)]),
        c = car(8, 4);
      w.follow([c], null, c, null);
      c.x += 1; // traffic passes: both join, anchored
      w.follow([c], null, c, null);
      w.knockProp(0, 10, 1.2, 0, 0, 0, 20); // shot at the top: it tips onto the second
      for (let i = 0; i < 2 * 60; i++) w.step();
      expect([...w.loosened].sort()).toEqual([0, 1]);
      awayFor(w, [c], 100);
      expect(w.loosened).toEqual([1]);
      w.dispose();
    } finally {
      PHYSICS.PROPS_KEPT_MAX = was;
    }
  });

  it("doesn't count a target the player knocked over among the props that stay down", () => {
    const was = PHYSICS.PROPS_KEPT_MAX;
    PHYSICS.PROPS_KEPT_MAX = 1;
    try {
      const w = world(flat, [mailbox(10, 0), { ...mailbox(30, 0), isTarget: true }]),
        c = car(8, 4);
      w.follow([c], null, c, null);
      c.x += 1; // the mailbox joins; the target is in the world from the start
      w.follow([c], null, c, null);
      w.knockProp(0, 10, 1.2, 0, 0, 0, 20);
      w.step();
      w.knockProp(1, 30, 1.2, 0, 0, 0, 20); // the newer: counted, it would send the mailbox back
      awayFor(w, [c], 100);
      expect(w.loosened).toEqual([0]); // the mailbox stays down; the target stood up by its own rule
      w.dispose();
    } finally {
      PHYSICS.PROPS_KEPT_MAX = was;
    }
  });

  it('leaves a mailbox traffic knocked over down once the player drives into it', () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(0, 0),
      mine = car(-40, 0);
    // traffic knocks it east, then the player's car comes along the same line and runs into it where it lies
    for (let i = 0; i < 6 * 60; i++) {
      if (i < 60) c.x += 15 * STEP_S;
      else c.x = 500;
      mine.x += 15 * STEP_S;
      w.follow([c, mine], null, mine, mine);
      w.step();
    }
    expect(w.loosened).toEqual([0]);
    awayFor(w, [mine, c], 100);
    expect(w.loosened).toEqual([0]);
    w.dispose();
  });

  it('leaves a mailbox traffic knocked over down once the player shoots it', () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(0),
      mine = car(-50, 20);
    for (let i = 0; i < 60; i++) {
      c.x += 15 * STEP_S;
      w.follow([c, mine], null, mine, mine);
      w.step();
    }
    expect(w.loosened).toEqual([0]);
    w.knockProp(0, 10, 1.2, 0, 0, 0, 20); // shot where it lies
    awayFor(w, [c, mine], 100);
    expect(w.loosened).toEqual([0]);
    w.dispose();
  });

  it('puts back a mailbox traffic throws against the car the player drives while it stands', () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(0, 0),
      mine = car(16, 0); // parked across the mailbox's way, the player in it
    for (let i = 0; i < 3 * 60; i++) {
      c.x = i < 60 ? c.x + 15 * STEP_S : 500;
      w.follow([c, mine], null, mine, mine);
      w.step();
    }
    expect(w.loosened).toEqual([0]);
    mine.x = -500;
    awayFor(w, [c, mine], 100);
    expect(w.loosened).toEqual([]);
    w.dispose();
  });

  it('leaves a knocked mailbox down while the player is near where it lies, or where it stood', () => {
    for (const viewer of [
      { x: 10, z: 0 }, // at its stand
      { x: 60, z: 0 }, // past where it lies, 75 m from its stand
    ]) {
      const w = world(flat, [mailbox(10, 0)]),
        c = car(0);
      for (let i = 0; i < 60; i++) {
        c.x += 15 * STEP_S;
        w.follow([c], null, viewer, null);
        w.step();
      }
      c.x = 500;
      w.follow([c], null, viewer, null);
      for (let i = 0; i < 120 * 60; i++) w.step();
      expect(w.loosened, `with the player at (${viewer.x}, ${viewer.z})`).toEqual([0]);
      w.dispose();
    }
  });

  it('leaves a knocked mailbox down while a car stands on its stand, and puts it back once the car has gone', () => {
    const w = world(flat, [mailbox(10, 0)]),
      c = car(0),
      viewer = { x: 500, z: 0 }; // the player is far from it all along
    for (let i = 0; i < 60; i++) {
      c.x += 15 * STEP_S;
      w.follow([c], null, viewer, null);
      w.step();
    }
    expect(w.loosened).toEqual([0]);
    const seconds = (s: number) => {
      for (let i = 0; i < s * 60; i++) w.step();
    };
    // parked across the stand, heading east: its body reaches from x 7.6 to 12.4, and 0.875 m either side of z 0.5
    c.x = 10;
    c.z = 0.5;
    w.follow([c], null, viewer, null);
    seconds(120);
    expect(w.loosened).toEqual([0]);
    // beside the stand, its side 0.3 m from the mailbox's corner: still too near
    c.z = 0.875 + Math.hypot(0.17, 0.1) + 0.3;
    w.follow([c], null, viewer, null);
    w.step();
    seconds(2);
    expect(w.loosened).toEqual([0]);
    c.z = 4; // a lane away
    w.follow([c], null, viewer, null);
    w.step();
    seconds(2);
    expect(w.loosened).toEqual([]);
    const p = w.propPose(0, pose());
    expect([p.x, p.y, p.z]).toEqual([10, expect.closeTo(0.65, 5), 0]);
    w.dispose();
  });

  it('leaves a knocked mailbox down while another knocked prop lies on its stand, until that one goes back', () => {
    // two mailboxes 30 m apart, each knocked by a car of its own: the first at once, the second a minute later
    const w = world(flat, [mailbox(10, 0), mailbox(10, 30)]),
      viewer = { x: 500, z: 0 };
    const knock = (z: number) => {
      const c = car(0, z);
      for (let i = 0; i < 60; i++) {
        c.x += 15 * STEP_S;
        w.follow([c], null, viewer, null);
        w.step();
      }
      w.follow([], null, viewer, null); // and it is gone
    };
    const seconds = (s: number) => {
      for (let i = 0; i < s * 60; i++) w.step();
    };
    knock(0);
    seconds(59);
    knock(30);
    expect([...w.loosened].sort()).toEqual([0, 1]);
    // the second is laid on the first one's stand: there is no way to aim a knocked mailbox, so its body is moved by hand
    const second = (w as unknown as { propBodies: { setTranslation(v: object, wake: boolean): void }[] }).propBodies[1];
    second.setTranslation({ x: 10.2, y: 0.3, z: 0.1 }, true);
    seconds(39); // 100 s since the first knock, 40 since the second: the first is due, and its stand is taken
    expect([...w.loosened].sort()).toEqual([0, 1]);
    seconds(55); // 95 s since the second knock: it went back to its own stand, and the first followed at the next check
    expect(w.loosened).toEqual([]);
    const p = w.propPose(0, pose());
    expect([p.x, p.y, p.z]).toEqual([10, expect.closeTo(0.65, 5), 0]);
    w.dispose();
  });

  it("puts knocked mailboxes back together when they lie on each other's stands, once none of them must stay down", () => {
    // three mailboxes 30 m apart, each knocked by a car of its own: two at once, the third a minute later
    const w = world(flat, [mailbox(10, 0), mailbox(10, 30), mailbox(10, 60)]),
      viewer = { x: 500, z: 0 };
    const knock = (z: number) => {
      const c = car(0, z);
      for (let i = 0; i < 60; i++) {
        c.x += 15 * STEP_S;
        w.follow([c], null, viewer, null);
        w.step();
      }
      w.follow([], null, viewer, null); // and it is gone
    };
    const seconds = (s: number) => {
      for (let i = 0; i < s * 60; i++) w.step();
    };
    knock(0);
    knock(30);
    seconds(58);
    knock(60);
    expect(w.loosened).toEqual([0, 1, 2]);
    // the first two are laid on each other's stands, and the third on the second one's, 30 m from the first one's:
    // bodies moved by hand, as above
    const bodies = (w as unknown as { propBodies: { setTranslation(v: object, wake: boolean): void }[] }).propBodies;
    bodies[0].setTranslation({ x: 10.3, y: 0.3, z: 29.9 }, true);
    bodies[1].setTranslation({ x: 10.1, y: 0.3, z: 0 }, true);
    bodies[2].setTranslation({ x: 9.6, y: 0.3, z: 30.2 }, true);
    // 100 s since the first two were knocked, 40 since the third. The third stays down, on the second one's stand, so the
    // second stays; and so the first stays too, though the only prop on its stand, the second, was due like itself
    seconds(39);
    // in the order they were knocked: one put back and knocked loose again by what lay on its stand would be last
    expect(w.loosened).toEqual([0, 1, 2]);
    seconds(55); // 95 s since the third was knocked: all three went back in the one check
    expect(w.loosened).toEqual([]);
    for (const [i, z] of [
      [0, 0],
      [1, 30],
      [2, 60],
    ]) {
      const p = w.propPose(i, pose());
      expect([p.x, p.y, p.z]).toEqual([10, expect.closeTo(0.65, 5), z]);
    }
    seconds(5); // and they stay: none was put back touching another
    expect(w.loosened).toEqual([]);
    w.dispose();
  });

  it("leaves a knocked mailbox down while a fallen lamp's pole lies across its stand, the lamp's middle 2 m away", () => {
    // a mailbox, and 30 m off a 6 m lamp with its arm, each knocked by a car of its own: the lamp a minute later
    const lamp: PropSpec = {
      ...mailbox(10, 30),
      widthM: 0.2,
      depthM: 0.2,
      heightM: 6,
      parts: [{ x: 0, y: 2.85, z: 0.6, hx: 0.15, hy: 0.15, hz: 0.6, massKg: 18 }],
    };
    const w = world(flat, [mailbox(10, 0), lamp]),
      viewer = { x: 500, z: 0 };
    const knock = (z: number) => {
      const c = car(0, z);
      for (let i = 0; i < 60; i++) {
        c.x += 15 * STEP_S;
        w.follow([c], null, viewer, null);
        w.step();
      }
      w.follow([], null, viewer, null); // and it is gone
    };
    const seconds = (s: number) => {
      for (let i = 0; i < s * 60; i++) w.step();
    };
    knock(0);
    seconds(59);
    knock(30);
    expect(w.loosened).toEqual([0, 1]);
    // the lamp is laid on its side along x, its middle 2 m east of the mailbox's stand and its pole across it: its body
    // is moved by hand, as above
    type Body = { setTranslation(v: object, wake: boolean): void; setRotation(q: object, wake: boolean): void };
    const fallen = (w as unknown as { propBodies: Body[] }).propBodies[1];
    fallen.setTranslation({ x: 12, y: 0.15, z: 0 }, true);
    fallen.setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }, true);
    seconds(39); // 100 s since the mailbox was knocked, 40 since the lamp: the mailbox is due, and the lamp lies on its stand
    // in the order they were knocked: a mailbox put back and knocked loose again by the lamp would be last
    expect(w.loosened).toEqual([0, 1]);
    seconds(55); // 95 s since the lamp was knocked: both went back
    expect(w.loosened).toEqual([]);
    const p = w.propPose(0, pose());
    expect([p.x, p.y, p.z]).toEqual([10, expect.closeTo(0.65, 5), 0]);
    w.dispose();
  });

  it('lets a car drive into a hollow goal by its mouth, and take it along once it meets the net', () => {
    // a goal at (10, 0) with its mouth to the west, the way the car comes from: posts, a crossbar and a net at the back
    const wide = 7.56,
      goal: PropSpec = {
        ...mailbox(10, 0),
        rotationY: -Math.PI / 2,
        widthM: wide,
        depthM: 2.12,
        heightM: 2.56,
        massKg: 130,
        hollow: true,
        parts: [
          { x: -3.72, y: 0, z: 1, hx: 0.06, hy: 1.28, hz: 0.06, massKg: 30 },
          { x: 3.72, y: 0, z: 1, hx: 0.06, hy: 1.28, hz: 0.06, massKg: 30 },
          { x: 0, y: 1.22, z: 1, hx: wide / 2, hy: 0.06, hz: 0.06, massKg: 40 },
          { x: 0, y: -0.73, z: -1.06, hx: wide / 2, hy: 0.55, hz: 0.03, massKg: 30 },
        ],
      };
    const w = world(flat, [goal]),
      c = car(0),
      to = (x: number, speed = 6) => {
        while (c.x < x) {
          c.x += speed * STEP_S;
          w.follow([c], null, c, null);
          w.step();
        }
      };
    to(8.2); // its nose is 1.6 m in past the goal line, under the crossbar, 0.5 m short of the net
    expect(w.joined).toEqual([0]);
    expect(w.loosened).toEqual([]);
    to(12);
    expect(w.loosened).toEqual([0]);
    const p = w.propPose(0, pose());
    expect(p.x).toBeGreaterThan(12); // shoved along by the car in it
    expect(Math.abs(p.z)).toBeLessThan(1);
    w.dispose();

    // past its side, a hand's breadth off the post: not touched, though well inside a circle round the goal
    const by = world(flat, [goal]),
      past = car(0, 4.9);
    for (; past.x < 20; past.x += 0.1) {
      by.follow([past], null, past, null);
      by.step();
    }
    expect(by.loosened).toEqual([]);
    by.dispose();
  });

  it("lets a car in under a small goal's crossbar, 2 m up", () => {
    // as above, its crossbar's underside exactly 2 m over its foot, worked out from its boxes as rapier-lab.ts does
    const wide = 5.2,
      goal: PropSpec = {
        ...mailbox(10, 0),
        rotationY: -Math.PI / 2,
        widthM: wide,
        depthM: 1.5,
        heightM: 2.1,
        hollow: true,
        parts: [{ x: 0, y: 2.05 - 2.1 / 2, z: 0.7, hx: wide / 2, hy: 0.05, hz: 0.05, massKg: 40 }],
      };
    const w = world(flat, [goal]),
      c = car(0);
    while (c.x < 8.2) {
      c.x += 6 * STEP_S;
      w.follow([c], null, c, null);
      w.step();
    }
    expect(w.loosened).toEqual([]);
    w.dispose();
  });

  it("gives a prop more boxes on the same body, turned with it: a lamp's arm", () => {
    // a 6 m pole at (10, 0) facing +x (rotationY π/2), with a 1.2 m arm at the top reaching towards +x
    const lamp: PropSpec = {
      ...mailbox(10, 0),
      rotationY: Math.PI / 2,
      widthM: 0.2,
      depthM: 0.2,
      heightM: 6,
      parts: [{ x: 0, y: 2.85, z: 0.6, hx: 0.15, hy: 0.15, hz: 0.6, massKg: 18 }],
    };
    const w = world(flat, [lamp]),
      c = car(4, 8); // drives along z = 8, far enough not to touch it, near enough to bring it into the world
    c.x += 1;
    w.follow([c], null, c, null);
    c.x += 1;
    w.follow([c], null, c, null);
    w.step();
    expect(w.joined).toEqual([0]);
    // straight down onto the arm, 1 m out from the pole along +x: it is there, 5.7 to 6 m up
    expect(10 - (w.castRay(11, 10, 0, 0, -1, 0, 20) ?? 0)).toBeCloseTo(6, 2);
    // and not on the other side
    expect(10 - (w.castRay(9, 10, 0, 0, -1, 0, 20) ?? 0)).toBeCloseTo(0, 2);
    w.dispose();
  });

  it('says where each standing target stands and whether it is down, for a homing shot, apart from the movers', () => {
    const w = world(flat, [
      { ...mailbox(0, 20), isTarget: true },
      mailbox(5, 5), // not a target
      { ...mailbox(10, 20), isTarget: true, moves: true },
      { ...mailbox(20, 20), isTarget: true },
    ]);
    const boards: { x: number; z: number; down: boolean }[] = [];
    w.boardsNow(boards);
    expect(boards).toEqual([
      { x: 0, z: 20, down: false },
      { x: 20, z: 20, down: false },
    ]);
    const first = boards[0];
    w.knockProp(3, 20, 1, 20.1, 0, 0, -10); // the second board, shot from the south
    w.step();
    w.boardsNow(boards);
    expect(boards[0]).toBe(first); // the same entries, rewritten, so a shot locked onto one sees it go down
    expect(boards.map(b => b.down)).toEqual([false, true]);
    w.dispose();
  });

  it('moves a standing prop along its path, where a shot meets it, and lets it fall on from there when knocked', () => {
    // a board 1 m square on a post, 1.8 m tall, that the caller moves east at 4 m/s along z = 20
    const board: PropSpec = {
      ...mailbox(0, 20),
      widthM: 0.1,
      depthM: 0.1,
      heightM: 1.8,
      massKg: 6,
      moves: true,
      parts: [{ x: 0, y: 0.4, z: 0, hx: 0.5, hy: 0.5, hz: 0.025, massKg: 4 }],
    };
    const w = world(flat, [board]),
      hit = newSegmentHit(),
      p = pose(),
      speed = 4;
    expect(w.joined).toEqual([0]); // in the world from the start, with nothing near
    let x = 0;
    const frame = () => {
      x += speed * STEP_S;
      w.moveStanding(0, x, 0, 20, 0);
      w.step();
    };
    for (let k = 0; k < 60; k++) frame();
    expect(w.isLoose(0)).toBe(false);
    expect(w.drawnPose(0, 0, p).x).toBeCloseTo(4, 6); // drawn where it is: 4 m along after a second
    expect(p.y).toBeCloseTo(0.9, 6); // standing
    // a shot from the south, at the board's height, meets it where it is now, and not where it started
    const at = (x: number) => w.castSegment(x, 1.3, 30, x, 1.3, 10, null, hit) && hit.prop === 0;
    expect(at(4.3)).toBe(true); // beside the post
    expect(hit.z).toBeCloseTo(20.025, 2); // the board's south face
    expect(at(0.3)).toBe(false);
    w.knockProp(0, 4.3, 1.3, 20.025, 0, 0, -10); // a shot from the south
    for (let k = 0; k < 60; k++) frame(); // its path goes on without it
    expect(w.isLoose(0)).toBe(true);
    w.propPose(0, p);
    expect(p.y).toBeLessThan(0.5); // down
    expect(p.x).toBeGreaterThan(4.5); // having gone on east, as it was moving
    expect(p.x).toBeLessThan(x - 1); // but not with its path
    w.dispose();
  });

  it('puts a knocked moving target back on its path where the path has got to, and moves it on from there', () => {
    const w = world(flat, [{ ...mailbox(0, 20), isTarget: true, moves: true }]),
      p = pose();
    let x = 0;
    const frame = () => {
      x += STEP_S; // east at 1 m/s
      w.moveStanding(0, x, 0, 20, Math.PI);
      w.step();
    };
    frame();
    w.knockProp(0, x, 1, 20.1, 0, 0, -10);
    for (let k = 0; k < 360; k++) frame(); // the target's reset time, 4 s, and the check once a second after it
    expect(w.isLoose(0)).toBe(false);
    for (let k = 0; k < 30; k++) frame();
    w.propPose(0, p);
    expect(p.x).toBeCloseTo(x, 6);
    expect(p.y).toBeCloseTo(0.65, 6); // standing
    expect(Math.abs(p.qy)).toBeCloseTo(1, 6); // turned as its path says: half a turn
    w.dispose();
  });

  it('keeps a knocked moving target down while a loose prop lies within its reach along its rail', () => {
    // a board on a post that reaches 2 m ahead of it, as the moose does, and a mailbox knocked down 1.8 m from the post
    const mover: PropSpec = {
      ...mailbox(0, 20),
      widthM: 0.1,
      depthM: 0.05,
      isTarget: true,
      moves: true,
      parts: [{ x: 0.5, y: 0.4, z: 0, hx: 1.5, hy: 0.4, hz: 0.025, massKg: 10 }],
    };
    const w = world(flat, [mover, mailbox(10, 18)]),
      bodies = (w as unknown as { propBodies: { setTranslation(v: object, wake: boolean): void }[] }).propBodies;
    const frames = (n: number) => {
      for (let k = 0; k < n; k++) {
        w.followPeople([], { x: 0, z: 15 }); // the player near the range, so the mailbox is in the world for the shots
        w.moveStanding(0, 0, 0, 20, 0); // held still on its rail
        w.step();
      }
    };
    frames(1);
    w.knockProp(0, 0, 1, 20.1, 0, 0, -10);
    w.knockProp(1, 10, 1, 18.1, 0, 0, -10);
    bodies[1].setTranslation({ x: 1.8, y: 0.3, z: 20 }, true); // under where the board would stand
    frames(360); // the target's reset time, 4 s, and the check once a second after it
    expect(w.isLoose(0)).toBe(true);
    bodies[1].setTranslation({ x: 10, y: 0.3, z: 40 }, true); // out of its way
    frames(90);
    expect(w.isLoose(0)).toBe(false);
    w.dispose();
  });

  it('knocks a moving prop loose when it runs into a parked car or a player standing still', () => {
    // a 3 m board running east at 4 m/s along z = 20, its middle from x 0, toward something standing at x 10
    const board: PropSpec = {
      ...mailbox(0, 20),
      widthM: 0.1,
      depthM: 0.05,
      heightM: 1.8,
      moves: true,
      parts: [{ x: 0.5, y: 0.4, z: 0, hx: 1.5, hy: 0.4, hz: 0.025, massKg: 10 }], // reaching 2 m ahead of its post
    };
    for (const what of ['car', 'player'] as const) {
      const w = world(flat, [board]),
        parked = car(10, 20);
      let x = 0,
        knockedAt = Number.NaN;
      for (let k = 0; k < 180 && Number.isNaN(knockedAt); k++) {
        if (what === 'car') w.follow([parked], null, parked, null);
        else w.follow([], { x: 10, z: 20 }, { x: 10, z: 20 }, null);
        x += 4 * STEP_S;
        w.moveStanding(0, x, 0, 20, 0);
        w.step();
        if (w.isLoose(0)) knockedAt = x;
      }
      // its nose, 2 m ahead of its post, meets the car's tail 2.4 m short of its middle, or the player's 0.3 m capsule
      const meets = what === 'car' ? 10 - 2.4 - 2 : 10 - 0.3 - 2;
      expect(knockedAt, what).toBeGreaterThan(meets - 0.2);
      expect(knockedAt, what).toBeLessThan(meets + 0.05);
      w.dispose();
    }
  });

  it('lets a moving prop past where Plåt-Pelle stood while his body is parked in his hut (#2041)', () => {
    // a 3 m board running east at 4 m/s along z = 0, over (0, 0), under which his capsule waits 1000 m down
    const board: PropSpec = {
      ...mailbox(-6, 0),
      widthM: 0.1,
      depthM: 0.05,
      heightM: 1.8,
      moves: true,
      parts: [{ x: 0.5, y: 0.4, z: 0, hx: 1.5, hy: 0.4, hz: 0.025, massKg: 10 }],
    };
    const w = world(flat, [board]);
    w.followSolidPerson(0, { x: 30, z: 30 }, 0.35);
    w.followSolidPerson(0, null, 0.35);
    let x = -6;
    for (let k = 0; k < 180; k++) {
      x += 4 * STEP_S;
      w.moveStanding(0, x, 0, 0, 0);
      w.step();
    }
    expect(x).toBeGreaterThan(5);
    expect(w.isLoose(0)).toBe(false);
    w.dispose();
  });

  it("puts back a moving prop that isn't a target and walks into the player's car while it stands", () => {
    // every moving prop in the game is a range target, which is never kept; this pins the rule for one that isn't
    const board: PropSpec = {
      ...mailbox(0, 20),
      widthM: 0.1,
      depthM: 0.05,
      heightM: 1.8,
      moves: true,
      parts: [{ x: 0.5, y: 0.4, z: 0, hx: 1.5, hy: 0.4, hz: 0.025, massKg: 10 }],
    };
    const w = world(flat, [board]),
      mine = car(10, 20); // parked across the board's way, the player in it
    let x = 0;
    for (let k = 0; k < 180 && !w.isLoose(0); k++) {
      w.follow([mine], null, mine, mine);
      x += 4 * STEP_S;
      w.moveStanding(0, x, 0, 20, 0);
      w.step();
    }
    expect(w.isLoose(0)).toBe(true);
    awayFor(w, [mine], 100);
    expect(w.loosened).toEqual([]); // not kept: the player's car stood still
    w.dispose();
  });

  it('turns a moving prop with its path, and lets it fall without the spin of its last turn', () => {
    const w = world(flat, [{ ...mailbox(0, 20), moves: true }]),
      p = pose();
    // half a turn in one step: Rapier gives its body the spin that takes, 188 rad/s
    w.moveStanding(0, 0, 0, 20, Math.PI);
    w.step();
    expect(Math.abs(w.propPose(0, p).qy)).toBeCloseTo(1, 6);
    w.knockProp(0, 0, 1, 20.1, 0, 0, 0);
    w.step();
    const before = w.propPose(0, pose());
    w.step();
    w.propPose(0, p);
    // how far it turned in the step after: next to nothing, where that spin would turn it three radians
    const dot = Math.abs(before.qx * p.qx + before.qy * p.qy + before.qz * p.qz + before.qw * p.qw);
    expect(2 * Math.acos(Math.min(1, dot))).toBeLessThan(0.05);
    w.dispose();
  });

  it("knocks a fence's panel off when a car drives through it, at its middle or near one end", () => {
    for (const [z, heightM, massKg] of [
      [0, 1.05, 15], // a picket panel
      [0.9, 1.05, 15],
      [0, 2.6, 20], // a chain-link panel and its rail, tall and light
    ]) {
      // a 2.4 m panel across the road at x 10, its length along z
      const panel: PropSpec = {
          ...mailbox(10, 0),
          rotationY: Math.PI / 2,
          widthM: 2.4,
          depthM: 0.1,
          heightM,
          massKg,
        },
        w = world(flat, [panel]),
        c = car(0, z);
      for (let t = 0; t < 1.5; t += 1 / 60) {
        c.x += 15 / 60;
        w.follow([c], null, c, null);
        w.step();
      }
      const p = w.propPose(0, pose());
      expect(w.isLoose(0), `hit at z ${z}`).toBe(true);
      expect(Math.hypot(p.x - 10, p.z), `hit at z ${z}`).toBeGreaterThan(2);
      w.dispose();
    }
  });

  it('rolls a round bale hit at 90 km/h on a little way, slowly, until it stops', () => {
    const prop = driveInto(bale());
    expect(prop.x - 10).toBeGreaterThan(5); // it rolled on
    expect(prop.x - 10).toBeLessThan(25); // but not across the field
    expect(Math.abs(prop.z)).toBeLessThan((prop.x - 10) / 3); // mostly along the car's way, round side first
    expect(prop.y).toBeCloseTo(0.6, 1); // on its side still
  });

  it('brings a pyramid of bales down when a car knocks one at its foot loose', () => {
    // 4 + 3 + 2 + 1 bales 1.5 m across, a row along x from x 10, 0.12 m apart, each above in the groove of two under it
    const d = 1.5,
      step = d + 0.12,
      layer = Math.sqrt(d ** 2 - (step / 2) ** 2),
      props: PropSpec[] = [];
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 4 - k; i++)
        props.push({
          ...bale(),
          x: 10 + (i + k / 2) * step,
          z: 0,
          rotationY: Math.PI / 2,
          depthM: d,
          heightM: d,
          widthM: 1.3,
          baseY: k * layer,
        });
    const w = world(flat, props),
      c = car(0, 0);
    // stood still with the car near, the pyramid stands: anchored, nothing slides or settles
    for (let k = 0; k < 30; k++) {
      c.x += 0.001;
      w.follow([c], null, c, null);
      w.step();
    }
    expect(w.loosened).toEqual([]);
    let lastY = w.propPose(9, pose()).y,
      fastestFallMs = 0;
    for (let t = 0; t < 3; t += 1 / 60) {
      if (c.x < 8) c.x += 10 / 60; // into the foot at 36 km/h, then stops
      w.follow([c], null, c, null);
      w.step();
      const y = w.propPose(9, pose()).y;
      fastestFallMs = Math.max(fastestFallMs, (lastY - y) * 60);
      lastY = y;
    }
    expect(w.isLoose(9)).toBe(true); // the top one too
    // it falls as anything does: damping its whole velocity, as Rapier's linear damping does, held it under g / 2 (4.9 m/s)
    expect(fastestFallMs).toBeGreaterThan(5.5);
    expect(w.propPose(9, pose()).y).toBeLessThan(3 * layer + d / 2 - 0.5); // and it has come down
    w.dispose();
  });

  it('leaves a knocked bale off its stand on a pyramid while one it lay on stays down, then puts them back together', () => {
    // two bales 1.62 m apart at the foot, and one in their groove
    const d = 1.5,
      step = d + 0.12,
      foot = (x: number): PropSpec => ({ ...bale(), x, depthM: d, heightM: d, widthM: 1.3 }),
      props = [
        foot(10),
        foot(10 + step),
        { ...foot(10 + step / 2), baseY: Math.sqrt(d ** 2 - (step / 2) ** 2), restsOn: [0, 1] },
      ],
      w = world(flat, props),
      c = car(0),
      viewer = { x: 300, z: 0 };
    for (let k = 0; k < 2; k++) {
      c.x += 0.5; // props join only round a car that moves
      w.follow([c], null, c, null);
    }
    w.step();
    for (const i of [0, 1, 2]) w.knockProp(i, props[i].x, 1, 0, 0, 0, 0);
    expect([...w.loosened].sort()).toEqual([0, 1, 2]);
    // the car goes; the first foot bale is laid 80 m from the player, so it stays down, and the other two by their stands
    w.follow([], null, viewer, null);
    const inside = w as unknown as {
        propBodies: { setTranslation(v: object, wake: boolean): void }[];
        keptByProp: Uint8Array;
      },
      bodies = inside.propBodies;
    inside.keptByProp.fill(0); // knocked as traffic's are: what the player shoots over stays down
    bodies[0].setTranslation({ x: 220, y: d / 2, z: 0 }, true);
    bodies[2].setTranslation({ x: 10 + step / 2, y: d / 2, z: 6 }, true);
    const seconds = (s: number) => {
      for (let i = 0; i < s * 60; i++) w.step();
    };
    seconds(100);
    expect([...w.loosened].sort()).toEqual([0, 2]); // the other foot bale is back, but not the one on top
    bodies[0].setTranslation({ x: 10, y: d / 2, z: -6 }, true); // as far from the player as the rest
    seconds(2);
    expect(w.loosened).toEqual([]);
    expect(w.propPose(2, pose()).y).toBeCloseTo(props[2].baseY + d / 2, 5);
    w.dispose();
  });

  it('slows a car hard on a 700 kg prop at 90 km/h, as sharing momentum would, and throws the prop on ahead', () => {
    const { speeds, prop } = coastInto(heavy());
    // a 1500 kg car keeping its momentum with a 700 kg prop loses 25 · 700 / 2200 ≈ 8 m/s; an elastic knock twice that
    const lost = 25 - Math.min(...speeds.slice(0, 60));
    expect(lost).toBeGreaterThan(7);
    expect(lost).toBeLessThan(16);
    expect(prop.x - 10).toBeGreaterThan(1); // it was pushed on
  });

  it('counts the knock once, and nothing for a prop pinned against a wall the car keeps driving into', () => {
    const wall = [10.7, -5, 11, -5, 11, 5, 10.7, 5],
      w = new PhysicsWorld(RAPIER, {
        data: makeWorld({}),
        heightfield: flat,
        props: [heavy()],
        solids: [{ p: wall, topY: [3, 3, 3, 3] }],
      }),
      c = car(0),
      speed = 3,
      carKg = PHYSICS.CAR_MASS_KG,
      most = (700 * speed * carKg) / (carKg + 700); // a knock that leaves the prop at the car's speed
    let total = 0,
      late = 0; // from 2 s after the car reaches it (at about 2.3 s), the prop pressed against the wall
    for (let k = 0; k < 540; k++) {
      c.x += speed / 60; // the game keeps driving it on, whatever is in the way
      w.follow([c], null, c, null);
      w.step();
      const ns = w.takePushBack(c);
      expect(ns).toBeLessThanOrEqual(2 * most); // an elastic knock, the prop bouncing off at twice the car's speed
      total += ns;
      if (k >= 420) late += ns;
    }
    // the knock counts, and a bounce back off the wall; pressed against it after, the prop takes nothing more
    expect(total).toBeGreaterThan(0);
    expect(late).toBeLessThan(most / 20); // counted as Rapier reports it, about this much every step
    w.dispose();
  });

  it('lets a car pull away through a fallen lamp post it pushes, foot down', () => {
    // a 120 kg pole lying across the road just ahead of a car at a stop, which speeds up at 4 m/s² for 4 s. Counted as
    // Rapier reports it, the solver's push to part them stopped the car dead about 5 m on. A second part, both in the
    // car's way, as a street lamp's pole and arm are: two contacts, one prop's take
    const arm = { x: 0, y: 0, z: 0.4, hx: 0.15, hy: 0.15, hz: 0.3, massKg: 20 },
      w = world(flat, [{ ...mailbox(10, 0), widthM: 0.25, depthM: 6, heightM: 0.25, massKg: 100, parts: [arm] }]),
      c = { ...car(7.5), v: 0 };
    for (let k = 0; k < 240; k++) {
      c.v += 4 / 60;
      c.x += c.v / 60;
      w.follow([c], null, c, null);
      w.step();
      c.v = speedAfterPushBack(c.v, w.takePushBack(c), PHYSICS.CAR_MASS_KG);
    }
    w.dispose();
    expect(c.v).toBeGreaterThan(14); // 16 m/s with nothing in the way
  });

  it('lets a car through a roadside post with next to no loss of speed', () => {
    const { speeds } = coastInto(post());
    expect(speeds[speeds.length - 1]).toBeGreaterThan(24);
  });

  it("keeps the push back for the car that pushed, and forgets it once it's read", () => {
    const w = world(flat, [heavy()]),
      c = car(0),
      parked = car(-50, 30);
    let pushed = 0;
    for (let k = 0; k < 60; k++) {
      c.x += 25 / 60;
      w.follow([c, parked], null, c, null);
      w.step();
      pushed += w.takePushBack(c);
      expect(w.takePushBack(parked)).toBe(0);
    }
    expect(pushed).toBeGreaterThan(1000);
    expect(w.takePushBack(c)).toBe(0);
    w.dispose();
  });

  // a fast car `thrower` at z = 0 drives east into a bin at x = -4 and throws it on, at the slow car `c` ahead of it
  // (rear at x = -2.4 at first), which keeps driving east at `speed` m/s (5 unless said); returns what `c` and `thrower` were pushed back by,
  // and how close the last prop (the bin) came to `c`'s rear: the least gap between them, in metres
  function throwBinAt(c: CarBody, props: PropSpec[], speed = 5) {
    const w = world(flat, props),
      thrower = car(-12, 0);
    let onThrower = 0,
      gap = Number.POSITIVE_INFINITY;
    for (let k = 0; k < 90; k++) {
      c.x += speed / 60;
      if (k < 20) thrower.x += 30 / 60; // it stops after a third of a second, short of the bale
      w.follow([c, thrower], null, c, null);
      w.step();
      onThrower += w.takePushBack(thrower);
      // the car's rear is 2.4 m behind its origin, the bin's front 0.3 m ahead of its centre
      gap = Math.min(gap, c.x - 2.4 - w.propPose(props.length - 1, pose()).x - 0.3);
    }
    const onC = w.takePushBack(c); // read once, as if it were all one frame
    w.dispose();
    return { onC, onThrower, gap };
  }
  const bin = (): PropSpec => ({ ...mailbox(-4, 0), widthM: 0.6, depthM: 0.6, heightM: 0.9, massKg: 40 });

  it('counts nothing for a prop that presses on the car from behind as it drives on', () => {
    const { onC, onThrower, gap } = throwBinAt(car(0), [bin()]);
    expect(onThrower).toBeGreaterThan(100); // the bin was knocked, and pushed back on the car that knocked it
    expect(gap).toBeLessThan(0.15); // and it was thrown on, to the car's rear
    expect(onC).toBe(0);
  });

  it("leaves a bale's push back as it is when a bin presses on the rear in the same frames", () => {
    const alone = throwBinAt(car(0), [heavy()], 10),
      both = throwBinAt(car(0), [heavy(), bin()], 10);
    expect(alone.onC).toBeGreaterThan(1000);
    expect(both.gap).toBeLessThan(0.15); // the bin did reach the rear
    expect(both.onC).toBeCloseTo(alone.onC, 0);
  });
});

describe('what only sight meets', () => {
  // a house 10 m square, walls 5 m high, under a pitched roof whose ridge runs north–south along x 25, 3.5 m over the
  // walls (ROOF_PITCH 0.7 of the 5 m half width); and a hedge 1.6 m high along z 10, from x -5 to 5
  const make = () =>
    new PhysicsWorld(RAPIER, {
      data: makeWorld({ b: [{ p: square(20, -5, 10), h: 5, k: BuildingKind.OTHER, g: [25, -5, 25, 5, 5] }] }),
      heightfield: flat,
      props: [],
      sightWalls: [{ p: [-5, 10, 5, 10], heightM: 1.6 }],
    });
  const hit = newSegmentHit();

  it('hides someone on the far slope of a roof from the street, but not one at its edge', () => {
    const w = make();
    // from a street eye at 1.6 m to a chest 1.1 m over the far slope at x 28 (6.4 m up): the line clears the wall at
    // x 20 and meets the near slope at about x 21.7, which only the sight world holds
    expect(w.castSegment(0, 1.6, 0, 28, 7.5, 0, null, hit)).toBe(false);
    expect(w.sightBlocked(0, 1.6, 0, 28, 7.5, 0, hit)).toBe(true);
    expect(hit.x).toBeCloseTo(21.7, 0);
    expect(w.sightBlocked(0, 1.6, 0, 20.5, 6.45, 0, hit)).toBe(false); // at the edge, 0.35 m up the slope
    w.dispose();
  });

  it('built ahead, in an idle moment, sees the roof and the hedge as when built at the first look', () => {
    const w = make();
    w.prepareSight();
    w.prepareSight(); // built once
    expect(w.sightBlocked(0, 1.6, 0, 28, 7.5, 0, hit)).toBe(true); // the roof
    expect(w.sightBlocked(0, 1.1, 20, 0, 1.1, 0, hit)).toBe(true); // across the hedge at z 10
    w.dispose();
  });

  it('hides someone behind a hedge from sight alone: shots and everything else pass through it', () => {
    const w = make();
    expect(w.sightBlocked(0, 1.6, 0, 0, 1.1, 20, hit)).toBe(true);
    expect(hit.z).toBeCloseTo(9.85, 1); // its near side
    expect(w.castSegment(0, 1.6, 0, 0, 1.1, 20, null, hit)).toBe(false);
    expect(w.sightBlocked(0, 5, 0, 0, 1.6, 20, hit)).toBe(false); // over it, from a window
    expect(w.sightBlocked(10, 1.6, 0, 10, 1.1, 20, hit)).toBe(false); // past its end
    w.dispose();
  });

  it("follows the builder's houses: a moved roof hides from where it stands now, not from where it stood", () => {
    const w = make();
    expect(w.sightBlocked(0, 1.6, 0, 28, 7.5, 0, hit)).toBe(true); // built from the world's own house, at x 20 to 30
    // moved 20 m north: its old place hides nothing, its new one does, by the same line moved with it
    w.replaceWalls({ b: [{ p: square(20, -25, 10), h: 5, k: BuildingKind.OTHER, g: [25, -25, 25, -15, 5] }] }, []);
    expect(w.sightBlocked(0, 1.6, 0, 28, 7.5, 0, hit)).toBe(false);
    expect(w.sightBlocked(0, 1.6, -20, 28, 7.5, -20, hit)).toBe(true);
    expect(w.sightBlocked(0, 1.6, 0, 0, 1.1, 20, hit)).toBe(true); // and the hedge, which no house holds, still hides
    w.dispose();
  });
});

describe('a box added while you play', () => {
  it('stops a shot as a wall and says which box, turned as asked, and is gone once removed', () => {
    const w = world(flat);
    // 3 m long and 0.12 m thick, turned a quarter: its length runs north to south, across x = 10
    const handle = w.addBlock({ x: 10, y: 0, z: 0, hx: 1.5, hy: 0.95, hz: 0.06, yaw: Math.PI / 2 });
    w.step();
    const hit = newSegmentHit();
    expect(w.castSegment(0, 1, 0, 20, 1, 0, null, hit)).toBe(true);
    expect(hit.kind).toBe('wall');
    expect(hit.block).toBe(handle);
    expect(hit.x).toBeCloseTo(10 - 0.06, 2);
    expect(w.castSegment(0, 1, 1.4, 20, 1, 1.4, null, hit)).toBe(true); // within its length
    expect(w.castSegment(0, 1, 1.7, 20, 1, 1.7, null, hit)).toBe(false); // past its end
    w.removeBlock(handle);
    w.step();
    expect(w.castSegment(0, 1, 0, 20, 1, 0, null, hit)).toBe(false);
    w.dispose();
  });
});
