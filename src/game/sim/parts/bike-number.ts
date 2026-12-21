// The crosser's start number (#1784), on its front and side number plates. A shelf has fixed options, so a few numbers are offered.
// Typing your own is a follow-up.
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

/** The numbers on offer: an option's id is `nr-` and the number. */
const BIKE_NUMBERS = [7, 13, 22, 69, 99] as const;

export const BIKE_NUMBER: PartShelf = {
  slot: PART_SLOTS.BIKE_NUMBER,
  label: 'Startnummer',
  tab: PART_TABS.PAINT,
  view: SHOWROOM_VIEWS.FRONT,
  pelle: '”Startnummer? Ingen kör utan. Ja har sju, tretton, tjugotvå, sextionio och nittionio i lådan.”',
  stock: { name: 'Original', help: 'Blank plates' },
  options: BIKE_NUMBERS.map(n => ({
    id: `nr-${n}`,
    name: `Nummer ${n}`,
    help: `Number ${n} on the front and side plates`,
    kr: 100,
    raggar: n === 69 ? 3 : 1,
  })),
  fits: type => type === 'crosser',
  done: '”Där satt den. Nu vet domarna vem som körde av banan.”',
};
