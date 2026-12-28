// Your own body thrown off the bike (thrown-rider.ts, #1447): the ragdoll's nine points pose your mesh, so what you wear
// and the character you play tumble with you. The torso turns with the line from the hips to the shoulders, the head
// with it, and each arm and leg points from its shoulder or hip to its hand or foot. Rendering only.
import * as THREE from 'three';
import { L_FOOT, L_HAND, L_HIP, L_SHOULDER, R_FOOT, R_HAND, R_HIP, R_SHOULDER } from '#game/sim/ragdoll';
import type { Person } from './models';

const DOWN = new THREE.Vector3(0, -1, 0); // a limb hangs along its own −y from its pivot
const _a = new THREE.Vector3(),
  _b = new THREE.Vector3(),
  _x = new THREE.Vector3(),
  _y = new THREE.Vector3(),
  _z = new THREE.Vector3(),
  _hip = new THREE.Vector3();
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _inv = new THREE.Quaternion();
const at = (p: readonly number[], i: number, v: THREE.Vector3) => v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);

/** Poses `m` from the ragdoll's points `p` (POINTS × x, y, z in the world, m), and hides its blob: it lies on the ground. */
export function poseThrown(m: Person, p: readonly number[]): void {
  // right: from the left side to the right; up: from the hips to the shoulders, made square to right
  at(p, R_SHOULDER, _a).add(at(p, R_HIP, _b));
  at(p, L_SHOULDER, _x).add(at(p, L_HIP, _y));
  _x.subVectors(_a, _x);
  at(p, L_SHOULDER, _a).add(at(p, R_SHOULDER, _b));
  at(p, L_HIP, _y).add(at(p, R_HIP, _z));
  _y.subVectors(_a, _y).normalize();
  _x.addScaledVector(_y, -_x.dot(_y)).normalize();
  _z.crossVectors(_x, _y); // behind: the mesh faces its −z
  _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  m.quaternion.copy(_q); // the head is merged into the body: it turns with the torso
  // the hips' middle, in the mesh's own frame, lands on the ragdoll's
  _hip.copy(m.legs[0].position).add(m.legs[1].position).multiplyScalar(0.5).multiply(m.scale).applyQuaternion(_q);
  at(p, L_HIP, _a)
    .add(at(p, R_HIP, _b))
    .multiplyScalar(0.5);
  m.position.copy(_a).sub(_hip);
  _inv.copy(_q).invert();
  limb(m.legs[0], L_HIP, L_FOOT, p);
  limb(m.legs[1], R_HIP, R_FOOT, p);
  if (m.arms) {
    limb(m.arms[0], L_SHOULDER, L_HAND, p);
    limb(m.arms[1], R_SHOULDER, R_HAND, p);
  }
  m.blob.visible = false;
}

/** Back on your feet: the limbs hang straight again and the blob comes back, before the walk's pose takes over. */
export function releaseThrown(m: Person): void {
  for (const limb of [...m.legs, ...(m.arms ?? [])]) limb.rotation.set(0, 0, 0);
  m.blob.visible = true;
}

// the limb points from its pivot towards the far point, in the torso's frame
function limb(mesh: THREE.Mesh, from: number, to: number, p: readonly number[]) {
  at(p, to, _a)
    .sub(at(p, from, _b))
    .applyQuaternion(_inv);
  if (_a.lengthSq() < 1e-8) return;
  mesh.quaternion.setFromUnitVectors(DOWN, _a.normalize());
}
