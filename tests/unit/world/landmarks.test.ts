import { describe, expect, it } from 'vitest';
import { LampFault, newLamp } from '#game/street-lamps';
import { churchyardSolids, layoutGraves } from '#world/churchyard';
import { LandUse, ROAD_WIDTH_M, RoadClass, type WorldData } from '#world/data';
import { houseFronts } from '#world/furniture/houses';
import {
  CHURCH,
  FOUNDRY,
  GRILL_KIOSK,
  LANDMARKS,
  landmarkPoint,
  landmarkRoofAt,
  landmarkSolids,
  landmarkSteps,
  landmarksByBuilding,
  lanternLamps,
  massRoofAt,
  RoofKind,
  withLandmarks,
  withoutBareLandmarks,
} from '#world/landmarks';
import { withShopsCut } from '#world/petrol-stations';
import { pointInPolygon, segmentDistance } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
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

describe('landmarkSteps', () => {
  const stepAt = landmarkSteps(flat),
    under = (u: number, v: number) => {
      const p = landmarkPoint(CHURCH, u, v);
      return stepAt(p.x, p.z);
    };

  it("climb from the ground to the foot of the church's portal, and end there", () => {
    const front = -45.8 - 0.7; // the portal's, out from the tower
    expect(under(10.8, front - 0.4)).toBeCloseTo(0.35); // the top one
    expect(under(10.8, front - 1)).toBeCloseTo(0.175);
    expect(under(10.8, front - 1.2)).toBeNull(); // the ground in front
    expect(under(10.8, front + 0.2)).toBeNull(); // inside the portal
    expect(under(10.8 + 1.8, front - 0.4)).toBeNull(); // beside them
  });

  it('are at both side doors too', () => {
    expect(under(21.1 + 0.5 + 0.4, -21.8)).toBeCloseTo(0.2);
    expect(under(-0.5 - 0.4, -21.8)).toBeCloseTo(-0.2); // on flat ground this foot is under it
  });
});

describe('withoutBareLandmarks', () => {
  it('takes the garden from Torggrillen, and from no other house', () => {
    const fronts = houseFronts(world, new RoadNetwork(world, flat), () => true),
      grill = fronts.filter(f => pointInPolygon(f.outline as number[], GRILL_KIOSK.at[0].x, GRILL_KIOSK.at[0].z));
    expect(grill).toHaveLength(1); // it stands by a street, so it would get one
    expect(fronts.filter(f => !withoutBareLandmarks(fronts, world.b).includes(f))).toEqual(grill);
  });
});

describe('lanternLamps', () => {
  it("burn at each side of the church's portal, neither of them dead or flickering", () => {
    const lamps = lanternLamps();
    expect(new Set(lamps.map(l => l.id)).size).toBe(2);
    for (const { x, z } of lamps) expect(newLamp(x, z).fault).toBe(LampFault.NONE);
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

  it("lays the foundry's lawn, with its trees on it", () => {
    const lawns = world.l.slice(raw.l.length).filter(a => a.k === LandUse.PITCH),
      trees = world.t ?? [];
    const on = trees.filter((x, i) => i % 2 === 0 && lawns.some(a => pointInPolygon(a.p, x, trees[i + 1])));
    expect(lawns).toHaveLength(1);
    expect(on).toHaveLength(FOUNDRY.trees?.length ? FOUNDRY.trees.length / 2 : 0);
    expect(on.length).toBeGreaterThan(0);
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
