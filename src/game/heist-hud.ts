// What the night heist shows (?lab=heist, #1722): over each of its police cars a small mark that fills as the car grows
// suspicious, "?" while it wonders and "!" once it is sure; under the hearts, whether you stand in light or in the dark;
// and the heist's one-line objective. DOM over the canvas, written only when what it shows changes; the styles are in
// index.html (#heist-light, #heist-goal, .heist-mark).
import * as THREE from 'three';
import { type HeistLab, runTime } from './heist-lab';
import { HeistPhase } from './sim/heist';
import { PoliceMode } from './sim/police-sight';

/** from this light (lightAt's, 0 … 1) you count as lit: the police see you from about 45 m off, not the moon's 27 */
const LIT_FROM = 0.3;
/** a mark shows from this much suspicion, so a car that saw you for a moment shows it */
const MARK_FROM = 0.02;
/** the mark floats this high above the car's ground (m): above the roof and its light bar */
const MARK_ABOVE_M = 2.6;
/** the fill moves in steps of this share, so the DOM is written only when a step is crossed */
const FILL_STEP = 0.05;

// Lucide's eye and eye-off (ISC), inline: shape as well as words say whether you can be seen
const EYE =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>';

const _at = new THREE.Vector3();

export interface HeistHudDeps {
  heist: HeistLab;
  camera: THREE.Camera;
  /** the stage the canvas fills: the marks are laid over it */
  stage: HTMLElement;
  /** the hearts: the light cue and the objective go under them */
  hearts: HTMLElement;
  groundAt(x: number, z: number): number;
}

/** One car's mark, and what it last showed. */
interface Mark {
  el: HTMLElement;
  sign: HTMLElement;
  shown: boolean;
  text: string;
  fill: number;
}

export class HeistHud {
  private readonly g: HeistHudDeps;
  private readonly layer: HTMLElement;
  private readonly light: HTMLElement;
  private readonly goal: HTMLElement;
  private readonly marks: Mark[] = [];
  private lit: boolean | null = null;
  private goalText = '';

  constructor(g: HeistHudDeps) {
    this.g = g;
    const doc = g.stage.ownerDocument;
    this.layer = doc.createElement('div');
    this.layer.id = 'heist-marks';
    this.layer.setAttribute('aria-hidden', 'true'); // the star's toast says it in words
    g.stage.querySelector('#ui')?.before(this.layer);
    this.light = doc.createElement('div');
    this.light.id = 'heist-light';
    this.light.className = 'plate';
    this.goal = doc.createElement('div');
    this.goal.id = 'heist-goal';
    this.goal.className = 'plate';
    this.goal.setAttribute('role', 'status');
    g.hearts.after(this.light, this.goal);
  }

  /** Once a frame, after the camera has moved. */
  update() {
    const { heist } = this.g;
    const lit = heist.light >= LIT_FROM;
    if (lit !== this.lit) {
      this.lit = lit;
      this.light.innerHTML = `${lit ? EYE : EYE_OFF}<span>${lit ? 'In light' : 'In the dark'}</span>`;
      this.light.classList.toggle('lit', lit);
    }
    const goal = this.goalNow();
    if (goal !== this.goalText) this.goal.textContent = this.goalText = goal;
    this.drawMarks();
  }

  private goalNow() {
    const { heist } = this.g,
      s = heist.state,
      name = heist.plan.loot.name;
    switch (s.phase) {
      case HeistPhase.IDLE:
        return heist.night ? `Steal ${name} from the bank vault` : 'Come back after dark';
      case HeistPhase.ON:
        return `Steal ${name} from the bank vault`;
      case HeistPhase.CARRYING:
        return 'Get out: the bike on Ägostigen';
      case HeistPhase.ESCAPED:
        return `Escaped with ${name} in ${runTime(s.timeS)}`;
      default:
        return `Caught. ${name} is back in the vault`;
    }
  }

  private drawMarks() {
    const { heist, camera, stage, groundAt } = this.g,
      markers = heist.markers,
      w = stage.clientWidth,
      h = stage.clientHeight;
    for (let i = 0; i < Math.max(markers.length, this.marks.length); i++) {
      const m = this.marks[i] ?? this.addMark(),
        car = markers[i];
      let show = false;
      if (car && (car.mode !== PoliceMode.PATROL || car.suspicion >= MARK_FROM)) {
        _at.set(car.car.x, groundAt(car.car.x, car.car.z) + MARK_ABOVE_M, car.car.z).project(camera);
        show = _at.z < 1 && Math.abs(_at.x) < 1.1 && Math.abs(_at.y) < 1.1; // in front of the camera, on screen
        if (show) m.el.style.transform = `translate(${((_at.x + 1) / 2) * w}px, ${((1 - _at.y) / 2) * h}px)`;
      }
      if (show !== m.shown) {
        m.shown = show;
        m.el.classList.toggle('on', show);
      }
      if (!show || !car) continue;
      const text = car.mode === PoliceMode.ALERT ? '!' : '?',
        fill = Math.round(car.suspicion / FILL_STEP) * FILL_STEP;
      if (text !== m.text) {
        m.sign.textContent = m.text = text;
        m.el.classList.toggle('alert', text === '!');
      }
      if (fill !== m.fill) {
        m.fill = fill;
        m.el.style.setProperty('--fill', `${Math.round(fill * 100)}%`);
      }
    }
  }

  private addMark(): Mark {
    const doc = this.layer.ownerDocument,
      el = doc.createElement('div'),
      sign = doc.createElement('b');
    el.className = 'heist-mark';
    el.append(sign);
    this.layer.append(el);
    const m: Mark = { el, sign, shown: false, text: '', fill: -1 };
    this.marks.push(m);
    return m;
  }
}
