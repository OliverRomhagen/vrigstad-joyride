// The game's clock (#49): the rules move in steps of one fixed length, whatever the frame rate, so driving, traffic and
// the police play the same at 30, 60 and 144 fps, and the same inputs give the same game. A frame runs as many steps
// as the time since the last one holds, and the page draws between the last two of them.

/** One step of the game's rules (s), and of Rapier's world, which steps with them (physics-world.ts). */
export const STEP_S = 1 / 60;
/**
 * The most steps one frame catches up (4 steps: 67 ms). A longer frame, a stall or a slow device, drops the rest rather
 * than running it all at once, so the game slows down instead of spending the next frame catching up and falling further
 * behind. Below 15 frames a second, game time runs slower than the clock.
 */
export const MAX_STEPS_PER_FRAME = 4;

/** Counts how many fixed steps each frame runs, and how far the frame is between the last step and the next. */
export class FixedStep {
  /** time since the last step that no step has run yet (s), less than a step */
  private carry = 0;

  /** Adds a frame's time (s) and returns how many steps to run for it, 0 when the frame is shorter than what's left of a step. */
  advance(frameS: number): number {
    this.carry = Math.min(this.carry + Math.max(0, frameS), STEP_S * MAX_STEPS_PER_FRAME);
    const steps = Math.floor(this.carry / STEP_S + 1e-9); // 1e-9: three frames of a third of a step make one step, not 0.999…
    this.carry = Math.max(0, this.carry - steps * STEP_S);
    return steps;
  }

  /** How far the frame is from the last step towards the next, 0 to 1: the page draws that far between the two. */
  get alpha(): number {
    return Math.min(1, this.carry / STEP_S);
  }
}

/**
 * The time a step stands for (ms, on the clock `frameMs` is on): the frame's time, less the `stepsAfter` steps the frame
 * still runs after this one and the `alpha` share of a step left over for the next frame (FixedStep.alpha, read after
 * advance). Steps within a frame come STEP_S apart, and the first of a frame one step after the last of the one before,
 * unless the frame ran into MAX_STEPS_PER_FRAME: then it jumps forward by the time dropped.
 */
export function stepTimeMs(frameMs: number, stepsAfter: number, alpha: number): number {
  return frameMs - (stepsAfter + alpha) * STEP_S * 1000;
}
