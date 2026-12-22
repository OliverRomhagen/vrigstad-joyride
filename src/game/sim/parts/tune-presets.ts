// Plåt-Pelle's settings (#463): one pick sets all four tuning shelves. The shelf stores nothing on the car; it shows as picked while the
// four shelves hold exactly what a preset sets, and "Original" puts the four back to normal. Stock settings are `null` (the middle step).
import { PART_SLOTS, PART_TABS, type PartSets, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { TUNE_STEPS } from './tuning';
import { TURBO_TYPES } from './turbo';

const { TUNE_SPRINGS: SP, TUNE_GEARING: GE, TUNE_BRAKES: BR, TUNE_STEERING: ST } = PART_SLOTS;
const { MIN, LESS, MORE, MAX } = TUNE_STEPS;
const NORMAL: PartSets = { [SP]: null, [GE]: null, [BR]: null, [ST]: null };

const preset = (id: string, name: string, help: string, sets: PartSets) => ({
  id,
  name,
  help,
  kr: 0,
  raggar: 0 as const,
  sets,
});

export const TUNE_PRESET: PartShelf = {
  slot: PART_SLOTS.TUNE_PRESET,
  label: 'Inställning',
  tab: PART_TABS.TUNING,
  view: SHOWROOM_VIEWS.THREE_QUARTER,
  pelle: '”Inställning? Säg vart du ska, så ställer ja in dä åt dig.”',
  stock: { name: 'Normal', help: 'Everything as it came' },
  stockSets: NORMAL,
  free: true,
  options: [
    preset('road', 'Landsväg', 'Longer gearing, firm brakes, a calm wheel', {
      [SP]: null,
      [GE]: MORE,
      [BR]: LESS,
      [ST]: LESS,
    }),
    preset('gravel', 'Grusväg', 'Soft springs for the dirt, a slower wheel', {
      [SP]: LESS,
      [GE]: null,
      [BR]: null,
      [ST]: LESS,
    }),
    preset('winter', 'Vinterväg', 'Softest springs, slow steering, forgiving brakes', {
      [SP]: MIN,
      [GE]: LESS,
      [BR]: LESS,
      [ST]: MIN,
    }),
    preset('chase', 'Polisjakt', 'Quick off the mark, quick wheel, front brakes', {
      [SP]: MORE,
      [GE]: MIN,
      [BR]: MIN,
      [ST]: MAX,
    }),
    preset('cruise', 'Raggarrunda', 'Short gears, stiff springs, rear brakes, a quick wheel', {
      [SP]: MAX,
      [GE]: MIN,
      [BR]: MAX,
      [ST]: MORE,
    }),
  ],
  fits: type => TURBO_TYPES.includes(type), // the shelves it sets fit the same cars (tuning.ts)
  done: '”Där, inställd. Ha dä bra.”',
};
