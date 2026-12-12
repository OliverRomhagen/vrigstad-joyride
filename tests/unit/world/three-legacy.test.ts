import { describe, expect, it } from 'vitest';
import { ColourCache, col } from '#world/three-legacy';

describe('the colour cache', () => {
  it('converts a colour as col() does', () => {
    const colours = new ColourCache();
    expect(colours.get('#b5463a').getHex()).toBe(col('#b5463a').getHex());
  });

  it('converts each colour once, and gives it again for the same colour', () => {
    const colours = new ColourCache(),
      red = colours.get('#b5463a');
    expect(colours.get('#b5463a')).toBe(red);
    expect(colours.get('#3a3a3a')).not.toBe(red);
  });
});
