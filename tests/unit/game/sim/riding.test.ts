import { describe, expect, it } from 'vitest';
import { Keeper, takeMount } from '#game/sim/riding';

describe('takeMount', () => {
  it('is theft from someone in the village, and makes the mount yours', () => {
    const m = { keeper: Keeper.VILLAGE as Keeper };
    expect(takeMount(m)).toBe(true);
    expect(m.keeper).toBe('player');
  });

  it('is no crime on a wild animal nobody keeps (#55: a moose, a wild horse)', () => {
    const m = { keeper: Keeper.NOBODY as Keeper };
    expect(takeMount(m)).toBe(false);
    expect(m.keeper).toBe('player');
  });

  it('is no theft the second time: it is already yours', () => {
    const m = { keeper: Keeper.PLAYER as Keeper };
    expect(takeMount(m)).toBe(false);
    expect(m.keeper).toBe('player');
  });
});
