import { describe, expect, it } from 'vitest';
import { churchyardSolids, layoutGraves } from '#world/churchyard';
import { ROAD_WIDTH_M, RoadClass, type WorldData } from '#world/data';
import {
  CHURCH,
  LANDMARKS,
  landmarkRoofAt,
  landmarkSolids,
  landmarksByBuilding,
  massRoofAt,
  RoofKind,
  withLandmarks,
} from '#world/landmarks';
import { withShopsCut } from '#world/petrol-stations';
import { pointInPolygon, segmentDistance } from '#world/polygon';
import raw from '../../../data/vrigstad.json';

const flat = { heightAt: () => 0 };
const world = withLandmarks(withShopsCut(raw as unknown as WorldData));

describe('massRoofAt', () => {
  const mass = { u0: 0, u1: 20, v0: 0, v1: 10, eaveM: 3 };
  it('rises to a ridge along the longer side of a gable roof, right out to its ends', () => {
    const m = { ...mass, roof: { kind: RoofKind.GABLE, riseM: 4 } };
    expect(massRoofAt(m, 0, 5)).toBeCloseTo(7);
    expect(massRoofAt(m, 10, 2.5)).toBeCloseTo(5);
    expect(massRoofAt(m, 10, 0)).toBeCloseTo(3);
  });
  it('rises from every side of a hip roof', () => {
    const m = { ...mass, roof: { kind: RoofKind.HIP, riseM: 4 } };
    expect(massRoofAt(m, 0, 5)).toBeCloseTo(3);
    expect(massRoofAt(m, 10, 5)).toBeCloseTo(7);
  });
});

describe('the landmarks on the map', () => {
  const byBuilding = landmarksByBuilding(world.b);

  it('each stand on buildings the map has', () => {
    expect(byBuilding.size).toBe(LANDMARKS.reduce((n, l) => n + l.at.length, 0));
  });

  it('cover their buildings: no wall you walk into without a house on it', () => {
    for (const [i, l] of byBuilding) {
      const { p } = world.b[i],
        c = Math.cos(l.angle),
        s = Math.sin(l.angle);
      for (let k = 0; k < p.length; k += 2) {
        const dx = p[k] - l.x,
          dz = p[k + 1] - l.z,
          u = dx * c + dz * s,
          v = dz * c - dx * s,
          gap = Math.min(
            ...Object.values(l.masses).map(m =>
              Math.hypot(Math.max(m.u0 - u, 0, u - m.u1), Math.max(m.v0 - v, 0, v - m.v1)),
            ),
          );
        expect(gap, `building ${i}, corner ${k / 2}`).toBeLessThan(0.75);
      }
    }
  });

  it('have a roof to stand on at every corner', () => {
    for (const [i, l] of byBuilding) {
      const at = landmarkRoofAt(l, flat),
        { p } = world.b[i];
      for (let k = 0; k < p.length; k += 2) expect(at({ x: p[k], z: p[k + 1] })).toBeGreaterThan(2);
    }
    const church = landmarkRoofAt(CHURCH, flat);
    expect(church({ x: -353, z: -19 })).toBeGreaterThan(30); // the spire over the tower
  });
});

describe('what stands beside the landmarks', () => {
  const graves = layoutGraves(),
    solids = [...landmarkSolids(), ...churchyardSolids(graves)];

  it('keeps off the roads', () => {
    for (const p of solids)
      for (let k = 0; k < p.length; k += 2)
        for (const r of world.r) {
          if (r.c === RoadClass.TRACK) continue;
          for (let i = 2; i < r.p.length; i += 2) {
            const d = segmentDistance(p[k], p[k + 1], r.p[i - 2], r.p[i - 1], r.p[i], r.p[i + 1]);
            expect(d, `${p[k].toFixed(1)}, ${p[k + 1].toFixed(1)} on ${r.n || r.c}`).toBeGreaterThan(
              ROAD_WIDTH_M[r.c] / 2,
            );
          }
        }
  });

  it('keeps out of the houses', () => {
    for (const p of solids)
      for (const b of world.b) expect(pointInPolygon(b.p, p[0], p[1]), `${p[0]}, ${p[1]}`).toBe(false);
  });

  it('puts the same few hundred gravestones in the churchyard every time', () => {
    expect(graves.length).toBeGreaterThan(200);
    expect(layoutGraves()).toEqual(graves);
  });
});
