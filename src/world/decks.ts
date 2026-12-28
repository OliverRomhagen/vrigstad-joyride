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
      const { u, v } = inFrame(p.deck, x, z);
      for (const k of p.deck.planks) if (u >= k.u0 && u <= k.u1 && v >= k.v0 && v <= k.v1) return p.top;
    }
    return null;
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

  private blocks(x: number, z: number, feetY: number) {
    const top = this.deckAt(x, z);
    return top !== null && top - feetY > DECK_STEP_M;
  }
}
