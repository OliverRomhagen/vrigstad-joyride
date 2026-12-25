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
  // car (forces applied at the contact patches roll the body far more than the old connection-point seam did). The body's
  // centre sits 0.73 m above the ground, so -0.3 puts it 0.43 m up, at the chassis box's floor: the car rolls over near
  // 1.6 g, above the tyres' 1.45 grip; at -0.2, a real car's 0.53 m, it would roll near 1.3 g, below what they grip
  CENTRE_OF_MASS_Y_M: -0.3,
  // Rapier's vehicle examples' value, not separately measured here
  SUSPENSION_STIFFNESS: 24,
  // damped: with Rapier's default, a stop rebounded the car about 1 m/s backwards. At 10 a turn's lean took 0.8 s to
  // build and outlasted the turn by a second, a body that seemed to float apart from its tyres; 4 builds it in 0.4 s and
  // still doesn't bounce off a curb
  SUSPENSION_DAMPING: 4,
  // the most one spring pushes, per 1200 kg (N; step() scales it with the mass): Rapier's 6000 is about twice what a wheel
  // carries standing, so a curb at 50 km/h met the cap, the damper went with it and the body sank 21 cm toward the road
  SPRING_CAP_PER_1200_KG: 12000,
  // the anti-roll bar, in the springs' units (per kg, per m): it pushes each axle's more compressed side up and the other
  // down by this times the difference, so the body leans less and sooner in a turn without stiffening the ride over a bump.
  // Rapier's ray-cast vehicle has none of its own. 5 keeps about 1.5° of lean in a 1 g turn, gone half a second after it
  ANTI_ROLL: 5,
  // the foot brake's input, per 1200 kg so the car brakes the same at any mass (step() scales it): through the tyres it
  // asks more than they hold, so they set the stop, with BRAKE_GRIP_ALONG at about drive()'s BRAKE_MS2 (21)
  BRAKE_PER_1200_KG: 220,
  // the tyres and the brakes reach about 0.25 m/s in a step; damage starts at CRASH_MIN_MS (health.ts), so a scrape below
  // it is only heard
  CRASH_DV_MS: 3,
  // on top of what the tyres turn the body by, which already swings it
  FLICK_YAW_SHARE: 0.5,
  // just under drive()'s DRIFT_MAX_SLIP (1), where its held slide sits, so a slide let go about as wide as drive()'s comes back
  // over RECOVER_S, and only one opening wider, toward a spin, is caught. While the drift is held, the rear grip is low at
  // any angle
  DRIFT_HOLD_SLIP_RAD: 0.9,
  DRIFT_FULL_SLIP_RAD: 1.3,
  DRIFT_YAW_DAMPING: 8,
  // below drive()'s 0.25 (cars.ts), so a narrow slide held through a tight turn charges too, well inside the hold angle
  DRIFT_CHARGE_SLIP_RAD: 0.15,
  // the most m/s² taken off a car over its own top speed (down a hill, on a tow line, from a blast or as a turbo ends): on a
  // road the excess fades as drive()'s does (DRIVING.OVERSPEED_DRAG), off it or over a lower limit it is braked at this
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
  // out of a held slide, how fast the nose's turn is pulled to the one drive() steers (1/s): the tyres alone turned in
  // late (0.82 s to 90% of drive()'s turn at full lock at 30 km/h, 0.43 s with this; a test pins it) and short (8% less),
  // and a slide let go with the steering held spun on
  STEER_ASSIST: 12,
  // out of a held slide, the slip past this is turned back toward the nose as drive()'s grip turns it: about the tyres'
  // peak slip angle, so a gripping car's own slip is the tyres' and only a slide is helped out of
  LINE_ASSIST_FROM_RAD: 0.12,
  // after a hit, the assist above is held off and fades back in over this long, or it pulls the spin a hit gives the car
  // back to the steering's turn within a tenth of a second
  ASSIST_AFTER_CRASH_S: 1,
  // braking, how much further the tyres grip along the wheel than across (as ABS and a tyre's own shape give): with the
  // brake input below, the car stops from 100 km/h in about drive()'s distance (BRAKE_MS2 21) instead of 27 m
  BRAKE_GRIP_ALONG: 1.5,
  // where the tyres' push meets the body, as a share of the way from the centre of mass down to the ground (Bullet's
  // roll influence): at 1 a sideways slide into a curb levers the car over it, lower keeps it on its wheels
  ROLL_INFLUENCE: 0.35,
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
  add('spring-cap', 'SPRING_CAP_PER_1200_KG', {
    unit: 'N per 1200 kg',
    min: 3000,
    max: 40000,
    help: 'the most one spring pushes, for each 1200 kg of the car’s mass; about 3000 holds a wheel up standing still, so near it a bump bottoms the car out',
  });
  add('anti-roll', 'ANTI_ROLL', {
    unit: 'stiffness',
    min: 0,
    max: 80,
    help: 'the anti-roll bar: how hard each axle’s two springs are kept level with each other, in the springs’ units; more leans less in a turn',
  });
  add('brake', 'BRAKE_PER_1200_KG', {
    unit: 'per 1200 kg',
    min: 20,
    max: 400,
    help: 'the braking force for each 1200 kg of the car’s mass, so the brakes stop it the same at any mass; past about 220 the tyres set the stop',
  });
  add('crash-dv', 'CRASH_DV_MS', {
    unit: 'm/s',
    min: 0.5,
    max: 15,
    help: 'the change in speed over one step, at the car’s ends, that counts as a hit rather than the tyres or the brakes',
  });
  add('flick-yaw', 'FLICK_YAW_SHARE', {
    unit: 'share',
    min: 0,
    max: 2,
    help: 'of driving.flick-spin a flick adds to the car’s turn, on top of what the tyres turn it by',
  });
  add('drift-hold-slip', 'DRIFT_HOLD_SLIP_RAD', {
    unit: 'rad',
    min: 0.2,
    max: 1.5,
    help: 'after a slide or a flick, how far open it is before the rear’s grip starts coming back',
  });
  add('drift-full-slip', 'DRIFT_FULL_SLIP_RAD', {
    unit: 'rad',
    min: 0.3,
    max: 2,
    help: 'after a slide or a flick, how far open it is when the rear has all its grip back; above drift-hold-slip',
  });
  add('drift-yaw-damping', 'DRIFT_YAW_DAMPING', {
    unit: '1/s',
    min: 0,
    max: 30,
    help: 'how hard a slide opened to drift-full-slip is damped toward its line after it ends',
  });
  add('drift-charge-slip', 'DRIFT_CHARGE_SLIP_RAD', {
    unit: 'rad',
    min: 0,
    max: 1,
    help: 'how far open a held slide must be to charge a turbo',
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
    help: "the most braking back down to a car's top speed, as after a hill, a tow or a blast: on a road the excess fades instead, at this at most",
  });
  add('steer-assist', 'STEER_ASSIST', {
    unit: '1/s',
    min: 0,
    max: 30,
    help: 'out of a held slide, how fast the turn is pulled to the one the steering asks; 0 leaves it to the tyres',
  });
  add('line-assist-from', 'LINE_ASSIST_FROM_RAD', {
    unit: 'rad',
    min: 0,
    max: 1,
    help: 'out of a held slide, the slip past which the car’s line is turned back toward its nose',
  });
  add('assist-after-crash', 'ASSIST_AFTER_CRASH_S', {
    unit: 's',
    min: 0,
    max: 3,
    help: 'after a hit, how long the steering and line assist take to fade back in, so the hit’s spin plays out; 0 keeps them on',
  });
  add('brake-grip-along', 'BRAKE_GRIP_ALONG', {
    unit: '×',
    min: 1,
    max: 2.5,
    help: 'braking, how much further the tyres grip along the wheel than across',
  });
  add('roll-influence', 'ROLL_INFLUENCE', {
    unit: 'share',
    min: 0,
    max: 1,
    help: 'where the tyres push the body, from its centre of mass (0) to the ground (1); lower rolls less at a curb',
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
