// Rims (#454): Plåt-Pelle's wheels. Every civilian type whose model has rim parts to recolour: the Volvo, the Saab and the EPA-traktor
// (their models have `trim_rim_*` meshes). Not the police car (he turns it away), the John Deere (its wheels are one mesh, no rim to
// restyle) or the crosser (rim and tyre are one wheel mesh).
import { PART_SLOTS, PART_TABS, type PartShelf } from '../car-part-types';
import { SHOWROOM_VIEWS } from '../showroom-views';

const RIM_TYPES = ['volvo', 'saab', 'epa'];

export const RIMS: PartShelf = {
  slot: PART_SLOTS.RIMS,
  label: 'Fälgar',
  tab: PART_TABS.PAINT,
  view: SHOWROOM_VIEWS.WHEEL,
  pelle: '”Fälgar? Krom, guld eller svart. Ja skruvar på dom på en kvart.”',
  stock: { name: 'Original', help: 'The rims it came with' },
  options: [
    { id: 'chrome', name: 'Krom', help: 'Shines in the sun', kr: 350, raggar: 2 },
    { id: 'gold', name: 'Guld', help: 'Everyone sees you coming', kr: 500, raggar: 3 },
    { id: 'black', name: 'Svart', help: 'Dark and low-key', kr: 250, raggar: 1 },
  ],
  fits: type => RIM_TYPES.includes(type),
  done: '”Nya skor åt kärran! Nu syns du på långt håll.”',
};
