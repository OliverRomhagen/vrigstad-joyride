// What the player sees of the loader (#542, src/game/sim/loader.ts): on the start screen, Start itself filling up with the
// step it's on (./StartFill.svelte) and held until the parts it needs are in;
// after Start, a quiet sign at the top right while optional parts still load (./LoadingSign.svelte). Reads only the
// loader, never the parts.
import { mount } from 'svelte';
import { type Loader, LoadNeed, type LoadPart, LoadStatus } from '#game/sim/loader';
import { JOKE_S, shuffledJokes } from '#game/sim/loading-lines';
import type { SimulatedLoad } from '#game/sim/loading-scenarios';
import LoadingSign from './LoadingSign.svelte';
import StartFill from './StartFill.svelte';
import { LOADING_ATTR } from './setup-failure';

/** What Start says; the game's page starts it at LOADING, which this always writes over. */
const START_TEXT = { LOADING: 'Loading…', STARTING: 'Starting…', READY: 'Start' } as const;
/** How long a part's failure stays on the sign (ms). */
const FAILURE_SHOW_MS = 6000;
/** The longest a step waits for a paint (ms), where frames come slowly; a hidden tab doesn't wait at all. */
const PAINT_WAIT_MS = 100;
/**
 * How far into a running step the fill creeps before the step is done, as a share of the step's weight: short of its end,
 * so the fill still moves on when the step finishes late.
 */
const CREEP_SHARE = 0.85;
/**
 * How long the creep takes, in step weights (the weights are a laptop's ms, src/game/sim/loading-lines.ts): longer than the
 * step, for a phone slower than that laptop. Its ease-out covers most of the way in the first third.
 */
const CREEP_SLACK = 3;
/** How long the fill takes to reach where the load is when nothing creeps, such as a step done (ms). */
const SETTLE_MS = 300;
/**
 * How long a step runs before Start shows jokes in place of its line (ms): a laptop never waits this long, a slow phone
 * does. A step that holds the page's thread gives no moment to switch, so one expected to run this long, by its weight
 * and the pace of the load so far, shows them from its start.
 */
const JOKES_AFTER_MS = 1200;
/** How long the fill takes to close up once Start is ready, before the plain button takes over from it (ms). */
const HANDOFF_MS = 150;
/** Marks Start as drawn over by the fill, which shows the step in place of its own text. */
const FILLED_ATTR = 'data-filled';

/**
 * Resolves once the browser has had a chance to paint, so what the loader shows between two steps of the setup reaches
 * the screen: after the next frame, or at most PAINT_WAIT_MS. A hidden tab paints nothing and throttles timers, so there
 * it resolves at once.
 */
export function untilPainted(): Promise<void> {
  if (document.hidden) return Promise.resolve();
  return new Promise(resolve => {
    requestAnimationFrame(() => setTimeout(resolve));
    setTimeout(resolve, PAINT_WAIT_MS);
  });
}

/** Waits as a simulated part does (`?dev&loading=`, sim/loading-scenarios.ts), then rejects if it is made to fail. */
export function simulated(load: SimulatedLoad): Promise<void> {
  if (!load.delayMs && !load.fails) return Promise.resolve();
  return new Promise((resolve, reject) =>
    setTimeout(() => (load.fails ? reject(new Error('simulated by ?loading=')) : resolve()), load.delayMs),
  );
}

/** Where the loading shows. */
export interface LoadingViewDeps {
  go: HTMLButtonElement; // Start, held until the loader is ready and filled while it loads; in a box of its own, for the fill
  plates: HTMLElement; // the HUD's column at the top right, for the sign
  isStarted: () => boolean; // the sign shows only after Start, over the game
  rnd: () => number; // the jokes' order
}

