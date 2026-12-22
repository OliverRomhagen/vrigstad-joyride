// The motocross's own tyres (#1785). The driving model has three grounds: tarmac (a road), the raceway's dirt and everything else
// (grass, gravel); OFFROAD_GRIP covers the last two, off the road. Knobbly ones bite loose ground and wash out on tarmac; supermoto the reverse.
import { PART_EFFECTS, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { PERFORMANCE } from './performance';

export const BIKE_TYRES: PartShelf = {
  slot: PART_SLOTS.BIKE_TYRES,
  label: 'Däck',
  tab: PART_TABS.WORK,
  view: SHOWROOM_VIEWS.WHEEL,
  pelle: '”Mc-däck? Knöliga för leran, släta för asfalten. Du kan int ha både.”',
  stock: { name: 'Original', help: 'The tyres it came with' },
  options: [
    {
      id: 'knobbly',
      name: 'Knobbiga',
      help: 'Bite grass, gravel and dirt, but slide on tarmac',
      kr: 300,
      raggar: 1,
      effects: {
        get [PART_EFFECTS.GRIP]() {
          return PERFORMANCE.KNOBBLY_GRIP;
        },
        get [PART_EFFECTS.OFFROAD_GRIP]() {
          return PERFORMANCE.KNOBBLY_OFFROAD_GRIP;
        },
      },
    },
    {
      id: 'supermoto',
      name: 'Supermoto',
      help: 'Grip on tarmac, but they skate on grass and dirt',
      kr: 350,
      raggar: 2,
      effects: {
        get [PART_EFFECTS.GRIP]() {
          return PERFORMANCE.SUPERMOTO_GRIP;
        },
        get [PART_EFFECTS.OFFROAD_GRIP]() {
          return PERFORMANCE.SUPERMOTO_OFFROAD_GRIP;
        },
      },
    },
  ],
  fits: type => type === 'crosser',
  done: '”Nya gummin! Kör dom varma först.”',
};
