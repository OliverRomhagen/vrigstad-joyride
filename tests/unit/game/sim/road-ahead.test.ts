import { describe, expect, it } from 'vitest';
import { newRoadSpot, type RoadSpot, roadAhead } from '#game/sim/road-ahead';
import { OneWay, RoadClass } from '#world/data';
import type { Point, RoadLine } from '#world/roads';
import { buildRoadGraph, RouteMode } from '#world/route';

const street = (p: Point[], ow?: OneWay): RoadLine => ({ p, c: RoadClass.STREET, n: '', ...(ow ? { ow } : {}) });
const graph = (...lines: RoadLine[]) => buildRoadGraph(lines, RouteMode.DRIVE);

// a cross at (100, 0): the street east along z = 0 from x 0 to 200, and one north–south through x = 100; a bend at its
// east end turns south to (200, 100)
const CROSS = graph(
  street([
    [0, 0],
    [100, 0],
    [200, 0],
    [200, 100],
  ]),
  street([
    [100, -100],
    [100, 0],
    [100, 100],
  ]),
);

const walk = (g = CROSS, x = 10, z = 2, dirX = 1, dirZ = 0, maxM = 300, stepM = 25) => {
  const out: RoadSpot[] = [];
  return out.slice(0, roadAhead(g, x, z, dirX, dirZ, maxM, stepM, out));
};

describe('roadAhead', () => {
  it('writes a spot every step along the road your way, on the road', () => {
    const s = walk(CROSS, 10, 2, 1, 0, 80, 25);
    expect(s.map(p => p.alongM)).toEqual([25, 50, 75]);
    expect(s.map(p => [p.x, p.z])).toEqual([
      [35, 0],
      [60, 0],
      [85, 0],
    ]);
    // east: a heading of π/2, as a car's
    for (const p of s) expect(p.h).toBeCloseTo(Math.PI / 2);
  });

  it('goes straight on over a junction, then round a bend in the road', () => {
    const s = walk();
    // 90 m to the cross, straight on to the bend at x = 200 (190 m), then south
    const at = (m: number) => s.find(p => p.alongM === m)!;
    expect([at(150).x, at(150).z]).toEqual([160, 0]);
    expect(at(225).x).toBe(200);
    expect(at(225).z).toBeCloseTo(35);
    expect(at(225).h).toBeCloseTo(Math.PI);
    // and stops at the dead end, 290 m on
    expect(s.at(-1)!.alongM).toBe(275);
  });

  it('says how far each spot is from the junction it passed', () => {
    const s = walk();
    expect(s.find(p => p.alongM === 75)!.junctionM).toBe(15);
    expect(s.find(p => p.alongM === 100)!.junctionM).toBe(10);
    expect(s.find(p => p.alongM === 250)!.junctionM).toBe(160);
    // the junction you stand on counts too
    expect(walk(CROSS, 100, 0, 0, -1, 80, 25).map(p => p.junctionM)).toEqual([25, 50, 75]);
    // and one just behind you, as far back as it is
    expect(walk(CROSS, 100.02, 0, 1, 0, 25, 25)[0].junctionM).toBeCloseTo(25.02);
  });

  it('counts a junction past the last spot', () => {
    // the vertex at x = 80 is only a bend in the data; the side street leaves at x = 90
    const side = graph(
      street([
        [0, 0],
        [80, 0],
        [90, 0],
        [200, 0],
      ]),
      street([
        [90, 0],
        [90, 50],
      ]),
    );
    expect(walk(side, 0, 0, 1, 0, 75, 25).map(p => p.junctionM)).toEqual([65, 40, 15]);
  });

  it('walks the other way when you drive the other way', () => {
    const s = walk(CROSS, 150, 1, -1, 0, 300, 25);
    expect(s[0]).toMatchObject({ x: 125, z: 0 });
    // past the cross, straight on to the west end at x = 0: 150 m in all
    expect(s.at(-1)!.alongM).toBe(150);
    expect(s.at(-1)!.x).toBe(0);
  });

  it('finds nothing against a one-way street', () => {
    const one = graph(
      street(
        [
          [0, 0],
          [200, 0],
        ],
        OneWay.FORWARD,
      ),
    );
    expect(walk(one, 50, 0, 1, 0)).not.toHaveLength(0);
    expect(walk(one, 150, 0, -1, 0)).toHaveLength(0);
  });

  it('finds nothing when you cross the road rather than drive along it', () => {
    expect(walk(CROSS, 50, 20, 0, 1)).toHaveLength(0);
    // nor at about 87° to it, a little your way along it
    expect(walk(CROSS, 50, 2, 0.05, 1)).toHaveLength(0);
  });

  it('takes a direction of any length', () => {
    expect(walk(CROSS, 50, 2, 20, 0)).toEqual(walk(CROSS, 50, 2, 1, 0));
    expect(walk(CROSS, 50, 2, 0.1, 0)).toEqual(walk(CROSS, 50, 2, 1, 0));
    expect(walk(CROSS, 50, 2, 1, 20)).toHaveLength(0);
  });

  it('stops where the road comes back round to where it passed, not round and round', () => {
    const loop = graph(
      street([
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 100],
        [0, 0],
      ]),
    );
    const s = walk(loop, 10, 0, 1, 0, 1000, 25);
    expect(s.at(-1)!.alongM).toBeLessThan(400);
  });

  it('at a junction, takes the road out of it that runs your way', () => {
    // standing on the cross at (100, 0): north is up the north–south road, not along the east–west one
    const north = walk(CROSS, 100, 0, 0, -1, 80, 25);
    expect(north.map(p => [p.x, p.z])).toEqual([
      [100, -25],
      [100, -50],
      [100, -75],
    ]);
    // north-north-east still goes north, not east to the bend
    const nne = walk(CROSS, 100, 0, Math.sin(0.4), -Math.cos(0.4), 80, 25);
    expect(nne.every(p => p.x === 100 && p.z < 0)).toBe(true);
    expect(nne).toHaveLength(3);
  });

  it('finds nothing when the nearest road is further off than it may be', () => {
    expect(walk(CROSS, -50, 0, 1, 0)).not.toHaveLength(0);
    const out: RoadSpot[] = [];
    expect(roadAhead(CROSS, -50, 0, 1, 0, 300, 25, out, 15)).toBe(0);
    expect(roadAhead(CROSS, -10, 0, 1, 0, 300, 25, out, 15)).not.toBe(0);
  });

  it('reuses the spots it is given and grows the list only when it must', () => {
    const out = [newRoadSpot(), newRoadSpot()],
      first = out[0];
    const n = roadAhead(CROSS, 10, 2, 1, 0, 100, 25, out);
    expect(n).toBe(4);
    expect(out[0]).toBe(first);
    expect(out).toHaveLength(4);
    expect(roadAhead(CROSS, 10, 2, 1, 0, 50, 25, out)).toBe(2);
    expect(out).toHaveLength(4);
  });
});
