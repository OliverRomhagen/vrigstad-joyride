// Brakes (#462): stop shorter. Every vehicle but the police car, the motocross included.
import { PART_EFFECTS, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { specFor } from '#game/sim/vehicle-spec';
import { PERFORMANCE } from './performance';

export const BRAKES: PartShelf = {
  slot: PART_SLOTS.BRAKES,
  label: 'Bromsar',
  tab: PART_TABS.WORK,
  view: SHOWROOM_VIEWS.WHEEL,
  pelle: '”Bromsar? Dä kan va bra å ha när dä kommer en älg. Eller polisen.”',
  stock: { name: 'Original', help: 'The brakes it came with' },
  options: [
    {
      id: 'sport',
      name: 'Sportbromsar',
      help: 'Stops noticeably shorter',
      kr: 250,
      raggar: 1,
      effects: {
        get [PART_EFFECTS.BRAKE]() {
          return PERFORMANCE.SPORT_BRAKES;
        },
      },
    },
    {
      id: 'racing',
      name: 'Tävlingsbromsar',
      help: 'Bites hard and stops much shorter',
      kr: 500,
      raggar: 2,
      effects: {
        get [PART_EFFECTS.BRAKE]() {
          return PERFORMANCE.RACING_BRAKES;
        },
      },
    },
  ],
  fits: type => type !== 'polis' && !specFor(type).toy && !specFor(type).saddle, // a toy (lab rc) never comes to his workshop
  done: '”Prova dom! Men håll i dig, dä tar tag.”',
};
