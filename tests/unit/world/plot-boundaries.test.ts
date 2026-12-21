import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind, LandUse, type Road, RoadClass, RoadUse, Surface } from '#world/data';
import { Heightfield } from '#world/heightfield';
import {
  BoundaryIndex,
  BoundaryKind,
  type BoundaryRun,
  drivewaySurface,
  industrialFences,
  layoutBoundaries,
} from '#world/plot-boundaries';
import { DrivewaySource, type Plot } from '#world/plots';
import { pointInPolygon, polygonBounds } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import type { Profile } from '#world/streetscape-rules';
import { centred, makeWorld, square } from './fixture';

// A row of 20 m plots along a street at z = 0, from x = 0 eastwards: front edge at z = 5, back at z = 40. Each house is
// 10 m × 10 m in the middle of its plot, and its driveway runs at 3 m into the plot. Each plot fronts a street of its
// own (ri = i), so each takes its own street's style.
function row(count: number, houseX0 = 5): Plot[] {
  return Array.from({ length: count }, (_, i) => {
    const [x0, x1] = [20 * i, 20 * i + 20];
    return {
      key: `p${i}`,
      ri: i,
      side: 1,
      outline: [x0, 5, x1, 5, x1, 40, x0, 40],
      house: [x0 + houseX0, 10, x0 + houseX0 + 10, 10, x0 + houseX0 + 10, 20, x0 + houseX0, 20],
      driveway: { p: [x0 + 3, 2.75, x0 + 3, 15], widthM: 3.2, source: 'inferred' },
    } satisfies Plot;
  });
}
const centre = (): Profile => 'centre';
const xs = (r: BoundaryRun) => r.p.filter((_, i) => i % 2 === 0);
const zs = (r: BoundaryRun) => r.p.filter((_, i) => i % 2 === 1);
const onFront = (r: BoundaryRun) => zs(r).every(z => z === 5);

