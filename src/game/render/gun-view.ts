// The gun in your hand as you see it in first person (#923): your body is hidden then, and the gun with it, so this
// draws the held gun's model before your eyes, low on the right, kicking back and up with each shot. Its models are
// one more holder of the hand's (gun-models.ts), a placeholder box for a weapon with none. Rendering only: reads the
// camera, the weapon held and its kick.
import * as THREE from 'three';
import type { WeaponId } from '#game/sim/shots';
import { INK_FLAG } from './ink-flag';

/** A gun as first person draws it: its model, the hand's front at its origin and the barrel down -y, and its muzzle. */
export interface ViewLook {
  readonly model: THREE.Object3D;
  readonly muzzleM?: readonly [x: number, y: number, z: number];
}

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
export const VIEW_SCALE = 0.45; // and your muzzle puff with it (shot-fx.ts)
/**
 * the gun's draw order, for all its meshes (the nearest Group's renderOrder sorts them before their own, so it goes on
 * the shown model, itself a Group): after every see-through thing in the world, so a window or water behind it never
 * draws over its glass. Your muzzle puff draws just after it (shot-fx.ts)
 */
export const VIEW_ORDER = 20;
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
  private muzzleM: readonly [number, number, number] | null = null; // the shown gun's muzzle in its model's frame

  constructor(
    scene: THREE.Scene,
    private readonly lookOf: (weapon: WeaponId) => ViewLook | null,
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
    if (weapon !== this.weapon) this.show(weapon);
    this.holder.visible = on && this.shown !== null;
    if (!this.holder.visible) return;
    const downM = VIEW_M.down,
      rightM = VIEW_M.ahead * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * VIEW_RIGHT_K,
      aheadM = VIEW_M.ahead - kickRad * KICK_BACK_M_PER_RAD * VIEW_SCALE,
      tipRad = kickRad * KICK_TIP_K;
    _v.set(rightM, -downM, -aheadM).applyQuaternion(camera.quaternion);
    this.holder.position.copy(camera.position).add(_v);
    this.holder.quaternion.copy(camera.quaternion);
    this.holder.rotateX(tipRad);
  }

  // puts `weapon`'s model in the holder: on a change of weapon only
  private show(weapon: WeaponId | null) {
    this.shown?.removeFromParent();
    const look = weapon ? this.lookOf(weapon) : null;
    this.shown = look?.model ?? null;
    this.muzzleM = look?.muzzleM ?? null;
    this.weapon = weapon;
    const shown = this.shown;
    if (!shown) return;
    shown.quaternion.copy(TO_VIEW);
    shown.renderOrder = VIEW_ORDER; // this view's own models (main.ts), so the hand's keep theirs
    this.holder.add(shown);
  }

  /**
   * Where the drawn gun's barrel ends, `aheadM` metres on along it, into `out`, as it was placed last frame: false when
   * no gun is drawn.
   */
  muzzleAt(aheadM: number, out: { x: number; y: number; z: number }): boolean {
    const muzzle = this.muzzleM;
    if (!this.holder.visible || !this.shown || !muzzle) return false;
    this.holder.updateMatrixWorld();
    this.shown.localToWorld(_v.set(muzzle[0], muzzle[1], muzzle[2]));
    out.x = _v.x;
    out.y = _v.y;
    out.z = _v.z;
    _v.set(0, 0, -1).transformDirection(this.holder.matrixWorld); // the barrel's way in the holder's frame (TO_VIEW)
    out.x += _v.x * aheadM;
    out.y += _v.y * aheadM;
    out.z += _v.z * aheadM;
    return true;
  }
}
