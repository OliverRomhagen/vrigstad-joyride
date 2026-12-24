// The police sirens (#1426): each police car in the chase wails from its roof, as its engine runs under it
// (other-cars.ts), heard coming and going. A car joins the chase and its siren winds up; it drops out (wrecked, on a
// burst tyre) or the chase ends (lost, caught, given up) and it winds down where it was, by the patch's own release
// (siren.ts). Close in it yelps, as officers switch on a car's tail. It reads the police and never writes them.
import { MAX_STARS, outOfChase, type PoliceCar } from '#game/police';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
import { approachShare } from '#game/sim/sounds/siren';
import type { Rnd } from '#world/random';
import { FollowingLoop } from './following-loop';
import type { WorldPoint } from './place';
import type { SoundPlayer } from './player';
import type { InputShares } from './voice';

/**
 * a siren is let go past this distance from the ears (m), where its patch's falloff stops it anyway, and starts only
 * within SIREN_FROM_M: apart, so a car at the edge, or the camera swinging, doesn't start and stop it frame after frame
 */
export const SIREN_HEARD_M = SOUNDS[SOUND.SIREN].mix.maxM ?? 400;
const SIREN_FROM_M = SIREN_HEARD_M - 20;
/** the siren sounds this far above the ground (m): the light bar on the roof */
const SIREN_UP_M = 1.6;
/** a frame longer than this (s), a hitch or a tab coming back, counts as this long for the yelp's timers */
const MAX_DT_S = 0.1;
/**
 * a car yelps within YELP_FROM_M while it closes in faster than YELP_CLOSING_MS, or within YELP_NEAR_M whatever it
 * does, and wails again past YELP_UNTIL_M (m, m/s): apart, so a car sitting 30 to 50 m behind you doesn't flip
 */
const YELP_FROM_M = 35;
const YELP_CLOSING_MS = 2;
const YELP_NEAR_M = 20;
const YELP_UNTIL_M = 55;
/** it keeps each mode at least this long (s), and a roll of up to YELP_DWELL_S more, so three cars don't switch together */
const YELP_HOLD_S = 4;
const YELP_DWELL_S = 2;
/** no yelp this soon after a siren starts (s): it winds up into a wail */
const YELP_AFTER_START_S = 3;

/** What it reads of a police car: where it is, which way it travels and how fast, and whether it is still in the chase. */
type SirenCar = Pick<PoliceCar, 'x' | 'z' | 'vh' | 'v' | 'dmg' | 'flat'>;
/** What it reads of the car you drive, whose movement is the ears' for Doppler. */
type Driven = Pick<PoliceCar, 'vh' | 'v'>;
type Point = { x: number; z: number };

interface Siren {
  car: SirenCar | null;
  readonly loop: FollowingLoop;
  readonly shares: InputShares;
  isYelping: boolean;
  /** how long it has sounded, and how long in its mode, and how long that mode must last (s) */
  soundedS: number;
  modeS: number;
  holdS: number;
}

/**
 * Whether `car` sounds its siren: in a chase, still in it, and near enough to hear; `isSounding` whether it already
 * does, which keeps it a little farther out.
 */
export const isWailing = (car: SirenCar, stars: number, x: number, z: number, isSounding = false) =>
  stars > 0 && !outOfChase(car) && Math.hypot(car.x - x, car.z - z) <= (isSounding ? SIREN_HEARD_M : SIREN_FROM_M);

/**
 * Whether a siren yelps now, given whether it did, how far its car is (m), how fast it closes in (m/s), and whether
 * its timers let it switch.
 */
export function yelpsNow(isYelping: boolean, m: number, closingMs: number, canSwitch: boolean): boolean {
  if (!canSwitch) return isYelping;
  if (isYelping) return m <= YELP_UNTIL_M;
  return m < YELP_NEAR_M || (m < YELP_FROM_M && closingMs > YELP_CLOSING_MS);
}

