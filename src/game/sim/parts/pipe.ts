// The motocross's expansion chamber (#1785): a bit more power. The louder, sharper two-stroke note waits for the bike's own engine sound (#1467).
import { PART_EFFECTS, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { PERFORMANCE } from './performance';

export const PIPE: PartShelf = {
  slot: PART_SLOTS.PIPE,
  label: 'Avgasrör',
  tab: PART_TABS.WORK,
  view: SHOWROOM_VIEWS.REAR_LOW,
  pelle: '”Expansionskammare? Ja svetsar dit en på en kvart. Grannarna kommer klaga.”',
  stock: { name: 'Original', help: 'The exhaust it came with' },
  options: [
    {
      id: 'expansion',
      name: 'Expansionskammare',
      help: 'A bit more power through the whole range',
      kr: 500,
      raggar: 2,
      effects: {
        get [PART_EFFECTS.ACCEL]() {
          return PERFORMANCE.PIPE_ACC;
        },
        get [PART_EFFECTS.TOP_SPEED]() {
          return PERFORMANCE.PIPE_TOP;
        },
      },
    },
  ],
  fits: type => type === 'crosser',
  done: '”Hör du? Så ska en tvåtaktare låta!”',
};
