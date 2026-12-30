// The paddock's horses (#97, lab horses): three Nordsvensk farm horses graze, amble and doze inside its fence
// (sim/paddock.ts), and when you stand by the fence on foot the most curious of them comes over to it, so E can pet it
// across. Each is a Rideable already, the farm's (Keeper.VILLAGE), for the riding that comes next. Plain data and rules,
// no three.js or DOM: render/horse-meshes.ts draws them. All rolls come from the herd's own seeded stream, as the moose's do.

import { nearestOnOutline } from '#world/buildings';
import { wrap } from '#world/math';
import { pointInPolygon, vertexCentre } from '#world/polygon';
import { makeRnd } from '#world/random';
import { PADDOCK_CORNERS } from './paddock';
import { Keeper, type Rideable } from './riding';

type Point = { x: number; z: number };

/** What a horse is doing. */
export const HorseState = {
  /** standing, head down in the grass, between walks */
  GRAZE: 'graze',
  /** ambling to another patch */
  WALK: 'walk',
  /** standing asleep, head low, a hind hoof cocked */
  DOZE: 'doze',
  /** walking over to the fence where you stand */
  COME: 'come',
  /** at the fence, head up and turned to you, where E pets it */
  WATCH: 'watch',
  /** under you: you steer it (sim/horse-ride.ts), and the herd leaves it be */
  RIDDEN: 'ridden',
} as const;
export type HorseState = (typeof HorseState)[keyof typeof HorseState];

/** A horse's colour: a chestnut with a flaxen mane, a bay with black points, a black. */
export const HorseCoat = {
  FUX: 'fux',
  BRUN: 'brun',
  SVART: 'svart',
} as const;
export type HorseCoat = (typeof HorseCoat)[keyof typeof HorseCoat];

/** A horse as plain data: a Rideable (where it is, its heading as a car's h, its speed v), and what it is doing. */
export interface Horse extends Rideable {
  /** its name on the race card, as a trotter's: what the E prompt shows */
  readonly name: string;
  /** what the farm calls it in the stable, which is what you say to it */
  readonly barnName: string;
  readonly coat: HorseCoat;
  state: HorseState;
  /** s left in this state */
  t: number;
  /** where it walks to, in WALK and COME */
  tx: number;
  tz: number;
  /** s left of the nod a pet gives, for the renderer; 0 when nobody pets it */
  petS: number;
  /** s it has stood blocked on its way to you, in COME */
  blockedS: number;
}

/** What the herd reads from the rest of the game. */
export interface HorseHerdDeps {
  /** where you stand on foot, outside a house: null while you ride or drive, which the horses don't come to */
  you(): Point | null;
  /** where you are, on foot, riding or driving: a horse left out of the paddock goes home once you are far from it */
  where(): Point;
}

/**
 * Each horse, in the order they stand in the paddock: its names and coat (from the writer agent). A grand name for the
 * race card, as trotters have, over a plain one for the stable: the joke is the one under the other. Kept short enough
 * for "Pet " and the name to fit a phone's prompt.
 */
export const HORSES: readonly {
  readonly name: string;
  readonly barnName: string;
  readonly coat: HorseCoat;
  readonly at: Point;
}[] = [
  { name: 'Vrigstad Express', barnName: 'Fröja', coat: HorseCoat.FUX, at: { x: -458, z: 408 } },
  { name: 'Sir Kaffekask', barnName: 'Brunte', coat: HorseCoat.BRUN, at: { x: -478, z: 422 } },
  { name: 'Lakritsbaronen', barnName: 'Svarten', coat: HorseCoat.SVART, at: { x: -466, z: 440 } },
];

export const WALK_MS = 1.1; // ambling to another patch (m/s): a farm horse's slow walk
const COME_MS = 2.2; // walking over to you: a brisk walk, still below the trot (render/horse-meshes.ts), so a horse from
// the paddock's far side reaches you in about 25 s (m/s)
const TURN_RAD_S = 2; // how fast a horse turns (rad/s)
const TURN_FIRST_RAD = 1; // a way further round than this, it turns on the spot before it walks, as Bulten does (rad)
const GRAZE_S = 6,
  GRAZE_SPREAD_S = 10; // grazing lasts this long and up to this much more (s)
