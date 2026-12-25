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
 * than the chase camera, and the hand's models are drawn bigger for that camera (HAND_SCALE). At the view's scale 1
 */
export const VIEW_SCALE = 0.45;
/**
 * The gun is drawn among the world, depth-tested with it, so it must stay out of the walls: its place, its kick and its
 * size are all scaled down together about your eye, by k (viewFitK), which leaves the picture as it was. Its farthest
 * point stays this close (m): you are kept 0.5 m from a wall (WALL_R_M, player.ts)
 */
const VIEW_FAR_MAX_M = 0.45;
/** and its nearest this far (m), past first person's near plane (0.1 m, first-person.ts), or its back is cut away */
const VIEW_NEAR_MIN_M = 0.11;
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

/**
 * The scale k (at most 1) for a gun whose nearest and farthest points are `nearM` and `farM` from your eye at k = 1:
 * small enough that its far end stays out of the walls, but not so small its near end goes past the near plane, which
 * wins when both can't be had, as a gun cut open shows more than one that touches a wall.
 */
export function viewFitK(nearM: number, farM: number): number {
  const kFar = farM > 0 ? VIEW_FAR_MAX_M / farM : 1,
    kNear = nearM > 0 ? VIEW_NEAR_MIN_M / nearM : 0;
  return Math.min(1, Math.max(kFar, kNear));
}

/**
 * the gun is measured in this many boxes along its barrel, for how near and far it reaches: one box round a long gun
 * reaches far nearer your eye than its stock does, and fitted it smaller than it needs on an upright phone
 */
const SLICES = 8;
const _p = new THREE.Vector3();
// how far `at` is outside [min, max] (0 inside it), and from the farther of the two
const outside = (at: number, min: number, max: number) => Math.max(min - at, 0, at - max);
const farther = (at: number, min: number, max: number) => Math.max(at - min, max - at);

export class GunView {
  private readonly holder = new THREE.Group();
  private shown: THREE.Object3D | null = null;
  private weapon: WeaponId | null = null;
  private muzzleM: readonly [number, number, number] | null = null; // the shown gun's muzzle in its model's frame
  // the shown gun in boxes along its barrel, in the holder's frame (m at scale 1): empty ones are left out
  private readonly slices = Array.from({ length: SLICES }, () => new THREE.Box3());
  private k = 1; // the scale about your eye that keeps the gun out of the walls (viewFitK)

  constructor(
    scene: THREE.Scene,
    private readonly lookOf: (weapon: WeaponId) => ViewLook | null,
  ) {
    this.holder.visible = false;
    this.holder.scale.setScalar(VIEW_SCALE);
    this.holder.userData[INK_FLAG] = true; // inked, as your gun is in the hand
    scene.add(this.holder);
  }

  /** The drawn gun's scale, as fitted to the walls: your muzzle puff is drawn at it (shot-fx.ts). */
  get scale() {
    return VIEW_SCALE * this.k;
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
    // your eye in the holder's frame at k = 1, the holder tipped by tipRad (rotateX, below): from there, the gun's box
    // is as near and as far as the box's nearest point and farthest corner
    const cos = Math.cos(tipRad),
      sin = Math.sin(tipRad),
      eyeX = -rightM / VIEW_SCALE,
      eyeY = (downM * cos + aheadM * sin) / VIEW_SCALE,
      eyeZ = (-downM * sin + aheadM * cos) / VIEW_SCALE;
    let nearM = Infinity,
      farM = 0;
    for (const { min, max } of this.slices) {
      if (min.x > max.x) continue; // empty
      nearM = Math.min(
        nearM,
        Math.hypot(outside(eyeX, min.x, max.x), outside(eyeY, min.y, max.y), outside(eyeZ, min.z, max.z)),
      );
      farM = Math.max(
        farM,
        Math.hypot(farther(eyeX, min.x, max.x), farther(eyeY, min.y, max.y), farther(eyeZ, min.z, max.z)),
      );
    }
    this.k = viewFitK(nearM * VIEW_SCALE, farM * VIEW_SCALE);
    _v.set(rightM, -downM, -aheadM).multiplyScalar(this.k).applyQuaternion(camera.quaternion);
    this.holder.position.copy(camera.position).add(_v);
    this.holder.scale.setScalar(this.scale);
    this.holder.quaternion.copy(camera.quaternion);
    this.holder.rotateX(tipRad);
  }

  // puts `weapon`'s model in the holder, and measures it there for viewFitK: on a change of weapon only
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
    // measured on its own, before it goes in the holder: its frame is then the holder's
    shown.removeFromParent();
    shown.updateMatrixWorld(true);
    this.measure(shown);
    this.holder.add(shown);
  }

  // cuts `shown` into SLICES boxes along its barrel (z), each round its own vertices
  private measure(shown: THREE.Object3D) {
    const whole = new THREE.Box3().setFromObject(shown),
      lengthM = Math.max(whole.max.z - whole.min.z, 1e-6);
    for (const slice of this.slices) slice.makeEmpty();
    shown.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      const position = o.geometry.getAttribute('position');
      for (let i = 0; i < position.count; i++) {
        _p.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
        const at = Math.min(SLICES - 1, Math.floor(((_p.z - whole.min.z) / lengthM) * SLICES));
        this.slices[at].expandByPoint(_p);
      }
    });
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
