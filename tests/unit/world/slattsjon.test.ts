// Slättsjön's beach (#2602) on the real map (data/vrigstad.json): what is mapped matches OSM, and what is estimated
// stands where it can: the jetties start on dry ground at the shore and run out over the lake.
import { describe, expect, it } from 'vitest';
import { BridgeIndex } from '#world/bridges';
import { BuildingIndex } from '#world/buildings';
import { LabelKind, LandUse, type WorldData } from '#world/data';
import { DECK_STEP_M, Decks } from '#world/decks';
import { FURNITURE_OVERRIDES } from '#world/furniture/overrides';
import { placeFurniture } from '#world/furniture/placement';
import { Heightfield } from '#world/heightfield';
import { landmarkPoint } from '#world/landmarks';
import { BoundaryKind } from '#world/plot-boundaries';
import { pointInPolygon, segmentDistance } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import {
  BATHING_JETTY,
  BATHING_JETTY_POLES,
  BEACH_LABEL,
  BEACH_SPOT,
  COURT,
  DIVING_JETTY,
  DIVING_JETTY_LADDERS,
  DIVING_JETTY_LIFEBUOY,
  FENCE,
  FENCE_RUNS,
  keptClear,
  OAK,
  PICNIC_TABLES,
  PLANTED,
  ROCK,
  rockTopAt,
  SAND,
  SHED,
  shallows,
  WAY_IN,
  withSlattsjon,
} from '#world/slattsjon';
import { STREETSCAPE_OVERRIDES } from '#world/streetscape-overrides';
import { classifyStreetscape } from '#world/streetscape-rules';
import { TreeArchetype } from '#world/vegetation';
import { Water } from '#world/water';
import { WaterBodies } from '#world/water-shapes';
import data from '../../../data/vrigstad.json';

const mapped = data as unknown as WorldData;
const D = withSlattsjon(mapped);
const base = new Heightfield(D);
const bodies = new WaterBodies(D, base, { levelsFrom: mapped, shallows });
const ground = new Heightfield(D, { cut: bodies });
const bridges = new BridgeIndex(D, base);
const roads = new RoadNetwork(D, ground, bridges);
const water = new Water(D, roads, { bodies, ground, decks: bridges });
const JETTIES = [BATHING_JETTY, DIVING_JETTY];
/** the meadow: OSM's recreation ground by the court (way 57934796), in the data as grass */
const meadow = D.l.find(l => l.k === LandUse.GRASS && pointInPolygon(l.p, -577.7, -896.5));

/** every corner of every plank, in the world */
const corners = (j: typeof BATHING_JETTY) =>
  j.planks.flatMap(p => [
    landmarkPoint(j, p.u0, p.v0),
    landmarkPoint(j, p.u1, p.v0),
    landmarkPoint(j, p.u0, p.v1),
    landmarkPoint(j, p.u1, p.v1),
  ]);

