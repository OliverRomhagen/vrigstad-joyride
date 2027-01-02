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
  // Rapier's ray-cast vehicle has none of its own. 5 kept about 1.3° of lean in a turn at full lock, which a player found too
  // stiff; 3, with ROLL_INFLUENCE below at 0.6, leans 2.2–2.6° from 45 to 100 km/h, nearer a road car's 3–5°. 2 leaned
  // 0.2° more and, at LAT_MAX_MS2 26, kept more of it half a second after the turn. Even with no bar the lean comes mostly
  // from ROLL_INFLUENCE: at 0.35 the car leaned about 2° with none
  ANTI_ROLL: 3,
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
  // the most pull a held slide may add past the tyres (m/s²), to turn its line, and the most the line assist adds out of
  // a slide: the sliding tyres give about 6.5 on asphalt (DRIFT_SLIDING_TYRES_MS2). It caps the slide's turn at this / v, which sets how fast it can swing out:
  // 0.12 s to 0.4 rad at 8 m/s, 0.15 s at 10 and 0.25 s at 15 steered into it, where 35 took about twice as long.
  // Players found the old slide's swing too slow (#2861); it was held at 35 so the slide couldn't spin out, which its
  // wall now prevents
  DRIFT_ASSIST_MS2: 45,
  // what a held slide's sliding tyres pull the car round by on their own on asphalt (m/s²), measured: its cap on the
  // pull takes the rest. 5 let a slide left alone at 20 m/s pull 27 m/s², past the steering's grip cap of 26. On looser
  // ground it scales with the grip, as the cap does: measured about 7 on asphalt, 5 on gravel and 4 on grass
  DRIFT_SLIDING_TYRES_MS2: 6.5,
  // how near its wall a slide counts as at it, as a share of the wall: there it charges no turbo and washes out, but
  // for a donut held at full lock and throttle (DRIFT_DONUT_FULL_MS). A share, not an angle, so the narrow wall on grass or at speed still leaves room to hold a slide
  // off it. Under 1: the slide is held off its wall and only nears it, so at 1 one left alone would never wash out
  DRIFT_AT_WALL_SHARE: 0.9,
  // a held slide charges from the least of DRIFT_CHARGE_SLIP_RAD and this share of its wall, so a narrow wall still has
  // a band to charge in, between this and DRIFT_AT_WALL_SHARE; its range ends under the least of that one's, and that
  // one's least keeps the band over the charge's floor at the narrowest wall (rapier-drive.ts, SLIDE_CHARGE_LEAST_RAD),
  // so the band never closes
  DRIFT_CHARGE_SHARE: 0.5,
  // the widest a held slide opens (rad), its wall: left alone the rear comes round to it, as grip-first wants it
  // (#2861), and washes out there. Never wider than pulls the car round as hard as DRIFT_TIGHT_PULL_SHARE times gripping
  // may (LAT_MAX_MS2): about 0.82 at 14 m/s on asphalt, 0.45 at 20 and 0.3 at 25, less on gravel and grass; under
  // DRIFT_DONUT_TO_MS it opens toward DRIFT_DONUT_SLIP_RAD. A car type's drift.maxSlipRad takes its place. holdSlide
  // holds it, and DRIFT_DONUT_SLIP_RAD, at or under the line's own cap (DRIVING.DRIFT_MAX_SLIP), whatever they are set
  // to: past it the nose would chase an angle the line never reaches, and spin
  DRIFT_SLIP_RAD: 0.9,
  // the wall of a held slide at donut speeds (rad), under DRIFT_DONUT_FULL_MS, in place of DRIFT_SLIP_RAD: a donut's, as
  // wide as the slip cap, so full lock, full throttle and Space spin the car round a tight circle anywhere, 6 to 7.5 m
  // across at 29 to 36 km/h, as before #2861
  DRIFT_DONUT_SLIP_RAD: 1,
  // under this speed (m/s) a held slide is a donut's: its wall opens to DRIFT_DONUT_SLIP_RAD and, steered into at full
  // throttle, it keeps its speed at the wall instead of washing out, so it goes round one circle again and again. From
  // DRIFT_DONUT_TO_MS it is a corner's slide again, eased between. 10 and 12.5, about 36 and 45 km/h: a playtest of #2864
  // found donuts gone everywhere but the donut challenge's car park, and asked for them back below about 40 km/h
  DRIFT_DONUT_FULL_MS: 10,
  DRIFT_DONUT_TO_MS: 12.5,
  // how much harder than gripping (LAT_MAX_MS2) a held slide may pull the car round at town speeds, up to
  // DRIFT_TIGHT_FULL_MS, eased back to gripping's at DRIFT_TIGHT_TO_MS: the same playtest found no way round a tight
  // village corner, as a slide pulled no harder than gripping. At 1.4 a slide at 50 km/h turns 90° in 11.6 m, where
  // gripping takes 13.1 and a slide at 1 took 13.4 (under 45 km/h the donut's wider wall does it); past about 1.98 ((DRIFT_ASSIST_MS2 + DRIFT_SLIDING_TYRES_MS2) / LAT_MAX_MS2) the slide's own
  // turn cap clips it. From 22 m/s (79 km/h) a slide pulls no harder than gripping, and gains only
  // the speed it scrubs
  DRIFT_TIGHT_PULL_SHARE: 1.4,
  DRIFT_TIGHT_FULL_MS: 17,
  DRIFT_TIGHT_TO_MS: 22,
  // how fast a held slide opens by itself, left alone (rad/s): the oversteer the player has to catch (#2861). Left alone,
  // it opens slowly and then dies: at 36 km/h, after a tap of the steer, it is at nine tenths of its wall at about 2.3 s
  // (within 0.05 rad of it at 2.8 s) and washes out by 4.4 s, where 1.2 swung the rear round in 0.6 s. 0.8 also leaves a keyboard the narrowest swing that still charges: a countersteer
  // tapped 50 ms in every 200 holds 0.22 to 0.68 rad at 10 m/s, under a donut's wall (on the old 0.9 rad wall 0.21 to 0.54,
  // 0.13 to 0.52 at 0.7, and 0.54 to 0.70 at 1.2)
  DRIFT_OVERSTEER: 0.8,
  // how much faster a full lock opens a held slide, or a full countersteer closes it (rad/s): a steady countersteer of
  // about a fifth holds half its wall at 10 m/s, and a full one closes it in about 0.6 s. holdSlide holds it at least 0.5 over DRIFT_OVERSTEER, so a full
  // countersteer closes a slide whatever the two are tuned to
  DRIFT_STEER_RATE: 2.5,
  // the little a held slide countersteers by itself (1/s, times its angle), so an angle the player holds stays put;
  // never so much that a slide left alone falls short of its wall
  DRIFT_SELF_CATCH: 1,
  // what a slide at its wall loses (m/s²), in place of what the throttle gives a slide held off it, so one left alone
  // washes out under DRIVING.DRIFT_KEEP_V and ends without a turbo: holding a slide is the player's work. 3 ends one
  // left alone at 36 km/h about 1.6 s after it reaches its wall (2.8 s to 4.4 s after a tap of the steer); 8 took 1.4 s
  // on the old, narrower wall, and a full lock into a corner lost a third of its speed in half
  // a second
  DRIFT_WALL_DRAG: 3,
  // the share of the engine's pull a slide held off its wall keeps (drive()'s DRIVING.DRIFT_THR, 0.35, for traffic and the
  // police): 0.35, less DRIVING.DRIFT_DRAG, left a worked slide too weak to power round a roundabout ("orkar knappast
  // att sladda runt i rondellen"). At its wall the throttle still gives nothing, so a slide left alone still washes out
  // The EPA and the traktor (acc 4 and 3.5) still lose a little in one. A slide out-pulls gripping near top speed only
  // past an acc of about 2.5 / (DRIFT_THROTTLE − 0.4), 16.7 here: the rc car with its engine upgrade (15.6) is near, so
  // a raise much past this turns Space into a boost
  DRIFT_THROTTLE: 0.55,
  // how stiff a held slide's wall is (1/s): the slide is slowed to this times what is left to the wall, so it meets it
  // without overshooting, and is held off straight the same way, so it can't swing over into a slide the other way. It
  // makes a spring with DRIFT_YAW_RESPONSE, damped by half the square root of response over swing: 0.5 at 20 and 20,
  // 0.41 at swing 30, the most it is tuned to; 0.35 at 40 overshot, and response 1 with swing 20 swung to and fro
  DRIFT_SWING: 20,
  // how fast a held slide's turn eases to the one the steering asks for (1/s): 0.05 s still gives the swing-out some weight;
  // 10 was 0.05 s slower to swing out. Kept at least about DRIFT_SWING, or the slide swings to and fro (above)
  DRIFT_YAW_RESPONSE: 20,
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
  // Space with the wheel straight, or below a slide's start speed: each rear wheel takes this share of what the foot
  // brake (S) puts on a wheel, and the front wheels none, so the key still answers without starting a slide (#2866). The
  // rear wheels alone, with no BRAKE_GRIP_ALONG, slow the car by 2.9 m/s² on asphalt on top of lifting off's 2, 4.9 in all
  // (measured), where S stops it at 21
  HANDBRAKE_SHARE: 0.22,
  // how long S is held with the car stopped before it reverses (s), so a held brake doesn't creep backwards (#2866)
  REVERSE_DELAY_S: 0.25,
  // where the tyres' push meets the body, as a share of the way from the centre of mass down to the ground (Bullet's
  // roll influence): at 1 a sideways slide into a curb levers the car over it, lower keeps it on its wheels. 0.35 left
  // hardly any lean in a turn; at 0.6 a slide into a 15 cm curb at 80 km/h tips it 11° (4° at 0.35), the most at any speed:
  // faster, it hops the curb. It scales the brake's dive and the throttle's squat too, by 1.7×: a hard stop from 100 km/h
  // dips the nose 1.2°, from 0.6°
  ROLL_INFLUENCE: 0.6,
  // the speed at which the front wheels' lock has halved (m/s), as STEERING.LOCK_FADE_MS is drive()'s: its 13 left 7° of
  // lock at 90 km/h, and the playtest of #2551 found the car heavy to steer at speed. At 17 a small correction at 90 km/h
  // turns it half as far again (9.6° in half a second at a third of the stick, from 6.4°)
  LOCK_FADE_MS: 17,
  // the most sideways pull the steering assist turns the car by (m/s²), for a car type without its own, as
  // DRIVING.LAT_MAX_MS2 (14) is drive()'s: there the car ran wide of a corner it was steered round. The tyres give about 15.5
  // of it; a full lock held at 50 km/h scrubs speed and keeps tightening the turn. Grip-first (#2861): at 17 the
  // tightest turn at 72 km/h was 31 m in radius and a tight village bend couldn't be taken fast; at 26 it is 21 m, and
  // 12.5 m at 54 km/h. There the wheels' lock (LOCK_FADE_MS) allows about 28, so sport tyres' higher cap meets the lock
  // and helps only above that speed. The tyres hold about 15.5: past it the assist turns the car, which shows no lean
  // and no squeal, the same share on every ground
  LAT_MAX_MS2: 26,
  // after a slide or a flick, how long the rear takes to grip again (s), as DRIVING.RECOVER_S (0.9) is drive()'s: there a
  // slide let go slid on for most of a second
  RECOVER_S: 0.55,
  // in a held slide, how fast the line follows the nose (1/s), as DRIVING.DRIFT_GRIP (1.6) is drive()'s: there the line
  // turned 63° in a second of slide at 15 m/s while the nose turned 114°, and the playtest called it slippery; at 2.6, 78°
  DRIFT_LINE_GRIP: 2.6,
  // how much looser each flick leaves the rear (s of RECOVER_S), as DRIVING.FLICK_LOOSE (0.5 of 0.9) is drive()'s: the same
  // share of the shorter recovery, so each flick of a run still swings the car more than the last
  FLICK_LOOSE_S: 0.3,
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
    help: 'how far open a held slide must be to charge a turbo, at the most: from the least of this and drift-charge-share of its wall, never under 0.08 rad',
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
    help: 'the most pull a held slide adds past the tyres to turn its line; its turn is held under this over the speed, which sets how fast it swings out',
  });
  add('drift-slip', 'DRIFT_SLIP_RAD', {
    unit: 'rad',
    // no narrower than a held slide's least wall (SLIDE_LEAST_WALL_RAD, rapier-drive.ts), under which the band a
    // charge is held in is too thin to hold
    min: 0.15,
    max: 1,
    help: 'the widest a held slide opens, its wall, where one left alone washes out; never wider than pulls drift-tight-pull times as hard as gripping may, nor than driving.drift-max-slip; at donut speeds it opens toward drift-donut-slip',
  });
  add('drift-donut-slip', 'DRIFT_DONUT_SLIP_RAD', {
    unit: 'rad',
    min: 0.1,
    max: 1,
    help: 'the wall of a held slide at donut speeds (under drift-donut-full), where it is wider than drift-slip: it only ever widens a donut, never narrows it; never wider than driving.drift-max-slip',
  });
  // no higher than 13.5: the fade to drift-donut-to runs over at least 0.5 m/s (FADE_LEAST_MS, rapier-drive.ts), so
  // at 14 the donut's wall reached 14.5 m/s, past drift-donut-to's ceiling below
  add('drift-donut-full', 'DRIFT_DONUT_FULL_MS', {
    unit: 'm/s',
    min: 6,
    max: 13.5,
    help: 'under this a held slide spins a donut: its wall opens to drift-donut-slip, and steered into at full throttle it keeps its speed there',
  });
  // no higher than 14: a donut's wall has no pull cap, so with it at 18 a slide held round a bend at 54 km/h opened
  // near 1 rad, pulled about 37 m/s², past drift-tight-pull's 1.4 times gripping, and kept its speed
  add('drift-donut-to', 'DRIFT_DONUT_TO_MS', {
    unit: 'm/s',
    min: 8,
    max: 14,
    help: 'from this a held slide washes out at its wall again, eased from drift-donut-full; held at least 0.5 over it',
  });
  add('drift-tight-pull', 'DRIFT_TIGHT_PULL_SHARE', {
    unit: '×',
    min: 1,
    max: 1.8,
    help: 'how much harder than max-sideways-accel a held slide may pull round at town speeds, so Space takes a tight corner tighter',
  });
  add('drift-tight-full', 'DRIFT_TIGHT_FULL_MS', {
    unit: 'm/s',
    min: 12,
    max: 22,
    help: 'up to this a held slide pulls drift-tight-pull times as hard as gripping',
  });
  add('drift-tight-to', 'DRIFT_TIGHT_TO_MS', {
    unit: 'm/s',
    min: 13,
    max: 30,
    help: 'from this a held slide pulls no harder than gripping, eased from drift-tight-full; held at least 0.5 over it',
  });
  // never near 0: holdSlide's own countersteer is held under nine tenths of it (SELF_CATCH_MOST_SHARE), so at 0 a slide left alone would never
  // open, meet its wall or wash out, and would charge for as long as Space is held. Too little is as bad, as the wall
  // widens while the car slows: at 36 km/h, at 0.2 a slide left alone was still short of it after 12 s; at 0.4 it meets
  // it at 6.1 s and washes out by 6.8, about twice the default's 2.8 and 4.4
  add('drift-oversteer', 'DRIFT_OVERSTEER', {
    unit: 'rad/s',
    min: 0.4,
    max: 3,
    help: 'how fast a held slide opens by itself, left alone: the oversteer to catch; drift-steer-rate is held at least 0.5 over it, so a full countersteer still closes a slide',
  });
  add('drift-steer-rate', 'DRIFT_STEER_RATE', {
    unit: 'rad/s',
    min: 0.5,
    max: 5,
    help: 'how much faster a full lock opens a held slide, or a full countersteer closes it; held at least 0.5 over drift-oversteer, so a full countersteer still closes a slide',
  });
  add('drift-self-catch', 'DRIFT_SELF_CATCH', {
    unit: '1/s',
    min: 0,
    max: 3,
    help: 'how much a held slide countersteers by itself, times its angle, so a held angle stays put; held under what would stop a slide left alone short of its wall',
  });
  add('drift-throttle', 'DRIFT_THROTTLE', {
    unit: 'share',
    min: 0,
    max: 1,
    help: 'of the engine left to a slide held off its wall; at the wall the throttle gives nothing, so one left alone still washes out',
  });
  add('drift-sliding-tyres', 'DRIFT_SLIDING_TYRES_MS2', {
    unit: 'm/s²',
    min: 0,
    max: 15,
    help: 'what a held slide’s sliding tyres pull the car round by on their own, on asphalt; its wall is held to what pulls no harder than max-sideways-accel with this on top',
  });
  add('drift-at-wall', 'DRIFT_AT_WALL_SHARE', {
    unit: 'share',
    // well over SLIDE_CHARGE_LEAST_RAD / SLIDE_LEAST_WALL_RAD (about 0.53, rapier-drive.ts), under which the narrowest wall
    // leaves no band to charge in: at 0.85 the band there is still 0.0475 rad wide, room to hold a charge in
    min: 0.85,
    max: 0.95,
    help: 'of its wall a held slide counts as at it from: there it charges nothing and washes out, but for a donut steered into at full throttle',
  });
  add('drift-charge-share', 'DRIFT_CHARGE_SHARE', {
    unit: 'share',
    min: 0.1,
    max: 0.6,
    help: 'of its wall a held slide charges a turbo from, when that is less than drift-charge-slip; up to drift-at-wall',
  });
  // at least 1.5: a slide left at its wall then still washes out within about 7 s from 10 m/s (18 s at 0.5, and never at 0)
  add('drift-wall-drag', 'DRIFT_WALL_DRAG', {
    unit: 'm/s²',
    min: 1.5,
    max: 20,
    help: 'what a slide at its wall loses, in place of what the throttle gives one held off it, so one left alone washes out with no turbo',
  });
  add('drift-swing', 'DRIFT_SWING', {
    unit: '1/s',
    min: 5,
    max: 30,
    help: 'how stiff a held slide’s wall is, and its stop at straight: higher meets them harder; past drift-yaw-response it overshoots and swings to and fro',
  });
  add('drift-yaw-response', 'DRIFT_YAW_RESPONSE', {
    unit: '1/s',
    min: 1,
    max: 40,
    help: 'how fast a held slide’s turn eases to the one the steering asks for; keep it at least about drift-swing, or the slide swings to and fro',
  });
  add('lock-fade-speed', 'LOCK_FADE_MS', {
    unit: 'm/s',
    min: 1,
    max: 60,
    help: 'the speed at which the front wheels’ lock has halved; higher steers more at speed',
  });
  add('max-sideways-accel', 'LAT_MAX_MS2', {
    unit: 'm/s²',
    min: 3,
    max: 30,
    help: 'the most sideways pull the steering turns the car by, for a car type without its own',
  });
  add('grip-recovery', 'RECOVER_S', {
    unit: 's',
    min: 0.1,
    max: 5,
    help: 'after a slide or a flick, how long the rear takes to grip again',
  });
  add('drift-line-grip', 'DRIFT_LINE_GRIP', {
    unit: '1/s',
    min: 0.1,
    max: 20,
    help: 'in a held slide, how fast the line follows the nose; lower slides on',
  });
  add('flick-loose', 'FLICK_LOOSE_S', {
    unit: 's',
    min: 0,
    max: 2,
    help: 'how much looser each flick leaves the rear, in seconds of grip-recovery',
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
  add('handbrake-share', 'HANDBRAKE_SHARE', {
    unit: 'share',
    min: 0,
    max: 0.5,
    help: 'Space with the wheel straight or slow: the share of the foot brake each rear wheel takes, the front none',
  });
  add('reverse-delay', 'REVERSE_DELAY_S', {
    unit: 's',
    min: 0,
    max: 1,
    help: 'how long S is held with the car stopped before it reverses',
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
