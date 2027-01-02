import { type CarType, canBeDriven, type FlatRoof, Locomotion, specFor } from '#game/sim/vehicle-spec';

// Metres, +Y up, -Z forward; normalized exports share these node names. rearAxle is metres behind the model's centre.
// length is the model's, measured along Z; width is the body's without mirrors, from the car's spec sheet: the hitbox (#201).
// bodyAhead is how far the middle of the model's length lies ahead of its origin (toward -Z), where the wheels sit off it.
// height is the roof's, from the spec sheet too: what you stand on up there (#451), unless a kit has measured the roof. roofRear and roofFront are where the roof
// runs, in m ahead of the model's centre, measured on its mesh (the top of the body along the middle, to 0.1 m).
// rallyNumber moves Plåt-Pelle's rally number on a model whose door has a handle or a curve where it usually goes: `at` along
// the car (share of its length from the nose), `lift` up (m).
export const BODY_NODE = 'body';
export const WHEEL_NODES = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'] as const;
/**
 * A model's fork and bars, with its front wheels inside it: where a model has one, it turns about its `rakeDeg` axis,
 * up through its origin and leaning back, rather than each front wheel turning about the vertical. A bike's (#299).
 */
export const STEERING_NODE = 'steering';
export const GLASS_PREFIX = 'glass_';
/** The driver's view's interior (cockpit.ts), hung on the sprung body while you sit in it: not part of the model. */
export const COCKPIT_NODE = 'cockpit';
/** On a userData: a copy of the paint the driver's view draws in a mesh's place (cockpit.ts), not part of the model. */
export const STAND_IN_FLAG = 'cockpitStandIn';
export const BEACON_PARTS = /^lamp_(blue_module|police_grille)/;
/** Whether a model's node by this name is painted bodywork: the body, or a panel of it named body_… */
export const isPaintedPanel = (name: string) => name === BODY_NODE || name.startsWith(BODY_NODE + '_');
/** A child of the body holding what its paint leaves alone (the John Deere's black, yellow and grey): see tools/vehicles/jd6820_split_paint.py */
export const UNPAINTED_NODE = 'parts_unpainted';
/** The EPA-traktor's slow-vehicle triangle, which its LGF part restyles (car-parts/epa-lgf.ts). */
export const LGF_NODE = 'trim_lgf_orange';
/** Parts the game addresses separately, which compression must keep named. */
export const keepVehiclePart = (name: string) =>
  isPaintedPanel(name) ||
  name === UNPAINTED_NODE ||
  name === LGF_NODE ||
  name.startsWith(GLASS_PREFIX) ||
  BEACON_PARTS.test(name) ||
  WHEEL_NODES.some(wheel => wheel === name);

/**
 * A model's lamps by what they show (#304): the names of its lamp meshes, each one material. Housings, reflectors and
 * the dark red outer tail lenses stay unlit. A model without reversing lamps or indicators shows no reversing lights or
 * hazards. tests/unit/vehicles/assets.test.ts checks every name against the model.
 */
export type VehicleLamps = {
  head: readonly string[];
  rear: readonly string[];
  reverse?: readonly string[];
  hazard?: readonly string[];
};
const XC70_LAMPS: VehicleLamps = {
  head: ['parts_headlamp_ivory'],
  rear: ['parts_tail_lamp_red'],
  reverse: ['parts_reverse_lamp_clear'],
  hazard: ['parts_indicator_amber'],
};

/**
 * Where a model takes the bolt-on parts (#456), measured on its file by tools/vehicle-kit.ts and checked by
 * tests/unit/vehicles/kit.test.ts, in the car's frame like the rest of the registry (metres, +z to the rear). A model without
 * one (the tractor, the bike, the police car) takes no bolt-ons. `roof` is the flat top: its height, where it runs (z), and
 * how far out from the middle it stays flat. `deck` is the seat of a spoiler at the back: where along the car it is chosen by
 * eye (DECK_SEAT_Z there), the rest is measured; `pitchRad` is how far the surface there falls towards the rear (rotation about x).
 */
