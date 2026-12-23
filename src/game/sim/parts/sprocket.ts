// Rear sprockets for the motocross (#1785): a big one pulls harder out of the bends and tops out lower, a small one the other way round.
import { PART_EFFECTS, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { PERFORMANCE } from './performance';

export const SPROCKET: PartShelf = {
  slot: PART_SLOTS.SPROCKET,
  label: 'Drev',
  tab: PART_TABS.WORK,
  view: SHOWROOM_VIEWS.REAR,
  pelle: '”Bakdrev? Stort om du vill ut ur svängen fort, litet om du vill ha ändan full gas.”',
  stock: { name: 'Original', help: 'The sprocket it came with' },
  options: [
    {
      id: 'big',
      name: 'Stort bakdrev',
      help: 'Pulls harder out of the bends, a lower top speed',
      kr: 250,
      raggar: 0,
      effects: {
        get [PART_EFFECTS.ACCEL]() {
          return PERFORMANCE.BIG_SPROCKET_ACC;
        },
        get [PART_EFFECTS.TOP_SPEED]() {
          return PERFORMANCE.BIG_SPROCKET_TOP;
        },
      },
    },
    {
      id: 'small',
      name: 'Litet bakdrev',
      help: 'A higher top speed, slower off the mark',
      kr: 250,
      raggar: 0,
      effects: {
        get [PART_EFFECTS.ACCEL]() {
          return PERFORMANCE.SMALL_SPROCKET_ACC;
        },
        get [PART_EFFECTS.TOP_SPEED]() {
          return PERFORMANCE.SMALL_SPROCKET_TOP;
        },
      },
    },
  ],
  fits: type => type === 'crosser',
  done: '”Klart! Kedjan sitter. Prova ett varv.”',
};
