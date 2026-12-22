// What someone does while they stay somewhere on their day (day-timeline.ts), so nobody stands there frozen: they look
// about them, now this way, now that, and someone with room to roam ambles from spot to spot about the place, pausing at
// each, and is back where they belong before they go on. Planned once a stay, from a stream of its own, and then a
// function of the seconds into it, so every player sees the same, as the timeline is. Plain data and functions, no
// three.js or DOM. Knallen and Dragen at the stops of their round are the first to linger (knallen-round.ts).

import { wrap } from '#world/math';
import type { Rnd } from '#world/random';
import type { Spot } from './walk-router';

/** How someone looks about while they stand: another way every `everyS` to `everyS + spreadS` (s), up to `rad` either
 * side of the way they stand (rad). */
export interface LookAbout {
  everyS: number;
  spreadS: number;
  rad: number;
}

/** How someone roams about the place they stay at: to spots `minM` to `minM + spreadM` from its middle (m), within
 * `arcRad` either side of the heading `sideRad` from the way they stand (π/2 is their right; an `arcRad` of π is all
 * round, for someone alone in a yard), at `ms` (m/s), pausing `pauseS` to `pauseS + spreadS` at each (s), turning there
 * up to `lookRad` from the way they stand and looking about that; at home the first and last `homeS` of the stay (s). */
export interface Roam {
  minM: number;
  spreadM: number;
  sideRad: number;
  arcRad: number;
  ms: number;
  pauseS: number;
  pauseSpreadS: number;
  lookRad: number;
  homeS: number;
}

/** How someone lingers: either part may be null. */
export interface LingerStyle {
  look: Readonly<LookAbout> | null;
  roam: Readonly<Roam> | null;
  /** how long a turn where they stand takes (s) */
  turnS: number;
}

/** A stay to linger through. */
export interface LingerStay {
  /** the middle of the place: what the roam's spots are about */
  around: Spot;
  /** where they stand when they aren't roaming */
  home: Spot;
  /** the way they stand, and the way they turn to before they leave (rad) */
  h: number;
  leaveH: number;
  /** how long the stay is (s) */
  stayS: number;
  /** whether they can stand at a spot (off the carriageway, out of the water, clear of walls): a roam goes only to such
   * spots, by such ways. Anywhere, without it. Ask only of what is the same for every player all day, the map as it is
   * drawn, never what changes in play (a house built, a tree snapped), or players see different roams */
  canStand?: (x: number, z: number) => boolean;
}

/** A walk from one spot to the next on a roam, and the way they look while they wait there. */
interface Amble {
  s: number; // when they set off (s)
  walkS: number; // how long the walk takes (s)
  from: Spot;
  to: Spot;
  fromH: number; // the way they faced before it, turning from it as they set off (rad)
  h: number; // the way they walk (rad)
  restH: number; // the way they turn to look once there (rad)
}

/** Turning to look another way. */
interface Glance {
  s: number; // when they start to turn (s)
  fromH: number;
  h: number;
}

/** A stay's lingering, planned. */
export interface Linger {
  home: Spot;
  h: number;
  turnS: number;
  ambles: Amble[];
  glances: Glance[];
}

/** Plans `stay` lingered through in `style`, from `rnd`, a stream of the stay's own. */
export function planLinger(rnd: Rnd, stay: Readonly<LingerStay>, style: Readonly<LingerStyle>): Linger {
  const plan: Linger = {
    home: stay.home,
    h: stay.h,
    turnS: style.turnS,
    ambles: style.roam ? planRoam(rnd, stay, style.roam, style.turnS) : [],
    glances: style.look ? planLook(rnd, stay, style.look, style.turnS) : [],
  };
  // each walk of the roam turns them from wherever they were looking as they set off: about them at home, or about
  // where they'd paused
  for (const a of plan.ambles) a.fromH = lingerAt(plan, a.s - 1e-9, _before).h;
  return plan;
}

const _before = { x: 0, z: 0, h: 0 };

// how far their looking about has turned them from the way they stand, `t` s into the stay: summed glance by glance,
// never wrapped, so it never jumps from one side round to the other (rad)
function lookedAt(plan: Readonly<Linger>, t: number) {
  let off = 0;
  for (const g of plan.glances) if (t >= g.s) off += wrap(g.h - g.fromH) * eased((t - g.s) / plan.turnS);
  return off;
}

/** Where `plan` has them `t` s into the stay, and the way they face, into `out`: at home, looking about, until they
 * set off on their roam; then turning on the spot to the way they'll walk, walking it, and looking about where they
 * pause, about the way they turned to there; back home, about the way they stand. */
