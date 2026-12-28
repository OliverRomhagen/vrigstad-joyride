// Horns (#465): Plåt-Pelle swaps the car's own horn for one to show off with. Heard only: H sounds it (audio/horn-sound.ts), the sound
// is looked up by the option's id (hornSoundFor, sim/sounds/library.ts), and picking one on the shelf honks it once so you hear it
// before you pay. Every type that has a horn of its own but the police car, which he turns away; the tractor too, since a moo on a
// John Deere is the best joke on the shelf.
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { HORN_PARTS } from '#game/sim/sounds/horns';
import type { CarType } from '#game/sim/vehicle-spec';

/** The types the shelf fits: those with a horn to swap, less the police car. The sound library's horns can't be imported here (the
 * library reaches the cars, which reach this catalogue), so a unit test holds the two together. */
export const HORN_TYPES: readonly CarType[] = ['volvo', 'saab', 'epa', 'traktor'];

export const HORN: PartShelf = {
  slot: PART_SLOTS.HORN,
  label: 'Signalhorn',
  tab: PART_TABS.SPECIAL,
  view: SHOWROOM_VIEWS.FRONT,
  pelle: '”Tuta? Fabrikstutan låter som en get med snuva. Ja har några i lådan som folk faktiskt vänder sig om för.”',
  stock: { name: 'Fabrikens', help: 'The horn the car came with' },
  options: [
    {
      id: HORN_PARTS.CUCARACHA,
      name: 'La Cucaracha',
      help: 'Five trumpets play the tune through on every press',
      kr: 800,
      raggar: 3,
    },
    { id: HORN_PARTS.COW, name: 'Kossan', help: 'A moo for as long as you hold H', kr: 350, raggar: 2 },
  ],
  fits: type => HORN_TYPES.includes(type),
  done: '”Sådär. Prova på Torget, men inte utanför kyrkan under gudstjänsten.”',
};
