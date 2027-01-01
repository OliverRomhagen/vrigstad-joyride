// Everything that sets one car type apart, in one table: speed, handling, springs and paint. A model in
// render/vehicle-registry.ts can override parts of it. Pure data and functions, no three.js.
import type { Handling } from './handling';

export type CarType =
  | 'volvo'
  | 'saab'
  | 'epa'
  | 'traktor'
  | 'polis'
  | 'crosser'
  | 'flakmoped'
  | 'jetski'
  | 'buss'
  | 'rc';

/** How a vehicle type moves (#2786): on its wheels over the ground, or floating on a lake (sim/water-drive.ts). */
export const Locomotion = { GROUND: 'ground', WATER: 'water' } as const;
export type Locomotion = (typeof Locomotion)[keyof typeof Locomotion];

/** Where a roof is flat, in the car's frame (m, +z to the rear): its height, where it runs, and how far out from the middle. */
export type FlatRoof = { y: number; zFront: number; zBack: number; halfWidth: number };

export type Suspension = {
  /** Natural frequency of the springs in Hz; lower is softer and floatier. */
  freqHz: number;
  /** Damping ratio: 1 settles without overshoot, lower rocks a little before settling. */
  damping: number;
  /** Radians of roll per m/s² of sideways acceleration, and the most roll the body reaches. */
  rollPerAcc: number;
  maxRollRad: number;
  /** Radians of pitch per m/s² of forward acceleration (nose up when accelerating), and the most pitch. */
  pitchPerAcc: number;
  maxPitchRad: number;
  /** Metres the body sinks per m/s² of upward ground acceleration, and the most it moves either way. */
  heavePerAcc: number;
  maxHeaveM: number;
};

export type VehicleSpec = {
  name: string;
  /** Top speed on a road, m/s. */
  max: number;
  /** Acceleration from standstill, m/s². */
  acc: number;
  /** Share of the top speed off the road. */
  off: number;
  /** The type's own paint colours: what a new car is picked from, unless `spawnCols` says otherwise, and what Plåt-Pelle can respray it. */
  cols: readonly string[];
  /** The paints a new car of this type comes in, where that isn't all of `cols`. */
  spawnCols?: readonly string[];
  /** The body's length and width (m, no mirrors): its hitbox (sim/car-body.ts). */
  lengthM: number;
  widthM: number;
  /** How far the body's middle lies ahead of the car's origin, where its wheels are measured from (m); 0 if left out. */
  bodyAheadM?: number;
  /**
   * What you can stand on (#451), in m above the ground: the body's top at its ends (bonnet, boot or load bed), and its
   * roof, which runs from `roofRearM` to `roofFrontM` along the car, in m ahead of its middle (behind it is negative).
   */
  deckM: number;
  roofM: number;
  roofRearM: number;
  roofFrontM: number;
  /** The flat top of its model's roof, where a roof box sits; none for a car that takes no roof parts. */
  flatRoof?: FlatRoof;
  handling: Handling;
  /**
   * Where its tyres are, in m ahead of and behind the car's centre, when they aren't where `handling` puts them: a
   * model that turns as its type (`steersAsType`) and is drawn with a longer wheelbase. What a spike hits (spikes.ts tyreHit).
   */
  tyresM?: TyresM;
  /** How the body moves on its springs; only rendering reads it. */
  suspension: Suspension;
  /** A two-wheeler (#299): it has no glass to crack, its rider is drawn on it, and Space slides it rather than braking. */
  twoWheel?: true;
  /**
   * A moped you sit on in the open, such as the cargo moped: no cab, glass or doors, and your body is drawn on its
   * saddle. A two-wheeler is ridden so too, but leans and hops; this one doesn't.
   */
  saddle?: RiderSeat;
  /** One head and tail lamp, in the middle, this high above the ground (m), where a car has a pair at each end. */
  oneLampY?: number;
  /** How much the body buzzes on rough ground, in m at speed on gravel or grass; none for a car. Only rendering reads it. */
  buzzM?: number;
  /**
   * A radio-controlled toy (#703): nobody gets in, E takes its remote instead, and you steer it from where you
   * stand. The fleet never spawns one.
   */
  toy?: true;
  /** It only stands in the village, as the bus at its stop (#194): nobody takes it, so it never comes to Plåt-Pelle's workshop, and the lists of cars to drive leave it out. Read through canBeDriven. */
  standsOnly?: true;
  /**
   * Its rear never breaks loose: braking in a turn only slows it, and throwing its weight left and right doesn't start a
   * slide. Its yaw cap (latMaxMs2) still holds, as the player's car's does.
   */
  grips?: true;
  /** How it moves: on the ground when left out, as every car does, or on water, where it floats and can't leave the lake. */
  locomotion?: Locomotion;
  /** How it drifts, where not as a car (DRIVING): the most its nose points off its line (rad), and how much faster than gripping it swings. */
  drift?: { maxSlipRad: number; yaw: number };
};

