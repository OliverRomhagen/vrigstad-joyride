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
/** a move this far in one frame (m) is no step: starting over at Torget, say, which is no landing either */
const JUMPED_TO_M = 5;

/** What it reads of you on foot. */
type Walker = Pick<PlayerState, 'x' | 'z' | 'y' | 'vy' | 'floor' | 'speed' | 'phase'>;

export class StepSound {
  private lastPhase = 0;
  private wasInAir = false;
  /** how fast you were falling the last frame you were in the air (m/s, below 0 is down) */
  private fallMs = 0;
  private isFollowing = false;
  /** no footfall until the walk cycle passes this, after a landing */
  private quietUntil = -Infinity;
  private lastX = 0;
  private lastZ = 0;
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };
  private readonly shares = { [GAME_INPUT.IMPACT]: 0 };

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** what the ground at (x, z) is laid with */
    private readonly surfaceAt: (x: number, z: number) => Surface,
    /** whether (x, z) is in water */
    private readonly inWater: (x: number, z: number) => boolean,
  ) {}

  /** Once a frame: `walker` is you on foot, or null in a car. No steps under the pause menu. */
  update(walker: Readonly<Walker> | null, paused: boolean) {
    if (!walker || paused) {
      this.isFollowing = false; // the walk picks up afresh, rather than stepping for what moved meanwhile
      return;
    }
    const inAir = walker.y > walker.floor;
    if (Math.hypot(walker.x - this.lastX, walker.z - this.lastZ) > JUMPED_TO_M) this.isFollowing = false;
    if (this.isFollowing) {
      if (this.wasInAir && !inAir) {
        if (this.fallMs < -LAND_FROM_MS) {
          this.step(walker, Math.min(1, -this.fallMs / HARDEST_LANDING_MS), true);
          this.quietUntil = walker.phase + QUIET_AFTER_LANDING_RAD;
        }
      } else if (
        !inAir &&
        walker.speed > 0 &&
        walker.phase > this.quietUntil &&
        footLanded(this.lastPhase, walker.phase)
      )
        this.step(walker, stepWeight(walker.speed), false);
    }
    this.isFollowing = true;
    this.lastX = walker.x;
    this.lastZ = walker.z;
    this.lastPhase = walker.phase;
    this.wasInAir = inAir;
    if (inAir) this.fallMs = walker.vy;
  }

  private step(walker: Readonly<Walker>, weight: number, isLanding: boolean) {
    const { at, shares } = this;
    const ground = stepGround({
      wet: walker.floor === 0 && this.inWater(walker.x, walker.z),
      onCar: walker.floor > 0,
      surface: this.surfaceAt(walker.x, walker.z),
    });
    at.x = walker.x;
    at.z = walker.z;
    at.y = this.groundAt(walker.x, walker.z) + walker.floor;
    shares[GAME_INPUT.IMPACT] = weight;
    // a landing on the ground is its own thump; on a car's roof or in water the step's own sound, at its hardest
    const id =
      isLanding && ground !== StepGround.METAL && ground !== StepGround.WATER ? SOUND.STEP_LAND : STEP_SOUND[ground];
    this.player.play(id, shares, at);
  }
}
