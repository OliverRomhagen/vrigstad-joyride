// A drafted person's stride as they are drawn walking: their legs swing by how far the drawn pose has moved since they last
// stood still, so any way they move steps (a walk, an amble about a stop, coming round to someone's side), between the
// game's steps too. Each leg goes forward and back over two steps, highest as they pass each other, the steps shorten as
// they slow, and the legs ease to standing in the frame they stop, starting their next walk from standing. Shared by
// Knallen and Dragen on their round and Plåt-Pelle in his yard; Draugr's creep is his own (knallen-meshes.ts).
import { type CastWalker, swingLegs } from './cast-mesh';

/** How one person walks. */
export interface StrideStyle {
  /** a step's length at their pace (m): each leg swings forward and back over two */
  strideM: number;
  /** each leg swings this far either way at their pace (rad) */
  legSwingRad: number;
  /** their pace, at which steps are full (m/s) */
  paceMs: number;
  /** slower, the steps shorten and swing less, down to this share, so a slow walk takes short quick steps rather than
   * long ones in slow motion */
  shortestStep: number;
  /** their stride cycles at most this fast (rad/s, π a step): a little over their fastest walk's, so with the clock sped
   * up (`time speed`) they still walk with a stride you can see, gliding further each step, rather than legs flickering
   * faster than a frame, which the easing evens out to standing */
  maxStrideRadS: number;
}

const SPEED_SETTLE_PER_S = 4, // how fast the drawn speed they step by follows the real one (1/s)
  SWING_SETTLE_PER_S = 13, // how fast the legs ease to where they should be (1/s): most of the way in about a fifth of a second
  SETTLED_RAD = 0.01, // legs this near together are standing (rad)
  JUMP_M = 2; // moved further than this in a frame, they were put there (a clock set), not walked: no steps for it

/** One walker's stride, made once with them. */
export class CastStride {
  private phase = 0; // where they are in their stride (rad: a step is π)
  private ms = 0; // how fast they're drawn moving (m/s), eased
  private x = Number.NaN; // where they were last drawn; NaN before the first frame, which steps nothing
  private z = Number.NaN;
  private swing = 0; // the legs' swing as drawn (rad)
  private rollAt = 0; // and the roll onto a leg, as drawn (−1 to 1)

  constructor(
    private readonly walker: Pick<CastWalker, 'legs'>,
    private readonly style: Readonly<StrideStyle>,
  ) {}

  /** Swings the legs for being drawn at `at` this frame, `dt` s after the last, and gives how far to lower the walker's
   * root (m) so a foot stays on the ground. */
  step(at: { readonly x: number; readonly z: number }, dt: number): number {
    const { strideM, legSwingRad, paceMs, shortestStep, maxStrideRadS } = this.style,
      moved = Math.hypot(at.x - this.x, at.z - this.z),
      stepping = moved > 0 && moved < JUMP_M, // a jump steps no legs: they ease towards standing, as at a walk's end
      settle = 1 - Math.exp(-dt * SWING_SETTLE_PER_S); // the share of the way there this frame, the same at any frame rate
    this.x = at.x;
    this.z = at.z;
    if (dt > 0) this.ms += ((stepping ? moved / dt : 0) - this.ms) * (1 - Math.exp(-dt * SPEED_SETTLE_PER_S));
    const share = Math.min(1, Math.max(shortestStep, this.ms / paceMs));
    // the stride as a phase, so a step that shortens as they slow keeps its place in it
    if (stepping) this.phase += Math.min((moved / (strideM * share)) * Math.PI, maxStrideRadS * dt);
    else if (Math.abs(this.swing) < SETTLED_RAD) this.phase = 0; // the next walk starts from standing
    // always eased towards where the legs should be, so neither stopping nor setting off again mid-settle snaps them
    this.swing += ((stepping ? Math.sin(this.phase) * legSwingRad * share : 0) - this.swing) * settle;
    this.rollAt += ((stepping ? Math.cos(this.phase) * share : 0) - this.rollAt) * settle;
    return swingLegs(this.walker, this.swing);
  }

  /** How near their pace they're drawn walking, 0 standing to 1. */
  get pace(): number {
    return Math.min(1, this.ms / this.style.paceMs);
  }

  /** Which leg they're on, −1 to 1: furthest onto each as it passes under them, a quarter step after it's furthest out,
   * and 0 standing. A positive roll about z leans them onto the right leg (−x), as Draugr's sway does. */
  get roll(): number {
    return this.rollAt;
  }
}