/** Where a rider's body and eyes are on an open moped, in the car's frame (m; x right, y up, -z forward). */
export type RiderSeat = {
  hips: { y: number; z: number };
  /** how far the chest leans forward, rad */
  leanRad: number;
  /** the right foot's pedal and hand's grip; the left mirror them */
  peg: { x: number; y: number; z: number };
  grip: { x: number; y: number; z: number };
  /** the steering node's origin, which the grips turn with */
  bars: { y: number; z: number };
  eye: { y: number; z: number };
};

/** Whether you sit on it in the open: a two-wheeler, or a moped with a saddle. */
export const isRidden = (t: Pick<VehicleSpec, 'twoWheel' | 'saddle'>) => !!(t.twoWheel || t.saddle);

/** Whether it is there to be driven: not one that only stands in the village (`standsOnly`). */
export const canBeDriven = (t: Pick<VehicleSpec, 'standsOnly'>) => !t.standsOnly;

// Wheelbase and rear axle are where the procedural model draws its wheels, and length and width its body (render/models.ts;
// the tractor's from its rear wheels to its bonnet); a GLB model brings its own measured ones.
// Response times: the civilian cars answer a little late, so they feel some weight; the police stay sharp for the chase.
// The tunables registry (car-tunables.ts) changes the numbers in each spec while the game runs; a type's spec is never replaced.
/** Each vehicle type's spec: its name as players read it, its speeds (m/s), size (m) and handling. */
export const VEHICLE_SPECS: Readonly<Record<CarType, VehicleSpec>> = {
  volvo: {
    name: 'Volvo 240',
    max: 38,
    acc: 7,
    off: 0.5,
    cols: ['#27406b', '#7a2530', '#c9bd9c', '#e6e4dc', '#2f5a41', '#8a8f93'],
    lengthM: 4.8,
    widthM: 1.74,
    // from the procedural model's profile (render/models.ts), whose x runs from the nose back, so these are its -x
    deckM: 0.98,
    roofM: 1.54,
    roofRearM: -1.95,
    roofFrontM: 0.35,
    handling: { wheelbaseM: 2.95, rearAxleM: 1.45, steerResponseS: 0.13, throttleResponseS: 0.25 },
    suspension: {
      freqHz: 1.3,
      damping: 0.6,
      rollPerAcc: 0.0045,
      maxRollRad: 0.07,
      pitchPerAcc: 0.0026,
      maxPitchRad: 0.045,
      heavePerAcc: 0.004,
      maxHeaveM: 0.06,
    },
  },
  saab: {
    name: 'Saab 900',
    max: 42,
    acc: 8.5,
    off: 0.5,
    cols: ['#1d1d1f', '#8c1c1c', '#3d5a80', '#d8d4c8', '#55606a'],
    lengthM: 4.6,
    widthM: 1.7,
    deckM: 0.93,
    roofM: 1.45,
    roofRearM: -0.75,
    roofFrontM: 0.3,
    handling: { wheelbaseM: 2.8, rearAxleM: 1.35, steerResponseS: 0.1, throttleResponseS: 0.18 },
    suspension: {
      freqHz: 1.6,
      damping: 0.7,
      rollPerAcc: 0.0035,
      maxRollRad: 0.055,
      pitchPerAcc: 0.0022,
      maxPitchRad: 0.04,
      heavePerAcc: 0.003,
      maxHeaveM: 0.05,
    },
  },
  epa: {
    name: 'EPA-traktor',
    max: 8.33,
    acc: 4,
    off: 0.7,
    cols: ['#c8372d', '#2a2a2c', '#e8a020', '#3f6b8a'],
    lengthM: 4.8,
    widthM: 1.74,
    deckM: 0.98, // the load bed, as the bonnet
    roofM: 1.56,
    roofRearM: -0.35,
    roofFrontM: 0.7,
    handling: { wheelbaseM: 2.9, rearAxleM: 1.4, steerResponseS: 0.16, throttleResponseS: 0.37 },
    suspension: {
      freqHz: 1.2,
      damping: 0.5,
      rollPerAcc: 0.005,
      maxRollRad: 0.08,
      pitchPerAcc: 0.003,
      maxPitchRad: 0.05,
      heavePerAcc: 0.005,
      maxHeaveM: 0.07,
    },
  },
  // A two-wheeler (#299): the same kinematic model as a car, rendered as a bike with its rider. Short wheelbase, quick
  // response, and it keeps most of its speed off the road. It drifts less sideways than a car (`drift`), and it has no
  // roof to stand on.
  crosser: {
    name: 'Motocross',
    twoWheel: true,
    drift: { maxSlipRad: 0.55, yaw: 1.35 }, // the rear steps out, a bike's length short of a car's sideways slide
    max: 25,
    acc: 8.5,
    off: 0.95,
    cols: ['#2b2f3a', '#1d4f9c', '#f2f2f0'], // charcoal, blue and white: none near a workshop paint (paint-jobs.ts)
    lengthM: 2.1,
    widthM: 0.8,
    deckM: 0,
    roofM: 0,
    roofRearM: 0,
    roofFrontM: 0,
    handling: { wheelbaseM: 1.48, rearAxleM: 0.74, steerResponseS: 0.06, throttleResponseS: 0.1 },
    suspension: {
      freqHz: 1.4,
      damping: 0.45,
      rollPerAcc: 0.004,
      maxRollRad: 0.2,
      pitchPerAcc: 0.004,
      maxPitchRad: 0.12,
      heavePerAcc: 0.006,
      maxHeaveM: 0.1,
    },
  },
  // A stand-up-and-sit jetski for hire at the camping by Slättsjön (#2786): it floats (`locomotion`), and moves by the
  // water model (sim/water-drive.ts), so `off`, the wheelbase and the drift numbers mean nothing to it. 72 km/h and
  // 0 to 50 in about 2 s, from systems-designer's sheet. Its height is measured from the waterline, where a car's is from
  // the ground. Ridden in the open on its saddle, so it has no glass, doors or roof to stand on
  jetski: {
    name: 'Vattenskoter',
    locomotion: Locomotion.WATER,
    max: 20,
    acc: 8,
    off: 1,
    cols: ['#f2f2f0', '#1a9e9a', '#1d4f9c'], // white, teal and blue, a hire fleet's colours, none near a workshop paint
    lengthM: 3.1,
    widthM: 1.2,
    deckM: 0,
    roofM: 0,
    roofRearM: 0,
    roofFrontM: 0,
    handling: { wheelbaseM: 1.6, rearAxleM: 0.8, steerResponseS: 0.08, throttleResponseS: 0.15 },
    suspension: {
      freqHz: 1.1, // it rides on water: soft, and rocks a little before settling
      damping: 0.35,
      rollPerAcc: 0.012,
      maxRollRad: 0.3,
      pitchPerAcc: 0.006,
      maxPitchRad: 0.1,
      heavePerAcc: 0.006,
      maxHeaveM: 0.08,
    },
    saddle: {
      hips: { y: 0.95, z: 0.25 }, // on the saddle's top, 0.91 m over the water there
      leanRad: 0.2,
      peg: { x: 0.4, y: 0.54, z: 0.15 }, // on the footwells either side of the seat
      grip: { x: 0.37, y: 1.02, z: -0.47 }, // on the model's grips (tools/vehicles/jetski.py)
      bars: { y: 0.8, z: -0.62 }, // the foot of its column, where the model's steering node turns
      eye: { y: 1.6, z: 0.15 },
    },
  },
  // The MCB 1189 veteran cargo moped: two small wheels under a load bed in front, one spoked wheel behind the saddle.
  // A 50 cc Sachs two-stroke through three gears, to 30 km/h; rigid and stable, so it barely rolls, but it buzzes over
  // rough ground on its unsprung front. Short wheelbase, so it turns tight at walking pace
  flakmoped: {
    name: 'Flakmoped MCB 1189',
    max: 8.33,
    acc: 2.2,
    off: 0.75,
    cols: ['#368345'],
    lengthM: 2.09,
    widthM: 0.98,
    bodyAheadM: 0.07,
    deckM: 0,
    roofM: 0,
    roofRearM: 0,
    roofFrontM: 0,
    handling: { wheelbaseM: 1.26, rearAxleM: 0.68, steerResponseS: 0.12, throttleResponseS: 0.3 },
    suspension: {
      freqHz: 2.2,
      damping: 0.5,
      rollPerAcc: 0.0015,
      maxRollRad: 0.025,
      pitchPerAcc: 0.002,
      maxPitchRad: 0.03,
      heavePerAcc: 0.004,
      maxHeaveM: 0.04,
    },
    saddle: {
      hips: { y: 0.9, z: 0.52 },
      leanRad: 0.12,
      peg: { x: 0.16, y: 0.24, z: 0.29 },
      grip: { x: 0.26, y: 1.06, z: 0.01 },
      bars: { y: 0.985, z: -0.035 },
      eye: { y: 1.55, z: 0.45 },
    },
    buzzM: 0.014,
    oneLampY: 0.39,
  },
  // A 1:10 radio-controlled buggy (#703): a toy, so nobody sits in it (`toy`). Quick and nimble: a short
  // wheelbase, steering that answers quickly, and real RC speed, which looks far faster at knee height than it is
  rc: {
    name: 'RC-bil',
    toy: true,
    // a drift at 0.28 m of wheelbase spun it four turns a second, and it barely slowed in one: braking for a turn slows it instead
    grips: true,
    max: 15,
    acc: 12,
    off: 0.7,
    cols: ['#d8262c', '#1f6fd1'],
    lengthM: 0.46,
    widthM: 0.3,
    deckM: 0,
    roofM: 0,
    roofRearM: 0,
    roofFrontM: 0,
    // latMaxMs2: about 4 g where a road car holds 1.4, so it turns on a few of its own lengths, as an RC buggy does: at
    // the road cars' figure a 10 m/s turn took a 7 m radius, fifteen times its length
    // steerResponseS: 0.1 s, the Saab's, so a key tap gives two thirds of the lock rather than nearly all of it.
    // maxYawRadS: a full circle in about 1.6 s at most; below 10 m/s, where the grip cap alone let it whip round at
    // up to 9 rad/s as it slowed through a turn. 3 is calmer, 6 near how it turned before
    handling: {
      wheelbaseM: 0.28,
      rearAxleM: 0.14,
      steerResponseS: 0.1,
      throttleResponseS: 0.06,
      latMaxMs2: 40,
      maxYawRadS: 4,
    },
    suspension: {
      freqHz: 3.2,
      damping: 0.4,
      rollPerAcc: 0.006,
      maxRollRad: 0.12,
      pitchPerAcc: 0.005,
      maxPitchRad: 0.1,
      heavePerAcc: 0.002,
      maxHeaveM: 0.02,
    },
  },
  traktor: {
    name: 'Traktor',
    max: 11,
    acc: 3.5,
    off: 1,
    cols: ['#367c2b', '#b3392b', '#2f5d8a', '#d98a1f'], // John Deere green first, which the model comes in; the rest are what Plåt-Pelle can respray it
    spawnCols: ['#367c2b'],
    lengthM: 3.8,
    widthM: 1.9,
    deckM: 1.52, // the bonnet; the cab's roof over the rear wheels
    roofM: 2.72,
    roofRearM: -1.52,
    roofFrontM: 0.02,
    handling: { wheelbaseM: 2.4, rearAxleM: 0.9, steerResponseS: 0.26, throttleResponseS: 0.5 },
    suspension: {
      freqHz: 2.2,
      damping: 0.35,
      rollPerAcc: 0.002,
      maxRollRad: 0.035,
      pitchPerAcc: 0.002,
      maxPitchRad: 0.03,
      heavePerAcc: 0.006,
      maxHeaveM: 0.08,
    },
  },
  // Länstrafiken's regional coach, three axles and 15 m. It only stands at its stop (#194): nobody drives it, so its speeds are untuned
  buss: {
    name: 'JLT-buss',
    standsOnly: true,
    max: 27.8, // 100 km/h, what a coach may do
    acc: 2.6,
    off: 0.35,
    cols: ['#ecebe2'],
    lengthM: 14.85,
    widthM: 2.55,
    deckM: 3.4, // one flat top from end to end: no bonnet or boot to climb up by
    roofM: 3.4,
    roofRearM: -7.3,
    roofFrontM: 6.9,
    handling: { wheelbaseM: 7.26, rearAxleM: 2.72, steerResponseS: 0.3, throttleResponseS: 0.5 },
    suspension: {
      freqHz: 0.9,
      damping: 0.6,
      rollPerAcc: 0.006,
      maxRollRad: 0.06,
      pitchPerAcc: 0.0015,
      maxPitchRad: 0.015, // at 15 m a small pitch already moves the nose 10 cm
      heavePerAcc: 0.004,
      maxHeaveM: 0.06,
    },
  },
  polis: {
    name: 'Polisbil',
    max: 35,
    acc: 9,
    off: 0.6,
    cols: ['#f1f1ee'],
    lengthM: 4.8,
    widthM: 1.74,
    deckM: 0.98,
    roofM: 1.54,
    roofRearM: -1.95,
    roofFrontM: 0.35,
    handling: { wheelbaseM: 2.95, rearAxleM: 1.45, steerResponseS: 0.08, throttleResponseS: 0.14 },
    suspension: {
      freqHz: 1.8,
      damping: 0.75,
      rollPerAcc: 0.003,
      maxRollRad: 0.05,
      pitchPerAcc: 0.002,
      maxPitchRad: 0.035,
      heavePerAcc: 0.0025,
      maxHeaveM: 0.04,
    },
  },
};

