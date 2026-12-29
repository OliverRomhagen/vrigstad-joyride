// Exhausts (#458): what comes out of the back, or the side, of the car. Each is heard too, the car's own engine a step louder
// and rougher than the one before it, and the straight pipe pops (#1819, sim/sounds/exhaust.ts). The same types as the
// spoilers: the Volvo, the Saab and the EPA-traktor, whose models have a place for them (each has its anchors in the
// registry's `kit`).
import { PART_FITTING_TYPES, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

/** The exhaust options' ids: the drawer (render/car-parts/exhaust.ts) draws each. */
export const EXHAUSTS = { CHROME_TIP: 'chrome-tip', TWIN: 'twin', SIDE: 'side', KANON: 'kanon' } as const;

export const EXHAUST: PartShelf = {
  slot: PART_SLOTS.EXHAUST,
  label: 'Avgassystem',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.REAR_LOW,
  pelle: '”Ljuddämpare? Jag har tagit bort den. Ja menar, jag har en bättre.”',
  stock: { name: 'Original', help: 'The pipe it left the factory with' },
  options: [
    { id: EXHAUSTS.CHROME_TIP, name: 'Kromspets', help: 'A shiny tip on the stock pipe', kr: 150, raggar: 1 },
    { id: EXHAUSTS.TWIN, name: 'Dubbla rör', help: 'One pipe each side of the bumper', kr: 500, raggar: 2 },
    { id: EXHAUSTS.SIDE, name: 'Sidorör', help: 'Pipes under the doors', kr: 800, raggar: 3 },
    { id: EXHAUSTS.KANON, name: 'Kanonrör', help: 'A straight pipe as wide as a drainpipe', kr: 1000, raggar: 3 },
  ],
  fits: type => PART_FITTING_TYPES.includes(type),
  done: '”Nu hör dom dej i Rydaholm. Utan att ha hört dej.”',
};
