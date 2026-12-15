// The Rapier car's numbers (#787) in the tunables registry, as physics.drive.*, so the console's tune and the tune panel
// change them while you drive. Pure: no three.js or DOM. The car reads RAPIER_DRIVE every step, so most numbers apply at
// once; the mass and the chassis box are made into the body when the car is placed, so changing them bumps `generation`
// and the car is made again.
import { PHYSICS } from './physics-tunables';
import type { TunableSpec, Tunables } from './tunables';

export const RAPIER_DRIVE = {
  // shortcut: one mass for every car type, starting at the shared physics world's, so a car weighs the same to a prop as
  // to the road; tune by feel. The brake and the springs' force cap were measured at 1200 kg and are scaled from there
  MASS_KG: PHYSICS.CAR_MASS_KG,
  // the chassis box's centre above the body's centre: higher lets a car roll more easily
  CHASSIS_OFFSET_Y_M: 0.185,
  // Rapier's friction slip of each wheel: how hard a tyre holds; a first guess, the feel will say
  WHEEL_FRICTION: 1000,
  // Rapier's vehicle examples' value, not separately measured here
  SUSPENSION_STIFFNESS: 24,
  // damped: with the default, a stop rebounded the car about 1 m/s backwards
  SUSPENSION_DAMPING: 10,
  // Rapier's brake input is not a force in newtons, and what it stops is the car's mass: 150 gave about 18 m/s² at 1200 kg
  // (the existing model's BRAKE_MS2 is 21), so the starting mass gets the same share of it
  BRAKE: (150 * PHYSICS.CAR_MASS_KG) / 1200,
  // the rear's sideways grip while a slide runs (1 is normal): 0.25 slides without spinning out at full steer
  DRIFT_REAR_GRIP: 0.25,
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
    { unit: 'kg', min: 400, max: 3000, help: 'the car’s mass; changing it makes the car again' },
    true,
  );
  add(
    'chassis-offset',
    'CHASSIS_OFFSET_Y_M',
    {
      unit: 'm',
      min: -0.3,
      max: 0.6,
      help: 'the chassis above the centre of mass; higher rolls more easily; makes the car again',
    },
    true,
  );
  add('wheel-friction', 'WHEEL_FRICTION', {
    unit: 'slip',
    min: 100,
    max: 5000,
    help: 'how hard the tyres hold the road',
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
  add('brake', 'BRAKE', {
    unit: 'input',
    min: 20,
    max: 400,
    help: 'the braking force (150 per 1200 kg of mass is about 18 m/s²)',
  });
  add('drift-rear-grip', 'DRIFT_REAR_GRIP', {
    unit: 'share',
    min: 0,
    max: 1,
    help: 'of the rear grip left while sliding',
  });
  add('angular-damping', 'ANGULAR_DAMPING', {
    unit: '1/s',
    min: 0,
    max: 10,
    help: 'how fast a roll or pitch dies down',
  });
}
