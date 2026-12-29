// What the witnesses show (?lab=witnesses, #34): over the nearest two people on the phone to the police, a ring that
// fills as their call goes through, the sign to reach them before it does. A caller off screen or behind you has their
// ring pinned at the edge of the view, pointing at them, and a screen reader is told as each call begins, and from
// where. DOM over the canvas, written only when what it shows changes; the styles are in the game's page
// (#witness-rings, .witness-ring).
import * as THREE from 'three';
import type { Npc } from './pedestrians';
import { WitnessMode } from './sim/witness-modes';
import { ringFill } from './sim/witnesses';
import type { WitnessLab } from './witness-lab';

/** only the nearest this many callers show their ring, so a crowd at Torget doesn't fill the screen */
const RINGS_MAX = 2;
/** the ring floats this high above a caller's ground (m): over a person's head, scaled with them */
const RING_ABOVE_M = 2.3;
/** the fill moves in steps of this share, so the DOM is written only when a step is crossed */
const FILL_STEP = 0.04;
/** a pinned ring stays this far inside the HUD's own padding, which takes a notch in (px) … */
const BAND_SIDE_PX = 8;
/** … below this share of the view's height, under the minimap and the stars … */
const BAND_TOP_SHARE = 0.26;
/** … and this far up from its bottom (px): over the E prompt, the joystick and the pad on a touch screen (the prompt
 * reaches about 238 px up), over the prompt and the speed on a desktop … */
const BAND_BOTTOM_TOUCH_PX = 250;
const BAND_BOTTOM_PX = 90;
/** … but never more than this share of the height, so a phone on its side keeps a band */
const BAND_BOTTOM_MAX_SHARE = 0.45;
/** a band shorter than this (px), a phone on its side, would pass the minimap: it starts right of it instead */
const BAND_SHORT_PX = 160;
/** a ring stays this far right of the minimap's edge, where it has to (px) */
const MINIMAP_GAP_PX = 12;
/** a call that begins this soon (s) after one was said is said with it, once the time is up: a crowd that saw one
 * theft starts calling in one step, and every line would cut off the one before */
const SAY_GAP_S = 3;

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

/** What the HUD takes at the view's sides (px): its padding, a notch included, and how far right the minimap reaches. */
export interface HudEdges {
  padLeft: number;
  padRight: number;
  minimapRight: number;
}

/** The view's band for a stage `w` × `h` (px), on a touch screen or not, clear of the HUD's `edges`. */
export function ringBand(w: number, h: number, touch: boolean, edges: Readonly<HudEdges>, out: RingBand): RingBand {
  out.left = edges.padLeft + BAND_SIDE_PX;
  out.right = Math.max(out.left, w - edges.padRight - BAND_SIDE_PX);
  out.top = h * BAND_TOP_SHARE;
  out.bottom = Math.max(
    out.top,
    h - Math.min(touch ? BAND_BOTTOM_TOUCH_PX : BAND_BOTTOM_PX, h * BAND_BOTTOM_MAX_SHARE),
  );
  if (out.bottom - out.top < BAND_SHORT_PX)
    out.left = Math.min(out.right, Math.max(out.left, edges.minimapRight + MINIMAP_GAP_PX));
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
 * Where the ring of a caller at (`vx`, `vy`, `vz`) in the camera's view space (m: x right, y up, the view looking along
 * −z) goes on a `w` × `h` stage, for a projection that scales x by `px` and y by `py` (its matrix's elements 0 and 5):
 * over their head while that is inside `band`; else pinned where the line from the band's middle towards them meets
 * its edge, so it slides out to the edge as they leave the view rather than jumping.
 *
 * Behind the camera (`vz` over 0) a projection comes out mirrored, so the direction is taken from the view-space point
 * instead, and lowered by how far behind they are: not at all beside you, where it meets the direction from in front,
 * so the ring doesn't jump as they pass, and to the bottom straight behind, whether the eye is above their ring (a
 * third-person camera) or below it (first person, the cockpit). On the level, a caller at some angle behind the side
 * is pinned at that angle below straight across.
 */
