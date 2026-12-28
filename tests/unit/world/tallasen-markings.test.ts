import { describe, expect, it } from 'vitest';
import type { WorldData } from '#world/data';
import { LandUse } from '#world/data';
import { groundStripMesh } from '#world/mesh/tallasen-ground';
import { pointInPolygon } from '#world/polygon';
import { makeRnd } from '#world/random';
import { B_PLAN, BOULES, C_PLAN, FOOTBALL_PITCHES, type PitchFrame, pitchPoint, TENNIS_COURT } from '#world/tallasen';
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
import raw from '../../../data/vrigstad.json';

const world = raw as unknown as WorldData;
/** a pitch at the origin, square to the axes, so its lines are in metres from its middle */
const straight: PitchFrame = { x: 0, z: 0, angle: 0, widthM: 66, lengthM: 105 };
const points = ({ p }: GroundStrip) => p.flatMap((x, i) => (i % 2 ? [] : [[x, p[i + 1]]]));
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

  it("has its football pitches, tennis court and boules court inside OpenStreetMap's outlines", () => {
    for (const f of [...FOOTBALL_PITCHES, TENNIS_COURT, BOULES]) {
      const outline = mapped.find(l => pointInPolygon(l.p, f.x, f.z));
      expect(outline).toBeDefined();
      // the boules court's outline isn't quite square: half a metre in
      const inset = f === BOULES ? 0.5 : 0;
      for (const { x, z } of corners({ ...f, widthM: f.widthM - 2 * inset, lengthM: f.lengthM - 2 * inset }))
        expect(pointInPolygon((outline as { p: number[] }).p, x, z)).toBe(true);
    }
  });

  it('has no wood growing on what is laid there', () => {
    const woods = world.l.filter(
        l =>
          l.k === LandUse.FOREST &&
          l.p.some((x, i) => i % 2 === 0 && x > 400 && x < 700 && l.p[i + 1] > 100 && l.p[i + 1] < 420),
      ),
      spots = treeSpots({ ...world, l: woods }, makeRnd(1), { squareMetresPerTry: 10, minScale: 1, scaleSpread: 0 });
    expect(spots.length).toBeGreaterThan(300);
    for (const strip of TALLASEN_GROUND) {
      const [ax, az, bx, bz] = strip.p,
        len = Math.hypot(bx - ax, bz - az),
        [tx, tz] = [(bx - ax) / len, (bz - az) / len];
      for (let i = 0; i < spots.length; i += 3) {
        const dx = spots[i] - ax,
          dz = spots[i + 1] - az,
          along = dx * tx + dz * tz,
          on = along > 0 && along < len && Math.abs(dx * tz - dz * tx) < strip.widthM / 2;
        expect(on, `a tree at ${spots[i]}, ${spots[i + 1]} on the ${strip.cover}`).toBe(false);
      }
    }
  });
});

describe('groundStripMesh', () => {
  it('faces up, lies on the slope and squares off its corners', () => {
    const slope = (x: number, z: number) => 0.03 * x - 0.02 * z,
      mesh = groundStripMesh(footballLines(B_PLAN, ELEVEN_A_SIDE), slope, { liftM: 0.05, order: 1 }),
      at = mesh.geometry.getAttribute('position'),
      up = mesh.geometry.getAttribute('normal');
    for (let i = 0; i < at.count; i++) {
      expect(at.getY(i)).toBeCloseTo(slope(at.getX(i), at.getZ(i)) + 0.05, 3);
      expect(up.getY(i)).toBeGreaterThan(0.9);
    }
    // the first line is the pitch's edge: its outer side reaches the corners exactly
    const [corner] = corners(B_PLAN);
    let nearest = Infinity;
    for (let i = 0; i < at.count; i++)
      nearest = Math.min(nearest, Math.hypot(at.getX(i) - corner.x, at.getZ(i) - corner.z));
    expect(nearest).toBeLessThan(0.01);
  });
});
