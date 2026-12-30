import { describe, expect, it } from 'vitest';
import { PANT_MACHINE_AT, PANT_STAND_AT } from '#game/pant';
import {
  CAN_REACH_M,
  CAN_SPOTS,
  CANS_A_DAY,
  CanPickup,
  canDayOf,
  canNear,
  cansLying,
  keepDay,
  layCansNear,
  pickUpCan,
  rollCans,
  TOMBURK,
  takeCan,
} from '#game/sim/cans';
import { countOf, give, Items, newInventory } from '#game/sim/inventory';
import { BuildingIndex } from '#world/buildings';
import type { WorldData } from '#world/data';
import { FURNITURE } from '#world/furniture/definitions';
import { placeFurniture } from '#world/furniture/placement';
import { Heightfield } from '#world/heightfield';
import { landmarkSolids, withLandmarks } from '#world/landmarks';
import { withShopsCut } from '#world/petrol-stations';
import { RaceTrackIndex } from '#world/race-track';
import { RoadNetwork } from '#world/roads';
import { Water } from '#world/water';
import raw from '../../../../data/vrigstad.json';
import { villageFurnitureInput } from '../../../../tools/furniture-report';

const items = new Items();
items.register(TOMBURK);
const DAY = canDayOf({ year: 2026, day: 363, utcOffsetH: 1 });
const spotsOf = (lying: readonly boolean[]) => lying.flatMap((on, i) => (on ? [CAN_SPOTS[i]!.id] : []));

describe('the day’s cans', () => {
  it('lays CANS_A_DAY of the spots, the same ones for every visit on the day', () => {
    const a = rollCans(DAY),
      b = rollCans(DAY);
    expect(cansLying(a)).toBe(CANS_A_DAY);
    expect(spotsOf(a.lyingBySpot)).toEqual(spotsOf(b.lyingBySpot));
    expect(a.crushedBySpot).toEqual(b.crushedBySpot);
  });

  it('lays other spots on another day', () => {
    const days = [DAY, DAY + 1, DAY + 2, DAY + 3].map(d => spotsOf(rollCans(d).lyingBySpot).join());
    expect(new Set(days).size).toBeGreaterThan(1);
  });

  it('crushes some of them, and not all', () => {
    const crushed = Array.from({ length: 20 }, (_, d) => rollCans(DAY + d).crushedBySpot).flat();
    expect(crushed.some(Boolean)).toBe(true);
    expect(crushed.every(Boolean)).toBe(false);
  });

  it('takes a can once a day: the spot stays empty until the next day rolls them again', () => {
    const field = rollCans(DAY),
      spot = field.lyingBySpot.indexOf(true);
    expect(takeCan(field, spot)).toBe(true);
    expect(takeCan(field, spot)).toBe(false);
    expect(keepDay(field, DAY)).toBe(false);
    expect(field.lyingBySpot[spot]).toBe(false);
    expect(cansLying(field)).toBe(CANS_A_DAY - 1);
    expect(keepDay(field, DAY + 1)).toBe(true);
    expect(cansLying(field)).toBe(CANS_A_DAY);
  });

  it('finds the nearest can within a step of you, and none further off or where one was taken', () => {
    const field = rollCans(DAY),
      spot = field.lyingBySpot.indexOf(true),
      { x, z } = CAN_SPOTS[spot]!;
    expect(canNear(field, x + CAN_REACH_M * 0.9, z)).toBe(spot);
    expect(canNear(field, x + CAN_REACH_M * 1.1, z)).toBe(-1);
    takeCan(field, spot);
    expect(canNear(field, x, z)).toBe(-1);
  });
});

