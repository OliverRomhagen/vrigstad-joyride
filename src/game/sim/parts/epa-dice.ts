// The EPA-traktor's fluffy dice (#466): a pair hanging from the mirror. Looks only; an EPA-traktor's cabin (the Duett's) is the
// one model whose mirror spot is measured (render/car-parts/epa-dice.ts).
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

export const DICE_COLOURS = { WHITE: 'white', PINK: 'pink', RED: 'red' } as const;

export const DICE: PartShelf = {
  slot: PART_SLOTS.DICE,
  label: 'Luddiga tärningar',
  tab: PART_TABS.SPECIAL,
  view: SHOWROOM_VIEWS.FRONT_HIGH,
  pelle: '”Luddiga tärningar i backspegeln. Inget säger EPA som dom. Dom svänger med när du kör.”',
  stock: { name: 'Inga', help: 'Nothing on the mirror' },
  options: [
    { id: DICE_COLOURS.WHITE, name: 'Vita', help: 'The classic pair', kr: 120, raggar: 1 },
    { id: DICE_COLOURS.PINK, name: 'Rosa', help: 'Loud and fluffy', kr: 150, raggar: 2 },
    { id: DICE_COLOURS.RED, name: 'Röda', help: 'Red as a brake light', kr: 150, raggar: 2 },
  ],
  fits: type => type === 'epa',
  done: '”Fint! Dom ser ut som dom suttit där sen 1987.”',
};
