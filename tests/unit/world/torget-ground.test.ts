import { describe, expect, it } from 'vitest';
import { HOME } from '#game/player';
import { Surface, type WorldData } from '#world/data';
import { pointInPolygon } from '#world/polygon';
import { TORGET_GROUND, withTorgetGround } from '#world/torget-ground';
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

  it('keeps every road where it was in the list, and the lane out of the square joined to the piece that is laid', () => {
    expect(laid.r.slice(0, mapped.r.length).map(r => r.i)).toEqual(mapped.r.map(r => r.i));
    const [inner, outer] = laid.r.filter(r => r.i === 1067896706);
    expect(inner.laid).toBe(true);
    expect(outer.laid).toBeUndefined();
    expect(outer.p.slice(0, 2)).toEqual(inner.p.slice(-2));
    expect(mapped.r.some(r => r.laid)).toBe(false); // the data as mapped is left alone
  });
});
