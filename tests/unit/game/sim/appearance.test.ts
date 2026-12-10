import { describe, expect, it } from 'vitest';
import {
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
    const look = setPart(DEFAULT_APPEARANCE, 'hat', Hat.CAP);
    expect(look.hat).toBe('cap');
    expect({ ...look, hat: Hat.NONE }).toEqual(DEFAULT_APPEARANCE);
  });

  it('does not mutate the look it was given', () => {
    const look = { ...DEFAULT_APPEARANCE };
    setPart(look, 'hair', Hair.LONG);
    expect(look.hair).toBe('short');
  });
});

describe('parseAppearance', () => {
  it('returns the default for nothing saved', () => {
    expect(parseAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance('cap')).toEqual(DEFAULT_APPEARANCE);
  });

  it('keeps every valid saved option', () => {
    const saved = {
      ...DEFAULT_APPEARANCE,
      build: Build.BROAD,
      skin: Skin.DARK,
      face: Face.LONG,
      top: Top.JACKET,
      bottom: Bottom.SHORTS,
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
