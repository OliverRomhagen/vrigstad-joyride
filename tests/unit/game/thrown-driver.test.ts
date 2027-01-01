import { describe, expect, it } from 'vitest';
import { MAD_S } from '#game/pedestrians';
import { throwDriver } from '#game/thrown-driver';
import { stopped, throwWorld } from './throw-world';

describe('throwDriver', () => {
  it('throws the driver out of their door: one of the crowd, knocked over and angry, and no star of its own', () => {
    const w = throwWorld(),
      n = throwDriver(stopped(), w.deps);
    expect(w.crowd.npcs).toEqual([n]);
    expect(n.down).toBe(true);
    expect(n.mad).toBe(MAD_S);
    expect(w.ragdolls.count).toBe(1);
    expect(n.x).toBeCloseTo(0.9); // at the driver's door, 1.1 m west of the car's middle
    expect(w.stars()).toBe(0); // the one star for taking the car is the caller's
  });

  it('gets up angry within 4 m of the door, and glares at you in the car', () => {
    const w = throwWorld(),
      n = throwDriver(stopped(), w.deps);
    w.untilUp(n);
    expect(n.down).toBe(false);
    expect(w.ragdolls.count).toBe(0);
    expect(n.mad).toBeGreaterThan(0);
    expect(n.x).toBeLessThan(0.9); // thrown out westwards, away from the car
    expect(Math.hypot(n.x - 0.9, n.z)).toBeLessThan(4);
    const at = { x: n.x, z: n.z };
    w.crowd.update(w.player, 1);
    expect(n.x).toBe(at.x); // waiting you out, not running into the car
    expect(n.z).toBe(at.z);
  });

  it('comes after you once you step out', () => {
    const w = throwWorld(),
      n = throwDriver(stopped(), w.deps);
    w.untilUp(n);
    w.drive.riding = false;
    const d0 = Math.hypot(n.x - w.player.x, n.z - w.player.z);
    w.crowd.update(w.player, 0.2);
    expect(Math.hypot(n.x - w.player.x, n.z - w.player.z)).toBeLessThan(d0);
  });

  it('throws them out of the other door when stepOut would put you there, with a wall on the left', () => {
    // a wall along x = 1.6: the left door opens 0.4 m, so stepOut takes the right
    const w = throwWorld({
        collide: o => {
          o.x = Math.max(o.x, 1.6);
        },
      }),
      n = throwDriver(stopped(), w.deps);
    expect(n.x).toBeCloseTo(3.1);
    w.untilUp(n);
    expect(n.x).toBeGreaterThan(3.1); // thrown eastwards
  });

  it('leaves them standing, and as angry, when there is no room for another ragdoll', () => {
    const w = throwWorld({ coarse: true }); // three at most
    for (let i = 0; i < 3; i++) {
      const other = w.crowd.addThrown(-50, i, 0);
      expect(w.ragdolls.push(other, 1, 0, 10)).toBe(true);
    }
    const n = throwDriver(stopped(), w.deps);
    expect(n.down).toBeFalsy();
    expect(n.mad).toBe(MAD_S);
    expect(w.ragdolls.count).toBe(3);
  });

  it('puts them on the nearest footpath, to go back to once they calm down', () => {
    const w = throwWorld(),
      n = throwDriver(stopped({ z: 30 }), w.deps);
    expect(n.ri).toBe(0);
    expect(n.a).toBe(0);
    expect(n.t).toBeCloseTo(230); // 230 m along the path from its south end
  });

  it('rolls their look from a stream of its own: the same every time, and no roll of the game’s', () => {
    const a = throwWorld({ seed: 1 }),
      b = throwWorld({ seed: 99 });
    const na = throwDriver(stopped(), a.deps),
      nb = throwDriver(stopped(), b.deps);
    expect(na.look).toEqual(nb.look);
    expect(na.scale).toBe(nb.scale);
    expect(a.rolls()).toBe(0);
    expect(b.rolls()).toBe(0);
  });
});
