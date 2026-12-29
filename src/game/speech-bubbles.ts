// Speech bubbles (#213): what is being said (sim/speech.ts), over the heads of whoever says it, nearest first. DOM over
// the canvas, as the witness rings are: a few bubbles made once and reused, moved each frame, and written only when the
// line they show changes. A screen reader hears each line as it is said (Speech's `said`), so the bubbles are hidden
// from it. The styles are in the game's page (#speech-bubbles, .speech-bubble).
import * as THREE from 'three';
import { quoted } from './dialogue/lines';
import type { Saying, Speaker, Speech } from './sim/speech';

/** at most this many bubbles show at once, the nearest to the camera, so a busy Torget doesn't fill the screen */
const BUBBLES_MAX = 3;
/** a speaker farther than this from the camera shows no bubble (m): too small to read, and seldom the one you talk to */
const BUBBLE_FAR_M = 35;
/** the bubble's tail points at this height over the speaker's ground (m): over a person's head, scaled with them */
const BUBBLE_ABOVE_M = 2.1;
/** the bubble starts to fade this long before its line is over (s) */
const FADE_S = 0.25;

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
}

interface Bubble {
  el: HTMLElement;
  /** the saying it shows, or null while hidden */
  showing: Saying | null;
  fading: boolean;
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
      this.bubbles.push({ el, showing: null, fading: false });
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
  };

  /** Once a frame, after the camera has moved. */
  update() {
    const { camera, speech, groundAt, find } = this.g,
      picked = this.picked;
    camera.getWorldPosition(_cam);
    let n = 0;
    for (const s of speech.now) {
      const at = find(s.speaker);
      if (!at) continue;
      _at.set(at.x, groundAt(at.x, at.z) + BUBBLE_ABOVE_M * at.scale, at.z);
      const d = _at.distanceTo(_cam);
      if (d > BUBBLE_FAR_M) continue;
      _at.project(camera);
      if (_at.z >= 1 || Math.abs(_at.x) > 1 || Math.abs(_at.y) > 1) continue; // behind the camera or off the screen
      // keep the nearest BUBBLES_MAX, in order: an insertion into a list this short
      let i = Math.min(n, BUBBLES_MAX - 1);
      if (n === BUBBLES_MAX && d >= picked[i]!.d) continue;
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
      if (n < BUBBLES_MAX) n++;
    }
    // a bubble keeps the saying it shows while it is picked, so a line doesn't jump from one bubble to another as speakers
    // swap places: the ones no longer picked go first, then each picked saying finds its bubble, or a free one
    for (const b of this.bubbles) if (b.showing && !this.isPicked(b.showing, n)) this.hide(b);
    for (let i = 0; i < n; i++) {
      const p = picked[i]!;
      let b = this.bubbleOf(p.s);
      if (!b) {
        b = this.bubbleOf(null);
        if (!b) continue;
        this.show(b, p.s);
      }
      b.el.style.transform = `translate(${p.x}px, ${p.y}px)`;
      const fading = p.s.t > p.s.forS - FADE_S;
      if (fading !== b.fading) {
        b.fading = fading;
        b.el.classList.toggle('going', fading);
      }
    }
  }

  // the bubble showing s, or with null a free one
  private bubbleOf(s: Saying | null): Bubble | null {
    for (const b of this.bubbles) if (b.showing === s) return b;
    return null;
  }

  private isPicked(s: Saying, n: number) {
    for (let i = 0; i < n; i++) if (this.picked[i]!.s === s) return true;
    return false;
  }

  private show(b: Bubble, s: Saying) {
    b.showing = s;
    b.fading = false;
    b.el.textContent = quoted(s.line); // text, never HTML: a line can come from another player one day
    b.el.classList.remove('going');
    b.el.classList.add('on');
    // a bubble freed and given a new line in the same frame never lost `on`: its spring starts again by hand
    for (const a of b.el.getAnimations?.() ?? []) a.currentTime = 0;
  }

  private hide(b: Bubble) {
    b.showing = null;
    b.fading = false;
    b.el.classList.remove('on', 'going');
  }
}
