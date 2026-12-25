// The gun in your hand as you see it in first person (#923): your body is hidden then, and the gun with it, so this
// draws the held gun's model before your eyes, low on the right, kicking back and up with each shot. Its models are
// one more holder of the hand's (gun-models.ts), a placeholder box for a weapon with none. Rendering only: reads the
// camera, the weapon held, how far you aim and its kick.
import * as THREE from 'three';
import { WeaponId } from '#game/sim/shots';
import { INK_FLAG } from './ink-flag';

/** A gun as first person draws it: its model, the hand's front at its origin and the barrel down -y, and its muzzle. */
export interface ViewLook {
  readonly model: THREE.Object3D;
  readonly muzzleM?: readonly [x: number, y: number, z: number];
}

/**
 * Where the fist round the grip sits in the view: down, as a share of the view's half-height there, and right, as a
 * share of its half-width. Shares, not metres, so on a phone held upright, whose view is narrow, the gun is in the
 * corner as on a wide screen, not off its edge, and a zoom keeps it in its place on the screen
 */
interface ViewPlace {
  downK: number;
  rightK: number;
}
/** how far ahead of your eyes the fist sits (m), at the view's scale 1 (fitted to the walls below) */
const VIEW_AHEAD_M = 0.36;
/** a gun's place, down and ahead as a hand at the hip aims: 0.15 m down at the game's 58° field of view */
const VIEW_PLACE: Readonly<ViewPlace> = { downK: 0.75, rightK: 0.4 };
/** a weapon held otherwise: where it sits at the hip and as you aim, and how far it is turned towards the middle (rad) */
interface ViewHold {
  readonly hip: Readonly<ViewPlace>;
  readonly aim: Readonly<ViewPlace>;
  readonly turnRad: number;
}
/**
 * The minigun is fired from the hip: low on the right, turned in towards the middle so its six barrels show from the
 * side and not end-on behind the receiver, and rising only a little as you aim
 */
export const VIEW_BY_WEAPON: Partial<Record<WeaponId, ViewHold>> = {
  [WeaponId.MINIGUN]: { hip: { downK: 0.85, rightK: 0.5 }, aim: { downK: 0.76, rightK: 0.42 }, turnRad: 0.35 },
};
/**
 * on a screen narrower than a wide one (16:9), every gun is drawn smaller, down to this share on a phone held upright:
 * its size follows the view's height, so on a narrow screen it would take much more of the width
 */
const VIEW_NARROW_MIN_K = 0.7;
const WIDE_ASPECT = 16 / 9;
/**
 * a gun held below your eyes tips up towards a point this far ahead (m) on the line of sight, so its barrel points at
 * about where its shots go and a tracer doesn't leave it at an angle; the higher it is held, the less
 */
const AIM_AT_M = 15;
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
/**
 * and its nearest this many times the camera's near plane in depth, along the view (0.1 m in first person,
 * first-person.ts), or its back is cut away: the near plane cuts by depth, and a point off to the side is less deep than
 * it is far
 */
const VIEW_NEAR_K = 1.1;
/**
 * a cut counts only this far into the view, as a share of its half-width and half-height: a long gun's stock grazes
 * the bottom edge, where a cut would be a sliver at the screen's edge, and counting it fitted the gun into the wall
 */
const VIEW_SEEN_K = 0.97;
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
const _place: ViewPlace = { downK: 0, rightK: 0 };
const _up = new THREE.Vector3(0, 1, 0);

/** How much smaller every gun is drawn on a screen `aspect` wide for its height: 1 on a wide screen. */
export const narrowK = (aspect: number) => Math.min(1, Math.max(VIEW_NARROW_MIN_K, Math.sqrt(aspect / WIDE_ASPECT)));

