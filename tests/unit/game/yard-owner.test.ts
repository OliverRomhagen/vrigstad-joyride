import { describe, expect, it } from 'vitest';
import { CAT_R_M } from '#game/cats';
import { PEDESTRIAN_WALL_R_M } from '#game/pedestrians';
import { WALL_R_M } from '#game/player';
import { nearestOnSpine, pushBodyOut } from '#game/sim/car-body';
import { OWNER_UV, yardToWorld } from '#game/skroten-yard';
import { DOG_R_M } from '#game/yard-dog';
import { HUT_DOOR_UV, OwnerMode as Mode, type OwnerMode, YardOwner, type YardOwnerDeps } from '#game/yard-owner';
import { BuildingIndex } from '#world/buildings';
import { fnv1a, makeRnd } from '#world/random';
import { makeWorld } from '../world/fixture';

const POST = yardToWorld(OWNER_UV.u, OWNER_UV.v),
  // the yard's heaps, as skroten-yard.ts lays them out: the big one, the one by the hut, and the one behind the workshop
  HEAPS = [
    { u: 2, v: 44, r: 5 },
    { u: -16, v: 14, r: 3 },
    { u: 28, v: 46, r: 4 },
  ],
  DT = 1 / 60;

function owner(o: Partial<YardOwnerDeps> = {}) {
  const said: number[] = [],
    g = {
      inYard: () => true,
      collide: () => false,
      rnd: makeRnd(449),
      heaps: HEAPS,
      you: { x: 0, z: 0 },
      riding: true,
      stars: 0,
      isOpen: true,
      carOnRing: false,
      canSpeak: true,
      crowd: [] as { x: number; z: number }[],
      cars: [] as YardOwnerDeps['cars'],
      walkers: [] as YardOwnerDeps['walkers'],
      chat: () => said.push(t),
      ...o,
    };
  const y = new YardOwner(g);
  let t = 0;
  const run = (s: number, until?: (m: OwnerMode) => boolean) => {
    for (let i = 0; i < s / DT; i++) {
      y.update(DT);
      t += DT;
      if (until?.(y.owner.mode)) return true;
    }
    return false;
  };
  return { y, g, run, said };
}

const fromPost = (p: { x: number; z: number }) => Math.hypot(p.x - POST.x, p.z - POST.z);
// a Volvo-sized car at p, pointing along heading h (0 north), going v m/s
const car = (p: { x: number; z: number }, v = 0, h = 0) => ({ ...p, h, v, T: { lengthM: 4.8, widthM: 1.8 } });

