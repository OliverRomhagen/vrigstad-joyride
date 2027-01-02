import { describe, expect, it } from 'vitest';
import { FurnitureCode, type FurniturePoint, type WorldData } from '#world/data';
import { BUS_BAY_GAP_M, busBay } from '#world/furniture/bus-stops';
import { BUS_SHELTER } from '#world/furniture/definitions';

// a shelter whose long side runs east-west at the origin, and its stop 6 m south of it, where the bus stands
const world = (fu: WorldData['fu']) => ({ fu }) as WorldData;
const stop = { i: 7, k: FurnitureCode.BUS_STOP, x: 2, z: 6 };
const shelter: FurniturePoint = { i: 8, e: 'w', k: FurnitureCode.BUS_SHELTER, x: 0, z: 0, d: 90 };

describe('busBay', () => {
  it('stands out from the open front, towards the stop, with the shelter on the right', () => {
    const bay = busBay(world([stop, shelter]), 7);
    expect(bay?.x).toBeCloseTo(0);
    expect(bay?.z).toBeCloseTo(BUS_SHELTER.depthM / 2 + BUS_BAY_GAP_M);
    // south of an east-west shelter, a bus with it on its right heads west: -π/2
    expect(bay?.h).toBeCloseTo(-Math.PI / 2);
  });

  it('heads east on the north side', () => {
    const bay = busBay(world([{ ...stop, z: -6 }, shelter]), 7);
    expect(bay?.z).toBeCloseTo(-(BUS_SHELTER.depthM / 2 + BUS_BAY_GAP_M));
    expect(bay?.h).toBeCloseTo(Math.PI / 2);
  });

  it('is null for a stop with no shelter, or one that is not mapped', () => {
    expect(busBay(world([stop]), 7)).toBeNull();
    expect(busBay(world([stop, { ...shelter, d: undefined }]), 7)).toBeNull();
    expect(busBay(world([stop, shelter]), 99)).toBeNull();
  });
});
