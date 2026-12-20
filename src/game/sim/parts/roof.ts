// Roof parts (#456): a box, a scoop or a bar of rally lights on the roof. Looks only, except that a roof box is something more
// to stand on (#451). The same types as the spoilers: the Volvo, the Saab and the EPA-traktor.
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

const ROOF_TYPES = ['volvo', 'saab', 'epa'];

/** The roof options' ids: the drawer (render/car-parts/roof.ts) draws each. */
export const ROOF_PARTS = { BOX: 'roof-box', SCOOP: 'scoop', LIGHT_BAR: 'light-bar' } as const;

/** How high a roof box stands over the roof (m): the drawer draws it so, and standing on a car with one is that much higher. */
export const ROOF_BOX_HEIGHT_M = 0.22;

export const ROOF: PartShelf = {
  slot: PART_SLOTS.ROOF,
  label: 'Tak',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.FRONT_HIGH,
  pelle: '”Taket är ju bara plåt som står och väntar. Låt mej sätta nåt på det.”',
  stock: { name: 'Original', help: 'A bare roof' },
  options: [
    {
      id: ROOF_PARTS.BOX,
      name: 'Takbox',
      help: 'Room for the fishing rods',
      kr: 450,
      raggar: 1,
      roofRiseM: ROOF_BOX_HEIGHT_M,
    },
    { id: ROOF_PARTS.SCOOP, name: 'Takskopa', help: 'Looks like the car breathes', kr: 300, raggar: 1 },
    { id: ROOF_PARTS.LIGHT_BAR, name: 'Extraljusramp', help: 'Rally lights, for the forest roads', kr: 900, raggar: 3 },
  ],
  fits: type => ROOF_TYPES.includes(type),
  done: '”Nu syns du! Både på långt håll och i skogen.”',
};
