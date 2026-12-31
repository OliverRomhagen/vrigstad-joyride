// The dev overlay (#356, from the closed #257): the console's `fps` shows frame times as a graph, fps and the slowest
// recent frame, what the renderer drew and the build. Uncaught errors show in a red box whenever it exists (dev mode),
// since a phone has no devtools to show them; a tap on the box, or `errors clear`, empties it. `?dev&debug=fps` shows
// the frame times from the start, for a phone, which has no key for the console; its Record button, or `fps-record`,
// takes ten seconds of frames and sums them up as one line to copy (#57).
import { command, group, optional, toggle } from '#game/command-args';
import type { Commands } from '#game/commands';
import { CANT_COPY_S, COPIED, COPIED_S, copyText, type TextClipboard } from '#game/sim/copy-text';
import { FrameRecording, RECORDING_S, summaryLine } from '#game/sim/frame-recording';
import { FrameStats } from '#game/sim/frame-stats';
import { type Perf, topLine } from '#game/sim/perf';
import type { RendererKind } from '#game/sim/renderer-kind';

const TEXT_EVERY_MS = 250; // the numbers change this often, so they can be read
const GRAPH_FRAMES = 120; // bars in the graph, one per frame
const GRAPH_MAX_MS = 50; // a frame this long fills the graph's height
const TOP_SECTIONS = 3; // the costliest sections shown under the work, of the ones `perf top` lists: four overflow a phone's width
const BUDGET_60_MS = 1000 / 60,
  BUDGET_30_MS = 1000 / 30;
const ERRORS_KEPT = 5;
const RECORD = `Record ${RECORDING_S} s`,
  COPY = 'Copy',
  CANT_COPY = 'Can’t copy here: select the line';
// the graph's bars, by the budget a frame kept, and its budget lines; the page has no tokens for the green or the lines
const BAR_60_FPS = '#7fc97f',
  BUDGET_LINE = 'rgba(255, 255, 255, .45)';

/** The part of three's `renderer.info` the overlay reads. */
export interface RenderInfo {
  render: { calls: number; triangles: number };
  memory: { geometries: number; textures: number };
}

const CSS = `
/* the colours are the game page's tokens (the game's page, site/src/routes/(play)/play/); the error box darkens --alarm so its small text reads */
#debug { position: absolute; top: calc(8px + env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%); z-index: 50;
  pointer-events: none; font: 500 11px/1.35 ui-monospace, Menlo, Consolas, monospace; color: var(--ink); font-variant-numeric: tabular-nums;
  display: flex; flex-direction: column; align-items: center; gap: 4px; max-width: min(92vw, 420px); }
#debug-stats { background: var(--hud); border-radius: 4px; padding: 4px 6px; white-space: pre; }
#debug-graph { display: block; width: 120px; height: 36px; margin-bottom: 3px; }
/* the recording: buttons a thumb can hit, and a result that wraps and can be selected where it can't be copied */
#debug-record { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; pointer-events: auto; }
#debug-record button { font: inherit; color: inherit; min-height: 36px; padding: 0 12px; border: 1px solid rgba(244, 241, 230, .35); border-radius: 4px; background: transparent; cursor: pointer; touch-action: manipulation; }
#debug-record button:disabled { opacity: .6; cursor: default; }
#debug-record button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
@media (hover: hover) { #debug-record button:not(:disabled):hover { border-color: var(--ink); } }
#debug-result { flex-basis: 100%; white-space: normal; max-width: 300px; user-select: text; -webkit-user-select: text; }
#debug-result:empty { display: none; }
#debug-errors { pointer-events: auto; cursor: pointer; background: color-mix(in srgb, var(--alarm) 60%, black); color: var(--ink); border-radius: 4px; padding: 4px 8px; white-space: pre-wrap; word-break: break-word; }
#debug-errors:empty { display: none; }
/* a phone held upright has the minimap, hearts and stars across the top, and toasts under them: go below those */
@media (max-width: 600px) { #debug { top: calc(250px + env(safe-area-inset-top, 0px)); } }
/* a phone on its side has the toasts at 22% of very little height: drop the graph so the numbers end above them */
@media (max-height: 500px) and (min-width: 601px) { #debug-graph { display: none; } }
`;

