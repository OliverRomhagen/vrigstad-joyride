// Your footsteps (#1411): a step at each footfall of the walk cycle, sounding of what you step on, heavier as you run,
// and a thump as you land from a jump. Heard from your feet. It reads you and the ground, and never writes them.
import type { PlayerState } from '#game/player';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND, STEP_SOUND } from '#game/sim/sounds/library';
import {
  footLanded,
  HARDEST_LANDING_MS,
  LAND_FROM_MS,
  StepGround,
  stepGround,
  stepWeight,
} from '#game/sim/sounds/steps';
import type { Surface } from '#world/data';
import type { WorldPoint } from './place';
import type { SoundPlayer } from './player';

/**
 * after a landing the feet keep quiet this far into the walk cycle (rad): about a tenth of a second running, so the
 * cycle, which ran on in the air, doesn't put a step on top of the landing's thump
 */
const QUIET_AFTER_LANDING_RAD = 1.6;
const TAU = Math.PI * 2;
/** a move this far in one frame (m) is no step: starting over at Torget, say, which is no landing either */
const JUMPED_TO_M = 5;
/** swimming (#92), each stroke is a wading step's slosh this hard, once a stroke cycle (2π of the phase) */
const STROKE_WEIGHT = 0.3;
/** falling into water is a car's splash at this share of how hard you landed: a person is lighter than a car */
const SPLASH_SHARE = 0.6;

/** What it reads of you on foot. */
type Walker = Pick<PlayerState, 'x' | 'z' | 'y' | 'floor' | 'landedMs' | 'speed' | 'phase' | 'swimming'>;

export class StepSound {
  private lastPhase = 0;
  private wasInAir = false;
  /** you were on foot last frame too, so this frame's move and touchdown follow on from it, rather than starting afresh */
  private isFollowing = false;
  /**
   * no footfall until the walk cycle passes this, after a landing. Cleared once the cycle runs back (standing still
   * eases it towards 0) or the walk starts afresh, since it counts on the cycle running on from the landing
   */
  private quietUntil = -Infinity;
  private lastX = 0;
  private lastZ = 0;
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };
  private readonly shares = { [GAME_INPUT.IMPACT]: 0 };
  private heardCount = 0;

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** what the ground at (x, z) is laid with */
    private readonly surfaceAt: (x: number, z: number) => Surface,
    /** whether (x, z) is in water */
    private readonly inWater: (x: number, z: number) => boolean,
    /** whether you'd swim at (x, z) (#92): landing there splashes. Asked, as you swim only from the step after you land */
    private readonly swimsAt: (x: number, z: number) => boolean,
  ) {}

  /** the footsteps and landings that started a sound so far, for the smoke tests */
  get heard() {
    return this.heardCount;
  }

  /** Once a frame: `walker` is you on foot, or null in a car. No steps under the pause menu. */
  update(walker: Readonly<Walker> | null, paused: boolean) {
    if (!walker || paused) {
      this.isFollowing = false; // the walk picks up afresh, rather than stepping for what moved meanwhile
      return;
    }
    const inAir = walker.y > walker.floor;
    // pulling yourself up onto a car: neither in the air nor on it. No steps on the way up, and the grab is no landing
    const climbing = walker.y < walker.floor;
    if (Math.hypot(walker.x - this.lastX, walker.z - this.lastZ) > JUMPED_TO_M) this.isFollowing = false;
    this.endQuietOnRestart(walker);
    if (this.isFollowing && !climbing) {
      if (this.wasInAir && !inAir) this.land(walker);
      else if (!inAir) this.footfall(walker);
    }
    this.isFollowing = true;
    this.lastX = walker.x;
    this.lastZ = walker.z;
    this.lastPhase = walker.phase;
    this.wasInAir = inAir;
  }

  /**
   * The quiet after a landing ends as the walk starts over: you stopped (the cycle eases back towards 0, and after a
   * minute stands still at the smallest number there is), or it picked up afresh.
   */
  private endQuietOnRestart(walker: Readonly<Walker>) {
    if (!this.isFollowing || walker.speed === 0 || walker.phase < this.lastPhase) this.quietUntil = -Infinity;
  }

  /** Touching down: a thump as hard as the fall, if it was a fall, and the feet quiet a moment after it. */
  private land(walker: Readonly<Walker>) {
    // the speed hop() landed you at (player.ts), not the last frame's: it may land you several fixed steps after it
    if (walker.landedMs >= -LAND_FROM_MS) return;
    this.step(walker, Math.min(1, -walker.landedMs / HARDEST_LANDING_MS), true);
    this.quietUntil = walker.phase + QUIET_AFTER_LANDING_RAD;
  }

  /** On the ground: a step as a foot comes down, unless the feet keep quiet after a landing. */
  private footfall(walker: Readonly<Walker>) {
    if (walker.swimming) {
      const stroke = walker.speed > 0 && Math.floor(walker.phase / TAU) > Math.floor(this.lastPhase / TAU);
      if (stroke) this.step(walker, STROKE_WEIGHT, false);
      return;
    }
    if (walker.speed <= 0 || walker.phase <= this.quietUntil || !footLanded(this.lastPhase, walker.phase)) return;
    // how hard by the gait the walk chose its speed for, which it did from where you stood before this move: the
    // footfall that crosses the shore is still wading's pace (loop.ts)
    this.step(walker, stepWeight(walker.speed, walker.floor === 0 && this.inWater(this.lastX, this.lastZ)), false);
  }

  private isWading(walker: Readonly<Walker>) {
    return walker.floor === 0 && this.inWater(walker.x, walker.z);
  }

  private step(walker: Readonly<Walker>, weight: number, isLanding: boolean) {
    const { at, shares } = this;
    const ground = stepGround({
      wet: this.isWading(walker),
      onCar: walker.floor > 0,
      surface: this.surfaceAt(walker.x, walker.z),
    });
    at.x = walker.x;
    at.z = walker.z;
    at.y = this.groundAt(walker.x, walker.z) + walker.floor;
    const splash = isLanding && walker.floor === 0 && this.swimsAt(walker.x, walker.z); // into water deep enough to swim; shallow sloshes
    shares[GAME_INPUT.IMPACT] = splash ? weight * SPLASH_SHARE : weight;
    // a landing on the ground is its own thump, where you swim a splash; on a car's roof or in shallow water the step's
    // own sound, at its hardest
    const id = splash
      ? SOUND.SPLASH
      : isLanding && ground !== StepGround.METAL && ground !== StepGround.WATER
        ? SOUND.STEP_LAND
        : STEP_SOUND[ground];
    if (this.player.play(id, shares, at)) this.heardCount++;
  }
}