describe('Plåt-Pelle working his yard', () => {
  it('starts at his post, then walks off to work when nobody needs him', () => {
    const { y, run } = owner();
    expect(fromPost(y.owner)).toBeLessThan(0.01);
    expect(run(10, m => m === Mode.WALK)).toBe(true);
    run(5);
    expect(fromPost(y.owner)).toBeGreaterThan(2);
  });

  it('throws plåt onto a heap now and then', () => {
    expect(owner().run(120, m => m === Mode.WORK)).toBe(true);
  });

  it('walks, never runs', () => {
    const { y, g, run } = owner();
    let fastest = 0;
    for (let i = 0; i < 60 * 60; i++) {
      if (i === 60 * 30) g.carOnRing = true; // a customer, half way
      run(DT);
      fastest = Math.max(fastest, y.owner.speed);
    }
    expect(fastest).toBeLessThanOrEqual(1.6 + 1e-9);
  });

  it('comes back to his post and serves you once your car stops on the ring', () => {
    const { y, g, run } = owner();
    run(40); // out working somewhere
    g.carOnRing = true;
    expect(run(40, m => m === Mode.SERVE)).toBe(true);
    expect(fromPost(y.owner)).toBeLessThan(0.5);
    // and back to work a while after you've gone
    g.carOnRing = false;
    run(15);
    expect(y.owner.mode).not.toBe(Mode.SERVE);
  });

  it('stays at his post with stars about, or after closing', () => {
    for (const o of [{ stars: 1 }, { isOpen: false }]) {
      const { y, run } = owner(o);
      expect(run(60, m => m !== Mode.IDLE && m !== Mode.SERVE)).toBe(false);
      expect(fromPost(y.owner)).toBeLessThan(0.01);
    }
  });

  it('only watches you drive past: the yard alone does not call him', () => {
    const { y, run } = owner({ you: POST, riding: true });
    expect(run(10, m => m === Mode.WALK)).toBe(true);
    expect(y.owner.mode).not.toBe(Mode.SERVE);
  });

  it('has a word with you on foot between jobs, not every moment', () => {
    const { run, said } = owner({ you: { x: POST.x + 3, z: POST.z }, riding: false });
    run(100);
    expect(said.length).toBeGreaterThanOrEqual(1);
    for (let i = 1; i < said.length; i++) expect(said[i] - said[i - 1]).toBeGreaterThanOrEqual(40 - 1e-6);
  });

  it('goes about the same way from the same seed', () => {
    const a = owner(),
      b = owner();
    a.run(90);
    b.run(90);
    expect(b.y.owner).toEqual(a.y.owner);
  });

  it('gives up on a spot he cannot reach, rather than walking on the spot forever', () => {
    const { y, run } = owner({ collide: () => true, inYard: () => false });
    run(10, m => m === Mode.WALK);
    expect(run(10, m => m === Mode.IDLE)).toBe(true);
    expect(fromPost(y.owner)).toBeLessThan(0.01);
  });

  it('stops and turns to you when you speak to him, then goes back to work', () => {
    const you = { x: 0, z: 0 },
      { y, run } = owner({ you, riding: false });
    run(30, m => m === Mode.WALK);
    you.x = y.owner.x + 2; // beside him, east
    you.z = y.owner.z;
    y.listen();
    const at = { x: y.owner.x, z: y.owner.z };
    run(4);
    expect(y.owner.mode).toBe(Mode.IDLE);
    expect(Math.hypot(y.owner.x - at.x, y.owner.z - at.z)).toBeLessThan(1e-9);
    expect(y.owner.h).toBeCloseTo(Math.PI / 2, 2); // facing east, at you
    expect(run(10, m => m === Mode.WALK)).toBe(true);
  });

  it('serves only at his post: spoken to on his way back, he walks on there once he has listened', () => {
    const you = { x: 0, z: 0 },
      { y, g, run } = owner({ you, riding: false });
    run(40); // out working somewhere
    g.stars = 1; // needed at his post
    run(1);
    expect(y.owner.mode).toBe(Mode.WALK);
    expect(fromPost(y.owner)).toBeGreaterThan(2);
    you.x = y.owner.x + 2;
    you.z = y.owner.z;
    y.listen();
    run(4);
    expect(y.owner.mode).toBe(Mode.IDLE); // listening where he stopped, not serving there
    expect(run(40, m => m === Mode.SERVE)).toBe(true);
    expect(fromPost(y.owner)).toBeLessThan(0.5);
  });

  it('serves only at his post: stuck on his way back, he sets off there again', () => {
    let blocked = false;
    const { y, g, run } = owner({ collide: () => blocked, inYard: () => !blocked }); // as the give-up test above blocks him
    run(40); // out working somewhere
    g.isOpen = false; // closing time: needed at his post
    run(1);
    expect(fromPost(y.owner)).toBeGreaterThan(2);
    blocked = true;
    expect(run(5, m => m === Mode.IDLE)).toBe(true); // he gives up the leg he's on
    run(1);
    expect(y.owner.mode).not.toBe(Mode.SERVE);
    blocked = false;
    expect(run(40, m => m === Mode.SERVE)).toBe(true);
    expect(fromPost(y.owner)).toBeLessThan(0.5);
  });

  describe('his body (#2041)', () => {
    const apart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
    // the way he walks, from his move over one step
    const heading = (y: YardOwner, run: (s: number) => unknown) => {
      const { x, z } = y.owner;
      run(DT);
      const d = apart(y.owner, { x, z });
      return { x: (y.owner.x - x) / d, z: (y.owner.z - z) / d };
    };
    const walking = () => {
      const you = { x: 5000, z: 5000 },
        o = owner({ you, riding: false });
      o.run(30, m => m === Mode.WALK);
      o.run(0.5);
      return { ...o, you, dir: heading(o.y, o.run) };
    };

    it('pushes you out of him as a wall does, and never pushes himself', () => {
      const { y } = owner(),
        you = { x: y.owner.x + 0.2, z: y.owner.z };
      expect(y.collide(you, 0.4)).toBe(true);
      expect(apart(you, y.owner)).toBeCloseTo(0.75, 6); // his 0.35 and your 0.4
      expect(you.z).toBeCloseTo(y.owner.z, 6); // straight out, east
      expect(y.collide(you, 0.4)).toBe(false);
      const at = { x: y.owner.x, z: y.owner.z };
      expect(y.collide(y.owner, 0.35)).toBe(false);
      expect(y.owner).toMatchObject(at);
    });

    it('stops short of you on foot when you stand in his way, then gives that spot up', () => {
      const { y, run, you, dir } = walking();
      you.x = y.owner.x + dir.x;
      you.z = y.owner.z + dir.z;
      let nearest = Number.POSITIVE_INFINITY,
        gaveUp = false;
      for (let i = 0; i < 6 / DT; i++) {
        run(DT);
        nearest = Math.min(nearest, apart(y.owner, you));
        if (y.owner.mode !== Mode.WALK) gaveUp = true;
      }
      expect(nearest).toBeGreaterThanOrEqual(0.75 - 1e-9);
      expect(gaveUp).toBe(true);
    });

    it('walks out of you when you stand in him, rather than standing stuck', () => {
      const { y, run, you, dir } = walking();
      you.x = y.owner.x - dir.x * 0.3; // just behind him, inside his body
      you.z = y.owner.z - dir.z * 0.3;
      const from = { x: y.owner.x, z: y.owner.z };
      run(0.5);
      expect(apart(y.owner, from)).toBeGreaterThan(0.3);
    });

    it('stops short of a car across his way, parked, for sale or yours', () => {
      const { y, g, run, dir } = walking(),
        c = car({ x: y.owner.x + dir.x * 2.5, z: y.owner.z + dir.z * 2.5 }, 0, Math.atan2(dir.x, -dir.z) + Math.PI / 2);
      g.cars = [c];
      let nearest = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 6 / DT; i++) {
        run(DT);
        nearest = Math.min(nearest, apart(y.owner, nearestOnSpine(c, y.owner.x, y.owner.z, { x: 0, z: 0 })));
      }
      expect(nearest).toBeGreaterThanOrEqual(0.9 + 0.35); // the car's half width and his
    });
  });

  // As the game runs him (main.ts, loop.ts): he collides through the buildings, his body is one of their barriers, and each
  // step he moves, then you on foot are pushed out at the radius loop.ts collides you with
  describe('his body in the buildings, as the game steps it (#2041)', () => {
    const apart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
    function inGame() {
      const buildings = new BuildingIndex(makeWorld()),
        you = { x: 5000, z: 5000 },
        o = owner({ you, riding: false, collide: (p, r) => buildings.collide(p, r) });
      buildings.addBarrier(o.y);
      o.run(30, m => m === Mode.WALK);
      o.run(0.5);
      const { x, z } = o.y.owner;
      o.run(DT);
      const d = apart(o.y.owner, { x, z }),
        dir = { x: (o.y.owner.x - x) / d, z: (o.y.owner.z - z) / d };
      // you stand `aheadM` in his way
      const stand = (aheadM: number) => {
        you.x = o.y.owner.x + dir.x * aheadM;
        you.z = o.y.owner.z + dir.z * aheadM;
      };
      // a 0.3 m fence across his way, its near face `m` behind where you stand; how far past its far face p is (m)
      const fenceBehind = (m: number) => {
        const cx = you.x + dir.x * (m + 0.15),
          cz = you.z + dir.z * (m + 0.15),
          ax = -dir.z * 6,
          az = dir.x * 6,
          tx = dir.x * 0.15,
          tz = dir.z * 0.15;
        buildings.addSolid([
          cx - ax - tx,
          cz - az - tz,
          cx + ax - tx,
          cz + az - tz,
          cx + ax + tx,
          cz + az + tz,
          cx - ax + tx,
          cz - az + tz,
        ]);
        return (p: { x: number; z: number }) => (p.x - cx) * dir.x + (p.z - cz) * dir.z - 0.15;
      };
      const step = (walkMs = 0) => {
        o.y.update(DT);
        you.x -= dir.x * walkMs * DT; // towards him
        you.z -= dir.z * walkMs * DT;
        buildings.collide(you, WALL_R_M);
      };
      return { ...o, buildings, you, dir, stand, fenceBehind, step };
    }

    it('never shoves you, standing in his way in the open', () => {
      const { y, you, stand, step } = inGame();
      stand(1);
      const from = { ...you };
      let nearest = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 10 / DT; i++) {
        step();
        nearest = Math.min(nearest, apart(y.owner, you));
      }
      expect(apart(you, from)).toBeLessThan(1e-9);
      expect(nearest).toBeGreaterThanOrEqual(WALL_R_M + 0.35 - 1e-9);
    });

    it('never shoves you through a fence you stand with your back to', () => {
      const { you, stand, fenceBehind, step } = inGame();
      stand(1);
      const past = fenceBehind(WALL_R_M + 0.02),
        from = { ...you };
      for (let i = 0; i < 10 / DT; i++) {
        step();
        expect(past(you)).toBeLessThan(-0.3); // on your side of it
      }
      expect(apart(you, from)).toBeLessThan(1e-9);
    });

    it('stops you when you walk into him as he walks towards you', () => {
      const { y, you, stand, step } = inGame();
      stand(3);
      let nearest = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 4 / DT; i++) {
        step(1.5);
        nearest = Math.min(nearest, apart(y.owner, you));
      }
      expect(nearest).toBeGreaterThanOrEqual(WALL_R_M + 0.35 - 1e-9);
      expect(apart(y.owner, you)).toBeLessThan(WALL_R_M + 0.35 + 0.05); // against him, not stopped short
    });

    it('stops you when you walk into him with a fence at your back, and keeps you on your side of it', () => {
      const { y, you, stand, fenceBehind, step } = inGame();
      stand(1.2);
      const past = fenceBehind(WALL_R_M + 0.1);
      for (let i = 0; i < 4 / DT; i++) {
        step(1.5);
        expect(past(you)).toBeLessThan(-0.3);
        expect(apart(y.owner, you)).toBeGreaterThan(WALL_R_M); // never through him either
      }
    });

    it('never shoves Bulten, a villager or a cat either, not even with a fence at their back', () => {
      for (const r of [DOG_R_M, PEDESTRIAN_WALL_R_M, CAT_R_M]) {
        const { g, stand, you, fenceBehind, buildings, run } = inGame();
        stand(0.4 + r);
        const past = fenceBehind(r + 0.02),
          them = { ...you },
          from = { ...you };
        you.x = you.z = 5000; // you are off elsewhere
        g.walkers = [{ list: [them], r }];
        for (let i = 0; i < 10 / DT; i++) {
          run(DT);
          buildings.collide(them, r); // as they collide in their own step
          expect(past(them)).toBeLessThan(-0.3);
        }
        expect(apart(them, from)).toBeLessThan(1e-9);
      }
    });

    it('stops an ordinary car that drives into him, as drive() pushes a body out of the buildings', () => {
      const buildings = new BuildingIndex(makeWorld()),
        { y } = owner({ collide: (p, r) => buildings.collide(p, r) });
      buildings.addBarrier(y);
      const c = car({ x: y.owner.x + 6, z: y.owner.z }, 0, -Math.PI / 2); // east of him, nose west, at him
      let nearest = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 2 / DT; i++) {
        c.x -= 6 * DT;
        pushBodyOut(c, (p, r) => buildings.collide(p, r));
        nearest = Math.min(nearest, apart(y.owner, nearestOnSpine(c, y.owner.x, y.owner.z, { x: 0, z: 0 })));
      }
      expect(nearest).toBeGreaterThanOrEqual(0.9 + 0.35 - 1e-9); // its half width and his
      expect(c.x - y.owner.x).toBeGreaterThan(2); // stopped east of him, its nose against him
    });
  });

  describe('his hut', () => {
    // you far off: he walks the yard, and only you stand outside it
    const away = { x: 5000, z: 5000 },
      quiet = (o: Partial<YardOwnerDeps> = {}) =>
        owner({ you: away, riding: false, inYard: (x, z) => Math.hypot(x - away.x, z - away.z) > 100, ...o });
    const inside = (m: OwnerMode) => m === Mode.INSIDE;
    const DOOR = yardToWorld(HUT_DOOR_UV.u, HUT_DOOR_UV.v),
      fromDoor = (p: { x: number; z: number }) => Math.hypot(p.x - DOOR.x, p.z - DOOR.z);

    it('goes in for a coffee once nobody has been about a while, and comes out with a cup', () => {
      const { y, run } = quiet();
      expect(run(30, inside)).toBe(false); // not before it has been quiet a while
      expect(run(90, inside)).toBe(true);
      expect(y.owner.cup).toBe(false);
      expect(y.owner.door).toBeGreaterThan(0.5); // opened on his way up to it,
      run(0.5);
      expect(y.owner.door).toBe(1); // and he steps through once it's open
      run(5);
      expect(y.owner.indoors).toBe(1); // in, out of sight,
      expect(y.owner.door).toBe(0); // and shut behind him
      expect(run(60, () => y.owner.indoors < 1)).toBe(true);
      expect(y.owner.door).toBe(1); // open before he steps out
      expect(run(5, m => m !== Mode.INSIDE)).toBe(true);
      expect(y.owner.cup).toBe(true);
      expect(y.owner.indoors).toBe(0);
      expect(run(5, () => y.owner.door === 0)).toBe(true); // and shut once he's walked off,
      expect(fromDoor(y.owner)).toBeGreaterThan(1.2);
      run(3);
      expect(y.owner.mode).toBe(Mode.IDLE); // over to his post, to drink it there
      expect(fromPost(y.owner)).toBeLessThan(0.5);
    });

    it('leaves no body in the yard while he is in, nor in his door', () => {
      const { y, run } = quiet();
      run(120, inside);
      expect(y.body).not.toBeNull(); // at his door, the door still swinging open
      run(0.6, () => y.owner.indoors > 0);
      expect(y.body).toBeNull();
      const there = { x: y.owner.x, z: y.owner.z };
      expect(y.collide(there, 0.4)).toBe(false);
      run(5);
      expect(y.owner.indoors).toBe(1);
      expect(y.collide(there, 0.4)).toBe(false);
      run(120, m => m !== Mode.INSIDE);
      expect(y.body).toBe(y.owner); // out again
    });

    it('waits in his doorway while you stand on its spot, rather than come out into you', () => {
      const { y, g, run } = quiet();
      run(120, inside);
      run(5, () => y.owner.indoors >= 1);
      g.you = { x: y.owner.x, z: y.owner.z }; // at his door, as he would step out
      expect(run(120, m => m !== Mode.INSIDE)).toBe(false);
      expect(y.body).toBeNull(); // no body to push you
      expect(y.collide(g.you, 0.4)).toBe(false);
      g.you = away;
      expect(run(10, m => m !== Mode.INSIDE)).toBe(true); // out once you've gone
      expect(y.body).toBe(y.owner);
    });

    it('works no heap with a cup in his hand, and takes it back in once it is empty', () => {
      const { y, run } = quiet();
      run(120, inside);
      run(60, m => m !== Mode.INSIDE);
      expect(y.owner.cup).toBe(true);
      expect(run(60, m => m === Mode.WORK)).toBe(false); // the cup lasts at least a minute
      expect(run(60, inside)).toBe(true); // back in with it,
      expect(run(5, () => y.owner.indoors > 0)).toBe(true);
      expect(y.owner.cup).toBe(true); // still in his hand while he steps through the door,
      run(5, () => y.owner.indoors >= 1);
      expect(y.owner.cup).toBe(false); // and left inside
      run(10, m => m !== Mode.INSIDE);
      expect(y.owner.cup).toBe(false);
      expect(run(60, m => m === Mode.WORK)).toBe(true); // and back to work, not straight in for another
    });

    it('takes no break while someone is about: you, a villager or a car going by, but not a parked one', () => {
      const P = { x: POST.x + 4, z: POST.z }; // in the yard: about
      for (const o of [
        { you: POST, inYard: () => true },
        { crowd: [P] },
        { cars: [car(P, 10)] },
      ] as Partial<YardOwnerDeps>[])
        expect(quiet(o).run(180, inside)).toBe(false);
      expect(quiet({ cars: [car(P)] }).run(180, inside)).toBe(true);
    });

    it('comes out for a customer, with a cup if he had poured one, and serves you at his post', () => {
      for (const [inS, cup] of [
        [2, false],
        [12, true],
      ] as const) {
        const { y, g, run } = quiet();
        run(120, inside);
        run(1); // through the door,
        run(inS); // and in a while
        g.carOnRing = true;
        expect(run(30, m => m === Mode.SERVE)).toBe(true);
        expect(y.owner.cup).toBe(cup);
        expect(y.owner.indoors).toBe(0);
        expect(fromPost(y.owner)).toBeLessThan(0.5);
      }
    });

    it('keeps his cup when called back out before he is through the door', () => {
      const { y, g, run } = quiet();
      run(120, inside);
      run(60, m => m !== Mode.INSIDE);
      expect(run(120, inside)).toBe(true); // back in with the empty cup,
      expect(run(5, () => y.owner.indoors > 0.3)).toBe(true);
      g.carOnRing = true; // and a customer calls him out halfway through the door
      expect(run(30, m => m === Mode.SERVE)).toBe(true);
      expect(y.owner.cup).toBe(true);
      g.carOnRing = false;
      expect(run(120, () => !y.owner.cup)).toBe(true); // he takes it in once he's free
    });

    it('goes in for the night once it has closed and you are gone, and comes out with a cup when it opens', () => {
      const { y, g, run } = quiet({ isOpen: false });
      expect(run(30, inside)).toBe(true); // straight home, quiet or not
      expect(run(600, m => m !== Mode.INSIDE)).toBe(false); // all night
      g.isOpen = true;
      expect(run(5, m => m !== Mode.INSIDE)).toBe(true);
      expect(y.owner.cup).toBe(true);
    });

    it('comes out to see you off when you are in the yard after closing, and cannot be spoken to while in', () => {
      const you = { ...away },
        { y, run } = quiet({ isOpen: false, you });
      run(30, inside);
      run(5);
      y.listen(); // nobody to hear it
      expect(y.owner.mode).toBe(Mode.INSIDE);
      Object.assign(you, { x: POST.x + 3, z: POST.z }); // in the yard, clear of his post: on it, he'd stop short of you
      expect(run(30, m => m === Mode.SERVE)).toBe(true);
      expect(y.owner.cup).toBe(false);
    });
  });
});

