import { describe, expect, it } from 'vitest';
import { OWNER_UV, yardToWorld } from '#game/skroten-yard';
import { OwnerMode as Mode, type OwnerMode, YardOwner, type YardOwnerDeps } from '#game/yard-owner';
import { makeRnd } from '#world/random';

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
      inCar: true,
      stars: 0,
      isOpen: true,
      carOnRing: false,
      canSpeak: true,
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
    const { y, run } = owner({ you: POST, inCar: true });
    expect(run(10, m => m === Mode.WALK)).toBe(true);
    expect(y.owner.mode).not.toBe(Mode.SERVE);
  });

  it('has a word with you on foot between jobs, not every moment', () => {
    const { run, said } = owner({ you: { x: POST.x + 3, z: POST.z }, inCar: false });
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
      { y, run } = owner({ you, inCar: false });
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
      { y, g, run } = owner({ you, inCar: false });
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
});
