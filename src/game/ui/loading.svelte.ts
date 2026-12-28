// What the player sees of the loader (#542, src/game/sim/loader.ts): a bar, a line and a joke on the start screen
// (./LoadingBar.svelte), the Start button held until the parts it needs are in, and after Start a quiet sign at the top
// right while optional parts still load (./LoadingSign.svelte). Reads only the loader, never the parts.
import { mount } from 'svelte';
import { type Loader, LoadNeed, LoadStatus } from '#game/sim/loader';
import { JOKE_S, shuffledJokes } from '#game/sim/loading-lines';
import type { SimulatedLoad } from '#game/sim/loading-scenarios';
import LoadingBar from './LoadingBar.svelte';
import LoadingSign from './LoadingSign.svelte';

/** Marks Start as held while the game loads, for its look (the game's page). */
const LOADING_ATTR = 'data-loading';
/** What Start says; the game's page starts it at LOADING, which this always writes over. */
const START_TEXT = { LOADING: 'Loading…', STARTING: 'Starting…', READY: 'Start' } as const;
/** How long a part's failure stays on the sign (ms). */
const FAILURE_SHOW_MS = 6000;
/** The longest a step waits for a paint (ms), where frames come slowly; a hidden tab doesn't wait at all. */
const PAINT_WAIT_MS = 100;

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
  go: HTMLButtonElement; // Start, held until the loader is ready; the bar goes just above it
  plates: HTMLElement; // the HUD's column at the top right, for the sign
  isStarted: () => boolean; // the sign shows only after Start, over the game
  rnd: () => number; // the jokes' order
}

export class LoadingView {
  progress = $state(0);
  line = $state('');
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
  private failureTimer: ReturnType<typeof setTimeout> | null = null;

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
    const card = deps.go.parentElement as HTMLElement;
    mount(LoadingBar, { target: card, anchor: deps.go, props: { view: this } });
    mount(LoadingSign, { target: deps.plates, props: { view: this } });
    loader.subscribe(() => this.read());
    this.read();
  }

  /** Start was pressed before the game was ready: says so on the button, and the game starts once it is. */
  keepStart() {
    this.isStarting = true;
    this.showStart();
  }

  /** The sign checks again, as it shows only after Start. */
  started() {
    this.isStarted = true;
    this.read();
  }

  /** No new joke from now on: Start is ready, or the setup failed (#2196). */
  stopJokes() {
    if (this.jokeTimer !== null) clearInterval(this.jokeTimer);
    this.jokeTimer = null;
  }

  private read() {
    const loader = this.loader,
      current = loader.current;
    this.progress = loader.startProgress;
    this.line = current?.line ?? '';
    if (loader.isStartReady && !this.isStartReady) {
      this.isStartReady = true;
      this.stopJokes();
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
      this.toldFailures.add(part.id);
      this.failure = part.failure;
      if (this.failureTimer !== null) clearTimeout(this.failureTimer);
      this.failureTimer = setTimeout(() => {
        this.failure = null;
      }, FAILURE_SHOW_MS);
    }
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
