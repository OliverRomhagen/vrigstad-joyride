import { describe, expect, it } from 'vitest';
import { RouteGuide } from '#game/route-guide';
import { RoadClass } from '#world/data';
import type { RoadLine } from '#world/roads';

// one straight street along z = 0 from x = 0 to x = 400
const street: RoadLine = {
  p: [
    [0, 0],
    [400, 0],
  ],
  c: RoadClass.STREET,
  n: '',
};
const spot = { x: 400, z: 0 };

describe('RouteGuide', () => {
  it('has no route until a waypoint is set', () => {
    const guide = new RouteGuide([street]);
    expect(guide.update([0, 0], 0, false, null, 0)).toEqual([]);
  });

  it('plans from the player to the waypoint along the road', () => {
    const guide = new RouteGuide([street]);
    const route = guide.update([0, 0], 0, false, spot, 1);
    expect(route[0]).toEqual([0, 0]);
    expect(route[route.length - 1]).toEqual([400, 0]);
  });

  it('keeps the route while the player stays close to it', () => {
    const guide = new RouteGuide([street]);
    const first = guide.update([0, 0], 0, false, spot, 1);
    const later = guide.update([50, 4], 2, false, spot, 1);
    expect(later[later.length - 1]).toEqual(first[first.length - 1]);
    expect(later[0]).toEqual([50, 4]); // not planned again: it would start at the road's end, not here
  });

  it('plans again as soon as the player is off the route', () => {
    const guide = new RouteGuide([street]);
    guide.update([0, 0], 0, false, spot, 1);
    const off = guide.update([200, 60], 1, false, spot, 1);
    expect(off[0]).toEqual([200, 60]);
  });

  it('plans again when the waypoint changes', () => {
    const guide = new RouteGuide([street]);
    guide.update([0, 0], 0, false, spot, 1);
    const moved = guide.update([0, 0], 1, false, { x: 200, z: 0 }, 2);
    expect(moved[moved.length - 1]).toEqual([200, 0]);
  });

  it('plans again every few seconds while the player moves', () => {
    const guide = new RouteGuide([street]);
    const first = guide.update([0, 0], 0, false, spot, 1);
    expect(guide.update([20, 0], 10, false, spot, 1)).not.toEqual(first);
  });

  it('keeps the route when the player stands still, however long', () => {
    const guide = new RouteGuide([street]);
    const first = guide.update([0, 0], 0, false, spot, 1);
    expect(guide.update([0, 0], 30, false, spot, 1)).toEqual(first);
  });

  it('does not plan again before the few seconds are up', () => {
    const guide = new RouteGuide([street]);
    const first = guide.update([0, 0], 0, false, spot, 1);
    expect(guide.update([20, 0], 9.9, false, spot, 1)[0]).toEqual([20, 0]); // cut, not planned again
    expect(first[0]).toEqual([0, 0]);
  });

  it('starts the line at the player and drops the legs already passed', () => {
    const guide = new RouteGuide([street]);
    guide.update([0, 0], 0, false, spot, 1);
    expect(guide.update([250, 3], 1, false, spot, 1)).toEqual([
      [250, 3],
      [400, 0],
    ]);
  });

  it('plans again when the way of travel changes', () => {
    const path: RoadLine = { ...street, c: RoadClass.PATH };
    const guide = new RouteGuide([path]);
    expect(guide.update([0, 0], 0, false, spot, 1).length).toBeGreaterThan(0); // walkers may use paths
    expect(guide.update([0, 0], 1, true, spot, 1)).toEqual([]); // drivers may not
  });
});
