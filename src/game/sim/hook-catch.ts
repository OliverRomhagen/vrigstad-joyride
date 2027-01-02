// What Entrahaken's hook (sim/hook.ts) catches on beside what shots hit, which is everything the physics world collides
// with: the roofs, which only sight meets there (a canopy's underside too, and the hedges), and the trees' crowns, which
// nothing collides with (tree-trunks.ts). Plain functions: the weapons (../pickadoll.ts) ask it along each step a hook flies.
import type { CrownHit, TreeTrunks } from '#world/tree-trunks';
import type { HookHold } from './hook';
import { newSegmentHit, type PhysicsWorld } from './physics-world';

/** What hookCatch asks: each may be missing, before it has loaded or where it failed. */
export interface HookCatchDeps {
  physics(): Pick<PhysicsWorld, 'sightBlocked'> | null;
  trunks(): Pick<TreeTrunks, 'crownOnSegment'> | null;
  groundAt(x: number, z: number): number;
}

/**
 * The nearest roof or crown on the line from (x0, y0, z0) to (x1, y1, z1), written to `out`; false for none. A crown is
 * looked for only short of the roof, so the nearer of the two is what it holds.
 */
export function makeHookCatch(g: HookCatchDeps) {
  const roof = newSegmentHit(),
    crown: CrownHit = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 };
  return (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, out: HookHold): boolean => {
    let held = false;
    const physics = g.physics();
    if (physics?.sightBlocked(x0, y0, z0, x1, y1, z1, roof)) {
      held = true;
      copyHold(roof, out);
      x1 = roof.x;
      y1 = roof.y;
      z1 = roof.z;
    }
    if (g.trunks()?.crownOnSegment(x0, y0, z0, x1, y1, z1, g.groundAt, crown)) {
      held = true;
      copyHold(crown, out);
    }
    return held;
  };
}

function copyHold(from: CrownHit, to: HookHold) {
  to.x = from.x;
  to.y = from.y;
  to.z = from.z;
  to.nx = from.nx;
  to.ny = from.ny;
  to.nz = from.nz;
}