describe("Slättsjön's beach on the real map", () => {
  it('puts the court on the mapped beach volleyball court (OSM way 99413016) to within a metre', () => {
    const pitch = D.l.find(l => l.k === LandUse.PITCH && pointInPolygon(l.p, COURT.x, COURT.z));
    expect(pitch).toBeDefined();
    const mapped = pitch!.p;
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const c = landmarkPoint(COURT, u * COURT.halfU, v * COURT.halfV);
      const nearest = Math.min(
        ...Array.from({ length: mapped.length / 2 }, (_, i) =>
          Math.hypot(mapped[2 * i] - c.x, mapped[2 * i + 1] - c.z),
        ),
      );
      expect(nearest).toBeLessThan(1);
    }
  });

  it('starts each jetty on dry ground at the shore and runs it out over the lake', () => {
    for (const j of JETTIES) {
      const [gangway, stem] = j.planks;
      const shoreEnd = landmarkPoint(j, 0, gangway.v0 - 0.5);
      const farEnd = landmarkPoint(j, 0, stem.v1);
      expect(water.inWater(shoreEnd.x, shoreEnd.z)).toBe(false);
      expect(water.inWater(farEnd.x, farEnd.z)).toBe(true);
      // the shore end sits low, by the water: no higher than a deck floats over it
      expect(ground.heightAt(shoreEnd.x, shoreEnd.z) - bodies.levelAt(farEnd.x, farEnd.z)).toBeLessThan(0.4);
    }
  });

  it('keeps every plank over the lake but at the shore end, clear of the roads and the other jetty', () => {
    for (const j of JETTIES) {
      const start = landmarkPoint(j, 0, j.planks[0].v0);
      for (const c of corners(j)) {
        expect(roads.nearestRoad(c.x, c.z).d).toBeGreaterThan(5);
        const fromShoreEnd = Math.hypot(c.x - start.x, c.z - start.z);
        if (fromShoreEnd > 4) expect(water.inWater(c.x, c.z)).toBe(true);
      }
    }
    const [l, f] = JETTIES.map(corners);
    for (const a of l) for (const b of f) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(10);
  });

  it('floats each deck over the ground under it, steps onto it from the shore, and stops a wader at its side', () => {
    const decks = new Decks(JETTIES, (x, z) => bodies.levelAt(x, z));
    for (const j of JETTIES) {
      for (const p of j.planks)
        for (let u = p.u0 + 0.01; u < p.u1; u += 0.5)
          for (let v = p.v0 + 0.01; v < p.v1; v += 0.5) {
            const at = landmarkPoint(j, u, v);
            expect(decks.deckAt(at.x, at.z)! - ground.heightAt(at.x, at.z)).toBeGreaterThan(0.05);
          }
      const [gangway, stem] = j.planks;
      const top = decks.deckAt(landmarkPoint(j, 0, gangway.v0).x, landmarkPoint(j, 0, gangway.v0).z)!;
      const behind = landmarkPoint(j, 0, gangway.v0 - 0.5);
      expect(top - ground.heightAt(behind.x, behind.z)).toBeLessThan(DECK_STEP_M);
      const beside = landmarkPoint(j, stem.u0 - 1, (stem.v0 + stem.v1) / 2);
      expect(top - ground.heightAt(beside.x, beside.z)).toBeGreaterThan(DECK_STEP_M);
    }
  });

  it("has the photo's shapes: a narrow gangway onto the L, the F's as wide as its stem, the L's arm to the right, the F's arm and head to the left", () => {
    for (const j of JETTIES) expect(j.planks[1].v0).toBe(j.planks[0].v1);
    const [lGangway, lStem0] = BATHING_JETTY.planks;
    expect(lGangway.u1 - lGangway.u0).toBeLessThan(lStem0.u1 - lStem0.u0);
    const [fGangway, fStem0] = DIVING_JETTY.planks;
    expect([fGangway.u0, fGangway.u1]).toEqual([fStem0.u0, fStem0.u1]); // wide enough for a car's wheels, unlike the real 1.2 m
    const [, lStem, arm] = BATHING_JETTY.planks;
    expect(arm.u0).toBeLessThan(-15); // along the beach, to the right seen from land (-u)
    expect(arm.v1).toBeCloseTo(lStem.v1, 0);
    const [, fStem, nearArm, head] = DIVING_JETTY.planks;
    for (const p of [nearArm, head]) expect(p.u1).toBeGreaterThan(fStem.u1 + 3); // to the left (+u)
    expect(nearArm.v0 - fStem.v0).toBeLessThan(head.v0 - fStem.v0);
    expect(head.v1).toBe(fStem.v1);
  });

  it("stands the bathing jetty's mooring poles in the water just off its planks", () => {
    const decks = new Decks(JETTIES, (x, z) => bodies.levelAt(x, z));
    for (const [u0, v0, u1, v1] of BATHING_JETTY_POLES)
      for (let t = 0; t <= 1; t += 0.25) {
        const p = landmarkPoint(BATHING_JETTY, u0 + (u1 - u0) * t, v0 + (v1 - v0) * t);
        expect(decks.onDeck(p.x, p.z)).toBe(false);
        expect(water.inWater(p.x, p.z)).toBe(true);
      }
  });

  it("hangs the diving jetty's ladders off its edges over the water, and stands its lifebuoy on the planks", () => {
    const decks = new Decks(JETTIES, (x, z) => bodies.levelAt(x, z));
    for (const { u, v, du, dv } of DIVING_JETTY_LADDERS) {
      const on = landmarkPoint(DIVING_JETTY, u - du * 0.1, v - dv * 0.1),
        off = landmarkPoint(DIVING_JETTY, u + du * 0.3, v + dv * 0.3);
      expect(decks.onDeck(on.x, on.z)).toBe(true);
      expect(decks.onDeck(off.x, off.z)).toBe(false);
      expect(water.inWater(off.x, off.z)).toBe(true);
    }
    const buoy = landmarkPoint(DIVING_JETTY, DIVING_JETTY_LIFEBUOY.u, DIVING_JETTY_LIFEBUOY.v);
    expect(decks.onDeck(buoy.x, buoy.z)).toBe(true);
  });

  it('starts the bathing jetty from the sand, and the diving jetty from the rock', () => {
    const l = landmarkPoint(BATHING_JETTY, 0, BATHING_JETTY.planks[0].v0);
    expect(pointInPolygon(SAND, l.x, l.z)).toBe(true);
    const f = landmarkPoint(DIVING_JETTY, 0, DIVING_JETTY.planks[0].v0);
    expect(Math.hypot(f.x - ROCK.x, f.z - ROCK.z)).toBeLessThan(ROCK.r + 1);
    expect(water.inWater(ROCK.x, ROCK.z)).toBe(false);
  });

  it('lays the sand along the water, on the meadow', () => {
    let wetNear = 0;
    for (let i = 0; i < SAND.length; i += 2) {
      expect(Math.hypot(SAND[i] - COURT.x, SAND[i + 1] - COURT.z)).toBeLessThan(60);
      // within 2.5 m: the shallows' gentle bed meets the level about a metre out from the mapped shore
      if ([-2.5, 2.5].some(d => water.inWater(SAND[i] + d, SAND[i + 1]) || water.inWater(SAND[i], SAND[i + 1] + d)))
        wetNear++;
    }
    expect(wetNear).toBeGreaterThan(2);
  });

  it('shapes the rock low and uneven, flat enough to stand on, and stands you on its top (rockTopAt)', () => {
    const flat = () => 1,
      edges = Array.from({ length: 36 }, (_, i) => ROCK.edge((i / 36) * 2 * Math.PI));
    expect(Math.max(...edges) / Math.min(...edges)).toBeGreaterThan(1.3); // no disc
    expect(rockTopAt(ROCK.x, ROCK.z, flat)! - 1).toBeGreaterThan(0.25);
    for (let a = 0; a < 2 * Math.PI; a += 0.3)
      for (let f = 0; f < 0.7; f += 0.1) {
        const at = (g: number) => {
          const d = g * ROCK.edge(a);
          return rockTopAt(ROCK.x + d * Math.cos(a), ROCK.z + d * Math.sin(a), flat)!;
        };
        expect(at(f) - 1).toBeLessThan(0.45); // low
        expect(Math.abs(at(f + 0.05) - at(f)) / (0.05 * ROCK.edge(a))).toBeLessThan(0.5); // its top under 27°: you stand on it; its rim rounds down
      }
    const out = ROCK.edge(0) + 0.1;
    expect(rockTopAt(ROCK.x + out, ROCK.z, flat)).toBeNull(); // past its edge, the ground
    expect(rockTopAt(ROCK.x + 0.5, ROCK.z, x => (x === ROCK.x ? 1 : 5))).toBeNull(); // nor where the ground rises over it
  });

  it('stands the oak on dry ground by the rock, off both jetties', () => {
    expect(water.inWater(OAK.x, OAK.z)).toBe(false);
    expect(Math.hypot(OAK.x - ROCK.x, OAK.z - ROCK.z)).toBeLessThan(20);
    for (const j of JETTIES)
      for (const c of corners(j)) expect(Math.hypot(c.x - OAK.x, c.z - OAK.z)).toBeGreaterThan(3);
  });

  it('runs the fence along the meadow beside Slättsjövägen, off its carriageway', () => {
    expect(meadow).toBeDefined();
    for (const run of FENCE)
      for (let i = 2; i < run.length; i += 2)
        for (let t = 0; t <= 1; t += 0.1) {
          const x = run[i - 2] + (run[i] - run[i - 2]) * t;
          const z = run[i - 1] + (run[i + 1] - run[i - 1]) * t;
          const near = roads.nearestRoad(x, z);
          expect(D.r[near.ri].n).toBe('Slättsjövägen');
          expect(near.d).toBeGreaterThan(0.5);
          expect(near.d).toBeLessThan(7); // the photo's fence is 4.6–6.1 m from OSM's centre line, which is 1.2 m from the photo's road
        }
  });

  it('leaves the worn track from the road open, and draws the fence as the village draws its two-rail runs', () => {
    for (const run of FENCE)
      for (let i = 2; i < run.length; i += 2)
        expect(segmentDistance(WAY_IN.x, WAY_IN.z, run[i - 2], run[i - 1], run[i], run[i + 1])).toBeGreaterThan(2);
    expect(FENCE_RUNS.map(r => [r.kind, r.twoRail, r.p])).toEqual(FENCE.map(p => [BoundaryKind.ROUNDPOLE, true, p]));
  });

  it('stands the picnic tables on the meadow, on dry ground, off the court and the sand', () => {
    for (const t of PICNIC_TABLES) {
      expect(pointInPolygon(meadow!.p, t.x, t.z)).toBe(true);
      expect(water.inWater(t.x, t.z)).toBe(false);
      expect(pointInPolygon(SAND, t.x, t.z)).toBe(false);
      const c = landmarkPoint({ x: 0, z: 0, angle: -COURT.angle }, t.x - COURT.x, t.z - COURT.z);
      expect(Math.abs(c.x) > COURT.halfU + 1 || Math.abs(c.z) > COURT.halfV + 1).toBe(true);
    }
  });

  it('puts the shed on the building mapped between the road and the grass (OSM way 57935194)', () => {
    expect(D.b.some(b => pointInPolygon(b.p, SHED.x, SHED.z))).toBe(true);
    expect(roads.nearestRoad(SHED.x, SHED.z).d).toBeLessThan(12);
  });
});

