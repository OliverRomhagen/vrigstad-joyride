// Plåt-Pelle's tuning bench (#463): four shelves of five steps, the stock setting in the middle, all free and changed back any time on
// the lift. A step is a small multiplier on the car's own numbers (at most 8 %), so it never buys anything the parts at Skroten don't.
// The springs, the gearing and the brakes trade one thing for another. The steering doesn't: the driving model reads its effect only
// as how fast the wheel follows the stick, so Snabb costs nothing and is a choice of feel (whether a cost belongs there is #1994).
// Presets that set all four at once are in tune-presets.ts.
import {
  PART_EFFECTS,
  PART_SLOTS,
  PART_TABS,
  type PartEffect,
  type PartOption,
  type PartShelf,
} from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { TURBO_TYPES } from './turbo';

/** The size of one step from the stock setting (the registry holds the units); a step's effect is 1 plus or minus this times its distance. */
export const TUNING = {
  SPRINGS_GRIP_STEP: 0.03, // soft springs hold the road: up to 6 % more grip at two steps...
  SPRINGS_STEER_STEP: 0.03, // ...and answer the wheel later; hard ones answer sooner and slide
  SPRINGS_DIRT_STEP: 0.03, // soft ones also keep more of their grip on the raceway's dirt
  GEARING_ACC_STEP: 0.04, // a long gearing pulls less: 8 % at two steps...
  GEARING_TOP_STEP: 0.04, // ...and runs 8 % faster
  BRAKE_STEP: 0.03, // brake bias to the front stops shorter (6 % at two steps); the rear stops longer...
  BRAKE_TURN_STEP: 0.03, // ...but the car rotates sooner under braking, the front's turn-in is lazier
  STEERING_STEP: 0.04, // the time the steering takes to follow the stick: 8 % at two steps
};

/** The ids of a tuning shelf's steps, as a car's `parts` stores them (the stock setting is no part). */
export const TUNE_STEPS = { MIN: 'min', LESS: 'less', MORE: 'more', MAX: 'max' } as const;

/** Steps from the stock setting: negative towards the first name on the shelf, positive towards the last. */
const STEPS = [
  { id: TUNE_STEPS.MIN, at: -2 },
  { id: TUNE_STEPS.LESS, at: -1 },
  { id: TUNE_STEPS.MORE, at: 1 },
  { id: TUNE_STEPS.MAX, at: 2 },
] as const;

// An option's effects read TUNING when asked, so the tunables take effect while you play. `per` gives each effect's factor for a step
// distance `n`; a getter per effect, as the performance parts have.
function stepEffects(n: number, per: readonly (readonly [PartEffect, (n: number) => number])[]): PartOption['effects'] {
  const effects: Partial<Record<PartEffect, number>> = {};
  for (const [effect, factor] of per)
    Object.defineProperty(effects, effect, { get: () => factor(n), enumerable: true });
  return effects;
}

type Per = readonly (readonly [PartEffect, (n: number) => number])[];

function bench(
  slot: PartShelf['slot'],
  label: string,
  pelle: string,
  names: readonly [string, string, string, string],
  helps: readonly [string, string, string, string],
  per: Per,
  done: string,
): PartShelf {
  return {
    slot,
    label,
    tab: PART_TABS.TUNING,
    view: SHOWROOM_VIEWS.THREE_QUARTER,
    pelle,
    stock: { name: 'Normal', help: 'As it came from the factory' },
    stockAt: 2,
    free: true,
    options: STEPS.map(
      (step, i): PartOption => ({
        id: step.id,
        name: names[i]!,
        help: helps[i]!,
        kr: 0,
        raggar: 0,
        effects: stepEffects(step.at, per),
      }),
    ),
    fits: type => TURBO_TYPES.includes(type), // what has a drivetrain to tune, as the turbo and the gearbox
    done,
  };
}

export const TUNE_SPRINGS = bench(
  PART_SLOTS.TUNE_SPRINGS,
  'Fjädrar',
  '”Fjädrar? Mjuka håller vägen, hårda svarar snabbare. Du kan int få båda.”',
  ['Mjuk', 'Mjukare', 'Hårdare', 'Hård'],
  [
    'Most grip and dirt grip, the laziest steering',
    'More grip, slower steering',
    'Quicker steering, less grip',
    'Quickest steering, least grip',
  ],
  [
    [PART_EFFECTS.GRIP, n => 1 - TUNING.SPRINGS_GRIP_STEP * n],
    [PART_EFFECTS.STEER_RESPONSE, n => 1 - TUNING.SPRINGS_STEER_STEP * n],
    [PART_EFFECTS.DIRT_GRIP, n => 1 - TUNING.SPRINGS_DIRT_STEP * n],
  ],
  '”Klart. Känns dä annorlunda? Dä ska dä.”',
);

export const TUNE_GEARING = bench(
  PART_SLOTS.TUNE_GEARING,
  'Utväxling',
  '”Utväxlingen? Kort hoppar hon iväg, lång springer hon längst.”',
  ['Kort', 'Kortare', 'Längre', 'Lång'],
  [
    'Pulls hardest, runs out of speed soonest',
    'Pulls harder, a lower top speed',
    'A higher top speed, pulls less',
    'Highest top speed, pulls least',
  ],
  [
    [PART_EFFECTS.ACCEL, n => 1 - TUNING.GEARING_ACC_STEP * n],
    [PART_EFFECTS.TOP_SPEED, n => 1 + TUNING.GEARING_TOP_STEP * n],
  ],
  '”Justerat. Prova ett par raksträckor.”',
);

export const TUNE_BRAKES = bench(
  PART_SLOTS.TUNE_BRAKES,
  'Bromsbalans',
  '”Bromsbalansen? Fram stannar du kortare, bak svänger hon lättare. Välj din synd.”',
  ['Fram', 'Mer fram', 'Mer bak', 'Bak'],
  [
    'Stops shortest, lazy turn-in under braking',
    'Stops shorter, a lazier turn-in',
    'Rotates sooner, stops longer',
    'Rotates most, stops longest',
  ],
  [
    [PART_EFFECTS.BRAKE, n => 1 - TUNING.BRAKE_STEP * n],
    [PART_EFFECTS.STEER_RESPONSE, n => 1 - TUNING.BRAKE_TURN_STEP * n],
  ],
  '”Balansen ä flyttad. Bromsa i god tid, ändå.”',
);

export const TUNE_STEERING = bench(
  PART_SLOTS.TUNE_STEERING,
  'Styrning',
  '”Styrningen? Långsam ä lugn, snabb ä nervös. Dä beror på dig.”',
  ['Långsam', 'Långsammare', 'Snabbare', 'Snabb'],
  [
    'The steering follows the stick slowest',
    'A little slower to follow the stick',
    'A little quicker to follow the stick',
    'The steering follows the stick quickest',
  ],
  [[PART_EFFECTS.STEER_RESPONSE, n => 1 - TUNING.STEERING_STEP * n]],
  '”Styrningen ä ställd. Håll i ratten.”',
);
