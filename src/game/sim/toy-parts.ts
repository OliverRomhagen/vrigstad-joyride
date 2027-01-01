// Toys built from parts (#703): each RC toy is a build, a part in each slot, and what it does comes from what
// it is made of. A part carries plain physical numbers (its mass, the drag it adds, its thrust, its wing area), the
// build adds them up, and the toy's numbers follow from the sums: a motor that pulls harder speeds a toy up sooner, a
// heavier build stalls sooner, more drag lowers its top speed. The chassis says how the toy moves; a helicopter, a tank
// or a boat later is a chassis with a new way of moving, not a new slot. Plain data and functions: no three.js, no DOM.
import { clamp } from '#world/math';
import { AmmoId, type AmmoRule, accepts } from './ammo';
import type { HomingSpec } from './homing';
import { type HeliSpec, RC_HELI } from './rc-heli';
import { type PlaneSpec, RC_PLANE } from './rc-plane';
import type { VehicleSpec } from './vehicle-spec';

/**
 * The places on a toy that take a part. The mounts take a gun each, left and right, so a mirrored pair reads as one; the
 * pylons take a missile launcher each, which may differ, as a straight pod on one side and a homing one on the other.
 */
export const ToySlot = {
  CHASSIS: 'chassis',
  MOTOR: 'motor',
  LEFT_MOUNT: 'left-mount',
  RIGHT_MOUNT: 'right-mount',
  LEFT_PYLON: 'left-pylon',
  RIGHT_PYLON: 'right-pylon',
} as const;
export type ToySlot = (typeof ToySlot)[keyof typeof ToySlot];

/** What a part is, which says the slots it goes in: a gun fits either mount, a launcher either pylon. */
export const ToyPartKind = { CHASSIS: 'chassis', MOTOR: 'motor', GUN: 'gun', LAUNCHER: 'launcher' } as const;
type ToyPartKind = (typeof ToyPartKind)[keyof typeof ToyPartKind];

/** The kind of part each slot takes. */
const SLOT_TAKES: Readonly<Record<ToySlot, ToyPartKind>> = {
  [ToySlot.CHASSIS]: ToyPartKind.CHASSIS,
  [ToySlot.MOTOR]: ToyPartKind.MOTOR,
  [ToySlot.LEFT_MOUNT]: ToyPartKind.GUN,
  [ToySlot.RIGHT_MOUNT]: ToyPartKind.GUN,
  [ToySlot.LEFT_PYLON]: ToyPartKind.LAUNCHER,
  [ToySlot.RIGHT_PYLON]: ToyPartKind.LAUNCHER,
};

/**
 * How a chassis moves: on its wheels as the fleet's cars drive, on its wings as the plane flies, or on its rotor as the
 * helicopter hovers.
 */
export const ToyMotion = { ROLLS: 'rolls', FLIES: 'flies', HOVERS: 'hovers' } as const;
export type ToyMotion = (typeof ToyMotion)[keyof typeof ToyMotion];

interface PartBase {
  /** kebab-case; what a build names it by */
  readonly id: string;
  readonly name: string;
  readonly massKg: number;
  /** kg/m: the drag it adds, so the force is this times the speed squared (N); half the air's density × Cd × area */
  readonly dragKgPerM: number;
}

/** The body: how the toy moves, its wing area, and how many guns it mounts. */
interface ChassisPart extends PartBase {
  readonly kind: typeof ToyPartKind.CHASSIS;
  readonly motion: ToyMotion;
  readonly wingM2: number;
  readonly mounts: number; // guns it takes, on the left mount first: a gun on a mount past these is refused (NO_MOUNT)
  readonly pylons: number; // launchers it takes, on the left pylon first: one past these is refused (NO_PYLON)
}

/**
 * What pushes it: the same meaning whatever the toy, so a motor fits any chassis, but one made for a single way of
 * moving (`only`): a rotor lifts, so on a car or a plane it would be a light, strong propeller. Elsewhere it is WRONG_SLOT.
 */
interface MotorPart extends PartBase {
  readonly kind: typeof ToyPartKind.MOTOR;
  readonly thrustN: number;
  readonly only?: ToyMotion;
}

