// The diving tower on Slättsjön's diving jetty (#2603): where you can stand, what stops you, and its ladders, on a
// lake whose level is 10 m and whose bed is 1.2 m under it, as the game's shelf is.
import { describe, expect, it, vi } from 'vitest';
import { DECK_RISE_M, Decks } from '#world/decks';
import { DIVING_TOWER, DivingTower } from '#world/diving-tower';
import { landmarkPoint } from '#world/landmarks';
import { DIVING_JETTY, DIVING_JETTY_LADDERS } from '#world/slattsjon';

const LEVEL = 10;
const BED = LEVEL - 1.2;
const DECK = LEVEL + DECK_RISE_M;
const decks = new Decks([DIVING_JETTY], () => LEVEL);
const groundAt = (x: number, z: number) => decks.deckAt(x, z) ?? BED;
const tower = new DivingTower(() => LEVEL, groundAt);
const at = (u: number, v: number) => landmarkPoint(DIVING_JETTY, u, v);
const [top, middle, low] = DIVING_TOWER.levels;
const head = DIVING_JETTY.planks[3];
const stem = DIVING_JETTY.planks[1];
const mid = (l: { u0: number; u1: number; v0: number; v1: number }) => at((l.u0 + l.u1) / 2, (l.v0 + l.v1) / 2);

describe('DIVING_TOWER', () => {
  it('stands its levels within 0.15 m of 3, 2 and 1.2 m over the water', () => {
    expect(Math.abs(top.aboveWaterM - 3)).toBeLessThanOrEqual(0.15);
    expect(Math.abs(middle.aboveWaterM - 2)).toBeLessThanOrEqual(0.15);
    expect(Math.abs(low.aboveWaterM - 1.2)).toBeLessThanOrEqual(0.15);
  });

  it("reaches the top's diving end at least 0.8 m past the head's planks, and the low platform's front over the water", () => {
    expect(top.u1 - head.u1).toBeGreaterThanOrEqual(0.8);
    expect(decks.onDeck(at(top.u1 - 0.05, (top.v0 + top.v1) / 2).x, at(top.u1 - 0.05, (top.v0 + top.v1) / 2).z)).toBe(
      false,
    );
    const front = at((low.u0 + low.u1) / 2, low.v0 + 0.05);
    expect(decks.onDeck(front.x, front.z)).toBe(false);
  });

  it("keeps the low platform's plan off the top's, and the whole tower off the stem and the bathing ladders", () => {
    const overlap = Math.min(low.u1, top.u1) - Math.max(low.u0, top.u0);
    const overlapV = Math.min(low.v1, top.v1) - Math.max(low.v0, top.v0);
    expect(overlap <= 0 || overlapV <= 0).toBe(true);
    for (const l of DIVING_TOWER.levels) {
      expect(l.u0).toBeGreaterThan(stem.u1);
      for (const b of DIVING_JETTY_LADDERS) {
        const inside = b.u > l.u0 - 0.5 && b.u < l.u1 + 0.5 && b.v > l.v0 - 0.5 && b.v < l.v1 + 0.5;
        expect(inside).toBe(false);
      }
    }
  });

  it("stands the ladder's foot on the head's planks", () => {
    const { ladder } = DIVING_TOWER;
    const foot = at(ladder.footU, ladder.v);
    expect(decks.onDeck(foot.x, foot.z)).toBe(true);
  });
});