/** What the overlay is told about the page it's over. */
export interface OverlayView {
  /** whether the frame times show from the start (`?debug=fps`) */
  shown: boolean;
  renderer: RendererKind;
  /** the game's canvas, for the size of its drawing buffer */
  canvas: Pick<HTMLCanvasElement, 'width' | 'height'>;
  pixelRatio(): number;
  /** undefined where the page can't write to the clipboard (not https, an old browser) */
  clipboard: TextClipboard | undefined;
  /** where the frames' time goes, section by section (#359) */
  perf: Pick<Perf, 'sections'>;
}

/** Formats an uncaught error event, or a rejection's reason, as one line. */
export function errorLine(e: { message?: string; filename?: string; lineno?: number; reason?: unknown }): string {
  if ('reason' in e) {
    const r = e.reason;
    return 'Unhandled rejection: ' + (r instanceof Error ? r.message : describe(r));
  }
  const file = e.filename ? e.filename.split('/').pop() : '';
  return (e.message || 'Error') + (file ? ' (' + file + (e.lineno ? ':' + e.lineno : '') + ')' : '');
}

const REASON_MAX = 200; // characters of a rejection's reason, so one big object can't fill the screen

// a rejection's reason can be anything: String() makes a plain object "[object Object]", and JSON.stringify throws on a
// cycle or a BigInt, and says less than String() about an Event ({"isTrusted":true}) or an object of getters ({})
function describe(r: unknown): string {
  let s = String(r);
  if (typeof r === 'object' && r !== null)
    try {
      const json = JSON.stringify(r);
      if (json && json !== '{}' && json !== '{"isTrusted":true}') s = json;
    } catch {}
  return s.length > REASON_MAX ? s.slice(0, REASON_MAX - 1) + '…' : s;
}

/** The overlay. Build it early, so it catches errors from the rest of the start-up, and call `frame` once per frame. */
export class DebugOverlay {
  private readonly stats = new FrameStats();
  private readonly recording = new FrameRecording();
  private readonly recordedRatios = { low: Number.POSITIVE_INFINITY, high: 0 }; // the pixel ratios the recording's frames were drawn at, which can change while it runs
  private readonly view: OverlayView;
  private readonly recordBtn: HTMLButtonElement;
  private readonly copyBtn: HTMLButtonElement;
  private readonly resultEl: HTMLElement;
  private copiedTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly statsEl: HTMLElement;
  private readonly text: HTMLElement;
  private readonly errorsEl: HTMLElement;
  private readonly graph: CanvasRenderingContext2D | null;
  private readonly errors: { line: string; n: number }[] = [];
  private readonly build: string;
  private readonly bar30Fps: string;
  private readonly barSlower: string;
  private last = -1; // when the previous frame ended (ms); -1 while the stats are hidden
  private textAt = 0; // when the numbers were last written (ms)

