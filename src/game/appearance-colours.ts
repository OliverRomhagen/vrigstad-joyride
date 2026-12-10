// The look as the colours the person model takes today (#18): the player's top, bottom and hair. Pure: strings, no
// three.js, so the mapping is unit-tested. Skin, build, face and hat are kept in the look but not drawn yet; the model
// has no part for them. The colours are placeholders until the wardrobe (#137) and real models set them.
import type { Appearance } from './sim/appearance';

export interface LookColours {
  shirt: string;
  pants: string;
  /** null for no hair on the model (bald) */
  hair: string | null;
}

const TOP_COLOUR = { tshirt: '#f2c230', jacket: '#3b5b3a' } as const;
const BOTTOM_COLOUR = { jeans: '#2b3a55', shorts: '#8a7a5c' } as const;
const HAIR_COLOUR = { short: '#3a2a1a', long: '#6b4a2a', bald: null } as const;

/** The colours of the person model for a look. */
export function lookColours(look: Appearance): LookColours {
  return {
    shirt: TOP_COLOUR[look.top],
    pants: BOTTOM_COLOUR[look.bottom],
    hair: HAIR_COLOUR[look.hair],
  };
}
