import { describe, expect, it } from 'vitest';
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
});
