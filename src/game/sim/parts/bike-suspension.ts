// Long-travel suspension for the motocross (#1785): the fork and shock take more of a landing, so a jump that would throw you off (#1447) holds.
// The drawing of the fork and shock (#1438) is a follow-up.
import { PART_EFFECTS, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { PERFORMANCE } from './performance';

export const BIKE_SUSPENSION: PartShelf = {
  slot: PART_SLOTS.BIKE_SUSPENSION,
  label: 'Fjädring',
  tab: PART_TABS.WORK,
  view: SHOWROOM_VIEWS.THREE_QUARTER,
  pelle: '”Gaffel å stötdämpare? Längre slag, så landar du mjukt. Hagabanan blir som en soffa.”',
  stock: { name: 'Original', help: 'The fork and shock it came with' },
  options: [
    {
      id: 'long-travel',
      name: 'Långslagsfjädring',
      help: 'Softer landings: a jump that would throw you off holds',
      kr: 700,
      raggar: 1,
      effects: {
        get [PART_EFFECTS.LANDING]() {
          return PERFORMANCE.LONG_TRAVEL_LANDING;
        },
      },
    },
  ],
  fits: type => type === 'crosser',
  done: '”Där ja! Hoppa på bara. Landa på hjulen nu.”',
};
