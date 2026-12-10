// What a person looks like (#18): one piece of plain data, for the player now and for NPCs and other players later.
// The option lists are placeholders until the wardrobe (#137) defines the real ones; a saved look is checked against
// them on load, so an option that is later removed falls back to the default instead of breaking the character.

export const PART_OPTIONS = {
  build: ['slim', 'average', 'broad'],
  skin: ['light', 'medium', 'dark'],
  face: ['round', 'long'],
  hair: ['short', 'long', 'bald'],
  top: ['tshirt', 'jacket'],
  bottom: ['jeans', 'shorts'],
  hat: ['none', 'cap'],
} as const;

export type AppearancePart = keyof typeof PART_OPTIONS;

/** One chosen option per part. */
export type Appearance = { [P in AppearancePart]: (typeof PART_OPTIONS)[P][number] };

export const DEFAULT_APPEARANCE: Appearance = {
  build: 'average',
  skin: 'medium',
  face: 'round',
  hair: 'short',
  top: 'tshirt',
  bottom: 'jeans',
  hat: 'none',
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
