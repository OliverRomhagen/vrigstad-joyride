// The plots on the real map (data/vrigstad.json): one per house, none overlapping, none on a road.
import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import { ROAD_WIDTH_M, RoadUse, type WorldData } from '#world/data';
import { houseFronts } from '#world/furniture/houses';
import { Heightfield } from '#world/heightfield';
import { DrivewaySource, layoutPlots, propertyLineM } from '#world/plots';
import { pointInPolygon, polygonBounds, segmentDistance } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import { classifyStreetscape, sideSpecOf } from '#world/streetscape-rules';
import data from '../../../data/vrigstad.json';

const D = data as unknown as WorldData;
const roads = new RoadNetwork(D, new Heightfield(D));
const buildings = new BuildingIndex(D);
const sides = classifyStreetscape(D, roads, buildings);
const fronts = houseFronts(D, roads, () => true);
const plots = layoutPlots({
  data: D,
  roads,
  buildings,
  fronts,
  frontEdgeM: (ri, side) => propertyLineM(sideSpecOf(sides[ri], side), roads.lines[ri].c),
});

describe('the plots on the real map', () => {
  it('gives nearly every house that fronts a street a plot and a driveway, and says how many are mapped', () => {
    // garages and big sheds by a bigger house are a sixth of the buildings houses.ts calls houses; they get no plot
    expect(plots.length).toBeGreaterThan(0.8 * fronts.length);
    const withDriveway = plots.filter(p => p.driveway);
    expect(withDriveway.length).toBeGreaterThan(0.95 * plots.length);
    // houses.ts ties only two of the 22 mapped driveways to a house; the rest are generated. A garage's is dropped when
    // the plot it stands on has one of its own or no plot is within reach, so a data refresh may land fewer
    const mapped = plots.filter(p => p.driveway?.source === DrivewaySource.MAPPED).length;
    expect(mapped).toBeGreaterThan(0);
    expect(mapped).toBeLessThanOrEqual(fronts.filter(f => f.atDriveway).length);
    // the build time isn't asserted: a cold run depends on the machine; #401's 40 ms budget is measured in the game (#608)
  });

  it('puts every corner of every house inside its own plot', () => {
    // to 0.1 m: the front and back edges are chords every 4 m of a curve, which a corner at the depth limit can touch
    const outside = plots.filter(p => {
      for (let i = 0; i < p.house.length; i += 2)
        if (
          !pointInPolygon(p.outline, p.house[i], p.house[i + 1]) &&
          edgeDistance(p.outline, p.house[i], p.house[i + 1]) > 0.1
        )
          return true;
      return false;
    });
    expect(outside.map(p => p.key)).toEqual([]);
  });

  it('runs no generated driveway through a building', () => {
    // the driveway's strip, 0.25 m in from its edges and ends, sampled every 0.5 m
    const through = plots.filter(p => {
      const d = p.driveway;
      if (d?.source !== DrivewaySource.INFERRED) return false;
      const [ax, az, bx, bz] = d.p;
      const length = Math.hypot(bx - ax, bz - az);
      const [ux, uz] = [(bx - ax) / length, (bz - az) / length];
      for (let t = 0.25; t <= length - 0.25; t += 0.5)
        for (let w = -d.widthM / 2 + 0.25; w <= d.widthM / 2 - 0.25; w += 0.5) {
          const [x, z] = [ax + ux * t - uz * w, az + uz * t + ux * w];
          if (buildings.footprints.some(f => x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1 && pointInPolygon(f.p, x, z)))
            return true;
        }
      return false;
    });
    expect(through.map(p => p.key)).toEqual([]);
  });

  it('lets no two plots overlap by more than the growing step', () => {
    // a 1 m grid over every plot: a cell more than 0.5 m inside two plots is an overlap
    const cells = new Map<string, number>();
    let overlaps = 0;
    for (const p of plots) {
      const b = polygonBounds(p.outline);
      for (let x = Math.ceil(b.x0); x <= b.x1; x++)
        for (let z = Math.ceil(b.z0); z <= b.z1; z++) {
          if (!pointInPolygon(p.outline, x, z) || edgeDistance(p.outline, x, z) < 0.5) continue;
          const k = `${x},${z}`;
          if (cells.has(k)) overlaps++;
          cells.set(k, 1);
        }
    }
    expect(overlaps / cells.size).toBeLessThan(0.002);
  });

  it('keeps nearly every plot off the carriageways', () => {
    // a plot always covers its house's rectangle in the street's coordinates, so where a house stands within a couple
    // of metres of a service road or a path, or a street curls round behind it, a corner reaches into the road: 12 of
    // 561 do, by 0.3 to 2.5 m. Each edge is tested every metre, so a road crossing a long side edge is seen too
    const onRoad = new Set<string>();
    for (const p of plots) {
      const o = p.outline;
      for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) {
        const n = Math.max(1, Math.ceil(Math.hypot(o[i] - o[j], o[i + 1] - o[j + 1])));
        for (let k = 0; k < n; k++) {
          const [x, z] = [o[j] + ((o[i] - o[j]) * k) / n, o[j + 1] + ((o[i + 1] - o[j + 1]) * k) / n];
          roads.forEachSegmentNear(x, z, 10, (ax, az, bx, bz, ri) => {
            if (D.r[ri].s === RoadUse.DRIVEWAY || D.r[ri].s === RoadUse.SIDEWALK) return;
            if (segmentDistance(x, z, ax, az, bx, bz) < ROAD_WIDTH_M[roads.lines[ri].c] / 2) onRoad.add(p.key);
          });
        }
      }
    }
    expect(onRoad.size).toBeLessThan(0.03 * plots.length);
  });
});

function edgeDistance(p: number[], x: number, z: number) {
  let d = Infinity;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    d = Math.min(d, segmentDistance(x, z, p[j], p[j + 1], p[i], p[i + 1]));
  return d;
}
