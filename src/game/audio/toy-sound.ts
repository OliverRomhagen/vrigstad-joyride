// The RC toys' motors (#2004): the car's electric whine, the plane's propeller and the air it rushes through,
// the helicopter's rotor slapping over its motor's whine, each from where its toy is. Not the engine of a car you sit in
// (engine-sound.ts), which has a key, a starter and gears: a toy's motor answers its speed at once, and falls silent
// when it stops. One loop a sound, fed once a frame. It reads the toys and never writes them. Loaded with the toys, after the page.
import type { RcLab } from '#game/rc-lab';
import type { AmmoId } from '#game/sim/ammo';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND, SOUNDS, type SoundId } from '#game/sim/sounds/library';
import { approachShare } from '#game/sim/sounds/siren';
import { TOY_HIT_IMPACT, toyHitSound, WEAPON_SOUND } from '#game/sim/sounds/weapons';
import { ToyKind } from '#game/sim/toy-kinds';
import { FollowingLoop } from './following-loop';
import { closingMs, type WorldPoint } from './place';
import type { SoundPlayer } from './player';
import type { InputShares } from './voice';

/** What it reads of the toys: where each is, how fast it goes, how its motor runs, and whether it is broken. */
export type HeardToys = Pick<
  RcLab,
  'steering' | 'lapping' | 'car' | 'plane' | 'planeBroken' | 'heli' | 'heliBroken' | 'heliRotor' | 'heliLift'
>;

/** the car's motor sounds this far above the ground (m): the toy is a hand high */
const CAR_UP_M = 0.1;
/**
 * the car's motor runs while it moves faster than this (m/s) or its throttle is open past CAR_THROTTLE: an electric
 * motor standing still makes nothing, so the toy at rest in your hand is silent
 */
const CAR_MOVING_MS = 0.05,
  CAR_THROTTLE = 0.02;
/** below this speed (m/s) the throttle adds to the car's revs, as its motor spins up before the wheels grip */
const CAR_SPIN_UP_MS = 1;
const CAR_SPIN_UP_REVS = 0.15;
/** the plane's speed heard as full (m/s): about it flat out */
const PLANE_FULL_MS = 20;
/** the propeller's revs, a share from the throttle and the rest from the air turning it with the plane's speed */
const PROP_FROM_THROTTLE = 0.65;
/**
 * the propeller stops below this throttle: the plane's throttle eases down over 0.3 s as its motor is cut
 * (sim/rc-plane.ts), and its revs follow it there, so it winds down before it lets go
 */
const PROP_STOPS = 0.03;
/** the air is heard from this speed (m/s), and let go below the lower one */
const WHOOSH_FROM_MS = 2,
  WHOOSH_UNTIL_MS = 1.5;
/** the rotor is heard from this share of its turns, and let go below the lower one */
const ROTOR_FROM = 0.07,
  ROTOR_UNTIL = 0.05;
/** the rotor's load: its brightness from this share at a hover, opening with the collective up */
const ROTOR_LOAD_HOVER = 0.3;
/** a loop starts this far inside its patch's falloff, and is let go past it (m), so one at the edge doesn't flutter */
const START_INSIDE_M = 5;

/** One of the toys' loops: its sound, the shares it is sent, and where it plays. */
class ToyLoop {
  readonly loop: FollowingLoop;
  readonly shares: InputShares = {};
  readonly at: WorldPoint = { x: 0, y: 0, z: 0 };
  private readonly maxM: number;

  constructor(player: Pick<SoundPlayer, 'play'>, id: SoundId) {
    this.loop = new FollowingLoop(player, id);
    this.maxM = SOUNDS[id].mix.maxM ?? Infinity;
  }

  /** Whether it may play at the distance `m` from the ears: a little nearer to start than to keep. */
  inReach(m: number): boolean {
    return m <= (this.loop.playing ? this.maxM : this.maxM - START_INSIDE_M);
  }

  place(x: number, y: number, z: number) {
    this.at.x = x;
    this.at.y = y;
    this.at.z = z;
  }

  /** Sets its revs and load, and puts it at `at`. */
  feed(revs: number, throttle: number, at: Readonly<WorldPoint>) {
    this.shares[GAME_INPUT.REVS] = revs;
    this.shares[GAME_INPUT.THROTTLE] = throttle;
    this.place(at.x, at.y, at.z);
  }

  /** Plays it where `place` put it with its shares when `on`, else lets it die away. */
  run(on: boolean, ears: Readonly<WorldPoint>) {
    const { at } = this;
    if (on && this.inReach(Math.hypot(at.x - ears.x, at.y - ears.y, at.z - ears.z))) this.loop.follow(this.shares, at);
    else this.loop.stop();
  }
}

