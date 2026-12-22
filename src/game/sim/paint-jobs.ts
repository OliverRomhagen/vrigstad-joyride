// Plåt-Pelle's limited paint jobs (#76): colours no car in the village is born with, and decals such as flames. Only his workshop's
// lift sells them: nothing spawns with one, since the fleet picks a new car's paint from its type's own colours (VEHICLE_SPECS cols)
// or, on his lot, from the yard's (skroten-yard.ts), and gives it no decal. Plain data, no three.js, no DOM; render/paint-decals.ts draws the decals.

/** The decals he paints on, by id. */
export const DECALS = { FLAMES: 'flames', STRIPES: 'stripes', RALLY_NUMBER: 'rally-number' } as const;
export type Decal = (typeof DECALS)[keyof typeof DECALS];
export const DECAL_ORDER: readonly Decal[] = [DECALS.FLAMES, DECALS.STRIPES, DECALS.RALLY_NUMBER]; // as his menu lists them

/** The number he paints on the doors, and names on the menu. */
export const RALLY_NUMBER = '69';

export const DECAL_NAMES: Readonly<Record<Decal, string>> = {
  [DECALS.FLAMES]: 'Flammor',
  [DECALS.STRIPES]: 'Rallyränder',
  [DECALS.RALLY_NUMBER]: 'Startnummer ' + RALLY_NUMBER,
};

/** His special paints, with the names he gives them; a metallic one shines on the car's model. None is in any car type's colours. */
export const WORKSHOP_PAINTS: readonly { readonly paint: string; readonly name: string; readonly metallic: boolean }[] =
  [
    { paint: '#d9c25a', name: 'Guldmetallic', metallic: true }, // champagne: far from the EPA-traktor's orange-gold #e8a020, which #d4a514 was near
    { paint: '#86c440', name: 'Limegrön', metallic: false },
    { paint: '#6a3a9e', name: 'Discolila', metallic: false },
    { paint: '#e86fa6', name: 'Tuggummirosa', metallic: false },
    { paint: '#f2661c', name: 'Vägverksorange', metallic: false },
  ];

/** Whether he paints a decal on this type of car: the tractor has no panels of its own for one, and the crosser has its own graphics kit and number (sim/parts/bike-graphics.ts). */
export const takesDecal = (type: string) => type !== 'traktor' && type !== 'crosser';

/** Whether he resprays this type of car: the crosser's livery is part of its model (`bakedPaint` in render/vehicle-registry.ts), so a respray would change nothing. */
export const takesPaint = (type: string) => type !== 'crosser';

/** Whether this paint is one of his metallic ones. */
export const isMetallicPaint = (paint: string) => WORKSHOP_PAINTS.some(p => p.metallic && p.paint === paint);
