// What the game is loading (#542): one place where each part registers what it loads, with a line a player can read,
// whether Start waits for it, its progress and whether it failed. The start screen and the HUD read only from here,
// never from the parts, so a new part shows up on them without touching either. The workbench uses it too.
// Plain data and no DOM: what waits for a paint between steps is the page's (src/game/ui/loading.svelte.ts).

/** Whether Start waits for a part, or the game plays on while it loads. */
export const LoadNeed = { START: 'start', OPTIONAL: 'optional' } as const;
export type LoadNeed = (typeof LoadNeed)[keyof typeof LoadNeed];

/** Where a part is. A part that failed is settled too: the game goes on without it, or with its fallback. */
export const LoadStatus = { WAITING: 'waiting', LOADING: 'loading', DONE: 'done', FAILED: 'failed' } as const;
export type LoadStatus = (typeof LoadStatus)[keyof typeof LoadStatus];

/** What a part says about itself when it registers. */
export interface LoadPartInfo {
  /** what it does, as the player reads it while it loads: "Laying the roads…" */
  line: string;
  need: LoadNeed;
  /** its share of the bar against the other parts of its need, about its time in ms on a laptop; 1 if left out */
  weight?: number;
}

/** One registered part, as the screens read it. */
export interface LoadPart {
  readonly id: string;
  readonly line: string;
  readonly need: LoadNeed;
  readonly weight: number;
  status: LoadStatus;
  /** 0 to 1 while loading; 1 once settled */
  progress: number;
  /** for a counted part (count below): how many of its items are in and how many were asked for */
  count: { settled: number; asked: number } | null;
  /** what the player is told when it failed, such as what the game does without it; null while it hasn't */
  failure: string | null;
  /** how long it took to settle (ms), from its start; null until it has */
  ms: number | null;
}

/** What a part's own code calls as its loading goes. */
export interface LoadTask {
  start(): void;
  /** how far it is, 0 to 1, when it can tell */
  progress(fraction: number): void;
  done(): void;
  /** it failed: `note` is what the player is told, such as what the game does without it */
  fail(note: string): void;
}

/** A part made of items asked for one by one, such as the car models: loading while any asked for isn't in yet. */
export interface LoadCounter {
  /** one more item is on its way */
  ask(): void;
  /** one item is in, or failed: the part goes on, as the game does with the item's stand-in */
  settle(failed?: boolean): void;
}

/** Steps registered together that run in order (Loader.steps). */
export interface LoadSteps {
  begin(id: string): void;
  finish(): void;
}

const isSettled = (p: LoadPart) => p.status === LoadStatus.DONE || p.status === LoadStatus.FAILED;

export class Loader {
  private readonly list: LoadPart[] = [];
  private readonly listeners = new Set<() => void>();
  private readonly startedAt = new Map<string, number>();

  /** `now` gives the time in ms (performance.now in the page), for each part's `ms` */
  constructor(private readonly now: () => number = () => 0) {}

  /** Every part registered, in the order they registered. */
  get parts(): readonly LoadPart[] {
    return this.list;
  }

  /** True once every part Start waits for has settled, done or failed; true with none registered. */
  get isStartReady(): boolean {
    return this.list.every(p => p.need !== LoadNeed.START || isSettled(p));
  }

  /** How far the parts Start waits for are, 0 to 1, each by its weight. */
  get startProgress(): number {
    let sum = 0,
      of = 0;
    for (const p of this.list) {
      if (p.need !== LoadNeed.START) continue;
      sum += p.weight * (isSettled(p) ? 1 : p.status === LoadStatus.LOADING ? p.progress : 0);
      of += p.weight;
    }
    return of ? sum / of : 1;
  }

  /** The part to name now: one Start waits for before an optional one, the latest to start of each. Null when none loads. */
  get current(): LoadPart | null {
    let optional: LoadPart | null = null;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]!;
      if (p.status !== LoadStatus.LOADING) continue;
      if (p.need === LoadNeed.START) return p;
      optional ??= p;
    }
    return optional;
  }

  /** Registers a part, waiting until its task starts it. An id registers once. */
  add(id: string, info: LoadPartInfo): LoadTask {
    if (this.list.some(p => p.id === id)) throw new Error(`Loader: ${id} is registered already`);
    const part: LoadPart = {
      id,
      line: info.line,
      need: info.need,
      weight: Math.max(0, info.weight ?? 1),
      status: LoadStatus.WAITING,
      progress: 0,
      count: null,
      failure: null,
      ms: null,
    };
    this.list.push(part);
    this.changed();
    return {
      start: () => this.set(part, LoadStatus.LOADING),
      progress: fraction => {
        if (part.status !== LoadStatus.LOADING) return;
        part.progress = Math.min(1, Math.max(0, fraction));
        this.changed();
      },
      done: () => this.set(part, LoadStatus.DONE),
      fail: note => {
        part.failure = note;
        this.set(part, LoadStatus.FAILED);
      },
    };
  }

  /** Registers a part and follows `work`: loading now, done when it resolves, failed with `failNote` when it rejects. Returns `work`. */
  track<T>(id: string, info: LoadPartInfo, work: Promise<T>, failNote: string): Promise<T> {
    const task = this.add(id, info);
    task.start();
    work.then(
      () => task.done(),
      () => task.fail(failNote),
    );
    return work;
  }

  /**
   * Registers a part made of items asked for one by one. It loads while any is still on its way and is done when all are in,
   * and loads again when one more is asked for later, as a car model does the first time its kind of car comes near.
   */
  counter(id: string, info: LoadPartInfo, failNote: string): LoadCounter {
    this.add(id, info);
    const part = this.list.at(-1)!;
    const count = { settled: 0, asked: 0 };
    part.count = count;
    const update = () => {
      part.progress = count.asked ? count.settled / count.asked : 1;
      this.set(part, count.settled < count.asked ? LoadStatus.LOADING : LoadStatus.DONE);
    };
    return {
      ask: () => {
        count.asked++;
        update();
      },
      settle: failed => {
        if (count.settled >= count.asked) return;
        count.settled++;
        if (failed) part.failure = failNote;
        update();
      },
    };
  }

  /**
   * Registers steps that run one after another, all at once so the bar counts them from the start. `begin` starts one and
   * finishes the one before; `finish` finishes the last.
   */
  steps(list: readonly (LoadPartInfo & { id: string })[]): LoadSteps {
    const tasks = new Map(list.map(s => [s.id, this.add(s.id, s)] as const));
    let running: LoadTask | null = null;
    return {
      begin: id => {
        running?.done();
        running = tasks.get(id) ?? null;
        if (!running) throw new Error(`Loader: no step ${id}`);
        running.start();
      },
      finish: () => {
        running?.done();
        running = null;
      },
    };
  }

  /** Calls `listener` after every change; returns the call that stops it. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private set(part: LoadPart, status: LoadStatus) {
    if (status === LoadStatus.LOADING && part.status !== LoadStatus.LOADING) this.startedAt.set(part.id, this.now());
    if (status === LoadStatus.LOADING && part.count === null) part.progress = 0;
    if (status === LoadStatus.DONE || status === LoadStatus.FAILED) {
      // a part settled without being started (done straight away) took no time
      part.ms = this.now() - (this.startedAt.get(part.id) ?? this.now());
      part.progress = 1;
    }
    part.status = status;
    this.changed();
  }

  private changed() {
    for (const listener of this.listeners) listener();
  }
}
