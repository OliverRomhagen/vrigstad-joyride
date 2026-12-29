// The pixel ratio drops when frames run slow and comes back when it can (#2637): drawing fewer pixels is the cheapest
// thing to give up, and only helps when the GPU is what's slow. Plain numbers, no DOM, so the tests feed it made-up frames.

const MIN_PIXEL_RATIO = 1; // below a CSS pixel the village goes mushy
const STEP = 0.25;
const SLOW_FPS = 50;
const FAST_FPS = 57; // a 60 Hz screen keeping up: far enough over SLOW_FPS that it doesn't flip back and forth
const WINDOW_MS = 1000; // frames are judged this much at a time
const STALL_MS = 1000; // a longer frame is a hidden tab or a load, not the game's speed
const SLOW_WINDOWS = 2; // slow windows in a row before a step down
const FAST_WINDOWS = 5; // fast windows in a row before a step up
const MAX_FAST_WINDOWS = 80; // the most that wait grows to, after steps up that didn't hold
const WORK_SHARE = 0.75; // our own work over this share of the frame: the CPU is the limit, and fewer pixels won't help
const HELP_GAIN = 1.1; // at the floor, fps must have risen this much, or the pixels weren't the limit
const HOLD_WINDOWS = 60; // after pixels that didn't help, no new try for this long; it doubles each time

export class AdaptivePixelRatio {
  private current: number;
  private readonly floor: number;
  private ms = 0; // this window's frame time, work and frames
  private work = 0;
  private frames = 0;
  private slow = 0; // windows in a row
  private fast = 0;
  private fastNeeded = FAST_WINDOWS;
  private sinceUp = Number.POSITIVE_INFINITY; // windows since the last step up
  private before: { ratio: number; fps: number } | null = null; // where this run of steps down began
  private hold = 0; // windows left before steps down are tried again
  private nextHold = HOLD_WINDOWS;

  /** `top` is the ratio the game started at, which it never passes. */
  constructor(private readonly top: number) {
    this.current = top;
    this.floor = Math.min(top, MIN_PIXEL_RATIO); // a screen under 1x (zoomed out) stays as it is
  }

  /** The ratio to draw at. */
  get ratio(): number {
    return this.current;
  }

  /** A frame that took `frameMs` since the last one, `workMs` of it in our own code. */
  push(frameMs: number, workMs: number): void {
    if (frameMs > STALL_MS) {
      this.ms = this.work = this.frames = 0;
      return;
    }
    this.ms += frameMs;
    this.work += workMs;
    this.frames++;
    if (this.ms < WINDOW_MS) return;
    const fps = (this.frames * 1000) / this.ms,
      cpuBound = this.work >= this.ms * WORK_SHARE;
    this.ms = this.work = this.frames = 0;
    this.judge(fps, cpuBound);
  }

  private judge(fps: number, cpuBound: boolean): void {
    this.sinceUp++;
    if (this.hold > 0) this.hold--;
    if (fps < SLOW_FPS) {
      this.fast = 0;
      if (++this.slow < SLOW_WINDOWS) return;
      this.slow = 0;
      if (cpuBound)
        this.before = null; // another thing is slow now: not what the steps down are judged by
      else if (this.hold === 0) this.stepDown(fps);
      return;
    }
    this.slow = 0;
    this.before = null;
    this.fast = fps >= FAST_FPS ? this.fast + 1 : 0;
    if (this.fast < this.fastNeeded || this.current >= this.top) return;
    this.fast = 0;
    this.sinceUp = 0;
    this.current = Math.min(this.top, this.current + STEP);
  }

  private stepDown(fps: number): void {
    if (this.current > this.floor) {
      // the last step up didn't hold: wait longer before the next, so the picture doesn't keep changing
      if (this.sinceUp <= FAST_WINDOWS) this.fastNeeded = Math.min(MAX_FAST_WINDOWS, this.fastNeeded * 2);
      this.before ??= { ratio: this.current, fps };
      this.current = Math.max(this.floor, this.current - STEP);
      return;
    }
    // at the floor: if it got no faster on the way down (a screen held at 30 Hz), the pixels are given back. Judged only
    // here, not after each step, as vsync can hide a step's gain
    const { before } = this;
    this.before = null;
    if (!before || fps >= before.fps * HELP_GAIN) return;
    this.current = before.ratio;
    this.hold = this.nextHold;
    this.nextHold *= 2;
  }
}
