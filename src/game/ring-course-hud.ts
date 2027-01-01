// An RC toy's challenge on screen (#2068): while one is on (the plane's rings, the car's gates, the helicopter's
// delivery round), a plate with the run's clock, where you are in it (the ring or gate and the lap, or the parcel) and
// the penalties, the best and the par; a mark over the next ring, or an arrow at the screen's edge towards it
// when it's out of sight; and at the finish a panel with the total against the best and the par, and the top ten, in a
// multiplayer room the room's, with the others' names (records-store.ts standings). What matters is said
// in a live region too: the start, a miss, a parcel taken and delivered, the finish. Its elements are made here, only
// with the lab on. Page code: it uses the DOM and the camera.
import * as THREE from 'three';
import type { DeliveryRun, RoundResult } from './delivery-run';
import { RoundEvent } from './delivery-run';
import { placeWord, standingLines } from './records-store';
import type { RingRun, RunResult } from './ring-run';
import { RunEvent } from './ring-run';
import { type DeliveryWorld, dropSurfaceY, PARCEL_M } from './sim/delivery';
import { GateLook, gateAt, gateCount, MISS_PENALTY_S, type RingCourse } from './sim/ring-course';

/** What the ring course's HUD draws into and reads. */
export interface RingCourseHudDeps {
  stage: HTMLElement; // the finish panel, the mark and the live region go in it, over the canvas
  tr: HTMLElement; // the plate goes at the top of the top-right column, over the health
  /** the challenge that is on, of those there are, or null: one HUD for them all, as its elements have ids */
  run(): HudRun | null;
  camera: THREE.Camera; // the mark goes where the next ring is on screen
}

/** A challenge as its HUD draws it, whatever its rules: a course's run (ringHud) or a delivery round's (deliveryHud). */
export interface HudRun {
  readonly flying: boolean;
  readonly started: boolean;
  readonly clockS: number;
  readonly penaltyS: number;
  readonly bestS: number | null;
  readonly parS: number;
  /** goes up whenever `line()` would say something else: read every frame, so the line is made only then */
  readonly step: number;
  /** the plate's line under the clock: where you are in it */
  line(): string;
  /** where its mark points down at (heights above sea level) into `out`, and the mark's label; null for none */
  markAt(out: THREE.Vector3): string | null;
}

/** What the finish panel and the live region say of a finished run: its lines, shown and in words. */
type FinishLines = ReturnType<typeof finishLines>;

