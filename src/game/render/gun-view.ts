// The gun in your hand as you see it in first person (#923): your body is hidden then, and the gun with it, so this
// draws the held gun's model before your eyes, low on the right, kicking back and up with each shot. Its models are
// one more holder of the hand's (gun-models.ts), a placeholder box for a weapon with none. Rendering only: reads the
// camera, the weapon held, how far you aim and its kick.
import * as THREE from 'three';
import { steadyKickOf } from '#game/sim/gun-feel';
import { WEAPONS, type Weapon, WeaponId } from '#game/sim/shots';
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
/** a gun's place at the hip: its fist at the view's bottom edge, so only the top of the grip shows */
const VIEW_PLACE: Readonly<ViewPlace> = { downK: 1, rightK: 0.5 };
/** a weapon held otherwise: where it sits at the hip and as you aim */
interface ViewHold {
  readonly hip: Readonly<ViewPlace>;
  readonly aim: Readonly<ViewPlace>;
}
/** The minigun is fired from the hip: low on the right, rising only a little as you aim */
export const VIEW_BY_WEAPON: Partial<Record<WeaponId, ViewHold>> = {
  [WeaponId.MINIGUN]: { hip: { downK: 1.1, rightK: 0.57 }, aim: { downK: 1.02, rightK: 0.5 } },
};
/**
 * Aiming brings every other gun to the middle, its sight (the top of the gun over its barrel: iron sights aren't
 * modelled) this far below the crosshair, as a share of the view's half-height, so the crosshair stays clear above it.
 * A scoped gun slides on its way to the scope's view, which hides it (pickadoll.ts, SCOPE_ON_K)
 */
const SIGHT_BELOW_K = 0.12;
/**
 * on a screen narrower than a wide one (16:9), every gun is drawn smaller, down to this share on a phone held upright:
 * its size follows the view's height, so on a narrow screen it would take much more of the width
 */
const VIEW_NARROW_MIN_K = 0.7;
const WIDE_ASPECT = 16 / 9;
/**
 * a gun held below or beside your eyes tips up and turns in towards a point this far ahead (m) on the line of sight,
 * so its barrel points at about where its shots go and a tracer doesn't leave it at an angle; the nearer the middle,
 * the less
 */
const AIM_AT_M = 15;
/**
 * the gun drawn smaller than in the hand, so it takes a corner of the view and not half of it: the eye is closer to it
 * than the chase camera, and the hand's models are drawn bigger for that camera (HAND_SCALE). At the view's scale 1
 */
export const VIEW_SCALE = 0.6;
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
 * draws over its glass. Your muzzle flash draws just after it (shot-fx.ts)
 */
export const VIEW_ORDER = 20;
/** how far a shot's kick moves the gun back towards you (m for each rad of the arm's kick) */
const KICK_BACK_M_PER_RAD = 1.2;
/** and how much more than the kick it tips up, so a shot reads at the edge of the view */
const KICK_TIP_K = 2;
/**
 * a fit found still can fail kicked, or half kicked, and the other way round: shrinking a long gun brings its stock onto
 * the screen, nearer the near plane, so the near plane then wins over the walls. Checked at this many even steps of the
 * kick from still to its steadiest, and shrunk this much at a time (a share of its scale), up to this many times, until
 * it fits at each: the Hagelbössa, fully aimed and kicked, reached 0.54 m, and the Älgstudsare half kicked 0.48 m
 */
const FIT_KICK_STEPS = 4,
  FIT_SHRINK_K = 0.97,
  FIT_SHRINK_TRIES = 20;
/** from the hand's frame (barrel down −y, top towards −z) to the view's: barrel ahead (−z), top up */
const TO_VIEW = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const _v = new THREE.Vector3();
const _place: ViewPlace = { downK: 0, rightK: 0 };

