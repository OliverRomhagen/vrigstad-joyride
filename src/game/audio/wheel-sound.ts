// The wheels of the car you drive, beside its squeal (tyre-sound.ts): a burst tyre thumping from its corner once a turn
// (#1188), and the car wading through water, with a splash as it drives in (#1189). It reads the car and never writes it.
import { type Car, NO_FLAT, WHEEL, type Wheel } from '#game/cars';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND, type SoundId } from '#game/sim/sounds/library';
import { splashHardness, wadeSpeed, wheelTurns } from '#game/sim/sounds/wheels';
import type { WorldPoint } from './place';
import type { PlayingSound, SoundPlayer } from './player';
import type { InputShares } from './voice';

/** frames to wait before asking again for a loop the player wouldn't start (sound off, the voices full) */
const RETRY_FRAMES = 30;
/**
 * the flat thumps from this speed (m/s), and stops under the second: slower, its wheel turns slower than the thump can
 * (wheels.ts). Apart, so a car crawling at the edge doesn't build a new voice every frame
 */
const FLAT_FROM_MS = 2;
const FLAT_UNTIL_MS = 1.6;
/** the water is heard from this speed (m/s), and until it slows under the second: a car standing in it is quiet */
const WADE_FROM_MS = 0.4;
const WADE_UNTIL_MS = 0.2;
/**
 * how long a car is out of the water before it counts as dry (s): its middle crossing a jagged shore back and forth
 * neither restarts the wading nor splashes again
 */
const SHORE_S = 0.35;
/** a wheel's middle is this share of the car's length ahead of or behind its middle, and its width out to the side */
const AXLE_SHARE = 0.3;
const TRACK_SHARE = 0.42;
/** the wheels and the water are heard this far above the ground (m) */
const WHEEL_UP_M = 0.3;

/** What it reads of a car. */
type WheelCar = Pick<Car, 'x' | 'z' | 'h' | 'v' | 'wet' | 'flat' | 'T'>;

const FRONT_WHEELS: readonly number[] = [WHEEL.FRONT_LEFT, WHEEL.FRONT_RIGHT];
const LEFT_WHEELS: readonly number[] = [WHEEL.FRONT_LEFT, WHEEL.REAR_LEFT];

/** One loop that follows the car while its condition holds, asked for again now and then if it wouldn't start. */
class Loop {
  private voice: PlayingSound | null = null;
  private retryIn = 0;

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    private readonly id: SoundId,
  ) {}

  /** Whether it plays now, or is still being asked for. */
  get playing(): boolean {
    return this.voice !== null && !this.voice.isEnding;
  }

  /** Keeps it playing with these inputs at `at`, or starts it. */
  follow(shares: InputShares, at: Readonly<WorldPoint>) {
    if (this.voice?.isEnding) this.voice = null; // taken for a sound that matters more, or cut with the sound off
    if (this.voice) {
      this.voice.setInputs(shares);
      this.voice.moveTo(at);
      return;
    }
    if (--this.retryIn > 0) return;
    this.voice = this.player.play(this.id, shares, at);
    if (!this.voice) this.retryIn = RETRY_FRAMES;
  }

  /** Lets it die away by its own release. */
  stop() {
    this.voice?.stop();
    this.voice = null;
    this.retryIn = 0;
  }
}

export class WheelSound {
  private readonly flat: Loop;
  private readonly wade: Loop;
  // the car last frame, and when it was last in the water, on `now`'s clock (s): driving in is a splash, being put
  // there isn't
  private car: WheelCar | null = null;
  private wetAtS = Number.NEGATIVE_INFINITY;
  private readonly flatShares: InputShares = { [GAME_INPUT.WHEEL]: 0 };
  private readonly wadeShares: InputShares = { [GAME_INPUT.SPEED]: 0 };
  private readonly flatAt: WorldPoint = { x: 0, y: 0, z: 0 };
  private readonly wadeAt: WorldPoint = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** the time (s), for how long a car has been out of the water */
    private readonly now: () => number,
  ) {
    this.flat = new Loop(player, SOUND.FLAT_TYRE);
    this.wade = new Loop(player, SOUND.WADE);
  }

  /** Once a frame: `car` is the one being driven, or null on foot. Nothing turns under the pause menu. */
  update(car: WheelCar | null, paused: boolean) {
    const speed = car ? Math.abs(car.v) : 0;
    const going = car && !paused ? car : null;
    const nowS = this.now();
    const wasDry = nowS - this.wetAtS >= SHORE_S;
    if (car?.wet) this.wetAtS = nowS;
    const justWet = nowS - this.wetAtS < SHORE_S;
    this.thump(going, speed);
    this.wading(going, speed, justWet);
    // into the water from the shore, in the same car: not a car put back in the lake, nor one you got into there
    if (going?.wet && wasDry && going === this.car)
      this.player.play(SOUND.SPLASH, { [GAME_INPUT.IMPACT]: splashHardness(speed) }, this.middleOf(going, this.wadeAt));
    this.car = car;
  }

  // the burst tyre, while the car rolls fast enough for its wheel to keep time with the thump
  private thump(car: WheelCar | null, speed: number) {
    if (!car || car.flat === NO_FLAT || speed < (this.flat.playing ? FLAT_UNTIL_MS : FLAT_FROM_MS)) {
      this.flat.stop();
      return;
    }
    this.flatShares[GAME_INPUT.WHEEL] = wheelTurns(speed);
    this.flat.follow(this.flatShares, this.wheelAt(car, car.flat, this.flatAt));
  }

  // the water, while the car moves through it: started only in it, kept a moment after it leaves
  private wading(car: WheelCar | null, speed: number, justWet: boolean) {
    if (
      !car ||
      !(this.wade.playing ? justWet : car.wet) ||
      speed < (this.wade.playing ? WADE_UNTIL_MS : WADE_FROM_MS)
    ) {
      this.wade.stop();
      return;
    }
    this.wadeShares[GAME_INPUT.SPEED] = wadeSpeed(speed);
    this.wade.follow(this.wadeShares, this.middleOf(car, this.wadeAt));
  }

  // a wheel's corner: ahead along (sin h, −cos h) for the front ones, and to the left along (−cos h, −sin h)
  private wheelAt(car: WheelCar, wheel: Wheel, at: WorldPoint): WorldPoint {
    const ahead = (FRONT_WHEELS.includes(wheel) ? 1 : -1) * car.T.lengthM * AXLE_SHARE;
    const left = (LEFT_WHEELS.includes(wheel) ? 1 : -1) * car.T.widthM * TRACK_SHARE;
    at.x = car.x + Math.sin(car.h) * ahead - Math.cos(car.h) * left;
    at.z = car.z - Math.cos(car.h) * ahead - Math.sin(car.h) * left;
    at.y = this.groundAt(at.x, at.z) + WHEEL_UP_M;
    return at;
  }

  private middleOf(car: WheelCar, at: WorldPoint): WorldPoint {
    at.x = car.x;
    at.z = car.z;
    at.y = this.groundAt(car.x, car.z) + WHEEL_UP_M;
    return at;
  }
}
