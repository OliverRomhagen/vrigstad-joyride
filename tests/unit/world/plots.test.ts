import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import { type Building, BuildingKind, LandUse, type Road, RoadClass, RoadUse } from '#world/data';
import { houseFronts } from '#world/furniture/houses';
import { Heightfield } from '#world/heightfield';
import { type Driveway, DrivewaySource, drivewayCrossesRoad, layoutPlots, type Plot } from '#world/plots';
import { pointInPolygon, polygonBounds, segmentDistance } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import { centred, makeWorld, square } from './fixture';

// An eastbound street along z = 0 from x = -200 to 200: south (+z) is its right. Plots start 5 m from its centre line.
const STREET: Road = { c: RoadClass.STREET, n: 'Villagatan', p: [-200, 0, 200, 0], i: 1 };
const FRONT_M = 5;
const house = (x: number, z: number, side = 10, depth = side): Building => ({
  p: [x, z, x + side, z, x + side, z + depth, x, z + depth],
  h: 5,
  k: BuildingKind.OTHER,
});

function plots(
  b: Building[],
  r: Road[] = [STREET],
  extra: Parameters<typeof makeWorld>[0] = {},
  inWater?: (x: number, z: number) => boolean,
) {
  const data = makeWorld({ bounds: centred(1000), b, r, ...extra });
  const roads = new RoadNetwork(data, new Heightfield(data));
  const fronts = houseFronts(data, roads, () => true);
  return layoutPlots({ data, roads, buildings: new BuildingIndex(data), fronts, frontEdgeM: () => FRONT_M, inWater });
}

/** How many times a closed outline, flat [x, z, ...], crosses itself (pieces that share an end don't count). */
function selfCrossings(p: readonly number[]) {
  const n = p.length / 2;
  const at = (i: number) => [p[(i % n) * 2], p[(i % n) * 2 + 1]];
  const cross = (o: number[], a: number[], b: number[]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  let count = 0;
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const [a, b, c, d] = [at(i), at(i + 1), at(j), at(j + 1)];
      if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) count++;
    }
  return count;
}

const bounds = (p: Plot) => polygonBounds(p.outline);

/** True when (x, z) is inside the outline, or within 1 cm of its edge, where a house's corner may sit exactly. */
function insideOrOn(p: number[], x: number, z: number) {
  if (pointInPolygon(p, x, z)) return true;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (segmentDistance(x, z, p[j], p[j + 1], p[i], p[i + 1]) < 0.01) return true;
  return false;
}

