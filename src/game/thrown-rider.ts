// Thrown off the bike (#1447): a hard crash on a two-wheeler sends you over the bars as a ragdoll, the same nine points
// a pedestrian your car hits becomes (sim/ragdoll.ts), launched from the saddle at the bike's speed. You tumble, lie a
// moment and get up where you landed; the bike stays where it crashed. Plain data and functions, no three.js or DOM:
// the drawing is render/thrown-pose.ts.
import {
  HEAD,
  HIT_MIN_MS,
  knockOver,
  L_FOOT,
  POINTS,
  type Pusher,
  type Ragdoll,
  type RagdollWorld,
  ragdollCentre,
  STEP_S,
  stepRagdoll,
} from './sim/ragdoll';

/** A crash this hard (closing speed, m/s) throws you off a two-wheeler: about 40 km/h into a wall, or a landing well past a jolt. */
export const THROWN = { OFF_MS: 11 };
const SEAT_M = 0.55; // the points start this far above the ground (m): on the saddle, not stood beside the bike
// knockOver throws as a bumper takes a pedestrian's legs, so they tip back over the bonnet. Off a bike the feet catch on
// the pegs and the head goes on: on top of its throw, the head gets this share of the speed more and the feet as much
// less, about mirroring its tip back into a dive over the bars
const DIVE = 0.4,
  DIVE_MAX_MS = 22; // the dive stops growing with the speed here (m/s), as the throw does
const NO_PUSHERS: readonly Pusher[] = []; // nothing shoves a thrown rider; shared, so no step allocates one

/** The bike you come off: where it is, which way it faces (`h`), its speed `v` (m/s) along `vh`, and how high it flies (`air`, m). */
export interface ThrownBike {
  x: number;
  z: number;
  h: number;
  v: number;
  vh: number;
  air: number;
  T: { twoWheel?: true };
}

/** Whether a crash at `impact` m/s throws its rider off: only a two-wheeler, and only a hard one. */
export const throwsRider = (c: { T: { twoWheel?: true } }, impact: number) => !!c.T.twoWheel && impact >= THROWN.OFF_MS;

/** You, thrown: the ragdoll while you fly and lie, and the points before its last step, which the drawing blends from. */
export class ThrownRider {
  /** the ragdoll, null when you are on your feet or on a bike */
  body: Ragdoll | null = null;
  /** the points before the last step (as body.pos) */
  readonly was: number[] = [];
  private readonly drawn: number[] = new Array(POINTS * 3); // where the points are drawn this frame (shown)
  private readonly world: RagdollWorld;
  private readonly roll: () => number;
  private readonly at = { x: 0, z: 0 };

  constructor(world: RagdollWorld, roll: () => number) {
    this.world = world;
    this.roll = roll;
  }

  /** Whether you are thrown: down, or getting up. You can't walk, jump or press E yet. */
  get down(): boolean {
    return this.body !== null;
  }

  /**
   * Throws you off `bike`, over its bars the way it rolled, at its speed or the crash's, whichever is more (a hit can
   * have taken the speed off already). `scale` is your size, as your mesh's.
   */
  throwOff(bike: ThrownBike, impact: number, scale = 1): void {
    const sign = bike.v < 0 ? -1 : 1,
      speed = Math.max(HIT_MIN_MS, Math.abs(bike.v), impact);
    const r = knockOver(
      bike,
      { fx: Math.sin(bike.vh) * sign, fz: -Math.cos(bike.vh) * sign, speed, left: 0 },
      this.world,
      this.roll,
      scale,
    );
    const lift = SEAT_M * scale + Math.max(0, bike.air);
    for (let i = 1; i < r.pos.length; i += 3) {
      r.pos[i] += lift;
      r.prev[i] += lift;
    }
    const footY = r.pos[L_FOOT * 3 + 1],
      tall = r.pos[HEAD * 3 + 1] - footY,
      dive = DIVE * Math.min(speed, DIVE_MAX_MS) * STEP_S;
    for (let i = 0; i < r.pos.length; i += 3) {
      const ahead = dive * (2 * ((r.pos[i + 1] - footY) / tall) - 1); // -1 at the feet, 1 at the head
      r.prev[i] -= Math.sin(bike.vh) * sign * ahead;
      r.prev[i + 2] += Math.cos(bike.vh) * sign * ahead;
    }
    this.body = r;
    this.was.length = 0;
    this.was.push(...r.pos);
  }

  /** One fixed step (sim/ragdoll's STEP_S, the loop's own): moves the ragdoll and `p` with it, and stands `p` up at the end. */
  step(p: { x: number; z: number; h: number }): void {
    const r = this.body;
    if (!r) return;
    for (let i = 0; i < r.pos.length; i++) this.was[i] = r.pos[i];
    stepRagdoll(r, this.world, NO_PUSHERS);
    const { x, z } = ragdollCentre(r, this.at);
    p.x = x;
    p.z = z;
    if (r.state === 'done') {
      p.h = r.h;
      this.body = null;
    }
  }

  /** On your feet at once, wherever you lie: a respawn, a car, a title card. */
  cancel(): void {
    this.body = null;
  }

  /** Where to draw the points this frame, `alpha` of the way from the last step to this one; null when you aren't thrown. */
  shown(alpha: number): readonly number[] | null {
    const r = this.body;
    if (!r) return null;
    for (let i = 0; i < r.pos.length; i++) this.drawn[i] = this.was[i] + (r.pos[i] - this.was[i]) * alpha;
    return this.drawn;
  }
}
