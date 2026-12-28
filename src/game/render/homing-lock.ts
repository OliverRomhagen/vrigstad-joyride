// The homing lock (#2390): four corner brackets round what a homing shot fired now would lock onto (sim/homing.ts), so a
// player sees the target before the shot curves to it: the Guldärtpuffran's peas, and an RC helicopter's homing missiles.
// One sprite in the scene over everything, a sight and not a thing in the world: it faces the view, and never shrinks
// below MIN_PX however far off the target stands. The brackets are the cue, not their colour.
import * as THREE from 'three';

/** What the lock is on this frame: the point the shot aims at (m), how high that is over its feet (m), and what it is. */
export interface LockTarget {
  x: number;
  y: number;
  z: number;
  /** how high over the target's feet the shot aims (m): the middle of its body, which sets the brackets' size */
  upM: number;
  /** a car, wider than it is tall: its brackets are wider than a person's */
  isCar: boolean;
  /** the target's own object, followed as it moves: a new one is a new lock, and the brackets close in again */
  target: object | null;
}

/** the brackets' size, as a share of twice the aim's height over the feet: a little more than the body they frame */
const SIZE_PER_UP = 1.2;
/** a car's brackets (m): round a car seen from the side, not only its height */
const CAR_SIZE_M = 4.2;
/** the fewest CSS pixels across the brackets are drawn, so a target 100 m off still shows its lock */
const MIN_PX = 34;
/** how see-through they are: subtle first, a mark and not a sign */
const OPACITY = 0.85;
/** a new lock: the brackets close in from this much wider over LOCK_IN_S (s); a lost one fades over LOCK_OUT_S, quicker */
const LOCK_GROW = 0.6,
  LOCK_IN_S = 0.16,
  LOCK_OUT_S = 0.08;

/** the corner brackets on a canvas: a dark edge under a warm gold line, so they read on the sky and on the grass */
function bracketsTexture() {
  const S = 128,
    ARM = 34, // each bracket's arms (px)
    IN = 10; // how far in from the edge (px), for the dark edge's width
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d')!;
  const corners = () => {
    g.beginPath();
    for (const [cx, cy, sx, sy] of [
      [IN, IN, 1, 1],
      [S - IN, IN, -1, 1],
      [IN, S - IN, 1, -1],
      [S - IN, S - IN, -1, -1],
    ]) {
      g.moveTo(cx + sx * ARM, cy);
      g.lineTo(cx, cy);
      g.lineTo(cx, cy + sy * ARM);
    }
    g.stroke();
  };
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(20, 18, 16, .55)';
  g.lineWidth = 12;
  corners();
  g.strokeStyle = '#ffd95a';
  g.lineWidth = 6;
  corners();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; // painted in sRGB, or it shows paler than painted
  return t;
}

const _inView = new THREE.Vector3();

/** The brackets round the homing lock. */
export class HomingLock {
  private readonly sprite: THREE.Sprite;
  private readonly material: THREE.SpriteMaterial;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly heightPx: () => number;
  private readonly calm: () => boolean;
  private target: object | null = null; // what the lock was on last frame
  private lockedS = 0; // s since the lock came onto its target
  private shownK = 0; // how far the brackets are shown, 0 to 1: up as they lock, down as they fade

  /**
   * In `scene`, as seen by `camera` on a view `heightPx` CSS pixels tall; `calm` is true when the player asked for less
   * motion, and the brackets then show and go without closing in.
   */
  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, heightPx: () => number, calm: () => boolean) {
    this.camera = camera;
    this.heightPx = heightPx;
    this.calm = calm;
    // unlit and over everything, as the RC aim's cross is; no fog, which would fade it far off, and no tone mapping
    this.material = new THREE.SpriteMaterial({
      map: bracketsTexture(),
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    this.sprite = new THREE.Sprite(this.material);
    this.sprite.renderOrder = 10;
    this.sprite.visible = false;
    scene.add(this.sprite);
  }

  /** Puts the brackets round `lock`, or fades them out where they were when it is null, `dt` s after the last frame. */
  update(lock: Readonly<LockTarget> | null, dt: number) {
    const s = this.sprite,
      calm = this.calm();
    if (lock && lock.target !== this.target) this.lockedS = 0; // onto a new target: it closes in again
    this.target = lock?.target ?? null;
    if (lock) {
      this.lockedS += dt;
      this.shownK = calm ? 1 : Math.min(1, this.shownK + dt / LOCK_IN_S);
      s.position.set(lock.x, lock.y, lock.z);
    } else this.shownK = calm ? 0 : Math.max(0, this.shownK - dt / LOCK_OUT_S);
    s.visible = this.shownK > 0;
    this.material.opacity = OPACITY * this.shownK;
    if (!lock) return; // fading where it was, at the size it had
    // what one pixel of the view's height is, in m, at the brackets' depth along the view
    const { camera } = this,
      tall = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / camera.zoom,
      depth = -_inView.copy(s.position).applyMatrix4(camera.matrixWorldInverse).z;
    if (depth <= 0) {
      s.visible = false; // behind the camera
      return;
    }
    const sizeM = lock.isCar ? CAR_SIZE_M : 2 * SIZE_PER_UP * lock.upM,
      minM = (MIN_PX * depth * tall) / Math.max(1, this.heightPx()),
      // they close in from LOCK_GROW wider as a lock starts, eased out
      k = calm ? 1 : Math.min(1, this.lockedS / LOCK_IN_S),
      grow = 1 + LOCK_GROW * (1 - k) * (1 - k);
    s.scale.setScalar(Math.max(sizeM, minM) * grow);
  }
}