/**
 * A gun, on a mount: it costs a flying toy climb with its mass and drag, and fires the build's ammo as the pickadoll
 * does, smaller (./toy-guns.ts): the ammo its rule (`ammo`, AmmoRule) lets it. A mirrored pair on both mounts fires as
 * one gun, its barrels in turn.
 */
export interface GunPart extends PartBase, AmmoRule {
  readonly kind: typeof ToyPartKind.GUN;
  /** the wear a hit of damaging ammo does a toy plane, of the 1 that shoots it down (./toy-hits.ts) */
  readonly damage: number;
  /** s between two shots of the gun */
  readonly coolS: number;
  /** m/s a shot leaves at, on top of the toy's own speed */
  readonly speedMs: number;
  /** each shot leaves within this angle of the gun's line (rad) */
  readonly spreadRad: number;
  /** the shot, and the splat it leaves, this share of the pickadoll's in size: its paint, and push, this share cubed */
  readonly sizeK: number;
}

/**
 * A missile launcher, on a pylon: a pod of missiles that leave one at a time, each a big shot of the build's ammo that
 * flies on its motor for `burnS` without falling, then drops as a shot does, and splats wide where it lands. One with
 * `homing` locks onto what it flies towards as the Guldärtpuffran's peas do (./homing.ts), and turns towards it.
 */
export interface LauncherPart extends PartBase, AmmoRule {
  readonly kind: typeof ToyPartKind.LAUNCHER;
  /** s between two missiles of the pod */
  readonly coolS: number;
  /** m/s a missile leaves at, on top of the toy's own speed */
  readonly speedMs: number;
  /** s its motor burns, flying straight on without falling */
  readonly burnS: number;
  /** the shot, and its splat, this share of the pickadoll's in size */
  readonly sizeK: number;
  readonly homing?: HomingSpec;
}
/** A part a toy can be built from. */
export type ToyPart = ChassisPart | MotorPart | GunPart | LauncherPart;

/**
 * Every part there is. The four the two toys were made of before parts, chosen so that their builds give exactly the
 * numbers the toys had: the car 12 m/s² and 15 m/s (VEHICLE_SPECS.rc), the plane 7 m/s², 0.024 /m and a 7 m/s stall
 * (RC_PLANE). The helicopter's, with its pair of guns and its two pods, give RC_HELI's 19.4 m/s² and 0.037 /m.
 */
