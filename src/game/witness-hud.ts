// What the witnesses show (?lab=witnesses, #34): over the nearest two people on the phone to the police, a ring that
// fills as their call goes through, the sign to reach them before it does. A caller off screen or behind you has their
// ring pinned at the edge of the view, pointing at them, and a screen reader is told as each call begins, and from
// where. DOM over the canvas, written only when what it shows changes; the styles are in the game's page
// (#witness-rings, .witness-ring).
import * as THREE from 'three';
import type { Npc } from './pedestrians';
import { ringFill } from './sim/witnesses';
import type { WitnessLab } from './witness-lab';

/** only the nearest this many callers show their ring, so a crowd at Torget doesn't fill the screen */
const RINGS_MAX = 2;
/** the ring floats this high above a caller's ground (m): over a person's head, scaled with them */
const RING_ABOVE_M = 2.3;
/** the fill moves in steps of this share, so the DOM is written only when a step is crossed */
const FILL_STEP = 0.04;
/** a pinned ring stays this far in from the view's sides (px) … */
const BAND_SIDE_PX = 24;
/** … below this share of its height, under the minimap and the stars … */
const BAND_TOP_SHARE = 0.26;
/** … and this far up from its bottom (px): over the joystick, the pad and the E prompt on a touch screen, over the
 * prompt and the speed on a desktop */
const BAND_BOTTOM_TOUCH_PX = 220;
const BAND_BOTTOM_PX = 90;
/** a caller behind you this near the middle of the view, mirrored, is pinned straight down: behind reads as low */
const BEHIND_MIDDLE_NDC = 0.15;

// Lucide's phone (ISC), inline
const PHONE =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/></svg>';

/** Where a caller is from you, as the view faces: said to a screen reader as their call begins. */
export const CallerSide = {
  AHEAD: 'ahead',
  BEHIND: 'behind you',
  LEFT: 'to your left',
  RIGHT: 'to your right',
} as const;
export type CallerSide = (typeof CallerSide)[keyof typeof CallerSide];

/** Which side of you (`dx`, `dz` from you to them, m) someone is, for a view facing along (`fx`, `fz`). */
export function callerSide(dx: number, dz: number, fx: number, fz: number): CallerSide {
  const ahead = dx * fx + dz * fz,
    right = dx * -fz + dz * fx; // the view's right is its facing turned a quarter clockwise, seen from above
  if (Math.abs(ahead) >= Math.abs(right)) return ahead >= 0 ? CallerSide.AHEAD : CallerSide.BEHIND;
  return right >= 0 ? CallerSide.RIGHT : CallerSide.LEFT;
}

/** The part of the view a ring stays in (px), clear of the HUD's corners. */
export interface RingBand {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** The view's band for a stage `w` × `h` (px), on a touch screen or not. */
export function ringBand(w: number, h: number, touch: boolean, out: RingBand): RingBand {
  out.left = BAND_SIDE_PX;
  out.right = Math.max(out.left, w - BAND_SIDE_PX);
  out.top = h * BAND_TOP_SHARE;
  out.bottom = Math.max(out.top, h - (touch ? BAND_BOTTOM_TOUCH_PX : BAND_BOTTOM_PX));
  return out;
}

/** Where a ring goes on the stage (px), and whether it is pinned at the band's edge, pointing `angleDeg` at its caller. */
export interface RingSpot {
  x: number;
  y: number;
  pinned: boolean;
  /** 0 points right, 90 down */
  angleDeg: number;
}

/**
 * Where the ring of a caller projected to (`nx`, `ny`, `nz`) in normalised device coordinates goes, on a `w` × `h`
 * stage: over their head while that is inside `band`; else pinned where the line from the band's middle towards them
 * meets its edge, so it slides out to the edge as they leave the view rather than jumping. Behind the camera (`nz` over
 * 1) the projection comes out mirrored, so it is turned back, and a caller straight behind is pinned at the bottom.
 */
export function placeRing(nx: number, ny: number, nz: number, w: number, h: number, band: RingBand, out: RingSpot) {
  const behind = nz > 1,
    sx = ((nx + 1) / 2) * w,
    sy = ((1 - ny) / 2) * h;
  if (!behind && sx >= band.left && sx <= band.right && sy >= band.top && sy <= band.bottom) {
    out.x = sx;
    out.y = sy;
    out.pinned = false;
    return out;
  }
  const ox = (band.left + band.right) / 2,
    oy = (band.top + band.bottom) / 2;
  let dx = sx - ox,
    dy = sy - oy;
  if (behind) {
    const middle = Math.abs(nx) < BEHIND_MIDDLE_NDC && Math.abs(ny) < BEHIND_MIDDLE_NDC;
    dx = middle ? 0 : (-nx * w) / 2;
    dy = middle ? 1 : (ny * h) / 2;
  }
  const halfW = (band.right - band.left) / 2,
    halfH = (band.bottom - band.top) / 2,
    t = Math.min(dx === 0 ? Infinity : halfW / Math.abs(dx), dy === 0 ? Infinity : halfH / Math.abs(dy));
  out.x = ox + dx * t;
  out.y = oy + dy * t;
  out.pinned = true;
  out.angleDeg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
  return out;
}

const _at = new THREE.Vector3(),
  _facing = new THREE.Vector3(),
  _band: RingBand = { left: 0, right: 0, top: 0, bottom: 0 },
  _spot: RingSpot = { x: 0, y: 0, pinned: false, angleDeg: 0 };

export interface WitnessHudDeps {
  witnesses: Pick<WitnessLab, 'nearestCallers'>;
  camera: THREE.Camera;
  /** the stage the canvas fills: the rings are laid over it */
  stage: HTMLElement;
  groundAt(x: number, z: number): number;
  /** where you are: the nearest callers to you show */
  you(): { x: number; z: number };
  /** a touch screen, whose pad and joystick take the bottom of the view */
  touch: boolean;
  /** says a line to a screen reader, without showing it (Hud.say) */
  say(line: string): void;
}

interface Ring {
  el: HTMLElement;
  shown: boolean;
  pinned: boolean;
  angleDeg: number;
  fill: number;
}

export class WitnessHud {
  private readonly g: WitnessHudDeps;
  private readonly layer: HTMLElement;
  private readonly rings: Ring[] = [];
  private readonly callers: Npc[] = [];
  /** the stage's size (px), read when it resizes rather than every frame, which would force a layout */
  private w: number;
  private h: number;

