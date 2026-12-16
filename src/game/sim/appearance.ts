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

export const AppearancePart = {
  BUILD: 'build',
  SKIN: 'skin',
  FACE: 'face',
  HAIR: 'hair',
  TOP: 'top',
  BOTTOM: 'bottom',
  HAT: 'hat',
} as const;
export type AppearancePart = (typeof AppearancePart)[keyof typeof AppearancePart];

// Frozen, so nothing can add an option to the set that parseAppearance accepts.
export const PART_OPTIONS = Object.freeze({
  [AppearancePart.BUILD]: Object.freeze(Object.values(Build)),
  [AppearancePart.SKIN]: Object.freeze(Object.values(Skin)),
  [AppearancePart.FACE]: Object.freeze(Object.values(Face)),
  [AppearancePart.HAIR]: Object.freeze(Object.values(Hair)),
  [AppearancePart.TOP]: Object.freeze(Object.values(Top)),
  [AppearancePart.BOTTOM]: Object.freeze(Object.values(Bottom)),
  [AppearancePart.HAT]: Object.freeze(Object.values(Hat)),
});

/** One chosen option per part. Exported for the store, its first user. */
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

// A part and an option for that part, as one pair: a variable typed AppearancePart can't pair with the wrong option.
type PartChange = { [P in AppearancePart]: [part: P, option: Appearance[P]] }[AppearancePart];

/** A copy of the look with one part changed; the look itself is never mutated. */
export function setPart(look: Appearance, ...[part, option]: PartChange): Appearance {
  return { ...look, [part]: option };
}

/**
 * Reads a saved look. Anything that isn't a known option for its part falls back to the default for that part, so a
 * damaged or out-of-date save can't put an unknown option on the character.
 */
export function parseAppearance(saved: unknown): Appearance {
  const look: Appearance = { ...DEFAULT_APPEARANCE };
  if (typeof saved !== 'object' || saved === null) return look;
  for (const part of Object.values(AppearancePart)) {
    const value = (saved as Record<string, unknown>)[part];
    if ((PART_OPTIONS[part] as readonly unknown[]).includes(value)) {
      (look as Record<AppearancePart, unknown>)[part] = value;
    }
  }
  return look;
}
