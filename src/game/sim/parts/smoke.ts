// Tyre smoke (#465): the colour of the smoke a drifting car's rear wheels throw. The drift smoke exists (render/drift-fx.ts); this
// only picks its colour. The garage can't drift, so the try-on is a short puff burst at the rear wheels (not built yet).
import { PART_SLOTS, PART_TABS, type PartShelf } from '../car-part-types';
import { SHOWROOM_VIEWS } from '../showroom-views';

// the civilian cars with a rear axle that slides: not the police car (turned away), the tractor or the crosser
const SMOKE_TYPES = ['volvo', 'saab', 'epa'];

/** The sRGB hex of the smoke each option throws, by option id. */
export const SMOKE_COLOURS: Readonly<Record<string, number>> = {
  blue: 0x4aa8ff,
  pink: 0xff6fb5,
  green: 0x5fdc6a,
  yellow: 0xffe14a,
};

export const SMOKE: PartShelf = {
  slot: PART_SLOTS.SMOKE,
  label: 'Däckrök',
  tab: PART_TABS.SPECIAL,
  view: SHOWROOM_VIEWS.WHEEL,
  pelle: '”Rök? Jaså, du vill ha färg på gummit. Det går, det luktar bara lite mer.”',
  stock: { name: 'Vanlig', help: 'Grey tyre smoke, as it comes' },
  options: [
    { id: 'blue', name: 'Blå', help: 'Blue smoke when you drift', kr: 300, raggar: 2 },
    { id: 'pink', name: 'Rosa', help: 'Pink smoke when you drift', kr: 300, raggar: 2 },
    { id: 'green', name: 'Grön', help: 'Green smoke when you drift', kr: 300, raggar: 2 },
    { id: 'yellow', name: 'Gul', help: 'Yellow smoke when you drift', kr: 300, raggar: 2 },
  ],
  fits: type => SMOKE_TYPES.includes(type),
  done: '”Nu ryker det i alla regnbågens färger. Kör försiktigt, hörru.”',
};