const DOZE_S = 12,
  DOZE_SPREAD_S = 12, // dozing lasts this long and up to this much more (s)
  DOZE_SHARE = 0.25; // the share of grazes that end in a doze rather than a walk
const WANDER_M = 14; // a walk goes at most this far (m)
const PICK_TRIES = 8; // spots tried for a walk before it grazes on where it is
const WALK_MIN_SHARE = 0.3; // a walk goes at least this share of WANDER_M
export const FENCE_KEEP_M = 1.4; // how far inside the fence a horse keeps (m): about half its length
export const AT_FENCE_M = 1.1; // one that comes to you stands this far in, its chest at the fence and its head over it (m)
const SPACE_M = 2.5; // how far apart the horses keep, middle to middle (m)
export const BUMP_M = 2.3; // nearer than this, middle to middle, a horse steps only away: a horse is 2.2 m long (m)
const CURIOUS_M = 12; // you within this of the fence (or inside it), on foot: a horse comes over (m)
// you this far from where a horse comes to or stands at the fence: it goes back to grazing (m). Keep it over CURIOUS_M
// plus how far in a horse stands (AT_FENCE_M, a little more in a corner), or one is sent to you and gives up at once
export const LEAVE_M = 16;
const WATCH_MAX_S = 45; // a horse at the fence goes back after this long anyway (s), unless you pet it
const COME_MAX_S = 45; // one on its way to you gives up after this long (s): long enough to cross the paddock
export const COME_BLOCKED_S = 3; // one on its way to you that stands blocked this long gives up (s)
export const COME_AGAIN_S = 10; // once one has gone back, this long before another comes (s)
const ARRIVE_M = 0.15; // within this of where it walks to, it is there (m)
const FRONT_M = 1.6; // inside the paddock with you, it stops this far from you (m)
export const PET_M = 3; // reach to pet a horse, middle to you (m): its head reaches 1.5 m in front of its middle, over the fence
const PET_S = 2; // a pet's nod lasts this long (s)
// a horse you got off outside the paddock grazes where it stands, since its walks only go inside; once you are this far
// from it, it is back in the paddock, as a parked car you left is taken away out of sight (m)
export const HOME_FAR_M = 200;

/** How a step of a walk went. */
const Walked = {
  /** it stepped, and has further to go */
  ON: 'on',
  /** it is where it was going */
  THERE: 'there',
  /** a step would take it nearer the fence than it keeps, or into another horse */
  BLOCKED: 'blocked',
} as const;
type Walked = (typeof Walked)[keyof typeof Walked];

const MIDDLE = vertexCentre(PADDOCK_CORNERS); // the paddock's middle, the way in from any side
const INSIDE_STEP_M = 0.1, // keepInside moves a point in by this much at a time (m)
  INSIDE_STEPS = 40; // and at most this many times

const _near: Point = { x: 0, z: 0 }, // nearestOnOutline's answer, for the checks
  _to: Point = { x: 0, z: 0 }; // where a horse sent to you walks to, apart from _near, which those checks overwrite

/** Whether (x, z) is inside the paddock and at least `keepM` from its fence. */
export function inPaddock(x: number, z: number, keepM = FENCE_KEEP_M) {
  return pointInPolygon(PADDOCK_CORNERS, x, z) && nearestOnOutline(PADDOCK_CORNERS as number[], x, z, _near) >= keepM;
}

/** The paddock's horses: grazes, walks and dozes them, and sends one to the fence when you stand by it. */
export class HorseHerd {
  readonly horses: Horse[];
  private readonly g: HorseHerdDeps;
  private readonly rnd = makeRnd(97); // its own stream (AGENTS.md, rule 5): never the shared rnd()
  private comeAgainS = 0; // s until another horse may come to you

