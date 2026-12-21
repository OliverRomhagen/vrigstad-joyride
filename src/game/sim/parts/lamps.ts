// Lamp colours (#460): yellow headlights and smoked tail lights. The same types as the window tint: the models with lamp meshes to
// restyle (the Volvo, the Saab and the EPA-traktor); the John Deere and the crosser have none, the police car is turned away.
import { PART_FITTING_TYPES, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

/** The option ids the drawer and the road glow pick their colour by. */
export const LAMP_OPTIONS = { YELLOW: 'yellow', SMOKED: 'smoked' } as const;

export const LAMPS: PartShelf = {
  slot: PART_SLOTS.LAMPS,
  label: 'Lampor',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.FRONT,
  pelle: '”Lampor? Gula som på en rallybil eller mörka bakljus. Båda går åt som smör.”',
  stock: { name: 'Original', help: 'The lamps it came with' },
  options: [
    { id: LAMP_OPTIONS.YELLOW, name: 'Gula strålkastare', help: 'Headlights glow yellow at night', kr: 300, raggar: 2 },
    {
      id: LAMP_OPTIONS.SMOKED,
      name: 'Mörka bakljus',
      help: 'Smoked tail lights, dimmer at night',
      kr: 250,
      raggar: 2,
      view: SHOWROOM_VIEWS.REAR, // the shelf faces the headlights; the tails are at the other end
    },
  ],
  fits: type => PART_FITTING_TYPES.includes(type),
  done: '”Nya lampor! Kolla i mörkret, det är nu det syns.”',
};