describe("Slättsjön's shore at the diving jetty, moved out to the orthophoto's", () => {
  const lake = mapped.w.findIndex(r => pointInPolygon(r[0], -560, -930));
  it('moves only that stretch of the lake outline, and leaves the lake at its level', () => {
    const before = mapped.w[lake][0],
      after = D.w[lake][0];
    expect(after.length).toBeGreaterThan(before.length);
    const kept = (r: readonly number[]) =>
      Array.from({ length: r.length / 2 }, (_, i) => [r[2 * i], r[2 * i + 1]]).filter(
        ([x, z]) => Math.hypot(x + 547, z + 920) > 12,
      );
    expect(kept(after)).toEqual(kept(before));
    D.w.forEach((r, i) => {
      if (i !== lake) expect(r).toBe(mapped.w[i]);
    });
    const old = new WaterBodies(mapped, base);
    expect(bodies.lakes.map(l => l.level)).toEqual(old.lakes.map(l => l.level));
  });

  it('eases the lake bed off the sand into shallows, and leaves the shelf elsewhere as it was', () => {
    const level = bodies.levelAt(-560, -930),
      plain = new WaterBodies(D, base, { levelsFrom: mapped }),
      at = (j: typeof BATHING_JETTY, v: number) => landmarkPoint(j, 0, v),
      bed = (v: number) => ground.heightAt(at(BATHING_JETTY, v).x, at(BATHING_JETTY, v).z) - level;
    // along the bathing jetty: deeper every 2 m, and only knee to waist deep where the shelf was already 1.2 m
    for (let v = 2; v <= 10; v += 2) expect(bed(v)).toBeLessThan(bed(v - 2));
    expect(bed(6)).toBeGreaterThan(-0.8);
    expect(bed(12)).toBeGreaterThan(-1.2);
    // the diving jetty, off the point and away from the sand, keeps the lake's own shelf
    for (const v of [2, 4, 6, 8]) {
      const { x, z } = at(DIVING_JETTY, v);
      expect(bodies.cutAt(x, z, base.heightAt(x, z))).toBe(plain.cutAt(x, z, base.heightAt(x, z)));
    }
  });

  it('puts the rock and the start of the diving jetty on dry land, and the land OSM had stays land', () => {
    expect(water.inWater(ROCK.x, ROCK.z)).toBe(false);
    expect(water.inWater(DIVING_JETTY.x, DIVING_JETTY.z)).toBe(false);
    expect(water.inWater(-549, -916)).toBe(false);
  });

  it('leaves the water as it is in data without those OSM points', () => {
    const other = { ...mapped, w: [] };
    expect(withSlattsjon(other).w).toBe(other.w);
  });
});