/**
 * Every vehicle type but the toys: a toy stays out of the wiki, the tunables and what another player may name, as
 * it is Lillebror's, parked at his stand, and never one of the village's cars.
 */
export const NON_TOY_TYPES: readonly CarType[] = (Object.keys(VEHICLE_SPECS) as CarType[]).filter(
  type => !VEHICLE_SPECS[type].toy,
);

/** The types you can drive: what the wiki's tables list, and what another player may name (net/session.ts). */
export const DRIVEN_TYPES: readonly CarType[] = NON_TOY_TYPES.filter(type => canBeDriven(VEHICLE_SPECS[type]));

/** The paints a new car of this type is picked from: a respray offers all of `cols`. */
export const newCarPaints = (T: Pick<VehicleSpec, 'cols' | 'spawnCols'>) => T.spawnCols ?? T.cols;

/** Where a model draws its tyres (m ahead of and behind the car's centre) and how big they are (m, each axle's radius). */
export type TyresM = { aheadM: number; behindM: number; frontRadiusM: number; rearRadiusM: number };

/** What a model can change about its type: its measured axles and body in metres, how it answers the controls and how it rides. */
export type ModelOverrides = {
  radius?: number; // the rear wheels' (m), and the front ones' too unless frontRadius says otherwise
  frontRadius?: number;
  wheelbase?: number;
  rearAxle?: number;
  length?: number;
  width?: number;
  bodyAhead?: number;
  height?: number; // the roof's height (m), from the car's spec sheet: what you stand on up there (#451) where no kit has measured the model's
  deck?: number; // what you stand on off the roof (m): the bonnet, measured on the model
  // keeps its type's wheelbase, so it turns as wide as the type does: a model may look bigger without steering wider
  steersAsType?: true;
  // where its roof runs, in m ahead of its middle (behind it is negative), measured on the model: a model needn't have its type's shape
  roofRear?: number;
  roofFront?: number;
  kit?: { roof: FlatRoof }; // where the bolt-on parts sit, measured on the model (VehicleKit); its roof is the one you stand on
  handling?: Partial<Pick<Handling, 'steerResponseS' | 'throttleResponseS'>>;
  suspension?: Partial<Suspension>;
};

