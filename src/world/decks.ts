// Decks over water that are no road bridge (#2602): Slättsjön's jetties. Plank rectangles in a frame of their own
// (landmarkPoint's), floating a fixed height over the lake. Within its planks a deck is the ground and dry, as a bridge
// deck is (bridges.ts); unlike a bridge it has no railings, so it is left by stepping or driving off its edge, and the
// lake bed beside it is the ground you wade on. What reads x and z only would lift someone wading beside it up onto it:
// `keepOff` stops them at its side instead, as its movers ask after each move. Pure: no three.js.
import { landmarkPoint } from './landmarks';
import { fromFrame, inFrame } from './polygon';

/** One rectangle of planks, in its deck's frame (m) */
export interface Plank {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

/** A deck: its frame (origin and turn, as a landmark's) and its planks; the first plank's far end (v1) is over the water. */
export interface Deck {
  x: number;
  z: number;
  angle: number;
  planks: readonly Plank[];
}

/** how high the planks' top floats over the lake (m): a jetty on floats, estimated */
export const DECK_RISE_M = 0.4;
/**
 * how far below a deck's top your feet, or a car's wheels, can be and still step up onto it (m): from the shore at its
 * end, or from ankle-deep water there; never from the lake bed beside it
 */
export const DECK_STEP_M = 0.5;
/** how deep the planks and the floats under them reach below the deck's top, as one solid (m) */
const DECK_DEPTH_M = 0.6;

const _at = { u: 0, v: 0 },
  _at2 = { u: 0, v: 0 };

// where the segment from (u, v) along (du, dv) first enters the plank, as a share of its length; -1 where it misses it, 0
// where it starts on it: each axis cuts the share down to its own span in turn
function enters(u: number, v: number, du: number, dv: number, k: Plank) {
  let t0 = 0,
    t1 = 1;
  for (let axis = 0; axis < 2; axis++) {
    const p = axis ? v : u,
      d = axis ? dv : du,
      lo = axis ? k.v0 : k.u0,
      hi = axis ? k.v1 : k.u1;
    if (d === 0) {
      if (p < lo || p > hi) return -1;
      continue;
    }
    const a = (lo - p) / d,
      b = (hi - p) / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
    if (t0 > t1) return -1;
  }
  return t0;
}
/** how far before a deck's first plank someone steps on and off, on the shore (m) */
const SHORE_END_M = 0.6;
/** at a meeting of planks once this near it (m) */
const AT_MEETING_M = 0.3;
/** on a plank this far past its edge, for walking: the next meeting is often right at it (m) */
const ON_PLANK_M = 0.05;
/** how far out from a deck's corners someone in the water goes round it (m): past its poles, a body's breadth off */
const ROUND_M = 0.8;
/** and how far off its planks the way round keeps, between those corners (m): outside the poles, 0.25 m off (slattsjon.ts) */
const CLEAR_M = 0.45;
const _m = { x: 0, z: 0 }, // meetings of planks along a deck (Decks.chainOn)
  _m2 = { x: 0, z: 0 };
const _grown: Plank = { u0: 0, u1: 0, v0: 0, v1: 0 }; // a plank and CLEAR_M round it

// whether (u, v) is within CLEAR_M of plank k
function near(k: Plank, u: number, v: number) {
  return u > k.u0 - CLEAR_M && u < k.u1 + CLEAR_M && v > k.v0 - CLEAR_M && v < k.v1 + CLEAR_M;
}

interface Placed {
  deck: Deck;
  top: number;
  // the corners to go round it by in the water, ROUND_M out from its planks' and clear of the others: u, v, u, v, …
  round: Float64Array;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** Standalone decks over water, for asking whether a point is on one, how high it stands, and who may step onto it. */
export class Decks {
  private readonly placed: Placed[];
  // the shortest way round a deck (way): each point's way from the start so far, the point before it, and whether it's
  // settled. Point 0 is the start, 1 the goal, the rest the deck's `round` corners; made once, for the deck with most
  private readonly wayLen: Float64Array;
  private readonly wayBack: Int32Array;
  private readonly waySet: Uint8Array;
  private readonly wayEnds = new Float64Array(4); // the start's u and v, then the goal's

