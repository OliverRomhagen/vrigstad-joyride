import { describe, expect, it } from 'vitest';
import {
  AppearancePart,
  Bottom,
  Build,
  DEFAULT_APPEARANCE,
  Face,
  Hair,
  Hat,
  PART_OPTIONS,
  parseAppearance,
  Skin,
  setPart,
  Top,
} from '#game/sim/appearance';

describe('setPart', () => {
  it('changes one part and leaves the others as they were', () => {
    const look = setPart(DEFAULT_APPEARANCE, AppearancePart.HAT, Hat.CAP);
    expect(look.hat).toBe('cap');
    expect({ ...look, hat: Hat.NONE }).toEqual(DEFAULT_APPEARANCE);
  });

  it('rejects an option that belongs to another part', () => {
    // @ts-expect-error jeans are a bottom, not a hat (the check is at compile time)
    setPart(DEFAULT_APPEARANCE, AppearancePart.HAT, Bottom.JEANS);
  });

  it('does not mutate the look it was given', () => {
    const look = { ...DEFAULT_APPEARANCE };
    setPart(look, AppearancePart.HAIR, Hair.LONG);
    expect(look.hair).toBe('short');
  });
});

describe('parseAppearance', () => {
  it('returns the default for nothing saved', () => {
    expect(parseAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance('cap')).toEqual(DEFAULT_APPEARANCE);
  });

  it('keeps every valid saved option', () => {
    // Every part away from its default, so dropping any one of them from the save would fail this test.
    const saved = {
      build: Build.BROAD,
      skin: Skin.DARK,
      face: Face.LONG,
      hair: Hair.LONG,
      top: Top.JACKET,
      bottom: Bottom.SHORTS,
      hat: Hat.CAP,
    };
    expect(parseAppearance(saved)).toEqual(saved);
  });

  it('falls back to the default for an unknown option, and keeps the rest', () => {
    const look = parseAppearance({ build: 'giant', hat: Hat.CAP });
    expect(look.build).toBe(DEFAULT_APPEARANCE.build);
    expect(look.hat).toBe('cap');
  });

  it('lists every part, so a new one is never missing from a save', () => {
    expect(Object.keys(DEFAULT_APPEARANCE).sort()).toEqual(Object.keys(PART_OPTIONS).sort());
  });
});
