// Draws the pedestrians between the game's last two steps (#49), as the cars and the cats are: the crowd's rules
// (src/game/pedestrians.ts) move each person once a step, 60 times a second, and on a faster screen a person drawn
// where their last step left them would stand still for a frame and then jump. It owns each person's model: makes it
// when they turn up in the crowd and drops it when they leave. Reads the crowd; never writes it.
import type * as THREE from 'three';
import type { Look, Npc } from '#game/pedestrians';
import type { Pose } from './smoothing';

/** how far a walker's legs swing forward and back from straight, at the top of each stride (rad) */
const LEG_SWING_RAD = 0.6;

const _at: Pose = { x: 0, z: 0, h: 0 };

/**
 * The ground under a person (m): where they stood before the last step and where they stand, so a frame draws them
 * between the two heights as it draws them between the two places. Looked up where they are, at most once a step, and
 * not at all while they stand still.
 */
type Ground = { x: number; z: number; now: number; before: number };

/** A person's model, as personParts in render/models.ts builds it: legs apart, so they swing. */
export type PersonMesh = THREE.Object3D & { legs: THREE.Object3D[] };

/** Writes where to draw person `n` into `out`: between where they were before the last step and where they are. */
export type NpcPose = (n: Npc, out: Pose) => void;

/** What the pedestrians' drawing reads from the rest of the game. */
export interface PedestrianMeshDeps {
  scene: Pick<THREE.Scene, 'add'>;
  groundAt(x: number, z: number): number;
  personParts(shirt: Look['shirt'], pants: Look['pants'], hair: Look['hair']): PersonMesh;
  crowd: { readonly npcs: readonly Npc[] };
}

/** Places the pedestrians' models once a frame. */
export class PedestrianMeshes {
  private readonly g: PedestrianMeshDeps;
  /** one each, made the first time they're needed; a WeakMap, so whoever despawns takes theirs along */
  private readonly groundByNpc = new WeakMap<Npc, Ground>();
  /** each person's model, from the first frame they're in the crowd until the first frame they aren't */
  private readonly meshByNpc = new Map<Npc, PersonMesh>();

  constructor(g: PedestrianMeshDeps) {
    this.g = g;
  }

  /**
   * The model person `n` is drawn with, from the first frame they're drawn while they're in the crowd: the ragdolls hide
   * it while they're down, and ?lab=pickadoll poses it over this drawing's (a dance, a limp, a splat).
   */
  meshOf(n: Npc): PersonMesh | undefined {
    return this.meshByNpc.get(n);
  }

  /** Called before every step, as Smoothing's remember is: the ground under everyone on their feet is where they were. */
  remember() {
    for (const n of this.g.crowd.npcs) {
      if (n.down) continue;
      const ground = this.groundUnder(n);
      ground.before = ground.now;
    }
  }

  /**
   * Puts everyone on their feet where `pose` says to draw them, facing their way, with their legs mid-stride, `alpha`
   * (0 to 1) of the way from the ground under them before the last step to the ground under them now. Anyone knocked down
   * is the ragdolls' to draw (render/ragdoll-meshes.ts). Every frame, not only when someone moved: a person standing still
   * still brings their legs together.
   */
  update(pose: NpcPose, alpha: number) {
    const { meshByNpc } = this,
      { npcs } = this.g.crowd;
    // Keys, not entries: an entry is a new [key, value] array per pedestrian, every frame (as cat-meshes.ts walks them)
    for (const n of meshByNpc.keys())
      if (!npcs.includes(n)) {
        meshByNpc.get(n)?.removeFromParent(); // gone from the crowd: out of range, or after a teleport
        meshByNpc.delete(n);
      }
    for (const n of npcs) {
      let m = meshByNpc.get(n);
      if (!m) {
        m = this.g.personParts(n.look.shirt, n.look.pants, n.look.hair);
        m.scale.setScalar(n.scale);
        this.g.scene.add(m);
        meshByNpc.set(n, m);
      }
      if (n.down) continue;
      pose(n, _at);
      const swing = Math.sin(n.phase) * LEG_SWING_RAD;
      m.legs[0].rotation.x = swing;
      m.legs[1].rotation.x = -swing;
      // the ground is set, not the model's height kept: ?lab=pickadoll's hops lift the model after this. Someone drawn
      // where they are (they got up, were moved too far for a step, or are new since the last step) is on the ground there
      const ground = this.groundUnder(n),
        y = _at.x === n.x && _at.z === n.z ? ground.now : ground.before + (ground.now - ground.before) * alpha;
      m.position.set(_at.x, y, _at.z);
      m.rotation.y = -_at.h;
    }
  }

  /** The ground under `n`, looked up again only if they've moved since it last was. */
  private groundUnder(n: Npc): Ground {
    let ground = this.groundByNpc.get(n);
    if (!ground) {
      const y = this.g.groundAt(n.x, n.z);
      ground = { x: n.x, z: n.z, now: y, before: y };
      this.groundByNpc.set(n, ground);
    } else if (ground.x !== n.x || ground.z !== n.z) {
      ground.x = n.x;
      ground.z = n.z;
      ground.now = this.g.groundAt(n.x, n.z);
    }
    return ground;
  }
}