export const TOY_PARTS: readonly ToyPart[] = [
  {
    id: 'buggy',
    kind: ToyPartKind.CHASSIS,
    name: 'Buggy',
    motion: ToyMotion.ROLLS,
    massKg: 1.4, // the body and its four wheels
    dragKgPerM: 0.08,
    wingM2: 0,
    mounts: 0,
    pylons: 0,
  },
  {
    id: 'glider',
    kind: ToyPartKind.CHASSIS,
    name: 'Glider',
    motion: ToyMotion.FLIES,
    massKg: 0.7, // a slim body under a long, light wing: more wing for its weight than the trainer, so it flies slower
    dragKgPerM: 0.022, // and its wing drags a little more, so it tops out a little slower too, but glides far on it
    wingM2: 0.45,
    mounts: 0,
    pylons: 0,
  },
  {
    id: 'trainer',
    kind: ToyPartKind.CHASSIS,
    name: 'Trainer',
    motion: ToyMotion.FLIES,
    massKg: 0.85, // the body, its gear and the high wing
    dragKgPerM: 0.02,
    wingM2: 0.25,
    mounts: 2,
    pylons: 0,
  },
  {
    id: 'heli',
    kind: ToyPartKind.CHASSIS,
    name: 'Helicopter',
    motion: ToyMotion.HOVERS,
    massKg: 0.3, // the body, its skids, the tail and the stub wing the pylons hang from, about 0.4 m long
    dragKgPerM: 0.014,
    wingM2: 0,
    mounts: 2,
    pylons: 2,
  },
  { id: 'can-motor', kind: ToyPartKind.MOTOR, name: 'Can motor', massKg: 0.1, dragKgPerM: 0, thrustN: 18 },
  { id: 'propeller', kind: ToyPartKind.MOTOR, name: 'Propeller', massKg: 0.15, dragKgPerM: 0.004, thrustN: 7 },
  // a bigger motor and a pitchier propeller: a fifth heavier for nearly half as much thrust again, so it climbs faster
  {
    id: 'racing-propeller',
    kind: ToyPartKind.MOTOR,
    name: 'Racing propeller',
    massKg: 0.2,
    dragKgPerM: 0.005,
    thrustN: 10,
  },
  // a pair on the trainer costs it about a quarter of its steepest climb (aimClimbMaxRad 0.50 → 0.38 rad) and lifts its
  // stall from 7 to 7.4 m/s: felt, and still a plane that climbs out of a throw and glides down to land
  {
    id: 'gegga-gun',
    kind: ToyPartKind.GUN,
    name: 'Geggagevär',
    massKg: 0.06,
    dragKgPerM: 0.0015,
    coolS: 0.15, // a pair: about 13 shots a second between them
    speedMs: 45, // slow enough to follow the stream by eye: with a plane's 16 m/s, a shot is 30 m ahead in 0.55 s
    spreadRad: 0.012,
    sizeK: 0.45, // a shot that hits 4.3 cm across and splats 54 cm across, where the pickadoll's are 9.6 cm and 1.2 m; drawn 7 cm across (SHOT_MIN_M), to be followed by eye
    ammo: null, // whatever any weapon fires: gegga, pang and dans, not fotanglar
    damage: 0.022, // 46 hits of pang shoot a trainer down: 3.55 s of a pair's every shot landing (13 a second)
  },
  // two blades turning each way, so the toy doesn't spin under them; 12 N lifts the helicopter's 6.1 N with its pair of
  // guns (0.06 kg and 0.0015 kg/m of drag each) and its two pods (0.05 kg and 0.002 kg/m each) on, 0.62 kg in all,
  // nearly twice over, so it climbs at about 3.8 m/s; bare, at 0.4 kg, three times over
  {
    id: 'rotor',
    kind: ToyPartKind.MOTOR,
    name: 'Rotor',
    massKg: 0.1,
    dragKgPerM: 0.002,
    thrustN: 12,
    only: ToyMotion.HOVERS,
  },
  // a pod of straight rockets: one every half second, quick and flat for 1.2 s (36 m on its motor), splatting a third
  // wider than the pickadoll's pea
  {
    id: 'rocket-pod',
    kind: ToyPartKind.LAUNCHER,
    name: 'Raketkapsel',
    massKg: 0.05,
    dragKgPerM: 0.002,
    coolS: 0.5,
    speedMs: 30,
    burnS: 1.2,
    sizeK: 1.3,
    ammo: null,
  },
  // a pod of homing missiles: slower and fewer, one every 1.2 s, but it turns after what it locks onto within 80 m, at
  // 2.5 rad/s, a turning circle of about 9 m at its speed, so a car turning hard or someone stepping aside can dodge it
  {
    id: 'homing-pod',
    kind: ToyPartKind.LAUNCHER,
    name: 'Målsökarkapsel',
    massKg: 0.05,
    dragKgPerM: 0.002,
    coolS: 1.2,
    speedMs: 22,
    burnS: 2.5,
    sizeK: 1.1,
    ammo: null,
    homing: { turnRadS: 2.5, coneRad: 0.5, reachM: 80, armedM: 3 },
  },
];

/**
 * What a toy is built of: slot to part id, and the ammo its guns are loaded with (gegga when it names none). The chassis
 * and the motor are needed; an empty mount mounts nothing.
 */
export type ToyBuild = Readonly<Partial<Record<ToySlot, string>> & { ammo?: AmmoId }>;

/** The ammo a build's guns fire: its own, or gegga. */
export const buildAmmo = (build: ToyBuild): AmmoId => build.ammo ?? AmmoId.GEGGA;

/** Whether two builds have the same part in every slot, the ammo aside, which the builds shelf leaves as you picked it. */
export const sameParts = (a: ToyBuild, b: ToyBuild) => Object.values(ToySlot).every(s => a[s] === b[s]);

/** Whether two builds have the same parts and fire the same ammo; a toy with no build yet has none in any. */
export function sameBuild(a: ToyBuild | undefined, b: ToyBuild | undefined) {
  if (a === b) return true;
  if (!a || !b) return false;
  return sameParts(a, b) && buildAmmo(a) === buildAmmo(b);
}

/**
 * The builds the toys by Torget stand as: the plane and the helicopter each with a pair of gegga guns, and the
 * helicopter a rocket pod on its left pylon and a homing one on its right.
 */
