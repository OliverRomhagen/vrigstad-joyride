// Ragdolls (#35): a pedestrian your car hits at speed flies, tumbles and lies still for a moment, then gets up and runs back
// to where they were walking, and someone calls the police. The physics is in ./sim/ragdoll.ts and the drawing in
// ./render/ragdoll-meshes.ts; this file decides who goes down and hands them back to the crowd.

import { makeRnd } from '#world/random';
import { type Line, pickLine } from './dialogue/lines';
import { DOWN_HIT_LINES } from './dialogue/pedestrians';
import { LOST_MAX_S, type Npc } from './pedestrians';
import { FIGHTER, isUtslagen } from './sim/fighter';
import {
  carPush,
  DOWN_SHOVE,
  HEAD,
  HIT_MIN_MS,
  type HitCar,
  knockOver,
  type Pusher,
  type Ragdoll,
  type RagdollWorld,
  ragdollCentre,
  STEP_S,
  shoveRagdoll,
  stepRagdoll,
} from './sim/ragdoll';

const RAGDOLL_MAX = 6,
  RAGDOLL_MAX_COARSE = 3; // at most this many at once (six draw calls each); on a touch screen. More hits just push people aside
const MAX_STEPS = 4; // physics steps per frame at most, so a slow frame doesn't snowball
const CAR_PUSH_M = 1.6; // your car shoves a lying body within this radius of its middle (m)
const NO_PUSHERS: readonly Pusher[] = []; // on foot, nothing shoves the bodies; shared, so no frame allocates one
/**
 * s someone knocked out by a heavy gun's headshot lies there (knockOut): long enough to be well away before they come to,
 * and short enough that the few bodies down at once (RAGDOLL_MAX) are free again for the next
 */
export const KNOCKED_OUT_S = 30;
const STAR_COOL_S = 3; // everyone knocked over within this long (s) of a star counts as the same crash: one star, not one each
// someone down whom you jolt (nudge) grumbles now and then: at most one line this often (s), and on this share of the
// jolts once it may, so a burst of kicks gets a line or two, not one a kick; and only within this far of you (m), where
// you'd hear it
const GRUMBLE_GAP_S = 4,
  GRUMBLE_CHANCE = 0.5;
export const GRUMBLE_NEAR_M = 30;

/** Who jolts someone down (Ragdolls.nudge), which says what it costs and whether they grumble at it. */
export const JoltBy = {
  /** your kick or swing: a knock-down to the witnesses, and they may grumble */
  YOUR_KNOCK: 'your-knock',
  /** your gun's shot or your blast (a grenade): a crime of its own already, its victim's (Pickadoll's shotPerson), and they may grumble */
  YOUR_SHOT: 'your-shot',
  /** anyone else's, another player's shot or a bot's: nothing of yours */
  OTHER: 'other',
} as const;
export type JoltBy = (typeof JoltBy)[keyof typeof JoltBy];

/** What the ragdolls read from the rest of the game. The getters are read when used. */
export interface RagdollDeps {
  world: RagdollWorld;
  crowd: { readonly npcs: readonly Npc[] };
  coarse: boolean;
  /** your car, when you drive one; only your car knocks people over */
  readonly pcar: HitCar | null;
  /**
   * You knocked someone over and it may cost you a star: true when it gave one now, and the next STAR_COOL_S of
   * knock-downs are the same crash; false leaves telling crashes apart to the caller (the witnesses' deeds). `n` is the
   * one knocked over: the witnesses don't count one your shot floored (WitnessLab.knockedByShot).
   */
  knockedDown(n: Npc): boolean;
  /** You knocked n over (your car, or a push you gave: `push`'s byYou): what they drop (drops.ts) */
  downedByYou?(n: Npc, at?: { readonly x: number; readonly z: number }): void;
  /**
   * n, down already, was jolted (`nudge`) at `speedMs`, their hips at (x, z): a thump, and `line` when they grumble
   * about it (null most of the time). A fighter, the arena's straw dummy, never grumbles
   */
  jolted?(n: Npc, x: number, z: number, speedMs: number, line: Line | null): void;
  /** where you are, on foot or in your car: someone you jolt grumbles only within GRUMBLE_NEAR_M of it */
  readonly hearer?: { readonly x: number; readonly z: number };
  /** a toast is showing (the call to the police a kick just cost): no grumble over it */
  readonly toasting?: boolean;
}