  constructor(parent: HTMLElement, build: string, view: OverlayView, target: Window = window) {
    this.build = build;
    this.view = view;
    const doc = parent.ownerDocument,
      style = doc.createElement('style'),
      root = doc.createElement('div');
    // a canvas can't use var(--…), so the slower bars read the page's --gold and --alarm (the game's page, site/src/routes/(play)/play/) once
    const tokens = (doc.defaultView ?? target).getComputedStyle(doc.documentElement);
    this.bar30Fps = tokens.getPropertyValue('--gold').trim();
    this.barSlower = tokens.getPropertyValue('--alarm').trim();
    style.textContent = CSS;
    root.id = 'debug';
    this.statsEl = doc.createElement('div');
    this.statsEl.id = 'debug-stats';
    this.statsEl.hidden = !view.shown;
    const graph = doc.createElement('canvas');
    graph.id = 'debug-graph';
    graph.width = GRAPH_FRAMES * 2;
    graph.height = 72;
    this.graph = graph.getContext('2d');
    this.text = doc.createElement('div');
    this.text.textContent = 'build ' + build;
    this.errorsEl = doc.createElement('div');
    this.errorsEl.id = 'debug-errors';
    const record = doc.createElement('div');
    record.id = 'debug-record';
    const button = (label: string) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.textContent = label;
      return b;
    };
    this.recordBtn = button(RECORD);
    this.copyBtn = button(COPY);
    this.copyBtn.hidden = true;
    this.resultEl = doc.createElement('div');
    this.resultEl.id = 'debug-result';
    record.append(this.recordBtn, this.copyBtn, this.resultEl);
    this.statsEl.append(graph, this.text, record);
    root.append(this.statsEl, this.errorsEl);
    doc.head.append(style);
    parent.append(root);
    this.errorsEl.addEventListener('click', () => this.clearErrors());
    this.recordBtn.addEventListener('click', () => this.record());
    this.copyBtn.addEventListener('click', () => this.copy());
    // a hidden tab, or a phone's app in the background, draws no frames but doesn't pause the game: the first frame back
    // would count the whole time away as one, and end a recording at once with it
    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden) this.skipFrame();
    });
    target.addEventListener('error', e => this.error(errorLine(e)));
    target.addEventListener('unhandledrejection', e => this.error(errorLine(e)));
  }

  /** Whether the frame times show. */
  get shown() {
    return !this.statsEl.hidden;
  }

  /** The last recording's line, or '' before one has finished. */
  get result(): string {
    return this.resultEl.textContent ?? '';
  }

  /** Shows the frame times and records them for RECORDING_S; the line to copy shows when it's done. */
  record(): void {
    // give the keys back to the game: a focused button would take the next Space as another press
    this.recordBtn.blur();
    if (this.recording.running) return;
    if (!this.shown) this.last = -1; // the time it was hidden isn't a frame
    this.statsEl.hidden = false;
    this.recording.start();
    // from the first recorded frame: a step just before the click is drawn only after it
    this.recordedRatios.low = Number.POSITIVE_INFINITY;
    this.recordedRatios.high = 0;
    this.recordBtn.disabled = true;
    this.copyBtn.hidden = true;
    this.resultEl.textContent = '';
  }

  /** Stops a recording before its time is up, with nothing to show: the frame times were hidden. */
  private cancelRecording(): void {
    this.recording.stop();
    this.recordBtn.disabled = false;
    this.recordBtn.textContent = RECORD;
  }

  // time went by with no frame timed (a hidden tab), so the next frame isn't timed from before it
  private skipFrame(): void {
    this.last = -1;
  }

  private finishRecording(): void {
    const { renderer, canvas } = this.view;
    this.resultEl.textContent = summaryLine(
      {
        renderer,
        pixelRatio: this.recordedRatios.high,
        lowestPixelRatio: this.recordedRatios.low,
        width: canvas.width,
        height: canvas.height,
      },
      this.recording.summary(),
    );
    this.recordBtn.disabled = false;
    this.recordBtn.textContent = RECORD;
    this.copyBtn.textContent = COPY;
    this.copyBtn.hidden = false;
  }

  private copy(): void {
    this.copyBtn.blur();
    copyText(this.view.clipboard, this.result).then(copied => {
      this.copyBtn.textContent = copied ? COPIED : CANT_COPY;
      // one timer: a second press starts its own wait, and the first press's timer doesn't cut it short
      clearTimeout(this.copiedTimer);
      this.copiedTimer = setTimeout(
        () => {
          this.copyBtn.textContent = COPY;
        },
        (copied ? COPIED_S : CANT_COPY_S) * 1000,
      );
    });
  }

  /** The dev console's `fps [on]`, which flips on its own, `fps-record` and `errors clear`. */
  registerCommands(commands: Pick<Commands, 'register'>) {
    commands.register(
      'fps',
      command({
        help: 'show frame times, what the renderer draws and the build',
        details:
          'Work is the time the game’s own code takes a frame: a slow frame with little work is the GPU or browser. The line under it is the costliest parts of the work, in ms a frame; perf top lists them all.',
        examples: ['fps', 'fps off'],
        args: [optional(toggle('on'))],
        run: ({ on }) => {
          this.statsEl.hidden = !(on ?? !this.shown);
          this.last = -1; // the time it was hidden isn't a frame
          // hidden, it sees no frames, so a recording would never end and `fps-record` would stay refused
          if (!this.shown && this.recording.running) this.cancelRecording();
          return this.shown ? 'Frame times on.' : 'Frame times off.';
        },
      }),
    );
    commands.register(
      'fps-record',
      command({
        help: `record frame times for ${RECORDING_S} s, then show them as one line to copy`,
        details:
          'The line has the renderer, the pixel ratio, the canvas size, the frames, the median and 95th-percentile time between frames, the median work and the draw calls. Start it with ?dev&debug=fps and its button on a phone.',
        examples: ['fps-record'],
        args: [],
        run: () => {
          if (this.recording.running) return 'Already recording.';
          this.record();
          return `Recording frame times for ${RECORDING_S} s.`;
        },
      }),
    );
    commands.register(
      'errors',
      group({
        help: 'the red box of uncaught errors in dev mode',
        examples: ['errors clear'],
        subcommands: {
          clear: command({
            help: 'empty the red box of uncaught errors',
            examples: ['errors clear'],
            args: [],
            run: () => {
              this.clearErrors();
              return 'Errors cleared.';
            },
          }),
        },
      }),
    );
  }

  private clearErrors(): void {
    this.errors.length = 0;
    this.errorsEl.textContent = '';
  }

  /** Records the frame that ends now (ms, performance.now) after `workMs` of our own work, and redraws. */
  frame(now: number, workMs: number, info: RenderInfo): void {
    if (!this.shown) return;
    if (this.last >= 0) {
      this.stats.push(now, now - this.last, workMs);
      if (this.recording.running) {
        const r = this.view.pixelRatio();
        this.recordedRatios.low = Math.min(this.recordedRatios.low, r);
        this.recordedRatios.high = Math.max(this.recordedRatios.high, r);
      }
      if (this.recording.push(now - this.last, workMs, info.render.calls)) this.finishRecording();
    }
    this.last = now;
    this.drawGraph();
    if (now - this.textAt < TEXT_EVERY_MS) return;
    this.textAt = now;
    if (this.recording.running) {
      const label = `Recording ${this.recording.secondsLeft()} s`;
      if (this.recordBtn.textContent !== label) this.recordBtn.textContent = label;
    }
    const s = this.stats;
    this.text.textContent =
      `${Math.round(s.fps(now))} fps · worst ${s.worst(now).toFixed(1)} ms · work ${s.workMs(now).toFixed(1)} ms\n` +
      this.sectionsLine() +
      this.drawnLines(info);
  }

  /**
   * After a frame drawn while paused, which draws only when something changes: the numbers say so rather than freeze,
   * with what that frame drew, and the time until the next frame drawn isn't counted as one long frame.
   */
  pause(info: RenderInfo): void {
    if (!this.shown) return;
    this.last = -1;
    this.text.textContent = 'paused\n' + this.drawnLines(info);
  }

  // the costliest sections of the work, in ms a frame, once a second has been measured
  private sectionsLine(): string {
    const line = topLine(this.view.perf.sections, TOP_SECTIONS);
    return line ? line + '\n' : '';
  }

  // what the renderer drew, and the build
  private drawnLines({ render: r, memory: m }: RenderInfo): string {
    return (
      `${r.calls} calls · ${(r.triangles / 1000).toFixed(0)}k tris · ${m.geometries} geo · ${m.textures} tex\n` +
      `dpr ${+this.view.pixelRatio().toFixed(2)} · build ${this.build}`
    );
  }

  /** Shows an error line; a repeat counts up instead of filling the box. */
  private error(line: string): void {
    const seen = this.errors.find(e => e.line === line);
    if (seen) seen.n++;
    else {
      this.errors.push({ line, n: 1 });
      if (this.errors.length > ERRORS_KEPT) this.errors.shift();
    }
    this.errorsEl.textContent = this.errors.map(e => (e.n > 1 ? e.n + '× ' : '') + e.line).join('\n');
  }

  // one bar per frame, newest on the right, with lines at the 60 and 30 fps budgets
  private drawGraph() {
    const g = this.graph;
    if (!g) return;
    const w = g.canvas.width,
      h = g.canvas.height,
      bw = w / GRAPH_FRAMES,
      y = (ms: number) => h - Math.min(1, ms / GRAPH_MAX_MS) * h;
    g.clearRect(0, 0, w, h);
    for (let k = 0; k < GRAPH_FRAMES; k++) {
      const ms = this.stats.frameMs(k);
      if (!ms) break;
      g.fillStyle = ms <= BUDGET_60_MS + 1 ? BAR_60_FPS : ms <= BUDGET_30_MS + 1 ? this.bar30Fps : this.barSlower;
      g.fillRect(w - (k + 1) * bw, y(ms), bw, h - y(ms));
    }
    g.fillStyle = BUDGET_LINE;
    g.fillRect(0, Math.round(y(BUDGET_60_MS)), w, 1);
    g.fillRect(0, Math.round(y(BUDGET_30_MS)), w, 1);
  }
}
