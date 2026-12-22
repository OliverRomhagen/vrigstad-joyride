// Tyre smoke (#465): the colour of the smoke a drifting car's rear wheels throw. The drift smoke exists (render/drift-fx.ts); this
// only picks its colour. The garage can't drift, so the try-on is a short puff burst at the rear wheels (not built yet).
import { PART_FITTING_TYPES, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

/** The option ids, which the smoke's colours are looked up by. */
const SMOKE_IDS = { BLUE: 'blue', PINK: 'pink', GREEN: 'green', YELLOW: 'yellow' } as const;

/** The sRGB hex of the smoke each option throws, by option id. */
export const SMOKE_COLOURS: Readonly<Record<string, number>> = {
  [SMOKE_IDS.BLUE]: 0x4aa8ff,
  [SMOKE_IDS.PINK]: 0xff6fb5,
  [SMOKE_IDS.GREEN]: 0x5fdc6a,
  [SMOKE_IDS.YELLOW]: 0xffe14a,
};

export const SMOKE: PartShelf = {
  slot: PART_SLOTS.SMOKE,
  label: 'Däckrök',
  tab: PART_TABS.SPECIAL,
  view: SHOWROOM_VIEWS.WHEEL,
  pelle: '”Rök? Jaså, du vill ha färg på gummit. Det går, det luktar bara lite mer.”',
  stock: { name: 'Vanlig', help: 'Grey tyre smoke, as it comes' },
  options: [
    { id: SMOKE_IDS.BLUE, name: 'Blå', help: 'Blue smoke when you drift', kr: 300, raggar: 2 },
    { id: SMOKE_IDS.PINK, name: 'Rosa', help: 'Pink smoke when you drift', kr: 300, raggar: 2 },
    { id: SMOKE_IDS.GREEN, name: 'Grön', help: 'Green smoke when you drift', kr: 300, raggar: 2 },
    { id: SMOKE_IDS.YELLOW, name: 'Gul', help: 'Yellow smoke when you drift', kr: 300, raggar: 2 },
  ],
  fits: type => PART_FITTING_TYPES.includes(type), // the civilian cars with a rear axle that slides: not the police car (turned away), the tractor or the crosser
  done: '”Nu ryker det i alla regnbågens färger. Kör försiktigt, hörru.”',
};