/** How much smaller every gun is drawn on a screen `aspect` wide for its height: 1 on a wide screen. */
const narrowK = (aspect: number) => Math.min(1, Math.max(VIEW_NARROW_MIN_K, Math.sqrt(aspect / WIDE_ASPECT)));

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
// the view's four sides and its depth, as planes over the gun's frame (reach): made once, not every frame
const _sides = [new Float64Array(4), new Float64Array(4), new Float64Array(4), new Float64Array(4)],
  _depth = new Float64Array(4),
  _fist = new Float64Array(4), // rightM, downM, aheadM and the view's scale s, for toPlane
  _turn = new Float64Array(9); // the holder's R = Ry·Rx by rows, for toPlane
// n·p for a plane n of the camera's frame, at a point q of the holder's: n·(fist) + s·(Rᵀn)·q, into out for lowest
function toPlane(out: Float64Array, nx: number, ny: number, nz: number): Float64Array {
  const rightM = _fist[0],
    downM = _fist[1],
    aheadM = _fist[2],
    s = _fist[3],
    r = _turn;
  out[0] = nx * rightM - ny * downM - nz * aheadM;
  out[1] = s * (nx * r[0] + ny * r[3] + nz * r[6]);
  out[2] = s * (nx * r[1] + ny * r[4] + nz * r[7]);
  out[3] = s * (nx * r[2] + ny * r[5] + nz * r[8]);
  return out;
}
// how far `at` is from the farther of min and max
const farther = (at: number, min: number, max: number) => Math.max(at - min, max - at);
// the least of a0 + ax·x + ay·y + az·z over `box`: at the corner each term is least at
const lowest = (box: THREE.Box3, a0: number, ax: number, ay: number, az: number) =>
  a0 +
  Math.min(ax * box.min.x, ax * box.max.x) +
  Math.min(ay * box.min.y, ay * box.max.y) +
  Math.min(az * box.min.z, az * box.max.z);

// 0..1, eased at both ends
const eased = (k: number) => {
  const a = Math.min(1, Math.max(0, k));
  return a * a * (3 - 2 * a);
};

export class GunView {
  private readonly holder = new THREE.Group();
  private shown: THREE.Object3D | null = null;
  private weapon: WeaponId | null = null;
  private stale = false; // the gun in hand was built anew since it was shown (refresh)
  private muzzleM: readonly [number, number, number] | null = null; // the shown gun's muzzle in its model's frame
  // the shown gun in boxes along its barrel and up it, in the holder's frame (m at scale 1): empty ones are left out
  private readonly slices = Array.from({ length: SLICES_LONG * SLICES_HIGH }, () => new THREE.Box3());
  private k = 1; // the scale about your eye that keeps the gun out of the walls (viewFitK)
  private viewScale = VIEW_SCALE; // the gun's scale before the fit, smaller on a narrow screen (narrowK)
  // the shown gun's sight in the holder's frame (m at scale 1): the barrel's x and the gun's top. Null for a gun not
  // brought to the middle as you aim: the minigun, fired from the hip, and anything thrown
  private sight: { x: number; y: number } | null = null;
  private nearM = Infinity; // what reach last found
  private farM = 0;
  // where pose last put the gun, in the camera's frame at k = 1 (m), and its tip down (rad)
  private rightM = 0;
  private downM = 0;
  private aheadM = 0;
  private tipRad = 0;
  private yawRad = 0;
  // the scale before the fit from the hip and fully aimed (fitScale), for the view they were fitted to: NaN to fit again
  private hipScale = VIEW_SCALE;
  private aimScale = VIEW_SCALE;
  // the kick the shown gun is also fitted at: the most it builds to with the trigger held (steadyKickOf), so firing
  // doesn't push it past the walls. Read as the gun is shown (or refreshed), from the row it fires from (rowOf): a kick
  // tuned in the console fits it at the next gun
  private fitKickRad = 0;
  private fitAspect = Number.NaN;
  private fitFov = Number.NaN;
  private fitNear = Number.NaN;

