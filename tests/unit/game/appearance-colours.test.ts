import { describe, expect, it } from 'vitest';
import { lookColours } from '#game/appearance-colours';
import { DEFAULT_APPEARANCE, setPart } from '#game/sim/appearance';

describe('lookColours', () => {
  it('gives the default look its colours', () => {
    expect(lookColours(DEFAULT_APPEARANCE)).toEqual({ shirt: '#f2c230', pants: '#2b3a55', hair: '#3a2a1a' });
  });

  it('takes the top, bottom and hair colours from the look', () => {
    const look = setPart(setPart(setPart(DEFAULT_APPEARANCE, 'top', 'jacket'), 'bottom', 'shorts'), 'hair', 'long');
    expect(lookColours(look)).toEqual({ shirt: '#3b5b3a', pants: '#8a7a5c', hair: '#6b4a2a' });
  });

  it('gives no hair colour for a bald look', () => {
    expect(lookColours(setPart(DEFAULT_APPEARANCE, 'hair', 'bald')).hair).toBeNull();
  });

  it('ignores the parts the model cannot draw yet', () => {
    const look = setPart(setPart(DEFAULT_APPEARANCE, 'skin', 'dark'), 'hat', 'cap');
    expect(lookColours(look)).toEqual(lookColours(DEFAULT_APPEARANCE));
  });
});
