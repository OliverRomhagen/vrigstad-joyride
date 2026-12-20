// Gearbox (#462): a short one pulls harder off the mark and runs out of speed sooner. Fits what the turbo fits.
import { PART_EFFECTS, PART_SLOTS, PART_TABS, type PartShelf } from '../car-part-types';
import { SHOWROOM_VIEWS } from '../showroom-views';
import { PERFORMANCE } from './performance';

const GEARBOX_TYPES = ['volvo', 'saab', 'epa', 'traktor'];

export const GEARBOX: PartShelf = {
  slot: PART_SLOTS.GEARBOX,
  label: 'Växellåda',
  tab: PART_TABS.WORK,
  view: SHOWROOM_VIEWS.LOW,
  pelle: '”Växellådan? Kortare utväxling, så kommer du loss snabbare. Men du hinner int så långt.”',
  stock: { name: 'Original', help: 'The gears it came with' },
  options: [
    {
      id: 'short',
      name: 'Kort växellåda',
      help: 'Quicker off the mark, a lower top speed',
      kr: 350,
      raggar: 1,
      effects: {
        get [PART_EFFECTS.ACCEL]() {
          return PERFORMANCE.SHORT_GEARBOX_ACC;
        },
        get [PART_EFFECTS.TOP_SPEED]() {
          return PERFORMANCE.SHORT_GEARBOX_TOP;
        },
      },
    },
  ],
  fits: type => GEARBOX_TYPES.includes(type),
  done: '”Nu hoppar hon iväg! Titta på varvtalet bara.”',
};