export const DEFAULT_BUILDS = {
  RC_CAR: { [ToySlot.CHASSIS]: 'buggy', [ToySlot.MOTOR]: 'can-motor' },
  RC_PLANE: {
    [ToySlot.CHASSIS]: 'trainer',
    [ToySlot.MOTOR]: 'propeller',
    [ToySlot.LEFT_MOUNT]: 'gegga-gun',
    [ToySlot.RIGHT_MOUNT]: 'gegga-gun',
  },
  RC_HELI: {
    [ToySlot.CHASSIS]: 'heli',
    [ToySlot.MOTOR]: 'rotor',
    [ToySlot.LEFT_MOUNT]: 'gegga-gun',
    [ToySlot.RIGHT_MOUNT]: 'gegga-gun',
    [ToySlot.LEFT_PYLON]: 'rocket-pod',
    [ToySlot.RIGHT_PYLON]: 'homing-pod',
  },
} as const satisfies Record<string, ToyBuild>;

/** The mounts in order: a chassis with one mount has the left. */
export const MOUNTS = [ToySlot.LEFT_MOUNT, ToySlot.RIGHT_MOUNT] as const;
type MountSlot = (typeof MOUNTS)[number];
/** The pylons in order: a chassis with one pylon has the left. */
export const PYLONS = [ToySlot.LEFT_PYLON, ToySlot.RIGHT_PYLON] as const;
export type PylonSlot = (typeof PYLONS)[number];

/** A build with the name the workshop shows it by. */
export interface NamedBuild {
  readonly name: string;
  readonly build: ToyBuild;
}

/**
 * Ready-made builds besides the toys' own, to try at their stand: the propeller on the buggy, which pulls it along
 * slower than its motor; the trainer without its guns, which climbs and stalls as it did before them, so what they cost
 * can be felt; the trainer with the racing propeller, which climbs faster, guns and all; and the glider, which stalls
 * slower and has no mounts for guns.
 */
export const VARIANT_BUILDS = {
  FAN_BUGGY: { name: 'Fan buggy', build: { [ToySlot.CHASSIS]: 'buggy', [ToySlot.MOTOR]: 'propeller' } },
  UNARMED: { name: 'Unarmed', build: { [ToySlot.CHASSIS]: 'trainer', [ToySlot.MOTOR]: 'propeller' } },
  RACER: {
    name: 'Racer',
    build: {
      [ToySlot.CHASSIS]: 'trainer',
      [ToySlot.MOTOR]: 'racing-propeller',
      [ToySlot.LEFT_MOUNT]: 'gegga-gun',
      [ToySlot.RIGHT_MOUNT]: 'gegga-gun',
    },
  },
  GLIDER: { name: 'Glider', build: { [ToySlot.CHASSIS]: 'glider', [ToySlot.MOTOR]: 'propeller' } },
  // the helicopter bare, which climbs as fast again as the armed one; and with two pods of straight rockets
  BARE_HELI: { name: 'Unarmed', build: { [ToySlot.CHASSIS]: 'heli', [ToySlot.MOTOR]: 'rotor' } },
  ROCKET_HELI: {
    name: 'Rocket pods',
    build: {
      [ToySlot.CHASSIS]: 'heli',
      [ToySlot.MOTOR]: 'rotor',
      [ToySlot.LEFT_MOUNT]: 'gegga-gun',
      [ToySlot.RIGHT_MOUNT]: 'gegga-gun',
      [ToySlot.LEFT_PYLON]: 'rocket-pod',
      [ToySlot.RIGHT_PYLON]: 'rocket-pod',
    },
  },
} as const satisfies Record<string, NamedBuild>;

