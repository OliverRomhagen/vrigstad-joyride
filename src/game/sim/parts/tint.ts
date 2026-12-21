// Window tint (#460): Plåt-Pelle's film for the glass. Every civilian type whose model has glass meshes (`glass_*`): the Volvo, the Saab
// and the EPA-traktor, as for the rims. Not the police car, and not the John Deere or the crosser, whose models have no glass of their own.
import { PART_SLOTS, PART_TABS, type PartShelf } from '../car-part-types';
import { SHOWROOM_VIEWS } from '../showroom-views';

const TINT_TYPES = ['volvo', 'saab', 'epa'];

export const TINT_OPTIONS = { LIGHT: 'light', DARK: 'dark', LIMO: 'limo' } as const;

export const TINT: PartShelf = {
  slot: PART_SLOTS.TINT,
  label: 'Rutor',
  tab: PART_TABS.PAINT,
  view: SHOWROOM_VIEWS.THREE_QUARTER,
  pelle: '”Tonat? Lätt, mörkt eller så mörkt att ingen ser vem som kör. Folk blir nyfikna.”',
  stock: { name: 'Original', help: 'The glass it came with' },
  options: [
    {
      id: TINT_OPTIONS.LIGHT,
      name: 'Lätt tonade',
      help: 'A little darker, still easy to see through',
      kr: 200,
      raggar: 1,
    },
    { id: TINT_OPTIONS.DARK, name: 'Mörkt tonade', help: 'Dark film all round', kr: 400, raggar: 2 },
    { id: TINT_OPTIONS.LIMO, name: 'Limousinmörka', help: 'Black as a hearse', kr: 650, raggar: 3 },
  ],
  fits: type => TINT_TYPES.includes(type),
  done: '”Där satt filmen. Nu ser ingen in, och du ser knappt ut.”',
};
