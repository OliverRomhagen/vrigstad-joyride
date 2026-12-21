// Plåt-Pelle's settings (#463): one pick sets all four tuning shelves. The shelf stores nothing on the car; it shows as picked while the
// four shelves hold exactly what a preset sets, and "Original" puts the four back to normal. Stock settings are `null` (the middle step).
import { PART_SLOTS, PART_TABS, type PartSets, type PartShelf } from '../car-part-types';
import { SHOWROOM_VIEWS } from '../showroom-views';

const { TUNE_SPRINGS: SP, TUNE_GEARING: GE, TUNE_BRAKES: BR, TUNE_STEERING: ST } = PART_SLOTS;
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
      [GE]: 'more',
      [BR]: 'less',
      [ST]: 'less',
    }),
    preset('gravel', 'Grusväg', 'Soft springs for the dirt, a slower wheel', {
      [SP]: 'less',
      [GE]: null,
      [BR]: null,
      [ST]: 'less',
    }),
    preset('winter', 'Vinterväg', 'Softest springs, slow steering, forgiving brakes', {
      [SP]: 'min',
      [GE]: 'less',
      [BR]: 'less',
      [ST]: 'min',
    }),
    preset('chase', 'Polisjakt', 'Quick off the mark, quick wheel, front brakes', {
      [SP]: 'more',
      [GE]: 'min',
      [BR]: 'min',
      [ST]: 'max',
    }),
    preset('cruise', 'Raggarrunda', 'Short gears, stiff springs, rear brakes, a quick wheel', {
      [SP]: 'max',
      [GE]: 'min',
      [BR]: 'max',
      [ST]: 'more',
    }),
  ],
  fits: type => ['volvo', 'saab', 'epa', 'traktor'].includes(type),
  done: '”Där, inställd. Ha dä bra.”',
};
