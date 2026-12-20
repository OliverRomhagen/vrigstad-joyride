// The light under the hood (#465): a blue glow from the engine bay onto the ground, seen from the sides and the front.
import { PART_SLOTS, PART_TABS, type PartShelf } from '../car-part-types';
import { SHOWROOM_VIEWS } from '../showroom-views';

const UNDERHOOD_TYPES = ['volvo', 'saab', 'epa'];

export const UNDERHOOD: PartShelf = {
  slot: PART_SLOTS.UNDERHOOD,
  label: 'Motorrumsljus',
  tab: PART_TABS.SPECIAL,
  view: SHOWROOM_VIEWS.FRONT_HIGH,
  pelle: '”Lite blått under huven? Då ser grannarna att motorn är stolt.”',
  stock: { name: 'Inget', help: 'A dark engine bay' },
  options: [{ id: 'blue', name: 'Blått', help: 'A blue glow from under the hood', kr: 400, raggar: 2 }],
  fits: type => UNDERHOOD_TYPES.includes(type),
  done: '”Där lyser det! Mycket snyggare än en reservdel.”',
};
