// The tyres of the car you drive (#580): a squeal that starts as they begin to slide (a drift, a hard stop from speed,
// the throttle against the brake), follows how hard they slide every frame, and dies away as they grip again. It sounds
// from the rear wheels. It reads the car and never writes it, as the drawing does. Other cars' tyres play through the
// same class, one per car heard (other-cars.ts).
import type { Car } from '#game/cars';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND, type SoundId } from '#game/sim/sounds/library';
import {
  burnout,
  type Sliding,
  squealPitch,
  TURBO_SPARK,
  type TurboSpark,
  TyreGround,
  turboCharge,
  turboSpark,
  tyreGround,
  tyreSkid,
} from '#game/sim/sounds/tyres';
import { topSpeedOf } from '#game/sim/upgrades';
import { Locomotion } from '#game/sim/vehicle-spec';
import type { Surface } from '#world/data';
import type { Rnd } from '#world/random';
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
export type TyreCar = Pick<
  Car,
  'type' | 'v' | 'thr' | 'brk' | 'slip' | 'wet' | 'drift' | 'charge' | 'x' | 'z' | 'h' | 'T' | 'mods' | 'limiterOff'
>;

export class TyreSound<C extends TyreCar = TyreCar> {
  private voice: PlayingSound | null = null;
  private retryIn = 0;
  /** this slide's own character, 0 to 1, rolled as it starts */
  private tread = 0.5;
  private isRolled = false;
  /** the spark the drift had reached last frame: the exhaust backfires as it steps up */
  private lastSpark: TurboSpark = TURBO_SPARK.NONE;
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };
  private readonly sliding: Sliding = { speedMs: 0, throttle: 0, braking: false, slipRad: 0, wet: false, chargeS: 0 };
  private readonly shares: InputShares = {
    [GAME_INPUT.SKID]: 0,
    [GAME_INPUT.SPEED]: 0,
    [GAME_INPUT.THROTTLE]: 0,
    [GAME_INPUT.TREAD]: 0.5,
    [GAME_INPUT.CHARGE]: 0,
    [GAME_INPUT.SPARK]: 0,
    [GAME_INPUT.HARD]: 1,
    [GAME_INPUT.GRAVEL]: 0,
    [GAME_INPUT.GRASS]: 0,
  };

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** what the ground at (x, z) is laid with */
    private readonly surfaceAt: (x: number, z: number) => Surface,
    /** rolls each slide's own character: a stream of its own, as it rolls during play */
    private readonly rnd: Rnd,
    /** the squeal it plays: the car you drive's, or another car's (other-cars.ts) */
    private readonly sound: SoundId = SOUND.TYRES,
    /** whether the car's braking is a hard stop that squeals: traffic slowing for a queue isn't (other-cars.ts) */
    private readonly locksWheels: (car: C) => boolean = car => car.brk,
  ) {}

  /** Once a frame: `car` is the one being driven, or null on foot. Nothing slides under the pause menu. */
  update(car: C | null, paused: boolean) {
    const { sliding } = this;
    if (car) {
      sliding.speedMs = car.v;
      sliding.throttle = car.thr;
      sliding.braking = this.locksWheels(car);
      sliding.slipRad = car.slip;
      // a hull on water slides on nothing that squeals: a jetski's wet is never set, yours or a friend's
      sliding.wet = car.wet || car.T.locomotion === Locomotion.WATER;
      // the charge stays put after a drift until the next one starts: only a drift on now is charging
      sliding.chargeS = car.drift ? car.charge : 0;
    }
    if (car && !paused) this.levelUp(car);
    else if (!car) this.lastSpark = TURBO_SPARK.NONE;
    const skid = car && !paused ? tyreSkid(sliding) : 0;
    if (this.voice?.isEnding) this.voice = null; // taken for a sound that matters more, or cut with the sound off
    if (!car || skid < (this.voice ? STOP_SKID : START_SKID)) {
      this.voice?.stop();
      this.voice = null;
      this.retryIn = 0;
      this.isRolled = false;
      return;
    }
    const { at, shares } = this;
    const top = topSpeedOf(car);
    shares[GAME_INPUT.SKID] = skid;
    // a new slide gets a character of its own: a little higher or lower, steadier or more ragged
    if (!this.isRolled) {
      this.tread = this.rnd();
      this.isRolled = true;
    }
    shares[GAME_INPUT.TREAD] = this.tread;
    // the pitch is the wheels' speed over the road (the car's, or in a burnout the wheels' own), moved by the slide's
    // character and bent down the more sideways it goes
    const wheelShare = Math.max(top > 0 ? Math.min(1, Math.abs(car.v) / top) : 0, BURNOUT_PITCH * burnout(sliding));
    shares[GAME_INPUT.SPEED] = squealPitch(wheelShare, sliding, this.tread);
    shares[GAME_INPUT.THROTTLE] = Math.max(0, car.thr);
    // the screech: the mini-turbo charging in a drift, stepping up at its sparks; a burnout's hardest spin has it too
    shares[GAME_INPUT.CHARGE] = Math.max(turboCharge(sliding), burnout(sliding));
    shares[GAME_INPUT.SPARK] = turboSpark(sliding);
    // what the rear wheels slide on: the voice blends a change over a tenth of a second
    const axleX = car.x - Math.sin(car.h) * AXLE_BEHIND_M;
    const axleZ = car.z + Math.cos(car.h) * AXLE_BEHIND_M;
    const ground = tyreGround(this.surfaceAt(axleX, axleZ));
    shares[GAME_INPUT.HARD] = ground === TyreGround.HARD ? 1 : 0;
    shares[GAME_INPUT.GRAVEL] = ground === TyreGround.GRAVEL ? 1 : 0;
    shares[GAME_INPUT.GRASS] = ground === TyreGround.GRASS ? 1 : 0;
    // at the axle from the driver's seat too, where the cabin's low-pass dulls it (cabin.ts)
    at.x = axleX;
    at.z = axleZ;
    at.y = this.groundAt(car.x, car.z) + AXLE_UP_M;
    if (this.voice) {
      this.voice.setInputs(shares);
      this.voice.moveTo(at);
    } else if (--this.retryIn <= 0) {
      this.voice = this.player.play(this.sound, shares, at);
      if (!this.voice) this.retryIn = RETRY_FRAMES;
    }
  }

  // A drift's mini-turbo stepping up to its next spark: the exhaust backfires, the orange's deeper. Only upwards: the
  // spark falls back to none as the drift ends or the boost fires, which is silent; a jump from none to the orange
  // bangs once, the orange's
  private levelUp(car: TyreCar) {
    const spark = turboSpark(this.sliding);
    if (spark > this.lastSpark) {
      const at = {
        x: car.x - Math.sin(car.h) * AXLE_BEHIND_M,
        y: this.groundAt(car.x, car.z) + AXLE_UP_M,
        z: car.z + Math.cos(car.h) * AXLE_BEHIND_M,
      };
      this.player.play(spark === TURBO_SPARK.ORANGE ? SOUND.TURBO_LEVEL_UP_ORANGE : SOUND.TURBO_LEVEL_UP_BLUE, {}, at);
    }
    this.lastSpark = spark;
  }
}
