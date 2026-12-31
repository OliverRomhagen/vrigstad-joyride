// A recording of frame times for the fps overlay (#57): ten seconds of frames, summed up as one line to paste, so two
// renderers can be compared on a phone. Plain numbers, no DOM, as frame-stats.ts beside it and for the same reason.
import type { RendererKind } from './renderer-kind';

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
  renderer: RendererKind;
  /** the pixel ratio the frames were drawn at, the highest if it changed while recording */
  pixelRatio: number;
  /** the lowest, when the ratio changed while recording (sim/pixel-ratio.ts) */
  lowestPixelRatio?: number;
  /** the canvas's drawing buffer (pixels) */
  width: number;
  height: number;
}

const dprRange = ({ pixelRatio: high, lowestPixelRatio: low = high }: RenderFacts) =>
  low < high ? `${+low.toFixed(2)}–${+high.toFixed(2)}` : `${+high.toFixed(2)}`;

/** A recording as one line to paste beside another renderer's. */
export function summaryLine(facts: RenderFacts, s: FrameSummary): string {
  return (
    `${facts.renderer} · dpr ${dprRange(facts)} · ${facts.width}×${facts.height} · ${s.frames} frames · ` +
    `median ${s.medianMs.toFixed(1)} ms · p95 ${s.p95Ms.toFixed(1)} ms · work ${s.workMs.toFixed(1)} ms · ${Math.round(s.calls)} calls`
  );
}

/**
 * Frames kept until they add up to RECORDING_S, in arrays made once, so recording allocates nothing per frame. It counts
 * the frames' own times, not the clock: a frame that isn't timed (the game paused) isn't pushed, so a pause neither
 * uses up the recording nor ends it with too few frames.
 */
export class FrameRecording {
  private readonly ms: Float32Array;
  private readonly work: Float32Array;
  private readonly calls: Uint32Array;
  private count = 0;
  private timedMs = 0; // the recorded frames' times added up (ms)
  private isRunning = false;

  constructor(capacity = RECORDING_FRAMES_MAX) {
    this.ms = new Float32Array(capacity);
    this.work = new Float32Array(capacity);
    this.calls = new Uint32Array(capacity);
  }

  /** Whether a recording runs. */
  get running() {
    return this.isRunning;
  }

  /** Starts a recording, dropping the one before. */
  start(): void {
    this.count = 0;
    this.timedMs = 0;
    this.isRunning = true;
  }

  /** Ends a recording before its time is up; its frames stay for `summary`. */
  stop(): void {
    this.isRunning = false;
  }

  /** Whole seconds of frames still to record, rounded up; 0 when none runs. */
  secondsLeft(): number {
    return this.isRunning ? Math.max(0, Math.ceil((RECORDING_S * 1000 - this.timedMs) / 1000)) : 0;
  }

  /**
   * Records a frame that came `frameMs` after the one before, with `workMs` of our own work and `calls` draw calls.
   * Returns true when that ended the recording: its frames add up to RECORDING_S, or it is full.
   */
  push(frameMs: number, workMs: number, calls: number): boolean {
    if (!this.isRunning) return false;
    this.ms[this.count] = frameMs;
    this.work[this.count] = workMs;
    this.calls[this.count] = calls;
    this.count++;
    this.timedMs += frameMs;
    if (this.timedMs < RECORDING_S * 1000 && this.count < this.ms.length) return false;
    this.isRunning = false;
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
