// The look as the colours the person model takes today (#18): the player's top, bottom and hair. Pure: strings, no
// three.js, so the mapping is unit-tested. Skin, build, face and hat are kept in the look but not mapped yet: the model
// paints skin (LookSlot.SKIN), but `personParts` hard-codes it and doesn't take it; it has no part for the rest. The
// colours are placeholders until the wardrobe (#137) and real models set them.
import { type Appearance, Bottom, Hair, Top } from './sim/appearance';

export interface LookColours {
  shirt: string;
  pants: string;
  /** null for no hair on the model (bald) */
  hair: string | null;
}

/** The model's hair colour today, and the short hair that matches it: the default look is the current look. */
export const DEFAULT_HAIR = '#5a4632';

const TOP_COLOUR = { [Top.TSHIRT]: '#f2c230', [Top.JACKET]: '#3b5b3a' } as const;
const BOTTOM_COLOUR = { [Bottom.JEANS]: '#2b3a55', [Bottom.SHORTS]: '#8a7a5c' } as const;
const HAIR_COLOUR = { [Hair.SHORT]: DEFAULT_HAIR, [Hair.LONG]: '#6b4a2a', [Hair.BALD]: null } as const;

/** The colours of the person model for a look. */
export function lookColours(look: Appearance): LookColours {
  return {
    shirt: TOP_COLOUR[look.top],
    pants: BOTTOM_COLOUR[look.bottom],
    hair: HAIR_COLOUR[look.hair],
  };
}