/** Where `weapon`'s fist sits in the view, `aimK` of the way (0..1) from the hip to the aim, into `out`. */
export function viewPlaceOf(weapon: WeaponId | null, aimK: number, out: ViewPlace): ViewPlace {
  const own = weapon ? VIEW_BY_WEAPON[weapon] : undefined;
  if (!own) {
    out.downK = VIEW_PLACE.downK;
    out.rightK = VIEW_PLACE.rightK;
    return out;
  }
  const k = Math.min(1, Math.max(0, aimK));
  out.downK = own.hip.downK + (own.aim.downK - own.hip.downK) * k;
  out.rightK = own.hip.rightK + (own.aim.rightK - own.hip.rightK) * k;
  return out;
}

/**
 * The scale k (at most 1) for a gun whose shallowest point on the screen is `nearM` deep along the view and whose
 * farthest is `farM` from your eye, both at k = 1 (nearM is Infinity with nothing on the screen): small enough that its
 * far end stays out of the walls, but not so small that it is cut by the camera's near plane, `cameraNearM` deep,
 * which wins when both can't be had, as a gun cut open shows more than one that touches a wall.
 */
export function viewFitK(nearM: number, farM: number, cameraNearM: number): number {
  // a gun reaching on the screen back level with your eye or behind it (nearM at most 0) can't be helped by scaling
  // about the eye, which moves no point from behind it to ahead of it. It can't happen with today's models, whose
  // shallowest point on the screen is over 0.2 m deep at k = 1 (the unit tests check each), so it is left as is
  const kFar = farM > 0 ? VIEW_FAR_MAX_M / farM : 1,
    kNear = nearM > 0 ? (cameraNearM * VIEW_NEAR_K) / nearM : 0;
  return Math.min(1, Math.max(kFar, kNear));
}

/**
 * the gun is measured in boxes, this many along its barrel and this many from its bottom to its top, for how near and
 * far it reaches: one box round a long gun reaches far nearer your eye than its stock does, and its top corner at the
 * stock's end into the view, where the stock itself stays below it, which fitted the gun smaller than it needs
 */
const SLICES_LONG = 8,
  SLICES_HIGH = 4;
const _p = new THREE.Vector3();
// how far `at` is from the farther of min and max
const farther = (at: number, min: number, max: number) => Math.max(at - min, max - at);
// the least of a0 + ax·x + ay·y + az·z over `box`: at the corner each term is least at
const lowest = (box: THREE.Box3, a0: number, ax: number, ay: number, az: number) =>
  a0 +
  Math.min(ax * box.min.x, ax * box.max.x) +
  Math.min(ay * box.min.y, ay * box.max.y) +
  Math.min(az * box.min.z, az * box.max.z);

