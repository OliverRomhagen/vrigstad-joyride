import { describe, expect, it } from 'vitest';
import { archetypeOf, BridgeIndex, crest, WALKWAY_CURB_M } from '#world/bridges';
import { BuildingIndex } from '#world/buildings';
import { RoadClass, Surface, type WorldData } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { RoadNetwork, ribbonLiftM, roadLiftM } from '#world/roads';
import { STREETSCAPE_OVERRIDES } from '#world/streetscape-overrides';
import { classifyStreetscape } from '#world/streetscape-rules';
import data from '../../../data/vrigstad.json';
import { makeWorld } from './fixture';

// a terrain sloping 2 % to the east, so heights tell the deck from the ground
const sloped = { heightAt: (x: number) => 10 + 0.02 * x };
// a primary road along z = 0: approach, a 20 m bridge from x = -10 to 10, approach
const roadWorld = makeWorld({
  r: [
    { c: RoadClass.PRIMARY, n: '', p: [-40, 0, -10, 0], i: 1 },
    { c: RoadClass.PRIMARY, n: '', p: [-10, 0, 10, 0], i: 7, br: { l: 1 } },
    { c: RoadClass.PRIMARY, n: '', p: [10, 0, 40, 0], i: 2 },
  ],
});

describe('a bridge on a softer surface (#399)', () => {
  it('puts its deck at the lowered ribbon, where the ribbon draws it', () => {
    const paved = { c: RoadClass.PRIMARY, n: '', p: [-10, 0, 10, 0], i: 7, br: { l: 1 }, sf: Surface.PAVING };
    const index = new BridgeIndex(makeWorld({ r: [paved] }), sloped);
    const lift = ribbonLiftM(paved);
    expect(lift).toBeLessThan(roadLiftM(RoadClass.PRIMARY));
    expect(index.deckAt(0, 0)).toBeCloseTo(index.ribbonHeight(0, 0, 0, lift) ?? Number.NaN, 9);
  });
});

describe('BridgeIndex on a fixture', () => {
  const index = new BridgeIndex(roadWorld, sloped);
  const [b] = index.bridges;

  it('finds the bridge from its tag only, as a road slab', () => {
    expect(index.bridges).toHaveLength(1);
    expect(b).toMatchObject({ key: 'b7', roads: [1], archetype: 'road-slab', spanM: 20, carriageM: 9 });
    expect(index.bridgeOf(0)).toBeUndefined();
  });

  it('meets the approaches exactly and crests in the middle within the grade limit', () => {
    const lift = roadLiftM(RoadClass.PRIMARY);
    for (const x of [-10, 10]) expect(index.ribbonHeight(1, x, 4.5, lift)).toBe(sloped.heightAt(x) + lift);
    expect(b.riseM).toBeCloseTo(Math.min(0.3, (0.05 * 20) / 4));
    expect(index.deckAt(0, 0)).toBeCloseTo(sloped.heightAt(0) + lift + b.riseM);
    // the steepest grade of 4·rise·t(1 − t) is at the ends: 4·rise / span
    expect((4 * b.riseM) / b.spanM).toBeLessThanOrEqual(0.05 + 1e-12);
  });

  it('puts the walkways a curb above the carriageway, and is nothing past the deck', () => {
    const lift = roadLiftM(RoadClass.PRIMARY);
    expect(index.deckAt(0, 5.5)).toBeCloseTo(sloped.heightAt(0) + lift + b.riseM + WALKWAY_CURB_M);
    expect(index.deckAt(0, -5.5)).toBeCloseTo(sloped.heightAt(0) + lift + b.riseM + WALKWAY_CURB_M);
    expect(index.deckAt(0, b.halfWidthM + 0.1)).toBeNull();
    expect(index.deckAt(-10.1, 0)).toBeNull();
    expect(index.deckAt(10.1, 0)).toBeNull();
    expect(index.onDeck(3, 2)).toBe(true);
  });

  it('leaves other roads to the terrain', () => {
    expect(index.ribbonHeight(0, -20, 0, 0.25)).toBeUndefined();
    expect(index.walkOffsetM(0)).toBeUndefined();
    expect(index.walkOffsetM(1)).toBeCloseTo(4.5 + 2.15 / 2);
  });
});