  constructor(g: HorseHerdDeps) {
    this.g = g;
    this.horses = HORSES.map(({ name, barnName, coat, at }) => ({
      name,
      barnName,
      coat,
      x: at.x,
      z: at.z,
      h: this.rnd() * Math.PI * 2,
      v: 0,
      keeper: Keeper.VILLAGE, // the farm's: riding one off is theft (riding.ts)
      dmg: 0,
      state: HorseState.GRAZE,
      t: GRAZE_S * this.rnd(), // staggered, so they don't all look up at once
      tx: at.x,
      tz: at.z,
      petS: 0,
      blockedS: 0,
    }));
  }

  /** The horse you ride, if you do. */
  get ridden(): Horse | null {
    for (const k of this.horses) if (k.state === HorseState.RIDDEN) return k;
    return null;
  }

  /** The horse that comes or stands at the fence for you, if one does. */
  get curious(): Horse | null {
    for (const k of this.horses) if (k.state === HorseState.COME || k.state === HorseState.WATCH) return k;
    return null;
  }

  /** Moves every horse `dt` s on. */
  update(dt: number) {
    const you = this.g.you();
    this.comeAgainS = Math.max(0, this.comeAgainS - dt);
    if (you && !this.curious && this.comeAgainS <= 0 && this.nearFence(you)) this.sendOne(you);
    const where = this.g.where();
    for (const k of this.horses) {
      if (k.state === HorseState.RIDDEN) continue; // you steer it
      if (!pointInPolygon(PADDOCK_CORNERS, k.x, k.z) && Math.hypot(k.x - where.x, k.z - where.z) > HOME_FAR_M)
        this.sendHome(k);
      else this.updateHorse(k, you, dt);
    }
  }

  /** You get on `k`: it stands for you, and the one coming to you goes back to grazing. */
  takeUp(k: Horse) {
    for (const o of this.horses) if (o.state === HorseState.COME || o.state === HorseState.WATCH) this.graze(o);
    k.state = HorseState.RIDDEN;
    k.v = k.petS = k.blockedS = 0;
    k.tx = k.x; // where it was going no longer holds a spot for it (crowded)
    k.tz = k.z;
  }

  /** You are off `k`: it stops and grazes where it stands, in the paddock or out of it. */
  letGo(k: Horse) {
    k.tx = k.x;
    k.tz = k.z;
    this.graze(k);
    this.comeAgainS = COME_AGAIN_S; // it doesn't walk straight back to you
  }

  /** `k` is back in the paddock where it stood at the start, grazing, as if it had walked home. */
  sendHome(k: Horse) {
    const at = HORSES[this.horses.indexOf(k)]!.at;
    k.x = k.tx = at.x;
    k.z = k.tz = at.z;
    this.graze(k);
  }

  /** The horse E would pet where you stand: the nearest within reach, or null. */
  petTarget(you: Point): Horse | null {
    let best: Horse | null = null,
      bestD = PET_M;
    for (const k of this.horses) {
      const d = Math.hypot(k.x - you.x, k.z - you.z);
      if (d < bestD && k.state !== HorseState.RIDDEN) {
        best = k;
        bestD = d;
      }
    }
    return best;
  }

  /** E by a horse: it stands for you, turns its head to you and nods; it stays at the fence a while longer. */
  pet(k: Horse) {
    // one horse at a time stands for you: one that was coming goes back to grazing when you pet another
    for (const o of this.horses)
      if (o !== k && (o.state === HorseState.COME || o.state === HorseState.WATCH)) this.graze(o);
    k.tx = k.x;
    k.tz = k.z;
    k.petS = PET_S;
    k.v = 0;
    k.state = HorseState.WATCH;
    k.t = WATCH_MAX_S;
    this.comeAgainS = 0;
  }