  /** `levelAt` is the water's level (WaterBodies.levelAt), read at each deck's far end once. */
  constructor(decks: readonly Deck[], levelAt: (x: number, z: number) => number) {
    this.placed = decks.map(deck => {
      const stem = deck.planks[0];
      const far = landmarkPoint(deck, (stem.u0 + stem.u1) / 2, stem.v1);
      const corners = deck.planks.flatMap(p => [
        landmarkPoint(deck, p.u0, p.v0),
        landmarkPoint(deck, p.u1, p.v0),
        landmarkPoint(deck, p.u0, p.v1),
        landmarkPoint(deck, p.u1, p.v1),
      ]);
      const round: number[] = [];
      for (const k of deck.planks)
        for (const u of [k.u0 - ROUND_M, k.u1 + ROUND_M])
          for (const v of [k.v0 - ROUND_M, k.v1 + ROUND_M])
            if (
              !deck.planks.some(
                o => u > o.u0 - ROUND_M && u < o.u1 + ROUND_M && v > o.v0 - ROUND_M && v < o.v1 + ROUND_M,
              )
            )
              round.push(u, v);
      return {
        deck,
        top: levelAt(far.x, far.z) + DECK_RISE_M,
        round: Float64Array.from(round),
        x0: Math.min(...corners.map(c => c.x)),
        x1: Math.max(...corners.map(c => c.x)),
        z0: Math.min(...corners.map(c => c.z)),
        z1: Math.max(...corners.map(c => c.z)),
      };
    });
    const most = 2 + Math.max(0, ...this.placed.map(p => p.round.length / 2));
    this.wayLen = new Float64Array(most);
    this.wayBack = new Int32Array(most);
    this.waySet = new Uint8Array(most);
  }

  /** The top of the planks at (x, z), or null off every deck. */
  deckAt(x: number, z: number) {
    for (const p of this.placed) {
      if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue;
      const { u, v } = inFrame(p.deck, x, z, _at);
      for (const k of p.deck.planks) if (u >= k.u0 && u <= k.u1 && v >= k.v0 && v <= k.v1) return p.top;
    }
    return null;
  }

  /**
   * Each plank rectangle as a box: its middle and half its size (m), turned about the vertical by `rotationY`, from its
   * top down DECK_DEPTH_M, as PhysicsWorldOptions.blocks are given.
   */
  boxes() {
    return this.placed.flatMap(({ deck, top }) =>
      deck.planks.map(k => {
        const { x, z } = landmarkPoint(deck, (k.u0 + k.u1) / 2, (k.v0 + k.v1) / 2);
        // a turn by rotationY takes the box's x to (cos, -sin) of it: -angle takes it along the frame's u
        return {
          x,
          y: top - DECK_DEPTH_M / 2,
          z,
          hx: (k.u1 - k.u0) / 2,
          hy: DECK_DEPTH_M / 2,
          hz: (k.v1 - k.v0) / 2,
          rotationY: -deck.angle,
        };
      }),
    );
  }

  /**
   * How steeply (m up per m out) a line from a point on you at (px, py, pz) out towards the camera at (cx, cz) must
   * climb to pass `clear` m over every deck it crosses, the nearest edge asking most; 0 with none in the way (#2806).
   */
  slopeOver(px: number, py: number, pz: number, cx: number, cz: number, clear: number) {
    let slope = 0;
    const run = Math.hypot(cx - px, cz - pz);
    for (const p of this.placed) {
      if (py >= p.top + clear) continue; // over the planks already: no deck of this one can be in the way
      if (Math.max(px, cx) < p.x0 || Math.min(px, cx) > p.x1 || Math.max(pz, cz) < p.z0 || Math.min(pz, cz) > p.z1)
        continue;
      const { u: pu, v: pv } = inFrame(p.deck, px, pz, _at);
      const { u: cu, v: cv } = inFrame(p.deck, cx, cz, _at2);
      for (const k of p.deck.planks) {
        const enter = enters(pu, pv, cu - pu, cv - pv, k);
        if (enter > 0) slope = Math.max(slope, (p.top + clear - py) / (enter * run));
      }
    }
    return slope;
  }

  onDeck(x: number, z: number) {
    return this.deckAt(x, z) !== null;
  }

