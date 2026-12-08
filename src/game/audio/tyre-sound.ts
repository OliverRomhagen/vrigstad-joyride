// The tyres of the car you drive (#580): a squeal that starts as they begin to slide (a drift, a hard stop from speed,
// the throttle against the brake), follows how hard they slide every frame, and dies away as they grip again. It sounds
// from the rear wheels. It reads the car and never writes it, as the drawing does.
import type { Car } from '#game/cars';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { TYRES } from '#game/sim/sounds/library';
import { burnout, type Sliding, tyreSkid } from '#game/sim/sounds/tyres';
import { topSpeedOf } from '#game/sim/upgrades';
import type { WorldPoint } from './place';
import type { PlayingSound, SoundPlayer } from './player';
import type { InputShares } from './voice';

/** frames to wait before asking again for a squeal the player wouldn't start (sound off, the voices full) */
const RETRY_FRAMES = 30;

/** the squeal starts from this much slide, and stops under that much: apart, so it doesn't stutter at the edge */
const START_SKID = 0.08;
const STOP_SKID = 0.03;
/** the rear axle is this far behind the car's middle, and this far above the ground under it (m) */
const AXLE_BEHIND_M = 1.3;
const AXLE_UP_M = 0.3;
/** wheels spinning their hardest against the brake squeal at the pitch of a car at this share of its top speed */
const BURNOUT_PITCH = 0.6;

/** What it reads of a car. */
type TyreCar = Pick<Car, 'type' | 'v' | 'thr' | 'brk' | 'slip' | 'wet' | 'x' | 'z' | 'h' | 'T' | 'mods' | 'limiterOff'>;

export class TyreSound {
  private voice: PlayingSound | null = null;
  private retryIn = 0;
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };
  private readonly sliding: Sliding = { speedMs: 0, throttle: 0, braking: false, slipRad: 0, wet: false };
  private readonly shares: InputShares = { [GAME_INPUT.SKID]: 0, [GAME_INPUT.SPEED]: 0 };

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
  ) {}

  /** Once a frame: `car` is the one being driven, or null on foot. Nothing slides under the pause menu. */
  update(car: TyreCar | null, paused: boolean) {
    const { sliding } = this;
    if (car) {
      sliding.speedMs = car.v;
      sliding.throttle = car.thr;
      sliding.braking = car.brk;
      sliding.slipRad = car.slip;
      sliding.wet = car.wet;
    }
    const skid = car && !paused ? tyreSkid(sliding) : 0;
    if (this.voice?.isEnding) this.voice = null; // taken for a sound that matters more, or cut with the sound off
    if (!car || skid < (this.voice ? STOP_SKID : START_SKID)) {
      this.voice?.stop();
      this.voice = null;
      this.retryIn = 0;
      return;
    }
    const { at, shares } = this;
    const top = topSpeedOf(car);
    shares[GAME_INPUT.SKID] = skid;
    // the pitch is the wheels' speed over the road: the car's, or in a burnout the wheels' own
    shares[GAME_INPUT.SPEED] = Math.max(
      top > 0 ? Math.min(1, Math.abs(car.v) / top) : 0,
      BURNOUT_PITCH * burnout(sliding),
    );
    at.x = car.x - Math.sin(car.h) * AXLE_BEHIND_M;
    at.z = car.z + Math.cos(car.h) * AXLE_BEHIND_M;
    at.y = this.groundAt(car.x, car.z) + AXLE_UP_M;
    if (this.voice) {
      this.voice.setInputs(shares);
      this.voice.moveTo(at);
    } else if (--this.retryIn <= 0) {
      this.voice = this.player.play(TYRES, shares, at);
      if (!this.voice) this.retryIn = RETRY_FRAMES;
    }
  }
}