/** Why a build can't be made, or can't move as its chassis would. */
export const ToyRefusal = {
  UNKNOWN_PART: 'unknown-part', // a slot names a part there is none of
  WRONG_SLOT: 'wrong-slot', // a part in a slot it doesn't go in, or a motor made for another way of moving
  NO_CHASSIS: 'no-chassis',
  NO_MOTOR: 'no-motor',
  NO_MOUNT: 'no-mount', // a gun on a mount the chassis hasn't got
  NO_PYLON: 'no-pylon', // a launcher on a pylon the chassis hasn't got
  NO_PULL: 'no-pull', // a motor with no thrust, so it never moves
  UNPHYSICAL: 'unphysical', // parts with no mass or no drag in all, which would move without limit
  NO_WINGS: 'no-wings', // a flying chassis with no wing area
  TOO_HEAVY: 'too-heavy', // a flying build its motor can't climb or that stalls too close to a throw's speed, or a hovering one its rotor barely lifts
  NO_GLIDE: 'no-glide', // a flying build with so much drag that its glide with the motor off stalls
  WRONG_AMMO: 'wrong-ammo', // guns or pods loaded with an ammo they don't fire, or one there is none of
} as const;
export type ToyRefusal = (typeof ToyRefusal)[keyof typeof ToyRefusal];

/** What a build adds up to. */
export interface ToyNumbers {
  readonly motion: ToyMotion;
  readonly massKg: number;
  readonly thrustN: number;
  readonly dragKgPerM: number;
  readonly wingM2: number;
  /** the guns, each with the mount it is on, the left first */
  readonly guns: readonly MountedGun[];
  /** the launchers, each with the pylon it is on, the left first */
  readonly launchers: readonly MountedLauncher[];
  /** the ammo they fire */
  readonly ammo: AmmoId;
}

/** A gun on a toy, and the mount it is on. */
export interface MountedGun {
  readonly slot: MountSlot;
  readonly gun: GunPart;
}
/** A launcher on a toy, and the pylon it is on. */
export interface MountedLauncher {
  readonly slot: PylonSlot;
  readonly launcher: LauncherPart;
}

/** A build's numbers, or why it can't be made. */
export type BuildResult =
  | { readonly numbers: ToyNumbers; readonly refusal: null }
  | { readonly numbers: null; readonly refusal: ToyRefusal };

/** kg/m³: half the air's density times the wing's lift coefficient, the same for every wing (1.225 × 1.31 / 2) */
const LIFT_KG_PER_M3 = 0.8;
/** a flying build needs thrust of at least this share of its weight, or it can't climb out of a throw */
const MIN_THRUST_TO_WEIGHT = 0.45;
/** a throw (RC_PLANE.THROW_MS) must be at least this many times a flying build's stall speed, or it drops from the hand */
const MIN_THROW_OVER_STALL = 1.2;
/** its glide with the motor off (at RC_PLANE.GLIDE_PITCH_RAD) must be at least this many times its stall speed */
const MIN_GLIDE_OVER_STALL = 1.15;
/**
 * m/s a hovering build must climb at least at full collective, or it barely leaves the ground: its rotor's pull over
 * its weight, damped by the inflow, (T/W − 1)·g / RC_HELI.VERT_DAMP_PER_S; thrust about 1.38 times its weight
 */
export const MIN_HOVER_CLIMB_MS = 1.5;
/** the steepest the mouse aims a climb (rad), and the share over the stall speed the aim's climb still holds */
const AIM_CLIMB_CAP_RAD = 0.5,
  AIM_CLIMB_OVER_STALL = 1.4;

const refused = (refusal: ToyRefusal): BuildResult => ({ numbers: null, refusal });

