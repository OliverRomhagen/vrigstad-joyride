import { describe, expect, it } from 'vitest';
import { DECK_RISE_M, DECK_STEP_M, Decks } from '#world/decks';

const LEVEL = 2;
/** an L: a stem 2 m wide out 10 m north from (0, 0) (angle π turns v from south to north), and an arm 6 m east at its end */
const L = {
  x: 0,
  z: 0,
  angle: Math.PI,
  planks: [
    { u0: -1, u1: 1, v0: 0, v1: 10 },
    { u0: -7, u1: -1, v0: 8, v1: 10 },
  ],
};
const decks = new Decks([L], () => LEVEL);
const TOP = LEVEL + DECK_RISE_M;
const BED = LEVEL - 1.2;

describe('Decks', () => {
  it('stands on the planks at their height over the lake, and nowhere else', () => {
    expect(decks.deckAt(0, -5)).toBeCloseTo(TOP); // on the stem, 5 m out (north)
    expect(decks.deckAt(4, -9)).toBeCloseTo(TOP); // on the arm, which runs east (-u, as π turns u to the west)
    expect(decks.deckAt(3, -5)).toBeNull(); // a plank's width beside the stem
    expect(decks.deckAt(4, -6)).toBeNull(); // the water inside the L
    expect(decks.deckAt(0, 1)).toBeNull(); // behind the shore end
    expect(decks.onDeck(0, -5)).toBe(true);
    expect(decks.onDeck(3, -5)).toBe(false);
  });

  it('takes its height from the lake at its far end', () => {
    const level = (_x: number, z: number) => (z < -5 ? 1 : Number.NaN); // the shore end is on land
    expect(new Decks([L], level).deckAt(0, -1)).toBeCloseTo(1 + DECK_RISE_M);
  });

  it('keeps someone wading in the lake off the deck: its side stops them', () => {
    const o = { x: 0.9, z: -5 };
    expect(decks.keepOff(o, 1.3, -5, BED)).toBe(true);
    expect(o).toEqual({ x: 1.3, z: -5 });
  });

  it('lets them slide along its side', () => {
    const o = { x: 0.9, z: -5.2 };
    expect(decks.keepOff(o, 1.2, -5, BED)).toBe(true);
    expect(o).toEqual({ x: 1.2, z: -5.2 });
  });

  it('lets them on from the shore end, from shallow water there, and from above, as a jump landing', () => {
    for (const feet of [TOP - 0.1, TOP - DECK_STEP_M + 0.01, TOP + 1]) {
      const o = { x: 0, z: -0.1 };
      expect(decks.keepOff(o, 0, 0.1, feet)).toBe(false);
      expect(o).toEqual({ x: 0, z: -0.1 });
    }
  });

  it('never stops someone already on the deck, nor anyone off it', () => {
    const along = { x: 0, z: -6 };
    expect(decks.keepOff(along, 0, -5.9, TOP)).toBe(false);
    const off = { x: 0, z: -12 }; // off the far end into the lake
    expect(decks.keepOff(off, 0, -9.9, TOP)).toBe(false);
    expect(off).toEqual({ x: 0, z: -12 });
  });

  it('leads the way onto the arm by the shore end and along the stem, and off it the same way back', () => {
    const via = (fx: number, fz: number, tx: number, tz: number) => {
      const out = { x: 0, z: 0 };
      decks.wayOver({ x: fx, z: fz }, { x: tx, z: tz }, out);
      return [+out.x.toFixed(2), +out.z.toFixed(2)];
    };
    const sand = [3, 3] as const,
      arm = [5, -9] as const;
    expect(via(...sand, ...arm)).toEqual([0, 0.6]); // on at the shore end, a step before the planks
    expect(via(0, 0.6, ...arm)).toEqual([1, -9]); // up the stem to where the arm leaves it
    expect(via(0, -5, ...arm)).toEqual([1, -9]);
    expect(via(1, -9, ...arm)).toEqual([...arm]); // and along the arm
    expect(via(...arm, ...sand)).toEqual([1, -9]); // back the same way
    expect(via(0, -5, ...sand)).toEqual([0, 0.6]);
    expect(via(0, 0.6, ...sand)).toEqual([...sand]);
    expect(via(...sand, 8, 3)).toEqual([8, 3]); // no deck between: straight there
  });

  it('leads someone in the lake behind the arm round its nearer end, never through the planks, and up by the shore end', () => {
    // walks from (x, z) towards (tx, tz) in steps of 0.1 m as wayOver leads, and returns the way walked
    const walk = (x: number, z: number, tx: number, tz: number) => {
      const out = { x: 0, z: 0 },
        at = { x, z },
        way: { x: number; z: number; deck: boolean }[] = [];
      for (let i = 0; i < 2000 && Math.hypot(at.x - tx, at.z - tz) > 0.05; i++) {
        decks.wayOver(at, { x: tx, z: tz }, out);
        const d = Math.hypot(out.x - at.x, out.z - at.z),
          s = Math.min(0.1, d);
        at.x += ((out.x - at.x) / d) * s;
        at.z += ((out.z - at.z) / d) * s;
        way.push({ ...at, deck: decks.onDeck(at.x, at.z) });
      }
      return way;
    };
    const arm = [5, -9] as const;
    for (const [x, z] of [
      [6.5, -11], // behind the arm, near its end
      [1.5, -11], // behind it, near the stem
      [-2, -6], // beside the stem, outside the L
      [4, -6], // inside the L
    ]) {
      const way = walk(x, z, ...arm),
        shore = way.findIndex(p => p.z > -0.2); // by the shore end
      expect(Math.hypot(way.at(-1)!.x - arm[0], way.at(-1)!.z - arm[1]), `from ${x}, ${z}`).toBeLessThan(0.06);
      expect(shore, `from ${x}, ${z}`).toBeGreaterThan(0);
      expect(
        way.slice(0, shore).some(p => p.deck),
        `from ${x}, ${z}: on the planks from the water`,
      ).toBe(false);
      // outside a jetty's mooring poles, 0.25 m off its planks, all the way round (u is -x and v is -z here)
      const off = (p: { x: number; z: number }) =>
        Math.min(
          ...L.planks.map(k => Math.hypot(Math.max(k.u0 + p.x, 0, -p.x - k.u1), Math.max(k.v0 + p.z, 0, -p.z - k.v1))),
        );
      expect(Math.min(...way.slice(0, shore).map(off)), `from ${x}, ${z}`).toBeGreaterThan(0.44);
    }
  });

  it('tells how long the way is from where you are, which gets shorter with each step along it', () => {
    const out = { x: 0, z: 0 },
      arm = { x: 5, z: -9 };
    for (const [x, z] of [
      [6.5, -11],
      [-2, -6],
      [4, -6],
      [3, 3],
      [0, -5],
    ]) {
      const at = { x, z },
        first = decks.wayOver(at, arm, out);
      let walked = 0,
        last = first;
      for (let i = 0; i < 2000 && Math.hypot(at.x - arm.x, at.z - arm.z) > 0.05; i++) {
        const len = decks.wayOver(at, arm, out);
        expect(len, `from ${x}, ${z}, step ${i}`).toBeLessThan(last + 0.01);
        last = len;
        const d = Math.hypot(out.x - at.x, out.z - at.z),
          s = Math.min(0.1, d);
        at.x += ((out.x - at.x) / d) * s;
        at.z += ((out.z - at.z) / d) * s;
        walked += s;
      }
      // no shorter than the way walked, and not much longer: the walk cuts the odd corner it passes near
      expect(first, `from ${x}, ${z}`).toBeGreaterThan(walked - 0.1);
      expect(first, `from ${x}, ${z}`).toBeLessThan(walked * 1.15);
    }
  });

  it('leads round the arm by its nearer end', () => {
    const out = { x: 0, z: 0 },
      arm = [5, -9] as const,
      walk = (x: number, z: number) => {
        const at = { x, z },
          way: { x: number; z: number }[] = [];
        for (let i = 0; i < 2000 && Math.hypot(at.x - arm[0], at.z - arm[1]) > 0.05; i++) {
          decks.wayOver(at, { x: arm[0], z: arm[1] }, out);
          const d = Math.hypot(out.x - at.x, out.z - at.z),
            s = Math.min(0.1, d);
          at.x += ((out.x - at.x) / d) * s;
          at.z += ((out.z - at.z) / d) * s;
          way.push({ ...at });
        }
        return way;
      };
    // the shortest way: round the arm's end from near it, round the stem from near that
    expect(Math.max(...walk(6.5, -11).map(p => p.x))).toBeGreaterThan(7);
    expect(
      Math.max(
        ...walk(1.5, -11)
          .slice(0, 30)
          .map(p => p.x),
      ),
    ).toBeLessThan(2);
  });
});

