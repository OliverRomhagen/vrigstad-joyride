// The crosser's plastics (#1784): the fenders, shrouds, side panels and number plates in classic motocross colours, no brand names.
// Only the crosser (the Husqvarna's model has them as separate parts: render/car-parts/bike-look.ts). The white-and-blue option
// colours the panels blue too, as a two-tone bike; the others paint the shrouds and keep their panels dark.
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

export const BIKE_PLASTICS: PartShelf = {
  slot: PART_SLOTS.BIKE_PLASTICS,
  label: 'Plast',
  tab: PART_TABS.PAINT,
  view: SHOWROOM_VIEWS.THREE_QUARTER,
  pelle: '”Plast? Det spricker ju ändå första gången du ligger ner. Välj en färg så sätter ja dit nytt.”',
  stock: { name: 'Original', help: 'The bike’s own white and blue' },
  options: [
    { id: 'orange', name: 'Orange', help: 'Orange shrouds, black panels', kr: 300, raggar: 1 },
    { id: 'white-blue', name: 'Vit & blå', help: 'White plastics, blue panels and plates', kr: 300, raggar: 1 },
    { id: 'lime', name: 'Limegrön', help: 'Lime shrouds, black panels', kr: 350, raggar: 2 },
    { id: 'yellow', name: 'Gul', help: 'Yellow shrouds, black panels', kr: 300, raggar: 1 },
  ],
  fits: type => type === 'crosser',
  done: '”Nytt plast på! Nu ser dom dig på Hagabanan.”',
};