export function lingerAt(plan: Readonly<Linger>, t: number, out: { x: number; z: number; h: number }) {
  const looked = lookedAt(plan, t),
    { ambles, turnS } = plan;
  out.x = plan.home.x;
  out.z = plan.home.z;
  out.h = wrap(plan.h + looked);
  let a: Amble | undefined;
  for (const b of ambles) if (t >= b.s) a = b;
  if (!a) return out;
  const walkFrom = a.s + turnS,
    k = a.walkS > 0 ? (t - walkFrom) / a.walkS : 1;
  if (t < walkFrom) {
    out.x = a.from.x;
    out.z = a.from.z;
    out.h = turned(a.fromH, a.h, (t - a.s) / turnS);
  } else if (k < 1) {
    out.x = a.from.x + (a.to.x - a.from.x) * k;
    out.z = a.from.z + (a.to.z - a.from.z) * k;
    out.h = a.h;
  } else {
    out.x = a.to.x;
    out.z = a.to.z;
    // turning the short way to the way they rest, decided once, with their looking about on top: about the way they
    // turned to at a spot, about the way they stand back home
    const turn = eased((t - walkFrom - a.walkS) / turnS),
      restH = a === ambles[ambles.length - 1] ? plan.h : a.restH;
    out.h = wrap(a.h + (wrap(restH - a.h) + looked) * turn);
  }
  return out;
}

// From home after `homeS`, spot after spot, each turn, walk and pause taken only while there's time to turn and walk
// home from it with `homeS` left; then home. Spots within an arc narrower than a half circle stay at least
// `minM` × cos(arcRad) from the middle all the way between two, as a chord of a circle about it does: never through
// whoever stands there.
function planRoam(rnd: Rnd, stay: Readonly<LingerStay>, roam: Readonly<Roam>, turnS: number): Amble[] {
  const { home, h, stayS } = stay,
    ambles: Amble[] = [];
  let s = roam.homeS,
    from = home;
  for (;;) {
    const to = spotFrom(rnd, stay, roam, from);
    if (!to) break;
    const walkS = dist(from, to) / roam.ms,
      waitS = roam.pauseS + rnd() * roam.pauseSpreadS,
      restH = h + (rnd() * 2 - 1) * roam.lookRad;
    if (s + turnS + walkS + waitS + turnS + dist(to, home) / roam.ms > stayS - roam.homeS) break;
    // fromH is worked out once the plan is whole (planLinger)
    ambles.push({ s, walkS, from, to, fromH: h, h: headingTo(from, to), restH });
    s += turnS + walkS + waitS;
    from = to;
  }
  if (ambles.length)
    ambles.push({
      s,
      walkS: dist(from, home) / roam.ms,
      from,
      to: home,
      fromH: h,
      h: headingTo(from, home),
      restH: stay.leaveH, // unused: home, they look about as at home
    });
  return ambles;
}

// a spot to roam to from `from`, about the middle on their side, that they can stand at and walk to and home from; null
// when SPOT_TRIES find none
function spotFrom(rnd: Rnd, stay: Readonly<LingerStay>, roam: Readonly<Roam>, from: Spot): Spot | null {
  const { around, home, h, canStand } = stay;
  for (let i = 0; i < SPOT_TRIES; i++) {
    const a = h + roam.sideRad + (rnd() * 2 - 1) * roam.arcRad,
      r = roam.minM + rnd() * roam.spreadM,
      to = { x: around.x + Math.sin(a) * r, z: around.z - Math.cos(a) * r };
    if (!canStand || (clearWay(from, to, canStand) && clearWay(to, home, canStand))) return to;
  }
  return null;
}

// A glance every so often while there's time for it, the last turning them the way they'll leave a moment before they do.
function planLook(rnd: Rnd, stay: Readonly<LingerStay>, look: Readonly<LookAbout>, turnS: number): Glance[] {
  const glances: Glance[] = [],
    lastS = Math.max(0, stay.stayS - 2 * turnS);
  let h = stay.h;
  for (let s = look.everyS + rnd() * look.spreadS; s + turnS < lastS; s += look.everyS + rnd() * look.spreadS) {
    const next = stay.h + (rnd() * 2 - 1) * look.rad;
    glances.push({ s, fromH: h, h: next });
    h = next;
  }
  glances.push({ s: lastS, fromH: h, h: stay.leaveH });
  return glances;
}

// the share `k` (0 to 1, clamped) of a turn, eased in and out
function eased(k: number) {
  const t = Math.min(1, Math.max(0, k));
  return t * t * (3 - 2 * t);
}

// the share `k` of a turn from `from` to `to`, the short way round
const turned = (from: number, to: number, k: number) => wrap(from + wrap(to - from) * eased(k));

const SPOT_TRIES = 6, // a roam tries this many spots before it settles for home,
  WAY_STEP_M = 0.5; // checking the ways to it and back every this far (m)

// whether they can stand all the way from `a` to `b`
function clearWay(a: Spot, b: Spot, canStand: (x: number, z: number) => boolean) {
  const n = Math.max(1, Math.ceil(dist(a, b) / WAY_STEP_M));
  for (let i = 1; i <= n; i++) if (!canStand(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
  return true;
}

const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const headingTo = (a: Spot, b: Spot) => Math.atan2(b.x - a.x, -(b.z - a.z));