describe('walkways meeting the pavements', () => {
  // the fixture's approaches: road 0 runs into the bridge's start, road 2 away from its end
  const lines = roadWorld.r.map(r => ({ p: [0, 2].map(i => [r.p[i], r.p[i + 1]] as [number, number]) }));

  it('carry on at full curb where the approach has a pavement on that side', () => {
    const index = new BridgeIndex(roadWorld, sloped);
    index.fitWalkways(lines, () => true);
    const [b] = index.bridges;
    expect(b.pavementOn).toEqual([
      [true, true],
      [true, true],
    ]);
    expect(index.curbAt(b, 0, -1)).toBe(WALKWAY_CURB_M);
  });

  it('ramp down to a lowered curb where it has none, matching left and right whichever way the road runs', () => {
    const index = new BridgeIndex(roadWorld, sloped);
    // only road 0's left (north, -z) and road 2's left have a pavement
    index.fitWalkways(lines, (ri, side) => side < 0 && ri !== 1);
    const [b] = index.bridges;
    expect(b.pavementOn).toEqual([
      [true, false],
      [true, false],
    ]);
    expect(index.curbAt(b, 0, 1)).toBeCloseTo(0.02);
    expect(index.curbAt(b, 0.75, 1)).toBeCloseTo(0.07);
    expect(index.curbAt(b, 10, 1)).toBe(WALKWAY_CURB_M);
    // the ground on the ramp follows it
    expect(index.deckAt(-10 + 0.01, 5.5)! - index.deckAt(-10 + 0.01, 0)!).toBeCloseTo(0.02, 2);
  });

  it('flips left and right for an approach drawn the other way', () => {
    const reversed = makeWorld({ r: [{ ...roadWorld.r[0], p: [-10, 0, -40, 0] }, roadWorld.r[1], roadWorld.r[2]] });
    const index = new BridgeIndex(reversed, sloped);
    const rl = reversed.r.map(r => ({ p: [0, 2].map(i => [r.p[i], r.p[i + 1]] as [number, number]) }));
    // road 0 now runs west, away from the bridge: its right is the bridge's left
    index.fitWalkways(rl, (ri, side) => ri === 0 && side > 0);
    expect(index.bridges[0].pavementOn[0]).toEqual([true, false]);
  });
});

describe('railings', () => {
  const index = new BridgeIndex(roadWorld, sloped);
  const [b] = index.bridges;
  const CAR_R = 1.5;

  it('stand on the edge beams, inside the deck', () => {
    expect(b.railingM).toBeCloseTo(b.halfWidthM - 0.2);
  });

  it('push a car back onto the deck, and leave one on the carriageway alone', () => {
    const car = { x: 0, z: b.railingM - 0.5 };
    expect(index.collide(car, CAR_R)).toBe(true);
    expect(car.z).toBeCloseTo(b.railingM - CAR_R);
    expect(car.x).toBe(0);
    const onRoad = { x: 3, z: -2 };
    expect(index.collide(onRoad, CAR_R)).toBe(false);
    expect(onRoad).toEqual({ x: 3, z: -2 });
  });

  it('push something that reached the far side back out there, and stop short of the deck ends', () => {
    const out = { x: 0, z: -(b.railingM + 0.3) };
    expect(index.collide(out, 0.5)).toBe(true);
    expect(out.z).toBeCloseTo(-(b.railingM + 0.5));
    // past the railing's end, 0.3 m inside the deck end, on the approach
    expect(index.collide({ x: -10.5, z: b.railingM }, 0.1)).toBe(false);
  });

  it('keep a car off a footbridge: it stops at the railing ends', () => {
    const w = makeWorld({ r: [{ c: RoadClass.PATH, n: '', p: [0, 0, 8, 0], i: 9, br: { cy: 1 } }] });
    const foot = new BridgeIndex(w, { heightAt: () => 0 });
    const car = { x: 0.2, z: 0 };
    expect(foot.collide(car, CAR_R)).toBe(true);
    expect(car.x).toBeLessThan(0.2);
    // pedestrians walk a path's centre line, clear of the railings
    expect(foot.collide({ x: 4, z: 0 }, 0.35)).toBe(false);
    expect(foot.walkOffsetM(0)).toBeUndefined();
  });

  it('stand as walls for a physics world: along each side, 4 m at most each, from under the deck to above it', () => {
    const walls = index.railingWalls();
    // a 20 m bridge: each railing runs from 0.3 m inside one end to 0.3 m inside the other, 19.4 m in five pieces
    expect(walls).toHaveLength(10);
    for (const w of walls) {
      const xs = [0, 2, 4, 6].map(k => w.p[k]),
        zs = [1, 3, 5, 7].map(k => w.p[k]),
        z = zs.reduce((a, v) => a + v) / 4,
        x = xs.reduce((a, v) => a + v) / 4;
      expect(Math.abs(z)).toBeCloseTo(b.railingM);
      expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(0.2);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(4);
      const deck = index.deckAt(x, Math.sign(z) * (b.railingM - 0.5)) ?? Number.NaN;
      for (const top of w.topY) expect(top).toBeGreaterThan(deck + 0.9); // about the drawn railings' height, straight between its ends over a crowned deck
      expect(w.bottomY).toBeLessThan(deck);
      // not down to the channel: what passes under the bridge passes under its railings
      expect(w.bottomY).toBeGreaterThan(deck - 1);
    }
  });

  it('stand no wall where no deck is under a piece, rather than one at sea level', () => {
    const half = new BridgeIndex(roadWorld, sloped),
      deckAt = half.deckAt.bind(half);
    half.deckAt = (x, z) => (x > 0 ? null : deckAt(x, z)); // the deck's east half missing
    const walls = half.railingWalls();
    // of each side's five pieces, the two wholly west of x 0: the one across it lacks a deck at its east end
    expect(walls).toHaveLength(4);
    for (const w of walls) for (const k of [0, 2, 4, 6]) expect(w.p[k]).toBeLessThanOrEqual(0);
  });
});