// one spec per type and model, made the first time it's asked for, so cars that share both share one object, and a
// tuned number reaches every car of the type (specsOfType, tuneResponse). Models come from the fixed table in
// render/vehicle-registry.ts, so this holds at most one copy per model, and a lookup walks a handful.
const copies = new Map<CarType, { spec: VehicleSpec; model: ModelOverrides }[]>();

type Response = Pick<Handling, 'steerResponseS' | 'throttleResponseS'>;
// response times tuned for a whole type: they win over a model's own, in copies made before the tune and after it
const tunedResponse: Partial<Record<CarType, Partial<Response>>> = {};

/** The spec for a car of this type wearing this model. Throws on an unknown type, so a typo can't drive like a Volvo. */
export function specFor(type: CarType, model?: ModelOverrides): VehicleSpec {
  const base = VEHICLE_SPECS[type];
  if (!base) throw new Error(`unknown car type: ${type}`);
  if (
    !model?.wheelbase &&
    !model?.rearAxle &&
    !model?.length &&
    !model?.width &&
    !model?.bodyAhead &&
    !model?.height &&
    !model?.deck &&
    model?.roofRear === undefined &&
    model?.roofFront === undefined &&
    !model?.kit &&
    !model?.handling &&
    !model?.suspension
  )
    return base;
  const ofType = copies.get(type) ?? [];
  const known = ofType.find(c => c.model === model);
  if (known) return known.spec;
  const spec = mergeModel(type, base, model);
  ofType.push({ spec, model });
  copies.set(type, ofType);
  return spec;
}

