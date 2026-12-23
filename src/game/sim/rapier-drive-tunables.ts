// The Rapier car's numbers (#787) in the tunables registry, as physics.drive.*, so the console's tune and the tune panel
// change them while you drive. Pure: no three.js or DOM. The car reads RAPIER_DRIVE every step, so most numbers apply at
// once; the mass and the chassis box are made into the body when the car is placed, so changing them bumps `generation`
// and the car is made again.
import { PHYSICS } from './physics-tunables';
import type { TunableSpec, Tunables } from './tunables';
// The mass the brake and the springs' force cap were measured at; both scale from it.
export const MEASURED_AT_KG = 1200;

export const RAPIER_DRIVE = {
  // shortcut: one mass for every car type, starting at the shared physics world's, so a car weighs the same to a prop as
  // to the road; tune by feel. Read when this module loads, before ?tune= applies, so physics.car-mass in the address
  // doesn't reach it: set physics.drive.mass too. The brake and the springs' force cap were measured at 1200 kg and are scaled from there
  MASS_KG: PHYSICS.CAR_MASS_KG,
  // the chassis box's centre above the body's centre: its top is the roof a rolled car rests on
  CHASSIS_OFFSET_Y_M: 0.185,
  // the centre of mass above the body's centre (m): lower, and a slide's sideways pull has less leverage to roll the car.
  // With WHEEL_FRICTION, a third of the rolls the box's centre (0.185) and unlimited grip gave, in 720 seeded hard slides
  // and swerves on flat, sloping and bumpy ground: 14 % of them rolled, 5 % now
  CENTRE_OF_MASS_Y_M: 0.05,
  // Rapier's friction slip of each wheel, about a tyre's friction coefficient: 1000 held without limit, so a hard slide
  // tripped the car over its tyres instead of sliding. At 2 the brake still reaches its 18 m/s², and twice as many hard
  // slides slide (1.5 would cap braking near 15 m/s²)
  WHEEL_FRICTION: 2,
  // Rapier's vehicle examples' value, not separately measured here
  SUSPENSION_STIFFNESS: 24,
  // damped: with the default, a stop rebounded the car about 1 m/s backwards
  SUSPENSION_DAMPING: 10,
  // Rapier's brake input is not a force in newtons, and what it stops is the car's mass: 150 gave about 18 m/s² at 1200 kg
  // (the existing model's BRAKE_MS2 is 21). Per 1200 kg, so the car brakes the same at any mass: step() scales it
  BRAKE_PER_1200_KG: 150,
  // the rear's sideways grip while a slide runs (1 is normal): 0.25 slides without spinning out at full steer
  DRIFT_REAR_GRIP: 0.25,
  // m/s² taken off a car over its own top speed (after a turbo or a hill), where drive() fades it on a road (DRIVING.OVERSPEED_DRAG)
  OVERSPEED_BRAKE_MS2: 14,
  // how fast a roll or pitch dies down in the air and on the ground (1/s)
  ANGULAR_DAMPING: 0,
  // bumped when a number needs the car made again
  generation: 0,
};

type Field = Exclude<keyof typeof RAPIER_DRIVE, 'generation'>;

/** Adds the Rapier car's numbers to the registry, as `physics.drive.*`. */
export function registerRapierDriveTunables(t: Tunables): void {
  const add = (name: string, field: Field, spec: TunableSpec, rebuild = false) =>
    t.add(
      `physics.drive.${name}`,
      spec,
      () => RAPIER_DRIVE[field],
      v => {
        RAPIER_DRIVE[field] = v;
        if (rebuild) RAPIER_DRIVE.generation++;
      },
    );
  add(
    'mass',
    'MASS_KG',
    {
      unit: 'kg',
      min: 400,
      max: 3000,
      help: 'the car’s mass, separate from physics.car-mass (which the props’ world uses); changing it makes the car again',
    },
    true,
  );
  add(
    'chassis-offset',
    'CHASSIS_OFFSET_Y_M',
    {
      unit: 'm',
      min: -0.3,
      max: 0.6,
      help: 'the chassis box above the body’s centre; its top is the roof a rolled car rests on; makes the car again',
    },
    true,
  );
  add(
    'centre-of-mass',
    'CENTRE_OF_MASS_Y_M',
    {
      unit: 'm',
      min: -0.6,
      max: 0.6,
      help: 'the centre of mass above the body’s centre; lower rolls less; makes the car again',
    },
    true,
  );
  add('wheel-friction', 'WHEEL_FRICTION', {
    unit: 'slip',
    min: 0.5,
    max: 1000,
    help: 'how hard the tyres hold the road, about a friction coefficient',
  });
  add('suspension-stiffness', 'SUSPENSION_STIFFNESS', {
    unit: 'stiffness',
    min: 5,
    max: 80,
    help: 'how hard the springs push back',
  });
  add('suspension-damping', 'SUSPENSION_DAMPING', {
    unit: 'damping',
    min: 1,
    max: 40,
    help: 'how quickly the springs settle',
  });
  add('brake', 'BRAKE_PER_1200_KG', {
    unit: 'per 1200 kg',
    min: 20,
    max: 400,
    help: 'the braking force for each 1200 kg of the car’s mass, so the brakes stop it the same at any mass (150 is about 18 m/s²)',
  });
  add('drift-rear-grip', 'DRIFT_REAR_GRIP', {
    unit: 'share',
    min: 0,
    max: 1,
    help: 'of the rear grip left while sliding',
  });
  add('overspeed-brake', 'OVERSPEED_BRAKE_MS2', {
    unit: 'm/s²',
    min: 0,
    max: 40,
    help: "braking back down to the car's own top speed, as after a turbo or a hill",
  });
  add('angular-damping', 'ANGULAR_DAMPING', {
    unit: '1/s',
    min: 0,
    max: 10,
    help: 'how fast a roll or pitch dies down',
  });
}