export function placeRing(
  vx: number,
  vy: number,
  vz: number,
  px: number,
  py: number,
  w: number,
  h: number,
  band: RingBand,
  out: RingSpot,
) {
  const ox = (band.left + band.right) / 2,
    oy = (band.top + band.bottom) / 2;
  let dx: number, dy: number;
  if (vz < 0) {
    const sx = ((px * vx) / -vz + 1) * (w / 2),
      sy = (1 - (py * vy) / -vz) * (h / 2);
    if (sx >= band.left && sx <= band.right && sy >= band.top && sy <= band.bottom) {
      out.x = sx;
      out.y = sy;
      out.pinned = false;
      return out;
    }
    dx = sx - ox;
    dy = sy - oy;
  } else {
    const r = Math.hypot(vx, vz),
      back = r === 0 ? 1 : vz / r; // 0 beside you, 1 straight behind
    // what the point from in front comes to as it reaches your side (vz → 0), the screen's y pointing down, then lowered
    dx = (px * vx * w) / 2;
    dy = (((1 - back) * -py * vy + back * py * r) * h) / 2;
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

/** How many of `callers` are still on the phone to the police: a call may have been stopped or got through since. */
export function stillCalling(callers: readonly Pick<Npc, 'witness'>[]): number {
  let n = 0;
  for (const c of callers) if (c.witness?.mode === WitnessMode.CALLING) n++;
  return n;
}

const _at = new THREE.Vector3(),
  _facing = new THREE.Vector3(),
  _band: RingBand = { left: 0, right: 0, top: 0, bottom: 0 },
  _edges: HudEdges = { padLeft: 0, padRight: 0, minimapRight: 0 },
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
  /** where it was last put (px, whole): its transform is written only when that moves */
  x: number;
  y: number;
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
  private w = 0;
  private h = 0;
  /** when a call was last said (ms, the page's clock), and who began calling since, to be said once still calling */
  private saidAtMs = Number.NEGATIVE_INFINITY;
  private readonly unsaid: Npc[] = [];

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
      this.rings.push({
        el,
        shown: false,
        x: Number.NaN,
        y: Number.NaN,
        pinned: false,
        angleDeg: Number.NaN,
        fill: -1,
      });
    }
    this.measure();
    const win = doc.defaultView;
    if (win?.ResizeObserver) new win.ResizeObserver(this.measure).observe(g.stage);
    else win?.addEventListener('resize', this.measure);
  }

  private measure = () => {
    const stage = this.g.stage;
    this.w = stage.clientWidth;
    this.h = stage.clientHeight;
    // the HUD's padding takes the notch in (env(safe-area-inset-*)), which only CSS knows; the minimap shrinks on a
    // narrow view. Read here, as the stage resizes, never in a frame
    const ui = stage.querySelector<HTMLElement>('#ui'),
      mini = stage.querySelector<HTMLElement>('#mini'),
      style = ui && stage.ownerDocument.defaultView?.getComputedStyle(ui);
    _edges.padLeft = style ? Number.parseFloat(style.paddingLeft) || 0 : 0;
    _edges.padRight = style ? Number.parseFloat(style.paddingRight) || 0 : 0;
    _edges.minimapRight = _edges.padLeft + (mini?.offsetWidth ?? 0);
  };

  /**
   * `n` began calling the police: a screen reader hears it, and which way they are from you as the view faces. Within
   * `SAY_GAP_S` of the last line, it waits, and is said with any others as one line once the time is up.
   */
  calling(n: Npc) {
    if (performance.now() - this.saidAtMs < SAY_GAP_S * 1000) {
      if (!this.unsaid.includes(n)) this.unsaid.push(n);
      return;
    }
    const you = this.g.you();
    this.g.camera.getWorldDirection(_facing);
    const side = callerSide(n.x - you.x, n.z - you.z, _facing.x, _facing.z);
    this.saidAtMs = performance.now();
    this.g.say(`A witness is calling the police, ${side}. Reach them to stop the call.`);
  }

  /** You were put back somewhere safe: the calls waiting to be said were dropped with every witness's. */
  forget() {
    this.unsaid.length = 0;
  }

  /**
   * The calls begun while the last line was said, said as one line once its time is up: only those still calling then,
   * and nothing when none is.
   */
  private sayUnsaid() {
    if (this.unsaid.length === 0 || performance.now() - this.saidAtMs < SAY_GAP_S * 1000) return;
    const more = stillCalling(this.unsaid);
    this.unsaid.length = 0;
    if (more === 0) return;
    this.saidAtMs = performance.now();
    this.g.say(
      more === 1 ? 'Another witness is calling the police.' : `${more} more witnesses are calling the police.`,
    );
  }

  /** Once a frame, after the camera has moved. */
  update() {
    const { camera, groundAt, witnesses } = this.g,
      you = this.g.you(),
      callers = witnesses.nearestCallers(you.x, you.z, RINGS_MAX, this.callers),
      band = ringBand(this.w, this.h, this.g.touch, _edges, _band);
    this.sayUnsaid();
    for (let i = 0; i < RINGS_MAX; i++) {
      const ring = this.rings[i]!,
        n = callers[i],
        show = !!n?.witness;
      if (show !== ring.shown) {
        ring.shown = show;
        ring.el.classList.toggle('on', show);
      }
      if (!n?.witness) continue;
      _at.set(n.x, groundAt(n.x, n.z) + RING_ABOVE_M * n.scale, n.z).applyMatrix4(camera.matrixWorldInverse);
      const p = camera.projectionMatrix.elements,
        spot = placeRing(_at.x, _at.y, _at.z, p[0]!, p[5]!, this.w, this.h, band, _spot);
      const x = Math.round(spot.x),
        y = Math.round(spot.y);
      if (x !== ring.x || y !== ring.y) {
        ring.x = x;
        ring.y = y;
        ring.el.style.transform = `translate(${x}px, ${y}px)`;
      }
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
