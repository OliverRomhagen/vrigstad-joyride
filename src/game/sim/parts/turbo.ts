// Turbos (#462): Plåt-Pelle's "Liten turbo" and "Stor turbo". More acceleration and some top speed; the big one costs grip.
// Every civilian road vehicle with an engine to blow into, the John Deere too (a turbo on a tractor is the joke). Not the police car
// (he turns it away) and not the crosser, whose engine is a motorbike's.
import { PART_EFFECTS, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import type { CarType } from '#game/sim/vehicle-spec';
import { PERFORMANCE } from './performance';

/** The types the drivetrain parts fit: the turbo, and the gearbox with it. */
export const TURBO_TYPES: readonly CarType[] = ['volvo', 'saab', 'epa', 'traktor'];

// The effects read PERFORMANCE when asked, not when this file loads, so the tunables take effect while you play.
export const TURBO: PartShelf = {
  slot: PART_SLOTS.TURBO,
  label: 'Turbo',
  tab: PART_TABS.WORK,
  view: SHOWROOM_VIEWS.FRONT_HIGH,
  pelle: '”Turbo? Ja har två. Liten för vardan, stor för dom som int vill ha kvar sitt förstånd.”',
  stock: { name: 'Ingen', help: 'Breathes on its own' },
  options: [
    {
      id: 'small',
      name: 'Liten turbo',
      help: 'More pull out of every junction, a little more top speed',
      kr: 450,
      raggar: 1,
      effects: {
        get [PART_EFFECTS.TOP_SPEED]() {
          return PERFORMANCE.SMALL_TURBO_TOP;
        },
        get [PART_EFFECTS.ACCEL]() {
          return PERFORMANCE.SMALL_TURBO_ACC;
        },
      },
    },
    {
      id: 'big',
      name: 'Stor turbo',
      help: 'Pulls hard and runs faster, but the tyres let go sooner',
      kr: 900,
      raggar: 3,
      effects: {
        get [PART_EFFECTS.TOP_SPEED]() {
          return PERFORMANCE.BIG_TURBO_TOP;
        },
        get [PART_EFFECTS.ACCEL]() {
          return PERFORMANCE.BIG_TURBO_ACC;
        },
        get [PART_EFFECTS.GRIP]() {
          return PERFORMANCE.BIG_TURBO_GRIP;
        },
      },
    },
  ],
  fits: type => TURBO_TYPES.includes(type),
  done: '”Där satt dä! Hör du hur den andas? Kör försiktit först.”',
};
