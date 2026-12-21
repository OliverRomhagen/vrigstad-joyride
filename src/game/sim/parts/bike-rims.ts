// The crosser's rims (#1784): its wheel has a rim mesh of its own, apart from the tyre, so the finish only colours the rim.
// Not the cars' `rims` shelf: that one is for the models with `trim_rim_*` meshes.
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

export const BIKE_RIMS: PartShelf = {
  slot: PART_SLOTS.BIKE_RIMS,
  label: 'Fälgar',
  tab: PART_TABS.PAINT,
  view: SHOWROOM_VIEWS.WHEEL,
  pelle: '”Fälgar på crossen? Svart, blåanodiserat eller silver. Ja har tagit av dom på värre.”',
  stock: { name: 'Original', help: 'The gold rims it came with' },
  options: [
    { id: 'black', name: 'Svart', help: 'Dark and low-key', kr: 250, raggar: 1 },
    { id: 'blue', name: 'Blåanodiserad', help: 'Anodised blue, as the factory teams run', kr: 450, raggar: 2 },
    { id: 'silver', name: 'Silver', help: 'Bare polished aluminium', kr: 300, raggar: 1 },
  ],
  fits: type => type === 'crosser',
  done: '”Nya fälgar! Åk inte i lera med dom första veckan.”',
};
