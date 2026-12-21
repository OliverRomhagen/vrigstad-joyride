// The crosser's graphics kit (#1784): a pattern over its shrouds and fenders, in the colour the plastics have.
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

export const BIKE_GRAPHICS: PartShelf = {
  slot: PART_SLOTS.BIKE_GRAPHICS,
  label: 'Grafikkit',
  tab: PART_TABS.PAINT,
  view: SHOWROOM_VIEWS.THREE_QUARTER,
  pelle: '”Grafikkit! Klistermärken i hela skiten. Håll dig borta från regnet tills limmet torkat.”',
  stock: { name: 'Original', help: 'No graphics' },
  options: [
    { id: 'stripes', name: 'Ränder', help: 'Two stripes along the shrouds', kr: 200, raggar: 1 },
    { id: 'flames', name: 'Flammor', help: 'Flames licking back from the front', kr: 350, raggar: 3 },
    { id: 'camo', name: 'Kamouflage', help: 'Hunting-club camo', kr: 300, raggar: 2 },
  ],
  fits: type => type === 'crosser',
  done: '”Klart! Nu har du fått dig lite stil.”',
};
