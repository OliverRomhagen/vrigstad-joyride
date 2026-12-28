// The horn of the car you drive (#130): held H sounds it for as long as you hold it, from behind the car's grille, each
// model with its own (horns.ts). A tap still gives a short honk. Leaving the car or opening a menu stops it at once.
// A car with no horn (the motocross bike, a radio-controlled toy) stays quiet. It reads the car and never writes it.
import type { Car } from '#game/cars';
import { hornSoundFor } from '#game/sim/sounds/library';
import type { WorldPoint } from './place';
import type { PlayingSound, SoundPlayer } from './player';

/** a tap honks at least this long (s): shorter, the contact barely closes and it is heard as a click */
export const MIN_HONK_S = 0.18;
/** the horn sits this share of the car's length ahead of its middle, behind the grille, and this far up (m) */
const NOSE_SHARE = 0.45;
const HORN_UP_M = 0.6;

/** What it reads of a car: which horn it has, and where its nose is. */
type HornCar = Pick<Car, 'x' | 'z' | 'h' | 'type' | 'model'> & { T: Pick<Car['T'], 'lengthM'> };

export class HornSound {
  private voice: PlayingSound | null = null;
  private car: HornCar | null = null;
  private isHeld = false;
  /** the player cut its voice to make room for another sound: it stays silent until the next press, as it always has, but is still blown */
  private isCut = false;
  private startedS = 0;
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** a clock in seconds */
    private readonly now: () => number,
  ) {}

  /** Whether a horn sounds now, for the test hook. */
  get isHonking(): boolean {
    return this.voice !== null && !this.voice.isEnding;
  }

  /** Whether the horn is blown, whether or not a sound plays (sound off, no voice free): what NPCs hear. */
  get isBlown(): boolean {
    return this.car !== null && !!hornSoundFor(this.car);
  }

  /** H went down: `car` is the one you drive, or null on foot, where H puts away what you hold or takes it out again (main.ts) and the horn is silent. */
  press(car: HornCar | null) {
    this.isHeld = true;
    if (!car || this.isHonking) return;
    this.car = car;
    this.isCut = false;
    this.startedS = this.now();
    this.start(car);
  }

  /** H was let go: the horn stops once it has sounded MIN_HONK_S. */
  release() {
    this.isHeld = false;
  }

  /** Once a frame: `car` is the one being driven, or null on foot. */
  update(car: HornCar | null, paused: boolean) {
    if (!this.car) return;
    const isDone = !this.isHeld && this.now() - this.startedS >= MIN_HONK_S;
    if (!car || car !== this.car || paused || isDone) {
      this.voice?.stop();
      this.voice = null;
      this.car = null;
      return;
    }
    // cut by the player to make room for another sound: silent until the next press, but still blown for NPCs to hear
    if (this.voice?.isEnding) {
      this.voice = null;
      this.isCut = true;
    }
    // refused at the press (the context still waking, every voice taken): held, it tries again each frame
    if (!this.voice && !this.isCut) this.start(car);
    else if (this.voice) this.voice.moveTo(this.noseOf(car));
  }

  private start(car: HornCar) {
    const id = hornSoundFor(car);
    if (id) this.voice = this.player.play(id, undefined, this.noseOf(car));
  }

  private noseOf(car: HornCar): WorldPoint {
    const ahead = car.T.lengthM * NOSE_SHARE;
    this.at.x = car.x + Math.sin(car.h) * ahead;
    this.at.z = car.z - Math.cos(car.h) * ahead;
    this.at.y = this.groundAt(this.at.x, this.at.z) + HORN_UP_M;
    return this.at;
  }
}