  /**
   * Keeps `o`, just moved from (x0, z0) with its feet at `feetY`, off any deck more than DECK_STEP_M over them: someone
   * wading on the bed beside it, or a car in the lake. It slides along the deck's side where it can, else goes back to
   * (x0, z0). True when it was stopped.
   */
  keepOff(o: { x: number; z: number }, x0: number, z0: number, feetY: number) {
    if (!this.blocks(o.x, o.z, feetY)) return false;
    if (!this.blocks(o.x, z0, feetY)) o.z = z0;
    else if (!this.blocks(x0, o.z, feetY)) o.x = x0;
    else {
      o.x = x0;
      o.z = z0;
    }
    return true;
  }

  /**
   * Where someone at `from` heads next for `to` (into `out`), as people walk a jetty: on at its shore end and along its
   * planks, one into the next in their order, and off the same way; straight to `to` when no deck is between them. The
   * planks of each deck are a chain, each overlapping the next (the bathing jetty's: shore end, stem, arm). Returns how
   * long the whole way to `to` is from `from` (m).
   */
  wayOver(from: { x: number; z: number }, to: { x: number; z: number }, out: { x: number; z: number }): number {
    out.x = to.x;
    out.z = to.z;
    let on: Placed | null = null, // the deck whose planks they walk, or walk to
      rest = 0; // the way on from `out` to `to`
    for (const p of this.placed) {
      const b = this.plankOf(p, to.x, to.z, -1, true);
      // the shore before the first plank walks as part of it on the way up, not for someone just passing by it
      let a = this.plankOf(p, from.x, from.z, b, b >= 0);
      while (a !== b) {
        const next = a + (b > a ? 1 : -1);
        this.meeting(p.deck, Math.min(a, next), out);
        // there already: on to the next meeting, or to `to` itself
        if (Math.hypot(out.x - from.x, out.z - from.z) > AT_MEETING_M) break;
        a = next;
        out.x = to.x;
        out.z = to.z;
      }
      if (a !== b) {
        on = p;
        rest = this.chainOn(p.deck, a, b, out, to);
        if (a >= 0) return Math.hypot(out.x - from.x, out.z - from.z) + rest; // along the planks: no deck in the way
        break;
      }
    }
    // in the water, or on the shore: round every deck between them and where they head, not through it
    let len = -1;
    for (const p of this.placed)
      if (this.plankOf(p, from.x, from.z, -1, p === on) < 0) {
        const round = this.round(p, from, out);
        if (len < 0) len = round; // the first deck in the way: the way round another one is a little longer, if ever
      }
    return (len < 0 ? Math.hypot(out.x - from.x, out.z - from.z) : len) + rest;
  }

  // the way along deck's planks from the meeting `at` (plank a's with the next towards b) through the others to `to`
  private chainOn(deck: Deck, a: number, b: number, at: { x: number; z: number }, to: { x: number; z: number }) {
    let len = 0;
    _m.x = at.x;
    _m.z = at.z;
    for (let i = a + (b > a ? 1 : -1); i !== b; i += b > a ? 1 : -1) {
      this.meeting(deck, Math.min(i, i + (b > a ? 1 : -1)), _m2);
      len += Math.hypot(_m2.x - _m.x, _m2.z - _m.z);
      _m.x = _m2.x;
      _m.z = _m2.z;
    }
    return len + Math.hypot(to.x - _m.x, to.z - _m.z);
  }

