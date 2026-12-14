import { describe, expect, it } from 'vitest';
import { lookColours, SKIN } from '#game/appearance-colours';
import { AppearancePart, Bottom, DEFAULT_APPEARANCE, Hair, Hat, Skin, setPart, Top } from '#game/sim/appearance';

describe('lookColours', () => {
  it('gives the default look its colours', () => {
    expect(lookColours(DEFAULT_APPEARANCE)).toEqual({ shirt: '#f2c230', pants: '#2b3a55', hair: '#5a4632' });
  });

  it('takes the top, bottom and hair colours from the look', () => {
    const look = setPart(
      setPart(setPart(DEFAULT_APPEARANCE, AppearancePart.TOP, Top.JACKET), AppearancePart.BOTTOM, Bottom.SHORTS),
      AppearancePart.HAIR,
      Hair.LONG,
    );
    expect(lookColours(look)).toEqual({ shirt: '#3b5b3a', pants: '#8a7a5c', hair: '#6b4a2a' });
  });

  it("paints a bald look's hair box in the skin, as the model always draws it", () => {
    expect(lookColours(setPart(DEFAULT_APPEARANCE, AppearancePart.HAIR, Hair.BALD)).hair).toBe(SKIN);
  });

  it('ignores the parts the model cannot draw yet', () => {
    const look = setPart(setPart(DEFAULT_APPEARANCE, AppearancePart.SKIN, Skin.DARK), AppearancePart.HAT, Hat.CAP);
    expect(lookColours(look)).toEqual(lookColours(DEFAULT_APPEARANCE));
  });
});