/** Adds a build up: its parts' numbers, summed, or why it can't be made. `parts`: the catalogue to take them from. */
export function buildToy(build: ToyBuild, parts: readonly ToyPart[] = TOY_PARTS): BuildResult {
  let massKg = 0,
    thrustN = 0,
    dragKgPerM = 0,
    chassis: ChassisPart | null = null,
    motor: MotorPart | null = null;
  const guns: MountedGun[] = [],
    launchers: MountedLauncher[] = [];
  for (const slot of Object.values(ToySlot)) {
    const id = build[slot];
    if (id === undefined) continue;
    const part = parts.find(p => p.id === id);
    if (!part) return refused(ToyRefusal.UNKNOWN_PART);
    if (part.kind !== SLOT_TAKES[slot]) return refused(ToyRefusal.WRONG_SLOT);
    massKg += part.massKg;
    dragKgPerM += part.dragKgPerM;
    if (part.kind === ToyPartKind.CHASSIS) chassis = part;
    else if (part.kind === ToyPartKind.GUN) guns.push({ slot: slot as MountSlot, gun: part });
    else if (part.kind === ToyPartKind.LAUNCHER) launchers.push({ slot: slot as PylonSlot, launcher: part });
    else {
      thrustN += part.thrustN;
      motor = part;
    }
  }
  if (!chassis) return refused(ToyRefusal.NO_CHASSIS);
  if (!motor) return refused(ToyRefusal.NO_MOTOR);
  if (motor.only && motor.only !== chassis.motion) return refused(ToyRefusal.WRONG_SLOT);
  const mounts = chassis.mounts;
  if (guns.some(g => MOUNTS.indexOf(g.slot) >= mounts)) return refused(ToyRefusal.NO_MOUNT);
  if (launchers.some(l => PYLONS.indexOf(l.slot) >= chassis.pylons)) return refused(ToyRefusal.NO_PYLON);
  if (thrustN <= 0) return refused(ToyRefusal.NO_PULL);
  if (massKg <= 0 || dragKgPerM <= 0) return refused(ToyRefusal.UNPHYSICAL);
  const ammo = buildAmmo(build);
  const armed = [...guns.map(g => g.gun), ...launchers.map(l => l.launcher)];
  if (!armed.every(a => accepts(a, ammo)) || (!armed.length && !accepts({ ammo: null }, ammo)))
    return refused(ToyRefusal.WRONG_AMMO);
  const numbers: ToyNumbers = {
    motion: chassis.motion,
    massKg,
    thrustN,
    dragKgPerM,
    wingM2: chassis.wingM2,
    guns,
    launchers,
    ammo,
  };
  if (numbers.motion === ToyMotion.FLIES) {
    if (numbers.wingM2 <= 0) return refused(ToyRefusal.NO_WINGS);
    if (
      thrustN < MIN_THRUST_TO_WEIGHT * massKg * RC_PLANE.GRAVITY_MS2 ||
      RC_PLANE.THROW_MS < MIN_THROW_OVER_STALL * stallMs(numbers)
    )
      return refused(ToyRefusal.TOO_HEAVY);
    // the glide's speed over the stall's: the mass cancels out, so only the drag against the wing wears it down
    const glideOverStall = Math.sqrt(
      (Math.sin(-RC_PLANE.GLIDE_PITCH_RAD) * LIFT_KG_PER_M3 * numbers.wingM2) / dragKgPerM,
    );
    if (glideOverStall < MIN_GLIDE_OVER_STALL) return refused(ToyRefusal.NO_GLIDE);
  }
  if (numbers.motion === ToyMotion.HOVERS && hoverClimbMs(numbers) < MIN_HOVER_CLIMB_MS)
    return refused(ToyRefusal.TOO_HEAVY);
  return { numbers, refusal: null };
}

// m/s below which the wing can't carry the weight: where lift, LIFT × wing area × v², is the weight
const stallMs = (n: ToyNumbers) => Math.sqrt((RC_PLANE.GRAVITY_MS2 * n.massKg) / (LIFT_KG_PER_M3 * n.wingM2));

/** m/s a hovering build climbs at full collective, once the inflow's damping has caught up with its rotor's pull. */
export function hoverClimbMs(n: ToyNumbers) {
  const g = RC_HELI.GRAVITY_MS2;
  return ((n.thrustN / (n.massKg * g) - 1) * g) / RC_HELI.VERT_DAMP_PER_S;
}

/** m above the ground a flying or hovering build's climb can reach, at least and at most, whatever its parts */
export const CEILING_RANGE_M: Readonly<
  Record<typeof ToyMotion.FLIES | typeof ToyMotion.HOVERS, readonly [number, number]>
> = {
  [ToyMotion.FLIES]: [60, 300],
  [ToyMotion.HOVERS]: [30, 150],
};

/**
 * How high a build climbs (m above the ground), where its motor's pull has faded out: the standard toy's ceiling
 * (RC_PLANE's, RC_HELI's), scaled by its parts against the standard build's. A plane by the square root of its wing
 * against its weight and of its pull against its weight, so a light, big-winged glider soars and a heavy, armed one
 * stays low; a helicopter by the square root of the pull it has to spare over its weight. 0 for a car.
 */
