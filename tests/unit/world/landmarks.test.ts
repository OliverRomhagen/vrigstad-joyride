import { describe, expect, it } from 'vitest';
import { LampFault, newLamp } from '#game/street-lamps';
import { BuildingIndex } from '#world/buildings';
import { churchyardSolids, layoutGraves } from '#world/churchyard';
import { LandUse, ROAD_WIDTH_M, RoadClass, type WorldData } from '#world/data';
import { houseFronts } from '#world/furniture/houses';
import { Heightfield } from '#world/heightfield';
import {
  CHURCH,
  CLUB_HOUSE,
  CLUB_PORTAL,
  FOUNDRY,
  GRILL_KIOSK,
  LANDMARKS,
  type LandmarkMass,
  landmarkLamps,
  landmarkPoint,
  landmarkRoofAt,
  landmarkSolids,
  landmarkSteps,
  landmarksByBuilding,
  landmarkWaysIn,
  massBase,
  massRoofAt,
  RoofKind,
  SCHOOL,
  TORGET_8,
  withLandmarks,
  withoutBareLandmarks,
} from '#world/landmarks';
import { withShopsCut } from '#world/petrol-stations';
import { industrialFences } from '#world/plot-boundaries';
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

  it('are stopped at: no wall drawn outside what you walk into', () => {
    const outlines = [...world.b.map(b => b.p), ...landmarkSolids()],
      // these are drawn to their outlines, inside the box that their roof goes by
      cut: LandmarkMass[] = [TORGET_8.masses.corner, SCHOOL.masses.entrance, SCHOOL.masses.hall];
    for (const [i, l] of byBuilding)
      for (const [name, m] of Object.entries(l.masses)) {
        if (cut.includes(m)) continue;
        for (const [u, v] of [
          ...[0, 0.25, 0.5, 0.75, 1].flatMap(t => [m.v0, m.v1].map(v => [m.u0 + t * (m.u1 - m.u0), v])),
          ...[0.25, 0.5, 0.75].flatMap(t => [m.u0, m.u1].map(u => [u, m.v0 + t * (m.v1 - m.v0)])),
        ]) {
          const { x, z } = landmarkPoint(l, u, v),
            outM = Math.min(
              ...outlines.map(p => {
                if (pointInPolygon(p, x, z)) return 0;
                let d = Infinity;
                for (let j = 0, k = p.length - 2; j < p.length; k = j, j += 2)
                  d = Math.min(d, segmentDistance(x, z, p[k], p[k + 1], p[j], p[j + 1]));
                return d;
              }),
            );
          expect(outM, `building ${i}, ${name} at ${u.toFixed(1)}, ${v.toFixed(1)}`).toBeLessThan(0.45);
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

describe("Tallåsen's portal", () => {
  it('lets a tractor through: 4.5 m free under the beam and 5.5 m between the posts', () => {
    const heightfield = new Heightfield(world),
      { u, v, w, y } = CLUB_PORTAL,
      beam = massBase(CLUB_HOUSE, CLUB_HOUSE.masses.kiosk, heightfield) + y;
    for (const e of [-1, 0, 1]) {
      const at = landmarkPoint(CLUB_HOUSE, u + (e * w) / 2, v);
      expect(beam - heightfield.heightAt(at.x, at.z)).toBeGreaterThan(4.5);
    }
    expect(w - 0.5).toBeGreaterThan(5.5); // the posts' footings are half a metre wide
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
    expect(under(-0.5 - 0.4, -21.8)).toBeNull(); // on flat ground the west door's foot is under it, so its tread is buried
  });

  it('give way to a path laid higher than the tread', () => {
    const onPath = landmarkSteps(flat, () => 0.25),
      p = landmarkPoint(CHURCH, 21.1 + 0.5 + 0.4, -21.8);
    expect(onPath(p.x, p.z)).toBeNull(); // the east door's 0.2 m tread is under the path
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

describe('landmarkLamps', () => {
  it('burn at the church, the school and the foundry, none of them dead or flickering', () => {
    const lamps = landmarkLamps();
    expect(new Set(lamps.map(l => l.id)).size).toBe(2 + 4 + 3);
    for (const { x, z } of lamps) expect(newLamp(x, z).fault).toBe(LampFault.NONE);
  });
});

describe('what stands beside the landmarks', () => {
  const graves = layoutGraves(),
    solids = [...landmarkSolids(), ...churchyardSolids(graves)];

  it('keeps off the roads', () => {
    const onRoads: string[] = []; // one expect() at the end: one for each corner and piece of road takes half a minute
    for (const p of solids)
      for (let k = 0; k < p.length; k += 2)
        for (const r of world.r) {
          if (r.c === RoadClass.TRACK) continue;
          for (let i = 2; i < r.p.length; i += 2)
            if (segmentDistance(p[k], p[k + 1], r.p[i - 2], r.p[i - 1], r.p[i], r.p[i + 1]) <= ROAD_WIDTH_M[r.c] / 2)
              onRoads.push(`${p[k].toFixed(1)}, ${p[k + 1].toFixed(1)} on ${r.n || r.c}`);
        }
    expect(onRoads).toEqual([]);
  });

  it('has no industrial fence up against a wall', () => {
    const fences = industrialFences({
      data: world,
      roads: new RoadNetwork(world, flat),
      buildings: new BuildingIndex(world),
      driveways: landmarkWaysIn(),
    });
    const close: string[] = [];
    expect(fences.length).toBeGreaterThan(0);
    for (const { p, key } of fences)
      for (let k = 2; k < p.length; k += 2)
        for (const l of LANDMARKS)
          for (const m of Object.values(l.masses)) {
            const corners = [
              [m.u0, m.v0],
              [m.u1, m.v0],
              [m.u1, m.v1],
              [m.u0, m.v1],
            ].map(([u, v]) => landmarkPoint(l, u, v));
            // points every half metre or less along each wall, not its corners alone
            for (const [j, a] of corners.entries()) {
              const b = corners[(j + 1) % 4],
                steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 2);
              for (let i = 0; i < steps; i++) {
                const x = a.x + ((b.x - a.x) * i) / steps,
                  z = a.z + ((b.z - a.z) * i) / steps;
                if (segmentDistance(x, z, p[k - 2], p[k - 1], p[k], p[k + 1]) <= 2) close.push(`${key} at ${x}, ${z}`);
              }
            }
          }
    expect(close).toEqual([]);
  });

  it("lays the foundry's lawn, with its trees on it", () => {
    const grass = landmarkPoint(FOUNDRY, -6, 44),
      lawn = world.l.slice(raw.l.length).find(a => a.k === LandUse.PITCH && pointInPolygon(a.p, grass.x, grass.z))!,
      trees = world.t ?? [];
    const on = trees.filter((x, i) => i % 2 === 0 && pointInPolygon(lawn.p, x, trees[i + 1]));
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