export class LoadingView {
  progress = $state(0);
  /** where the fill is heading, 0 to 1: a way into the step that runs, ahead of `progress` */
  aim = $state(0);
  /** how long the fill takes to get to `aim` (ms) */
  aimMs = $state(SETTLE_MS);
  /** the fill is over Start: until a moment after it's ready, when it has closed up */
  isFillShown = $state(true);
  /** the step that runs has run past JOKES_AFTER_MS: Start shows the jokes until the next one */
  isLongWait = $state(false);
  /** the line of the step Start waits on, for a screen reader: the fill shows the jokes in its place on a long wait */
  stepLine = $state<string>(START_TEXT.LOADING);
  joke = $state('');
  isStartReady = $state(false);
  isStarting = $state(false); // Start was pressed while loading: it starts once ready
  isStarted = $state(false); // the game has started: the sign shows only then, over the game
  /** what the sign says after Start while an optional part loads, with its count if it has one; null when nothing does */
  signLine = $state<string | null>(null);
  /** a part that failed, as the player is told, for FAILURE_SHOW_MS; null otherwise */
  failure = $state<string | null>(null);

  private readonly jokes: string[];
  private jokeAt = 0;
  private jokeTimer: ReturnType<typeof setInterval> | null = null;
  private readonly toldFailures = new Set<string>();
  /** failures told at once, such as two that waited for Start: each gets its FAILURE_SHOW_MS, one after the other */
  private readonly failuresToShow: string[] = [];
  private failureTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * The HUD has painted since Start, so the sign's status region is on screen: failures queue only from then. Not the
   * game's own started flag, which is set before `started()` runs, so a change in that frame would queue them early.
   */
  private isSignOpen = false;
  private stepId: string | null = null;
  private longWaitTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly loadBeganAt = performance.now();

  constructor(
    private readonly loader: Loader,
    private readonly deps: LoadingViewDeps,
  ) {
    this.jokes = shuffledJokes(deps.rnd);
    this.joke = this.jokes[0] ?? '';
    this.jokeTimer = setInterval(() => {
      this.jokeAt = (this.jokeAt + 1) % this.jokes.length;
      this.joke = this.jokes[this.jokeAt] ?? '';
    }, JOKE_S * 1000);
    const box = deps.go.parentElement as HTMLElement;
    mount(StartFill, { target: box, props: { view: this } });
    deps.go.toggleAttribute(FILLED_ATTR, true);
    mount(LoadingSign, { target: deps.plates, props: { view: this } });
    loader.subscribe(() => this.read());
    this.read();
  }

  /** What the fill shows on Start: that it will start once ready, a joke on a long wait, or the step it's on. */
  get startLabel(): string {
    if (this.isStartReady) return START_TEXT.READY;
    if (this.isStarting) return START_TEXT.STARTING;
    return this.isLongWait && this.joke ? this.joke : this.stepLine;
  }

  /** Start was pressed before the game was ready: says so on the button, and the game starts once it is. */
  keepStart() {
    this.isStarting = true;
    this.showStart();
  }

  /**
   * Sends the fill toward the end of the step that runs, but for CREEP_SHARE of it, over CREEP_SLACK times its weight:
   * the step gives no progress of its own, so the fill would otherwise sit still until it's done, a third of the load
   * for the last one. Only forward, and only to where the load is when no step runs.
   */
  private aimAt(current: LoadPart | null) {
    let total = 0,
      step: LoadPart | null = null;
    for (const part of this.loader.parts) {
      if (part.need !== LoadNeed.START) continue;
      total += part.weight;
      // a counted part, such as the church models, reports its own progress; a step of the setup doesn't
      if (part.status === LoadStatus.LOADING && part.count === null) step = part;
    }
    const to = step && total ? Math.min(1, this.progress + (step.weight * CREEP_SHARE) / total) : this.progress;
    if (to > this.aim) this.aimMs = step ? step.weight * CREEP_SLACK : SETTLE_MS;
    this.aim = Math.max(this.aim, to);
    if (current?.need === LoadNeed.START) this.stepLine = current.line;
    if (step && step.id !== this.stepId) this.stepBegan(step, total);
  }

