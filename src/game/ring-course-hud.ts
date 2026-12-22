// The ring course on screen (#2068, lab rc): while you fly the RC plane, a plate with the run's clock, the ring you're
// at and the penalties, the best and the par; a mark over the next ring, or an arrow at the screen's edge towards it
// when it's out of sight; and at the finish a panel with the total against the best and the par. What matters is said
// in a live region too: the start, a miss, the finish. Its elements are made here, only with the lab on. Page code: it
// uses the DOM and the camera.
import * as THREE from 'three';
import type { RingRun, RunResult } from './ring-run';
import { RunEvent } from './ring-run';
import { MISS_PENALTY_S } from './sim/ring-course';

/** What the ring course's HUD draws into and reads. */
export interface RingCourseHudDeps {
  stage: HTMLElement; // the finish panel, the mark and the live region go in it, over the canvas
  tr: HTMLElement; // the plate goes at the top of the top-right column, over the health
  run: Pick<RingRun, 'flying' | 'state' | 'course' | 'result'>;
  camera: THREE.Camera; // the mark goes where the next ring is on screen
  groundAt(x: number, z: number): number;
}

/** s the finish panel stays up, unless the next run starts first */
const FINISH_SHOWN_S = 7;
/** m over a ring's centre its mark points down from: just over the top of a 3 m hoop */
const MARK_ABOVE_M = 3.8;
/** how far in from the screen's edge the arrow to a ring out of sight sits (px): clear of the edge, its chevron whole */
const EDGE_INSET_PX = 28;
const SVG_NS = 'http://www.w3.org/2000/svg';
/** Lucide's chevron-down, drawn as its SVG, so the mark points at the ring with a shape and not only a colour */
const CHEVRON_DOWN_PATH = 'm6 9 6 6 6-6';
const _v = new THREE.Vector3();

/** A time in s as m:ss.t, as a stopwatch shows it. */
export function stopwatchText(s: number) {
  const tenths = Math.max(0, Math.floor(s * 10)),
    m = Math.floor(tenths / 600),
    rest = tenths - m * 600;
  return `${m}:${String(Math.floor(rest / 10)).padStart(2, '0')}.${rest % 10}`;
}

/** What the finish panel and the live region say of a run: its total, its misses, and how it stands to the best and par. */
export function finishLines(r: Readonly<RunResult>) {
  const missed = r.missed === 0 ? 'No ring missed' : `${r.missed} missed · +${r.penaltyS} s`,
    best = r.isRecord
      ? r.bestBeforeS === null
        ? 'Your first time: kept as your best'
        : `New best, ${(r.bestBeforeS - r.totalS).toFixed(1)} s faster`
      : `Best ${stopwatchText(r.bestS)}`,
    par =
      r.totalS <= r.parS
        ? `Under par (${stopwatchText(r.parS)})`
        : `${(r.totalS - r.parS).toFixed(1)} s over par (${stopwatchText(r.parS)})`;
  return {
    total: stopwatchText(r.totalS),
    missed,
    best,
    par,
    unsaved: r.kept ? '' : 'Not saved: this browser keeps no data',
  };
}

export class RingCourseHud {
  private readonly g: RingCourseHudDeps;
  private readonly plate: HTMLElement;
  private readonly time: HTMLElement;
  private readonly at: HTMLElement;
  private readonly penalty: HTMLElement;
  private readonly best: HTMLElement;
  private readonly mark: HTMLElement;
  private readonly markLabel: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly said: HTMLElement;
  private shown = ''; // what the plate was last written for: it changes only when this does
  private panelUntilS = 0;

  constructor(g: RingCourseHudDeps) {
    this.g = g;
    const doc = g.stage.ownerDocument,
      el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '') => {
        const e = doc.createElement(tag);
        if (cls) e.className = cls;
        return e;
      };
    this.plate = el('div', 'plate');
    this.plate.id = 'rings';
    this.plate.setAttribute('role', 'group');
    this.plate.setAttribute('aria-label', 'Ring course');
    this.plate.hidden = true;
    this.time = el('b', 'time');
    this.time.setAttribute('role', 'timer');
    this.at = el('span');
    this.penalty = el('span', 'penalty');
    this.best = el('small');
    const line = el('span', 'at');
    line.append(this.at, this.penalty);
    this.plate.append(this.time, line, this.best);
    g.tr.prepend(this.plate);

    // the mark over the next ring: its number over a chevron pointing down at it, the same size at any distance. The
    // plate says which ring is next, so it is hidden from screen readers
    this.mark = el('div', 'gallery-mark ring-mark');
    this.mark.hidden = true;
    this.mark.setAttribute('aria-hidden', 'true');
    this.markLabel = el('span');
    const svg = doc.createElementNS(SVG_NS, 'svg'),
      path = doc.createElementNS(SVG_NS, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    for (const [name, value] of [
      ['fill', 'none'],
      ['stroke', 'currentColor'],
      ['stroke-width', '3'],
      ['stroke-linecap', 'round'],
      ['stroke-linejoin', 'round'],
    ])
      svg.setAttribute(name, value);
    path.setAttribute('d', CHEVRON_DOWN_PATH);
    svg.append(path);
    this.mark.append(this.markLabel, svg);

    // the finish panel: what the live region below says, drawn, so hidden from screen readers
    this.panel = el('div', 'plate');
    this.panel.id = 'ring-finish';
    this.panel.hidden = true;
    this.panel.setAttribute('aria-hidden', 'true');

    // shown, and empty, before anything is written to it, so a screen reader hears the first message too
    this.said = el('div');
    this.said.id = 'rings-said';
    this.said.setAttribute('role', 'status');
    g.stage.append(this.mark, this.panel, this.said);
  }