export class ToySound {
  private readonly car: ToyLoop;
  private readonly prop: ToyLoop;
  private readonly whoosh: ToyLoop;
  private readonly rotor: ToyLoop;
  private readonly whine: ToyLoop;
  private readonly shot: WorldPoint = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** where the ears are: the camera, which follows the toy you steer (main.ts) */
    private readonly ears: () => Readonly<WorldPoint>,
  ) {
    this.car = new ToyLoop(player, SOUND.ENGINE_RC);
    this.prop = new ToyLoop(player, SOUND.PROP_RC);
    this.whoosh = new ToyLoop(player, SOUND.TOY_WHOOSH);
    this.rotor = new ToyLoop(player, SOUND.ROTOR_RC);
    this.whine = new ToyLoop(player, SOUND.ROTOR_WHINE_RC);
  }

  /** A gun on the plane or the helicopter you fly fired from its muzzle at (x, y, z). */
  fired(x: number, y: number, z: number) {
    this.shot.x = x;
    this.shot.y = y;
    this.shot.z = z;
    this.player.play(WEAPON_SOUND.SLANG_TOY, {}, this.shot);
  }

  /**
   * Hits from a toy gun loaded with `ammo` landed on an RC plane at (x, y, z): yours, from another player's gun, or
   * another player's, from yours. One sound for the batch.
   */
  hit(ammo: AmmoId, x: number, y: number, z: number) {
    this.shot.x = x;
    this.shot.y = y;
    this.shot.z = z;
    this.player.play(toyHitSound(ammo), { [GAME_INPUT.IMPACT]: TOY_HIT_IMPACT }, this.shot);
  }

  /** Once a frame. Under the pause menu the toys stand still and their motors sound on, quieted with the engine bus. */
  update(toys: HeardToys, paused: boolean) {
    if (paused) return;
    const ears = this.ears();
    this.updateCar(toys, ears);
    this.updatePlane(toys, ears);
    this.updateHeli(toys, ears);
  }

  // the car's motor: its revs straight from its speed, with the throttle spinning it up from a standstill
  private updateCar(toys: HeardToys, ears: Readonly<WorldPoint>) {
    const { car } = toys,
      speed = Math.abs(car.v),
      throttle = Math.abs(car.thr),
      on = (toys.steering === ToyKind.CAR || toys.lapping) && (speed > CAR_MOVING_MS || throttle > CAR_THROTTLE), // Lillebror's laps too
      loop = this.car;
    if (on) {
      const share = Math.min(1, speed / car.T.max);
      // the spin-up fades out as it gets going, so the revs don't step down as it passes CAR_SPIN_UP_MS
      loop.shares[GAME_INPUT.REVS] = Math.min(
        1,
        share + CAR_SPIN_UP_REVS * throttle * Math.max(0, 1 - speed / CAR_SPIN_UP_MS),
      );
      loop.shares[GAME_INPUT.THROTTLE] = throttle;
      loop.shares[GAME_INPUT.SPEED] = share;
      loop.place(car.x, this.groundAt(car.x, car.z) + CAR_UP_M, car.z);
    }
    loop.run(on, ears);
  }

  // the plane's propeller while its motor runs, and the air while it flies, whoever holds the remote
  private updatePlane(toys: HeardToys, ears: Readonly<WorldPoint>) {
    const p = toys.plane,
      whole = !toys.planeBroken,
      speed = Math.min(1, p.v / PLANE_FULL_MS),
      { prop, whoosh } = this,
      propOn = whole && p.thr > PROP_STOPS,
      whooshOn = whole && p.v > (whoosh.loop.playing ? WHOOSH_UNTIL_MS : WHOOSH_FROM_MS);
    if (propOn) {
      prop.shares[GAME_INPUT.REVS] = Math.min(1, PROP_FROM_THROTTLE * p.thr + (1 - PROP_FROM_THROTTLE) * speed);
      prop.shares[GAME_INPUT.THROTTLE] = p.thr;
      prop.shares[GAME_INPUT.SPEED] = speed;
      prop.place(p.x, p.y, p.z);
    }
    prop.run(propOn, ears);
    if (whooshOn) {
      whoosh.place(p.x, p.y, p.z);
      // along its nose, as it flies: a heading looks along (sin h, −cos h), and a pitch nose up climbs. While you fly it
      // the ears are the camera riding behind it at its speed, so neither comes or goes and the air isn't bent
      const level = Math.cos(p.pitch) * p.v;
      whoosh.shares[GAME_INPUT.SPEED] = speed;
      whoosh.shares[GAME_INPUT.APPROACH] = approachShare(
        toys.steering === ToyKind.PLANE
          ? 0
          : closingMs(whoosh.at, Math.sin(p.h) * level, Math.sin(p.pitch) * p.v, -Math.cos(p.h) * level, ears),
      );
    }
    whoosh.run(whooshOn, ears);
  }

  // the helicopter's rotor while it turns, and its motor under it
  private updateHeli(toys: HeardToys, ears: Readonly<WorldPoint>) {
    const c = toys.heli,
      { rotor, whine } = this,
      on = !toys.heliBroken && toys.heliRotor > (rotor.loop.playing ? ROTOR_UNTIL : ROTOR_FROM);
    if (on) {
      const load = ROTOR_LOAD_HOVER + (1 - ROTOR_LOAD_HOVER) * Math.max(0, toys.heliLift);
      rotor.feed(toys.heliRotor, load, c);
      whine.feed(toys.heliRotor, load, c);
    }
    rotor.run(on, ears);
    whine.run(on, ears);
  }
}
