// The look as the colours the person model takes today (#18): the player's top, bottom and hair. Pure: strings, no
// three.js, so the mapping is unit-tested. Skin, build, face and hat are kept in the look but not mapped yet: the model
// paints skin (LookSlot.SKIN), but `personParts` hard-codes it and doesn't take it; it has no part for the rest. The
// colours are placeholders until the wardrobe (#137) and real models set them.
import { type Appearance, Bottom, Hair, Top } from './sim/appearance';

/** What a person wears, as personParts in src/game/render/models.ts takes it: the player and the pedestrians. */
export interface Look {
  shirt: string;
  pants: string;
  hair: string;
}

/** The skin everyone shares: people's faces and hands. */
export const SKIN = '#e2b796';
/** A second skin tone, so the village isn't one complexion: the character builder's dark skin and the drafted people's. */
export const SKIN_DARK = '#8d5a3b';
/** The model's hair colour today, and the short hair that matches it: the default look is the current look. */
export const DEFAULT_HAIR = '#5a4632';

const TOP_COLOUR = { [Top.TSHIRT]: '#f2c230', [Top.JACKET]: '#3b5b3a' } as const;
const BOTTOM_COLOUR = { [Bottom.JEANS]: '#2b3a55', [Bottom.SHORTS]: '#8a7a5c' } as const;
// the model always draws the hair box, so bald paints it in the skin, until the model can leave it off
const HAIR_COLOUR = { [Hair.SHORT]: DEFAULT_HAIR, [Hair.LONG]: '#6b4a2a', [Hair.BALD]: SKIN } as const;

/** The colours of the person model for a look. */
export function lookColours(look: Appearance): Look {
  return {
    shirt: TOP_COLOUR[look.top],
    pants: BOTTOM_COLOUR[look.bottom],
    hair: HAIR_COLOUR[look.hair],
  };
}
