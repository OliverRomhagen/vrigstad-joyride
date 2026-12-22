// A day as a timeline, for anyone whose day is planned rather than played out: pieces back to back from midnight to
// midnight, each a stay at one spot or a walk between two (walk-router.ts). Where they are is then a function of the
// hour alone, so every player on the same day finds them in the same place, as one village needs (docs/multiplayer.md),
// and `time 16:30` just puts them where they'd be. Plain data and functions, no three.js or DOM.
//
// What fills the day is each character's own planner: Knallen's round (knallen-round.ts) picks his stops and fits them
// between sunrise and sunset. The timeline only strings the pieces together and says where they lead at an hour. A
// character who reacts to the player keeps state of their own on top, as Draugr does at night.

import { wrap } from '#world/math';
import { pointAlong, type Spot, type Walk } from './walk-router';

/** A stay: where someone stands through a piece of the day, and the way they face (rad: 0 looks north, −z). */
export interface Stay {
  at: Spot;
  h: number;
}

/** A piece of a day, from `fromH` to `toH` (h, local): a stay or a walk. */
export type TimelinePiece = { fromH: number; toH: number } & ({ stay: Stay; walk: null } | { stay: null; walk: Walk });

/** Where someone is on their timeline at an hour. */
export interface Placed {
  x: number;
  z: number;
  /** heading (rad): 0 looks north (−z), π/2 east */
  h: number;
  /** metres walked on the piece's walk, 0 on a stay */
  walked: number;
}

/** Builds a day's timeline piece by piece, each starting where the one before ended, none past midnight. `T` is what
 * the character's planner keeps with each piece: what they're doing there, in its own words, spread under the
 * timeline's own fields, so it can't overwrite them. */
export class DayTimeline<T extends object> {
  readonly pieces: (TimelinePiece & T)[] = [];
  private h = 0;
  private readonly arrived = { x: 0, z: 0, h: 0 };

  /** A stay at `at` until `toH`, facing `h`, or the way the piece before left them facing. */
  stay(toH: number, at: Spot, what: T, h = this.facingH()): this {
    const fromH = this.h;
    this.h = this.until(toH);
    this.pieces.push({ ...what, fromH, toH: this.h, stay: { at, h }, walk: null });
    return this;
  }

  /** A stay of `hours`, as stay(). */
  stayFor(hours: number, at: Spot, what: T, h = this.facingH()): this {
    return this.stay(this.h + hours, at, what, h);
  }

  /** A walk taking `hours`. */
  walk(walk: Walk, hours: number, what: T): this {
    const fromH = this.h;
    this.h = this.until(fromH + hours);
    this.pieces.push({ ...what, fromH, toH: this.h, stay: null, walk });
    return this;
  }

  // a piece's end, kept from before its start and past midnight: a planner that runs late gets a shorter piece, not one
  // that pieceAt never finds, which would leave them standing in their last pose. A stay is cut short; a walk is still
  // walked whole, squeezed into the time left (placeAt), so they get there faster rather than stop partway
  private until(toH: number) {
    return Math.min(24, Math.max(this.h, toH));
  }

  // the way the last walk arrived, or the last stay faced, or north before either
  private facingH() {
    const before = this.pieces[this.pieces.length - 1];
    if (before?.walk) return pointAlong(before.walk, before.walk.len, this.arrived).h;
    return before?.stay?.h ?? 0;
  }
}

/** The index of the piece of `pieces` that `hour` is in, or −1 outside them all. */
export function pieceAt(pieces: readonly TimelinePiece[], hour: number): number {
  let i = -1;
  for (let j = 0; j < pieces.length; j++) if (hour >= pieces[j].fromH && hour < pieces[j].toH) i = j;
  return i;
}

/** Where `piece` has them at `hour`, into `out`: on a stay, its spot; on a walk, as far along it as the hour is through
 * the piece, at an even pace. */
export function placeAt(piece: TimelinePiece, hour: number, out: Placed): Placed {
  const { walk, stay } = piece;
  if (walk) {
    const s = ((hour - piece.fromH) / (piece.toH - piece.fromH)) * walk.len;
    pointAlong(walk, s, out);
    out.walked = s;
  } else {
    out.x = stay.at.x;
    out.z = stay.at.z;
    out.h = stay.h;
    out.walked = 0;
  }
  return out;
}

/** How someone keeps by another's side: how far behind on a walk, how far to one side, and over how much of the walk
 * their side turns from the way they stood to the way they walk (m). */
export interface Keeping {
  behindM: number;
  /** to the right of the way the other faces; negative is their left (m) */
  asideM: number;
  swingM: number;
}

/** Where someone keeping `k` stands beside another at `stay`, into `out`. */
export function besideAt(stay: Stay, k: Keeping, out: { x: number; z: number; h: number }) {
  out.x = stay.at.x + Math.cos(stay.h) * k.asideM;
  out.z = stay.at.z + Math.sin(stay.h) * k.asideM;
  out.h = stay.h;
  return out;
}

const _behind = { x: 0, z: 0, h: 0 };

/** Where someone keeping `k` is while the other is `s` m along `walk`, into `out`: a step behind on the same way, so
 * they follow round corners, and to the side; beside them where the walk starts and ends, where they stand. Their side
 * turns from `startH`, the way the two stood before the walk, over its first `k.swingM`, and to `endH`, the way they'll
 * stand after it, over its last, so they never swing across in a step. */
export function keepingAt(
  walk: Walk,
  s: number,
  k: Keeping,
  startH: number,
  endH: number,
  out: { x: number; z: number; h: number },
) {
  const behind = pointAlong(walk, s - Math.min(k.behindM, s, walk.len - s), _behind),
    from = Math.min(1, s / k.swingM),
    to = Math.min(1, (walk.len - s) / k.swingM),
    side = wrap(behind.h + wrap(startH - behind.h) * (1 - from) + wrap(endH - behind.h) * (1 - to));
  out.x = behind.x + Math.cos(side) * k.asideM;
  out.z = behind.z + Math.sin(side) * k.asideM;
  out.h = behind.h;
  return out;
}