describe('layoutPlots', () => {
  it('gives a house alone its full reach: to the sides, and back to the depth limit', () => {
    const [p] = plots([house(0, 10)]);
    expect(p).toMatchObject({ ri: 0, side: 1 });
    const b = bounds(p);
    expect(b.x0).toBeCloseTo(-12, 6);
    expect(b.x1).toBeCloseTo(22, 6);
    expect(b.z0).toBeCloseTo(FRONT_M, 6);
    expect(b.z1).toBeCloseTo(FRONT_M + 40, 6);
  });

  it('meets a neighbour halfway between their walls', () => {
    // walls at x = 10 and x = 16: the boundary falls at 13, to the step's precision
    const [a, b] = plots([house(0, 10), house(16, 10)]);
    expect(bounds(a).x1).toBeCloseTo(13, 0);
    expect(bounds(b).x0).toBeCloseTo(13, 0);
    expect(bounds(b).x0).toBeGreaterThanOrEqual(bounds(a).x1 - 0.01);
  });

  it('stops short of a road behind, a parking lot, and the edge of its residential area', () => {
    const back: Road = { c: RoadClass.STREET, n: 'Bakgatan', p: [-200, 40, 200, 40], i: 2 };
    expect(bounds(plots([house(0, 10)], [STREET, back])[0]).z1).toBeLessThanOrEqual(40 - 2.75 - 0.5 + 0.01);
    const lot = { i: 9, p: square(-50, 30, 100), k: 0 as const };
    expect(bounds(plots([house(0, 10)], [STREET], { pa: [lot] })[0]).z1).toBeLessThanOrEqual(30.01);
    const area = { k: LandUse.RESIDENTIAL, p: square(-5, 0, 30) };
    const b = bounds(plots([house(0, 10)], [STREET], { l: [area] })[0]);
    expect(b.x0).toBeGreaterThanOrEqual(-5.01);
    expect(b.z1).toBeLessThanOrEqual(30.01);
  });

  it('stops at a narrow path behind, even one that lies between two steps of the growing edge', () => {
    // a footpath at z = 32: the back edge grows from the house's back wall at z = 20 in 8 m steps, to 28 and then 36
    const path: Road = { c: RoadClass.PATH, n: '', p: [-200, 32, 200, 32], i: 2 };
    expect(bounds(plots([house(0, 10)], [STREET, path])[0]).z1).toBeLessThanOrEqual(32 - 0.75 - 0.5 + 0.01);
  });

  it('takes the smallest of two overlapping residential areas, whatever their order', () => {
    const town = { k: LandUse.RESIDENTIAL, p: square(-100, -100, 300) };
    const block = { k: LandUse.RESIDENTIAL, p: square(-5, 0, 30) };
    const a = bounds(plots([house(0, 10)], [STREET], { l: [town, block] })[0]);
    const b = bounds(plots([house(0, 10)], [STREET], { l: [block, town] })[0]);
    expect(a.x0).toBeGreaterThanOrEqual(-5.01);
    expect(b).toEqual(a);
  });

  it('lets a shed join the plot, and keeps the plot off a big building behind', () => {
    expect(bounds(plots([house(0, 10), house(2, 25, 5)])[0]).z1).toBeCloseTo(FRONT_M + 40, 6); // 25 m²: joins
    // a 30 m × 20 m barn 16 m behind the house's back wall: halfway would be z = 28, but the plot's back corners,
    // 12 m out to the side of the house and 2 m past the barn's ends, are nearer the barn from z = 23.6
    const barn = house(-10, 36, 30, 20);
    expect(bounds(plots([house(0, 10), barn])[0]).z1).toBeCloseTo(23.6, 0);
  });

  it('gives a garage by a bigger house no plot of its own, and lets it join the plot of the house', () => {
    // a 12 m × 10 m house and a 6 m × 8 m garage 4 m from it: one plot, reaching past the garage as if it weren't there
    const [p, ...rest] = plots([house(0, 10, 12, 10), house(16, 10, 6, 8)]);
    expect(rest).toEqual([]);
    expect(bounds(p).x1).toBeCloseTo(24, 6); // the house's side at x = 12, plus SIDE_REACH_M
  });

  it('stops at a stream narrower than the step between two of its edge points', () => {
    // a 2.2 m stream 1.5 m behind the back wall (z = 20): the back edge's points, up to 4 m apart, could step over it
    const stream = (_x: number, z: number) => z > 21.5 && z < 23.7;
    expect(bounds(plots([house(0, 10)], [STREET], {}, stream)[0]).z1).toBeLessThanOrEqual(21.5 + 0.01);
  });

  it('keeps the outline from crossing itself on the inside of a gentle bend, a short segment beside it or not', () => {
    for (const deg of [15, 20, 25, 29]) {
      const a = (deg * Math.PI) / 180;
      const bend: Road = { ...STREET, p: [-200, 0, 0, 0, 200 * Math.cos(a), 200 * Math.sin(a)] };
      expect(selfCrossings(plots([house(-12, 8, 8, 8)], [bend])[0].outline), `${deg}°`).toBe(0);
      // the bend, 10 m of street, and the same bend again: 2 × deg turned over 10 m
      const [cx, cz] = [10 * Math.cos(a), 10 * Math.sin(a)];
      const b = 2 * a;
      const twice: Road = { ...STREET, p: [-200, 0, 0, 0, cx, cz, cx + 200 * Math.cos(b), cz + 200 * Math.sin(b)] };
      expect(selfCrossings(plots([house(-12, 8, 8, 8)], [twice])[0].outline), `${deg}° twice`).toBe(0);
    }
  });

  it('takes in every corner of the house at a gentle bend, between close neighbours', () => {
    // an 8 m × 20 m house at a bend away from it, a neighbour 1 m to either side, so neither side can grow: a line of
    // one distance along the street curves there, as the direction out turns with depth, and bulges past the corners
    for (const deg of [-29, -20, 20]) {
      const a = (deg * Math.PI) / 180;
      const bend: Road = { ...STREET, p: [-200, 0, 0, 0, 200 * Math.cos(a), 200 * Math.sin(a)] };
      const [, p] = plots([house(-13, 10), house(-2, 10, 8, 20), house(7, 10)], [bend]);
      for (let i = 0; i < p.house.length; i += 2)
        expect(insideOrOn(p.outline, p.house[i], p.house[i + 1]), `${deg}°, corner ${i / 2}`).toBe(true);
    }
  });

  it('runs a generated driveway to a garage beside the house, not through it', () => {
    // a 12 m × 10 m house, a 6 m × 8 m garage 3 m to its right (x 15 to 21), and a neighbour on the left
    const [p] = plots([house(0, 10, 12, 10), house(15, 10, 6, 8), house(-22, 10)]);
    const [x0, z0, x1, z1] = p.driveway!.p;
    expect(x0).toBeCloseTo(18, 6); // the garage's middle
    expect(x1).toBeCloseTo(18, 6);
    expect(z1).toBeCloseTo(10, 6); // its door, on the street side
    expect(z0).toBeLessThan(z1);
  });

  it('keeps a deep edge smooth along a street curving through many short segments', () => {
    // a street turning 6° every 8 m, its centre line bending towards the house's side; the back edge's points, 4 m apart
    // along the street, would step back at each segment's middle if the direction out snapped there
    const pts = [-200, 0, 0, 0];
    let [x, z, h] = [0, 0, 0];
    for (let i = 0; i < 10; i++) {
      h += (6 * Math.PI) / 180;
      [x, z] = [x + 8 * Math.cos(h), z + 8 * Math.sin(h)];
      pts.push(x, z);
    }
    pts.push(x + 200 * Math.cos(h), z + 200 * Math.sin(h));
    const [p] = plots([house(-4, 8, 8, 8)], [{ ...STREET, p: pts }]);
    const n = p.outline.length / 4; // the back edge is the outline's second half
    const back = p.outline.slice(2 * n);
    const gaps = [];
    for (let i = 2; i < back.length; i += 2) gaps.push(Math.hypot(back[i] - back[i - 2], back[i + 1] - back[i - 1]));
    expect(Math.min(...gaps)).toBeGreaterThan(1); // no point stepping back onto, or past, the one before
    expect(selfCrossings(p.outline)).toBe(0);
  });

  it('leads no driveway to a garden shed too small for a car', () => {
    // a 2 m × 2.5 m shed 3 m to the right of the house, at the back: the driveway goes beside the house instead
    const [p] = plots([house(0, 10, 12, 10), house(15, 16, 2, 2.5), house(-22, 10)]);
    expect(p.driveway!.p[0]).not.toBeCloseTo(16, 1);
    expect(p.driveway!.p[3]).toBeCloseTo(15, 6); // the house's mid-depth
  });

  it('runs a driveway beside the house on the side with more room, from the carriageway to its middle', () => {
    // the neighbour on the left leaves 3 m of plot beside the house; the right has 12 m
    const [, p] = plots([house(-16, 10), house(0, 10)]);
    expect(p.driveway).toMatchObject({ source: 'inferred', widthM: 3.2 });
    const [x0, z0, x1, z1] = p.driveway!.p;
    expect(x0).toBeCloseTo(12, 6); // 0.4 m past the wall, plus half its width
    expect(x1).toBeCloseTo(12, 6);
    expect(z0).toBeCloseTo(2.75, 6);
    expect(z1).toBeCloseTo(15, 6);
  });

  it('takes the other side of the house when a shed stands in the way of the roomier one', () => {
    // 12 m of plot on the right, with a 3 m × 3 m shed in it beside the house, too small for a garage; 5 m on the left
    const [, p] = plots([house(-18, 10), house(0, 10), house(12.5, 4, 3, 3)]);
    expect(p.driveway).not.toBeNull();
    expect(p.driveway!.p[0]).toBeCloseTo(-2, 6); // 0.4 m past the left wall, plus half its width
  });

  it('runs no driveway through a house in front of its own', () => {
    // a house behind another, its nearest street through its neighbour's walls: none fits beside, nor to its front
    const [front, behind] = plots([house(-10, 6, 24, 10), house(-2, 20)]);
    expect(front.driveway).not.toBeNull();
    expect(behind.driveway).toBeNull();
  });

  it('lets a house share the driveway of the house behind it, where both would run up the same side', () => {
    // a house behind another, both 10 m wide; the neighbour on the left sends both up the right side, at x 12
    const [, front, behind] = plots([house(-16, 10), house(0, 10), house(0, 26)]);
    expect(behind.driveway).toMatchObject({ source: 'inferred' });
    expect(behind.driveway!.p[0]).toBeCloseTo(12, 6);
    expect(behind.driveway!.p[3]).toBeGreaterThan(26);
    // the shorter would lie on it: two strips in one place flicker
    expect(front.driveway).toBeNull();
  });

  it("starts a driveway past its street's end at the street's edge as mapped, where the street bends away", () => {
    // the street ends at x 0 and goes on, by the same name, east and a little south: a house at its end, its driveway
    // on its right, past the end, where the street carried on straight east would put its start in the carriageway
    const ON: Road = { c: RoadClass.STREET, n: 'Villagatan', p: [0, 0, 40, 10], i: 2 };
    const END: Road = { ...STREET, p: [-200, 0, 0, 0] };
    const p = plots([house(-20, 8, 10, 6), house(-8, 8, 10, 6)], [END, ON]).find(q => q.house[0] === -8)!;
    const [x, z] = p.driveway!.p;
    expect(x).toBeGreaterThan(2); // beside the house, not at its front
    const fromCentre = Math.min(segmentDistance(x, z, -200, 0, 0, 0), segmentDistance(x, z, 0, 0, 40, 10));
    expect(fromCentre).toBeCloseTo(2.75, 6);
    // on the piece it leaves, not the house's own, so the curb is lowered there
    expect(p.driveway!.fromRi).toBe(1);
    // a sidewalk mapped with the street's name isn't a piece of it: the driveway still starts at the carriageway
    const WALK: Road = { c: RoadClass.PATH, n: 'Villagatan', p: [0, 5, 40, 5], i: 3, s: RoadUse.SIDEWALK };
    const walked = plots([house(-20, 8, 10, 6), house(-8, 8, 10, 6)], [END, ON, WALK]).find(q => q.house[0] === -8)!;
    expect(walked.driveway).toEqual(p.driveway);
  });

  it("keeps a driveway's start out of a junction's corner, where the house has another way in", () => {
    // a side street south from the street at x 0; a corner house, its left side 10 m from the side street's centre line,
    // with room for a driveway on that side but none on its right, by its neighbour
    const SIDE: Road = { c: RoadClass.STREET, n: 'Tvärgatan', p: [0, 0, 0, 100], i: 2 };
    const [corner] = plots([house(10, 8, 10, 6), house(26, 8, 10, 6)], [STREET, SIDE]).filter(p => p.house[0] === 10);
    // straight to its front, 15 m along, rather than beside it at 8, 5.25 m from the side street's edge
    expect(corner.driveway!.p[0]).toBeCloseTo(15, 6);
    // and one nearer the side street, every way in within reach of it and its right side by its neighbour, keeps the
    // first of them: straight to its front
    const [only] = plots([house(5, 4, 8, 8), house(14, 4, 10, 8)], [STREET, SIDE]).filter(p => p.house[0] === 5);
    expect(only.driveway!.p).toEqual([9, 2.75, 9, 4]);
  });

  it("gives a house past its street's end a gravel track where a driveway would run into a shed, joined to a path", () => {
    // a dead end at x 0 and a house past it: straight from the street's square end, beside the house
    const END: Road = { ...STREET, p: [-200, 0, 0, 0] };
    const [open] = plots([house(10, 8, 10, 8)], [END]);
    expect(open.driveway).toEqual({ p: [0, 2.75, 8, 12], widthM: 3.2, source: 'inferred' });
    // a shed in the way: a track on along where the street would run, then in
    const shed = house(2, 5, 4, 4);
    const [bent] = plots([house(10, 8, 10, 8), shed], [END]).filter(p => p.house[0] === 10);
    expect(bent.driveway).toMatchObject({ widthM: 2.2, isTrack: true });
    for (const [i, v] of [0, 2.75, 22, 2.75, 22, 12].entries()) expect(bent.driveway!.p[i]).toBeCloseTo(v, 6);
    // however far past the end the bend is: 36 m along the street's line here
    const [farther] = plots([house(18, 8, 16, 8), house(2, 5, 4, 4), house(8, 6, 4, 4)], [END]).filter(
      p => p.house[0] === 18,
    );
    for (const [i, v] of [0, 2.75, 36, 2.75, 36, 12].entries()) expect(farther.driveway!.p[i]).toBeCloseTo(v, 6);
    // and a path behind it: straight from the path's edge instead, joining it rather than running beside it
    const PATH: Road = { c: RoadClass.PATH, n: '', p: [-30, 30, 60, 30], i: 2 };
    const [joined] = plots([house(10, 8, 10, 8), shed], [END, PATH]).filter(p => p.house[0] === 10);
    expect(joined.driveway!.isTrack).toBe(true);
    for (const [i, v] of [22, 29.25, 22, 12].entries()) expect(joined.driveway!.p[i]).toBeCloseTo(v, 6);
    expect(joined.driveway!.fromRi).toBeDefined(); // the path's curb, not the street's, for the streetscape
    // the nearest path of two, and none out of TRACK_REACH_M (30 m), where it goes round instead
    const far: Road = { ...PATH, p: [-30, 40, 60, 40], i: 3 }; // its edge 27.25 m from the house's end, in reach
    const [nearer] = plots([house(10, 8, 10, 8), shed], [END, far, PATH]).filter(p => p.house[0] === 10);
    expect(nearer.driveway!.p[1]).toBeCloseTo(29.25, 6);
    const [round] = plots([house(10, 8, 10, 8), shed], [END, { ...far, p: [-30, 50, 60, 50] }]).filter(
      p => p.house[0] === 10,
    );
    expect(round.driveway!.p).toHaveLength(6);
  });

  it("lays a track round a neighbour's driveway, joined onto it, rather than taking its place", () => {
    // the last house before the dead end has its driveway at x 0, where the track to the house past it would start
    const END: Road = { ...STREET, p: [-200, 0, 0, 0] };
    const laid = plots([house(-24, 8, 10, 8), house(-12, 8, 10, 8), house(10, 8, 10, 8), house(2, 5, 4, 4)], [END]);
    const [before, past] = [-12, 10].map(x => laid.find(p => p.house[0] === x)!.driveway!);
    expect(before).toEqual({ p: [0, 2.75, 0, 12], widthM: 3.2, source: 'inferred' });
    // from its edge, 1.6 m east of its centre line, on along the street's line and in
    expect(past).toMatchObject({ isTrack: true, joinsDriveway: true });
    for (const [i, v] of [1.6, 2.75, 22, 2.75, 22, 12].entries()) expect(past.p[i]).toBeCloseTo(v, 5);
  });

  it("lays a track straight onto a neighbour's driveway that runs beside the house's end of it", () => {
    // past the dead end, a shed in the way from the street's edge and another on its right: from the driveway at x 0,
    // square to it
    const END: Road = { ...STREET, p: [-200, 0, 0, 0] };
    const sheds = [house(2, 4, 2.5, 2.5), house(17, 6, 3, 3)];
    const laid = plots([house(-24, 8, 10, 8), house(-12, 8, 10, 8), house(8, 4, 8, 8), ...sheds], [END]);
    const track = laid.find(p => p.house[0] === 8)!.driveway!;
    expect(track).toMatchObject({ isTrack: true, joinsDriveway: true });
    for (const [i, v] of [1.6, 8, 6, 8].entries()) expect(track.p[i]).toBeCloseTo(v, 6);
  });

  it('keeps a track off one laid before it, carrying on from it along the street where both go round', () => {
    // two houses past the dead end, the first's track round along the street's line and in at x 8: the second's
    // carries on along the line from where it leaves the first's strip, 1.1 m past its centre line
    const END: Road = { ...STREET, p: [-200, 0, 0, 0] };
    const laid = plots([house(10, 8, 10, 8), house(2, 5, 4, 4), house(23, 14, 8, 8)], [END]);
    const [first, second] = [10, 23].map(x => laid.find(p => p.house[0] === x)!.driveway!);
    for (const [i, v] of [0, 2.75, 8, 2.75, 8, 12].entries()) expect(first.p[i]).toBeCloseTo(v, 6);
    expect(second).toMatchObject({ isTrack: true, joinsDriveway: true });
    for (const [i, v] of [9.1, 2.75, 33, 2.75, 33, 18].entries()) expect(second.p[i]).toBeCloseTo(v, 5);
  });

  it("tells whether a driveway crosses another road or path than its own street's", () => {
    const d: Driveway = { p: [0, 2.75, 0, 20], widthM: 3.2, source: DrivewaySource.INFERRED };
    // its street, a piece of it, a path 1.5 m wide across it at z 12, and one beside it, its edge 0.1 m clear of the
    // driveway's
    const lines = [
      { p: [[-200, 0] as const, [0, 0] as const], c: RoadClass.STREET },
      { p: [[0, 0] as const, [0, 200] as const], c: RoadClass.STREET },
      { p: [[-10, 12] as const, [10, 12] as const], c: RoadClass.PATH },
      { p: [[2.45, 5] as const, [2.45, 20] as const], c: RoadClass.PATH },
    ];
    // every segment of these roads, wherever asked: a stand-in for RoadNetwork's grid
    const network = (ris: number[]) => ({
      lines,
      forEachSegmentNear: (_x: number, _z: number, _r: number, visit: (...s: number[]) => void) => {
        for (const ri of ris)
          for (let i = 1; i < lines[ri].p.length; i++) visit(...lines[ri].p[i - 1], ...lines[ri].p[i], ri);
      },
    });
    const ownStreet = (ri: number) => ri <= 1;
    expect(drivewayCrossesRoad(d, ownStreet, network([0, 1]))).toBe(false);
    expect(drivewayCrossesRoad(d, ri => ri === 0, network([0, 1]))).toBe(true);
    expect(drivewayCrossesRoad(d, ownStreet, network([0, 1, 2]))).toBe(true);
    expect(drivewayCrossesRoad(d, ownStreet, network([0, 1, 3]))).toBe(false);
    // a mapped one is a road of its own, drawn by its ribbon
    expect(drivewayCrossesRoad({ ...d, source: DrivewaySource.MAPPED }, ownStreet, network([0, 1, 2]))).toBe(false);
  });

  it('runs it straight to the front when there is no room beside, and gives none at the carriageway', () => {
    const [, p] = plots([house(-12, 10), house(0, 10), house(12, 10)]);
    for (const [i, v] of [5, 2.75, 5, 10].entries()) expect(p.driveway!.p[i]).toBeCloseTo(v, 6);
    expect(plots([house(-10, 3), house(0, 3), house(10, 3)])[1].driveway).toBeNull();
  });

  it('keeps a mapped driveway, from the street', () => {
    const driveway: Road = { c: RoadClass.SERVICE, n: '', p: [15, 14, 15, 2.75], i: 2, s: RoadUse.DRIVEWAY };
    const [p] = plots([house(0, 10)], [STREET, driveway]);
    expect(p.driveway).toEqual({ p: [15, 2.75, 15, 14], widthM: 3.2, source: 'mapped' });
    expect(bounds(p).x1).toBeCloseTo(22, 6); // the driveway lies inside its plot, not across a boundary
  });

  it("gives a garage's mapped driveway to the plot it stands on, not a neighbour's, even when that plot has one", () => {
    const own: Road = { c: RoadClass.SERVICE, n: '', p: [6, 14, 6, 2.75], i: 2, s: RoadUse.DRIVEWAY };
    const garageDrive: Road = { c: RoadClass.SERVICE, n: '', p: [18, 14, 18, 2.75], i: 3, s: RoadUse.DRIVEWAY };
    // the house, its garage beside it, and a neighbour within the garage's reach
    const [a, b] = plots([house(0, 10, 12, 10), house(15, 10, 6, 8), house(28, 10)], [STREET, own, garageDrive]);
    expect(a.driveway).toMatchObject({ p: [6, 2.75, 6, 14], source: 'mapped' });
    expect(b.driveway?.source).not.toBe('mapped');
  });

  it('follows a bend in the street, keeping its front edge off the street', () => {
    const bend: Road = { c: RoadClass.STREET, n: 'Krokgatan', p: [-200, 0, 0, 0, 0, 200], i: 1 };
    // a house in the inside of the bend, 5 m from the eastbound leg and 8 m from the southbound one
    const [p] = plots([house(-18, 5, 10)], [bend]);
    expect(pointInPolygon(p.outline, -13, 10)).toBe(true);
    for (let i = 0; i < p.outline.length; i += 2) {
      const [x, z] = [p.outline[i], p.outline[i + 1]];
      expect(Math.min(segmentDistance(x, z, -200, 0, 0, 0), segmentDistance(x, z, 0, 0, 0, 200))).toBeGreaterThan(
        FRONT_M - 0.01,
      );
    }
  });

  it('is the same whatever order the houses come in', () => {
    const a = plots([house(0, 10), house(16, 10), house(-20, -25)]);
    const b = plots([house(-20, -25), house(16, 10), house(0, 10)]);
    const byKey = (ps: Plot[]) => new Map(ps.map(p => [p.key, p.outline.map(v => v.toFixed(6))]));
    expect(byKey(b)).toEqual(byKey(a));
  });
});
