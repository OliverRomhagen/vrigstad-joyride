import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import type { WorldData } from '#world/data';
import { LandUse } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { withLandmarks } from '#world/landmarks';
import { groundStripMesh } from '#world/mesh/tallasen-ground';
import { pointInPolygon, segmentDistance } from '#world/polygon';
import { makeRnd } from '#world/random';
import { RoadNetwork } from '#world/roads';
import {
  A_PLAN,
  A_RAIL,
  B_PLAN,
  BOULES,
  C_PLAN,
  FOOTBALL_PITCHES,
  type PitchFrame,
  pitchPoint,
  TENNIS_COURT,
} from '#world/tallasen';
import {
  ELEVEN_A_SIDE,
  footballLines,
  GroundCover,
  type GroundStrip,
  LINE_M,
  SEVEN_A_SIDE,
  TALLASEN_GROUND,
  tennisLines,
} from '#world/tallasen-markings';
import { treeSpots } from '#world/trees';
import { placeVegetation, VegetationKind } from '#world/vegetation';
import { Water } from '#world/water';
import raw from '../../../data/vrigstad.json';

const world = raw as unknown as WorldData;
/** a pitch at the origin, square to the axes, so its lines are in metres from its middle */
const straight: PitchFrame = { x: 0, z: 0, angle: 0, widthM: 66, lengthM: 105 };
const points = ({ p }: GroundStrip) => p.flatMap((x, i) => (i % 2 ? [] : [[x, p[i + 1]]]));
/** whether (x, z) is on a strip, `insetM` in from its sides */
const covers = ({ p, widthM }: GroundStrip, x: number, z: number, insetM = 0) =>
  Array.from({ length: p.length / 2 - 1 }, (_, i) => p.slice(2 * i, 2 * i + 4)).some(([ax, az, bx, bz]) => {
    const len = Math.hypot(bx - ax, bz - az),
      along = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / len,
      off = Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / len;
    return along > 0 && along < len && off < widthM / 2 - insetM;
  });
const corners = (f: PitchFrame) =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([u, v]) => pitchPoint(f, (u * f.widthM) / 2, (v * f.lengthM) / 2));

describe('the lines of a football pitch', () => {
  const lines = footballLines(straight, ELEVEN_A_SIDE);

  it('stay inside it, width and all, on every size of pitch', () => {
    for (const [f, size] of [
      [straight, ELEVEN_A_SIDE],
      [{ ...C_PLAN, x: 0, z: 0, angle: 0 }, SEVEN_A_SIDE],
    ] as const)
      for (const line of footballLines(f, size))
        for (const [x, z] of points(line)) {
          expect(Math.abs(x) + LINE_M / 2).toBeLessThan(f.widthM / 2 + 1e-6);
          expect(Math.abs(z) + LINE_M / 2).toBeLessThan(f.lengthM / 2 + 1e-6);
        }
  });

  it('have the penalty spots 11 m from the goal lines, and the arcs only outside the penalty areas', () => {
    const goalLine = 52.5 - LINE_M / 2,
      spots = lines.filter(l => l.widthM > LINE_M).map(l => l.p[1]);
    expect(spots.sort((a, b) => a - b)).toEqual([-(goalLine - 11), 0, goalLine - 11]);
    const arcs = lines.filter(l => !l.closed && l.p.length > 8 && Math.abs(l.p[0]) < 30);
    expect(arcs).toHaveLength(2);
    for (const a of arcs)
      for (const [x, z] of points(a)) {
        expect(Math.abs(z)).toBeLessThan(goalLine - 16.5 + 1e-6);
        expect(Math.hypot(x, goalLine - 11 - Math.abs(z))).toBeCloseTo(9.15);
      }
  });

  it('have the quarter circles at the corners on the pitch', () => {
    const quarters = lines.filter(l => !l.closed && l.p.length > 8 && Math.abs(l.p[0]) > 30);
    expect(quarters).toHaveLength(4);
  });
});

it('lays one clay tennis court, its lines on it, and no other court', () => {
  const c = TENNIS_COURT,
    outer = corners({ ...c, widthM: c.widthM + 0.01, lengthM: c.lengthM + 0.01 }).flatMap(({ x, z }) => [x, z]);
  for (const l of tennisLines(c)) for (const [x, z] of points(l)) expect(pointInPolygon(outer, x, z)).toBe(true);
  const clay = TALLASEN_GROUND.filter(s => s.cover === GroundCover.CLAY);
  expect(clay).toHaveLength(1);
  expect(clay[0].widthM).toBe(c.widthM);
  for (const [x, z] of points(clay[0])) expect(pointInPolygon(outer, x, z)).toBe(true);
});

