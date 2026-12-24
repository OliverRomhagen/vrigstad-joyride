// Where a frame's time goes (#359, docs/console.md step 6): the frame loop laps a clock through the frame, booking the
// time since the last lap to a named section (the traffic, the people, the render), and every second the sections'
// averages and peaks are published for the fps overlay, the `perf` command and the test hook to read. One source, so no
// reader times the frame its own way. It only measures, never changes the game; the clock is passed in, so a test
// feeds it made-up times. Off (outside dev mode) every lap returns at once without reading the clock.
//
// The rules' sections (player to physics) run once a fixed step, and a frame runs 0 to 4 steps (fixed-step.ts): their
// time a frame changes with the frame rate, so the steps a frame are published beside them, and two readings compare
// only at the same rate.

/** What a frame's time is booked to. A system that wants its own line adds it here. */
export const PerfSection = {
  /** you, on foot or driving: the step's controls, collisions and your car's driving model */
  PLAYER: 'player',
  /** the cars that drive themselves, and taking away the ones left far behind */
  TRAFFIC: 'traffic',
  /** the pedestrians' rules */
  PEOPLE: 'people',
  CATS: 'cats',
  POLICE: 'police',
  /** Rapier's world, once it has loaded */
  PHYSICS: 'physics',
  /** placing the cars' meshes between two steps, their lamps, suspension and drivers, the garage, the bike */
  CAR_MESHES: 'car-meshes',
  /** remembering where the pedestrians, cats and cars were before each step, and posing the crowd and cats between two */
  CROWD_MESHES: 'crowd-meshes',
  /** the street lamps, the lit windows and their light on the ground, for the time of day */
  LIGHTS: 'lights',
  /** the marks where E does something, smoke, banknotes and confetti, and the drift's sparks, skid marks and tyre smoke */
  EFFECTS: 'effects',
  /** the ragdolls and the weapons */
  RAGDOLLS: 'ragdolls',
  /** following the camera and the car with the sounds */
  AUDIO: 'audio',
  /** the light for the time of day, and placing the camera */
  CAMERA: 'camera',
  /** the HUD, the prompt, the street sign and the minimap */
  HUD: 'hud',
  /** around three's draw: the scene's matrices, and with the cel-shaded style on, its walk that swaps the materials and readies the ink, and putting them back after */
  SCENE_WALK: 'scene-walk',
  /** three's own render, on the CPU: culling, sorting, the shadow pass and handing the draws to the GPU, not the GPU's time */
  RENDER: 'render',
  /** the rest: the clock, the day, the trisslott, the yard's gate and dog */
  OTHER: 'other',
} as const;
export type PerfSection = (typeof PerfSection)[keyof typeof PerfSection];

const SECTIONS: readonly PerfSection[] = Object.values(PerfSection);
const INDEX = Object.fromEntries(SECTIONS.map((s, i) => [s, i])) as Record<PerfSection, number>;

/** How long the frames are averaged over before the sections are published (ms). */
export const PERF_WINDOW_MS = 1000;

/** One section over the last published window. */
export interface PerfLine {
  section: PerfSection;
  /** its average time a frame (ms) */
  ms: number;
  /** its longest time in one frame (ms) */
  peakMs: number;
}

/**
 * The sections' times this frame, and their sums over the window, in arrays made once, so timing allocates nothing per
 * frame. A frame runs `startFrame`, then a `lap` after each section's work, then `endFrame`; a frame that never ends
 * (drawn while paused) is dropped by the next `startFrame`.
 */
export class Perf {
  private readonly now: () => number;
  private readonly isOn: boolean;
  private readonly frameMs = new Float64Array(SECTIONS.length);
  private readonly totalMs = new Float64Array(SECTIONS.length);
  private readonly peakMs = new Float64Array(SECTIONS.length);
  private frames = 0;
  private steps = 0; // the fixed steps the window's frames ran
  private windowStart = -1; // when the window began (ms); -1 before the first frame ends
  private frameOpen = false; // a frame started and hasn't ended
  private published: readonly PerfLine[] = [];
  private publishedSteps = 0;

  /** `now` is the clock (ms, performance.now in the page). Off, nothing is measured. */
  constructor(now: () => number, on: boolean) {
    this.now = now;
    this.isOn = on;
  }

  /** Whether frames are measured. */
  get on() {
    return this.isOn;
  }

  /**
   * Starts a frame's timing and returns the time (ms) the first lap counts from. A frame before it that didn't end (drawn
   * while paused) is dropped, and so is the window it would have joined: the next window starts with this frame, rather
   * than averaging the frames before a pause with the ones after it.
   */
  startFrame(): number {
    if (!this.isOn) return 0;
    if (this.frameOpen) this.restartWindow();
    this.frameOpen = true;
    this.frameMs.fill(0);
    return this.now();
  }

  /** Books the time since `since` (ms) to `section`, and returns now, for the next lap to count from. */
  lap(section: PerfSection, since: number): number {
    if (!this.isOn) return 0;
    const t = this.now();
    this.frameMs[INDEX[section]] += t - since;
    return t;
  }

  /** Adds the frame, which ran `steps` fixed steps, to the window, and publishes the window once it is PERF_WINDOW_MS long. */
  endFrame(steps: number): void {
    if (!this.isOn) return;
    this.frameOpen = false;
    const t = this.now();
    if (this.windowStart < 0) this.windowStart = t;
    for (let i = 0; i < SECTIONS.length; i++) {
      this.totalMs[i] += this.frameMs[i];
      if (this.frameMs[i] > this.peakMs[i]) this.peakMs[i] = this.frameMs[i];
    }
    this.frames++;
    this.steps += steps;
    if (t - this.windowStart < PERF_WINDOW_MS) return;
    this.published = SECTIONS.map((section, i) => ({
      section,
      ms: this.totalMs[i] / this.frames,
      peakMs: this.peakMs[i],
    })).sort((a, b) => b.ms - a.ms);
    this.publishedSteps = this.steps / this.frames;
    this.restartWindow();
    this.windowStart = t;
  }

  private restartWindow() {
    this.totalMs.fill(0);
    this.peakMs.fill(0);
    this.frames = 0;
    this.steps = 0;
    this.windowStart = -1;
  }

  /** Every section over the last published window, costliest first; empty before a window has been measured. */
  get sections(): readonly PerfLine[] {
    return this.published;
  }

  /** The fixed steps a frame ran on average over the last published window: the rules' sections are per frame at this. */
  get stepsPerFrame(): number {
    return this.publishedSteps;
  }
}

/** The `count` costliest sections as one short line, `render 4.1 · people 1.2 · …` (ms a frame); '' before a window. */
export function topLine(lines: readonly PerfLine[], count: number): string {
  return lines
    .slice(0, count)
    .map(l => `${l.section} ${l.ms.toFixed(1)}`)
    .join(' · ');
}