  /** A run's event as it happens, at frame time `nowS` (s): `ring` the ring passed or missed. */
  heard(event: RunEvent, ring: number, nowS: number) {
    const n = this.g.run.course.rings.length;
    if (event === RunEvent.STARTED) {
      this.panelUntilS = 0;
      this.say(`Ring course started: ${n} rings against the clock`);
    } else if (event === RunEvent.MISSED) this.say(`Missed ring ${ring + 1}: plus ${MISS_PENALTY_S} seconds`);
    // the toys' own toast says why (a crash, out of range), and the plate goes: said, not shown over it
    else if (event === RunEvent.ENDED) this.say('Ring course run over');
    else if (event === RunEvent.FINISHED) {
      const r = this.g.run.result;
      if (!r) return;
      const l = finishLines(r);
      this.drawPanel(l);
      this.panelUntilS = nowS + FINISH_SHOWN_S;
      this.say(['Finished in ' + l.total, l.missed, l.best, l.par, l.unsaved].filter(Boolean).join('. '));
    }
  }

  /** Each frame, at frame time `nowS` (s): the plate, the mark and the panel, written only when they change. */
  update(nowS: number) {
    const { run } = this.g;
    this.panel.hidden = nowS >= this.panelUntilS;
    if (!run.flying) {
      this.plate.hidden = true;
      this.mark.hidden = true;
      return;
    }
    this.plate.hidden = false;
    this.drawPlate();
    this.drawMark();
  }

  private say(text: string) {
    this.said.textContent = text;
  }

  private drawPlate() {
    const { state: s, course } = this.g.run,
      n = course.rings.length,
      key = `${s.started}:${stopwatchText(s.clockS)}:${s.next}:${s.penaltyS}:${s.bestS}`;
    if (key === this.shown) return;
    this.shown = key;
    this.time.textContent = stopwatchText(s.clockS);
    this.at.textContent = s.started ? `Ring ${Math.min(s.next + 1, n)} of ${n}` : 'Fly through ring 1 to start';
    this.penalty.textContent = s.penaltyS > 0 ? ` · +${s.penaltyS} s` : '';
    this.best.textContent =
      (s.bestS === null ? '' : `best ${stopwatchText(s.bestS)} · `) + `par ${stopwatchText(course.parTimeS)}`;
  }

  // the next ring's number over an arrow pointing down at it while it's in view; out of view, only the arrow, at the
  // screen's edge on the line from its middle towards the ring, pointing the way to turn
  private drawMark() {
    const { run, stage, camera, groundAt } = this.g,
      s = run.state,
      ring = run.course.rings[s.next];
    if (!ring) {
      this.mark.hidden = true;
      return;
    }
    const label = s.started ? String(s.next + 1) : 'Start';
    if (this.markLabel.textContent !== label) this.markLabel.textContent = label;
    _v.set(ring.x, groundAt(ring.x, ring.z) + ring.y + MARK_ABOVE_M, ring.z).project(camera);
    // behind the camera the projection comes out mirrored: turned back, the arrow points the way to turn
    const isBehind = _v.z > 1,
      x = isBehind ? -_v.x : _v.x,
      y = isBehind ? -_v.y : _v.y,
      isInView = !isBehind && Math.abs(x) <= 1 && Math.abs(y) <= 1,
      halfW = stage.clientWidth / 2,
      halfH = stage.clientHeight / 2,
      m = this.mark;
    m.hidden = false;
    m.classList.toggle('edge', !isInView);
    if (isInView) {
      m.style.left = halfW + x * halfW + 'px';
      m.style.top = halfH - y * halfH + 'px';
      m.style.rotate = '';
      return;
    }
    const dx = x * halfW || 0,
      dy = -y * halfH || 1, // straight behind: down, as good a way to turn as any
      t = Math.min((halfW - EDGE_INSET_PX) / Math.abs(dx || 1e-6), (halfH - EDGE_INSET_PX) / Math.abs(dy || 1e-6));
    m.style.left = halfW + dx * t + 'px';
    m.style.top = halfH + dy * t + 'px';
    m.style.rotate = Math.atan2(dy, dx) - Math.PI / 2 + 'rad'; // the chevron points down: turned to point along (dx, dy)
  }

  // the finish panel's lines, built as nodes (no HTML from strings)
  private drawPanel(l: ReturnType<typeof finishLines>) {
    const doc = this.panel.ownerDocument,
      line = (tag: 'p' | 'b' | 'small', text: string, cls = '') => {
        const e = doc.createElement(tag);
        e.textContent = text;
        if (cls) e.className = cls;
        return e;
      },
      parts = [
        line('p', 'Finished', 'title'),
        line('b', l.total, 'total'),
        line('p', l.missed),
        line('p', l.best),
        line('p', l.par),
      ];
    if (l.unsaved) parts.push(line('small', l.unsaved));
    this.panel.replaceChildren(...parts);
  }
}
