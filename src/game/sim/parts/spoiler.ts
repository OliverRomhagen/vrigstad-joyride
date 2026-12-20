// Spoilers (#456): Plåt-Pelle's wings for the back. Looks only. Every civilian type whose models have a boot or a hatch to bolt
// one to (each such model has its seat in the registry's `kit`): the Volvo, the Saab and the EPA-traktor. Not the police car (he turns
// it away), the John Deere or the crosser (nowhere to put one).
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

const SPOILER_TYPES = ['volvo', 'saab', 'epa'];

/** The spoiler options' ids: the drawer (render/car-parts/spoiler.ts) draws each. */
export const SPOILERS = { LIP: 'lip', WELDED_WING: 'welded-wing', BIG_WING: 'big-wing' } as const;

export const SPOILER: PartShelf = {
  slot: PART_SLOTS.SPOILER,
  label: 'Spoiler',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.REAR,
  pelle: '”Spoiler? Den håller dej i backen. Eller ser i alla fall ut som den gör det.”',
  stock: { name: 'Original', help: 'Nothing on the back' },
  options: [
    { id: SPOILERS.LIP, name: 'Läppspoiler', help: 'A neat lip on the boot lid', kr: 250, raggar: 1 },
    { id: SPOILERS.WELDED_WING, name: 'Hemsvetsad vinge', help: 'Welded together in the shed', kr: 600, raggar: 2 },
    { id: SPOILERS.BIG_WING, name: 'Stor vinge', help: 'Seen from the next village', kr: 1100, raggar: 3 },
  ],
  fits: type => SPOILER_TYPES.includes(type),
  done: '”Där satt den. Lite sne, men det är stilen.”',
};
