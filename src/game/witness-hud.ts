// What the witnesses show (?lab=witnesses, #34): over the nearest two people on the phone to the police, a ring that
// fills as their call goes through, the sign to reach them before it does. DOM over the canvas, written only when what
// it shows changes; the styles are in the game's page (#witness-rings, .witness-ring).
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

// Lucide's phone (ISC), inline
const PHONE =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/></svg>';

const _at = new THREE.Vector3();

export interface WitnessHudDeps {
  witnesses: Pick<WitnessLab, 'nearestCallers'>;
  camera: THREE.Camera;
  /** the stage the canvas fills: the rings are laid over it */
  stage: HTMLElement;
  groundAt(x: number, z: number): number;
  /** where you are: the nearest callers to you show */
  you(): { x: number; z: number };
}

interface Ring {
  el: HTMLElement;
  shown: boolean;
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
    this.layer.setAttribute('aria-hidden', 'true'); // the star's toast says it in words
    g.stage.querySelector('#ui')?.before(this.layer);
    for (let i = 0; i < RINGS_MAX; i++) {
      const el = doc.createElement('div');
      el.className = 'witness-ring';
      el.innerHTML = PHONE;
      this.layer.append(el);
      this.rings.push({ el, shown: false, fill: -1 });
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
    const { camera, groundAt, witnesses } = this.g,
      you = this.g.you(),
      callers = witnesses.nearestCallers(you.x, you.z, RINGS_MAX, this.callers);
    for (let i = 0; i < RINGS_MAX; i++) {
      const ring = this.rings[i]!,
        n = callers[i];
      let show = false;
      if (n) {
        _at.set(n.x, groundAt(n.x, n.z) + RING_ABOVE_M * n.scale, n.z).project(camera);
        show = _at.z < 1 && Math.abs(_at.x) < 1.1 && Math.abs(_at.y) < 1.1; // in front of the camera, on screen
        if (show)
          ring.el.style.transform = `translate(${((_at.x + 1) / 2) * this.w}px, ${((1 - _at.y) / 2) * this.h}px)`;
      }
      if (show !== ring.shown) {
        ring.shown = show;
        ring.el.classList.toggle('on', show);
      }
      if (!show || !n?.witness) continue;
      const fill = Math.round(ringFill(n.witness) / FILL_STEP) * FILL_STEP;
      if (fill !== ring.fill) {
        ring.fill = fill;
        ring.el.style.setProperty('--fill', `${Math.round(fill * 100)}%`);
      }
    }
  }
}
