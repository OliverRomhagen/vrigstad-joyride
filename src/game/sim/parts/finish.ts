// Paint finishes (#461): matt, metallic and pearl, for any paint. Plåt-Pelle puts the finish over whatever colour the car has, so it
// is a part of its own (slot `finish`), not a paint: a respray keeps it and a finish keeps the colour. Plain data and pure rules.
import { PART_SLOTS, PART_TABS, type PartShelf } from '../car-part-types';
import { isMetallicPaint } from '../paint-jobs';
import { SHOWROOM_VIEWS } from '../showroom-views';

/** The civilian types whose models have painted panels to finish, to project vinyls and stickers on: the Volvo, the Saab and the EPA-traktor. Not the police car, the tractor (no panels of its own) or the crosser. */
export const PANEL_TYPES: readonly string[] = ['volvo', 'saab', 'epa'];

/** The finish ids he sells; stored on the car. */
const FINISH_IDS = { MATT: 'matt', METALLIC: 'metallic', PEARL: 'pearl' } as const;

/** How a car's panels look in the end: what the finish and the paint together make. */
export const PAINT_LOOKS = { STOCK: 'stock', MATT: 'matt', METALLIC: 'metallic', PEARL: 'pearl' } as const;
export type PaintLook = (typeof PAINT_LOOKS)[keyof typeof PAINT_LOOKS];

/** The look of a car with this finish id (or none) and this paint: a finish wins over the paint's own, else a workshop metallic paint shines. */
export function paintLook(finish: string | undefined, paint: string | undefined): PaintLook {
  if (finish === FINISH_IDS.MATT) return PAINT_LOOKS.MATT;
  if (finish === FINISH_IDS.METALLIC) return PAINT_LOOKS.METALLIC;
  if (finish === FINISH_IDS.PEARL) return PAINT_LOOKS.PEARL;
  return paint !== undefined && isMetallicPaint(paint) ? PAINT_LOOKS.METALLIC : PAINT_LOOKS.STOCK;
}

export const FINISH: PartShelf = {
  slot: PART_SLOTS.FINISH,
  label: 'Finish',
  tab: PART_TABS.PAINT,
  view: SHOWROOM_VIEWS.THREE_QUARTER,
  pelle: '”Matt, metallic eller pärlemor? Samma färg, annat skinn. Ja lackar över på en eftermiddag.”',
  stock: { name: 'Original', help: 'The gloss the paint came with' },
  options: [
    { id: FINISH_IDS.MATT, name: 'Matt', help: 'No shine at all', kr: 200, raggar: 1 },
    { id: FINISH_IDS.METALLIC, name: 'Metallic', help: 'Flakes that glint in the sun', kr: 300, raggar: 2 },
    { id: FINISH_IDS.PEARL, name: 'Pärlemor', help: 'Shifts colour as the car turns', kr: 600, raggar: 3 },
  ],
  fits: type => PANEL_TYPES.includes(type),
  done: '”Där satt den. Titta på den i solen, nu.”',
};
