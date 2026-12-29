// What a blast of the bass cannon does to the world (#2136, sim/bass-cannon.ts has its numbers): a cone of bass out of
// the box's speakers that shoves you over the ground and takes HP off you on foot, throws your car aside and dents it
// while you drive, and knocks over the people near its tip, the drop everyone in it. It goes through walls: bass does.
// On the drop it sends a bass wave too (BASS_WAVE), which bursts where you stood and knocks you flat on foot. Fired
// from the box you man yourself (#2140), both hit the people in their way and spare you.
// Other cars, the police's included, and animals don't feel it yet (#2136's follow-ups). No three.js or DOM here.
import type { Car } from './cars';
import type { Npc } from './pedestrians';
import type { Ragdolls } from './ragdolls';
import { BASS_CANNON, BASS_WAVE, type BassWave, type Blast, burstShare, waveAt } from './sim/bass-cannon';
import { conePush } from './sim/shots';

export interface BassCannonBlastsDeps {
  crowd: { readonly npcs: readonly Npc[] };
  ragdolls: Pick<Ragdolls, 'push'>;
  /** you on foot; while you drive, where you got in, which the blast leaves alone */
  readonly player: { readonly x: number; readonly z: number };
  /** the car you drive, or null on foot */
  readonly pcar: Car | null;
  /** shoves you on foot (dx, dz in m) and takes `hp` off you; false when you are up on something, which it leaves */
  shovePlayer(dx: number, dz: number, hp: number): boolean;
  /** adds (dvx, dvz) (m/s, along the ground) to the speed of the car you drive */
  shoveCar(c: Car, dvx: number, dvz: number): void;
  /** dents the car you drive by `n` of DMG_MAX's 100, as a crash does, unless it is spared (god mode) */
  damageCar(c: Car, n: number): void;
  /** the camera's jolt, as a crash of `dmg` damage gives it */
  shake(dmg: number): void;
  /** knocks you over on foot, thrown (dx, dz) (m), and takes `hp` off you; false when you are up on something */
  knockDown(dx: number, dz: number, hp: number): boolean;
  /** the ground's height at (x, z) (m) */
  groundAt(x: number, z: number): number;
  /** a wave burst at (x, y, z), to draw */
  burst(x: number, y: number, z: number): void;
}

/** a car whose middle is this far from a burst's edge (m) is still in it: about half a car's width */
const CAR_IN_BURST_M = 1;
/** this close to a burst's middle (m) you are right on it: it throws you the way it flew */
const ON_IT_M = 0.05;

const _push = { dx: 0, dz: 0 };
const _at = { x: 0, y: 0, z: 0 };

export class BassCannonBlasts {
  /** the waves in flight */
  readonly waves: BassWave[] = [];

  constructor(private readonly g: BassCannonBlastsDeps) {}

  /** Sends a wave from the turret at (x, z) to the ground at (tx, tz) (m); `yours`, from the box you man, it spares you. */
  sendWave(x: number, z: number, tx: number, tz: number, yours = false) {
    const { groundAt } = this.g;
    this.waves.push({
      x0: x,
      y0: groundAt(x, z) + BASS_WAVE.FROM_Y_M,
      z0: z,
      x1: tx,
      y1: groundAt(tx, tz) + BASS_WAVE.TO_Y_M,
      z1: tz,
      t: 0,
      yours,
    });
  }

  /** One step of the waves' flight (dt, s): each one that lands bursts. */
  step(dt: number) {
    const { waves } = this;
    for (let i = waves.length - 1; i >= 0; i--) {
      const b = waves[i];
      b.t += dt;
      if (b.t < BASS_WAVE.FLIGHT_S) continue;
      waves.splice(i, 1);
      this.burst(b);
    }
  }

  // the drop's blast to everything within the burst, thrown out from its middle; right on it, the way the wave flew
  private burst(b: BassWave) {
    const { g } = this,
      b0 = BASS_CANNON.DROP,
      { x1: x, z1: z } = b;
    waveAt(b, BASS_WAVE.FLIGHT_S, _at);
    g.burst(_at.x, b.y1 - BASS_WAVE.TO_Y_M, _at.z); // on the ground under where it hits
    const flew = Math.hypot(x - b.x0, z - b.z0) || 1,
      outFrom = (px: number, pz: number, d: number) => {
        _push.dx = d > ON_IT_M ? (px - x) / d : (x - b.x0) / flew;
        _push.dz = d > ON_IT_M ? (pz - z) / d : (z - b.z0) / flew;
      };
    for (const n of g.crowd.npcs) {
      const d = Math.hypot(n.x - x, n.z - z),
        k = burstShare(d);
      if (k <= 0) continue;
      outFrom(n.x, n.z, d);
      g.ragdolls.push(n, _push.dx, _push.dz, BASS_CANNON.KNOCK_MS * k, b.yours);
    }
    if (b.yours) return;
    const car = g.pcar;
    if (car) {
      const d = Math.hypot(car.x - x, car.z - z),
        k = burstShare(Math.max(0, d - CAR_IN_BURST_M));
      if (k <= 0) return;
      outFrom(car.x, car.z, d);
      g.shoveCar(car, _push.dx * b0.carMs * k, _push.dz * b0.carMs * k);
      g.damageCar(car, b0.carDmg);
      g.shake(b0.shake * k);
      return;
    }
    const { player: p } = g,
      d = Math.hypot(p.x - x, p.z - z),
      k = burstShare(d);
    if (k <= 0) return;
    outFrom(p.x, p.z, d);
    g.knockDown(_push.dx * b0.shoveM * k, _push.dz * b0.shoveM * k, b0.hp);
  }

  /** One blast from (x, z) (m) along `heading` (rad, 0 north, as a car's); whether it reached you. Fired from the box you
   * man (`sparesYou`, #2140), it knocks over the people in it and leaves you be. */
  blast(x: number, z: number, heading: number, b: Blast, sparesYou = false): boolean {
    const { g } = this,
      { REACH_M, HALF_RAD, KNOCK_MS } = BASS_CANNON;
    for (const n of g.crowd.npcs) {
      const k = conePush(x, z, heading, REACH_M, HALF_RAD, n.x, n.z, _push);
      if (k > 0 && Math.hypot(n.x - x, n.z - z) <= REACH_M * b.knockShare)
        g.ragdolls.push(n, _push.dx, _push.dz, KNOCK_MS * k, sparesYou);
    }
    if (sparesYou) return false;
    const car = g.pcar,
      you = car ?? g.player,
      k = conePush(x, z, heading, REACH_M, HALF_RAD, you.x, you.z, _push);
    if (k <= 0) return false;
    if (car) {
      g.shoveCar(car, _push.dx * b.carMs * k, _push.dz * b.carMs * k);
      g.damageCar(car, b.carDmg);
      g.shake(b.shake * k);
    } else g.shovePlayer(_push.dx * b.shoveM * k, _push.dz * b.shoveM * k, b.hp); // it shakes the camera by the hurt
    return true;
  }
}