describe('DivingTower', () => {
  it('stands you on the top and the low platform, at their heights over the water', () => {
    const t = mid(top),
      l = mid(low);
    expect(tower.topAt(t.x, t.z)).toBeCloseTo(LEVEL + top.aboveWaterM, 9);
    expect(tower.topAt(l.x, l.z)).toBeCloseTo(LEVEL + low.aboveWaterM, 9);
  });

  it('has nothing to stand on beside the tower, on the middle board alone, under nothing and on the stem', () => {
    for (const p of [
      at(2, 40), // the planks beside it
      at(top.u1 + 0.3, (top.v0 + top.v1) / 2), // past the diving end
      at(top.u0 + 0.5, top.v1 + 0.3), // beside its long side
      at(0, 30), // the stem
    ]) {
      expect(tower.topAt(p.x, p.z)).toBe(-Infinity);
    }
    expect(middle.standable).toBe(false);
  });

  const stops = (u0: number, v0: number, u1: number, v1: number, feetY: number) => {
    const from = at(u0, v0),
      o = at(u1, v1);
    const stopped = tower.keepOff(o, from.x, from.z, feetY);
    return { stopped, o };
  };

  it('holds someone on the planks out of the frame, the ladder and from under the low platform', () => {
    expect(stops(5, 40.5, 5, 39, DECK).stopped).toBe(true); // into the frame from behind
    expect(stops(2.8, 38.3, 3.7, 38.3, DECK).stopped).toBe(true); // into the ladder from its foot
    expect(stops(3.5, 40, 3.5, 37.5, DECK).stopped).toBe(true); // under the low platform, past the ladder's side
    expect(stops(2, 40, 2.4, 40, DECK).stopped).toBe(false); // along the planks beside it
  });

  it('slides along a side it stops you at, rather than holding you still', () => {
    // walking diagonally into the frame's back: the step along it goes on
    const { stopped, o } = stops(4.6, 39.7, 4.9, 39.3, DECK);
    expect(stopped).toBe(true);
    const back = at(4.9, 39.7);
    expect(Math.hypot(o.x - back.x, o.z - back.z)).toBeLessThan(1e-9);
  });

  it('lets you walk about the top, off its diving end, but not off its railed sides, unless your feet clear the rail', () => {
    const feet = LEVEL + top.aboveWaterM;
    expect(stops(5, 38.6, 5.5, 38.6, feet).stopped).toBe(false); // on it
    expect(stops(6.5, 38.6, 6.9, 38.6, feet).stopped).toBe(false); // off the diving end
    expect(stops(5, top.v1 - 0.1, 5, top.v1 + 0.2, feet).stopped).toBe(true); // off its far side
    expect(stops(5, top.v0 + 0.1, 5, top.v0 - 0.2, feet).stopped).toBe(true); // off its near side
    expect(stops(4.4, 39.2, 4.1, 39.2, feet).stopped).toBe(true); // off its back, beside the ladder
    expect(stops(5, top.v1 - 0.1, 5, top.v1 + 0.2, feet + 1.1).stopped).toBe(false); // jumped over the rail
  });

  it("stops you at the top's side railings only as far out as they are drawn, short of the diving end", () => {
    const feet = LEVEL + top.aboveWaterM,
      [, railEnd] = top.railsU!;
    expect(railEnd).toBeLessThan(top.u1);
    expect(stops(railEnd - 0.2, top.v1 - 0.1, railEnd - 0.2, top.v1 + 0.2, feet).stopped).toBe(true);
    expect(stops(railEnd + 0.2, top.v1 - 0.1, railEnd + 0.2, top.v1 + 0.2, feet).stopped).toBe(false);
    expect(stops(railEnd + 0.2, top.v0 + 0.1, railEnd + 0.2, top.v0 - 0.2, feet).stopped).toBe(false);
  });

  it("lets you step off the low platform's front and back, but not its sides", () => {
    const feet = LEVEL + low.aboveWaterM;
    expect(stops(3.6, 37, 3.6, 36.5, feet).stopped).toBe(false);
    expect(stops(low.u0 + 0.1, 37.3, low.u0 - 0.2, 37.3, feet).stopped).toBe(true);
    expect(stops(low.u1 - 0.1, 37.3, low.u1 + 0.2, 37.3, feet).stopped).toBe(true);
    // its side rails are drawn short of its corners, and it has none at its back: you step off there
    const [railFrom, railTo] = low.railsV!;
    expect(stops(low.u0 + 0.1, railFrom - 0.05, low.u0 - 0.2, railFrom - 0.05, feet).stopped).toBe(false);
    expect(stops(low.u0 + 0.1, railTo + 0.05, low.u0 - 0.2, railTo + 0.05, feet).stopped).toBe(false);
    expect(stops(3.2, low.v1 - 0.1, 3.2, low.v1 + 0.2, feet).stopped).toBe(false);
  });

  it('never holds you inside what you are already in, so nothing can trap you', () => {
    expect(stops(5, 38.5, 5.2, 38.5, DECK).stopped).toBe(false);
  });

  it('reads nothing and stops nothing away from the tower', () => {
    const levelAt = vi.fn(() => LEVEL);
    const ground = vi.fn(groundAt);
    const t = new DivingTower(levelAt, ground);
    levelAt.mockClear();
    ground.mockClear();
    const far = at(0, 10);
    expect(t.keepOff({ ...far }, far.x, far.z, DECK)).toBe(false);
    expect(t.topAt(far.x, far.z)).toBe(-Infinity);
    expect(t.near(far.x, far.z)).toBe(false);
    expect(t.near(mid(top).x, mid(top).z)).toBe(true);
    expect(levelAt).not.toHaveBeenCalled();
    expect(ground).not.toHaveBeenCalled();
  });
});

