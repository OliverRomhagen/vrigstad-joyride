import { describe, expect, it } from 'vitest';
import { Item } from '#game/sim/items';
import { PLAYABLE_ORDER, PLAYABLES, Playable, parsePlayable } from '#game/sim/playable';

describe('parsePlayable', () => {
  it('reads a character by id, in any case', () => {
    expect(parsePlayable('conny')).toBe('conny');
    expect(parsePlayable(' Kaparen ')).toBe('kaparen');
  });

  it('plays you for none or an id that is no character', () => {
    expect(parsePlayable(null)).toBe('you');
    expect(parsePlayable('')).toBe('you');
    expect(parsePlayable('plat-pelle')).toBe('you');
  });
});

describe('PLAYABLES', () => {
  it('lists you first, then each character once', () => {
    expect(PLAYABLE_ORDER[0]).toBe('you');
    expect(new Set(PLAYABLE_ORDER).size).toBe(PLAYABLE_ORDER.length);
  });

  it('starts Conny and lillebror in their kits, and you and Kaparen in nothing', () => {
    expect(PLAYABLES[Playable.CONNY].kit).toBe(Item.RAKETEN);
    expect(PLAYABLES[Playable.LILLEBROR].kit).toBe(Item.DOJORNA);
    expect(PLAYABLES[Playable.YOU].kit).toBeNull();
    expect(PLAYABLES[Playable.KAPAREN].kit).toBeNull();
  });
});