// Pins his whole walk, step for step, so moving his door, his walk and his stopping for others into a shared piece (#2677)
// can't change what he does: each scenario's trace, sampled every half a second and rounded to a micrometre, hashes to the
// value it had before. A changed hash means he does something else now: find out what, never update the hash to pass.
describe('the same Pelle as before (golden trace)', () => {
  const away = { x: 5000, z: 5000 },
    MIDDLE = yardToWorld(-4, 15), // the middle of the yard he walks through (MIDDLE_UV)
    DOOR = yardToWorld(HUT_DOOR_UV.u, HUT_DOOR_UV.v),
    r6 = (v: number) => Math.round(v * 1e6) / 1e6;
  // runs him for `s` seconds, `act` changing the world before each step, and his state every half a second as text
  function trace(
    o: Partial<YardOwnerDeps>,
    s: number,
    act: (t: number, y: YardOwner, g: ReturnType<typeof owner>['g']) => void = () => {},
  ) {
    const { y, g, said } = owner({
        you: { ...away },
        riding: false,
        inYard: (x, z) => Math.hypot(x - away.x, z - away.z) > 100,
        ...o,
      }),
      rows: string[] = [],
      every = Math.round(0.5 / DT);
    for (let i = 0; i < s / DT; i++) {
      act(i * DT, y, g);
      y.update(DT);
      if (i % every === 0) {
        const p = y.owner;
        rows.push(
          [r6(p.x), r6(p.z), r6(p.h), r6(p.speed), p.mode, r6(p.indoors), r6(p.door), p.cup, y.body === null].join(','),
        );
      }
    }
    rows.push('said ' + said.length);
    return fnv1a(rows.join('\n'));
  }
  const scenarios: Record<string, () => number> = {
    // coffee, the cup back, work
    'a quiet day': () => trace({}, 600),
    'closing, the night, opening': () =>
      trace({}, 600, (t, _y, g) => {
        g.isOpen = t < 120 || t >= 400;
      }),
    'you on his door spot as he would step out': () => {
      let placedS = -1;
      return trace({}, 400, (t, y, g) => {
        if (placedS < 0 && y.owner.mode === Mode.INSIDE && y.owner.indoors >= 1) {
          placedS = t;
          g.you = { x: y.owner.x, z: y.owner.z };
        }
        if (placedS >= 0 && t > placedS + 80) g.you = away;
      });
    },
    'your car on the ring as he is halfway through his door': () => {
      let calledS = -1;
      return trace({}, 400, (t, y, g) => {
        if (calledS < 0 && y.owner.mode === Mode.INSIDE && y.owner.indoors > 0.3) calledS = t;
        g.carOnRing = calledS >= 0 && t < calledS + 30;
      });
    },
    'someone standing on the middle of the yard': () =>
      trace({ walkers: [{ list: [MIDDLE], r: PEDESTRIAN_WALL_R_M }] }, 400),
    'you by his door, on foot, now and then': () =>
      trace({}, 400, (t, _y, g) => {
        g.you = Math.floor(t / 50) % 2 ? { x: DOOR.x + 2, z: DOOR.z + 1 } : { x: POST.x + 3, z: POST.z };
        g.inYard = () => true;
      }),
    'stars, then a parked car on his way, then blocked': () =>
      trace({}, 400, (t, _y, g) => {
        g.stars = t > 60 && t < 90 ? 1 : 0;
        g.cars = t > 100 && t < 250 ? [car(MIDDLE, 0, 0.7)] : [];
        g.inYard = () => !(t > 300 && t < 320); // blocked, as the give-up test blocks him
      }),
  };
  // each scenario's hash, as the code before the refactor gave it
  const GOLDEN: Record<string, number> = {
    'a quiet day': 2152159180,
    'closing, the night, opening': 3910038221,
    'you on his door spot as he would step out': 3354587716,
    'your car on the ring as he is halfway through his door': 1545157514,
    'someone standing on the middle of the yard': 908550073,
    'you by his door, on foot, now and then': 331429039,
    'stars, then a parked car on his way, then blocked': 1920391490,
  };
  for (const [name, run] of Object.entries(scenarios)) it(name, () => expect(run()).toBe(GOLDEN[name]));
});
