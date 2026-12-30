// Tyres (#462): sport tyres grip the road, studded ones the loose ground (the raceway's dirt: the driving model's one other surface).
// Every vehicle but the police car and the motocross, which has its own tyres (bike-tyres.ts).
import { PART_EFFECTS, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { specFor } from '#game/sim/vehicle-spec';
import { PERFORMANCE } from './performance';

export const TYRES: PartShelf = {
  slot: PART_SLOTS.TYRES,
  label: 'Däck',
  tab: PART_TABS.WORK,
  view: SHOWROOM_VIEWS.WHEEL,
  pelle: '”Däck? Sommar, vinter, dubb. Ja har allt, om du har pengar.”',
  stock: { name: 'Original', help: 'The tyres it came with' },
  options: [
    {
      id: 'sport',
      name: 'Sportdäck',
      help: 'Much more grip on the road',
      kr: 300,
      raggar: 1,
      effects: {
        get [PART_EFFECTS.GRIP]() {
          return PERFORMANCE.SPORT_TYRES_GRIP;
        },
      },
    },
    {
      id: 'studded',
      name: 'Dubbdäck',
      help: 'A bit more grip on the road, all of it on dirt',
      kr: 400,
      raggar: 0,
      effects: {
        get [PART_EFFECTS.GRIP]() {
          return PERFORMANCE.STUDDED_GRIP;
        },
        get [PART_EFFECTS.DIRT_GRIP]() {
          return PERFORMANCE.STUDDED_DIRT_GRIP;
        },
      },
    },
  ],
  // The motocross has its own tyres (bike-tyres.ts); a toy (lab rc) never comes to his workshop.
  fits: type => type !== 'polis' && type !== 'crosser' && !specFor(type).toy && !specFor(type).saddle,
  done: '”Nya gummin! Kör dom varma först.”',
};
