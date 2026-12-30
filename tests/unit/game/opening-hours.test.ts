import { describe, expect, it } from 'vitest';
import { DUSK_H, hourOf } from '#game/day-cycle';
import { HEMKOP_HOURS, isOpenAt, isOpenOn, nextOpening, SKROTEN_HOURS, Weekday, weekdayOf } from '#game/opening-hours';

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

  it('is open all day from 0 to 24, and never when it opens and closes at the same hour', () => {
    expect([0, 12, 23.99].map(h => isOpenAt({ opensH: 0, closesH: 24 }, h))).toEqual([true, true, true]);
    expect([0, 12, 23.99].map(h => isOpenAt({ opensH: 8, closesH: 8 }, h))).toEqual([false, false, false]);
  });

  it('keeps Skroten open 8 to 17, and shut all through the night skip', () => {
    expect([7.99, 8, 16.99, 17].map(h => isOpenAt(SKROTEN_HOURS, h))).toEqual([false, true, true, false]);
    for (let night = 0; night <= 1; night += 0.1)
      expect(isOpenAt(SKROTEN_HOURS, hourOf({ hour: DUSK_H, night }))).toBe(false);
  });
});

describe("Hemköp's hours", () => {
  const open = (weekday: Weekday, hour: number) => isOpenOn(HEMKOP_HOURS, weekday, hour);

  it('keeps 09:00 to 19:00 on a weekday, from the moment it opens until the moment it closes', () => {
    for (const day of [Weekday.MONDAY, Weekday.WEDNESDAY, Weekday.FRIDAY])
      expect([8.99, 9, 18.99, 19].map(h => open(day, h))).toEqual([false, true, true, false]);
  });

  it('closes at 17:00 on a Saturday and keeps 11:00 to 15:00 on a Sunday', () => {
    expect([8.99, 9, 16.99, 17].map(h => open(Weekday.SATURDAY, h))).toEqual([false, true, true, false]);
    expect([9, 10.99, 11, 14.99, 15].map(h => open(Weekday.SUNDAY, h))).toEqual([false, false, true, true, false]);
  });

  it('says when it opens next: later today, or tomorrow once it has shut', () => {
    expect(nextOpening(HEMKOP_HOURS, Weekday.SUNDAY, 8)).toEqual({ inDays: 0, opensH: 11 });
    expect(nextOpening(HEMKOP_HOURS, Weekday.SATURDAY, 18)).toEqual({ inDays: 1, opensH: 11 }); // Sunday's late start
    expect(nextOpening(HEMKOP_HOURS, Weekday.SUNDAY, 16)).toEqual({ inDays: 1, opensH: 9 });
  });

  it("finds the weekday of a real clock's date, and takes the game's own day for a Monday", () => {
    expect(weekdayOf({ year: 2026, day: 363, utcOffsetH: 1 })).toBe(Weekday.TUESDAY); // 29 December 2026
    expect(weekdayOf({ year: 2026, day: 361, utcOffsetH: 1 })).toBe(Weekday.SUNDAY);
    expect(weekdayOf(undefined)).toBe(Weekday.MONDAY);
  });
});
