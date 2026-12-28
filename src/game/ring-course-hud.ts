// A course on screen (#2068, lab rc): while a course is on (the plane's rings, the car's gates), a plate with the run's
// clock, the ring or gate you're at (and the lap, on a course with laps) and the penalties, the best and the par; a mark over the next ring, or an arrow at the screen's edge towards it
// when it's out of sight; and at the finish a panel with the total against the best and the par. What matters is said
// in a live region too: the start, a miss, the finish. Its elements are made here, only with the lab on. Page code: it
// uses the DOM and the camera.
import * as THREE from 'three';
import type { RingRun, RunResult } from './ring-run';
import { RunEvent } from './ring-run';
import { GateLook, gateCount, gateAt, MISS_PENALTY_S, type RingCourse } from './sim/ring-course';

/** What the ring course's HUD draws into and reads. */
export interface RingCourseHudDeps {
  stage: HTMLElement; // the finish panel, the mark and the live region go in it, over the canvas
  tr: HTMLElement; // the plate goes at the top of the top-right column, over the health
  /** the course that is on, of those there are, or null: one HUD for them all, as its elements have ids */
  run(): Pick<RingRun, 'flying' | 'state' | 'course' | 'result'> | null;
  camera: THREE.Camera; // the mark goes where the next ring is on screen
  groundAt(x: number, z: number): number;
}

/** s the finish panel stays up, unless the next run starts first */
const FINISH_SHOWN_S = 7;
/** m over the top of a ring its mark points down from: just over a hoop, or over a gate's cones */
const MARK_ABOVE_M = 0.8;
/** how far in from the screen's edge the arrow to a ring out of sight sits (px): clear of the edge, its chevron whole */
const EDGE_INSET_PX = 28;
const SVG_NS = 'http://www.w3.org/2000/svg';
/** Lucide's chevron-down, drawn as its SVG, so the mark points at the ring with a shape and not only a colour */
const CHEVRON_DOWN_PATH = 'm6 9 6 6 6-6';
const _v = new THREE.Vector3();

/** the longest time the stopwatch shows (s): 99:59.9, past which it stays there, as a saved best edited by hand could be */
const STOPWATCH_MAX_S = 99 * 60 + 59.9;

/** A time in s as m:ss.t, as a stopwatch shows it. */
export function stopwatchText(s: number) {
  const tenths = Math.floor(Math.min(STOPWATCH_MAX_S, Math.max(0, s || 0)) * 10 + 1e-6),
    m = Math.floor(tenths / 600),
    rest = tenths - m * 600;
  return `${m}:${String(Math.floor(rest / 10)).padStart(2, '0')}.${rest % 10}`;
}

/** A time in s as a screen reader should say it: "51.2 seconds", "1 minute 5.0 seconds". */
export function spokenTime(s: number) {
  const tenths = Math.floor(Math.min(STOPWATCH_MAX_S, Math.max(0, s || 0)) * 10 + 1e-6),
    m = Math.floor(tenths / 600),
    secs = `${((tenths - m * 600) / 10).toFixed(1)} seconds`;
  return m === 0 ? secs : `${m} ${m === 1 ? 'minute' : 'minutes'} ${secs}`;
}

/** How finishLines writes times: on the panel as a stopwatch, a difference in s; for the live region, in words. */
interface TimeWords {
  time(s: number): string;
  diff(s: number): string;
}
const SHOWN: TimeWords = { time: stopwatchText, diff: s => `${s.toFixed(1)} s` },
  SPOKEN: TimeWords = { time: spokenTime, diff: spokenTime };

/** What a course's rings are called: hoops are rings, cones on the ground are gates. */
export const gateWord = (course: Pick<RingCourse, 'look'>) => (course.look === GateLook.CONES ? 'gate' : 'ring');