describe('grouping and archetypes', () => {
  it('joins pieces that share an end, whichever way they run, but not across a class or layer change', () => {
    const w = makeWorld({
      r: [
        { c: RoadClass.PATH, n: '', p: [0, 0, 5, 0], i: 30, br: {} },
        { c: RoadClass.PATH, n: '', p: [12, 0, 5, 0], i: 20, br: {} }, // reversed, shares (5, 0)
        { c: RoadClass.PATH, n: '', p: [12, 0, 15, 0], i: 40, br: { l: 2 } }, // another layer
        { c: RoadClass.STREET, n: '', p: [0, 0, 0, -5], i: 50, br: {} }, // another class
      ],
    });
    const index = new BridgeIndex(w, { heightAt: () => 0 });
    expect(index.bridges.map(b => [b.key, b.roads, b.spanM])).toEqual([
      ['b20', [0, 1], 12],
      ['b40', [2], 3],
      ['b50', [3], 5],
    ]);
    expect(index.bridges[0].p).toEqual([
      [0, 0],
      [5, 0],
      [12, 0],
    ]);
  });

  it('picks the structure by function and span', () => {
    expect(archetypeOf(RoadClass.SERVICE, false, 5)).toBe('road-slab');
    expect(archetypeOf(RoadClass.PATH, true, 5)).toBe('path-steel');
    expect(archetypeOf(RoadClass.PATH, false, 13)).toBe('path-steel');
    expect(archetypeOf(RoadClass.PATH, false, 7)).toBe('path-timber');
  });

  it('crests only between the ends', () => {
    expect(crest(0.3, 0)).toBe(0);
    expect(crest(0.3, 1)).toBe(0);
    expect(crest(0.3, 0.5)).toBeCloseTo(0.3);
    expect(crest(0.3, -0.2)).toBe(0);
  });

  it('is the same whatever order the data lists the pieces in', () => {
    const r = [...roadWorld.r].reverse();
    const a = new BridgeIndex(roadWorld, sloped).bridges.map(b => [b.key, b.p]);
    const b = new BridgeIndex(makeWorld({ r }), sloped).bridges.map(b => [b.key, b.p]);
    expect(b).toEqual(a);
  });
});

describe('the six mapped bridges (data/vrigstad.json)', () => {
  const D = data as unknown as WorldData;
  const index = new BridgeIndex(D, new Heightfield(D));

  it('are six bridges with the archetypes #238 lists', () => {
    expect(index.bridges.map(b => [b.key, b.archetype, Math.round(b.spanM)])).toEqual([
      ['b48174896', 'road-slab', 25],
      ['b48401500', 'path-steel', 8],
      ['b48401503', 'path-steel', 9],
      ['b48401511', 'path-steel', 17],
      ['b57834128', 'path-timber', 7],
      ['b58102458', 'path-steel', 14],
    ]);
  });

  it('keep every deck within its grade limit, and the road deck under Jönköpingsvägen', () => {
    for (const b of index.bridges)
      expect((4 * b.riseM) / b.spanM).toBeLessThanOrEqual((b.archetype === 'road-slab' ? 0.05 : 0.08) + 1e-12);
    expect(index.onDeck(-33.9, -8.4)).toBe(true);
    expect(index.deckAt(-33.9, -8.4)).toBeGreaterThan(new Heightfield(D).heightAt(-33.9, -8.4));
  });

  it('give groundAt no step from the approach onto the deck and off again', () => {
    const roads = new RoadNetwork(D, new Heightfield(D), index);
    for (const b of index.bridges) {
      const [a, z] = [b.p[0], b.p[b.p.length - 1]];
      const [dx, dz] = [(z[0] - a[0]) / b.spanM, (z[1] - a[1]) / b.spanM];
      let last = Number.NaN;
      // along the centre line, from 5 m before the bridge to 5 m past it, every 10 cm
      for (let s = -5; s <= b.spanM + 5; s += 0.1) {
        const g = roads.groundAt(a[0] + dx * s, a[1] + dz * s);
        // at most the 6 cm between two classes' ribbon lifts, which b58102458 has where a driveway meets its footway,
        // as every driveway-to-footway joint off the bridges already does
        if (!Number.isNaN(last)) expect(Math.abs(g - last)).toBeLessThan(0.065);
        last = g;
      }
    }
  });

  it('ramp the Jönköpingsvägen walkway down only where the east approach has no pavement', () => {
    const roads = new RoadNetwork(D, new Heightfield(D), index);
    const sides = classifyStreetscape(D, roads, new BuildingIndex(D), STREETSCAPE_OVERRIDES);
    index.fitWalkways(roads.lines, (ri, side) => (side < 0 ? sides[ri].left : sides[ri].right).sidewalk === 'present');
    // west: the centre's pavements on both sides; east: way 48175066's pavement on its left only
    expect(index.bridges[0].pavementOn).toEqual([
      [true, true],
      [true, false],
    ]);
  });
});
