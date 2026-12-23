// What a blast of the bass cannon does to the world (#2136, sim/bass-cannon.ts has its numbers): a cone of bass out of
// the box's speakers that shoves you over the ground and takes HP off you on foot, throws your car aside and dents it
// while you drive, and knocks over the people near its tip, the drop everyone in it. It goes through walls: bass does.
// Other cars, the police's included, and animals don't feel it yet (#2136's follow-ups). No three.js or DOM here.
import type { Car } from './cars';
import type { Npc } from './pedestrians';
import type { Ragdolls } from './ragdolls';
import { BASS_CANNON, type Blast } from './sim/bass-cannon';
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
}

const _push = { dx: 0, dz: 0 };

export class BassCannonBlasts {
  constructor(private readonly g: BassCannonBlastsDeps) {}

  /** One blast from (x, z) (m) along `heading` (rad, 0 north, as a car's); whether it reached you. */
  blast(x: number, z: number, heading: number, b: Blast): boolean {
    const { g } = this,
      { REACH_M, HALF_RAD, KNOCK_MS } = BASS_CANNON;
    for (const n of g.crowd.npcs) {
      const k = conePush(x, z, heading, REACH_M, HALF_RAD, n.x, n.z, _push);
      if (k > 0 && Math.hypot(n.x - x, n.z - z) <= REACH_M * b.knockShare)
        g.ragdolls.push(n, _push.dx, _push.dz, KNOCK_MS * k);
    }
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