describe('Tallåsen on the map', () => {
  const mapped = world.l.filter(l => l.k === LandUse.PITCH);

  it("has its football pitches, tennis court and boules court on OpenStreetMap's outlines, as far off as those lie", () => {
    // measured off the orthophoto, which puts the corners up to 3.7 m outside the map's outlines (the tennis court's)
    for (const f of [...FOOTBALL_PITCHES, TENNIS_COURT, BOULES]) {
      const outline = mapped.find(l => pointInPolygon(l.p, f.x, f.z))?.p;
      expect(outline).toBeDefined();
      const p = outline as number[];
      for (const { x, z } of corners(f)) {
        const off = pointInPolygon(p, x, z)
          ? 0
          : Math.min(
              ...p.flatMap((_, i) =>
                i % 2 ? [] : [segmentDistance(x, z, p[i], p[i + 1], p[(i + 2) % p.length], p[(i + 3) % p.length])],
              ),
            );
        expect(off).toBeLessThan(4);
      }
    }
  });

  it('grows no town tree on what is laid there', () => {
    const data = withLandmarks(world),
      heightfield = new Heightfield(data),
      roads = new RoadNetwork(data, heightfield),
      { placements } = placeVegetation({
        data,
        roads,
        buildings: new BuildingIndex(data),
        heightfield,
        water: new Water(data, roads),
        trees: [],
      });
    const on = placements.filter(
      p => p.kind === VegetationKind.TREE && TALLASEN_GROUND.some(strip => covers(strip, p.x, p.z)),
    );
    expect(on.map(p => p.id)).toEqual([]);
  });

  it('has no wood growing on what is laid there', () => {
    const woods = world.l.filter(
        l =>
          l.k === LandUse.FOREST &&
          l.p.some((x, i) => i % 2 === 0 && x > 400 && x < 700 && l.p[i + 1] > 100 && l.p[i + 1] < 420),
      ),
      spots = treeSpots({ ...world, l: woods }, makeRnd(1), { squareMetresPerTry: 10, minScale: 1, scaleSpread: 0 });
    expect(spots.length).toBeGreaterThan(300);
    for (let i = 0; i < spots.length; i += 3) {
      const under = TALLASEN_GROUND.find(strip => covers(strip, spots[i], spots[i + 1]));
      expect(under?.cover, `a tree at ${spots[i]}, ${spots[i + 1]}`).toBeUndefined();
    }
  });

  it('has asphalt up to the rail and along the clubhouse, under neither it, the cabin nor the pitches', () => {
    const asphalt = TALLASEN_GROUND.filter(s => s.cover === GroundCover.ASPHALT),
      isLaid = (x: number, z: number) => asphalt.some(s => covers(s, x, z, 0.01));
    for (let v = -76; v < 20; v += 2) {
      const path = pitchPoint(A_PLAN, -A_RAIL.u - 0.8, v), // where the benches stand
        grass = pitchPoint(A_PLAN, -A_RAIL.u + 0.1, v);
      expect(isLaid(path.x, path.z)).toBe(true);
      expect(isLaid(grass.x, grass.z)).toBe(false);
    }
    // the map's outlines of the clubhouse's two parts and the cabin
    for (const [x, z] of [
      [435.9, 229],
      [437.7, 214.7],
      [421.9, 230.2],
    ]) {
      const p = world.b.find(b => pointInPolygon(b.p, x, z))!.p;
      for (let i = 0; i < p.length; i += 2)
        for (let t = 0; t < 1; t += 0.1) {
          const j = (i + 2) % p.length;
          expect(isLaid(p[i] + t * (p[j] - p[i]), p[i + 1] + t * (p[j + 1] - p[i + 1]))).toBe(false);
        }
    }
    for (const { x, z } of corners(C_PLAN)) expect(isLaid(x, z)).toBe(false);
  });
});

describe('groundStripMesh', () => {
  it('shades like the ground, lies on the slope and squares off its corners', () => {
    const slope = (x: number, z: number) => 0.03 * x - 0.02 * z,
      // the ground's own up vector, bent a little by place so a normal worked out from the strip's triangles can't match it
      normalAt = <T extends { x: number; y: number; z: number }>(x: number, _z: number, out: T) => {
        const nx = -0.03 + 0.001 * Math.sin(x),
          nz = 0.02,
          len = Math.hypot(nx, 1, nz);
        out.x = nx / len;
        out.y = 1 / len;
        out.z = nz / len;
        return out;
      },
      mesh = groundStripMesh(
        footballLines(B_PLAN, ELEVEN_A_SIDE),
        { heightAt: slope, normalAt },
        { liftM: 0.05, order: 1 },
      ),
      at = mesh.geometry.getAttribute('position'),
      up = mesh.geometry.getAttribute('normal');
    for (let i = 0; i < at.count; i++) {
      expect(at.getY(i)).toBeCloseTo(slope(at.getX(i), at.getZ(i)) + 0.05, 3);
      const ground = normalAt(at.getX(i), at.getZ(i), { x: 0, y: 0, z: 0 });
      expect(up.getX(i)).toBeCloseTo(ground.x, 5);
      expect(up.getY(i)).toBeCloseTo(ground.y, 5);
      expect(up.getZ(i)).toBeCloseTo(ground.z, 5);
    }
    // the first line is the pitch's edge: its outer side reaches the corners exactly
    const [corner] = corners(B_PLAN);
    let nearest = Infinity;
    for (let i = 0; i < at.count; i++)
      nearest = Math.min(nearest, Math.hypot(at.getX(i) - corner.x, at.getZ(i) - corner.z));
    expect(nearest).toBeLessThan(0.01);
  });
});