  /** A new step: Start names it, and shows the jokes if it runs long, until the next step or Start is ready. */
  private stepBegan(step: LoadPart, total: number) {
    const id = step.id,
      weightDone = this.progress * total,
      expectedMs = weightDone > 0 ? (step.weight * (performance.now() - this.loadBeganAt)) / weightDone : 0;
    this.stepId = id;
    this.isLongWait = expectedMs > JOKES_AFTER_MS && this.jokeTimer !== null;
    if (this.longWaitTimer !== null) clearTimeout(this.longWaitTimer);
    this.longWaitTimer = setTimeout(() => {
      if (this.stepId === id && this.jokeTimer !== null) this.isLongWait = true;
    }, JOKES_AFTER_MS);
  }

  /** Start is ready: the fill closes up over HANDOFF_MS with Start's own word, then leaves the plain button, which looks the same. */
  private handOff() {
    this.aim = 1;
    this.aimMs = HANDOFF_MS;
    this.isLongWait = false;
    setTimeout(() => {
      this.isFillShown = false;
    }, HANDOFF_MS + 50);
  }

  /**
   * The sign checks again, as it shows only after Start: once the HUD has painted, so a failure that waited comes into a
   * status region a screen reader already sees, and is read out, rather than one that arrives holding it.
   */
  started() {
    this.isStarted = true;
    void untilPainted().then(() => {
      this.isSignOpen = true;
      this.read();
    });
  }

  /** No new joke from now on: Start is ready, or the setup failed (#2196). */
  stopJokes() {
    if (this.jokeTimer !== null) clearInterval(this.jokeTimer);
    this.jokeTimer = null;
    if (this.longWaitTimer !== null) clearTimeout(this.longWaitTimer);
    this.longWaitTimer = null;
  }

  private read() {
    const loader = this.loader,
      current = loader.current;
    this.progress = loader.startProgress;
    this.aimAt(current);
    if (loader.isStartReady && !this.isStartReady) {
      this.isStartReady = true;
      this.stopJokes();
      this.handOff();
    }
    this.showStart();
    const optional = current?.need === LoadNeed.OPTIONAL ? current : null;
    this.signLine =
      optional && this.deps.isStarted()
        ? optional.line + (optional.count ? ` ${optional.count.settled}/${optional.count.asked}` : '')
        : null;
    for (const part of loader.parts) {
      if (part.failure === null || this.toldFailures.has(part.id)) continue;
      if (part.need === LoadNeed.START && part.status !== LoadStatus.FAILED) continue;
      // before Start, and until the HUD has painted, there's nowhere to show it: it waits, and its time on the sign counts
      // from then
      if (!this.isSignOpen) continue;
      this.toldFailures.add(part.id);
      this.failuresToShow.push(part.failure);
    }
    if (this.failureTimer === null) this.showNextFailure();
  }

  /** The sign shows the next failure waiting for FAILURE_SHOW_MS, then the one after it, until none is left. */
  private showNextFailure() {
    this.failure = this.failuresToShow.shift() ?? null;
    this.failureTimer =
      this.failure === null
        ? null
        : setTimeout(() => {
            this.showNextFailure();
          }, FAILURE_SHOW_MS);
  }

  // Held by its look and its text only: a press while loading works, as the game keeps it and starts once ready (#870),
  // so the button isn't marked disabled, which would tell a screen reader it does nothing. The text is written only
  // when it changes, so a focused button isn't read out again on every step
  private showStart() {
    const go = this.deps.go,
      text = this.isStartReady ? START_TEXT.READY : this.isStarting ? START_TEXT.STARTING : START_TEXT.LOADING;
    go.toggleAttribute(LOADING_ATTR, !this.isStartReady);
    if (go.textContent !== text) go.textContent = text;
  }
}
