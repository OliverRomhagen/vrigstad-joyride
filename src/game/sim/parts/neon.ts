// Neon (#455): Plåt-Pelle's underglow. Looks only: a soft pool of colour on the road round the car (render/car-neon.ts), strongest at
// night. Every civilian type, the bike included (a pool under a motocross bike is narrow but it reads, and it is funny); not the police
// car, which he turns away. The glow is one batch over all the cars wearing it, so the slot's drawer on the model does nothing.
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { canBeDriven, specFor } from '#game/sim/vehicle-spec';

/** The option ids, which the glow's colours are looked up by (render/car-neon.ts). */
export const NEON_IDS = { BLUE: 'blue', PINK: 'pink', GREEN: 'green' } as const;

export const NEON: PartShelf = {
  slot: PART_SLOTS.NEON,
  label: 'Neon',
  tab: PART_TABS.SPECIAL,
  view: SHOWROOM_VIEWS.LOW,
  pelle: '”Neon under kärran? Då lyser du upp hela Vrigstad. Ja drar sladden på tio minuter.”',
  stock: { name: 'Inget', help: 'No glow under the car' },
  options: [
    { id: NEON_IDS.BLUE, name: 'Blått neon', help: 'A cold blue pool on the road', kr: 600, raggar: 2 },
    { id: NEON_IDS.PINK, name: 'Rosa neon', help: 'Hot pink, seen from the church', kr: 700, raggar: 3 },
    { id: NEON_IDS.GREEN, name: 'Grönt neon', help: 'Toxic green, nice at night', kr: 650, raggar: 2 },
  ],
  fits: type => type !== 'polis' && canBeDriven(specFor(type)) && !specFor(type).toy && !specFor(type).saddle, // a toy never comes to his workshop
  done: '”Nu lyser ho som en julgran! Kör försiktigt, så du inte bländar grannen.”',
};