describe("Slättsjön's trees and reeds", () => {
  const decks = new Decks(JETTIES, (x, z) => bodies.levelAt(x, z));

  it('keeps the sand, the water off it, the court and the jetties clear of anything that grows by itself', () => {
    for (let i = 0; i < SAND.length; i += 2) expect(keptClear(SAND[i], SAND[i + 1])).toBe(true);
    const out = landmarkPoint(BATHING_JETTY, 0, 6);
    expect(water.inWater(out.x, out.z) && keptClear(out.x, out.z)).toBe(true);
    expect(keptClear(COURT.x, COURT.z)).toBe(true);
    for (const j of JETTIES)
      for (const p of j.planks) {
        const c = landmarkPoint(j, (p.u0 + p.u1) / 2, (p.v0 + p.v1) / 2);
        expect(keptClear(c.x, c.z)).toBe(true);
      }
    expect(keptClear(-590, -900)).toBe(true); // the open lawn
    expect(keptClear(-556, -900)).toBe(false); // the trees along the shore south of it
  });

  it('sets the oak by the rock and the birches by the bathing jetty and the shed, on dry land, off the decks and the sand', () => {
    expect(PLANTED.find(t => t.archetype === TreeArchetype.BROAD)).toMatchObject({ x: OAK.x, z: OAK.z });
    for (const t of PLANTED) {
      expect(water.inWater(t.x, t.z)).toBe(false);
      expect(decks.onDeck(t.x, t.z)).toBe(false);
      expect(pointInPolygon(SAND, t.x, t.z)).toBe(false);
    }
    const birches = PLANTED.filter(t => t.archetype === TreeArchetype.LIGHT);
    expect(
      birches.filter(t => Math.hypot(t.x - BATHING_JETTY.x, t.z - BATHING_JETTY.z) < 20).length,
    ).toBeGreaterThanOrEqual(2);
    expect(birches.filter(t => Math.hypot(t.x - SHED.x, t.z - SHED.z) < 18).length).toBeGreaterThanOrEqual(2); // within half its length of its north end
  });
});