export interface VehicleKit {
  roof: FlatRoof;
  deck: { z: number; y: number; halfWidth: number; pitchRad: number };
  /** The body kit's (#457). `nose` and `tail`: the foremost and rearmost point of the middle between the bumper's heights (z, y), and how wide the car is there. */
  nose: { z: number; y: number; halfWidth: number };
  tail: { z: number; y: number; halfWidth: number };
  /** The bonnet's flat middle: its height, where it runs (z), how far out from the middle it stays flat, and how far it falls towards the rear (positive when the front is higher). */
  hood: { y: number; zFront: number; zBack: number; halfWidth: number; pitchRad: number };
  /** The wheels, measured on the model's nodes: where each axle is (z), its wheel's distance from the middle (x), and the body's half width over it (fenderX, just above the wheel's middle); one wheel's middle height, radius and width (the front's). */
  wheels: {
    front: { z: number; x: number; fenderX: number };
    rear: { z: number; x: number; fenderX: number };
    y: number;
    radius: number;
    width: number;
  };
  /** The body's side between the wheels, at the doors: its half width (x), the middle z, and the height of the underside of the body there (y), where a skirt hangs from. */
  side: { x: number; z: number; y: number };
  /** Where the tailpipe leaves the back: its height (chosen) and the rear face there (z), and for side pipes the body's half width at the sill and the underside under it. */
  exhaust: { y: number; z: number; sideX: number; sillY: number };
}

/** How a car's door opens. Every car's swings on its front edge for now. */
export const DoorKind = { SWING: 'swing' } as const;
export type DoorKind = (typeof DoorKind)[keyof typeof DoorKind];
/**
 * The driver's door's outline (#548), read off the model from its left side, along its shut lines where it has them: what
 * door-cut.ts cuts out of its meshes while the door swings. In the car's frame (m, +z to the rear): a panel from `front`
 * (the hinge) to `rear` and from `sill` up to `belt`, and over it the window's frame up to `top`, whose front edge leans
 * back along the windscreen pillar from `pillarFoot` at the belt to `pillarTop`. `mirror` is a box around a door mirror
 * that reaches out of that outline, which goes with the door whole. A model without a `door` swings a plain slab.
 */
export interface DoorOutline {
  kind: DoorKind;
  front: number;
  rear: number;
  sill: number;
  belt: number;
  top: number;
  pillarFoot: number;
  pillarTop: number;
  mirror?: { front: number; rear: number; low: number; high: number };
}
const XC70_DOOR: DoorOutline = {
  kind: DoorKind.SWING,
  front: -0.79,
  rear: 0.27,
  sill: 0.3,
  belt: 1.01,
  top: 1.465,
  pillarFoot: -0.79,
  pillarTop: -0.2,
  mirror: { front: -0.83, rear: -0.55, low: 1.0, high: 1.17 },
};