/** One knocked-over pedestrian and the physics that moves them. */
export interface KnockedDown {
  npc: Npc;
  r: Ragdoll;
  /** the points before the last physics step (as r.pos) */
  was: number[];
  /** where to draw the points this frame: between `was` and r.pos by how far the frame is into the next step, so a body
   * moves on every frame, not only on the frames a step falls on (every other one on a 120 Hz screen) */
  shown: number[];
  /**
   * a fighter laid down to wait for a hit (`layDown`): he lies there until one takes some of his health, and from then
   * on is up on a fighter's own clock (DOWN_SHOVE.FIGHTER_DOWN_MAX_S), as one knocked over by it
   */
  isWaiting: boolean;
  /** knocked out by a headshot (knockOut): they lie there, jolts or not, until their downMaxS */
  isOut?: boolean;
}

/** The pedestrians knocked over by your car. */
export class Ragdolls {
  /** the people down right now; the renderer draws these */
  readonly bodies: KnockedDown[] = [];
  private readonly g: RagdollDeps;
  private readonly max: number;
  private readonly rnd = makeRnd(3535); // own stream: how each one tumbles doesn't shift the game's rolls
  private readonly pushers: Pusher[] = [{ x: 0, z: 0, r: CAR_PUSH_M }];
  private acc = 0; // s of physics not stepped yet
  private starCool = 0; // s until a knock-down can give another star
  private grumbleS = 0; // s until someone jolted may grumble again
  private readonly lineRnd = makeRnd(2909); // own stream for the grumbles, so they don't shift the tumbles
  private readonly hips = { x: 0, z: 0 };

  constructor(g: RagdollDeps) {
    this.g = g;
    this.max = g.coarse ? RAGDOLL_MAX_COARSE : RAGDOLL_MAX;
  }

  /**
   * Where n's head is drawn while they are down, into `out` (m): true, or false when n isn't down. A fighter's birds go
   * round it (render/fighter-marks.ts), as the body lies wherever the knock left it, not where they stood.
   */
  headOf(n: Npc, out: { x: number; y: number; z: number }): boolean {
    for (const b of this.bodies) {
      if (b.npc !== n) continue;
      out.x = b.shown[HEAD * 3];
      out.y = b.shown[HEAD * 3 + 1];
      out.z = b.shown[HEAD * 3 + 2];
      return true;
    }
    return false;
  }

  /** Where n lies, by their hips, into `out` (m): true, or false when n isn't down. A swing finds them there. */
  hipsOf(n: Npc, out: { x: number; z: number }): boolean {
    const b = this.bodyOf(n);
    if (!b) return false;
    ragdollCentre(b.r, out);
    return true;
  }

  private bodyOf(n: Npc): KnockedDown | null {
    for (const b of this.bodies) if (b.npc === n) return b;
    return null;
  }

  /** How many are down right now. */
  get count(): number {
    return this.bodies.length;
  }

  /** The crowd's hit hook: knocks n over if `car` is yours and fast enough, and there's room for one more. An arrow, so it can be passed on. */
  readonly hit = (n: Npc, car: { x: number; z: number }): boolean => {
    const pcar = this.g.pcar;
    if (car !== pcar || !pcar || this.bodies.length >= this.max) return false;
    const bump = carPush(n, pcar);
    if (!bump) return false;
    this.lay(n, knockOver(n, bump, this.g.world, this.rnd, n.scale));
    n.down = true; // as the crowd sets it on our true, but before the star: those who witness it don't count the one knocked down
    this.costStar(n);
    this.g.downedByYou?.(n);
    return true;
  };

  /**
   * You knocked someone over: a star, but at most one every STAR_COOL_S, whether it was your car or a hit on foot (lab
   * melee), so a run of knocks is one crime. A knock-down that gave no star now (nobody saw it) holds no cooldown.
   */
  costStar(n: Npc) {
    if (this.starCool > 0) return;
    if (this.g.knockedDown(n)) this.starCool = STAR_COOL_S;
  }

