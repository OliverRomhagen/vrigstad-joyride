// Speech bubbles (#213): what is being said (sim/speech.ts), over the heads of whoever says it, nearest first. DOM over
// the canvas, as the witness rings are: a few bubbles made once and reused, moved each frame, and written only when the
// line they show changes. A screen reader hears each line as it is said (Speech's `said`), so the bubbles are hidden
// from it. The styles are in the game's page (#speech-bubbles, .speech-bubble).
import * as THREE from 'three';
import { quoted } from './dialogue/lines';
import type { Saying, Speaker, Speech } from './sim/speech';

/** at most this many bubbles show at once, the nearest to the camera, so a busy Torget doesn't fill the screen */
const BUBBLES_MAX = 3;
/** a window this narrow or this low (px) is a phone's: larger text there shows fewer bubbles, so they don't cover it */
const SMALL_W_PX = 480;
const SMALL_H_PX = 420;
/** a speaker farther than this from the camera shows no bubble (m): too small to read, and seldom the one you talk to */
const BUBBLE_FAR_M = 35;
/** the bubble's tail points at this height over the speaker's ground (m): over a person's head, scaled with them */
const BUBBLE_ABOVE_M = 2.1;
/** the bubble starts to fade this long before its line is over (s) */
const FADE_S = 0.25;
/** a bubble on screen keeps its place unless a newcomer is this much nearer (m), so two speakers at about the same
 * distance don't swap in and out as you walk */
const KEEP_M = 2;
/** a bubble on screen stays while its speaker is this far past the screen's edge (in the camera's -1 to 1 units) */
const KEEP_EDGE = 1.1;
/** room kept between a bubble and the window's edge (px) */
const EDGE_PX = 8;
/** the tail's tip is this far under the bubble (px), as `.speech-bubble::after` draws it */
const TAIL_PX = 10;
/** the tail stays this far in from the bubble's sides (px), clear of its rounded corners */
const TAIL_IN_PX = 14;

/** Where a speaker stands, if they are still there to be drawn. */
export interface SpeakerSpot {
  readonly x: number;
  readonly z: number;
  /** their size, 1 for a standard person */
  readonly scale: number;
}

export interface SpeechBubblesDeps {
  speech: Pick<Speech, 'now'>;
  camera: THREE.Camera;
  /** the stage the canvas fills: the bubbles are laid over it */
  stage: HTMLElement;
  groundAt(x: number, z: number): number;
  /** where a speaker is now, or null when they are gone */
  find(speaker: Speaker): SpeakerSpot | null;
  /** the Text size setting (× the bubble's own size, 1 to 2): fewer bubbles fit on a phone as it grows */
  textScale?(): number;
}

interface Bubble {
  el: HTMLElement;
  /** the saying it shows, or null while hidden */
  showing: Saying | null;
  /** the last saying it showed: one that comes back to it doesn't spring in again */
  last: Saying | null;
  fading: boolean;
  /** its size (px), measured when it is given a line or the stage resizes, never per frame */
  w: number;
  h: number;
  /** what was last written (whole px, and its stacking), so a still frame writes nothing */
  x: number;
  y: number;
  tail: number;
  z: number;
}

const _at = new THREE.Vector3();
const _cam = new THREE.Vector3();

export class SpeechBubbles {
  private readonly g: SpeechBubblesDeps;
  private readonly bubbles: Bubble[] = [];
  /** this frame's sayings to show and where, nearest first: reused, so a frame allocates nothing */
  private readonly picked: { s: Saying; x: number; y: number; d: number }[] = [];
  /** the stage's size (px), read when it resizes rather than every frame, which would force a layout */
  private w: number;
  private h: number;
  /** how many bubbles may show now: fewer on a phone with larger text */
  private shownMax = BUBBLES_MAX;