  constructor(
    scene: THREE.Scene,
    private readonly lookOf: (weapon: WeaponId) => ViewLook | null,
    // the row `weapon` fires from: your own build of it once the gun bench has fitted one, whose kick it is fitted at;
    // undefined for its row in WEAPONS
    private readonly rowOf: (weapon: WeaponId) => Weapon | undefined = () => undefined,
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
    if (weapon !== this.weapon || this.stale) this.show(weapon);
    this.holder.visible = on && this.shown !== null;
    if (!this.holder.visible) return;
    if (camera.aspect !== this.fitAspect || camera.fov !== this.fitFov || camera.near !== this.fitNear) {
      // still and at its steadiest kick, each as the gun then stands: a fit for one doesn't hold for the other
      this.hipScale = this.fitStillAndKicked(camera, 0);
      this.aimScale = this.fitStillAndKicked(camera, 1);
      this.fitAspect = camera.aspect;
      this.fitFov = camera.fov;
      this.fitNear = camera.near;
    }
    // blended over the aim, so the gun grows or shrinks smoothly as it slides, and the kick never changes it: the fit
    // about your eye below keeps a kicked gun out of the near plane without changing the picture
    const s = this.hipScale + (this.aimScale - this.hipScale) * eased(aimK);
    this.pose(camera, s, aimK, kickRad);
    this.viewScale = s;
    this.k = viewFitK(this.nearM, this.farM, camera.near);
    _v.set(this.rightM, -this.downM, -this.aheadM).multiplyScalar(this.k).applyQuaternion(camera.quaternion);
    this.holder.position.copy(camera.position).add(_v);
    this.holder.scale.setScalar(this.scale);
    this.holder.quaternion.copy(camera.quaternion);
    this.holder.rotateY(this.yawRad);
    this.holder.rotateX(this.tipRad);
  }

  // The gun's scale before the fit at `aimK`, still, at its steadiest kick and at steps between, each as the gun then
  // stands: the smaller of the fits still and kicked, shrunk on until it holds at every step. When no try holds, that
  // first scale, as a gun shrunk that far that still fails would only be drawn small for nothing
  private fitStillAndKicked(camera: THREE.PerspectiveCamera, aimK: number): number {
    const first = Math.min(this.fitScale(camera, aimK, 0), this.fitScale(camera, aimK, this.fitKickRad));
    for (let i = 0, s = first; i <= FIT_SHRINK_TRIES; i++, s *= FIT_SHRINK_K)
      if (this.fitsEveryKick(camera, s, aimK)) return s;
    return first;
  }

  private fitsEveryKick(camera: THREE.PerspectiveCamera, s: number, aimK: number): boolean {
    for (let step = 0; step <= FIT_KICK_STEPS; step++)
      if (!this.fits(camera, s, aimK, (this.fitKickRad * step) / FIT_KICK_STEPS)) return false;
    return true;
  }

  // whether the gun at scale `s`, `aimK` of the way to the aim and kicked by `kickRad`, is fitted by viewFitK both out
  // of the walls and past the near plane: its back far enough for its far end, and at least the near plane's margin away
  private fits(camera: THREE.PerspectiveCamera, s: number, aimK: number, kickRad: number): boolean {
    this.pose(camera, s, aimK, kickRad);
    const { nearM, farM } = this;
    return nearM === Infinity || nearM >= camera.near * VIEW_NEAR_K * Math.max(1, farM / VIEW_FAR_MAX_M);
  }

