import { describe, expect, it } from 'vitest';
import { MELEE_MOVES, MeleeMove, swingTarget } from '#game/sim/melee';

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