describe('layoutBoundaries', () => {
  it('closes most street edges, sides and backs, with a mix of kinds on every edge', () => {
    const plots = row(400);
    const runs = layoutBoundaries(plots, centre);
    const closed = (test: (r: BoundaryRun) => boolean) =>
      new Set(runs.filter(test).map(r => r.key)).size / plots.length;
    expect(closed(onFront)).toBeGreaterThan(0.75); // the centre closes 85 %
    expect(closed(onFront)).toBeLessThan(0.95);
    expect(closed(r => zs(r).every(z => z === 40))).toBeGreaterThan(0.7); // and 80 % of backs
    const kindsOn = (test: (r: BoundaryRun) => boolean) => [...new Set(runs.filter(test).map(r => r.kind))].sort();
    expect(kindsOn(onFront)).toEqual([BoundaryKind.HEDGE, BoundaryKind.PICKET, BoundaryKind.BOARD, BoundaryKind.WALL]);
    expect(kindsOn(r => !onFront(r))).toEqual([BoundaryKind.HEDGE, BoundaryKind.PICKET, BoundaryKind.BOARD]);
  });

  it('fences a plot in on every edge, or on none', () => {
    const runs = layoutBoundaries(row(300), centre);
    const byKey = new Map<string, BoundaryRun[]>();
    for (const r of runs) byKey.set(r.key, [...(byKey.get(r.key) ?? []), r]);
    for (const [key, rs] of byKey) {
      const x0 = 20 * Number(key.slice(1));
      expect(rs.some(onFront)).toBe(true);
      expect(rs.some(r => zs(r).every(z => z === 40))).toBe(true);
      expect(rs.some(r => xs(r).every(x => x === x0))).toBe(true); // west side
      expect(rs.some(r => xs(r).every(x => x === x0 + 20))).toBe(true); // east side
    }
  });

  it('leaves gaps at the driveway and at a gate opposite the house', () => {
    for (const r of layoutBoundaries(row(100), centre).filter(onFront)) {
      const x0 = 20 * Number(r.key.slice(1));
      const [a, b] = [Math.min(...xs(r)), Math.max(...xs(r))];
      expect(a < x0 + 3 && b > x0 + 3).toBe(false); // the driveway's gap, 1.9 m either side of x0 + 3
      expect(a < x0 + 10 && b > x0 + 10).toBe(false); // the gate, opposite the house's middle
    }
  });

  it('lets two neighbours each have a boundary on the line between them, each on its own side, and none along a wall', () => {
    const runs = layoutBoundaries(row(200), centre);
    const sideRuns = runs.filter(r => xs(r).every(x => x === xs(r)[0]) && xs(r)[0] % 20 === 0);
    const byLine = new Map<number, BoundaryRun[]>();
    for (const r of sideRuns) byLine.set(xs(r)[0], [...(byLine.get(xs(r)[0]) ?? []), r]);
    const both = [...byLine.values()].filter(rs => new Set(rs.map(r => r.key)).size === 2);
    expect(both.length).toBeGreaterThan(50);
    // the way each stands off the line along x: right of a line heading +z (south) is -x
    const towardsX = (r: BoundaryRun) => -Math.sign(r.p[3] - r.p[1]) * r.inward;
    for (const rs of both) expect(new Set(rs.map(towardsX)).size).toBe(2); // back to back, each on its own side
    // each house against its plot's west side, from z 10 to 20: nothing on that side of the line beside the wall, but
    // the rest of the line keeps its boundary, in front of the house and behind it, and its neighbour still can
    const againstWalls = layoutBoundaries(row(200, 0), centre);
    const ownWest = againstWalls.filter(r => xs(r).every(x => x === 20 * Number(r.key.slice(1))));
    for (const r of ownWest) expect(zs(r).every(z => z < 10 - 0.1 || z > 20 + 0.1)).toBe(true);
    expect(ownWest.some(r => zs(r).every(z => z > 20))).toBe(true);
    expect(ownWest.some(r => zs(r).every(z => z < 10))).toBe(true);
    // the plot to the west's own east side, on the same line
    expect(againstWalls.some(r => xs(r).every(x => x === 20 * (Number(r.key.slice(1)) + 1)))).toBe(true);
  });

  it('keeps clear of a garage on the line between two plots, as of a house, and keeps the rest of the line', () => {
    // a 4 m × 6 m garage across the line x = 20 between the first two plots, from z 25 to 31
    const garage = [18, 25, 22, 25, 22, 31, 18, 31];
    const runs = layoutBoundaries(row(40), centre, { buildings: [{ ...polygonBounds(garage), p: garage }] });
    const onLine = runs.filter(r => xs(r).every(x => x === 20));
    for (const r of onLine) expect(zs(r).every(z => z < 25 - 0.15 || z > 31 + 0.15)).toBe(true);
    // in front of the garage and behind it
    expect(onLine.some(r => zs(r).every(z => z < 25))).toBe(true);
    expect(onLine.some(r => zs(r).every(z => z > 31))).toBe(true);
  });

  it('leaves a gap where a path crosses a boundary, and keeps out of a carriageway', () => {
    // a footpath, 1.5 m wide, crossing every plot's front and back edge at x = 20 i + 15
    const paths = Array.from({ length: 40 }, (_, i) => ({
      p: [
        [20 * i + 15, 0],
        [20 * i + 15, 50],
      ] as const,
      c: RoadClass.PATH,
    }));
    const runs = layoutBoundaries(row(40), centre, { roads: paths });
    const fronts = runs.filter(onFront);
    expect(fronts.length).toBeGreaterThan(0);
    // no piece of boundary reaches within the path's half width and the clearance of its line
    const pathX = (x: number) => 20 * Math.round((x - 15) / 20) + 15;
    for (const r of runs)
      for (let k = 2; k < r.p.length; k += 2) {
        const [x0, x1] = [Math.min(r.p[k - 2], r.p[k]), Math.max(r.p[k - 2], r.p[k])];
        for (const px of [pathX(x0), pathX(x1)]) expect(x1 < px - 0.95 || x0 > px + 0.95).toBe(true);
      }
    // a street whose carriageway reaches over the plots' front edge at z = 5: nothing on that edge
    const street = {
      p: [
        [-10, 3.5],
        [900, 3.5],
      ] as const,
      c: RoadClass.STREET,
    };
    expect(layoutBoundaries(row(40), centre, { roads: [street] }).some(onFront)).toBe(false);
    // a sidewalk mapped on its own along the fronts is no reason to cut: plots reach over it
    const fronts40 = layoutBoundaries(row(40), centre).filter(onFront).length;
    const sidewalk = {
      p: [
        [-10, 4.4],
        [900, 4.4],
      ] as const,
      c: RoadClass.PATH,
      use: RoadUse.SIDEWALK,
    };
    expect(layoutBoundaries(row(40), centre, { roads: [sidewalk] }).filter(onFront).length).toBe(fronts40);
  });

  it("leaves a gap wherever a driveway crosses a boundary: a neighbour's, its own side, or a mapped one's", () => {
    // the second plot's driveway turned to come in across the line x = 20 from the first plot, at z 30
    const plots = row(40).map((p, i) => (i === 1 ? { ...p, driveway: { ...p.driveway!, p: [12, 30, 26, 30] } } : p));
    const onLine = layoutBoundaries(plots, centre).filter(r => xs(r).every(x => x === 20));
    for (const r of onLine) expect(zs(r).every(z => Math.abs(z - 30) >= 1.9 - 1e-9)).toBe(true); // width and spare
    expect(onLine.some(r => zs(r).every(z => z < 30))).toBe(true);
    // a driveway beside each house, 1.6 m from its plot's east side, runs along it without crossing: every plot's east
    // side keeps its whole boundary, from the front edge to the back
    const beside = row(40).map(p => ({
      ...p,
      driveway: { ...p.driveway!, p: [p.outline[2] - 1.6, 2.75, p.outline[2] - 1.6, 15] },
    }));
    const east = layoutBoundaries(beside, centre).filter(r =>
      xs(r).every(x => x === 20 * (Number(r.key.slice(1)) + 1)),
    );
    expect(east.length).toBeGreaterThan(0);
    // (at most a hedge's reach shorter at each corner, where a side of another kind yields to the front and back)
    for (const r of east) {
      expect(Math.min(...zs(r))).toBeLessThanOrEqual(5 + 1);
      expect(Math.max(...zs(r))).toBeGreaterThanOrEqual(40 - 1);
    }
    // a mapped driveway, across the line x = 40 at z 25
    const mapped = {
      p: [
        [35, 25],
        [45, 25],
      ] as const,
      c: RoadClass.SERVICE,
      use: RoadUse.DRIVEWAY,
    };
    const at40 = layoutBoundaries(row(40), centre, { roads: [mapped] }).filter(r => xs(r).every(x => x === 40));
    expect(at40.length).toBeGreaterThan(0);
    for (const r of at40) expect(zs(r).every(z => z < 25 - 2 || z > 25 + 2)).toBe(true);
  });

  it("moves a boundary off another plot's driveway that runs along it, and leaves out what stands on its own", () => {
    // a house behind the first plot, its driveway from the street up the line x = 20 between the first two plots and on
    // along its own plot's side, its centre 1 m inside: every boundary on that line stands on it, its own plot's too
    const back: Plot = {
      key: 'back',
      ri: 99,
      side: 1,
      outline: [0, 40, 20, 40, 20, 70, 0, 70],
      house: [5, 50, 15, 50, 15, 60, 5, 60],
      driveway: { p: [19, 2.75, 19, 55], widthM: 3.2, source: DrivewaySource.INFERRED },
    };
    const runs = layoutBoundaries([...row(3), back], centre);
    const onLine = runs.filter(r => xs(r).every(x => x === 20) && Math.min(...zs(r)) < 55);
    expect(onLine).toEqual([]);
    // the second plot's side stands again beside it instead, on its house's side, 0.3 m clear of its edge: from its
    // centre at x 19, 1.9 m east (the first plot rolls no boundaries at all)
    const moved = runs.filter(r => r.key === 'p1' && xs(r).every(x => Math.abs(x - 20.9) < 1e-6));
    expect(moved.length).toBeGreaterThan(0);
    expect(Math.max(...moved.flatMap(zs)) - Math.min(...moved.flatMap(zs))).toBeGreaterThan(30);
    // a driveway along it for only 6 m, by the street, leaves it out rather than moving a stub of it
    const short = layoutBoundaries(
      [...row(3), { ...back, driveway: { ...back.driveway!, p: [19, 2.75, 19, 11] } }],
      centre,
    );
    expect(short.some(r => r.key === 'p1' && xs(r).some(x => Math.abs(x - 20.9) < 1e-6))).toBe(false);
    expect(short.filter(r => xs(r).every(x => x === 20)).every(r => Math.min(...zs(r)) > 11)).toBe(true);
    // its own plot's side, on its own driveway, is left out rather than moved; past the driveway's end it stands again,
    // and the next line along, x = 40, which no driveway runs on, keeps its boundaries
    expect(runs.some(r => r.key === 'back' && xs(r).every(x => x === 20))).toBe(true);
    expect(runs.some(r => xs(r).every(x => x === 40))).toBe(true);
    // a mapped driveway that crosses the line at a shallow angle, standing on it for over 10 m, leaves it out rather
    // than moving it into a slanting hedge across the second plot's yard
    const slanting = layoutBoundaries(row(3), centre, {
      roads: [
        {
          p: [
            [15, 0],
            [25, 45],
          ],
          c: RoadClass.SERVICE,
          use: RoadUse.DRIVEWAY,
          widthM: 5,
        },
      ],
    });
    expect(slanting.filter(r => new Set(xs(r)).size > 1 && new Set(zs(r)).size > 1)).toEqual([]);
  });

  it('moves a boundary off a narrow track as off a driveway, by its own width', () => {
    // a gravel track 2.2 m wide up the line x = 20 to the house behind: the second plot's side stands again 0.3 m clear
    // of its edge, at 19.5 + 1.1 + 0.3
    const back: Plot = {
      key: 'back',
      ri: 99,
      side: 1,
      outline: [0, 40, 20, 40, 20, 70, 0, 70],
      house: [5, 50, 15, 50, 15, 60, 5, 60],
      driveway: { p: [19.5, 2.75, 19.5, 55], widthM: 2.2, source: DrivewaySource.INFERRED, isTrack: true },
    };
    const runs = layoutBoundaries([...row(3), back], centre);
    expect(runs.filter(r => xs(r).every(x => x === 20) && Math.min(...zs(r)) < 55)).toEqual([]);
    expect(runs.some(r => r.key === 'p1' && xs(r).every(x => Math.abs(x - 20.9) < 1e-6))).toBe(true);
  });

  it('leaves its own boundary out along an industrial chain-link fence, and only a narrow gap where one meets it', () => {
    // a chain-link along z = 41, 1 m behind the plots' back edges: those go; the sides, meeting it, run to their corners
    const behind = layoutBoundaries(row(40), centre, { fences: [{ p: [-10, 41, 900, 41] }] });
    expect(behind.some(onFront)).toBe(true);
    expect(behind.some(r => zs(r).every(z => z === 40))).toBe(false);
    expect(behind.some(r => xs(r).every(x => x % 20 === 0) && Math.max(...zs(r)) === 40)).toBe(true);
    // a chain-link across the plots' front edges at x = 10 + 20 i: a gap there, not 2 m either side
    const across = Array.from({ length: 40 }, (_, i) => ({ p: [20 * i + 10, -5, 20 * i + 10, 50] }));
    const fronts = layoutBoundaries(row(40), centre, { fences: across }).filter(onFront);
    const fenceX = (x: number) => 20 * Math.round((x - 10) / 20) + 10;
    for (const r of fronts)
      for (let k = 2; k < r.p.length; k += 2) {
        const [x0, x1] = [Math.min(r.p[k - 2], r.p[k]), Math.max(r.p[k - 2], r.p[k])];
        for (const fx of [fenceX(x0), fenceX(x1)]) expect(x1 < fx - 0.3 || x0 > fx + 0.3).toBe(true);
      }
    expect(fronts.some(r => xs(r).some(x => Math.abs((x % 20) - 10) < 1))).toBe(true);
  });

  it('stands each boundary on the side of the line its plot is on', () => {
    for (const r of layoutBoundaries(row(100), centre)) {
      // the plots lie south of their front edges and between their sides; every line's plot side faces its house
      const x0 = 20 * Number(r.key.slice(1));
      const [dx, dz] = [r.p[2] - r.p[0], r.p[3] - r.p[1]];
      const cross = dx * (15 - r.p[1]) - dz * (x0 + 10 - r.p[0]);
      expect(Math.sign(cross)).toBe(r.inward);
    }
  });

  it('makes a hedge half as thick where a mailbox stands at it, for a metre', () => {
    // a mailbox on each plot's front line, 6 m into the plot, 0.15 m inside the line
    const plots = row(100);
    const mailboxes = plots.map((_, i) => ({ x: 20 * i + 6, z: 5.15 }));
    const runs = layoutBoundaries(plots, centre, { mailboxes }).filter(
      r => onFront(r) && r.kind === BoundaryKind.HEDGE,
    );
    expect(runs.length).toBeGreaterThan(5);
    for (const r of runs) {
      const x0 = 20 * Number(r.key.slice(1));
      const [a, b] = [Math.min(...xs(r)), Math.max(...xs(r))];
      const atMailbox = a < x0 + 6 && b > x0 + 6;
      if (r.slim) {
        expect(a).toBeCloseTo(x0 + 5.5, 6);
        expect(b).toBeCloseTo(x0 + 6.5, 6);
      } else expect(atMailbox).toBe(false);
    }
    expect(runs.some(r => r.slim)).toBe(true);
    // without mailboxes, nothing is slim
    expect(layoutBoundaries(plots, centre).some(r => r.slim)).toBe(false);
  });

  it('makes a stone wall half as thick where a mailbox stands at it', () => {
    const plots = row(100);
    const mailboxes = plots.map((_, i) => ({ x: 20 * i + 6, z: 5.15 }));
    const walls = layoutBoundaries(plots, centre, { mailboxes }).filter(
      r => r.kind === BoundaryKind.WALL && (onFront(r) || r.slim),
    );
    expect(walls.some(r => r.slim)).toBe(true);
    for (const r of walls.filter(r => r.slim)) {
      const x0 = 20 * Number(r.key.slice(1));
      expect(Math.min(...xs(r))).toBeCloseTo(x0 + 5.5, 6);
      expect(Math.max(...xs(r))).toBeCloseTo(x0 + 6.5, 6);
    }
  });

  it('leaves a gap in a picket or board fence where a mailbox stands at it', () => {
    const plots = row(100);
    const mailboxes = plots.map((_, i) => ({ x: 20 * i + 6, z: 5.15 }));
    const fences = layoutBoundaries(plots, centre, { mailboxes }).filter(
      r => onFront(r) && (r.kind === BoundaryKind.PICKET || r.kind === BoundaryKind.BOARD),
    );
    expect(fences.length).toBeGreaterThan(5);
    for (const r of fences) {
      const x0 = 20 * Number(r.key.slice(1));
      expect(r.slim).toBeUndefined();
      expect(Math.min(...xs(r)) < x0 + 6.5 && Math.max(...xs(r)) > x0 + 5.5).toBe(false);
    }
  });

  it('cuts back a boundary where one of another kind overlaps it, as a side fence starting inside the front hedge', () => {
    const runs = layoutBoundaries(row(200), centre);
    // each run's body, the band it stands on into its plot, as drawn: a hedge 0.7 m, a wall 0.5 m, a fence 0.1 m
    const width = {
      [BoundaryKind.HEDGE]: 0.7,
      [BoundaryKind.PICKET]: 0.09,
      [BoundaryKind.BOARD]: 0.1,
      [BoundaryKind.WALL]: 0.5,
    };
    const body = (r: BoundaryRun) => {
      const [ax, az, bx, bz] = [r.p[0], r.p[1], r.p.at(-2)!, r.p.at(-1)!];
      const l = Math.hypot(bx - ax, bz - az);
      const w = width[r.kind as keyof typeof width] * r.inward;
      const [nx, nz] = [(-(bz - az) / l) * w, ((bx - ax) / l) * w];
      return [ax, az, bx, bz, bx + nx, bz + nz, ax + nx, az + nz];
    };
    let overlaps = 0;
    for (const a of runs)
      for (const b of runs) {
        if (a === b || a.kind === b.kind || a.key !== b.key) continue;
        const [qa, qb] = [body(a), body(b)];
        // the middle of a's body, 0.1 m in from each end, inside b's
        const l = Math.hypot(qa[2] - qa[0], qa[3] - qa[1]);
        for (const t of [0.1 / l, 1 - 0.1 / l]) {
          const [x, z] = [
            qa[0] + (qa[2] - qa[0]) * t + (qa[6] - qa[0]) / 2,
            qa[1] + (qa[3] - qa[1]) * t + (qa[7] - qa[1]) / 2,
          ];
          if (pointInPolygon(qb, x, z)) overlaps++;
        }
      }
    expect(overlaps).toBe(0);
  });

  it('between two overlapping plots of different kinds on their shared side, cuts back the greater key only', () => {
    // every second plot moved 0.25 m west, so its west side's body overlaps its neighbour's east side's
    const west = (v: number, k: number) => (k % 2 ? v : v - 0.25);
    const plots = row(200).map((p, i) =>
      i % 2
        ? {
            ...p,
            outline: p.outline.map(west),
            house: p.house.map(west),
            driveway: { ...p.driveway!, p: p.driveway!.p.map(west) },
          }
        : p,
    );
    const runs = layoutBoundaries(plots, centre);
    // each edge's kind, from the plots unmoved, as the one that yields can be cut away whole
    const unmoved = layoutBoundaries(row(200), centre);
    const kindOn = (key: string, x: number) => unmoved.find(r => r.key === key && xs(r).every(v => v === x))?.kind;
    const fence = (k: BoundaryKind) => k === BoundaryKind.PICKET || k === BoundaryKind.BOARD;
    const on = (key: string, x: number) => runs.filter(r => r.key === key && xs(r).every(v => v === x));
    const lengthOn = (key: string, x: number) =>
      on(key, x).reduce((sum, r) => sum + Math.max(...zs(r)) - Math.min(...zs(r)), 0);
    let pairs = 0;
    for (let i = 0; i < plots.length; i += 2) {
      const a = { key: `p${i}`, x: 20 * i + 20 }; // its east side
      const b = { key: `p${i + 1}`, x: 20 * (i + 1) - 0.25 }; // its west side, 0.25 m inside a's
      const [ka, kb] = [kindOn(a.key, a.x), kindOn(b.key, b.x + 0.25)];
      // two fences, 0.1 m thick, don't reach each other
      if (ka === undefined || kb === undefined || ka === kb || (fence(ka) && fence(kb))) continue;
      // keys compare as strings: p99 is greater than p100
      const [yields, keeps] = b.key > a.key ? [b, a] : [a, b];
      expect(lengthOn(yields.key, yields.x)).toBeLessThan(3);
      expect(lengthOn(keeps.key, keeps.x)).toBeGreaterThan(30); // less at most a hedge's reach at each corner
      pairs++;
    }
    expect(pairs).toBeGreaterThan(5);
  });

  it('is the same whatever order the plots come in', () => {
    const plots = row(60);
    const key = (runs: BoundaryRun[]) => runs.map(r => JSON.stringify(r)).sort();
    expect(key(layoutBoundaries([...plots].reverse(), centre))).toEqual(key(layoutBoundaries(plots, centre)));
  });
});