/** Every spec of this type in use: the table's own, and the copy made for each model that changes it. */
export function specsOfType(type: CarType): readonly VehicleSpec[] {
  return [VEHICLE_SPECS[type], ...(copies.get(type) ?? []).map(c => c.spec)];
}

/**
 * Sets a response time for every car of the type, whatever its model, now and for copies made later; undefined takes
 * the tune away, so each model gets its own back and the table gets `typeDefault`.
 */
export function tuneResponse(type: CarType, field: keyof Response, value: number | undefined, typeDefault: number) {
  const tuned = tunedResponse[type] ?? {};
  tunedResponse[type] = tuned;
  if (value === undefined) delete tuned[field];
  else tuned[field] = value;
  VEHICLE_SPECS[type].handling[field] = value ?? typeDefault;
  for (const { spec, model } of copies.get(type) ?? [])
    spec.handling[field] = value ?? model.handling?.[field] ?? typeDefault;
}

function mergeModel(type: CarType, base: VehicleSpec, model: ModelOverrides): VehicleSpec {
  return {
    ...base,
    lengthM: model.length ?? base.lengthM,
    widthM: model.width ?? base.widthM,
    bodyAheadM: model.bodyAhead ?? base.bodyAheadM,
    roofM: model.kit?.roof.y ?? model.height ?? base.roofM,
    flatRoof: model.kit?.roof,
    deckM: model.deck ?? base.deckM,
    // the model's own roof, else the type's, kept in its place on a model of another length
    roofRearM: model.roofRear ?? (base.roofRearM * (model.length ?? base.lengthM)) / base.lengthM,
    roofFrontM: model.roofFront ?? (base.roofFrontM * (model.length ?? base.lengthM)) / base.lengthM,
    handling: {
      ...base.handling,
      ...model.handling,
      ...tunedResponse[type],
      wheelbaseM: model.steersAsType ? base.handling.wheelbaseM : (model.wheelbase ?? base.handling.wheelbaseM),
      // the model's own rear axle even when it steers as its type: the car turns about the rear wheels it draws, so they
      // roll rather than slide sideways, and only the wheelbase sets how wide it turns (yawRate)
      rearAxleM: model.rearAxle ?? base.handling.rearAxleM,
    },
    suspension: { ...base.suspension, ...model.suspension },
    ...(model.steersAsType && model.wheelbase && model.rearAxle && model.radius
      ? {
          tyresM: {
            aheadM: model.wheelbase - model.rearAxle,
            behindM: model.rearAxle,
            frontRadiusM: model.frontRadius ?? model.radius,
            rearRadiusM: model.radius,
          },
        }
      : {}),
  };
}
