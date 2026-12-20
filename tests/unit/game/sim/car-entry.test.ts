import { describe, expect, it } from 'vitest';
import {
  CarEntryMode,
  CLIMB_S,
  climbShares,
  DOOR_OPEN_S,
  DOOR_SHUT_S,
  doorShare,
  outsideCar,
} from '#game/sim/car-entry';

const shares = (mode: CarEntryMode, t: number) => climbShares(mode, t, { walk: 0, climb: 0 });

describe('the climb into a car and out of it', () => {
  it('swings the door open, holds it while the body passes, and slams it shut at the end', () => {
    expect(doorShare(0)).toBe(0);
    expect(doorShare(DOOR_OPEN_S / 2)).toBeGreaterThan(0);
    expect(doorShare(DOOR_OPEN_S)).toBe(1);
    expect(doorShare(CLIMB_S)).toBe(1);
    expect(doorShare(DOOR_SHUT_S)).toBe(0);
    expect(doorShare(DOOR_SHUT_S + 1)).toBe(0);
    // it shuts faster the nearer it is to shut: a slam, not an easing in
    const step = (DOOR_SHUT_S - CLIMB_S) / 4,
      early = doorShare(CLIMB_S) - doorShare(CLIMB_S + step),
      late = doorShare(DOOR_SHUT_S - step) - doorShare(DOOR_SHUT_S);
    expect(late).toBeGreaterThan(early);
  });

  it('getting in, steps to the opening, then climbs in and is out of sight once past the pillar, before the door shuts', () => {
    expect(shares(CarEntryMode.ENTER, 0)).toEqual({ walk: 0, climb: 0 });
    expect(shares(CarEntryMode.ENTER, CLIMB_S)).toEqual({ walk: 1, climb: 1 });
    expect(outsideCar(shares(CarEntryMode.ENTER, 0).climb)).toBe(true);
    expect(outsideCar(shares(CarEntryMode.ENTER, CLIMB_S).climb)).toBe(false);
    // the door is still open as the body goes in: it shuts only after
    let hiddenAt = 0;
    for (let t = 0; t <= CLIMB_S && !hiddenAt; t += 0.005)
      if (!outsideCar(shares(CarEntryMode.ENTER, t).climb)) hiddenAt = t;
    expect(doorShare(hiddenAt)).toBe(1);
  });

  it('getting out, climbs out of the seat with the door open, then steps to where the game stood you', () => {
    expect(shares(CarEntryMode.EXIT, 0)).toEqual({ walk: 1, climb: 1 });
    expect(outsideCar(shares(CarEntryMode.EXIT, 0).climb)).toBe(false);
    expect(shares(CarEntryMode.EXIT, CLIMB_S)).toEqual({ walk: 0, climb: 0 });
    let shownAt = 0;
    for (let t = 0; t <= CLIMB_S && !shownAt; t += 0.005)
      if (outsideCar(shares(CarEntryMode.EXIT, t).climb)) shownAt = t;
    expect(shownAt).toBeGreaterThan(0);
    expect(doorShare(shownAt)).toBeGreaterThan(0.5);
  });
});