/** s the finish panel stays up, unless the next run starts first */
const FINISH_SHOWN_S = 7;
/** m over the top of a ring (or a parcel, or a drop) its mark points down from: just over a hoop, or a gate's cones */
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
        : `${w.diff(r.totalS - r.parS)} over par (${w.time(r.parS)})`,
    // a list of one would only say the best again
    top = r.standings.length > 1 ? standingLines(r.standings, w.time, r.latestAt) : [],
    rank = top.findIndex(l => l.isLatest);
  return {
    total: w.time(r.totalS),
    laps: r.lapsS.length ? 'Laps ' + r.lapsS.map(l => w.time(l)).join(' · ') : '',
    missed,
    best,
    par,
    unsaved: r.kept ? '' : 'Not saved: this browser keeps no data',
    top,
    place: rank < 0 ? '' : `${placeWord(rank)} in the top ten`,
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
  private shownRun: HudRun | null = null;
  private shownStarted = false;
  private shownTenths = -1;
  private shownStep = -1;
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

  /** A run started: the last one's finish panel goes, and `text` is said. */
  started(text: string) {
    this.panelUntilS = 0;
    this.say(text);
  }

  /** Says `text` in the live region, as a miss or a run's end. */
  say(text: string) {
    this.said.textContent = text;
  }

  /** A run finished at frame time `nowS` (s): its panel shows for a while, and its lines are said. */
  finished(shown: FinishLines, spoken: FinishLines, nowS: number) {
    this.drawPanel(shown);
    this.panelUntilS = nowS + FINISH_SHOWN_S;
    this.say(
      ['Finished in ' + spoken.total, spoken.laps, spoken.missed, spoken.best, spoken.par, spoken.place, spoken.unsaved]
        .filter(Boolean)
        .join('. '),
    );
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

  private drawPlate(run: HudRun) {
    const tenths = Math.floor(run.clockS * 10);
    if (
      run === this.shownRun &&
      run.started === this.shownStarted &&
      tenths === this.shownTenths &&
      run.step === this.shownStep &&
      run.penaltyS === this.shownPenaltyS &&
      run.bestS === this.shownBestS
    )
      return;
    if (tenths !== this.shownTenths || run !== this.shownRun) this.time.textContent = stopwatchText(run.clockS);
    if (run.step !== this.shownStep || run.started !== this.shownStarted || run !== this.shownRun)
      this.at.textContent = run.line();
    if (run.penaltyS !== this.shownPenaltyS || run !== this.shownRun)
      this.penalty.textContent = run.penaltyS > 0 ? ` · +${run.penaltyS} s` : '';
    if (run.bestS !== this.shownBestS || run !== this.shownRun)
      this.best.textContent =
        (run.bestS === null ? '' : `best ${stopwatchText(run.bestS)} · `) + `par ${stopwatchText(run.parS)}`;
    this.shownRun = run;
    this.shownStarted = run.started;
    this.shownTenths = tenths;
    this.shownStep = run.step;
    this.shownPenaltyS = run.penaltyS;
    this.shownBestS = run.bestS;
  }

  // the next target's label over an arrow pointing down at it while it's in view; out of view, only the arrow, at the
  // screen's edge on the line from its middle towards it, pointing the way to turn
  private drawMark(run: HudRun) {
    const label = run.markAt(_v);
    if (label === null) {
      this.showMark(false);
      return;
    }
    if (this.markLabel.textContent !== label) this.markLabel.textContent = label;
    _v.y += MARK_ABOVE_M;
    _v.project(this.g.camera);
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
  private drawPanel(l: FinishLines) {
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
    if (l.top.length) {
      // yours marked by weight; the run just made by the gold and, in its text, "(new)", so it leans on no colour
      const list = doc.createElement('ol');
      list.className = 'top-ten';
      for (const t of l.top) {
        const item = doc.createElement('li');
        item.textContent = t.text;
        item.classList.toggle('yours', t.isYours);
        item.classList.toggle('latest', t.isLatest);
        list.append(item);
      }
      parts.push(list);
    }
    if (l.unsaved) parts.push(line('small', l.unsaved));
    this.panel.replaceChildren(...parts);
  }
}

/**
 * A course's run as the HUD draws it: the ring or gate you're at, and the lap on a course with laps. `groundAt` gives
 * a ring's height. Its events are said with ringHeard.
 */
export function ringHud(run: RingRun, groundAt: (x: number, z: number) => number): HudRun {
  const { course, state: s } = run,
    n = course.rings.length,
    word = gateWord(course),
    Word = word[0]!.toUpperCase() + word.slice(1);
  return {
    get flying() {
      return run.flying;
    },
    get started() {
      return s.started;
    },
    get clockS() {
      return s.clockS;
    },
    get penaltyS() {
      return s.penaltyS;
    },
    get bestS() {
      return s.bestS;
    },
    parS: course.parTimeS,
    get step() {
      return s.next;
    },
    line: () =>
      !s.started
        ? `${course.look === GateLook.CONES ? 'Drive' : 'Fly'} through ${word} 1 to start`
        : course.laps
          ? s.next >= gateCount(course) - 1
            ? `Lap ${course.laps} of ${course.laps} · ${word} 1 to finish`
            : `Lap ${Math.floor(s.next / n) + 1} of ${course.laps} · ${Word} ${(s.next % n) + 1} of ${n}`
          : `${Word} ${Math.min(s.next + 1, n)} of ${n}`,
    markAt: out => {
      const r = gateAt(course, s.next);
      if (!r) return null;
      out.set(r.x, groundAt(r.x, r.z) + r.y + r.radiusM, r.z);
      return s.started ? String((s.next % n) + 1) : 'Start';
    },
  };
}

/** Says a course's event on `hud`, at frame time `nowS` (s): `ring` the ring passed or missed. */
export function ringHeard(hud: RingCourseHud, run: RingRun, event: RunEvent, ring: number, nowS: number) {
  const { course } = run,
    word = gateWord(course),
    n = course.rings.length;
  if (event === RunEvent.STARTED)
    hud.started(`${course.name} started: ${n} ${word}s${course.laps ? `, ${course.laps} laps` : ''} against the clock`);
  else if (event === RunEvent.MISSED) hud.say(`Missed ${word} ${(ring % n) + 1}: plus ${MISS_PENALTY_S} seconds`);
  // the toys' own toast says why (a crash, out of range), and the plate goes: said, not shown over it
  else if (event === RunEvent.ENDED) hud.say(`${course.name}: run over`);
  else if (event === RunEvent.FINISHED && run.result)
    hud.finished(finishLines(run.result, SHOWN, word), finishLines(run.result, SPOKEN, word), nowS);
}

/**
 * A delivery round as the HUD draws it: the parcel to take or where it goes, its mark over the waiting parcel or the
 * drop. Its events are said with deliveryHeard.
 */
export function deliveryHud(run: DeliveryRun, w: DeliveryWorld): HudRun {
  const { round, state: s } = run;
  return {
    get flying() {
      return run.flying;
    },
    get started() {
      return s.started;
    },
    get clockS() {
      return s.clockS;
    },
    penaltyS: 0,
    get bestS() {
      return s.bestS;
    },
    parS: round.parTimeS,
    get step() {
      return s.next * 2 + (s.carrying ? 1 : 0);
    },
    line: () => {
      const d = round.drops[s.next];
      if (!d) return '';
      const of = `Parcel ${s.next + 1} of ${round.drops.length}`;
      return s.carrying ? `${of}: set it down on ${d.to}` : `${of}: hover low over it to take it`;
    },
    markAt: out => {
      const d = round.drops[s.next];
      if (!d) return null;
      if (s.carrying) out.set(d.x, dropSurfaceY(d, w), d.z);
      else out.set(round.pickup.x, w.groundAt(round.pickup.x, round.pickup.z) + PARCEL_M, round.pickup.z);
      return s.carrying ? 'Drop' : String(s.next + 1);
    },
  };
}

/** What the finish panel and the live region say of a finished round, as finishLines does a course's. */
function roundLines(r: Readonly<RoundResult>, w: TimeWords) {
  return finishLines({ ...r, clockS: r.totalS, penaltyS: 0, missed: 0, lapsS: [] }, w, 'parcel');
}

/** What a toast says when the parcel broke, for sighted players as for screen readers: the round's one penalty. */
export const PARCEL_BROKE_LINE = 'The parcel broke: a new one waits by Lillebror';

/** Says a delivery round's event on `hud`, at frame time `nowS` (s): `drop` the drop it was at (0-based). */
export function deliveryHeard(hud: RingCourseHud, run: DeliveryRun, event: RoundEvent, drop: number, nowS: number) {
  const { round } = run,
    d = round.drops[drop];
  if (event === RoundEvent.STARTED)
    hud.started(`${round.name} started: ${round.drops.length} parcels against the clock`);
  else if (event === RoundEvent.TAKEN && d) hud.say(`Parcel ${drop + 1} taken: set it down on ${d.to}`);
  else if (event === RoundEvent.DELIVERED && d) hud.say(`Delivered to ${d.to}`);
  // a broken parcel is the toast's (PARCEL_BROKE_LINE), which is shown and read out both: said here too, it would be read twice
  else if (event === RoundEvent.ENDED) hud.say(`${round.name}: round over`);
  else if (event === RoundEvent.FINISHED && run.result) {
    const shown = roundLines(run.result, SHOWN),
      spoken = roundLines(run.result, SPOKEN),
      broke = run.result.broken ? `${run.result.broken} broken on the way` : 'Nothing broken';
    hud.finished({ ...shown, missed: broke }, { ...spoken, missed: broke }, nowS);
  }
}

/** Shows or hides `el`, writing the attribute only when it changes (a read of `hidden` costs no layout). */
function setHidden(el: HTMLElement, hidden: boolean) {
  if (el.hidden !== hidden) el.hidden = hidden;
}
