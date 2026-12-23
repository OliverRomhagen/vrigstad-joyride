// The Rapier car's numbers (#787) in the tunables registry, as physics.drive.*, so the console's tune and the tune panel
// change them while you drive. Pure: no three.js or DOM. The car reads RAPIER_DRIVE every step, so most numbers apply at
// once; the mass and the chassis box are made into the body when the car is placed, so changing them bumps `generation`
// and the car is made again.
import { PHYSICS } from './physics-tunables';
import type { TunableSpec, Tunables } from './tunables';
import type { TyreParams } from './tyre';
// The mass the brake and the springs' force cap were measured at; both scale from it.
export const MEASURED_AT_KG = 1200;

// The car's tyre numbers (drive-v5's DRIVE_V5, #1997): the bike (#1996) adds its own instance of TyreParams later.
export const CAR_TYRE: TyreParams = {
  // a road tyre's 1.05 gave about 1 g in a corner, where drive() gives 1.4 (LAT_MAX_MS2) and players know that car:
  // this matches it, after what load transfer costs
  mu: 1.45,
  slideGrip: 0.72, // what a sliding tyre keeps of its peak: the grip a drift is held on
  slideFalloff: 1.2, // past the peak, how soon the grip falls to slideGrip (in peak slips)
  peakSlipAngle: 0.15, // about 8.5°
  loadExp: 0.85, // below 1: twice the load gives less than twice the grip, so weight transfer costs grip overall
  // keyboard throttle, brake and lock are all or nothing: without it a full press spins or locks the tyres past their
  // peak, where grip falls, so half throttle beat full and throttle in a bend threw the rear out
  assist: 0.95,
};

export const RAPIER_DRIVE = {
  // shortcut: one mass for every car type, starting at the shared physics world's, so a car weighs the same to a prop as
  // to the road; tune by feel. Read when this module loads, before ?tune= applies, so physics.car-mass in the address
  // doesn't reach it: set physics.drive.mass too. The brake and the springs' force cap were measured at 1200 kg and are scaled from there
  MASS_KG: PHYSICS.CAR_MASS_KG,
  // the chassis box's centre above the body's centre: its top is the roof a rolled car rests on
  CHASSIS_OFFSET_Y_M: 0.185,
  // the centre of mass above the body's centre (m): lower, and a sideways pull at the tyres has less leverage to roll the
  // car. The body's centre sits 0.73 m above the ground, so -0.2 puts the centre of mass 0.53 m up, as a real car's,
  // with a rollover threshold near 1.3 g against the tyres' 1.05: forces applied at the contact patches roll the body far
  // more than the old connection-point seam did, which sat at 0.05
  // -0.3 (0.43 m up, the chassis box's floor) for the tyres' 1.45: at -0.2 the car would roll over near 1.3 g, below
  // what they now grip; here near 1.6 g
  CENTRE_OF_MASS_Y_M: -0.3,
  // Rapier's vehicle examples' value, not separately measured here
  SUSPENSION_STIFFNESS: 24,
  // damped: with the default, a stop rebounded the car about 1 m/s backwards
  SUSPENSION_DAMPING: 10,
  // the foot brake's input, per 1200 kg so the car brakes the same at any mass (step() scales it): through the tyres it
  // asks more than they hold, so they set the stop, at about 14 m/s² (drive()'s BRAKE_MS2 is 21)
  BRAKE_PER_1200_KG: 150,
  // m/s² taken off a car over its own top speed (down a hill, on a tow line or from a blast), where drive() fades it on a road (DRIVING.OVERSPEED_DRAG)
  OVERSPEED_BRAKE_MS2: 14,
  // the rear's sideways grip while a slide runs (1 is normal), as drive()'s DRIFT_GRIP is its: 0.25 slid without spinning
  // out at full steer on the old tyres
  DRIFT_REAR_GRIP: 0.25,
  // the most pull a held slide may add past the tyres (m/s²), to turn its line as drive()'s slide turns: the sliding tyres
  // give about 5, a donut at 10 m/s needs about 34 at DRIFT_YAW, all but the whole of it; above about 10 m/s a slide asks for more and runs wider than drive()'s
  DRIFT_ASSIST_MS2: 35,
  // how much faster the nose turns in a held slide than when gripping, as drive()'s DRIVING.DRIFT_YAW is its: drive()'s 1.7
  // played wide on this car in the playtest of 2165, so a held donut at 10 m/s turns about 195°/s, about 6 m across
  DRIFT_YAW: 2.4,
  // how fast a held slide's turn eases to DRIFT_YAW (1/s): 0.1 s gives the swing-out its weight
  DRIFT_YAW_RESPONSE: 10,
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
    help: 'the braking force for each 1200 kg of the car’s mass, so the brakes stop it the same at any mass; past 150 the tyres set the stop, at about 14 m/s²',
  });
  add('drift-rear-grip', 'DRIFT_REAR_GRIP', {
    unit: 'share',
    min: 0,
    max: 1,
    help: 'of the rear grip left while sliding',
  });
  add('drift-assist', 'DRIFT_ASSIST_MS2', {
    unit: 'm/s²',
    min: 0,
    max: 60,
    help: 'the most pull a held slide adds past the tyres to turn its line: a donut at 10 m/s needs about 34 at its drift yaw',
  });
  add('drift-yaw', 'DRIFT_YAW', {
    unit: '×',
    min: 0.5,
    max: 4,
    help: 'how much faster the nose turns in a held slide; drive() has its own, driving.drift-yaw',
  });
  add('drift-yaw-response', 'DRIFT_YAW_RESPONSE', {
    unit: '1/s',
    min: 1,
    max: 40,
    help: 'how fast a held slide’s turn eases to its drift yaw',
  });
  add('overspeed-brake', 'OVERSPEED_BRAKE_MS2', {
    unit: 'm/s²',
    min: 0,
    max: 40,
    help: "braking back down to the car's own top speed, as after a hill, a tow or a blast",
  });
  add('angular-damping', 'ANGULAR_DAMPING', {
    unit: '1/s',
    min: 0,
    max: 10,
    help: 'how fast a roll or pitch dies down',
  });
  // the tyre numbers are read every step, so a change applies at once
  const tyre = (name: string, field: keyof TyreParams, spec: TunableSpec) =>
    t.add(
      `physics.drive.tyre.${name}`,
      spec,
      () => CAR_TYRE[field],
      v => {
        CAR_TYRE[field] = v;
      },
    );
  tyre('mu', 'mu', {
    unit: 'share',
    min: 0.2,
    max: 2,
    help: 'the tyre’s grip on dry asphalt at the reference load, about a friction coefficient',
  });
  tyre('slide-grip', 'slideGrip', {
    unit: 'share',
    min: 0,
    max: 1,
    help: 'what a sliding tyre keeps of its peak grip',
  });
  tyre('slide-falloff', 'slideFalloff', {
    unit: 'peak slips',
    min: 0.2,
    max: 5,
    help: 'past the peak, how soon the grip falls to the sliding grip',
  });
  tyre('peak-slip-angle', 'peakSlipAngle', {
    unit: 'rad',
    min: 0.03,
    max: 0.6,
    help: 'the slip angle at which the tyre grips most; 0.15 is about 8.5°',
  });
  tyre('assist', 'assist', {
    unit: 'share',
    min: 0,
    max: 1,
    help: 'how near its peak traction control and ABS hold the tyre under throttle and brake; 0 turns them off',
  });
  tyre('load-exp', 'loadExp', {
    unit: 'exponent',
    min: 0.5,
    max: 1,
    help: 'how grip scales with load; below 1, twice the load gives less than twice the grip',
  });
}
