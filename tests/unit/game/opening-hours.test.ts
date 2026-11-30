import { describe, expect, it } from 'vitest';
import { DUSK_H, hourOf } from '../../../src/game/day-cycle';
import { isOpenAt, SKROTEN_HOURS } from '../../../src/game/opening-hours';

describe('opening hours', () => {
  it('is open from the moment it opens until the moment it closes', () => {
    const hours = { opensH: 9, closesH: 12.5 };
    expect([8.99, 9, 12.49, 12.5, 20].map(h => isOpenAt(hours, h))).toEqual([false, true, true, false, false]);
  });

  it('can be open over midnight', () => {
    const hours = { opensH: 20, closesH: 4 };
    expect([19.9, 20, 23.9, 0, 3.9, 4, 12].map(h => isOpenAt(hours, h))).toEqual([
      false,
      true,
      true,
      true,
      true,
      false,
      false,
    ]);
  });

  it('keeps Skroten open 8 to 17, and shut all through the night skip', () => {
    expect([7.99, 8, 16.99, 17].map(h => isOpenAt(SKROTEN_HOURS, h))).toEqual([false, true, true, false]);
    for (let night = 0; night <= 1; night += 0.1)
      expect(isOpenAt(SKROTEN_HOURS, hourOf({ hour: DUSK_H, night }))).toBe(false);
  });
});
