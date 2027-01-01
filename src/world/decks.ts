// Decks over water that are no road bridge (#2602): Slättsjön's jetties. Plank rectangles in a frame of their own
// (landmarkPoint's), floating a fixed height over the lake. Within its planks a deck is the ground and dry, as a bridge
// deck is (bridges.ts); unlike a bridge it has no railings, so it is left by stepping or driving off its edge, and the
// lake bed beside it is the ground you wade on. What reads x and z only would lift someone wading beside it up onto it:
// `keepOff` stops them at its side instead, as its movers ask after each move. Pure: no three.js.
import { landmarkPoint } from './landmarks';
import { inFrame } from './polygon';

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

interface Placed {
  deck: Deck;
  top: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** Standalone decks over water, for asking whether a point is on one, how high it stands, and who may step onto it. */
export class Decks {
  private readonly placed: Placed[];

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
      return {
        deck,
        top: levelAt(far.x, far.z) + DECK_RISE_M,
        x0: Math.min(...corners.map(c => c.x)),
        x1: Math.max(...corners.map(c => c.x)),
        z0: Math.min(...corners.map(c => c.z)),
        z1: Math.max(...corners.map(c => c.z)),
      };
    });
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
   * planks of each deck are a chain, each overlapping the next (the bathing jetty's: shore end, stem, arm).
   */
  wayOver(from: { x: number; z: number }, to: { x: number; z: number }, out: { x: number; z: number }) {
    out.x = to.x;
    out.z = to.z;
    for (const p of this.placed) {
      const b = this.plankOf(p, to.x, to.z, -1);
      let a = this.plankOf(p, from.x, from.z, b);
      while (a !== b) {
        const next = a + (b > a ? 1 : -1);
        this.meeting(p.deck, Math.min(a, next), out);
        // there already: on to the next meeting, or to `to` itself
        if (Math.hypot(out.x - from.x, out.z - from.z) > AT_MEETING_M) return out;
        a = next;
        out.x = to.x;
        out.z = to.z;
      }
    }
    return out;
  }

  // the plank of p's deck at (x, z), the one nearest `towards` in the chain where planks overlap; -1 off the deck
  private plankOf(p: Placed, x: number, z: number, towards: number) {
    const m = SHORE_END_M + AT_MEETING_M;
    if (x < p.x0 - m || x > p.x1 + m || z < p.z0 - m || z > p.z1 + m) return -1;
    const { u, v } = inFrame(p.deck, x, z, _at),
      { planks } = p.deck;
    let best = -1;
    for (let i = 0; i < planks.length; i++) {
      const k = planks[i],
        // the shore before the first plank, up to a step past where they step on, walks as part of it
        back = i === 0 ? SHORE_END_M + AT_MEETING_M : ON_PLANK_M;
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
