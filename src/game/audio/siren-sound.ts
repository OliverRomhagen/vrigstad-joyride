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

/** a siren is heard within this distance of the ears (m), where its patch's falloff stops it anyway */
export const SIREN_HEARD_M = SOUNDS[SOUND.SIREN].mix.maxM ?? 400;
/** the siren sounds this far above the ground (m): the light bar on the roof */
const SIREN_UP_M = 1.6;
/**
 * the one you are moves faster than this (m/s) only by a jump, not by running or driving: put back at Torget, sent
 * to a safehouse. It counts as standing still
 */
const JUMP_MS = 80;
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

/** What it reads of a police car: where it is, which way it heads and how fast, and whether it is still in the chase. */
type SirenCar = Pick<PoliceCar, 'x' | 'z' | 'h' | 'v' | 'dmg' | 'flat'>;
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

/** Whether `car` sounds its siren: in a chase, still in it, and near enough to hear. */
export const isWailing = (car: SirenCar, stars: number, x: number, z: number) =>
  stars > 0 && !outOfChase(car) && Math.hypot(car.x - x, car.z - z) <= SIREN_HEARD_M;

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
  // where the one you are was at the last frame, for how fast you move: you, or the car you drive
  private bodyX = Number.NaN;
  private bodyZ = Number.NaN;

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
   * Once a frame: `police` are the cars in the chase, `stars` the wanted level, `ears` where the camera hears from,
   * `body` the one you are (you, or the car you drive), whose movement is the ears' for Doppler, and `driven` the car
   * you drive, which never wails at you, a police car included. Under the pause menu the sirens sound on as they are,
   * as the other cars' engines do: nothing moves.
   */
  update(
    police: readonly SirenCar[],
    stars: number,
    ears: Readonly<Point>,
    body: Readonly<Point>,
    driven: object | null,
    paused: boolean,
  ) {
    if (paused) return;
    const nowS = this.now();
    const dt = this.lastS === null ? 0 : nowS - this.lastS;
    this.lastS = nowS;
    // your own velocity, from how far you moved since the last frame
    let bodyVx = dt > 0 && !Number.isNaN(this.bodyX) ? (body.x - this.bodyX) / dt : 0;
    let bodyVz = dt > 0 && !Number.isNaN(this.bodyZ) ? (body.z - this.bodyZ) / dt : 0;
    if (Math.hypot(bodyVx, bodyVz) > JUMP_MS) bodyVx = bodyVz = 0;
    this.bodyX = body.x;
    this.bodyZ = body.z;
    const { sirens } = this;
    const wails = (car: SirenCar) => car !== driven && isWailing(car, stars, ears.x, ears.z);
    // a car no longer in the chase winds down; one newly in it takes a free siren and winds up
    for (const s of sirens)
      if (s.car && !(police.includes(s.car) && wails(s.car))) {
        // a yelp winds down as a wail: a warble sliding down an octave would be a sad trombone
        if (s.isYelping) {
          s.isYelping = false;
          s.shares[GAME_INPUT.YELP] = 0;
          s.loop.follow(s.shares, this.roofOf(s.car));
        }
        s.loop.stop();
        s.car = null;
      }
    for (const car of police) {
      if (!wails(car) || sirens.some(s => s.car === car)) continue;
      const free = sirens.find(s => !s.car);
      if (!free) break;
      free.car = car;
      free.isYelping = false;
      free.soundedS = free.modeS = 0;
      free.holdS = YELP_HOLD_S + this.rnd() * YELP_DWELL_S;
    }
    const stepS = Math.min(MAX_DT_S, dt);
    for (const s of sirens) {
      const { car } = s;
      if (!car) continue;
      // along the line from the car to the ears: how fast each comes toward the other
      const dx = ears.x - car.x;
      const dz = ears.z - car.z;
      const m = Math.hypot(dx, dz) || 1;
      const sourceMs = (Math.sin(car.h) * car.v * dx - Math.cos(car.h) * car.v * dz) / m;
      const earsMs = -(bodyVx * dx + bodyVz * dz) / m;
      s.shares[GAME_INPUT.APPROACH] = approachShare(sourceMs, earsMs);
      s.soundedS += stepS;
      s.modeS += stepS;
      const yelps = yelpsNow(s.isYelping, m, sourceMs + earsMs, s.modeS >= s.holdS && s.soundedS >= YELP_AFTER_START_S);
      if (yelps !== s.isYelping) {
        s.isYelping = yelps;
        s.modeS = 0;
        s.holdS = YELP_HOLD_S + this.rnd() * YELP_DWELL_S;
      }
      s.shares[GAME_INPUT.YELP] = s.isYelping ? 1 : 0;
      s.loop.follow(s.shares, this.roofOf(car));
    }
  }

  private roofOf(car: SirenCar): WorldPoint {
    this.at.x = car.x;
    this.at.z = car.z;
    this.at.y = this.groundAt(car.x, car.z) + SIREN_UP_M;
    return this.at;
  }
}