  // The gun's scale before the fit at `aimK`, kicked by `kickRad`: smaller on a narrow screen (narrowK), and for a gun too long
  // for the room between the near plane and the walls drawn smaller about its fist, by as much as brings its seen back
  // and its far end within reach of both
  private fitScale(camera: THREE.PerspectiveCamera, aimK: number, kickRad: number): number {
    const nearestM = camera.near * VIEW_NEAR_K,
      roomK = nearestM / VIEW_FAR_MAX_M; // the least near over far that the fit can keep
    let s = VIEW_SCALE * narrowK(camera.aspect);
    for (let pass = 0; pass < 3; pass++) {
      this.pose(camera, s, aimK, kickRad);
      const { nearM, farM, aheadM } = this;
      // both hold when the back is far enough for the far end, and at least the near plane's margin away
      if (pass > 1 || nearM === Infinity || nearM >= nearestM * Math.max(1, farM / VIEW_FAR_MAX_M)) break;
      // the fist stays aheadM deep: its back comes to aheadM − f·(aheadM − nearM), its far end to about aheadM +
      // f·(farM − aheadM), and their ratio is roomK at this f
      const r = roomK * 1.02, // aimed a little inside, as the far end's estimate is rough
        f = (aheadM * (1 - r)) / (aheadM - nearM + r * (farM - aheadM));
      s *= Math.min(1, Math.max(0.5, f));
    }
    return s;
  }