  /**
   * Knocks n over with a push that is no car: a shot (pickadoll.ts). The push goes (dx, dz), a unit vector along the
   * ground, at `speedMs`. Slower than a car must be to knock anyone over, it knocks no one but a fighter already
   * floored. `byYou`: you gave the push (your shot, your swing, your bass box): it costs a star for anyone but a
   * fighter, and what they drop is yours to take (downedByYou). Another player's shot or a driver thrown out costs you
   * nothing and drops nothing.
   */
  readonly push = (n: Npc, dx: number, dz: number, speedMs: number, byYou = false): boolean => {
    // a fighter in a fight always goes over, the cap or not: the arena's at most eight, who can lie there for good. One
    // floored is out on their feet, so the slowest push tips them over where they stand (FIGHTER.UTSLAGEN_THROW_MS)
    const isFloored = !!n.fighter && isUtslagen(n.fighter);
    if (n.down || (speedMs < HIT_MIN_MS && !isFloored) || (this.bodies.length >= this.max && !n.fighter)) return false;
    // a shot straight up or down has no way along the ground: south, as the old stand-in car threw it
    const len = Math.hypot(dx, dz);
    const fx = len > 1e-6 ? dx / len : 0;
    const fz = len > 1e-6 ? dz / len : 1;
    this.lay(n, knockOver(n, { fx, fz, speed: speedMs, left: 0 }, this.g.world, this.rnd, n.scale));
    n.down = true;
    if (byYou) {
      // knocking someone in the village over with your own shot or blast is a crime too, as the car's and the
      // shovel's are: one star a run of them (costStar). A fighter is there to be hit
      if (!n.fighter) this.costStar(n);
      this.g.downedByYou?.(n);
    }
    return true;
  };

  /**
   * Lays n, a fighter standing with his health, down along (dx, dz) where he stands, at the slow speed of one floored
   * (FIGHTER.UTSLAGEN_THROW_MS), to wait for a hit (#2909: the arena's knocked-down stage). He lies there, health and
   * all, until a hit takes some of it, then gets up on a fighter's clock from that hit, unless one knocks him out
   * first. False when n is no fighter, or is down already.
   */
  readonly layDown = (n: Npc, dx: number, dz: number): boolean => {
    if (!n.fighter || n.down) return false;
    const len = Math.hypot(dx, dz);
    const fx = len > 1e-6 ? dx / len : 0;
    const fz = len > 1e-6 ? dz / len : 1;
    const r = knockOver(n, { fx, fz, speed: FIGHTER.UTSLAGEN_THROW_MS, left: 0 }, this.g.world, this.rnd, n.scale);
    this.lay(n, r, true);
    n.down = true;
    return true;
  };

  // n's body, just knocked over: a fighter's is up on his own clock, however he is hit lying there
  private lay(n: Npc, r: Ragdoll, isWaiting = false) {
    if (n.fighter) r.downMaxS = DOWN_SHOVE.FIGHTER_DOWN_MAX_S;
    this.bodies.push({ npc: n, r, was: r.pos.slice(), shown: r.pos.slice(), isWaiting });
  }

  /**
   * n, down already, was knocked out where they lie: a fighter's hit took the last of their health. One who gets up
   * once he comes to (a training dummy) gets up FIGHTER_DOWN_MAX_S from now, as if knocked over now, and lies there
   * while he is out (update), not up on the clock of his first fall. When it was yours, what they drop, as for one
   * your push threw down
   */
  readonly knockedOutLying = (n: Npc, byYou: boolean): void => {
    const b = this.bodyOf(n);
    if (!b) return;
    if (n.fighter && !n.fighter.staysDown) {
      b.r.downMaxS = b.r.downS + DOWN_SHOVE.FIGHTER_DOWN_MAX_S;
      if (b.r.state === 'up') {
        b.r.state = 'fly'; // knocked out as he got up: back down
        b.r.still = 0;
      }
    }
    if (byYou) this.g.downedByYou?.(n, ragdollCentre(b.r, this.hips)); // by the body, wherever it slid
  };

  /**
   * n, just knocked over by a heavy gun's headshot (sim/shots.ts knocksOut), is out: they lie there KNOCKED_OUT_S from
   * now, however they are jolted, then get up as anyone does. False when n isn't down, or is a fighter, whose knock-out is
   * the fight's (knockedOutLying).
   */
  readonly knockOut = (n: Npc): boolean => {
    const b = this.bodyOf(n);
    if (!b || n.fighter) return false;
    b.r.downMaxS = b.r.downS + KNOCKED_OUT_S;
    b.isOut = true;
    return true;
  };

