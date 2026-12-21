// The EPA-traktor's LGF sign (#466): the orange-red triangle on its tail that marks a slow vehicle. By law it stays on; "Ta bort"
// is the joke, and Plåt-Pelle says so. Only the EPA-traktor has one (its model's `trim_lgf_orange`). For looks: no top speed
// change (that stays with the limiter switch, #441).
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

export const LGF_OPTIONS = { BIG: 'big', LED: 'led', OFF: 'off' } as const;

export const LGF: PartShelf = {
  slot: PART_SLOTS.LGF,
  label: 'LGF-skylt',
  tab: PART_TABS.SPECIAL,
  view: SHOWROOM_VIEWS.REAR,
  pelle: '”Skylten ska sitta kvar, det ä lag. Men den får gärna va stor som en vägskylt, å blinka.”',
  stock: { name: 'Original', help: 'The slow-vehicle triangle it came with' },
  options: [
    { id: LGF_OPTIONS.BIG, name: 'Extra stor', help: 'Twice the triangle, so nobody misses you', kr: 200, raggar: 1 },
    { id: LGF_OPTIONS.LED, name: 'Blinkande LED', help: 'Blinks, unless motion is reduced', kr: 450, raggar: 3 },
    {
      id: LGF_OPTIONS.OFF,
      name: 'Ta bort',
      help: 'Illegal. The police will notice',
      kr: 150,
      raggar: 0,
      done: '”Ja skruvade av den, men säg inte att du fick den idén av mig. Snuten ä SÅ glada i en EPA utan skylt.”',
    },
  ],
  fits: type => type === 'epa',
  done: '”Där satt den. Lagligt, eller nästan.”',
};