describe('Decks.slopeOver (#2806)', () => {
  const CLEAR = 0.1,
    shoulders = TOP - 0.4; // someone in the water beside the deck

  it('climbs over the near edge of a deck between you and the camera, as steeply as its height over your shoulders asks', () => {
    // in the water 0.3 m east of the stem, the camera west of it: 0.5 m up over 0.3 m
    expect(decks.slopeOver(1.3, shoulders, -5, -5, -5, CLEAR)).toBeCloseTo(0.5 / 0.3);
    // 2 m out, the edge 2 m away
    expect(decks.slopeOver(3, shoulders, -5, -5, -5, CLEAR)).toBeCloseTo(0.5 / 2);
  });

  it('climbs over the L-shaped arm from the water inside the L', () => {
    expect(decks.slopeOver(4, shoulders, -6.5, 4, -14, CLEAR)).toBeCloseTo(0.5 / 1.5);
  });

  it('asks for nothing with no deck in the way, standing on the deck, or with your shoulders over it', () => {
    expect(decks.slopeOver(1.3, shoulders, -5, 7, -5, CLEAR)).toBe(0); // the camera on your side of the stem
    expect(decks.slopeOver(0, TOP + 1.4, -5, 0, 1, CLEAR)).toBe(0); // on the stem, the camera behind you along it
    expect(decks.slopeOver(1.3, TOP + 0.2, -5, -5, -5, CLEAR)).toBe(0); // shoulders clear of the planks
    expect(decks.slopeOver(20, shoulders, 20, 26, 20, CLEAR)).toBe(0); // nowhere near it
  });
});
