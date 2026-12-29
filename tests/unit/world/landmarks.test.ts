import { describe, expect, it } from 'vitest';
import { LampFault, newLamp } from '#game/street-lamps';
import { BuildingIndex } from '#world/buildings';
import { churchyardSolids, layoutGraves } from '#world/churchyard';
import { LandUse, ROAD_WIDTH_M, RoadClass, type WorldData } from '#world/data';
import { houseFronts } from '#world/furniture/houses';
import { Heightfield } from '#world/heightfield';
import {
  CHURCH,
  CLUB_BOOTH,
  CLUB_DECK,
  CLUB_DECK_M,
  CLUB_GATE,
  CLUB_STAIRS,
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
  SLATTSJON_SHED,
  TORGET_8,
  withLandmarks,
  withoutBareLandmarks,
} from '#world/landmarks';
import { withShopsCut } from '#world/petrol-stations';
import { industrialFences } from '#world/plot-boundaries';
import { pointInPolygon, segmentDistance } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import { Roofs } from '#world/roofs';
import { BIN, PICNIC_TABLES } from '#world/slattsjon';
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
    const outlines = [...world.b.map(b => b.p), ...landmarkSolids().map(s => s.p)],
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

describe("Tallåsen's entrance", () => {
  it('lets a tractor through its open gates: 3 m free under the beam and 3.5 m between the leaves', () => {
    const heightfield = new Heightfield(world),
      { u0, u1, freeM } = CLUB_GATE,
      beam = massBase(CLUB_DECK, CLUB_BOOTH, heightfield) + freeM;
    for (const u of [u0, (u0 + u1) / 2, u1])
      for (const v of [CLUB_BOOTH.v0, CLUB_BOOTH.v1]) {
        const at = landmarkPoint(CLUB_DECK, u, v);
        expect(beam - heightfield.heightAt(at.x, at.z)).toBeGreaterThan(3);
      }
    const inGate = landmarkSolids().filter(({ p }) => {
      const { x, z } = landmarkPoint(CLUB_DECK, (u0 + u1) / 2, (CLUB_BOOTH.v0 + CLUB_BOOTH.v1) / 2);
      return p.some((_, i) => i % 2 === 0 && Math.hypot(p[i] - x, p[i + 1] - z) < 1.75);
    });
    expect(inGate).toEqual([]);
  });
});

describe("the clubhouse's deck", () => {
  const heightfield = new Heightfield(world),
    buildings = new BuildingIndex(world),
    roofs = new Roofs(world, heightfield, buildings),
    stepAt = landmarkSteps(heightfield);
  for (const [i, l] of landmarksByBuilding(world.b)) roofs.setHeight(i, landmarkRoofAt(l, heightfield));
  for (const { p } of landmarkSolids()) buildings.addSolid(p);

  it('is reached by its stairs, and its railing and the house keep you on it', () => {
    const o = landmarkPoint(CLUB_DECK, -CLUB_STAIRS.runM - 0.8, CLUB_STAIRS.s),
      { angle } = CLUB_DECK;
    let feet = heightfield.heightAt(o.x, o.z);
    /** walks `m` metres along the frame's axes at 5 cm a step, never more than a stair's step up or down at once */
    const walk = (du: number, dv: number, m: number) => {
      for (let i = 0; i < m / 0.05; i++) {
        o.x += (du * Math.cos(angle) - dv * Math.sin(angle)) * 0.05;
        o.z += (du * Math.sin(angle) + dv * Math.cos(angle)) * 0.05;
        buildings.collide(o, 0.4, roofs.under(feet));
        const next = Math.max(stepAt(o.x, o.z) ?? heightfield.heightAt(o.x, o.z), roofs.topAt(o.x, o.z));
        expect(Math.abs(next - feet)).toBeLessThan(0.3); // no wall climbed at once, and no crack to fall through
        feet = next;
      }
    };
    walk(1, 0, 9);
    const deck = massBase(CLUB_DECK, CLUB_DECK.masses.deck, heightfield) + CLUB_DECK_M;
    expect(feet).toBeCloseTo(deck);
    for (const [du, dv] of [
      [0, -1],
      [1, 0],
      [0, 1],
    ]) {
      walk(du, dv, 10);
      expect(feet).toBeCloseTo(deck);
    }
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
  it("takes the garden from Torggrillen and Slättsjön's shed, and from no other house", () => {
    const fronts = houseFronts(world, new RoadNetwork(world, flat), () => true),
      bare = [GRILL_KIOSK, SLATTSJON_SHED].flatMap(l =>
        fronts.filter(f => pointInPolygon(f.outline as number[], l.at[0].x, l.at[0].z)),
      );
    expect(bare).toHaveLength(2); // they stand by a street, so they would get one
    expect(fronts.filter(f => !withoutBareLandmarks(fronts, world.b).includes(f))).toEqual(
      expect.arrayContaining(bare),
    );
    expect(fronts.length - withoutBareLandmarks(fronts, world.b).length).toBe(2);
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
    solids = [...landmarkSolids(), ...churchyardSolids(graves)].map(s => s.p);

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

describe("Slättsjön's shed (#2602)", () => {
  it('reads as a shed, not a house: two low sheds end to end under one grey gable line, no plot round it', () => {
    const masses = Object.values(SLATTSJON_SHED.masses);
    expect(masses).toHaveLength(2);
    for (const m of masses) {
      expect(m.eaveM).toBeGreaterThan(2);
      expect(m.eaveM).toBeLessThan(3);
      expect(m.roof?.kind).toBe(RoofKind.GABLE);
      expect(m.roof!.riseM).toBeLessThan(1.2);
    }
    expect(SLATTSJON_SHED.noPlot).toBe(true);
    expect(world.b.find(b => pointInPolygon(b.p, SLATTSJON_SHED.at[0].x, SLATTSJON_SHED.at[0].z))?.h).toBeLessThan(3);
  });

  it('stops you at the picnic tables and the bin on the meadow, which it draws', () => {
    const solids = landmarkSolids();
    for (const { x, z } of [...PICNIC_TABLES, BIN]) expect(solids.some(({ p }) => pointInPolygon(p, x, z))).toBe(true);
  });
});
