// The plots on the real map (data/vrigstad.json): one per house, none overlapping, none on a road, and their driveways
// and boundaries clear of each other.
import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import { ROAD_WIDTH_M, RoadUse, type WorldData } from '#world/data';
import { houseFronts } from '#world/furniture/houses';
import { Heightfield } from '#world/heightfield';
import { layoutBoundaries } from '#world/plot-boundaries';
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
    // each piece of the driveway's strip, a track's bend included, 0.25 m in from its edges and ends, every 0.5 m
    const through = plots.filter(p => {
      const d = p.driveway;
      if (d?.source !== DrivewaySource.INFERRED) return false;
      for (let i = 2; i < d.p.length; i += 2) {
        const [ax, az, bx, bz] = [d.p[i - 2], d.p[i - 1], d.p[i], d.p[i + 1]];
        const length = Math.hypot(bx - ax, bz - az);
        const [ux, uz] = [(bx - ax) / length, (bz - az) / length];
        for (let t = 0.25; t <= length - 0.25; t += 0.5)
          for (let w = -d.widthM / 2 + 0.25; w <= d.widthM / 2 - 0.25; w += 0.5) {
            const [x, z] = [ax + ux * t - uz * w, az + uz * t + ux * w];
            const inside = (f: (typeof buildings.footprints)[number]) =>
              x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1 && pointInPolygon(f.p, x, z);
            if (buildings.footprints.some(inside)) return true;
          }
      }
      return false;
    });
    expect(through.map(p => p.key)).toEqual([]);
  });

  it('lays no generated driveway on another', () => {
    // each one's centre line, every 0.5 m, against the others' strips: Kyrkogatan had two, one asphalt, one gravel
    const generated = plots.flatMap(p => (p.driveway?.source === DrivewaySource.INFERRED ? [p] : []));
    const on: string[] = [];
    for (const p of generated) {
      const dp = p.driveway!.p;
      for (const q of generated) {
        const d = q.driveway!;
        if (q === p || Math.hypot(d.p[0] - dp[0], d.p[1] - dp[1]) > 120) continue;
        // every 0.5 m along each piece of p's, against each piece of q's
        const hit = () => {
          for (let i = 2; i < dp.length; i += 2) {
            const [ax, az, bx, bz] = [dp[i - 2], dp[i - 1], dp[i], dp[i + 1]];
            const length = Math.hypot(bx - ax, bz - az);
            for (let t = 0; t <= length; t += 0.5) {
              const [x, z] = [ax + ((bx - ax) * t) / length, az + ((bz - az) * t) / length];
              for (let j = 2; j < d.p.length; j += 2)
                // a track that joins another starts on its edge, which isn't on it
                if (segmentDistance(x, z, d.p[j - 2], d.p[j - 1], d.p[j], d.p[j + 1]) < d.widthM / 2 - 0.05)
                  return true;
            }
          }
          return false;
        };
        if (hit()) on.push(`${p.key} on ${q.key}`);
      }
    }
    expect(on).toEqual([]);
  });

  it("stands no hedge, fence or wall on a plot's driveway, its own or another's", () => {
    // every 0.25 m of every run, against every driveway's strip 0.15 m in from its edges, the mapped ones too, with the
    // roads the game gives: a house behind another has its driveway along the front plot's side, where six of them had
    // a hedge or a fence down the middle
    const roadLines = roads.lines.map((l, ri) => ({ p: l.p, c: l.c, use: D.r[ri].s, widthM: D.r[ri].w }));
    const runs = layoutBoundaries(plots, ri => sides[ri].profile, {
      buildings: buildings.footprints,
      roads: roadLines,
    });
    const driveways = [
      ...plots.flatMap(p => (p.driveway ? [p.driveway] : [])),
      ...roadLines.flatMap(r =>
        r.use === RoadUse.DRIVEWAY ? [{ p: r.p.flat(), widthM: r.widthM ?? ROAD_WIDTH_M[r.c] }] : [],
      ),
    ];
    const on = new Set<string>();
    for (const r of runs) {
      const box = polygonBounds(r.p);
      for (const d of driveways) {
        const b = polygonBounds(d.p);
        if (b.x0 > box.x1 + 3 || b.x1 < box.x0 - 3 || b.z0 > box.z1 + 3 || b.z1 < box.z0 - 3) continue;
        for (let i = 2; i < r.p.length; i += 2) {
          const length = Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]);
          for (let t = 0; t <= length; t += 0.25) {
            const x = r.p[i - 2] + ((r.p[i] - r.p[i - 2]) * t) / (length || 1);
            const z = r.p[i - 1] + ((r.p[i + 1] - r.p[i - 1]) * t) / (length || 1);
            for (let j = 2; j < d.p.length; j += 2)
              if (segmentDistance(x, z, d.p[j - 2], d.p[j - 1], d.p[j], d.p[j + 1]) < d.widthM / 2 - 0.15)
                on.add(r.key);
          }
        }
      }
    }
    expect([...on]).toEqual([]);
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
