import { describe, expect, it } from 'vitest';
import { MELEE_MOVES, MELEE_REACH_UP_M, MeleeMove, swingTarget, walledOff } from '#game/sim/melee';
import { BuildingIndex } from '#world/buildings';

const shove = MELEE_MOVES[MeleeMove.SHOVE];

describe('who a swing finds', () => {
  // you stand at the origin facing north (h 0 faces −z)
  it('finds the nearest standing person in front, within reach', () => {
    const far = { x: 0, z: -1.2 },
      near = { x: 0.2, z: -0.8 };
    expect(swingTarget([far, near], 0, 0, 0, shove)).toBe(near);
  });

  it('leaves out who is behind you, beside you past the arc, out of reach or already down', () => {
    const behind = { x: 0, z: 1 },
      side = { x: 1, z: 0 }, // 90° off: outside the shove's 110° arc
      far = { x: 0, z: -(shove.reachM + 0.1) },
      down = { x: 0, z: -0.5, down: true };
    expect(swingTarget([behind, side, far, down], 0, 0, 0, shove)).toBeNull();
  });

  it('with no one standing in reach, finds the nearest who is down, by where their hips lie', () => {
    const lies = new Map<object, { x: number; z: number }>(),
      hipsOf = (p: object, out: { x: number; z: number }) => {
        const at = lies.get(p);
        if (!at) return false;
        out.x = at.x;
        out.z = at.z;
        return true;
      };
    const near = { x: 5, z: 5, down: true }, // stood far off, but the body lies in front of you
      far = { x: 0, z: -0.5, down: true }; // stood in front of you, but was thrown out of reach
    lies.set(near, { x: 0.1, z: -1 });
    lies.set(far, { x: 0, z: -(shove.reachM + 0.5) });
    expect(swingTarget([far, near], 0, 0, 0, shove, undefined, { hipsOf })).toBe(near);
    // someone standing in reach comes first, though the body lies nearer
    const standing = { x: 0, z: -1.2 };
    lies.set(near, { x: 0, z: -0.3 });
    expect(swingTarget([near, standing], 0, 0, 0, shove, undefined, { hipsOf })).toBe(standing);
    // lying behind you is out of the arc, as standing there would be
    lies.set(near, { x: 0, z: 1 });
    expect(swingTarget([near], 0, 0, 0, shove, undefined, { hipsOf })).toBeNull();
  });

  it('turns with your heading', () => {
    const east = { x: 1, z: 0 };
    expect(swingTarget([east], 0, 0, Math.PI / 2, shove)).toBe(east);
    expect(swingTarget([east], 0, 0, -Math.PI / 2, shove)).toBeNull();
  });

  it('reaches furthest with the shovel, then the kick, then bare hands', () => {
    expect(MELEE_MOVES[MeleeMove.SHOVEL].reachM).toBeGreaterThan(MELEE_MOVES[MeleeMove.KICK].reachM);
    expect(MELEE_MOVES[MeleeMove.KICK].reachM).toBeGreaterThan(shove.reachM);
  });
});

describe('a swing reaches only who you could touch', () => {
  // you stand at the origin facing north; a house wall runs east–west 0.6 m in front of you, and a garden fence
  // (a thin solid, as Skroten's is) 0.5 m behind you, east–west too; you turn round (h π) to face the fence
  const world = new BuildingIndex({ b: [{ p: [-5, -0.6, 5, -0.6, 5, -6, -5, -6] }] } as never);
  world.addSolid([-5, 0.5, 5, 0.5, 5, 0.55, -5, 0.55]);
  const blocked = (ax: number, az: number, bx: number, bz: number) =>
      walledOff((o, r) => world.collide(o, r), ax, az, bx, bz),
    flat = { y: 0, feetY: () => 0, blocked },
    shovel = MELEE_MOVES[MeleeMove.SHOVEL];

  it('finds no one through a wall', () => {
    const inside = { x: 0, z: -1.2 };
    expect(swingTarget([inside], 0, 0, 0, shovel, flat)).toBeNull();
  });

  it('finds no one through a fence', () => {
    const over = { x: 0, z: 1.2 };
    expect(swingTarget([over], 0, 0, Math.PI, shovel, flat)).toBeNull();
  });

  it('still lands where nothing stands between you', () => {
    const beside = { x: 1, z: 0.1 };
    expect(swingTarget([beside], 0, 0, Math.PI / 2, shovel, flat)).toBe(beside);
  });

  it('finds no one below you from a car roof, nor at the top of a high jump', () => {
    const below = { x: 1, z: 0 },
      open = { feetY: () => 0, blocked: () => false };
    expect(swingTarget([below], 0, 0, Math.PI / 2, shovel, { ...open, y: 1.45 })).toBeNull(); // a Volvo's roof
    expect(swingTarget([below], 0, 0, Math.PI / 2, shovel, { ...open, y: MELEE_REACH_UP_M + 0.05 })).toBeNull();
    expect(swingTarget([below], 0, 0, Math.PI / 2, shovel, { ...open, y: MELEE_REACH_UP_M - 0.05 })).toBe(below);
  });

  it('finds no one on a roof above you', () => {
    const up = { x: 1, z: 0, y: 3 };
    expect(swingTarget([up], 0, 0, Math.PI / 2, shovel, { y: 0, feetY: p => p.y, blocked: () => false })).toBeNull();
  });

  it('a nearer person behind the wall does not hide one you can reach', () => {
    const walled = { x: 0, z: -0.9 }, // through the wall, 0.9 m off
      open = { x: 1.2, z: -0.3 }; // in the open, further off but inside the arc
    expect(swingTarget([walled, open], 0, 0, Math.PI / 4, shovel, flat)).toBe(open);
  });
});