  /**
   * Jolts n, who is down already (#2909), along (dx, dz) along the ground at `speedMs` (sim/ragdoll.ts' shoveRagdoll,
   * capped there): a kick, a swing or a shot on someone lying there. It adds no body, so the cap on bodies down doesn't
   * apply. True when the body moved; false when n isn't down, or the body is cooling from the last jolt, still flying
   * from its throw, or has been down as long as anyone stays. `by` says whose it is: your kick or swing is a knock-down
   * to the witnesses, so a run of kicks is one crime (costStar), a fighter's none; your gun's shot or blast is its own
   * crime already. Someone
   * you jolt, but a fighter, now and then grumbles, near you and with no toast showing.
   */
  readonly nudge = (n: Npc, dx: number, dz: number, speedMs: number, by: JoltBy = JoltBy.OTHER): boolean => {
    const b = this.bodyOf(n);
    if (!b) return false;
    const len = Math.hypot(dx, dz);
    if (!shoveRagdoll(b.r, len > 1e-6 ? dx / len : 0, len > 1e-6 ? dz / len : 1, speedMs)) return false;
    if (by === JoltBy.YOUR_KNOCK && !n.fighter) this.costStar(n);
    const { x, z } = ragdollCentre(b.r, this.hips),
      { hearer } = this.g;
    let line: Line | null = null;
    if (
      by !== JoltBy.OTHER &&
      !n.fighter &&
      this.grumbleS <= 0 &&
      !this.g.toasting &&
      (!hearer || Math.hypot(x - hearer.x, z - hearer.z) <= GRUMBLE_NEAR_M) &&
      this.lineRnd() < GRUMBLE_CHANCE
    ) {
      line = pickLine(this.lineRnd, DOWN_HIT_LINES);
      this.grumbleS = GRUMBLE_GAP_S;
    }
    this.g.jolted?.(n, x, z, Math.min(speedMs, DOWN_SHOVE.MAX_MS), line);
    return true;
  };

  /** Steps the physics on a fixed timestep and hands back the ones that are up again. */
  update(dt: number): void {
    const { world, crowd, pcar } = this.g;
    if (this.starCool > 0) this.starCool -= dt;
    if (this.grumbleS > 0) this.grumbleS -= dt;
    this.acc += dt;
    const steps = Math.min(MAX_STEPS, Math.floor(this.acc / STEP_S));
    this.acc = steps === MAX_STEPS ? 0 : this.acc - steps * STEP_S;
    const pushers = pcar ? this.pushers : NO_PUSHERS;
    if (pcar) {
      this.pushers[0].x = pcar.x;
      this.pushers[0].z = pcar.z;
    }
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if (!crowd.npcs.includes(b.npc)) {
        this.bodies.splice(i, 1); // despawned while down
        continue;
      }
      for (let s = 0; s < steps; s++) {
        copyInto(b.was, b.r.pos);
        stepRagdoll(b.r, world, pushers);
      }
      // a fighter out of the fight for good (the arena's challenge) lies where they fell, however long, jolts or not; one
      // knocked out as he got up falls back down. One out for a while (a training dummy) lies there while he is out, up
      // at the latest on his downMaxS (knockedOutLying)
      const f = b.npc.fighter;
      if (b.isWaiting && f && f.hp >= f.hpMax) {
        // laid down to wait for a hit: no clock runs until one takes some of his health
        if (b.r.state === 'lie' || b.r.state === 'fly') b.r.t = b.r.downS = 0;
      } else b.isWaiting = false;
      if (f?.staysDown && isUtslagen(f)) {
        if (b.r.state === 'up') {
          b.r.state = 'fly';
          b.r.still = 0;
        }
        if (b.r.state === 'lie' || b.r.state === 'fly') b.r.t = b.r.downS = 0;
      } else if (f && isUtslagen(f) && b.r.state === 'lie') b.r.t = 0;
      else if (b.isOut && b.r.state === 'lie') b.r.t = 0; // knocked out: up only on their downMaxS
      if (b.r.state === 'done') {
        standUp(b);
        this.bodies.splice(i, 1);
        continue;
      }
      blend(b, this.acc / STEP_S);
    }
  }
}

function copyInto(to: number[], from: readonly number[]) {
  for (let i = 0; i < from.length; i++) to[i] = from[i];
}

// not r.prev: the ground and the walls change that to set the speed, so it isn't always where the point was
function blend({ r, was, shown }: KnockedDown, alpha: number) {
  for (let i = 0; i < shown.length; i++) shown[i] = was[i] + (r.pos[i] - was[i]) * alpha;
}

// back to the crowd where they got up, running back to their path rather than snapping to it
function standUp({ npc, r }: KnockedDown) {
  const { x, z } = ragdollCentre(r);
  npc.x = x;
  npc.z = z;
  if (npc.stood) {
    // the ragdoll kept to the walls while they lay: their next wall check starts here, not where they fell
    npc.stood.x = x;
    npc.stood.z = z;
  }
  npc.h = r.h;
  npc.idle = 0;
  npc.down = false;
  npc.lost = LOST_MAX_S;
}
