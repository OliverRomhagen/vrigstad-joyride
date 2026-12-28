// The range's weapon table, drawn: each gun lies on its side on the pavilion's bench while you don't have it
// (../sim/weapon-table.ts), and the arena's rack the same way (arena-rack.ts). Its models are the ones in the hand
// (gun-models.ts), the table one more holder of them. Rendering only: reads what you own.
import * as THREE from 'three';
import type { Pickup } from '#game/sim/pickups';
import type { WeaponId } from '#game/sim/shots';
import type { GunsInHand } from './gun-models';
import { INK_FLAG } from './ink-flag';

/**
 * from the hand's frame (barrel down −y, top towards −z, its right +x) to lying on its right side, barrel down the lanes
 * and top across them, or on its left, top the other way (the table turns it with the range): a gun lies on the side
 * that sticks out less, so it never rests on its glass
 */
const ON_ITS_RIGHT = new THREE.Matrix4().set(0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1),
  ON_ITS_LEFT = new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);
/** each lies aslant, barrel aslant into the pavilion and grip towards you: so a long gun fits the bench's depth (rad) */
const LIE_YAW_RAD = Math.PI / 3;
/** how near the table its guns are first built, one a frame (m): their models are shared with the hand's */
const BUILD_NEAR_M = 150;

export class WeaponTable {
  private readonly lying: ({ item: string; mesh: THREE.Object3D } | null)[];
  private built = 0;

  /**
   * `topY` is the height of what they lie on (world, m), `near` its middle, which they are built near, and `yaw` its turn,
   * as three turns a model (rad): the range's bench runs along the firing line (RANGE_YAW). A slot whose
   * item has no gun model stays empty: its holder draws it
   */
  constructor(
    private readonly scene: THREE.Scene,
    private readonly slots: readonly Pickup[],
    private readonly topY: number,
    private readonly near: { readonly x: number; readonly z: number },
    private readonly guns: GunsInHand,
    private readonly yaw = 0,
  ) {
    this.lying = slots.map(() => null);
  }

  /** Shows each gun that isn't `off` the table. Builds the table's guns one a frame once you come near it, so none stops a frame. */
  draw(off: (item: string) => boolean, x: number, z: number) {
    if (this.built < this.slots.length && Math.hypot(x - this.near.x, z - this.near.z) < BUILD_NEAR_M)
      this.lay(this.built++);
    for (const l of this.lying) if (l) l.mesh.visible = !off(l.item);
  }

  // the gun of slot i, on the bench: its middle over its spot, its lowest point on the bench's top
  private lay(i: number) {
    const p = this.slots[i],
      look = this.guns.look(p.item as WeaponId);
    if (!look) return;
    const mesh = new THREE.Group(),
      own = new THREE.Box3().setFromObject(look.model, true); // in the hand's frame, before it is laid down
    look.model.quaternion.setFromRotationMatrix(own.max.x > -own.min.x ? ON_ITS_LEFT : ON_ITS_RIGHT);
    mesh.add(look.model);
    mesh.rotation.y = this.yaw + LIE_YAW_RAD; // aslant on what they lie on
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh, true);
    mesh.position.set(p.x - (box.min.x + box.max.x) / 2, this.topY - box.min.y, p.z - (box.min.z + box.max.z) / 2);
    mesh.userData[INK_FLAG] = true; // inked, as the props are: the ink pass inks only what is flagged
    this.scene.add(mesh);
    this.lying[i] = { item: p.item, mesh };
  }
}