describe('industrialFences', () => {
  // an industrial area 100 m square, x and z from 0 to 100, with a road across its west edge at x = 0 and a road in
  // through its south edge at x = 50, a building on its north edge, and a fenced yard in its north-east corner
  const area = { k: LandUse.INDUSTRIAL, p: square(0, 0, 100) };
  const roads: Road[] = [
    { c: RoadClass.STREET, n: 'Industrivägen', p: [0, -50, 0, 150], i: 1 },
    { c: RoadClass.SERVICE, n: '', p: [50, 150, 50, 60], i: 2 },
  ];
  const workshop = { p: [30, -5, 45, -5, 45, 10, 30, 10], h: 5, k: BuildingKind.OTHER };
  const data = makeWorld({ bounds: centred(1000), l: [area], r: roads, b: [workshop] });
  const fences = industrialFences({
    data,
    roads: new RoadNetwork(data, new Heightfield(data)),
    buildings: new BuildingIndex(data),
    keepOut: [square(90, -10, 20)],
  });
  const points = fences.flatMap(r => Array.from({ length: r.p.length / 2 }, (_, i) => [r.p[2 * i], r.p[2 * i + 1]]));

  it('fences the edge with a tall mesh fence, on the area side, leaving gaps at roads, buildings and yards', () => {
    expect(fences.length).toBeGreaterThan(0);
    for (const r of fences) expect(r).toMatchObject({ kind: BoundaryKind.MESH, heightM: 2.5 });
    expect(points.some(([x, z]) => z === 100 && x > 10 && x < 40)).toBe(true); // the south edge runs
    // along Industrivägen on the west edge, the fence stands back from it, inside the area: 4 m clears its 2.75 m half
    // width and 1 m
    expect(points.every(([x]) => x > 2.75 + 1)).toBe(true);
    expect(points.some(([x, z]) => x === 4 && z > 20 && z < 80)).toBe(true);
    expect(points.some(([x, z]) => z === 100 && Math.abs(x - 50) < 1.75 + 1)).toBe(false); // a gap at the entrance
    expect(points.some(([x, z]) => z === 0 && x > 30.5 && x < 44.5)).toBe(false); // none along the workshop
    // none within 15 m of the yard's box: a piece is kept when its middle is outside, so its end can be 1.25 m in
    expect(points.some(([x, z]) => x > 76.25 && z < 23.75)).toBe(false);
    // the fence stands inside the area: right of each run, towards the middle at (50, 50)
    for (const r of fences) {
      const [ax, az, bx, bz] = r.p;
      const cross = (bx - ax) * (50 - az) - (bz - az) * (50 - ax);
      expect(Math.sign(cross)).toBe(r.inward);
    }
  });

  it("leaves a gap where a plot's driveway crosses the edge, as at an entrance", () => {
    // a generated driveway into the area across its south edge at x = 20, 3.2 m wide
    const withDrive = industrialFences({
      data,
      roads: new RoadNetwork(data, new Heightfield(data)),
      buildings: new BuildingIndex(data),
      keepOut: [square(90, -10, 20)],
      driveways: [{ p: [20, 110, 20, 90], widthM: 3.2 }],
    });
    const at = withDrive.flatMap(r => Array.from({ length: r.p.length / 2 }, (_, i) => [r.p[2 * i], r.p[2 * i + 1]]));
    expect(points.some(([x, z]) => z === 100 && Math.abs(x - 20) < 1.6)).toBe(true); // without it, the fence runs on
    expect(at.some(([x, z]) => z === 100 && Math.abs(x - 20) < 1.6 + 0.3)).toBe(false);
    expect(at.some(([x, z]) => Math.abs(x - 20) < 1.6 + 0.3 && z > 90 && z < 100)).toBe(false); // a gap, not a step back
  });
});