describe('picking up a can', () => {
  it('puts it in your bag as you walk over it, and takes it off the ground', () => {
    const field = rollCans(DAY),
      inv = newInventory(),
      spot = field.lyingBySpot.indexOf(true),
      { x, z } = CAN_SPOTS[spot]!;
    expect(pickUpCan(field, items, inv, x, z)).toEqual({ result: CanPickup.TAKEN, spot });
    expect(countOf(inv, TOMBURK.id)).toBe(1);
    expect(pickUpCan(field, items, inv, x, z).result).toBe(CanPickup.NONE);
  });

  it('takes none from a roof or a bridge over it, as with the drops', () => {
    const field = rollCans(DAY),
      inv = newInventory(),
      spot = field.lyingBySpot.indexOf(true),
      { x, z } = CAN_SPOTS[spot]!;
    expect(pickUpCan(field, items, inv, x, z, 3).result).toBe(CanPickup.NONE);
    expect(field.lyingBySpot[spot]).toBe(true);
    expect(pickUpCan(field, items, inv, x, z, 1).result).toBe(CanPickup.TAKEN); // a jump's height still reaches it
  });

  it('leaves it lying when your bag is full of cans', () => {
    const field = rollCans(DAY),
      inv = newInventory(),
      spot = field.lyingBySpot.indexOf(true),
      { x, z } = CAN_SPOTS[spot]!;
    give(items, inv, TOMBURK.id, TOMBURK.max);
    expect(pickUpCan(field, items, inv, x, z)).toEqual({ result: CanPickup.FULL, spot });
    expect(field.lyingBySpot[spot]).toBe(true);
    expect(countOf(inv, TOMBURK.id)).toBe(20);
  });
});

/** how far (m) a can lies clear of a bench's or a bin's outline, so the camera sees it and not the seat over it */
const FURNITURE_CLEAR_M = 0.15;

describe('the spots', () => {
  it('have names of their own, kebab-case', () => {
    const ids = CAN_SPOTS.map(s => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(CAN_SPOTS.length).toBeGreaterThanOrEqual(15);
    expect(CAN_SPOTS.length).toBeGreaterThanOrEqual(CANS_A_DAY);
    expect(CAN_SPOTS.length).toBeLessThanOrEqual(32);
  });

  it('lie on open ground in the village: out of the houses, the solids and the water, and off the road and the track; the machine stands solid', () => {
    const D = withLandmarks(withShopsCut(raw as unknown as WorldData)),
      heightfield = new Heightfield(D),
      roads = new RoadNetwork(D, heightfield),
      buildings = new BuildingIndex(D),
      water = new Water(D, roads, { ground: heightfield }),
      track = new RaceTrackIndex(D.rc ?? [], heightfield),
      near = { d: 0, ri: -1 };
    for (const { p } of landmarkSolids()) buildings.addSolid(p);
    // and the spot in front of the pantmaskin, where E reaches it, is clear of it and of the house
    expect(buildings.collide({ x: PANT_STAND_AT.x, z: PANT_STAND_AT.z }, 0.3)).toBe(false);
    expect(buildings.collide({ x: PANT_MACHINE_AT.x, z: PANT_MACHINE_AT.z }, 0.1)).toBe(true);
    for (const s of CAN_SPOTS) {
      expect(buildings.contains(s.x, s.z), s.id).toBe(false);
      expect(buildings.collide({ x: s.x, z: s.z }, 0.4), s.id).toBe(false);
      expect(water.inWater(s.x, s.z), s.id).toBe(false);
      expect(roads.nearestRoad(s.x, s.z, near).d, s.id).toBeGreaterThan(1);
      expect(track.onTrack(s.x, s.z, 1), s.id).toBe(false);
    }
  });

  it('lie clear of the street furniture, mapped and generated: in front of a bench, never under its seat', () => {
    const { placements } = placeFurniture(villageFurnitureInput());
    for (const s of CAN_SPOTS)
      for (const p of placements) {
        const { widthM, depthM } = FURNITURE[p.kind],
          dx = s.x - p.x,
          dz = s.z - p.z;
        // in the piece's own frame: its front (+z) turned to (sin r, cos r), its width along (cos r, -sin r)
        const along = dx * Math.cos(p.rotationY) - dz * Math.sin(p.rotationY),
          out = dx * Math.sin(p.rotationY) + dz * Math.cos(p.rotationY);
        const under =
          Math.abs(along) < widthM / 2 + FURNITURE_CLEAR_M && Math.abs(out) < depthM / 2 + FURNITURE_CLEAR_M;
        expect(under, `${s.id} under ${p.id}`).toBe(false);
      }
  });

  it('lays a can at every spot near you that has none, for the pant mode', () => {
    const field = rollCans(DAY);
    for (let i = 0; i < field.lyingBySpot.length; i++) field.lyingBySpot[i] = false;
    expect(layCansNear(field, -8.9, 30.1, 80)).toBeGreaterThanOrEqual(4);
    expect(layCansNear(field, -8.9, 30.1, 80)).toBe(0);
  });
});
