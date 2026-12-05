// The Rapier trial's props, drawn (#54): a mailbox, bin, lamp or fence panel stays in its batch until it's knocked,
// then is drawn as an object of its own that follows its body, until it is put back on its stand.
// Reads the physics world, never writes it.
import * as THREE from 'three';
import type { PhysicsWorld, PropPose } from '../sim/physics-world';

const _v = new THREE.Vector3();
const _pose: PropPose = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };

export interface PhysicsPropsDeps {
  scene: THREE.Scene;
  world: Pick<PhysicsWorld, 'loosened' | 'isLoose' | 'isAwake' | 'drawnPose'>;
  /** takes prop i out of its batch, as an object of its own with its origin at its foot; null if it can't */
  detach(i: number): THREE.Object3D | null;
  /** puts prop i back in its batch, and its object out of the scene */
  reattach(i: number): void;
  /**
   * each prop's height (m): the body's middle is this far above the model's foot. Only the world's first props, the ones
   * drawn here: those after them (the shooting range's targets) are drawn by their own
   */
  heightByProp: readonly number[];
}

export class PhysicsProps {
  private readonly g: PhysicsPropsDeps;
  private readonly modelByProp: (THREE.Object3D | null)[];
  /** whether each prop was awake when last drawn */
  private readonly propAwakeWhenDrawn: Uint8Array;
  /** the props drawn on their own, by index */
  private readonly detached: number[] = [];

  constructor(g: PhysicsPropsDeps) {
    this.g = g;
    this.modelByProp = g.heightByProp.map(() => null);
    this.propAwakeWhenDrawn = new Uint8Array(g.heightByProp.length);
  }

  /** Moves every knocked prop's model to its body, taking it out of its batch the first time it leaves its stand: `alpha` of the way from its pose before the last step to its pose now (PhysicsWorld.drawnPose). */
  update(alpha: number) {
    const { scene, world, heightByProp } = this.g;
    // back on its stand: back in its batch
    for (let k = this.detached.length - 1; k >= 0; k--) {
      const i = this.detached[k];
      if (world.isLoose(i)) continue;
      this.g.reattach(i);
      this.modelByProp[i] = null;
      this.detached.splice(k, 1);
    }
    for (const i of world.loosened) {
      if (i >= heightByProp.length) continue; // not drawn here: the shooting range's targets, drawn by their own
      let model = this.modelByProp[i];
      const awake = world.isAwake(i); // asked once: each ask is a call into Rapier
      if (!model) {
        model = this.g.detach(i);
        if (!model) continue;
        scene.add(model);
        this.modelByProp[i] = model;
        this.detached.push(i);
      } else if (!awake && !this.propAwakeWhenDrawn[i]) continue;
      // once more the frame it falls asleep: the last frame drew it blended, a little short of where it rests
      this.propAwakeWhenDrawn[i] = awake ? 1 : 0;
      const p = world.drawnPose(i, alpha, _pose);
      model.quaternion.set(p.qx, p.qy, p.qz, p.qw);
      _v.set(0, -heightByProp[i] / 2, 0).applyQuaternion(model.quaternion);
      model.position.set(p.x + _v.x, p.y + _v.y, p.z + _v.z);
    }
  }
}