  // Where the gun stands at scale `s`, `aimK` of the way to the aim and kicked by `kickRad`, into rightM, downM, aheadM
  // and tipRad, and how near and far it then reaches (reach). To the middle as you aim, eased at both ends: the sight's
  // x under the crosshair, its top just below it. Scaled about the eye by the fit, it stays there on the screen
  private pose(camera: THREE.PerspectiveCamera, s: number, aimK: number, kickRad: number) {
    const sight = this.sight,
      toMiddle = sight ? eased(aimK) : 0,
      place = viewPlaceOf(this.weapon, aimK, _place),
      tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)),
      halfHighM = VIEW_AHEAD_M * tanHalf,
      hipDownM = place.downK * halfHighM,
      hipRightM = place.rightK * halfHighM * camera.aspect,
      sightDownM = s * (sight?.y ?? 0) + SIGHT_BELOW_K * halfHighM;
    this.downM = hipDownM + (sightDownM - hipDownM) * toMiddle;
    this.rightM = hipRightM + (-s * (sight?.x ?? 0) - hipRightM) * toMiddle;
    this.aheadM = VIEW_AHEAD_M - kickRad * KICK_BACK_M_PER_RAD * s;
    this.tipRad = Math.atan(this.downM / AIM_AT_M) + kickRad * KICK_TIP_K;
    this.yawRad = Math.atan(this.rightM / AIM_AT_M);
    const tanUp = tanHalf * VIEW_SEEN_K;
    this.reach(s, this.rightM, this.downM, this.aheadM, this.yawRad, this.tipRad, tanUp, tanUp * camera.aspect);
  }

  // How near the gun's seen part comes in depth along the view, and how far from your eye it reaches (m, at k = 1),
  // into nearM and farM. The holder turned by yawRad (rotateY), then tipped by tipRad (rotateX), a point q of its frame
  // is in the camera's at the fist (rightM, -downM, -aheadM) + s·R·q (s the view's scale, R = Ry·Rx): a view's side and
  // the depth along it are each linear in q, so over one of the gun's boxes least at a corner (lowest)
  private reach(
    s: number,
    rightM: number,
    downM: number,
    aheadM: number,
    yawRad: number,
    tipRad: number,
    tanUp: number,
    tanSide: number,
  ) {
    // the holder turned by yawRad, then tipped by tipRad: R = Ry·Rx, its rows here as (xx, xy, xz) and so on
    const ca = Math.cos(yawRad),
      sa = Math.sin(yawRad),
      ct = Math.cos(tipRad),
      st = Math.sin(tipRad),
      xx = ca,
      xy = sa * st,
      xz = sa * ct,
      yy = ct,
      yz = -st,
      zx = -sa,
      zy = ca * st,
      zz = ca * ct,
      // your eye in the holder's frame (Rᵀ of the eye from the fist), for how far the gun reaches
      eyeX = (-rightM * xx + aheadM * zx) / s,
      eyeY = (-rightM * xy + downM * yy + aheadM * zy) / s,
      eyeZ = (-rightM * xz + downM * yz + aheadM * zz) / s;
    _fist[0] = rightM;
    _fist[1] = downM;
    _fist[2] = aheadM;
    _fist[3] = s;
    const r = _turn;
    r[0] = xx;
    r[1] = xy;
    r[2] = xz;
    r[3] = 0;
    r[4] = yy;
    r[5] = yz;
    r[6] = zx;
    r[7] = zy;
    r[8] = zz;
    const depth = toPlane(_depth, 0, 0, -1);
    toPlane(_sides[0], 1, 0, tanSide);
    toPlane(_sides[1], -1, 0, tanSide);
    toPlane(_sides[2], 0, 1, tanUp);
    toPlane(_sides[3], 0, -1, tanUp);
    let nearM = Infinity,
      farM = 0;
    for (const box of this.slices) {
      const { min, max } = box;
      if (min.x > max.x) continue; // empty
      // the near plane cuts by depth, but a cut shows only on the screen: a box wholly outside one of the view's four
      // sides (x or y beyond depth·tan) is cut out of sight, as the stock of a long gun below the view is. Those sides
      // go through your eye, so scaling the gun about it never brings a box into the view or out of it
      let isSeen = true;
      for (const p of _sides) isSeen &&= lowest(box, p[0], p[1], p[2], p[3]) <= 0;
      if (isSeen) nearM = Math.min(nearM, lowest(box, depth[0], depth[1], depth[2], depth[3]));
      farM = Math.max(
        farM,
        Math.hypot(farther(eyeX, min.x, max.x), farther(eyeY, min.y, max.y), farther(eyeZ, min.z, max.z)),
      );
    }
    this.nearM = nearM;
    this.farM = farM * s;
  }

  /** The gun in your hand was built anew (the gun bench): its look is asked for again on the next frame. */
  refresh() {
    this.stale = true;
  }

  // puts `weapon`'s model in the holder, and measures it there for viewFitK: on a change of weapon, or after refresh
  private show(weapon: WeaponId | null) {
    this.stale = false;
    this.shown?.removeFromParent();
    const look = weapon ? this.lookOf(weapon) : null;
    this.shown = look?.model ?? null;
    this.muzzleM = look?.muzzleM ?? null;
    this.weapon = weapon;
    this.sight = null;
    this.fitAspect = Number.NaN; // the new gun is fitted on its first frame
    const held = weapon ? (this.rowOf(weapon) ?? WEAPONS.find(w => w.id === weapon)) : undefined; // the fitted row: a build can kick harder than its gun
    this.fitKickRad = held ? steadyKickOf(held) : 0;
    const shown = this.shown;
    if (!shown || !weapon) return;
    shown.quaternion.copy(TO_VIEW);
    shown.renderOrder = VIEW_ORDER; // this view's own models (main.ts), so the hand's keep theirs
    // measured on its own, before it goes in the holder: its frame is then the holder's
    shown.removeFromParent();
    shown.updateMatrixWorld(true);
    const whole = this.measure(shown);
    if (!VIEW_BY_WEAPON[weapon] && !held?.thrown) {
      const muzzle = this.muzzleM,
        x = muzzle ? shown.localToWorld(_v.set(muzzle[0], muzzle[1], muzzle[2])).x : (whole.min.x + whole.max.x) / 2;
      this.sight = { x, y: whole.max.y };
    }
    this.holder.add(shown);
  }

  // cuts `shown` into boxes along its barrel (z) and up it (y), each round its own vertices; gives the box round it all
  private measure(shown: THREE.Object3D): THREE.Box3 {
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
    return whole;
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
    _v.set(0, -1, 0).transformDirection(this.shown.matrixWorld); // the barrel's way: down its model's −y, as the holder turns and tips it
    out.x += _v.x * aheadM;
    out.y += _v.y * aheadM;
    out.z += _v.z * aheadM;
    return true;
  }
}
