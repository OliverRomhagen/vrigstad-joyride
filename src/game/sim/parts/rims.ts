// Rims (#454): Plåt-Pelle's wheels. Every civilian type whose model has rim parts to recolour: the Volvo, the Saab and the EPA-traktor
// (their models have `trim_rim_*` meshes). Not the police car (he turns it away), the John Deere (its wheels are one mesh, no rim to
// restyle) or the crosser (rim and tyre are one wheel mesh).
import { PART_FITTING_TYPES, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

/** The rims' option ids, which their drawer looks the finish up by (render/car-parts/rims.ts). */
export const RIM_FINISHES = { CHROME: 'chrome', GOLD: 'gold', BLACK: 'black' } as const;
export type RimFinish = (typeof RIM_FINISHES)[keyof typeof RIM_FINISHES];

export const RIMS: PartShelf = {
  slot: PART_SLOTS.RIMS,
  label: 'Fälgar',
  tab: PART_TABS.PAINT,
  view: SHOWROOM_VIEWS.WHEEL,
  pelle: '”Fälgar? Krom, guld eller svart. Ja skruvar på dom på en kvart.”',
  stock: { name: 'Original', help: 'The rims it came with' },
  options: [
    { id: RIM_FINISHES.CHROME, name: 'Krom', help: 'Shines in the sun', kr: 350, raggar: 2 },
    { id: RIM_FINISHES.GOLD, name: 'Guld', help: 'Everyone sees you coming', kr: 500, raggar: 3 },
    { id: RIM_FINISHES.BLACK, name: 'Svart', help: 'Dark and low-key', kr: 250, raggar: 1 },
  ],
  fits: type => PART_FITTING_TYPES.includes(type),
  done: '”Nya skor åt kärran! Nu syns du på långt håll.”',
};
