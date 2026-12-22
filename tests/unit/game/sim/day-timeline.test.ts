import { describe, expect, it } from 'vitest';
import { besideAt, DayTimeline, keepingAt, pieceAt, placeAt } from '#game/sim/day-timeline';
import { walkThrough } from '#game/sim/walk-router';

const Doing = { HOME: 'home', OUT: 'out' } as const;
type Doing = (typeof Doing)[keyof typeof Doing];
const HOME = { x: 0, z: 0 },
  SHOP = { x: 0, z: -100 }; // 100 m north
const there = walkThrough([
    [HOME.x, HOME.z],
    [SHOP.x, SHOP.z],
  ]),
  back = walkThrough([
    [SHOP.x, SHOP.z],
    [HOME.x, HOME.z],
  ]);
// home till 8, an hour's walk to the shop, there till 12, an hour back, home for the rest of the day
const day = () =>
  new DayTimeline<{ doing: Doing }>()
    .stay(8, HOME, { doing: Doing.HOME }, Math.PI)
    .walk(there, 1, { doing: Doing.OUT })
    .stay(12, SHOP, { doing: Doing.OUT })
    .walk(back, 1, { doing: Doing.OUT })
    .stay(24, HOME, { doing: Doing.HOME });

describe('a day timeline', () => {
  it('puts the pieces back to back from midnight to midnight, each with what the planner keeps with it', () => {
    const { pieces } = day();
    expect(pieces.map(p => [p.fromH, p.toH, p.doing])).toEqual([
      [0, 8, 'home'],
      [8, 9, 'out'],
      [9, 12, 'out'],
      [12, 13, 'out'],
      [13, 24, 'home'],
    ]);
  });

  it('says where someone is at any hour: at a stay, or along a walk at an even pace', () => {
    const { pieces } = day(),
      out = { x: 0, z: 0, h: 0, walked: 0 };
    expect(pieceAt(pieces, 8.5)).toBe(1);
    expect(pieceAt(pieces, 25)).toBe(-1);
    placeAt(pieces[pieceAt(pieces, 8.25)], 8.25, out);
    expect([out.x, out.z, out.walked]).toEqual([0, -25, 25]);
    placeAt(pieces[pieceAt(pieces, 10)], 10, out);
    expect([out.x, out.z, out.walked]).toEqual([0, -100, 0]);
  });

  it('faces a stay the way its walk arrived, unless told otherwise', () => {
    const { pieces } = day();
    expect(pieces[0].stay?.h).toBe(Math.PI);
    expect(pieces[2].stay?.h).toBeCloseTo(0, 9); // came north
    expect(pieces[4].stay?.h).toBeCloseTo(Math.PI, 9); // came south
  });

  it('faces a stay after a stay the way the one before faced', () => {
    const { pieces } = new DayTimeline<{ doing: Doing }>()
      .stay(8, HOME, { doing: Doing.HOME }, 1)
      .stay(12, SHOP, { doing: Doing.OUT });
    expect(pieces[1].stay?.h).toBe(1);
  });

  it('ends a piece at midnight, squeezing a late walk into the time left, and never ends one before it starts', () => {
    const { pieces } = new DayTimeline<{ doing: Doing }>()
      .stay(20, HOME, { doing: Doing.HOME })
      .walk(there, 6, { doing: Doing.OUT }) // a planner running late: it would end at 2 the next day
      .stay(23, SHOP, { doing: Doing.OUT });
    expect(pieces.map(p => [p.fromH, p.toH])).toEqual([
      [0, 20],
      [20, 24],
      [24, 24],
    ]);
    const end = placeAt(pieces[1], 24 - 1e-9, { x: 0, z: 0, h: 0, walked: 0 });
    expect(end.walked).toBeCloseTo(there.len, 6); // the whole walk, in 4 h instead of 6
  });

  it('keeps a companion beside them where they stand, and a step behind as they walk', () => {
    const k = { behindM: 2, asideM: 1, swingM: 3 },
      at = { x: 0, z: 0, h: 0 };
    besideAt({ at: HOME, h: 0 }, k, at); // facing north: their right is east
    expect([at.x, at.z]).toEqual([1, 0]);
    keepingAt(there, 50, k, 0, 0, at); // halfway, walking north
    expect(at.x).toBeCloseTo(1, 9);
    expect(at.z).toBeCloseTo(-48, 9);
    keepingAt(there, 0, k, Math.PI, 0, at); // setting off from facing south: their right was west
    expect(at.x).toBeCloseTo(-1, 9);
    expect(at.z).toBeCloseTo(0, 9);
  });
});
