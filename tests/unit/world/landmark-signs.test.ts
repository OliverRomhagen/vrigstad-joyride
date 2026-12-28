import { describe, expect, it } from 'vitest';
import type { WorldData } from '#world/data';
import { withLandmarkSigns } from '#world/landmark-signs';
import { CHURCH, FOUNDRY, LANDMARKS, landmarkPoint, landmarksByBuilding, TORGET_8 } from '#world/landmarks';
import { SIGN_DEPTH_M, type Sign } from '#world/signage';
import raw from '../../../data/vrigstad.json';

const { b } = raw as unknown as WorldData;
const flat = { heightAt: () => 0 };
const buildingOf = (l: (typeof LANDMARKS)[number]) => [...landmarksByBuilding(b)].find(([, m]) => m === l)![0];
const planned = (building: number) => ({ building, text: 'Planned' }) as Sign;

describe('withLandmarkSigns', () => {
  it('drops the planned signs only on the landmarks that have their own', () => {
    const onChurch = planned(buildingOf(CHURCH)), // a landmark with no signs
      elsewhere = planned(-2),
      signs = withLandmarkSigns([planned(buildingOf(FOUNDRY)), onChurch, elsewhere], b, flat);
    expect(signs.filter(s => s.text === 'Planned')).toEqual([onChurch, elsewhere]);
    expect(signs).toHaveLength(2 + LANDMARKS.reduce((n, l) => n + (l.signs?.length ?? 0), 0));
  });

  it("hangs the pizzeria's sign on the corner's north wall, not beside the hairdresser's on the street", () => {
    // by the corner house's own signs, not their words: the pizzeria by the main road's sign says Pizzeria too
    const [pizzeria, hairdresser] = TORGET_8.signs!.map(
      own => withLandmarkSigns([], b, flat).find(s => s.text === own.text && s.small === own.small)!,
    );
    expect(pizzeria.nz).toBeLessThan(-0.99);
    expect(hairdresser.nx).toBeLessThan(-0.99);
  });

  it("hangs no signs for a landmark whose building isn't in the list", () => {
    const without = b.filter((_, i) => i !== buildingOf(FOUNDRY)),
      texts = withLandmarkSigns([], without, flat).map(s => s.text);
    expect(texts).not.toContain(FOUNDRY.signs![0].text);
    expect(texts.length).toBeGreaterThan(0);
  });

  it("hangs a landmark's sign on its wall, facing out from it as the building is turned", () => {
    // the foundry's sign on the west wall of its low part, 48.8 m along it and 0.9 m up
    const own = FOUNDRY.signs![0],
      sign = withLandmarkSigns([], b, flat).find(s => s.w === own.w && s.h === own.h && s.text === own.text)!,
      at = landmarkPoint(FOUNDRY, FOUNDRY.masses.low.u0 - SIGN_DEPTH_M, 48.8),
      origin = landmarkPoint(FOUNDRY, 0, 0),
      west = landmarkPoint(FOUNDRY, -1, 0);
    expect(own.wall).toBe('west');
    expect(sign.x).toBeCloseTo(at.x);
    expect(sign.z).toBeCloseTo(at.z);
    expect(sign.y).toBeCloseTo(0.9);
    expect(sign.nx).toBeCloseTo(west.x - origin.x);
    expect(sign.nz).toBeCloseTo(west.z - origin.z);
  });
});
