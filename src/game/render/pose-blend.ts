// Blending the player's box body (person-body.ts) between two poses, for getting onto the motocross bike and off it
// (bike-rider.ts). Rendering only: it writes the body's meshes, never the game.
import * as THREE from 'three';
import type { Person } from './models';

/** A body's pose to blend from or to: where it is, how it's turned, and its limbs' turns and lengths. */
export type BodyPose = { pos: THREE.Vector3; quat: THREE.Quaternion; limbs: THREE.Quaternion[]; reach: number[] };
export const bodyPose = (): BodyPose => ({
  pos: new THREE.Vector3(),
  quat: new THREE.Quaternion(),
  limbs: [0, 1, 2, 3].map(() => new THREE.Quaternion()),
  reach: [1, 1, 1, 1],
});
const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion(),
  _e = new THREE.Euler();
export const smooth = (u: number) => {
  const t = Math.min(1, Math.max(0, u));
  return t * t * (3 - 2 * t);
};

const _limbs: THREE.Object3D[] = [];
// the legs, then the arms, into one array kept for every frame
export const limbsOf = (m: Person) => {
  _limbs[0] = m.legs[0]!;
  _limbs[1] = m.legs[1]!;
  _limbs[2] = m.arms![0]!;
  _limbs[3] = m.arms![1]!;
  return _limbs;
};

export function readPose(out: BodyPose, m: Person) {
  out.pos.copy(m.position);
  out.quat.copy(m.quaternion);
  const limbs = limbsOf(m);
  for (let i = 0; i < 4; i++) {
    out.limbs[i]!.copy(limbs[i]!.quaternion);
    out.reach[i] = limbs[i]!.scale.y;
  }
}
export function copyInto(out: BodyPose, from: BodyPose) {
  out.pos.copy(from.pos);
  out.quat.copy(from.quat);
  for (let i = 0; i < 4; i++) {
    out.limbs[i]!.copy(from.limbs[i]!);
    out.reach[i] = from.reach[i]!;
  }
}

/**
 * Writes onto the person `m` the pose `u` of the way from `ground` (0) onto `seat` (1): the body hops `hopM` up on the way,
 * the hands reach the grips first, and the far leg swings `legOverRad` over the seat, the right leg from the left side and
 * the left from the right.
 */
export function copyPose(
  seat: BodyPose,
  ground: BodyPose,
  m: Person,
  u: number,
  side: number,
  hopM: number,
  legOverRad: number,
) {
  const hop = Math.sin(Math.PI * u) * hopM,
    swing = u < 1 ? Math.sin(Math.PI * Math.min(1, u * 1.25)) : 0;
  m.position.lerpVectors(ground.pos, seat.pos, u).addScaledVector(UP, hop);
  m.quaternion.slerpQuaternions(ground.quat, seat.quat, u);
  const limbs = limbsOf(m),
    over = side < 0 ? 1 : 0;
  for (let i = 0; i < 4; i++) {
    const limb = limbs[i]!,
      w = i < 2 ? u : Math.min(1, u * 1.6);
    limb.quaternion.slerpQuaternions(ground.limbs[i]!, seat.limbs[i]!, w);
    limb.scale.y = ground.reach[i]! + (seat.reach[i]! - ground.reach[i]!) * w;
    if (i === over && swing > 0)
      limb.quaternion.multiply(_q.setFromEuler(_e.set(-0.5 * swing, 0, (side < 0 ? 1 : -1) * legOverRad * swing)));
  }
}
