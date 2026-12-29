import { describe, expect, it } from 'vitest';
import { type ClearStep, gridPath } from '#game/sim/grid-path';

type P = { x: number; z: number };
// whether a–b crosses the segment c–d (walls below lie off the grid's points, which touch without crossing)
const crosses = (a: P, b: P, c: P, d: P) => {
  const side = (p: P, q: P, r: P) => Math.sign((q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
};
// clear unless a step crosses one of `walls`
const blockedBy =
  (...walls: [P, P][]): ClearStep =>
  (a, b) =>
    !walls.some(([c, d]) => crosses(a, b, c, d));
// how long a way is, from `from` through its points (m)
const length = (from: P, way: P[]) =>
  way.reduce((s, p, i) => s + Math.hypot(p.x - (way[i - 1] ?? from).x, p.z - (way[i - 1] ?? from).z), 0);
// whether every leg of the way is clear
const allClear = (from: P, way: P[], clear: ClearStep) => way.every((p, i) => clear(way[i - 1] ?? from, p));

describe('gridPath (#2393)', () => {
  it('goes straight where nothing is in the way', () => {
    const way = gridPath({ x: 0, z: 0 }, { x: 6, z: 3 }, () => true);
    expect(way).toEqual([{ x: 6, z: 3 }]);
  });

  it('goes round the end of a wall, turning only at its corner', () => {
    const from = { x: -3, z: 0 },
      to = { x: 3, z: 0 },
      clear = blockedBy([
        { x: 0, z: -10.5 },
        { x: 0, z: 5.5 },
      ]),
      way = gridPath(from, to, clear);
    expect(way).not.toBeNull();
    if (!way) return;
    expect(way.at(-1)).toEqual(to);
    expect(allClear(from, way, clear)).toBe(true);
    expect(way.length).toBeLessThanOrEqual(3); // pulled tight: a corner or two, not a cell at a time
    expect(length(from, way)).toBeLessThan(15); // round the near end, at 5.5 m, not the far one
  });

  it('crosses the water at the footbridge, through its ends, not over its railings', () => {
    // the water along z = 0, but for the bridge from x = 8.3 to 9.7; railings either side of the deck
    const clear = blockedBy(
        [
          { x: -30, z: 0.3 },
          { x: 8.3, z: 0.3 },
        ],
        [
          { x: 9.7, z: 0.3 },
          { x: 30, z: 0.3 },
        ],
        [
          { x: 8.3, z: -3 },
          { x: 8.3, z: 3 },
        ],
        [
          { x: 9.7, z: -3 },
          { x: 9.7, z: 3 },
        ],
      ),
      from = { x: 0, z: 4 },
      to = { x: 0, z: -4 },
      way = gridPath(from, to, clear);
    expect(way).not.toBeNull();
    if (!way) return;
    expect(way.at(-1)).toEqual(to);
    expect(allClear(from, way, clear)).toBe(true);
    expect(way.some(p => p.x > 8.3 && p.x < 9.7)).toBe(true); // over the deck
  });

  it('gets as near as it can to a spot it can’t reach', () => {
    // the spot is in a closed pen
    const pen: [P, P][] = [
        [
          { x: 4.8, z: -2.2 },
          { x: 9.2, z: -2.2 },
        ],
        [
          { x: 9.2, z: -2.2 },
          { x: 9.2, z: 2.2 },
        ],
        [
          { x: 9.2, z: 2.2 },
          { x: 4.8, z: 2.2 },
        ],
        [
          { x: 4.8, z: 2.2 },
          { x: 4.8, z: -2.2 },
        ],
      ],
      way = gridPath({ x: 0, z: 0.3 }, { x: 7, z: 0.3 }, blockedBy(...pen));
    expect(way).not.toBeNull();
    const end = way?.at(-1);
    if (!end) return;
    expect(end.x < 4.8 || end.x > 9.2 || Math.abs(end.z) > 2.2).toBe(true); // outside the pen
    expect(Math.hypot(end.x - 7, end.z - 0.3)).toBeLessThan(2.5); // right up against it, by the spot
  });

  it('gives up where no step can be made', () => {
    expect(gridPath({ x: 0, z: 0 }, { x: 5, z: 0 }, () => false)).toBeNull();
  });
});
