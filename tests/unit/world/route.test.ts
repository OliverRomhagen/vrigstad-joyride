import { describe, expect, it } from 'vitest';
import { OneWay, RoadClass } from '#world/data';
import type { RoadLine } from '#world/roads';
import { buildRoadGraph, planRoute, RouteMode } from '#world/route';

const road = (p: [number, number][], o: Partial<RoadLine> = {}): RoadLine => ({ p, c: RoadClass.STREET, n: '', ...o });

describe('planRoute', () => {
  it('follows the roads through a junction, not the straight line through the corner', () => {
    // an L: east along z = 0 to x = 100, then south along x = 100
    const g = buildRoadGraph(
      [
        road([
          [0, 0],
          [100, 0],
        ]),
        road([
          [100, 0],
          [100, 100],
        ]),
      ],
      RouteMode.WALK,
    );
    const path = planRoute(g, [0, 0], [100, 100]);
    expect(path).toEqual([
      [0, 0],
      [100, 0],
      [100, 100],
    ]);
  });

  it('takes the shorter of two ways round', () => {
    // the straight road is 200 m; the way round it is 800 m
    const straight = road([
      [0, 0],
      [100, 0],
      [200, 0],
    ]);
    const roundAbout = road([
      [0, 0],
      [0, 300],
      [200, 300],
      [200, 0],
    ]);
    const g = buildRoadGraph([straight, roundAbout], RouteMode.WALK);
    expect(planRoute(g, [0, 0], [200, 0])).toEqual([
      [0, 0],
      [100, 0],
      [200, 0],
    ]);
  });

  it('returns null when no road connects the two spots', () => {
    const g = buildRoadGraph(
      [
        road([
          [0, 0],
          [100, 0],
        ]),
        road([
          [500, 500],
          [600, 500],
        ]),
      ],
      RouteMode.WALK,
    );
    expect(planRoute(g, [0, 0], [600, 500])).toBeNull();
  });

  it('keeps drivers off paths, which walkers may use', () => {
    const path = road(
      [
        [0, 0],
        [0, 100],
      ],
      { c: RoadClass.PATH },
    );
    expect(planRoute(buildRoadGraph([path], RouteMode.WALK), [0, 0], [0, 100])).not.toBeNull();
    expect(planRoute(buildRoadGraph([path], RouteMode.DRIVE), [0, 0], [0, 100])).toBeNull();
  });

  it('keeps drivers to the way a one-way road runs, and lets walkers go both ways', () => {
    const oneWay = road(
      [
        [0, 0],
        [0, 100],
      ],
      { ow: OneWay.FORWARD },
    );
    const drive = buildRoadGraph([oneWay], RouteMode.DRIVE);
    expect(planRoute(drive, [0, 0], [0, 100])).not.toBeNull();
    expect(planRoute(drive, [0, 100], [0, 0])).toBeNull();
    expect(planRoute(buildRoadGraph([oneWay], RouteMode.WALK), [0, 100], [0, 0])).not.toBeNull();
  });

  it('keeps drivers to the way a backward one-way road runs', () => {
    const backward = road(
      [
        [0, 0],
        [0, 100],
      ],
      { ow: OneWay.BACKWARD },
    );
    const drive = buildRoadGraph([backward], RouteMode.DRIVE);
    expect(planRoute(drive, [0, 100], [0, 0])).not.toBeNull();
    expect(planRoute(drive, [0, 0], [0, 100])).toBeNull();
  });
});
