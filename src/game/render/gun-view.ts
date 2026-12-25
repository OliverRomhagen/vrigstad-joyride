// The gun in your hand as you see it in first person (#923): your body is hidden then, and the gun with it, so this
// draws the held gun's model before your eyes, low on the right, kicking back and up with each shot. Its models are
// one more holder of the hand's (gun-models.ts). Rendering only: reads the camera, the weapon held and its kick.
import * as THREE from 'three';
import type { WeaponId } from '#game/sim/shots';
import type { GunsInHand } from './gun-models';
import { INK_FLAG } from './ink-flag';

/** where the fist round the grip sits from your eyes (m): down and ahead, as a hand at the hip aims */
const VIEW_M = { down: 0.15, ahead: 0.36 };
/**
 * and to the right, as a share of the view's half-width there: a share, not metres, so on a phone held upright, whose
 * view is narrow, the gun is in the corner as on a wide screen, not off its edge
 */
const VIEW_RIGHT_K = 0.4;
/**
 * the gun drawn smaller than in the hand, so it takes a corner of the view and not half of it: the eye is closer to it
 * than the chase camera, and the hand's models are drawn bigger for that camera (HAND_SCALE)
 */
const VIEW_SCALE = 0.45;
/** how far a shot's kick moves the gun back towards you (m for each rad of the arm's kick) */
const KICK_BACK_M_PER_RAD = 1.2;
/** and how much more than the kick it tips up, so a shot reads at the edge of the view */
const KICK_TIP_K = 2;
/** from the hand's frame (barrel down −y, top towards −z) to the view's: barrel ahead (−z), top up */
const TO_VIEW = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const _v = new THREE.Vector3();

export class GunView {
  private readonly holder = new THREE.Group();
  private shown: THREE.Object3D | null = null;
  private weapon: WeaponId | null = null;

  constructor(
    scene: THREE.Scene,
    private readonly guns: GunsInHand,
  ) {
    this.holder.visible = false;
    this.holder.scale.setScalar(VIEW_SCALE);
    this.holder.userData[INK_FLAG] = true; // inked, as your gun is in the hand
    scene.add(this.holder);
  }

  /**
   * Draws `weapon` before the camera as it now stands, after it is placed for the frame. Nothing when `on` is false
   * (not in first person, or through a scope), for no weapon, or for one with no model.
   */
  update(camera: THREE.PerspectiveCamera, on: boolean, weapon: WeaponId | null, kickRad: number) {
    if (weapon !== this.weapon) {
      this.shown?.removeFromParent();
      this.shown = weapon ? (this.guns.look(weapon)?.model ?? null) : null;
      if (this.shown) {
        this.shown.quaternion.copy(TO_VIEW);
        this.holder.add(this.shown);
      }
      this.weapon = weapon;
    }
    this.holder.visible = on && this.shown !== null;
    if (!this.holder.visible) return;
    const halfWideM = VIEW_M.ahead * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    _v.set(
      halfWideM * VIEW_RIGHT_K,
      -VIEW_M.down,
      -VIEW_M.ahead + kickRad * KICK_BACK_M_PER_RAD * VIEW_SCALE,
    ).applyQuaternion(camera.quaternion);
    this.holder.position.copy(camera.position).add(_v);
    this.holder.quaternion.copy(camera.quaternion);
    this.holder.rotateX(kickRad * KICK_TIP_K);
  }
}
