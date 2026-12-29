import { describe, expect, it, vi } from 'vitest';
import { DrivenObstacles, type FlatBox } from '#game/sim/driven-obstacles';
import type { Rapier } from '#game/sim/physics-world';
import { TreeTrunks } from '#world/tree-trunks';

const R = (await import('@dimforge/rapier3d-compat')).default as unknown as Rapier;
await R.init();

const flat = () => 0;
// how many colliders the world holds, and how many of them are switched on
const count = (world: InstanceType<Rapier['World']>) => {
  let all = 0,
    on = 0;
  world.forEachCollider(c => {
    all++;
    if (c.isEnabled()) on++;
  });
  return { all, on };
};

describe('the obstacles round the driven car', () => {
  it('keeps the standing trunks near the car in the world, and lets go of those it has left', () => {
    const world = new R.World({ x: 0, y: -9.81, z: 0 }),
      trunks = new TreeTrunks([
        { x: 0, z: -10, r: 0.3, canSnap: true },
        { x: 5, z: 0, r: 0.2, canSnap: true },
        { x: 0, z: -200, r: 0.3, canSnap: false }, // far down the road
      ]),
      o = new DrivenObstacles(R, world, { heightAt: flat, trunks });
    o.follow(0, 0);
    expect(count(world).all).toBe(2);
    o.follow(0, -200); // driven off down the road: the two behind go, the one there comes
    expect(count(world).all).toBe(1);
  });

  it('leaves a trunk the car stands over out until the car has moved off it', () => {
    const world = new R.World({ x: 0, y: -9.81, z: 0 }),
      trunks = new TreeTrunks([{ x: 0.5, z: 0, r: 0.2, canSnap: true }]), // under the parked car's right side
      o = new DrivenObstacles(R, world, { heightAt: flat, trunks }),
      footprint = { h: 0, halfW: 0.9, halfL: 2.4 }; // heading north
    o.follow(0, 0, footprint);
    expect(count(world).all).toBe(0);
    o.follow(0, -1, footprint); // still over it
    expect(count(world).all).toBe(0);
    o.follow(0, -3, footprint); // its tail 0.6 m past the trunk, before the trunks are looked for again
    expect(count(world).all).toBe(1);
  });

  it('keeps a trunk a car rests against a wall', () => {
    const world = new R.World({ x: 0, y: -9.81, z: 0 }),
      trunks = new TreeTrunks([{ x: 0, z: -2.58, r: 0.2, canSnap: true }]), // 2 cm into the nose, as Rapier leaves a car it stopped
      o = new DrivenObstacles(R, world, { heightAt: flat, trunks });
    o.follow(0, 0, { h: 0, halfW: 0.9, halfL: 2.4 });
    expect(count(world).all).toBe(1);
  });

  it('takes a snapped trunk out at once, without waiting for the car to move on', () => {
    const world = new R.World({ x: 0, y: -9.81, z: 0 }),
      trunks = new TreeTrunks([{ x: 0, z: -3, r: 0.3, canSnap: true }]),
      o = new DrivenObstacles(R, world, { heightAt: flat, trunks });
    o.follow(0, 0);
    expect(count(world).all).toBe(1);
    trunks.snap(0);
    o.snapped(0);
    expect(count(world).all).toBe(0);
    o.follow(0, -10); // looked for again: a snapped trunk isn't brought back
    expect(count(world).all).toBe(0);
  });

  it('stands the gate’s leaf in the world while it is shut, and takes it away while it is open', () => {
    const world = new R.World({ x: 0, y: -9.81, z: 0 }),
      at = { shut: true },
      gate = {
        leafBox: (out: FlatBox) => {
          Object.assign(out, { x: 0, z: -30, hx: 6, hz: 0.15, rotationY: 0.4 });
          return at.shut;
        },
      },
      o = new DrivenObstacles(R, world, { heightAt: flat, gate });
    o.follow(0, 0);
    expect(count(world)).toEqual({ all: 1, on: 1 });
    at.shut = false;
    o.follow(0, 0);
    expect(count(world).on).toBe(0);
  });

  it('waits for the trunks while they are still being made', () => {
    const world = new R.World({ x: 0, y: -9.81, z: 0 }),
      deps: { heightAt: typeof flat; trunks: TreeTrunks | null } = { heightAt: flat, trunks: null },
      o = new DrivenObstacles(R, world, deps);
    o.follow(0, 0);
    deps.trunks = new TreeTrunks([{ x: 0, z: -3, r: 0.3, canSnap: true }]);
    o.follow(0, 0.5); // made since, and the car hardly moved
    expect(count(world).all).toBe(1);
  });
  it('places a shut leaf again only when it has moved', () => {
    const world = new R.World({ x: 0, y: -9.81, z: 0 }),
      leaf = { x: 0, z: -30, hx: 6, hz: 0.15, rotationY: 0.4 },
      gate = {
        leafBox: (out: FlatBox) => {
          Object.assign(out, leaf);
          return true;
        },
      },
      o = new DrivenObstacles(R, world, { heightAt: flat, gate });
    o.follow(0, 0);
    let made: ReturnType<typeof world.getCollider> | null = null;
    world.forEachCollider(c => {
      made = c;
    });
    const moved = vi.spyOn(made!, 'setTranslation');
    o.follow(0, 0);
    o.follow(0, 0);
    expect(moved).not.toHaveBeenCalled(); // shut and still
    leaf.hx = 3; // sliding
    o.follow(0, 0);
    expect(moved).toHaveBeenCalledTimes(1);
  });

  it('clears the trunks and the leaf when the car they stood for leaves, and brings them back for the next', () => {
    const world = new R.World({ x: 0, y: -9.81, z: 0 }),
      trunks = new TreeTrunks([{ x: 0, z: -3, r: 0.3, canSnap: true }]),
      gate = {
        leafBox: (out: FlatBox) => {
          Object.assign(out, { x: 0, z: -30, hx: 6, hz: 0.15, rotationY: 0 });
          return true;
        },
      },
      o = new DrivenObstacles(R, world, { heightAt: flat, trunks, gate });
    o.follow(0, 0);
    expect(count(world).all).toBe(2);
    o.clear();
    expect(count(world).all).toBe(0);
    o.follow(0, 0); // where it was: looked for again all the same
    expect(count(world)).toEqual({ all: 2, on: 2 });
  });
});