describe('DivingTower.hides (#2775)', () => {
  // a camera at (u, v, y) and a point on you at (u, v, y), y in metres over the water
  const hides = (cu: number, cv: number, cy: number, pu: number, pv: number, py: number) => {
    const c = at(cu, cv),
      p = at(pu, pv);
    return tower.hides(c.x, LEVEL + cy, c.z, p.x, LEVEL + py, p.z);
  };

  it("hides you falling past the top's diving end behind its boards, from a camera behind you and above them", () => {
    expect(hides(1, 38.6, 5.5, 7.2, 38.6, 2.5)).toBe(true);
  });

  it('hides you in the water past the diving end behind the frame, from a camera behind it on the planks', () => {
    expect(hides(1.3, 38.6, 1.6, 7.5, 38.6, -0.3)).toBe(true);
  });

  it('hides you in the water off the low platform behind it, from a camera behind it', () => {
    expect(hides(3.6, 42, 1.6, 3.6, 36, -0.3)).toBe(true);
  });

  it('hides you from a camera inside the frame, and you wading under the tower from one beside it', () => {
    expect(hides(5, 38.6, 1.5, 9, 38.6, -0.3)).toBe(true);
    expect(hides(5.5, 33, 1.5, 5.5, 38.6, -0.3)).toBe(true);
  });

  it('never hides you standing on the top or the low platform, or climbing the ladder, from a camera behind you', () => {
    expect(hides(-0.5, 38.6, 5.7, 5.5, 38.6, 3.9)).toBe(false); // on the top, facing its diving end
    expect(hides(11.5, 38.6, 5.7, 5.5, 38.6, 3.9)).toBe(false); // on the top, facing the shore
    expect(hides(3.6, 43, 3.9, 3.6, 37.15, 2.1)).toBe(false); // on the low platform, facing its front
    expect(hides(-2.6, 37.3, 3.9, 3.6, 37.3, 2.1)).toBe(false); // on the low platform, facing the tower
    expect(hides(-2, 38.3, 3.2, 3.9, 38.3, 1.5)).toBe(false); // on the ladder
  });

  it('never hides you with the tower off to the side, nor away from it', () => {
    expect(hides(7.5, 32, 1.6, 7.5, 38.6, -0.3)).toBe(false); // in the water past the end, the camera off its side
    const beach = at(0, 5),
      far = at(0, 11);
    expect(tower.hides(beach.x, LEVEL + 2, beach.z, far.x, LEVEL + 1, far.z)).toBe(false);
  });
});

describe("DivingTower's boxes", () => {
  it("stands the frame, the ladder and the space under the low platform as boxes on the planks, for Rapier's cars", () => {
    const boxes = tower.boxes();
    expect(boxes).toHaveLength(3);
    for (const [u, v] of [
      [5, 38.6], // the frame
      [3.9, 38.3], // the ladder
      [3.6, 37.4], // under the low platform
    ]) {
      const p = at(u, v),
        // in a box: (x, z) turned back into its own axes, rotationY being -angle as Decks.boxes'
        holds = boxes.some(b => {
          const dx = p.x - b.x,
            dz = p.z - b.z,
            c = Math.cos(b.rotationY),
            s = Math.sin(b.rotationY);
          return (
            Math.abs(dx * c - dz * s) < b.hx &&
            Math.abs(dx * s + dz * c) < b.hz &&
            b.y - b.hy < DECK &&
            b.y + b.hy > DECK + 0.4
          );
        });
      expect(holds, `${u}, ${v}`).toBe(true);
    }
    for (const b of boxes) expect(b.rotationY).toBe(-DIVING_JETTY.angle);
  });
});

describe("DivingTower's ladders", () => {
  const [ladder, ...bathing] = tower.ladders;
  const spot = (i: number, l = ladder) => l.landings[i];

  it("climbs the tower's ladder from the planks to the top, with a landing at the low platform on the way", () => {
    expect(ladder.y).toBeCloseTo(DECK, 9);
    expect(ladder.y + ladder.rise).toBeCloseTo(LEVEL + top.aboveWaterM, 9);
    const heights = ladder.landings.map(l => ladder.y + l.t).sort((a, b) => a - b);
    expect(heights.map(h => h - LEVEL)).toEqual(
      [DECK_RISE_M, low.aboveWaterM, top.aboveWaterM].map(h => expect.closeTo(h, 9)),
    );
  });

  it('puts each landing on what it lands on: the planks, the low platform and the top', () => {
    for (const l of ladder.landings) {
      const feet = ladder.y + l.t;
      const stand = Math.max(tower.topAt(l.x, l.z), groundAt(l.x, l.z));
      expect(stand).toBeCloseTo(feet, 9);
    }
    expect(tower.topAt(spot(1).x, spot(1).z)).toBeCloseTo(LEVEL + low.aboveWaterM, 9); // on the low platform
  });

  it('gives each bathing ladder of the jetty a foot on the bed and a landing on the planks', () => {
    expect(bathing).toHaveLength(DIVING_JETTY_LADDERS.length);
    for (const b of bathing) {
      expect(b.y).toBeCloseTo(BED, 9);
      expect(b.y + b.rise).toBeCloseTo(DECK, 9);
      const up = b.landings.find(l => l.t === b.rise)!;
      expect(decks.onDeck(up.x, up.z)).toBe(true);
      const down = b.landings.find(l => l.t === 0)!;
      expect(decks.onDeck(down.x, down.z)).toBe(false);
    }
  });
});