export class SirenSound {
  // one a star: each star sends one police car (police.ts)
  private readonly sirens: Siren[];
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };
  private lastS: number | null = null;

  constructor(
    player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** a clock in seconds */
    private readonly now: () => number,
    /** rolls how long each siren keeps its mode: a stream of its own */
    private readonly rnd: Rnd,
  ) {
    this.sirens = Array.from({ length: MAX_STARS }, () => ({
      car: null,
      loop: new FollowingLoop(player, SOUND.SIREN),
      shares: { [GAME_INPUT.APPROACH]: 0.5, [GAME_INPUT.YELP]: 0 },
      isYelping: false,
      soundedS: 0,
      modeS: 0,
      holdS: YELP_HOLD_S,
    }));
  }

  /** For the test hook: how many sirens sound now, and how many of them yelp. */
  get state(): { wailing: number; yelping: number } {
    let wailing = 0;
    let yelping = 0;
    for (const s of this.sirens)
      if (s.car) {
        wailing++;
        if (s.isYelping) yelping++;
      }
    return { wailing, yelping };
  }

  /**
   * Once a frame: `police` are the cars in the chase, `stars` the wanted level, `ears` where the camera hears from, and
   * `driven` the car you drive (null on foot): its movement is the ears' for Doppler, read from its own line of travel
   * and speed, as the police cars' are, since its place moves only on the rules' steps and a frame can hold none or two.
   * Each car moves along `vh`, not where its nose points (`h`), so a car sliding sideways past you is heard as neither
   * coming nor going. On foot you are too slow to matter (about 25 cents). It never wails at you, a police car you took
   * included. Under the pause menu the sirens sound on as they are, as the other cars' engines do: nothing moves.
   */
  update(police: readonly SirenCar[], stars: number, ears: Readonly<Point>, driven: Driven | null, paused: boolean) {
    if (paused) return;
    const nowS = this.now();
    const stepS = this.lastS === null ? 0 : Math.min(MAX_DT_S, nowS - this.lastS);
    this.lastS = nowS;
    this.release(police, stars, ears, driven);
    this.claim(police, stars, ears, driven);
    const earsVx = driven ? Math.sin(driven.vh) * driven.v : 0;
    const earsVz = driven ? -Math.cos(driven.vh) * driven.v : 0;
    for (const s of this.sirens) if (s.car) this.sound(s, s.car, ears, earsVx, earsVz, stepS);
  }

  // a car no longer in the chase winds down
  private release(police: readonly SirenCar[], stars: number, ears: Readonly<Point>, driven: Driven | null) {
    for (const s of this.sirens) {
      const { car } = s;
      if (!car || (car !== driven && police.includes(car) && isWailing(car, stars, ears.x, ears.z, true))) continue;
      // a yelp winds down as a wail: a warble sliding down an octave would be a sad trombone
      if (s.isYelping) {
        s.isYelping = false;
        s.shares[GAME_INPUT.YELP] = 0;
        s.loop.follow(s.shares, this.roofOf(car));
      }
      s.loop.stop();
      s.car = null;
    }
  }

  // one newly in the chase takes a free siren and winds up
  private claim(police: readonly SirenCar[], stars: number, ears: Readonly<Point>, driven: Driven | null) {
    for (const car of police) {
      if (car === driven || this.sirenOf(car) || !isWailing(car, stars, ears.x, ears.z)) continue;
      const free = this.sirenOf(null);
      if (!free) break;
      free.car = car;
      free.isYelping = false;
      free.soundedS = free.modeS = 0;
      free.holdS = YELP_HOLD_S + this.rnd() * YELP_DWELL_S;
    }
  }

  // one sounding siren's frame: its Doppler, from how fast the car and the ears (moving at earsVx, earsVz, m/s) come
  // toward each other along the line between them, and whether it yelps
  private sound(s: Siren, car: SirenCar, ears: Readonly<Point>, earsVx: number, earsVz: number, stepS: number) {
    const dx = ears.x - car.x;
    const dz = ears.z - car.z;
    const m = Math.hypot(dx, dz) || 1;
    const sourceMs = (Math.sin(car.vh) * car.v * dx - Math.cos(car.vh) * car.v * dz) / m;
    const earsMs = -(earsVx * dx + earsVz * dz) / m;
    s.shares[GAME_INPUT.APPROACH] = approachShare(sourceMs, earsMs);
    s.soundedS += stepS;
    s.modeS += stepS;
    const canSwitch = s.modeS >= s.holdS && s.soundedS >= YELP_AFTER_START_S;
    const yelps = yelpsNow(s.isYelping, m, sourceMs + earsMs, canSwitch);
    if (yelps !== s.isYelping) {
      s.isYelping = yelps;
      s.modeS = 0;
      s.holdS = YELP_HOLD_S + this.rnd() * YELP_DWELL_S;
    }
    s.shares[GAME_INPUT.YELP] = s.isYelping ? 1 : 0;
    s.loop.follow(s.shares, this.roofOf(car));
  }

  // the siren sounding for `car`, or a free one for null; a plain loop, as it runs every frame
  private sirenOf(car: SirenCar | null): Siren | null {
    for (const s of this.sirens) if (s.car === car) return s;
    return null;
  }

  private roofOf(car: SirenCar): WorldPoint {
    this.at.x = car.x;
    this.at.z = car.z;
    this.at.y = this.groundAt(car.x, car.z) + SIREN_UP_M;
    return this.at;
  }
}
