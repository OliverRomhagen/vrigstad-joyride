// A recording of frame times for the fps overlay (#57): ten seconds of frames, summed up as one line to paste, so two
// renderers can be compared on a phone. Plain numbers, no DOM, as frame-stats.ts beside it and for the same reason.

/** How long a recording runs (s). */
export const RECORDING_S = 10;
/** Frames a recording has room for: RECORDING_S at 240 Hz. A faster screen ends it early. */
export const RECORDING_FRAMES_MAX = RECORDING_S * 240;

/**
 * The value `p` percent of the way up the samples in order (0 to 100), between two samples where it falls between
 * them: 50 is the median. 0 with no samples. Sorts a copy, so it's for the end of a recording, not for every frame.
 */
export function percentile(samples: ArrayLike<number>, p: number): number {
  const sorted = Float64Array.from(samples).sort();
  if (!sorted.length) return 0;
  const rank = (Math.min(100, Math.max(0, p)) / 100) * (sorted.length - 1),
    below = Math.floor(rank),
    above = Math.min(below + 1, sorted.length - 1);
  return sorted[below] + (sorted[above] - sorted[below]) * (rank - below);
}

/** What a recording found. */
export interface FrameSummary {
  frames: number;
  /** the median time from one frame to the next (ms) */
  medianMs: number;
  /** 95 frames in 100 came within this long of the one before (ms) */
  p95Ms: number;
  /** the median time the game's own code took in a frame (ms) */
  workMs: number;
  /** the median draw calls in a frame */
  calls: number;
}

/** What drew the recorded frames. */
export interface RenderFacts {
  /** `webgl`, or the backend of ?lab=webgpu's renderer: `webgpu` or `webgl2` */
  renderer: string;
  pixelRatio: number;
  /** the canvas's drawing buffer (pixels) */
  width: number;
  height: number;
}

/** A recording as one line to paste beside another renderer's. */
export function summaryLine(facts: RenderFacts, s: FrameSummary): string {
  return (
    `${facts.renderer} · dpr ${+facts.pixelRatio.toFixed(2)} · ${facts.width}×${facts.height} · ${s.frames} frames · ` +
    `median ${s.medianMs.toFixed(1)} ms · p95 ${s.p95Ms.toFixed(1)} ms · work ${s.workMs.toFixed(1)} ms · ${Math.round(s.calls)} calls`
  );
}

/** Frames kept for RECORDING_S from `start`, in arrays made once, so recording allocates nothing per frame. */
export class FrameRecording {
  private readonly ms: Float32Array;
  private readonly work: Float32Array;
  private readonly calls: Uint32Array;
  private count = 0;
  private endsAt = -1; // when the recording ends (ms); -1 while none runs

  constructor(capacity = RECORDING_FRAMES_MAX) {
    this.ms = new Float32Array(capacity);
    this.work = new Float32Array(capacity);
    this.calls = new Uint32Array(capacity);
  }

  /** Whether a recording runs. */
  get running() {
    return this.endsAt >= 0;
  }

  /** Starts a recording at `now` (ms, performance.now), dropping the one before. */
  start(now: number): void {
    this.count = 0;
    this.endsAt = now + RECORDING_S * 1000;
  }

  /** Ends a recording before its time is up; its frames stay for `summary`. */
  stop(): void {
    this.endsAt = -1;
  }

  /** Whole seconds left at `now`, rounded up; 0 when none runs. */
  secondsLeft(now: number): number {
    return this.running ? Math.max(0, Math.ceil((this.endsAt - now) / 1000)) : 0;
  }

  /**
   * Records a frame that ended at `now`, `frameMs` after the one before, with `workMs` of our own work and `calls` draw
   * calls. Returns true when that ended the recording: its time is up, or it is full.
   */
  push(now: number, frameMs: number, workMs: number, calls: number): boolean {
    if (!this.running) return false;
    this.ms[this.count] = frameMs;
    this.work[this.count] = workMs;
    this.calls[this.count] = calls;
    this.count++;
    if (now < this.endsAt && this.count < this.ms.length) return false;
    this.endsAt = -1;
    return true;
  }

  /** What the frames recorded so far add up to. */
  summary(): FrameSummary {
    const n = this.count;
    return {
      frames: n,
      medianMs: percentile(this.ms.subarray(0, n), 50),
      p95Ms: percentile(this.ms.subarray(0, n), 95),
      workMs: percentile(this.work.subarray(0, n), 50),
      calls: percentile(this.calls.subarray(0, n), 50),
    };
  }
}