  private updateHorse(k: Horse, you: Point | null, dt: number) {
    k.t -= dt;
    k.petS = Math.max(0, k.petS - dt);
    switch (k.state) {
      case HorseState.GRAZE:
        k.v = 0;
        if (k.t <= 0) this.afterGraze(k);
        break;
      case HorseState.DOZE:
        k.v = 0;
        if (k.t <= 0) this.graze(k);
        break;
      case HorseState.WALK:
        if (this.walk(k, WALK_MS, dt) !== Walked.ON) this.graze(k);
        break;
      case HorseState.COME:
        // blocked, it waits a moment for the way to clear; it gives up when that or its time runs out
        if (!you || k.t <= 0 || k.blockedS > COME_BLOCKED_S || this.leftBy(k, you)) this.goBack(k);
        else {
          const walked = this.walk(k, COME_MS, dt, AT_FENCE_M);
          k.blockedS = walked === Walked.BLOCKED ? k.blockedS + dt : 0;
          if (walked === Walked.THERE) {
            k.state = HorseState.WATCH;
            k.t = WATCH_MAX_S;
          }
        }
        break;
      case HorseState.WATCH:
        k.v = 0;
        if (!you || k.t <= 0 || this.leftBy(k, you)) this.goBack(k);
        else this.turnTo(k, Math.atan2(you.x - k.x, -(you.z - k.z)), dt);
        break;
    }
  }

  // you are further than LEAVE_M from where the horse comes to you or stands for you: from the fence, not the horse, so
  // one from the far side still sets out
  private leftBy(k: Horse, you: Point) {
    return Math.hypot(you.x - k.tx, you.z - k.tz) > LEAVE_M;
  }

  // you within CURIOUS_M of the fence, outside or in
  private nearFence(you: Point) {
    return (
      pointInPolygon(PADDOCK_CORNERS, you.x, you.z) ||
      nearestOnOutline(PADDOCK_CORNERS as number[], you.x, you.z, _near) < CURIOUS_M
    );
  }

  // the nearest horse awake or asleep walks over: to the fence in front of you, or, with you inside, to a step from you
  private sendOne(you: Point) {
    let k: Horse | null = null,
      bestD = Infinity;
    for (const h of this.horses) {
      const d = Math.hypot(h.x - you.x, h.z - you.z);
      // one you left outside the fence can't walk to it from in here: it grazes where it is until it goes home
      if (d < bestD && pointInPolygon(PADDOCK_CORNERS, h.x, h.z)) {
        k = h;
        bestD = d;
      }
    }
    if (!k) return;
    let tx: number, tz: number;
    if (pointInPolygon(PADDOCK_CORNERS, you.x, you.z)) {
      const d = Math.max(bestD, 0.01);
      tx = you.x + ((k.x - you.x) / d) * FRONT_M;
      tz = you.z + ((k.z - you.z) / d) * FRONT_M;
    } else {
      nearestOnOutline(PADDOCK_CORNERS as number[], you.x, you.z, _near);
      tx = _near.x;
      tz = _near.z;
    }
    this.keepInside(tx, tz, _to, AT_FENCE_M);
    k.state = HorseState.COME;
    k.tx = _to.x;
    k.tz = _to.z;
    k.t = COME_MAX_S;
    k.blockedS = 0;
  }

  private goBack(k: Horse) {
    this.graze(k);
    this.comeAgainS = COME_AGAIN_S;
  }

  private graze(k: Horse) {
    k.state = HorseState.GRAZE;
    k.t = GRAZE_S + this.rnd() * GRAZE_SPREAD_S;
    k.v = 0;
  }

  private afterGraze(k: Horse) {
    const { rnd } = this;
    if (rnd() < DOZE_SHARE) {
      k.state = HorseState.DOZE;
      k.t = DOZE_S + rnd() * DOZE_SPREAD_S;
      return;
    }
    for (let i = 0; i < PICK_TRIES; i++) {
      const a = rnd() * Math.PI * 2,
        d = WANDER_M * (WALK_MIN_SHARE + (1 - WALK_MIN_SHARE) * rnd()),
        x = k.x + Math.sin(a) * d,
        z = k.z - Math.cos(a) * d;
      if (!inPaddock(x, z) || this.crowded(k, x, z)) continue;
      k.state = HorseState.WALK;
      k.tx = x;
      k.tz = z;
      return;
    }
    this.graze(k);
  }

