// Vinyls (#461): camouflage and honest rust, laid over the body and following its shape (render/car-parts/vinyl.ts). Plain data.
import { PART_FITTING_TYPES, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

export const VINYL_IDS = { CAMO: 'camo', RUST: 'rust' } as const;

export const VINYL: PartShelf = {
  slot: PART_SLOTS.VINYL,
  label: 'Vinyl',
  tab: PART_TABS.PAINT,
  view: SHOWROOM_VIEWS.THREE_QUARTER,
  pelle: '”Kamouflage så ingen ser dig i skogen. Eller rost, den har jag ändå i överflöd.”',
  stock: { name: 'Ingen', help: 'The paint, as it is' },
  options: [
    { id: VINYL_IDS.CAMO, name: 'Kamouflage', help: 'Green and brown blotches', kr: 450, raggar: 2 },
    // priced at the least his till takes (REPAIR_MIN_KR in economy.ts, which this can't import: economy reads the parts): he throws it in
    { id: VINYL_IDS.RUST, name: 'Rost', help: 'Honest rust on sills, roof and bonnet', kr: 50, raggar: 2 },
  ],
  fits: type => PART_FITTING_TYPES.includes(type),
  done: '”Rosten? Den hade jag liggande. Femti spänn, då slipper jag köra bort den.”',
};
