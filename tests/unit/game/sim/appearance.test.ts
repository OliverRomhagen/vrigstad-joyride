import { describe, expect, it } from 'vitest';
import { DEFAULT_APPEARANCE, PART_OPTIONS, parseAppearance, setPart } from '#game/sim/appearance';

describe('setPart', () => {
  it('changes one part and leaves the others as they were', () => {
    const look = setPart(DEFAULT_APPEARANCE, 'hat', 'cap');
    expect(look.hat).toBe('cap');
    expect({ ...look, hat: 'none' }).toEqual(DEFAULT_APPEARANCE);
  });

  it('does not mutate the look it was given', () => {
    const look = { ...DEFAULT_APPEARANCE };
    setPart(look, 'hair', 'long');
    expect(look.hair).toBe('short');
  });
});

describe('parseAppearance', () => {
  it('returns the default for nothing saved', () => {
    expect(parseAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance('cap')).toEqual(DEFAULT_APPEARANCE);
  });

  it('keeps every valid saved option', () => {
    const saved = { ...DEFAULT_APPEARANCE, build: 'broad', top: 'jacket' };
    expect(parseAppearance(saved)).toEqual(saved);
  });

  it('falls back to the default for an unknown option, and keeps the rest', () => {
    const look = parseAppearance({ build: 'giant', hat: 'cap' });
    expect(look.build).toBe(DEFAULT_APPEARANCE.build);
    expect(look.hat).toBe('cap');
  });

  it('lists every part, so a new one is never missing from a save', () => {
    expect(Object.keys(DEFAULT_APPEARANCE).sort()).toEqual(Object.keys(PART_OPTIONS).sort());
  });
});