describe('drivewaySurface', () => {
  it('lays more driveways with asphalt in the centre than on the outskirts, the same for the same plot', () => {
    const plots = row(400);
    const asphalt = (profile: 'centre' | 'outskirts') =>
      plots.filter(p => drivewaySurface(p, profile) === Surface.ASPHALT).length / plots.length;
    expect(asphalt('centre')).toBeGreaterThan(0.5);
    expect(asphalt('outskirts')).toBeLessThan(0.25);
    expect(drivewaySurface(plots[7], 'centre')).toBe(drivewaySurface(plots[7], 'centre'));
    // a track is always gravel, wherever it is
    const track = { ...plots[0], driveway: { ...plots[0].driveway!, isTrack: true as const } };
    expect(drivewaySurface(track, 'centre')).toBe(Surface.GRAVEL);
  });
});

describe('BoundaryIndex', () => {
  // a hedge along z = 0 from x 0 to 20, its plot to the south (+z), and a picket fence along x = 30, from z -10 to 10,
  // its plot to the east
  const index = new BoundaryIndex([
    { kind: BoundaryKind.HEDGE, p: [0, 0, 10, 0, 20, 0], inward: 1 },
    { kind: BoundaryKind.PICKET, p: [30, -10, 30, 10], inward: -1 },
  ]);

  it('tells which kinds a circle touches, as bits, out to how thick each is', () => {
    expect(index.touching(15, 1, 0.5)).toBe(1 << BoundaryKind.HEDGE); // 1 m off a hedge 0.75 m thick
    expect(index.touching(15, 1.5, 0.5)).toBe(0);
    expect(index.touching(30.5, 0, 0.5)).toBe(1 << BoundaryKind.PICKET);
    expect(index.touching(30.7, 0, 0.5)).toBe(0); // a fence is thin
    expect(index.touching(25, 0, 6)).toBe((1 << BoundaryKind.HEDGE) | (1 << BoundaryKind.PICKET));
  });

  it("counts a boundary only on its plot's side of its line", () => {
    expect(index.touching(15, -0.3, 0.5)).toBe(1 << BoundaryKind.HEDGE); // reaching over the line
    expect(index.touching(15, -0.6, 0.5)).toBe(0); // 0.6 m out on the street side: the hedge grows the other way
    expect(index.touching(29.45, 0, 0.5)).toBe(0); // 0.55 m out: it touched before, when either side counted
  });

  it('counts a slim hedge, at a mailbox, only where it is drawn: the inner half of a full one', () => {
    const slim = new BoundaryIndex([{ kind: BoundaryKind.HEDGE, p: [0, 0, 20, 0], inward: 1, slim: true }]);
    expect(index.touching(15, -0.3, 0.5)).toBe(1 << BoundaryKind.HEDGE); // a full one reaches out to the line
    expect(slim.touching(15, -0.3, 0.5)).toBe(0); // a slim one starts 0.375 m in from it
    expect(slim.touching(15, 0, 0.5)).toBe(1 << BoundaryKind.HEDGE);
    expect(slim.touching(15, 1.2, 0.5)).toBe(1 << BoundaryKind.HEDGE); // its inner face is a full one's, 0.75 m in
    expect(slim.touching(15, 1.3, 0.5)).toBe(0);
  });

  it('stops counting a fence panel where it stood once knocked off, and only that panel', () => {
    // a picket fence along x = 30, its plot to the east, and a neighbour's back to back on the same line, to the west
    const fences = new BoundaryIndex([
      { kind: BoundaryKind.PICKET, p: [30, -10, 30, 10], inward: -1 },
      { kind: BoundaryKind.BOARD, p: [30, -10, 30, 10], inward: 1 },
    ]);
    const picket = 1 << BoundaryKind.PICKET;
    // a 2.4 m panel from z -1.2 to 1.2, its middle 0.05 m into its plot; its length along z: a turn of -90°
    fences.knockOff(7, { x: 30.05, z: 0, rotationY: -Math.PI / 2, lengthM: 2.4 });
    expect(fences.touching(30.3, 0, 0.3) & picket).toBe(0); // where the panel stood
    expect(fences.touching(30.3, 4, 0.3) & picket).toBe(picket); // the fence further along still stands
    expect(fences.touching(29.7, 0, 0.3)).toBe(1 << BoundaryKind.BOARD); // and so does the neighbour's
    fences.putBack(7);
    expect(fences.touching(30.3, 0, 0.3) & picket).toBe(picket);
  });

  it('finds nothing past the ends of a run', () => {
    expect(index.touching(22, 0, 0.5)).toBe(0);
  });
});
