import { describe, expect, it } from 'vitest';
import { Keeper, takeRide } from '#game/sim/riding';

describe('takeRide', () => {
  it('is theft from someone in the village, and makes the ride yours', () => {
    const r = { keeper: Keeper.VILLAGE as Keeper };
    expect(takeRide(r)).toBe(true);
    expect(r.keeper).toBe('player');
  });

  it('is no crime on a wild animal nobody keeps (#55: a moose, a wild horse)', () => {
    const r = { keeper: Keeper.NOBODY as Keeper };
    expect(takeRide(r)).toBe(false);
    expect(r.keeper).toBe('player');
  });

  it('is no theft the second time: it is already yours', () => {
    const r = { keeper: Keeper.PLAYER as Keeper };
    expect(takeRide(r)).toBe(false);
    expect(r.keeper).toBe('player');
  });
});
