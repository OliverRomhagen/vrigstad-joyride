// Draws what moves between the game's fixed steps (#49): a step is 1/60 s, so at 144 frames a second most frames run no
// step at all, and a car drawn where its last step left it would stand still for two frames and then jump. Before each
// step this remembers where each car, the player, each cat and each pedestrian were, and each frame gives the pose that
// far between that one and the current one. Reads the sim; never writes it.
import * as THREE from 'three';
import { wrap } from '#world/math';

/** Where something is on the ground and which way it faces: x and z in m, h in rad, as the sim keeps them. */
export type Pose = { x: number; z: number; h: number };
type Posed = Readonly<Pose>;

/** further than this in one step is a respawn, a reset or a teleport, not a move: drawn where it is, not swept there (m) */
const TELEPORT_M = 20;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const _ahead = new THREE.Vector3();

/** Which way a car's mesh faces as drawn (rad, as the sim's h): its local -z, the way placeCar turns it. */
export function drawnHeading(mesh: THREE.Object3D) {
  _ahead.set(0, 0, -1).applyQuaternion(mesh.quaternion);
  return Math.atan2(_ahead.x, -_ahead.z);
}

/** Remembers each thing's pose before a step, and gives the pose between that one and its current one. */
export class Smoothing {
  /** each thing's pose before the frame's last step (cars, the player, cats, pedestrians); one object each, made the first time */
  private readonly beforeByThing = new WeakMap<Posed, Pose>();
  /** what was last drawn between two steps rather than where it is */
  private readonly drawnBetween = new WeakSet<Posed>();

  /** Called before every step, with everything that is drawn smoothed. */
  remember(things: Iterable<Posed>) {
    for (const t of things) {
      const before = this.beforeByThing.get(t);
      if (before) {
        before.x = t.x;
        before.z = t.z;
        before.h = t.h;
      } else this.beforeByThing.set(t, { x: t.x, z: t.z, h: t.h });
    }
  }

  /** Forgets where `t` was before the last step, so it is drawn where it is until the next step. */
  forget(t: Posed) {
    // kept, not deleted: the loop forgets everyone who is down on every step, and remember would make a new object each
    // time. A NaN x is no place: between draws `t` where it is, and the next remember overwrites it
    const before = this.beforeByThing.get(t);
    if (before) before.x = Number.NaN;
  }

  /**
   * Writes where to draw `t` into `out`: `alpha` (0 to 1) of the way from where it was before the last step to where it is
   * now. Returns whether its mesh needs placing there: false when it hasn't moved since it was last drawn where it is.
   */
  between(t: Posed, alpha: number, out: Pose): boolean {
    out.x = t.x;
    out.z = t.z;
    out.h = t.h;
    const before = this.beforeByThing.get(t);
    const moved =
      before !== undefined &&
      (before.x !== t.x || before.z !== t.z || before.h !== t.h) &&
      Math.abs(t.x - before.x) <= TELEPORT_M &&
      Math.abs(t.z - before.z) <= TELEPORT_M;
    if (!before || !moved) return this.drawnBetween.delete(t); // drawn short of where it stopped last frame: once more, where it is
    out.x = lerp(before.x, t.x, alpha);
    out.z = lerp(before.z, t.z, alpha);
    out.h = before.h + wrap(t.h - before.h) * alpha; // the short way round, across ±π
    this.drawnBetween.add(t);
    return true;
  }
}
