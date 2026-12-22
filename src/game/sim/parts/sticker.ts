// Bumper stickers (#461): text on the back of the car, readable from behind (render/car-parts/sticker.ts). Plain data.
import { PART_FITTING_TYPES, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

export const STICKER_IDS = { ELK: 'elk', VRIGSTAD: 'vrigstad', RAGGARE: 'raggare' } as const;

/** What each sticker says, as printed on it. */
export const STICKER_TEXT: Readonly<Record<string, string>> = {
  [STICKER_IDS.ELK]: 'Jag bromsar för älgar',
  [STICKER_IDS.VRIGSTAD]: 'Vrigstad ♥',
  [STICKER_IDS.RAGGARE]: 'RAGGARE',
};

export const STICKER: PartShelf = {
  slot: PART_SLOTS.STICKER,
  label: 'Dekaler',
  tab: PART_TABS.PAINT,
  view: SHOWROOM_VIEWS.REAR,
  pelle: '”Dekaler på baken. Folk i kön ska ha nåt att läsa.”',
  stock: { name: 'Ingen', help: 'A clean back' },
  options: [
    { id: STICKER_IDS.ELK, name: 'Älgdekal', help: '“Jag bromsar för älgar”', kr: 100, raggar: 1 },
    { id: STICKER_IDS.VRIGSTAD, name: 'Vrigstad ♥', help: 'For the home village', kr: 120, raggar: 1 },
    { id: STICKER_IDS.RAGGARE, name: 'RAGGARE', help: 'In big letters across the back', kr: 150, raggar: 3 },
  ],
  fits: type => PART_FITTING_TYPES.includes(type),
  done: '”Sitter som berget. Tryck på den med tummen, så.”',
};
