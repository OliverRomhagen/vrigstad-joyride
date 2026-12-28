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

  it('goes as far as the roads do when none reaches the spot, ending at the nearest reachable vertex', () => {
    const g = buildRoadGraph(
      [
        road([
          [0, 0],
          [100, 0],
          [200, 0],
        ]),
        road([
          [500, 500],
          [600, 500],
        ]),
      ],
      RouteMode.WALK,
    );
    expect(planRoute(g, [0, 0], [600, 500])).toEqual([
      [0, 0],
      [100, 0],
      [200, 0],
    ]);
  });

  it('takes no long way round to a road that stops short of the spot, whatever its ways are weighed', () => {
    // a road that loops 2.65 km round to end 150 m beside the spot, which is 200 m away on a stub of its own (#1788)
    const stub = road([
      [0, -200],
      [0, -210],
    ]);
    const loop = (eastM: number) =>
      road([
        [0, 0],
        [eastM, 0],
        [eastM, -200],
        [150, -200],
      ]);
    const g = buildRoadGraph([loop(1300), stub], RouteMode.WALK);
    expect(planRoute(g, [0, 0], [0, -200])).toBeNull();
    // ways weighed at a tenth of their length (walk-router.ts weighs them) are as long to walk
    const cheap = { ...g, adj: g.adj.map(ways => ways.map(e => ({ to: e.to, w: e.w / 10 }))) };
    expect(planRoute(cheap, [0, 0], [0, -200])).toBeNull();
    // a short way round is still taken: 450 m of road and 150 m more, for 200 m as the crow flies
    expect(planRoute(buildRoadGraph([loop(200), stub], RouteMode.WALK), [0, 0], [0, -200])).toHaveLength(4);
  });

  it('ends a drive at the nearest vertex it can reach when a one-way cuts the driver off', () => {
    // road 2 runs only from x = 200 to the start, so a driver can't take it to the spot beside its far end
    const lines = (o: Partial<RoadLine>) => [
      road([
        [0, 0],
        [0, 100],
      ]),
      road(
        [
          [200, 0],
          [0, 0],
        ],
        o,
      ),
    ];
    const oneWay = lines({ ow: OneWay.FORWARD });
    expect(planRoute(buildRoadGraph(oneWay, RouteMode.DRIVE), [0, 0], [200, 100])).toEqual([
      [0, 0],
      [0, 100],
    ]);
    // walkers, and drivers on a two-way road, reach the spot's own piece
    expect(planRoute(buildRoadGraph(oneWay, RouteMode.WALK), [0, 0], [200, 100])).toEqual([]);
    expect(planRoute(buildRoadGraph(lines({}), RouteMode.DRIVE), [0, 0], [200, 100])).toEqual([]);
  });

  it('returns null when there are no roads at all', () => {
    expect(planRoute(buildRoadGraph([], RouteMode.WALK), [0, 0], [600, 500])).toBeNull();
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
    expect(planRoute(drive, [0, 100], [0, 0])).toBeNull(); // no way against the one-way, and no vertex nearer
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

  it('starts along the road you are on, not at a vertex behind you', () => {
    // one long straight road with a vertex at x = 600
    const g = buildRoadGraph(
      [
        road([
          [0, 0],
          [600, 0],
          [1000, 0],
        ]),
      ],
      RouteMode.WALK,
    );
    // at x = 590 heading west, the nearest vertex (600) is behind: the route starts at 0, not by backing up to 600
    // the waypoint is on the same piece, so the route needs no vertex at all
    expect(planRoute(g, [590, 0], [0, 0])).toEqual([]);
    // mid-segment start going east: the first node is ahead of you, not the vertex behind
    const east = planRoute(g, [100, 0], [1000, 0]);
    expect(east).toEqual([
      [600, 0],
      [1000, 0],
    ]);
  });

  it('ends on the road beside the waypoint, from the nearer end of its segment', () => {
    const g = buildRoadGraph(
      [
        road([
          [0, 0],
          [1000, 0],
        ]),
        road([
          [0, 0],
          [0, 100],
        ]),
      ],
      RouteMode.WALK,
    );
    // a waypoint at x = 900 beside a 1000 m segment: 900 m from its west end beats 100 m from its east end plus the way there
    expect(planRoute(g, [0, 100], [900, 10])).toEqual([
      [0, 100],
      [0, 0],
    ]);
  });
});

describe('planRoute on one-way pieces', () => {
  const oneWay = road(
    [
      [0, 0],
      [0, 1000],
    ],
    { ow: OneWay.FORWARD },
  );

  it('needs no vertex when both spots are on the same piece and it runs towards the waypoint', () => {
    const g = buildRoadGraph([oneWay], RouteMode.DRIVE);
    expect(planRoute(g, [0, 100], [0, 200])).toEqual([]);
  });

  it('does not use a one-way piece against its direction from the middle of it', () => {
    const g = buildRoadGraph([oneWay], RouteMode.DRIVE);
    expect(planRoute(g, [0, 200], [0, 100])).toBeNull(); // the piece's end leads away from the spot, so no route
  });

  it('leaves a one-way piece only at the end it runs to', () => {
    const g = buildRoadGraph(
      [
        oneWay,
        road([
          [0, 1000],
          [100, 1000],
        ]),
        road([
          [0, 0],
          [-100, 0],
        ]),
      ],
      RouteMode.DRIVE,
    );
    expect(planRoute(g, [0, 500], [100, 1000])).toEqual([
      [0, 1000],
      [100, 1000],
    ]);
    // the way back to the west road is against the one-way piece
    expect(planRoute(g, [0, 500], [-100, 0])).toBeNull();
  });

  it('keeps every way out of a junction where several pieces tie', () => {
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
        road([
          [100, 100],
          [100, 200],
        ]),
      ],
      RouteMode.WALK,
    );
    expect(planRoute(g, [100, 0], [100, 200])).toEqual([
      [100, 0],
      [100, 100],
      [100, 200],
    ]);
    expect(planRoute(g, [100, 200], [0, 0])).toEqual([
      [100, 200],
      [100, 100],
      [100, 0],
      [0, 0],
    ]);
  });
});