  constructor(g: SpeechBubblesDeps) {
    this.g = g;
    const doc = g.stage.ownerDocument,
      layer = doc.createElement('div');
    layer.id = 'speech-bubbles';
    layer.setAttribute('aria-hidden', 'true'); // read out as it is said, once
    g.stage.querySelector('#ui')?.before(layer);
    for (let i = 0; i < BUBBLES_MAX; i++) {
      const el = doc.createElement('p');
      el.className = 'speech-bubble';
      el.lang = 'sv';
      layer.append(el);
      this.bubbles.push({
        el,
        showing: null,
        last: null,
        fading: false,
        w: 0,
        h: 0,
        x: Number.NaN,
        y: Number.NaN,
        tail: Number.NaN,
        z: -1,
      });
      this.picked.push({ s: null as unknown as Saying, x: 0, y: 0, d: 0 }); // filled before it is read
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
    this.remeasure();
  };

  /** The text's size has changed, or the window's: each bubble shown is measured again, as its place depends on it. */
  remeasure() {
    for (const b of this.bubbles) {
      if (b.showing) this.size(b);
      else b.last = null; // hidden, it is measured again when it shows, rather than come back at its old size
    }
    const scale = this.g.textScale?.() ?? 1;
    // on a phone, 3 up to 125 %, 2 at 150 %, then only the nearest; a phone held sideways gets 1 from 150 %
    this.shownMax =
      this.h <= SMALL_H_PX && scale >= 1.5
        ? 1
        : this.w > SMALL_W_PX || scale <= 1.25
          ? BUBBLES_MAX
          : scale <= 1.5
            ? 2
            : 1;
  }

  /** Once a frame, after the camera has moved (the loop's overlay updates). */
  update() {
    const { camera, speech, groundAt, find } = this.g,
      picked = this.picked,
      max = this.shownMax;
    if (!speech.now.length && !this.anyShown()) return;
    camera.getWorldPosition(_cam);
    let n = 0;
    for (const s of speech.now) {
      const at = find(s.speaker);
      if (!at) continue;
      _at.set(at.x, groundAt(at.x, at.z) + BUBBLE_ABOVE_M * at.scale, at.z);
      const shown = this.bubbleOf(s) !== null;
      // one already on screen is ranked a little nearer and kept a little past the edge, so it doesn't flicker
      const d = _at.distanceTo(_cam) - (shown ? KEEP_M : 0),
        edge = shown ? KEEP_EDGE : 1;
      if (d > BUBBLE_FAR_M) continue;
      _at.project(camera);
      if (_at.z >= 1 || Math.abs(_at.x) > edge || Math.abs(_at.y) > edge) continue; // behind the camera or off the screen
      // keep the nearest `max`, in order: an insertion into a list this short
      let i = Math.min(n, max - 1);
      if (n === max && d >= picked[i]!.d) continue;
      while (i > 0 && picked[i - 1]!.d > d) {
        const from = picked[i - 1]!,
          to = picked[i]!;
        to.s = from.s;
        to.x = from.x;
        to.y = from.y;
        to.d = from.d;
        i--;
      }
      const p = picked[i]!;
      p.s = s;
      p.x = ((_at.x + 1) / 2) * this.w;
      p.y = ((1 - _at.y) / 2) * this.h;
      p.d = d;
      if (n < max) n++;
    }
    // a bubble keeps the saying it shows while it is picked, so a line doesn't jump from one bubble to another as speakers
    // swap places: the ones no longer picked go first, then each picked saying finds its bubble, or a free one
    for (const b of this.bubbles) if (b.showing && !this.isPicked(b.showing, n)) this.hide(b);
    for (let i = 0; i < n; i++) {
      const p = picked[i]!;
      let b = this.bubbleOf(p.s);
      if (!b) {
        b = this.freeBubble(p.s);
        if (!b) continue;
        this.show(b, p.s);
      }
      this.place(b, p.x, p.y, BUBBLES_MAX - i);
      const fading = p.s.t > p.s.forS - FADE_S;
      if (fading !== b.fading) {
        b.fading = fading;
        b.el.classList.toggle('going', fading);
      }
    }
  }

  // puts b's tail at (x, y) on the stage, the bubble kept inside the window and its tail moved to still point there;
  // nearer bubbles stack over farther ones
  private place(b: Bubble, x: number, y: number, z: number) {
    const half = b.w / 2,
      lo = half + EDGE_PX,
      hi = this.w - half - EDGE_PX,
      cx = hi < lo ? this.w / 2 : Math.min(Math.max(x, lo), hi),
      top = Math.max(y - b.h - TAIL_PX, EDGE_PX),
      reach = Math.max(0, half - TAIL_IN_PX),
      tail = Math.round(Math.min(Math.max(x - cx, -reach), reach)),
      left = Math.round(cx - half),
      ty = Math.round(top);
    if (left !== b.x || ty !== b.y) {
      b.x = left;
      b.y = ty;
      b.el.style.translate = `${left}px ${ty}px`;
    }
    if (tail !== b.tail) {
      b.tail = tail;
      b.el.style.setProperty('--tail-dx', `${tail}px`);
    }
    if (z !== b.z) {
      b.z = z;
      b.el.style.zIndex = String(z);
    }
  }

  // the bubble showing s
  private bubbleOf(s: Saying): Bubble | null {
    for (const b of this.bubbles) if (b.showing === s) return b;
    return null;
  }

  // a free bubble, the one that last showed s if it is free, so a line coming back doesn't spring in again
  private freeBubble(s: Saying): Bubble | null {
    let free: Bubble | null = null;
    for (const b of this.bubbles) {
      if (b.showing) continue;
      if (b.last === s) return b;
      free ??= b;
    }
    return free;
  }

  private anyShown(): boolean {
    for (const b of this.bubbles) if (b.showing) return true;
    return false;
  }

  private isPicked(s: Saying, n: number) {
    for (let i = 0; i < n; i++) if (this.picked[i]!.s === s) return true;
    return false;
  }

  private show(b: Bubble, s: Saying) {
    const back = b.last === s;
    b.showing = s;
    b.last = s;
    b.fading = false;
    b.el.classList.remove('going');
    if (back) {
      b.el.classList.add('on'); // the same line again: no spring, the text and size are as they were
      for (const a of b.el.getAnimations?.() ?? []) a.finish();
      return;
    }
    b.el.textContent = quoted(s.line); // text, never HTML: a line can come from another player one day
    b.el.classList.add('on');
    this.size(b);
    // a bubble freed and given a new line in the same frame never lost `on`: its spring starts again by hand
    for (const a of b.el.getAnimations?.() ?? []) a.currentTime = 0;
  }

  // one layout per new line or resize, not per frame; scale doesn't change offsetWidth, so the spring doesn't skew it.
  // A box whose text wraps keeps its widest allowed width, however short the lines it wraps to: the bubble is set to
  // its widest line instead, so it fits round the text
  private size(b: Bubble) {
    const el = b.el;
    el.style.width = '';
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(el);
    // the lines are measured as drawn, so mid-spring they are scaled: undo it by how much the box is
    const drawn = el.getBoundingClientRect().width,
      scale = el.offsetWidth > 0 && drawn > 0 ? drawn / el.offsetWidth : 1;
    let line = 0;
    for (const r of range.getClientRects()) line = Math.max(line, r.width / scale);
    if (line > 0) el.style.width = `${Math.ceil(line) + 1}px`; // a pixel over, so rounding can't wrap a word anew
    b.w = el.offsetWidth;
    b.h = el.offsetHeight;
  }

  private hide(b: Bubble) {
    b.showing = null;
    b.fading = false;
    b.el.classList.remove('on', 'going');
  }
}