  // another horse stands, or is going, within SPACE_M of (x, z)
  private crowded(k: Horse, x: number, z: number) {
    for (const o of this.horses)
      if (o !== k && (Math.hypot(o.x - x, o.z - z) < SPACE_M || Math.hypot(o.tx - x, o.tz - z) < SPACE_M)) return true;
    return false;
  }

  // (x, z) moved inside the paddock by `keepM`, towards its middle, into `out`: the paddock is convex, so the way to its
  // middle is the way in from any side
  private keepInside(x: number, z: number, out: Point, keepM: number) {
    const { x: mx, z: mz } = MIDDLE;
    out.x = x;
    out.z = z;
    for (let i = 0; i < INSIDE_STEPS && !inPaddock(out.x, out.z, keepM); i++) {
      const d = Math.hypot(mx - out.x, mz - out.z) || 1,
        s = Math.min(d, INSIDE_STEP_M);
      out.x += ((mx - out.x) / d) * s;
      out.z += ((mz - out.z) / d) * s;
    }
  }

  // a step at `ms` towards (tx, tz): it turns on the spot first when that way is far round, then walks the way it faces,
  // turning as it goes, slower the further round it still has to turn, so near a target off to its side it curves in
  // rather than stopping and starting each frame. Nearer the fence than `keepM`, or nearer another horse than BUMP_M, it may still step, but only
  // away, so one that came to the fence for you can leave it and two that met can part
  private walk(k: Horse, ms: number, dt: number, keepM = FENCE_KEEP_M): Walked {
    const dx = k.tx - k.x,
      dz = k.tz - k.z,
      d = Math.hypot(dx, dz);
    if (d < ARRIVE_M) {
      k.v = 0;
      return Walked.THERE;
    }
    const want = Math.atan2(dx, -dz);
    this.turnTo(k, want, dt);
    const off = Math.abs(wrap(want - k.h));
    // once it walks, it keeps walking until the way is more than a right angle round
    if (off > (k.v > 0 ? Math.PI / 2 : TURN_FIRST_RAD)) {
      k.v = 0;
      return Walked.ON;
    }
    const step = Math.min(ms * dt * Math.cos(off), d),
      x = k.x + Math.sin(k.h) * step,
      z = k.z - Math.cos(k.h) * step;
    if (this.bumps(k, x, z) || this.nearsFence(k, x, z, keepM)) {
      k.v = 0;
      return Walked.BLOCKED;
    }
    k.x = x;
    k.z = z;
    k.v = step / dt;
    return Walked.ON;
  }

  // a step to (x, z) brings k nearer another horse that is already within BUMP_M of where it lands
  private bumps(k: Horse, x: number, z: number) {
    for (const o of this.horses) {
      if (o === k) continue;
      const after = Math.hypot(o.x - x, o.z - z);
      if (after < BUMP_M && after < Math.hypot(o.x - k.x, o.z - k.z)) return true;
    }
    return false;
  }

  // a step to (x, z) leaves the paddock, or lands nearer the fence than `keepM` and nearer it than k stands now
  private nearsFence(k: Horse, x: number, z: number, keepM: number) {
    if (!pointInPolygon(PADDOCK_CORNERS, x, z)) return true;
    const after = nearestOnOutline(PADDOCK_CORNERS as number[], x, z, _near);
    return after < keepM && after < nearestOnOutline(PADDOCK_CORNERS as number[], k.x, k.z, _near);
  }

  private turnTo(k: Horse, want: number, dt: number) {
    k.h = wrap(k.h + Math.max(-TURN_RAD_S * dt, Math.min(TURN_RAD_S * dt, wrap(want - k.h))));
  }
}