describe("Slättsjön's name and the way there", () => {
  it('names the bathing place on the meadow, as a place, beside the lake as mapped', () => {
    expect(D.labels).toEqual([...mapped.labels, BEACH_LABEL]);
    expect(BEACH_LABEL).toMatchObject({ t: 'Slättsjöbadet', k: LabelKind.QUIET }); // the sign reads any kind; the crowd only gathers at PLACE
    expect(Math.hypot(BEACH_LABEL.x - BATHING_JETTY.x, BEACH_LABEL.z - BATHING_JETTY.z)).toBeLessThan(45); // the sign reads it on the sand
  });

  it('goes to the sand by the water, facing the lake', () => {
    expect(pointInPolygon(SAND, BEACH_SPOT.x, BEACH_SPOT.z)).toBe(true);
    expect(water.inWater(BEACH_SPOT.x, BEACH_SPOT.z)).toBe(false);
    const ahead = (m: number) =>
      water.inWater(BEACH_SPOT.x + Math.sin(BEACH_SPOT.h) * m, BEACH_SPOT.z - Math.cos(BEACH_SPOT.h) * m);
    expect(ahead(6)).toBe(true);
  });
});

describe("Slättsjön's shed, which nobody lives in", () => {
  it('has no mailbox or wheelie bins at the road, as a house would', () => {
    const buildings = new BuildingIndex(D),
      sides = classifyStreetscape(D, roads, buildings, STREETSCAPE_OVERRIDES);
    const { placements } = placeFurniture({
      data: D,
      roads,
      heightfield: ground,
      buildings,
      water,
      trees: [],
      street: { sides, openings: [], lots: [] },
      overrides: FURNITURE_OVERRIDES,
    });
    const atShed = placements.filter(p => Math.hypot(p.x - SHED.x, p.z - SHED.z) < 20);
    expect(atShed.filter(p => p.kind === 'mailbox' || p.kind === 'wheelie-bin').map(p => p.id)).toEqual([]);
  });
});
