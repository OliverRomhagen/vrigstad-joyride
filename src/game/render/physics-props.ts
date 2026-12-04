// The Rapier trial's props, drawn (#54): a mailbox, bin or lamp stays in its batch of street furniture
// until it's knocked, then is drawn as an object of its own that follows its body, until it is put back on its stand.
// Reads the physics world, never writes it.
import * as THREE from 'three';
import type { FurniturePlacement } from '../../world/furniture/placement';
import type { StreetFurniture } from '../../world/mesh/street-furniture';
import type { PhysicsWorld, PropPose } from '../sim/physics-world';

const _v = new THREE.Vector3();
const _pose: PropPose = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };

export interface PhysicsPropsDeps {
  scene: THREE.Scene;
  furniture: Pick<StreetFurniture, 'detach' | 'reattach'>;
  world: Pick<PhysicsWorld, 'loosened' | 'isLoose' | 'isAwake' | 'drawnPose'>;
  /** the placement behind each of the world's props, in the same order */
  placements: readonly FurniturePlacement[];
  /** each prop's height (m): the body's middle is this far above the model's foot */
  heightByProp: readonly number[];
  /** puts a street lamp's light out while it's off its foot, and back on once it stands again (render/street-lights.ts) */
  knockDown(id: string, down: boolean): void;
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
    this.modelByProp = g.placements.map(() => null);
    this.propAwakeWhenDrawn = new Uint8Array(g.placements.length);
  }

  /** Moves every knocked prop's model to its body, taking it out of its batch the first time it leaves its stand: `alpha` of the way from its pose before the last step to its pose now (PhysicsWorld.drawnPose). */
  update(alpha: number) {
    const { scene, furniture, world, placements, heightByProp } = this.g;
    // back on its stand: back in its batch
    for (let k = this.detached.length - 1; k >= 0; k--) {
      const i = this.detached[k];
      if (world.isLoose(i)) continue;
      furniture.reattach(placements[i]);
      this.g.knockDown(placements[i].id, false);
      this.modelByProp[i] = null;
      this.detached.splice(k, 1);
    }
    for (const i of world.loosened) {
      if (i >= placements.length) continue; // not street furniture: the shooting range's targets, drawn by their own
      let model = this.modelByProp[i];
      const awake = world.isAwake(i); // asked once: each ask is a call into Rapier
      if (!model) {
        model = furniture.detach(placements[i]);
        if (!model) continue;
        scene.add(model);
        this.g.knockDown(placements[i].id, true);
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
