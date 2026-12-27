import { describe, expect, it } from 'vitest';
import { HOME } from '#game/player';
import { BuildingIndex } from '#world/buildings';
import { Surface, type WorldData } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { pointInPolygon } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import { classifyStreetscape } from '#world/streetscape-rules';
import { START_STALL, TORGET_GROUND, withTorgetGround } from '#world/torget-ground';
import raw from '../../../data/vrigstad.json';

const mapped = raw as unknown as WorldData,
  laid = withTorgetGround(mapped);
const corners = (p: readonly number[]) => p.flatMap((x, i) => (i % 2 ? [] : [[x, p[i + 1]]]));

describe("Torget's ground", () => {
  it('keeps the car park inside the setts: a hole that reaches past their edge fills in, way in and all', () => {
    for (const [x, z] of corners(TORGET_GROUND.carPark))
      expect(pointInPolygon([...TORGET_GROUND.setts], x, z)).toBe(true);
  });

  it('starts you on the setts, not on the grass or among the cars', () => {
    expect(pointInPolygon([...TORGET_GROUND.setts], HOME.x, HOME.z)).toBe(true);
    expect(pointInPolygon([...TORGET_GROUND.carPark], HOME.x, HOME.z)).toBe(false);
  });

  it('lays the car park in the setts, with every stall in it', () => {
    const lot = laid.pa!.find(a => a.i === 100345742)!;
    expect(lot).toMatchObject({ sf: Surface.ASPHALT, p: [...TORGET_GROUND.carPark] });
    const stalls = laid.ps!.slice(mapped.ps?.length ?? 0);
    expect(stalls).toHaveLength(14);
    for (const s of stalls) for (const [x, z] of corners(s.p)) expect(pointInPolygon(lot.p, x, z)).toBe(true);
  });

  it('keeps the drive joined to the street and to the square’s outline, so walkers can turn in there', () => {
    const points = (i: number) => laid.r.filter(r => r.i === i).flatMap(r => corners(r.p).map(String));
    const drive = points(1067895463);
    expect(points(107908079)).toContain(drive[0]);
    expect(points(48174897)).toContain(drive[1]);
  });

  it('parks the car by the start in the middle of a stall', () => {
    const { x, z } = START_STALL;
    expect(laid.ps!.filter(s => pointInPolygon(s.p, x, z))).toHaveLength(1);
    expect(Math.hypot(x - HOME.x, z - HOME.z)).toBeLessThan(7);
  });

  it('draws no ribbon’s height and no pavement along a laid road', () => {
    const heightfield = new Heightfield(laid),
      roads = new RoadNetwork(laid, heightfield),
      sides = classifyStreetscape(laid, roads, new BuildingIndex(laid));
    expect(roads.groundAt(-20, 61.2)).toBe(heightfield.heightAt(-20, 61.2)); // on the lane, far from every other road
    laid.r.forEach((r, ri) => {
      if (r.laid) expect([sides[ri].left.sidewalk, sides[ri].right.sidewalk]).toEqual(['absent', 'absent']);
    });
  });

  it('keeps every road where it was in the list, and the lane out of the square joined to the piece that is laid', () => {
    expect(laid.r.slice(0, mapped.r.length).map(r => r.i)).toEqual(mapped.r.map(r => r.i));
    const [inner, outer] = laid.r.filter(r => r.i === 1067896706);
    expect(inner.laid).toBe(true);
    expect(outer.laid).toBeUndefined();
    expect(outer.p.slice(0, 2)).toEqual(inner.p.slice(-2));
    expect(mapped.r.some(r => r.laid)).toBe(false); // the data as mapped is left alone
  });
});