/** What the finish panel and the live region say of a run: its total, its misses, and how it stands to the best and par. */
export function finishLines(r: Readonly<RunResult>, w: TimeWords = SHOWN, word = 'ring') {
  const missed = r.missed === 0 ? `No ${word} missed` : `${r.missed} missed · +${w.diff(r.penaltyS)}`,
    best = r.isRecord
      ? r.bestBeforeS === null
        ? 'Your first time: kept as your best'
        : `New best, ${w.diff(r.bestBeforeS - r.totalS)} faster`
      : `Best ${w.time(r.bestS)}`,
    par =
      r.totalS <= r.parS
        ? `Under par (${w.time(r.parS)})`
        : `${w.diff(r.totalS - r.parS)} over par (${w.time(r.parS)})`;
  return {
    total: w.time(r.totalS),
    laps: r.lapsS.length ? 'Laps ' + r.lapsS.map(l => w.time(l)).join(' · ') : '',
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
  // what the plate was last written for, and what is shown: each written only when it changes
  private shownStarted = false;
  private shownTenths = -1;
  private shownNext = -1;
  private shownPenaltyS = -1;
  private shownBestS: number | null = -1;
  private panelUntilS = 0;
  private w = 0; // the stage's size (px), measured as it changes, not read every frame
  private h = 0;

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
    this.plate.setAttribute('aria-label', 'Course');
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
    // under the prompt and every dialog after it (the pause menu, the garage, the console), which cover them
    const prompt = g.stage.querySelector('#prompt');
    if (prompt) prompt.before(this.mark, this.panel, this.said);
    else g.stage.append(this.mark, this.panel, this.said);
    this.measure();
    // the stage can be hidden, and 0 wide, until Start: watch its size rather than only the window's
    const win = doc.defaultView;
    if (win?.ResizeObserver) new win.ResizeObserver(this.measure).observe(g.stage);
    else win?.addEventListener('resize', this.measure);
  }

  private measure = () => {
    this.w = this.g.stage.clientWidth;
    this.h = this.g.stage.clientHeight;
  };

  /** A run's event as it happens, at frame time `nowS` (s): `ring` the ring passed or missed. */
  heard(event: RunEvent, ring: number, nowS: number) {
    const run = this.g.run();
    if (!run) return;
    const { course } = run,
      word = gateWord(course),
      n = course.rings.length;
    if (event === RunEvent.STARTED) {
      this.panelUntilS = 0;
      this.say(
        `${course.name} started: ${n} ${word}s${course.laps ? `, ${course.laps} laps` : ''} against the clock`,
      );
    } else if (event === RunEvent.MISSED)
      this.say(`Missed ${word} ${(ring % n) + 1}: plus ${MISS_PENALTY_S} seconds`);
    // the toys' own toast says why (a crash, out of range), and the plate goes: said, not shown over it
    else if (event === RunEvent.ENDED) this.say(`${course.name}: run over`);
    else if (event === RunEvent.FINISHED) {
      const r = run.result;
      if (!r) return;
      this.drawPanel(finishLines(r, SHOWN, word));
      this.panelUntilS = nowS + FINISH_SHOWN_S;
      const l = finishLines(r, SPOKEN, word);
      this.say(['Finished in ' + l.total, l.laps, l.missed, l.best, l.par, l.unsaved].filter(Boolean).join('. '));
    }
  }

  /** Each frame, at frame time `nowS` (s): the plate, the mark and the panel, written only when they change. */
  update(nowS: number) {
    const run = this.g.run(),
      panelShown = nowS < this.panelUntilS;
    setHidden(this.panel, !panelShown);
    setHidden(this.plate, !run?.flying);
    if (!run?.flying) {
      this.showMark(false);
      return;
    }
    this.drawPlate(run);
    this.drawMark(run);
  }

  private showMark(shown: boolean) {
    setHidden(this.mark, !shown);
  }

  private say(text: string) {
    this.said.textContent = text;
  }

  private drawPlate(run: Pick<RingRun, 'state' | 'course'>) {
    const { state: s, course } = run,
      n = course.rings.length,
      word = gateWord(course),
      Word = word[0].toUpperCase() + word.slice(1),
      tenths = Math.floor(s.clockS * 10);
    if (
      s.started === this.shownStarted &&
      tenths === this.shownTenths &&
      s.next === this.shownNext &&
      s.penaltyS === this.shownPenaltyS &&
      s.bestS === this.shownBestS
    )
      return;
    if (tenths !== this.shownTenths) this.time.textContent = stopwatchText(s.clockS);
    this.shownStarted = s.started;
    this.shownTenths = tenths;
    this.shownNext = s.next;
    this.shownPenaltyS = s.penaltyS;
    this.shownBestS = s.bestS;
    this.at.textContent = !s.started
      ? `${course.look === GateLook.CONES ? 'Drive' : 'Fly'} through ${word} 1 to start`
      : course.laps
        ? s.next >= gateCount(course) - 1
          ? `Lap ${course.laps} of ${course.laps} · ${word} 1 to finish`
          : `Lap ${Math.floor(s.next / n) + 1} of ${course.laps} · ${Word} ${(s.next % n) + 1} of ${n}`
        : `${Word} ${Math.min(s.next + 1, n)} of ${n}`;
    this.penalty.textContent = s.penaltyS > 0 ? ` · +${s.penaltyS} s` : '';
    this.best.textContent =
      (s.bestS === null ? '' : `best ${stopwatchText(s.bestS)} · `) + `par ${stopwatchText(course.parTimeS)}`;
  }

  // the next ring's number over an arrow pointing down at it while it's in view; out of view, only the arrow, at the
  // screen's edge on the line from its middle towards the ring, pointing the way to turn
  private drawMark(run: Pick<RingRun, 'state' | 'course'>) {
    const { camera, groundAt } = this.g,
      s = run.state,
      ring = gateAt(run.course, s.next);
    if (!ring) {
      this.showMark(false);
      return;
    }
    const label = s.started ? String((s.next % run.course.rings.length) + 1) : 'Start';
    if (this.markLabel.textContent !== label) this.markLabel.textContent = label;
    _v.set(ring.x, groundAt(ring.x, ring.z) + ring.y + ring.radiusM + MARK_ABOVE_M, ring.z).project(camera);
    // behind the camera the projection comes out mirrored: turned back, the arrow points the way to turn
    const isBehind = _v.z > 1,
      x = isBehind ? -_v.x : _v.x,
      y = isBehind ? -_v.y : _v.y,
      isInView = !isBehind && Math.abs(x) <= 1 && Math.abs(y) <= 1,
      halfW = this.w / 2,
      halfH = this.h / 2,
      m = this.mark;
    this.showMark(true);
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
        ...(l.laps ? [line('p', l.laps)] : []),
        line('p', l.missed),
        line('p', l.best),
        line('p', l.par),
      ];
    if (l.unsaved) parts.push(line('small', l.unsaved));
    this.panel.replaceChildren(...parts);
  }
}

/** Shows or hides `el`, writing the attribute only when it changes (a read of `hidden` costs no layout). */
function setHidden(el: HTMLElement, hidden: boolean) {
  if (el.hidden !== hidden) el.hidden = hidden;
}