export function ceilingM(n: ToyNumbers): number {
  if (n.motion === ToyMotion.FLIES) {
    const k = Math.sqrt((n.wingM2 / n.massKg / STOCK_PLANE_WING_PER_KG) * (thrustToWeight(n) / STOCK_PLANE_TW));
    return clamp(RC_PLANE.CEILING_M * k, ...CEILING_RANGE_M[ToyMotion.FLIES]);
  }
  if (n.motion === ToyMotion.HOVERS) {
    const k = Math.sqrt(Math.max(0, thrustToWeight(n) - 1) / STOCK_HELI_SPARE_TW);
    return clamp(RC_HELI.CEILING_M * k, ...CEILING_RANGE_M[ToyMotion.HOVERS]);
  }
  return 0;
}

// a stock build's numbers, which always build
function builtNumbers(b: ToyBuild): ToyNumbers {
  const n = buildToy(b).numbers;
  if (!n) throw new Error('A stock build must build');
  return n;
}

const thrustToWeight = (m: ToyNumbers) => m.thrustN / (m.massKg * RC_PLANE.GRAVITY_MS2);
// what ceilingM scales a build's ceiling against: the stock plane's wing per kg (m²/kg) and pull over its weight, and
// the stock helicopter's pull to spare over its weight, worked out once
const STOCK_PLANE = builtNumbers(DEFAULT_BUILDS.RC_PLANE),
  STOCK_PLANE_WING_PER_KG = STOCK_PLANE.wingM2 / STOCK_PLANE.massKg,
  STOCK_PLANE_TW = thrustToWeight(STOCK_PLANE),
  STOCK_HELI_SPARE_TW = thrustToWeight(builtNumbers(DEFAULT_BUILDS.RC_HELI)) - 1;

/** A flying build's numbers for the flight model: its thrust, drag, stall and ceiling, and the trainer's handling for the rest. */
export function planeSpecOf(n: ToyNumbers): PlaneSpec {
  if (n.motion !== ToyMotion.FLIES) throw new Error('Only a flying build has flight numbers');
  return {
    ...RC_PLANE,
    THRUST_MS2: n.thrustN / n.massKg,
    DRAG_PER_M: n.dragKgPerM / n.massKg,
    STALL_MS: stallMs(n),
    CEILING_M: ceilingM(n),
  };
}

/** A hovering build's numbers for the hover model: its rotor's thrust, its drag and its ceiling, and the toy's handling for the rest. */
export function heliSpecOf(n: ToyNumbers): HeliSpec {
  if (n.motion !== ToyMotion.HOVERS) throw new Error('Only a hovering build has hover numbers');
  return { ...RC_HELI, THRUST_MS2: n.thrustN / n.massKg, DRAG_PER_M: n.dragKgPerM / n.massKg, CEILING_M: ceilingM(n) };
}

/**
 * The steepest climb the mouse may aim a plane at (rad): what its motor holds at a margin over its stall, at most
 * AIM_CLIMB_CAP_RAD, so a heavy build aimed up climbs rather than stalling over and over.
 */
export function aimClimbMaxRad(P: PlaneSpec) {
  const v = AIM_CLIMB_OVER_STALL * P.STALL_MS;
  return Math.min(AIM_CLIMB_CAP_RAD, Math.asin(clamp((P.THRUST_MS2 - P.DRAG_PER_M * v * v) / P.GRAVITY_MS2, -1, 1)));
}

/**
 * m/s a plane climbs at full throttle at AIM_CLIMB_OVER_STALL × its stall speed, where the mouse's aim climbs it: its
 * thrust over its drag there, as a share of its weight, times that speed. Not capped as the aim is, so a stronger motor
 * always shows.
 */
export function climbMs(P: PlaneSpec) {
  const v = AIM_CLIMB_OVER_STALL * P.STALL_MS;
  return Math.max(0, v * clamp((P.THRUST_MS2 - P.DRAG_PER_M * v * v) / P.GRAVITY_MS2, -1, 1));
}

/** A rolling build's numbers for the fleet's driving: its pull and top speed on `base`, the chassis's own spec. */
export function carSpecOf(base: VehicleSpec, n: ToyNumbers): VehicleSpec {
  if (n.motion !== ToyMotion.ROLLS) throw new Error('Only a rolling build has driving numbers');
  return { ...base, acc: n.thrustN / n.massKg, max: Math.sqrt(n.thrustN / n.dragKgPerM) };
}