export const VEHICLES = [
  {
    id: 'volvo240',
    spokenName: 'Volvon',
    name: 'Volvo 240',
    archetype: 'volvo',
    url: 'media/vehicles/volvo240.glb',
    radius: 0.315,
    wheelbase: 2.65,
    rearAxle: 1.23,
    length: 4.82,
    width: 1.71,
    height: 1.46,
    roofRear: -1.0,
    roofFront: 0.45,
    door: {
      kind: DoorKind.SWING,
      front: -0.777,
      rear: 0.195,
      sill: 0.32,
      belt: 0.97,
      top: 1.395,
      pillarFoot: -0.777,
      pillarTop: -0.42,
      mirror: { front: -0.8, rear: -0.69, low: 0.96, high: 1.1 },
    },
    lamps: {
      head: ['lamp_front_lenses'],
      rear: ['lamp_rear_red', 'lamp_rear_ribs'],
      reverse: ['lamp_rear_reverse'],
      hazard: ['lamp_indicators'],
    },
    rallyNumber: { at: 0.36 }, // on the front door, ahead of its handle, which the usual spot runs into
    police: false,
    kit: {
      nose: { z: -2.41, y: 0.4, halfWidth: 0.86 },
      tail: { z: 2.41, y: 0.4, halfWidth: 0.86 },
      hood: { y: 0.952, zFront: -2.06, zBack: -0.93, halfWidth: 0.84, pitchRad: -0.072 },
      wheels: {
        front: { z: -1.42, x: 0.691, fenderX: 0.855 },
        rear: { z: 1.23, x: 0.656, fenderX: 0.855 },
        y: 0.315,
        radius: 0.315,
        width: 0.258,
      },
      side: { x: 0.846, z: -0.095, y: 0.271 },
      roof: { y: 1.43, zFront: -0.44, zBack: 0.98, halfWidth: 0.72 },
      deck: { z: 2.05, y: 0.957, halfWidth: 0.78, pitchRad: 0.051 },
      exhaust: { y: 0.32, z: 2.31, sideX: 0.834, sillY: 0.27 },
    },
  },
  {
    id: 'saab900',
    spokenName: 'Saaben',
    name: 'Saab 900 Classic',
    archetype: 'saab',
    url: 'media/vehicles/saab900-t16.glb',
    radius: 0.305,
    wheelbase: 2.517,
    rearAxle: 1.257,
    length: 4.688,
    width: 1.69,
    height: 1.42,
    roofRear: -1.0,
    roofFront: 0.5,
    door: {
      kind: DoorKind.SWING,
      front: -0.867,
      rear: 0.4,
      sill: 0.33,
      belt: 0.925,
      top: 1.335,
      pillarFoot: -0.54,
      pillarTop: -0.365,
      mirror: { front: -0.55, rear: -0.4, low: 0.93, high: 1.04 },
    },
    lamps: { head: ['round3_headlamp_ivory'], rear: ['round3_tail_lamp_red'], hazard: ['round3_indicator_amber'] },
    police: false,
    kit: {
      nose: { z: -2.32, y: 0.4, halfWidth: 0.84 },
      tail: { z: 2.34, y: 0.42, halfWidth: 0.84 },
      hood: { y: 0.851, zFront: -1.96, zBack: -1.37, halfWidth: 0.74, pitchRad: -0.16 },
      wheels: {
        front: { z: -1.26, x: 0.687, fenderX: 0.835 },
        rear: { z: 1.257, x: 0.687, fenderX: 0.837 },
        y: 0.305,
        radius: 0.305,
        width: 0.285,
      },
      side: { x: 0.836, z: -0.002, y: 0.244 },
      roof: { y: 1.42, zFront: -0.5, zBack: 0.96, halfWidth: 0.66 },
      deck: { z: 1.05, y: 1.345, halfWidth: 0.68, pitchRad: 0.317 },
      exhaust: { y: 0.32, z: 2.24, sideX: 0.829, sillY: 0.235 },
    },
  },
  {
    id: 'xc70',
    spokenName: 'XC70:n',
    name: 'Volvo XC70 P2',
    archetype: 'saab',
    url: 'media/vehicles/xc70-civilian.glb',
    radius: 0.345,
    wheelbase: 2.763,
    rearAxle: 1.393,
    length: 4.72,
    bodyAhead: -0.058,
    width: 1.86,
    height: 1.56,
    roofRear: -2.2,
    roofFront: 0.3, // the redrawn body's roof reaches further forward (#471)
    // a tall, heavy estate on the Saab's type: slower to answer, softer and leaning more
    handling: { steerResponseS: 0.14, throttleResponseS: 0.25 },
    suspension: {
      freqHz: 1.25,
      damping: 0.55,
      rollPerAcc: 0.0055,
      maxRollRad: 0.08,
      pitchPerAcc: 0.003,
      maxPitchRad: 0.05,
    },
    door: XC70_DOOR,
    lamps: XC70_LAMPS,
    coolHead: true, // a newer car's whiter headlamps
    police: false,
    kit: {
      nose: { z: -2.3, y: 0.44, halfWidth: 0.82 },
      tail: { z: 2.411, y: 0.54, halfWidth: 0.88 },
      hood: { y: 1.01, zFront: -1.94, zBack: -1.57, halfWidth: 0.8, pitchRad: -0.244 },
      wheels: {
        front: { z: -1.37, x: 0.796, fenderX: 0.922 },
        rear: { z: 1.393, x: 0.796, fenderX: 0.923 },
        y: 0.345,
        radius: 0.345,
        width: 0.333,
      },
      side: { x: 0.915, z: 0.011, y: 0.242 },
      roof: { y: 1.519, zFront: -0.26, zBack: 2.12, halfWidth: 0.64 },
      deck: { z: 2.1, y: 1.494, halfWidth: 0.6, pitchRad: 0.086 },
      exhaust: { y: 0.38, z: 2.287, sideX: 0.91, sillY: 0.213 },
    },
  },
  {
    id: 'xc70-police',
    spokenName: 'polisbilen',
    name: 'Police XC70 P2',
    archetype: 'polis',
    url: 'media/vehicles/xc70-police.glb',
    radius: 0.345,
    wheelbase: 2.763,
    rearAxle: 1.393,
    length: 4.905,
    bodyAhead: 0.0347, // its bull bar
    width: 1.86,
    height: 1.56,
    roofRear: -2.2,
    roofFront: 0.3, // the redrawn body's roof reaches further forward (#471)
    door: XC70_DOOR,
    lamps: XC70_LAMPS,
    coolHead: true, // a newer car's whiter headlamps
    police: true,
  },
  {
    id: 'impala1970',
    spokenName: 'Impalan',
    name: 'Chevrolet Impala 1970 hardtop',
    archetype: 'volvo',
    url: 'media/vehicles/impala1970.glb',
    radius: 0.35,
    wheelbase: 3.0226,
    rearAxle: 1.2294,
    length: 5.49,
    width: 2.03,
    height: 1.39,
    roofRear: -1.1,
    roofFront: 0.75,
    suspension: { freqHz: 1.0, damping: 0.45, rollPerAcc: 0.006, maxRollRad: 0.09 }, // a soft American barge
    door: {
      kind: DoorKind.SWING,
      front: -1.046,
      rear: 0.136,
      sill: 0.31,
      belt: 0.92,
      top: 1.335,
      pillarFoot: -1.046,
      pillarTop: -0.7,
    },
    lamps: {
      head: ['lamp_headlights'],
      rear: ['lamp_taillights'],
      reverse: ['lamp_reverse_units'],
      hazard: ['lamp_parking'],
    },
    rallyNumber: { at: 0.36 }, // on the front door, ahead of its handle, which the usual spot runs into
    police: false,
    kit: {
      nose: { z: -2.743, y: 0.48, halfWidth: 1.02 },
      tail: { z: 2.743, y: 0.4, halfWidth: 1.04 },
      hood: { y: 0.913, zFront: -2.38, zBack: -1.53, halfWidth: 1, pitchRad: -0.11 },
      wheels: {
        front: { z: -1.793, x: 0.762, fenderX: 1.013 },
        rear: { z: 1.229, x: 0.761, fenderX: 1.007 },
        y: 0.35,
        radius: 0.35,
        width: 0.339,
      },
      side: { x: 0.925, z: -0.282, y: 0.237 },
      roof: { y: 1.397, zFront: -0.56, zBack: 0.92, halfWidth: 0.8 },
      deck: { z: 2.3, y: 0.889, halfWidth: 1, pitchRad: 0.21 },
      exhaust: { y: 0.32, z: 2.652, sideX: 0.919, sillY: 0.2 },
    },
  },
  {
    id: 'micra-k11',
    spokenName: 'Micran',
    name: 'Nissan Micra K11',
    archetype: 'saab',
    url: 'media/vehicles/micra-k11.glb',
    radius: 0.276,
    wheelbase: 2.36,
    rearAxle: 1.2275,
    length: 3.7,
    width: 1.59,
    height: 1.42,
    roofRear: -1.3,
    roofFront: 0.05,
    suspension: { freqHz: 1.9, rollPerAcc: 0.004 }, // short, light and busy
    door: {
      kind: DoorKind.SWING,
      front: -0.8,
      rear: 0.477,
      sill: 0.24,
      belt: 0.93,
      top: 1.375,
      pillarFoot: -0.64,
      pillarTop: 0.035,
      mirror: { front: -0.79, rear: -0.6, low: 0.86, high: 1.03 },
    },
    lamps: { head: ['lamp_headlights'], rear: ['lamp_taillights_red'], hazard: ['parts_amber_indicators'] },
    rallyNumber: { lift: 0.05 }, // up from the sill, where the body curves in under the car
    police: false,
    kit: {
      nose: { z: -1.85, y: 0.4, halfWidth: 0.78 },
      tail: { z: 1.847, y: 0.36, halfWidth: 0.78 },
      hood: { y: 0.908, zFront: -1.5, zBack: -0.67, halfWidth: 0.74, pitchRad: -0.083 },
      wheels: {
        front: { z: -1.133, x: 0.633, fenderX: 0.778 },
        rear: { z: 1.227, x: 0.629, fenderX: 0.783 },
        y: 0.276,
        radius: 0.276,
        width: 0.285,
      },
      side: { x: 0.781, z: 0.047, y: 0.2 },
      roof: { y: 1.43, zFront: 0.04, zBack: 1.2, halfWidth: 0.6 },
      deck: { z: 1.25, y: 1.381, halfWidth: 0.6, pitchRad: 0.224 },
      exhaust: { y: 0.38, z: 1.823, sideX: 0.775, sillY: 0.185 },
    },
  },
  {
    id: 'duett-epa',
    spokenName: 'Duetten',
    name: 'Volvo Duett P210 EPA',
    archetype: 'epa',
    url: 'media/vehicles/duett-p210-epa.glb',
    radius: 0.335,
    wheelbase: 2.6,
    rearAxle: 1.5,
    length: 4.1,
    bodyAhead: -0.2575,
    width: 1.6,
    height: 1.55,
    roofRear: -0.85,
    roofFront: 0.2,
    door: {
      kind: DoorKind.SWING,
      front: -0.44,
      rear: 0.7,
      sill: 0.4,
      belt: 1.1,
      top: 1.53,
      pillarFoot: -0.35,
      pillarTop: 0.0,
      mirror: { front: -0.28, rear: -0.12, low: 1.0, high: 1.32 },
    },
    lamps: { head: ['lamp_headlamp'], rear: ['parts_tail_red'], hazard: ['lamp_indicator'] },
    police: false,
    kit: {
      nose: { z: -1.793, y: 0.46, halfWidth: 0.8 },
      tail: { z: 2.307, y: 0.56, halfWidth: 0.78 },
      hood: { y: 1.135, zFront: -1.44, zBack: -0.51, halfWidth: 0.42, pitchRad: -0.09 },
      wheels: {
        front: { z: -1.1, x: 0.591, fenderX: 0.824 },
        rear: { z: 1.5, x: 0.591, fenderX: 0.805 },
        y: 0.335,
        radius: 0.335,
        width: 0.342,
      },
      side: { x: 0.764, z: 0.2, y: 0.263 },
      roof: { y: 1.75, zFront: 0.06, zBack: 0.66, halfWidth: 0.54 },
      deck: { z: 2.05, y: 0.765, halfWidth: 0.78, pitchRad: 0 },
      exhaust: { y: 0.55, z: 2.289, sideX: 0.749, sillY: 0.252 },
    },
  },
  {
    id: 'jd6820',
    spokenName: 'traktorn',
    name: 'John Deere 6820',
    archetype: 'traktor',
    url: 'media/vehicles/jd6820.glb',
    radius: 0.868, // the rear wheels'; the front ones are smaller and turn faster
    frontRadius: 0.6705,
    wheelbase: 2.778,
    rearAxle: 1.3495,
    length: 4.75, // scaled to the real tractor's length; its wheelbase and cab roof follow the model's proportions (the real one's: 2.64 m and 2.90 m)
    width: 2.38,
    height: 2.75, // the model's cab roof
    deck: 1.8, // the bonnet's top along its middle, 1.70 to 1.86 m on the model
    // turns as the procedural tractor did (#662's review): the model's longer wheelbase would steer it about 14% wider
    steersAsType: true,
    roofRear: -1.39,
    roofFront: 0.16,
    // the cab for the driver's view (cockpit.ts), measured on the model, which has no glass meshes to find it by: (z, y)
    // corners from the windscreen, roof overhang included, to the rear glass, from the window sills to under the roof
    cab: {
      glass: [
        [-0.3, 1.95],
        [1.45, 1.95],
        [1.45, 2.62],
        [-0.3, 2.62],
      ],
      gw: 1.8,
    },
    lamps: { head: [], rear: [] }, // no lamp meshes of its own to light
    police: false,
  },
  {
    id: 'husqvarna-250cr',
    spokenName: 'crossen',
    name: 'Husqvarna 250 CR 1983',
    archetype: 'crosser',
    url: 'media/vehicles/husqvarna-250cr.glb',
    // a car's four wheel nodes: the bike's are wheel_fl, inside its `steering` node, and wheel_rl, and the right pair are
    // empty nodes on the same hubs. 21 and 18 in rims with 3.00 and 4.00 in tyres (tools/vehicles/husqvarna_250cr.py)
    radius: 0.335,
    frontRadius: 0.35,
    wheelbase: 1.48,
    rearAxle: 0.74,
    length: 2.19,
    bodyAhead: 0.005, // the front fender reaches a little further forward than the tail back
    width: 0.84, // across the handlebar
    bakedPaint: true, // the brochure's livery is modelled, part by part: it isn't one paint to respray
    lamps: { head: [], rear: [] }, // a crosser has no lights (hasLamps)
    rakeDeg: 29, // its steering axis leans back this far from the vertical
    police: false,
  },
  {
    // The cargo moped from Somewhere (tools/vehicles/mcb_1189.py). Its front wheels steer on kingpins of their own, so
    // they sit outside the `steering` node, which holds the handlebar; `wheel_rr` is an empty node on the rear hub
    id: 'mcb-1189',
    spokenName: 'flakmoppen',
    name: 'MCB 1189',
    archetype: 'flakmoped',
    url: 'media/vehicles/mcb-1189.glb',
    radius: 0.254,
    frontRadius: 0.203,
    wheelbase: 1.26,
    rearAxle: 0.68,
    length: 2.093,
    bodyAhead: 0.0735,
    width: 0.976,
    bakedPaint: true,
    lamps: { head: ['lamp_headlamp'], rear: ['lamp_tail_red'] },
    rakeDeg: 0,
    ackermann: true,
    police: false,
  },
  {
    // The camping's hire jetski (#2786, tools/vehicles/jetski.py): it floats with its waterline at y = 0, and has no
    // wheels, so its four wheel nodes are empty, at its handling's wheelbase. Its `steering` node is the column and bars
    id: 'jetski',
    spokenName: 'vattenskotern',
    name: 'Vattenskoter',
    archetype: 'jetski',
    url: 'media/vehicles/jetski.glb',
    radius: 0.2, // no wheel turns: what the empty nodes would spin by
    wheelbase: 1.6,
    rearAxle: 0.8,
    length: 3.1,
    bodyAhead: 0,
    width: 1.2, // the hull's, without the rail, bars and mirrors
    bakedPaint: true, // the hire fleet's white and teal, modelled
    lamps: { head: [], rear: [] }, // a hire jetski has none (hasLamps)
    rakeDeg: 25, // its column leans back towards the rider
    police: false,
  },
  {
    // Länstrafiken's regional coach from Somewhere (#194, tools/vehicles/jlt_coach.py), on the line through Vrigstad
    id: 'jlt-coach',
    spokenName: 'bussen',
    name: 'JLT regionbuss',
    archetype: 'buss',
    url: 'media/vehicles/jlt-coach.glb',
    radius: 0.51,
    wheelbase: 7.26, // to the driven axle, the front one of the rear pair
    rearAxle: 2.72,
    length: 15.058, // with its mirrors, which reach out ahead of the windscreen
    bodyAhead: 0.06,
    width: 2.55,
    height: 3.4,
    roofRear: -7.3,
    roofFront: 6.9,
    bakedPaint: true, // Länstrafiken's livery, modelled
    lamps: {
      head: ['lamp_head'],
      rear: ['lamp_rear_red'],
      reverse: ['lamp_reverse'],
      hazard: ['lamp_indicator'],
    },
    police: false,
  },
] as const satisfies readonly (Record<string, unknown> & { archetype: CarType })[];
/** The models Plåt-Pelle's ring shows in the wiki's garage: not the bus, which is three times as long as the ring's room and nobody drives (#194). */
export const GARAGE_VEHICLES = VEHICLES.filter(v => canBeDriven(specFor(v.archetype)));
export type VehicleId = (typeof VEHICLES)[number]['id'];
export const vehicleDefinition = (id: string | null) => VEHICLES.find(v => v.id === id);
/** A model's bolt-on anchors, or undefined for one that takes none. */
export const kitOf = (definition: object): VehicleKit | undefined => (definition as { kit?: VehicleKit }).kit;
/** The kind of car each civilian model is, by id, and `traktor`, the tractor by its type, which picks its model: what Skroten buys and sells and the `car` command parks. */
// not the jetski (#2786): it floats, so neither Skroten's lot nor the `car` command, which park on land, can have it
export const CIVILIAN_CAR_TYPES: ReadonlyMap<string, CarType> = new Map<string, CarType>([
  ...VEHICLES.filter(
    v => !v.police && canBeDriven(specFor(v.archetype)) && specFor(v.archetype).locomotion !== Locomotion.WATER,
  ).map(v => [v.id, v.archetype] as const),
  ['traktor', 'traktor'],
]);
// The models each simulation type can wear, with relative weights; every model is in the world.
export const VEHICLE_VARIANTS: Readonly<Partial<Record<CarType, readonly (readonly [VehicleId, number])[]>>> = {
  volvo: [
    ['volvo240', 4],
    ['impala1970', 1],
  ],
  saab: [
    ['saab900', 3],
    ['xc70', 2],
    ['micra-k11', 2],
  ],
  epa: [['duett-epa', 1]],
  polis: [['xc70-police', 1]],
  traktor: [['jd6820', 1]],
  crosser: [['husqvarna-250cr', 1]],
  flakmoped: [['mcb-1189', 1]],
  jetski: [['jetski', 1]],
  buss: [['jlt-coach', 1]],
};
// roll is in [0, 1); a type without a model would get none and keep the procedural mesh.
export function pickVariant(type: CarType, roll: number): VehicleId | undefined {
  const variants = VEHICLE_VARIANTS[type];
  if (!variants) return undefined;
  let left = roll * variants.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [id, weight] of variants) {
    left -= weight;
    if (left < 0) return id;
  }
  return variants[variants.length - 1][0];
}
