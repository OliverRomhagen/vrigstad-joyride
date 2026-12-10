// What a person looks like (#18): one piece of plain data, for the player now and for NPCs and other players later.
// The option lists are placeholders until the wardrobe (#137) defines the real ones; a saved look is checked against
// them on load, so an option that is later removed falls back to the default instead of breaking the character.

export const Build = { SLIM: 'slim', AVERAGE: 'average', BROAD: 'broad' } as const;
export const Skin = { LIGHT: 'light', MEDIUM: 'medium', DARK: 'dark' } as const;
export const Face = { ROUND: 'round', LONG: 'long' } as const;
export const Hair = { SHORT: 'short', LONG: 'long', BALD: 'bald' } as const;
export const Top = { TSHIRT: 'tshirt', JACKET: 'jacket' } as const;
export const Bottom = { JEANS: 'jeans', SHORTS: 'shorts' } as const;
export const Hat = { NONE: 'none', CAP: 'cap' } as const;

export const PART_OPTIONS = {
  build: Object.values(Build),
  skin: Object.values(Skin),
  face: Object.values(Face),
  hair: Object.values(Hair),
  top: Object.values(Top),
  bottom: Object.values(Bottom),
  hat: Object.values(Hat),
};

export type AppearancePart = keyof typeof PART_OPTIONS;

/** One chosen option per part. */
export type Appearance = { [P in AppearancePart]: (typeof PART_OPTIONS)[P][number] };

export const DEFAULT_APPEARANCE: Appearance = {
  build: Build.AVERAGE,
  skin: Skin.MEDIUM,
  face: Face.ROUND,
  hair: Hair.SHORT,
  top: Top.TSHIRT,
  bottom: Bottom.JEANS,
  hat: Hat.NONE,
};

/** A copy of the look with one part changed; the look itself is never mutated. */
export function setPart<P extends AppearancePart>(look: Appearance, part: P, option: Appearance[P]): Appearance {
  return { ...look, [part]: option };
}

/**
 * Reads a saved look. Anything that isn't a known option for its part falls back to the default for that part, so a
 * damaged or out-of-date save can't put an unknown option on the character.
 */
export function parseAppearance(saved: unknown): Appearance {
  const look: Appearance = { ...DEFAULT_APPEARANCE };
  if (typeof saved !== 'object' || saved === null) return look;
  for (const part of Object.keys(PART_OPTIONS) as AppearancePart[]) {
    const value = (saved as Record<string, unknown>)[part];
    if ((PART_OPTIONS[part] as readonly unknown[]).includes(value)) {
      (look as Record<AppearancePart, unknown>)[part] = value;
    }
  }
  return look;
}