  constructor(g: WitnessHudDeps) {
    this.g = g;
    const doc = g.stage.ownerDocument;
    this.layer = doc.createElement('div');
    this.layer.id = 'witness-rings';
    this.layer.setAttribute('aria-hidden', 'true'); // a call is said as it begins (`calling`), and its star's toast
    g.stage.querySelector('#ui')?.before(this.layer);
    for (let i = 0; i < RINGS_MAX; i++) {
      const el = doc.createElement('div');
      el.className = 'witness-ring';
      el.innerHTML = PHONE + '<span class="witness-pointer"></span>';
      this.layer.append(el);
      this.rings.push({ el, shown: false, pinned: false, angleDeg: Number.NaN, fill: -1 });
    }
    this.w = g.stage.clientWidth;
    this.h = g.stage.clientHeight;
    const win = doc.defaultView;
    if (win?.ResizeObserver) new win.ResizeObserver(this.measure).observe(g.stage);
    else win?.addEventListener('resize', this.measure);
  }

  private measure = () => {
    this.w = this.g.stage.clientWidth;
    this.h = this.g.stage.clientHeight;
  };

  /** `n` began calling the police: a screen reader hears it, and which way they are from you as the view faces. */
  calling(n: Npc) {
    const you = this.g.you();
    this.g.camera.getWorldDirection(_facing);
    const side = callerSide(n.x - you.x, n.z - you.z, _facing.x, _facing.z);
    this.g.say(`A witness is calling the police, ${side}. Reach them to stop the call.`);
  }

  /** Once a frame, after the camera has moved. */
  update() {
    const { camera, groundAt, witnesses } = this.g,
      you = this.g.you(),
      callers = witnesses.nearestCallers(you.x, you.z, RINGS_MAX, this.callers),
      band = ringBand(this.w, this.h, this.g.touch, _band);
    for (let i = 0; i < RINGS_MAX; i++) {
      const ring = this.rings[i]!,
        n = callers[i],
        show = !!n?.witness;
      if (show !== ring.shown) {
        ring.shown = show;
        ring.el.classList.toggle('on', show);
      }
      if (!n?.witness) continue;
      _at.set(n.x, groundAt(n.x, n.z) + RING_ABOVE_M * n.scale, n.z).project(camera);
      const spot = placeRing(_at.x, _at.y, _at.z, this.w, this.h, band, _spot);
      ring.el.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
      if (spot.pinned !== ring.pinned) {
        ring.pinned = spot.pinned;
        ring.el.classList.toggle('edge', spot.pinned);
      }
      if (spot.pinned && spot.angleDeg !== ring.angleDeg) {
        ring.angleDeg = spot.angleDeg;
        ring.el.style.setProperty('--angle', `${spot.angleDeg}deg`);
      }
      const fill = Math.round(ringFill(n.witness) / FILL_STEP) * FILL_STEP;
      if (fill !== ring.fill) {
        ring.fill = fill;
        ring.el.style.setProperty('--fill', `${Math.round(fill * 100)}%`);
      }
    }
  }
}
