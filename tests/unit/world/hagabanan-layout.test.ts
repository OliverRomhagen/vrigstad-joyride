import { describe, expect, it } from 'vitest';
import { CLUB_BUILDINGS } from '../../../src/world/hagabanan-layout';

// the club's box, from its sports_centre polygon (#117 section 1)
const CLUB = { x0: 1200, x1: 1500, z0: 280, z1: 600 };

describe('the club buildings (Hagabanan)', () => {
  it('lists each building once, by name', () => {
    const names = CLUB_BUILDINGS.map(b => b.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('keeps every building inside the club box', () => {
    for (const b of CLUB_BUILDINGS) {
      expect(b.x).toBeGreaterThanOrEqual(CLUB.x0);
      expect(b.x).toBeLessThanOrEqual(CLUB.x1);
      expect(b.z).toBeGreaterThanOrEqual(CLUB.z0);
      expect(b.z).toBeLessThanOrEqual(CLUB.z1);
    }
  });
});