  /**
   * Where someone at `from`, off p's planks, heads next on the shortest way to `goal` (changed in place) that keeps
   * ROUND_M off them, round one end or the other: `goal` itself when the planks aren't in the way. Returns how long the
   * way to `goal` is.
   */
  private round(p: Placed, from: { x: number; z: number }, goal: { x: number; z: number }): number {
    const { deck, round } = p,
      { u: fu, v: fv } = inFrame(deck, from.x, from.z, _at),
      { u: gu, v: gv } = inFrame(deck, goal.x, goal.z, _at2);
    if (this.clear(deck, fu, fv, gu, gv)) return Math.hypot(gu - fu, gv - fv);
    const n = 2 + round.length / 2,
      { wayLen: len, wayBack: back, waySet: set, wayEnds: ends } = this;
    ends[0] = fu;
    ends[1] = fv;
    ends[2] = gu;
    ends[3] = gv;
    // point i's u and v: the start, the goal, then the corners (no closures here: this runs every step)
    const uOf = Decks.uOf,
      vOf = Decks.vOf;
    len.fill(Infinity, 0, n);
    set.fill(0, 0, n);
    len[0] = 0;
    back[1] = -1;
    // Dijkstra over the corners, each pair joined where nothing of the deck is between them: a handful, so every pair
    for (;;) {
      let i = -1;
      for (let j = 0; j < n; j++) if (!set[j] && len[j] < Infinity && (i < 0 || len[j] < len[i])) i = j;
      if (i < 0 || i === 1) break;
      set[i] = 1;
      for (let j = 1; j < n; j++) {
        if (set[j]) continue;
        const d =
          len[i] + Math.hypot(uOf(round, ends, j) - uOf(round, ends, i), vOf(round, ends, j) - vOf(round, ends, i));
        if (
          d < len[j] &&
          this.clear(deck, uOf(round, ends, i), vOf(round, ends, i), uOf(round, ends, j), vOf(round, ends, j))
        ) {
          len[j] = d;
          back[j] = i;
        }
      }
    }
    if (back[1] < 0) return Math.hypot(gu - fu, gv - fv); // no way round (can't be, with the corners outside every plank): straight on
    // the first corner on the way that isn't where they stand already
    let i = 1,
      first = 1;
    while (i !== 0) {
      if (Math.hypot(uOf(round, ends, i) - fu, vOf(round, ends, i) - fv) > AT_MEETING_M) first = i;
      i = back[i];
    }
    if (first !== 1) fromFrame(deck, uOf(round, ends, first), vOf(round, ends, first), goal);
    return len[1];
  }

  private static uOf(round: Float64Array, ends: Float64Array, i: number) {
    return i < 2 ? ends[i * 2] : round[(i - 2) * 2];
  }

  private static vOf(round: Float64Array, ends: Float64Array, i: number) {
    return i < 2 ? ends[i * 2 + 1] : round[(i - 2) * 2 + 1];
  }

  // whether the straight line from (u0, v0) to (u1, v1), in deck's frame, keeps CLEAR_M off each of its planks, or
  // crosses none of one that an end of it is nearer than that already
  private clear(deck: Deck, u0: number, v0: number, u1: number, v1: number) {
    for (const k of deck.planks) {
      const m = near(k, u0, v0) || near(k, u1, v1) ? 0 : CLEAR_M;
      _grown.u0 = k.u0 - m;
      _grown.u1 = k.u1 + m;
      _grown.v0 = k.v0 - m;
      _grown.v1 = k.v1 + m;
      if (enters(u0, v0, u1 - u0, v1 - v0, _grown) >= 0) return false;
    }
    return true;
  }

  // the plank of p's deck at (x, z), the one nearest `towards` in the chain where planks overlap; -1 off the deck
  private plankOf(p: Placed, x: number, z: number, towards: number, shore: boolean) {
    const m = SHORE_END_M + AT_MEETING_M;
    if (x < p.x0 - m || x > p.x1 + m || z < p.z0 - m || z > p.z1 + m) return -1;
    const { u, v } = inFrame(p.deck, x, z, _at),
      { planks } = p.deck;
    let best = -1;
    for (let i = 0; i < planks.length; i++) {
      const k = planks[i],
        // the shore before the first plank, up to a step past where they step on, walks as part of it
        back = i === 0 && shore ? SHORE_END_M + AT_MEETING_M : ON_PLANK_M;
      if (u < k.u0 - ON_PLANK_M || u > k.u1 + ON_PLANK_M || v < k.v0 - back || v > k.v1 + ON_PLANK_M) continue;
      if (best < 0 || Math.abs(i - towards) < Math.abs(best - towards)) best = i;
    }
    return best;
  }

  // where plank i meets plank i + 1, into `out`: the middle of their overlap; for i = -1, the shore before the first
  private meeting(deck: Deck, i: number, out: { x: number; z: number }) {
    const b = deck.planks[i + 1];
    if (i < 0) {
      const at = landmarkPoint(deck, (b.u0 + b.u1) / 2, b.v0 - SHORE_END_M);
      out.x = at.x;
      out.z = at.z;
      return;
    }
    const a = deck.planks[i],
      at = landmarkPoint(
        deck,
        (Math.max(a.u0, b.u0) + Math.min(a.u1, b.u1)) / 2,
        (Math.max(a.v0, b.v0) + Math.min(a.v1, b.v1)) / 2,
      );
    out.x = at.x;
    out.z = at.z;
  }

  private blocks(x: number, z: number, feetY: number) {
    const top = this.deckAt(x, z);
    return top !== null && top - feetY > DECK_STEP_M;
  }
}
