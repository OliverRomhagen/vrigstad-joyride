import { describe, expect, it } from 'vitest';
import { makeHookCatch } from '#game/sim/hook-catch';
import type { SegmentHit } from '#game/sim/physics-world';
import { TreeTrunks } from '#world/tree-trunks';

// a roof across the line at x = 20 (a stand-in for the physics world's sight world), and a tree's crown at x = 10
const roofAt20 = {
  sightBlocked(x0: number, y0: number, z0: number, x1: number, _y1: number, _z1: number, out: SegmentHit) {
    if (x0 > 20 || x1 < 20) return false;
    Object.assign(out, { x: 20, y: y0, z: z0, nx: 0, ny: 1, nz: 0 });
    return true;
  },
};
const tree = (x: number) => new TreeTrunks([{ x, z: 0, r: 0.3, canSnap: true, crown: { fromM: 2, toM: 10, r: 2 } }]);
const out = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 };

describe('what Entrahaken catches on beside what shots hit', () => {
  it('holds the nearer of a roof and a crown', () => {
    const nearTree = makeHookCatch({ physics: () => roofAt20, trunks: () => tree(10), groundAt: () => 0 });
    expect(nearTree(0, 5, 0, 30, 5, 0, out)).toBe(true);
    expect(out.x).toBeCloseTo(8);
    const nearRoof = makeHookCatch({ physics: () => roofAt20, trunks: () => tree(25), groundAt: () => 0 });
    expect(nearRoof(0, 5, 0, 30, 5, 0, out)).toBe(true);
    expect(out).toMatchObject({ x: 20, ny: 1 });
  });

  it('holds nothing before the worlds have loaded, nor where there is nothing', () => {
    expect(makeHookCatch({ physics: () => null, trunks: () => null, groundAt: () => 0 })(0, 5, 0, 30, 5, 0, out)).toBe(
      false,
    );
    const open = makeHookCatch({ physics: () => roofAt20, trunks: () => tree(10), groundAt: () => 0 });
    expect(open(0, 5, 5, 15, 5, 5, out)).toBe(false);
  });
});
