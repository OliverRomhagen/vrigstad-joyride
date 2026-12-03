// Draws the pedestrians between the game's last two steps (#49), as the cars and the cats are: the crowd's rules
// (src/game/pedestrians.ts) move each person once a step, 60 times a second, and on a faster screen a person drawn
// where their last step left them would stand still for a frame and then jump. Reads the crowd; never writes it.
import type { Npc } from '#game/pedestrians';
import type { Pose } from './smoothing';

/** how far a walker's legs swing forward and back from straight, at the top of each stride (rad) */
const LEG_SWING_RAD = 0.6;

const _at: Pose = { x: 0, z: 0, h: 0 };

/** Where a person was last drawn and the ground's height there (m), so someone standing still costs no lookup. */
type DrawnAt = { x: number; z: number; groundY: number };

/** Writes where to draw person `n` into `out`: between where they were before the last step and where they are. */
export type NpcPose = (n: Npc, out: Pose) => void;

/** What the pedestrians' drawing reads from the rest of the game. */
export interface PedestrianMeshDeps {
  groundAt(x: number, z: number): number;
  crowd: { readonly npcs: readonly Npc[] };
}

/** Places the pedestrians' models once a frame. */
export class PedestrianMeshes {
  private readonly g: PedestrianMeshDeps;
  /** one each, made the first time they're drawn; a WeakMap, so whoever despawns takes theirs along */
  private readonly drawnAtByNpc = new WeakMap<Npc, DrawnAt>();

  constructor(g: PedestrianMeshDeps) {
    this.g = g;
  }

  /**
   * Puts everyone on their feet where `pose` says to draw them, facing their way, with their legs mid-stride. Anyone
   * knocked down is the ragdolls' to draw (render/ragdoll-meshes.ts). Every frame, not only when someone moved: a person
   * standing still still brings their legs together, though the ground under them is looked up only when they move.
   */
  update(pose: NpcPose) {
    const { groundAt, crowd } = this.g;
    for (const n of crowd.npcs) {
      if (n.down) continue;
      pose(n, _at);
      const m = n.mesh,
        swing = Math.sin(n.phase) * LEG_SWING_RAD;
      m.legs[0].rotation.x = swing;
      m.legs[1].rotation.x = -swing;
      // the ground is kept, not the model's height: ?lab=pickadoll's hops lift the model after this
      let drawnAt = this.drawnAtByNpc.get(n);
      if (!drawnAt) {
        drawnAt = { x: Number.NaN, z: 0, groundY: 0 };
        this.drawnAtByNpc.set(n, drawnAt);
      }
      if (drawnAt.x !== _at.x || drawnAt.z !== _at.z) {
        drawnAt.x = _at.x;
        drawnAt.z = _at.z;
        drawnAt.groundY = groundAt(_at.x, _at.z);
      }
      m.position.set(_at.x, drawnAt.groundY, _at.z);
      m.rotation.y = -_at.h;
    }
  }
}
