// Lamp colours (#460): yellow headlights and smoked tail lights, a shelf for each end, so a car can wear both. The same types as the
// window tint: the models with lamp meshes to restyle (the Volvo, the Saab and the EPA-traktor); the John Deere and the crosser have
// none, the police car is turned away.
import { PART_FITTING_TYPES, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

/** The option ids the drawers and the road glow pick their colour by. */
export const HEADLIGHT_OPTIONS = { YELLOW: 'yellow' } as const;
export const TAIL_LIGHT_OPTIONS = { SMOKED: 'smoked' } as const;

const LAMPS_DONE = '”Nya lampor! Kolla i mörkret, det är nu det syns.”';

export const HEADLIGHTS: PartShelf = {
  slot: PART_SLOTS.HEADLIGHTS,
  label: 'Framlampor',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.FRONT,
  pelle: '”Gula strålkastare, som på en rallybil. Går åt som smör.”',
  stock: { name: 'Original', help: 'The headlights it came with' },
  options: [
    {
      id: HEADLIGHT_OPTIONS.YELLOW,
      name: 'Gula strålkastare',
      help: 'Headlights glow yellow at night',
      kr: 300,
      raggar: 2,
    },
  ],
  fits: type => PART_FITTING_TYPES.includes(type),
  done: LAMPS_DONE,
};

export const TAIL_LIGHTS: PartShelf = {
  slot: PART_SLOTS.TAIL_LIGHTS,
  label: 'Bakljus',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.REAR,
  pelle: '”Mörka bakljus? Snyggt. Bromsljusen lyser som förr, så ingen kör in i dig.”',
  stock: { name: 'Original', help: 'The tail lights it came with' },
  options: [
    {
      id: TAIL_LIGHT_OPTIONS.SMOKED,
      name: 'Mörka bakljus',
      help: 'Smoked tail lights, dimmer at night',
      kr: 250,
      raggar: 2,
    },
  ],
  fits: type => PART_FITTING_TYPES.includes(type),
  done: LAMPS_DONE,
};