export class GunView {
  private readonly holder = new THREE.Group();
  private shown: THREE.Object3D | null = null;
  private weapon: WeaponId | null = null;
  private muzzleM: readonly [number, number, number] | null = null; // the shown gun's muzzle in its model's frame
  // the shown gun in boxes along its barrel and up it, in the holder's frame (m at scale 1): empty ones are left out
  private readonly slices = Array.from({ length: SLICES_LONG * SLICES_HIGH }, () => new THREE.Box3());
  private k = 1; // the scale about your eye that keeps the gun out of the walls (viewFitK)
  private viewScale = VIEW_SCALE; // the gun's scale before the fit, smaller on a narrow screen (narrowK)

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
    return this.viewScale * this.k;
  }

  /**
   * Draws `weapon` before the camera as it now stands, after it is placed for the frame, `aimK` of the way (0..1) from
   * the hip to the aim. Nothing when `on` is false (not in first person, or through a scope), for no weapon, or for one
   * with no model.
   */
  update(camera: THREE.PerspectiveCamera, on: boolean, weapon: WeaponId | null, kickRad: number, aimK = 0) {
    if (weapon !== this.weapon) this.show(weapon);
    this.holder.visible = on && this.shown !== null;
    if (!this.holder.visible) return;
    this.viewScale = VIEW_SCALE * narrowK(camera.aspect);
    const place = viewPlaceOf(weapon, aimK, _place),
      halfHighM = VIEW_AHEAD_M * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)),
      downM = place.downK * halfHighM,
      rightM = place.rightK * halfHighM * camera.aspect,
      aheadM = VIEW_AHEAD_M - kickRad * KICK_BACK_M_PER_RAD * this.viewScale,
      tipRad = Math.atan(downM / AIM_AT_M) + kickRad * KICK_TIP_K;
    // At k = 1, the holder tipped by tipRad (rotateX, below), a point p of the holder's frame is in the camera's at
    // x = rightM + s·px, y = -downM + s·(cos·py - sin·pz), and at a depth along the view of aheadM - s·(sin·py + cos·pz)
    // (s the view's scale): each is linear, so over one of the gun's boxes it is least at a corner (lowest)
    const cos = Math.cos(tipRad),
      sin = Math.sin(tipRad),
      s = this.viewScale,
      tanUp = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * VIEW_SEEN_K,
      tanSide = tanUp * camera.aspect,
      eyeX = -rightM / s, // your eye in the holder's frame, for how far the gun reaches
      eyeY = (downM * cos + aheadM * sin) / s,
      eyeZ = (-downM * sin + aheadM * cos) / s;
    let nearM = Infinity,
      farM = 0;
    for (const box of this.slices) {
      const { min, max } = box;
      if (min.x > max.x) continue; // empty
      // the near plane cuts by depth, but a cut shows only on the screen: a box wholly outside one of the view's four
      // sides (x or y beyond depth·tan) is cut out of sight, as the stock of a long gun below the view is. Those sides
      // go through your eye, so scaling the gun about it never brings a box into the view or out of it
      const isSeen =
        lowest(box, rightM - aheadM * tanSide, s, s * sin * tanSide, s * cos * tanSide) <= 0 &&
        lowest(box, -rightM - aheadM * tanSide, -s, s * sin * tanSide, s * cos * tanSide) <= 0 &&
        lowest(box, -downM - aheadM * tanUp, 0, s * (cos + sin * tanUp), s * (cos * tanUp - sin)) <= 0 &&
        lowest(box, downM - aheadM * tanUp, 0, s * (sin * tanUp - cos), s * (sin + cos * tanUp)) <= 0;
      if (isSeen) nearM = Math.min(nearM, lowest(box, aheadM, 0, -s * sin, -s * cos));
      farM = Math.max(
        farM,
        Math.hypot(farther(eyeX, min.x, max.x), farther(eyeY, min.y, max.y), farther(eyeZ, min.z, max.z)),
      );
    }
    this.k = viewFitK(nearM, farM * s, camera.near);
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
    shown.quaternion.setFromAxisAngle(_up, weapon ? (VIEW_BY_WEAPON[weapon]?.turnRad ?? 0) : 0).multiply(TO_VIEW);
    shown.renderOrder = VIEW_ORDER; // this view's own models (main.ts), so the hand's keep theirs
    // measured on its own, before it goes in the holder: its frame is then the holder's
    shown.removeFromParent();
    shown.updateMatrixWorld(true);
    this.measure(shown);
    this.holder.add(shown);
  }

  // cuts `shown` into boxes along its barrel (z) and up it (y), each round its own vertices
  private measure(shown: THREE.Object3D) {
    const whole = new THREE.Box3().setFromObject(shown),
      lengthM = Math.max(whole.max.z - whole.min.z, 1e-6),
      highM = Math.max(whole.max.y - whole.min.y, 1e-6);
    for (const slice of this.slices) slice.makeEmpty();
    shown.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      const position = o.geometry.getAttribute('position');
      for (let i = 0; i < position.count; i++) {
        _p.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
        const along = Math.min(SLICES_LONG - 1, Math.floor(((_p.z - whole.min.z) / lengthM) * SLICES_LONG)),
          up = Math.min(SLICES_HIGH - 1, Math.floor(((_p.y - whole.min.y) / highM) * SLICES_HIGH));
        this.slices[along * SLICES_HIGH + up].expandByPoint(_p);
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
    _v.set(0, -1, 0).transformDirection(this.shown.matrixWorld); // the barrel's way: down its model's −y, turned or not
    out.x += _v.x * aheadM;
    out.y += _v.y * aheadM;
    out.z += _v.z * aheadM;
    return true;
  }
}
