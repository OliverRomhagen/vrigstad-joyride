// The weapons (#17), first tried as the pickadoll lab: weapons and ammo side by side. You own none at the start (a
// character's own weapon excepted). Each weapon is an item in the inventory (./sim/inventory.ts), which says what you
// own, and the weapon out is the one in your hands (Inventory.held): the dev console's `give <weapon>` gives you one,
// and a round at the range lends you the pickadoll. Q changes the weapon, G its ammo, and the mouse button, X or the Fire button fires, on foot and from a car.
// The keys and buttons are controls it adds to the game's input (./input.ts). Changing the weapon, the ammo and keeping
// the aim are commands (`weapon`, `ammo`, `aim`: docs/console.md), which Q, G, C and the buttons run;
// firing and holding the aim are held input. The rules are in ./sim/shots.ts and ./sim/ammo.ts and the drawing in
// ./render/shot-fx.ts; this file reads the controls, shows the two HUD buttons and carries out each hit's effects on
// the world. A page module: it uses the DOM.

import type { LucideIcon } from '@lucide/svelte';
import CircleHelp from '@lucide/svelte/icons/circle-help';
import Egg from '@lucide/svelte/icons/egg';
import Hand from '@lucide/svelte/icons/hand';
import Music from '@lucide/svelte/icons/music';
import Triangle from '@lucide/svelte/icons/triangle';
import Zap from '@lucide/svelte/icons/zap';
import type { Object3D } from 'three';
import { clamp, wrap } from '#world/math';
import { makeRnd, type Rnd } from '#world/random';
import type { WeaponSound } from './audio/weapon-sound';
import { CarMode, NO_FLAT, type Wheel } from './cars';
import { choice, command, optional, toggle } from './command-args';
import { type Commands, refuse, UsageError } from './commands';
import type { Emoting } from './emotes';
import { damageCar } from './health';
import { type Control, type Input, MouseButton } from './input';
import { type Melee, MeleeButton } from './melee';
import type { Npc } from './pedestrians';
import { CROUCH_DROP_M, type PlayerState } from './player';
import { JoltBy, type Ragdolls } from './ragdolls';
import {
  CAM_PITCH_MAX_RAD,
  CAM_PITCH_MIN_RAD,
  EYE_ABOVE_WATER_M,
  EYE_M,
  LOOK_PITCH_K,
  LOOK_PITCH_MAX_RAD,
  LOOK_YAW_K,
} from './render/camera-rig';
import type { RenderedCar } from './render/car-meshes';
import { GUN_BOX_M } from './render/gun-models';
import type { Person } from './render/models';
import type { PersonMesh } from './render/pedestrian-meshes';
import type { GunLook, ShotFx, SplatBox } from './render/shot-fx';
import type { WeaponIcons } from './render/weapon-icons';
import { AMMOS, type Ammo, AmmoId, accepts, ammoFor, EffectKind, effectOf, nextAmmo } from './sim/ammo';
import { type BodyKick, bodyRecoil } from './sim/body-recoil';
import { PERSON_RADIUS_M, pushBodyOut } from './sim/car-body';
import type { ShotNoise } from './sim/events';
import { damageFighter, FIGHTER, fighterHpLossOf, hpLossOf } from './sim/fighter';
import type { Glass } from './sim/glass-panes';
import { GUN_BUILDS, type GunBuild } from './sim/gun-builds';
import {
  blastShake,
  GUN_FEEL,
  hitStopOf,
  kickOf,
  puffOf,
  pushViewKick,
  stepViewKick,
  type ViewKick,
} from './sim/gun-feel';
import { GUN_HEAT, type GunHeat, type GunHeatRule, heatShot, newGunHeat, spunWaitS, stepGunHeat } from './sim/gun-heat';
import { type HomingSpec, lockHome } from './sim/homing';
import { HOOK_REACH_M, type Reel, startReel, startTow, stepReel, stepTow, type Tow } from './sim/hook';
import { countOf, give, hold, type Inventory, type Items, stow, take } from './sim/inventory';
import {
  changeTo,
  DEFAULT_SLOTS,
  heldSlot,
  type Loadout,
  type LoadoutHistory,
  movePointer,
  ownedSlots,
  pointedFan,
  pointedSlot,
  stepWeapon,
  weaponItem,
  weaponToTakeOut,
  withAmmo,
} from './sim/loadout';
import { LockKind, type LockTarget } from './sim/lock-mark';
import type { PhysicsWorld, StandingTarget } from './sim/physics-world';
import { HEAD, HIT_MIN_MS, L_FOOT, R_FOOT } from './sim/ragdoll';
import {
  type AimTurn,
  clearRecoil,
  newRecoil,
  owe,
  recoilLooked,
  recoilShot,
  type Shooter,
  stepRecoil,
} from './sim/recoil';
import { NOISE_RADIUS_M, NoiseKind, NoiseSource, type Noises } from './sim/senses';
import { fellsTarget, TARGET_FALL_NS } from './sim/shooting-range';
import { physicsCast } from './sim/shot-physics';
import {
  aimAtMoving,
  aimShot,
  assistTarget,
  BURST_GAP_S,
  blastPush,
  CALIBRE_MM_BY_WEAPON,
  downJoltMsOf,
  firesShot,
  fitWeapon,
  flightPath,
  flyOnThrough,
  gunAt,
  HitKind,
  homingOf,
  isAimTarget,
  isLoudShot,
  keepShotBefore,
  knockbackOf,
  knocksDown,
  type LyingBody,
  muzzleAboveFeetM,
  newHit,
  newShotBefore,
  onHead,
  PERSON_TALL_M,
  SHOTS_MAX,
  type Shot,
  type ShotHit,
  ShotStep,
  type ShotWorld,
  scatterSpeed,
  shareOf,
  shotsHome,
  shouldScatter,
  sight,
  slideCar,
  staggers,
  stepShot,
  stumbles,
  WEAPONS,
  type Weapon,
  WeaponId,
  weaponIn,
  YOU_TARGET,
} from './sim/shots';
import { SHOVEL } from './sim/shovel';
import { dropSpike, newSpikeStep, type Spike, type SpikeWorld, stepSpikes, tyreHit } from './sim/spikes';
import { SHOT_MIN_M } from './sim/splat';
import {
  type GunShot,
  hasRoomFor,
  type MissileFlight,
  type ShotFlare,
  type SizedShot,
  sizedShot,
  TOY_AMMOS,
  TOY_GUN_FIRES,
} from './sim/toy-guns';
import { PAPER_TILE, tileLook, tileOf } from './sim/weapon-tile';
import type { GameState, ViewState } from './state';
import { PadLabel } from './ui/pad-labels';
import { type AmmoLabel, WeaponHud, type WeaponLook } from './ui/weapon-hud.svelte';
import { WeaponWheel, type WheelSlot } from './ui/weapon-wheel.svelte';
import { LAB_KEYS } from './weapon-keys';

// aiming: a crosshair fixed on screen, a little above your head, and shots go to what is under it, as in any shooter.
// The shot still leaves from you, not from the camera, so something close beside you can be in its way
const CROSSHAIR_NDC_Y = 0.3, // how far above the middle of the screen, as a share of half its height; #lab-crosshair's top is the same point
  SIGHT_M = 160, // the line of sight looks this far past you
  IN_SIGHT_PAST_M = 4; // what a bass box's crosshair is on starts this far past you (m): past the car under you and the box
// a weapon with a scope: aiming looks through it, from your eye, and the line of sight reaches further
const SCOPE_FWD_M = 0.3, // the camera sits this far ahead of your middle, clear of your own head
  SCOPE_CLEAR_M = 1.1, // and keeps this far back from a wall ahead: the camera draws nothing nearer than 0.8 m (stage.ts)
  SCOPE_SIGHT_M = 420,
  SCOPE_ON_K = 0.6; // the scope's edge and cross show, and you are hidden, from this far into the aim
const TARGET_UP_M = 1; // the soft lock aims this far above its target's feet
const TRAIL_FROM_M = 1; // a homing pea's trail starts this far along its way
const RELOCK_TRAIL_M = 1.5; // and is drawn bright this far on from a bounce that locked it onto a new target
// weapons only their own character holds (PickadollDeps.ownWeapons)
const OWN_WEAPONS: ReadonlySet<WeaponId> = new Set([WeaponId.TYSTA_TORA, WeaponId.ENTRAHAKEN]);
const LINE_TIE_M = 1.2, // Entrahaken's line pulls on him this high above his feet: his hands, up the line
  TELEPORT_M = 3; // moved further than this between two of its pulls, something else moved him: the line lets go
// the weapon you start with
const START_WEAPON = WEAPONS.findIndex(w => w.id === WeaponId.PICKADOLL);
// what an RC toy's gun fires: a smaller pickadoll's shot (sim/toy-guns.ts), of the ammo its build loads
const TOY_GUN_WEAPON = WEAPONS.findIndex(w => w.id === TOY_GUN_FIRES),
  GEGGA = AMMOS.findIndex(a => a.id === AmmoId.GEGGA);
// hold to aim (the right mouse button, C, or the Aim button): the camera tucks in over your right shoulder and turns
// about it, so you can look nearly straight up and down, the crosshair sits in the middle, and you face where you aim
const AIM_BACK_M = 3, // the camera sits this far behind your shoulder
  AIM_SIDE_M = 0.6, // and this far to the right of your middle
  AIM_UP_M = 1.6, // at this height above your feet
  AIM_LOOK_K = 0.7, // the look is this much slower while aiming, for finer aim
  AIM_IN_PER_S = 14, // how fast the camera goes over to the shoulder and back (1/s)
  AIM_ZOOM = 0.9, // the field of view while aiming, times the usual
  AIM_ROOM_M = 0.25, // the camera keeps this far from walls
  AIM_MUZZLE_SIDE_M = 0.3, // while aiming from a car, shots leave from your right side, nearer the camera's line
  GUN_SHOULDER_SIDE_M = 0.33, // on foot, shots leave from the right arm's shoulder, this far right of your middle (person-body.ts)
  // up on a bass box you man (lab crews) the camera sits further out and higher, so the box and its shots show beside
  // you over its speakers, not behind your back
  BOX_AIM_SIDE_M = 1.1, // in a 16:9 window; narrower ones take less of it, down to BOX_AIM_NARROW_K
  BOX_AIM_WIDE = 16 / 9,
  BOX_AIM_NARROW_K = 0.45, // a phone held upright: you stay in the picture, at its left edge
  BOX_AIM_UP_M = 2.1,
  BOX_AIM_BACK_M = 3.6;
// the number keys, 1 to 9 and then 0 for the tenth, as they run along the keyboard: each takes the slice in that place
// on the wheel, counted from the top clockwise, as the `slot` command counts (0 is its 10)
const SLOT_KEYS = Array.from({ length: 10 }, (_k, i) => ({
  codes: ['Digit' + ((i + 1) % 10), 'Numpad' + ((i + 1) % 10)],
  label: String((i + 1) % 10),
}));
// each ammo's icon, beside its name on the ammo button, so a glance tells which one is loaded: Lucide, as in the wiki
const AMMO_ICONS: Record<AmmoId, LucideIcon> = {
  [AmmoId.GEGGA]: Egg,
  [AmmoId.PANG]: Zap,
  [AmmoId.DANS]: Music,
  [AmmoId.FOTANGLAR]: Triangle,
};
// the weapons' commands, by the name typed in the console: what their keys and buttons run
const LAB_COMMANDS = { AIM: 'aim', WEAPON: 'weapon', AMMO: 'ammo', HOLSTER: 'holster', SLOT: 'slot' } as const;
type LabCommand = (typeof LAB_COMMANDS)[keyof typeof LAB_COMMANDS];
// what the commands refuse, by the refusal's name (commands.ts, refuse)
const REFUSED = {
  NOT_OWNED: 'weapon-not-owned', // a weapon you don't own: `give` in the dev console gives one
  NO_WEAPONS: 'no-weapons', // nothing to take out: you own no weapon yet
  RIDING: 'riding', // on a horse (lab horses): both hands are on the reins
} as const;
// the soft lock on a touch screen, where there is no fine aim: the shot goes to the nearest person or car near where you look
const ASSIST_CONE_RAD = 0.3,
  ASSIST_CONE_CAR_RAD = 0.6, // wider from a car: both thumbs are busy driving
  ASSIST_RANGE_M = 45;
const SCATTERED_SIZE_K = 0.6; // the smaller shots a scatter makes are drawn this much the size of a whole one
// a flare's shot shattering where it lands (a bass box's on the beat, lab crews): its pop of paint this big (m, at sizeK
// 1), its shards this much its size, starting this far off what it hit (m), thrown out at this speed (m/s, from and to)
// and up at this one (m/s) times SHARD_UP_K (from and to); each leaves its share of the way round, up to SHARD_JITTER of
// a share late
const SHATTER_POP_M = 0.45,
  SHARD_SIZE_K = 0.3,
  SHARD_LIFT_M = 0.15,
  SHARD_MS = [3, 6] as const,
  SHARD_UP_MS = 3,
  SHARD_UP_K = [0.6, 1.4] as const,
  SHARD_JITTER = 0.5;
const PULL_KEEP_S = 0.12; // a click this long before the weapon is ready still fires when it is
// the first slot, with nothing in your hand: by the id the `weapon` command and the test hook use, and the name it shows
const HANDS = 'hands',
  HANDS_NAME = 'Hands',
  WEAPON_BACK = 'back'; // the `weapon` command's word for the one before in the cycle, which Shift+Q runs
// the wheel zooms a scope while you look through it, from this share of the weapon's own magnification to this many
// times it, as a variable scope does; each weapon starts at its own
const SCOPE_ZOOM_MIN_K = 0.5,
  SCOPE_ZOOM_MAX_K = 2;
// the weapon wheel (#526): Q or the weapon button held this long (wall-clock, as a slow frame mustn't turn a tap into a
// hold) opens it, and a shorter tap steps on to the next
// weapon as before. The look then moves its pointer instead of the camera, up to the ring; letting go in the middle
// picks nothing
const WHEEL_HOLD_S = 0.22,
  WHEEL_REACH_PX = 90,
  WHEEL_DEAD_PX = 30,
  WHEEL_TICK_MS = 8, // the buzz as a finger moves onto another slot
  // the pointer held this long on a slot fans its ammo out beyond the ring; the pointer may then go this far out,
  // and beyond this it points into the fan
  FAN_AFTER_S = 0.4,
  FAN_REACH_PX = 150,
  FAN_FROM_PX = 110,
  SLOT_LAST = 'last'; // the `slot` command's word for the loadout held before this one

// the ammos a slot can hold: every one its weapon fires, none for Hands or a weapon that fires only its own
function slotAmmos(l: Loadout): Ammo[] {
  const weapon = l.weapon ? WEAPONS.find(w => w.id === l.weapon) : undefined;
  const ammos = weapon ? AMMOS.filter(a => accepts(weapon, a.id)) : [];
  return ammos.length > 1 ? ammos : [];
}

// Hands as the weapon plate and the wheel show it: the hand on paper
const HANDS_LOOK: WeaponLook = { picture: null, tile: PAPER_TILE, icon: Hand };

// a loadout's icon: its ammo's, or the hand
function slotIcon(l: Loadout): LucideIcon {
  return l.ammo ? AMMO_ICONS[l.ammo] : Hand;
}

// a loadout as the wheel shows it: the weapon's picture and name, and its ammo's icon and name
function wheelView(l: Loadout, look: WeaponLook): WheelSlot {
  const ammo = l.ammo ? AMMOS.find(a => a.id === l.ammo) : undefined;
  return {
    name: l.weapon ? (WEAPONS.find(w => w.id === l.weapon)?.name ?? l.weapon) : HANDS_NAME,
    ammo: ammo?.anyWeapon ? ammo.name : null, // fotanglar fire only their own: the name says it once
    icon: slotIcon(l),
    look,
  };
}
const INTRO_AFTER_S = 5.5; // the weapons' line comes this long after Start, once the start line is gone, and once you own one
// in Rapier's world, a shot knocks street furniture over with the weapon's push (knockbackOf): the pickadoll's 40 N·s sends a
// 12 kg mailbox off at about 3 m/s
const KNOCKBACK_UP_SHARE = 0.3; // this share of the knockback goes upwards, so the prop tips rather than slides
// a throw (pang): a person hit is thrown over
const PANG_THROW_MS = 5, // a person leaves at this, plus PANG_THROW_MS_PER_NS for each N·s of the weapon's push
  PANG_THROW_MS_PER_NS = 0.0625,
  BLAST_SHARE = 0.6, // a blast reaches those around the hit with this share of its push and damage
  PANG_STEP_BACK_M = 0.5; // with too many down already, who is hit is only knocked this far back
// a knock (gegga): a heavy hit (knocksDown) tips who it hits over at just past the slowest push that knocks anyone over
// (HIT_MIN_MS, 4.2 m/s), so they sit down hard where they stood instead of flying, as pang throws them. Taken from it,
// so raising that can't turn every knock-down into a stumble (ragdolls.push refuses a push under HIT_MIN_MS, but
// on a fighter already floored)
const KNOCK_DOWN_MS = HIT_MIN_MS * 1.1; // 4.6 m/s
// a spatter's drops land between these shares of the blast's radius from the hit, each this share of the weapon's splat
const DROP_REACH_K = [0.3, 1],
  DROP_SIZE_K = [0.2, 0.5];
// a light pang hit, as a pea's: who it hits stumbles back a step with a hop and stops to look, instead of falling
const STAGGER_S = 0.35,
  STAGGER_BACK_M = 0.45, // the stumble's length, slowing as it goes
  STAGGER_HOP_M = 0.08,
  STAGGER_STARE_S = 1.5; // and then they stand and look at you this long
const DANCE_SPIN_RADS = 7, // a dance: they spin this fast and hop
  DANCE_HOP_M = 0.22,
  DANCE_HOP_HZ = 3.2;
/** What Fire says on Hands, the weapons put away: Swing with the shovel in your hands, Shove with them empty, and Fire with anything else in them. */
export const handsLabel = (held: string | null): PadLabel =>
  held === SHOVEL.id ? PadLabel.SWING : held === null ? PadLabel.SHOVE : PadLabel.FIRE;
// throwing: hold to see the arc, let go to throw
const ARC_STEP_S = 1 / 20, // the arc has a dot this often along the flight
  ARC_POINTS = 64,
  ARC_RING_M = 0.7; // the ring where it lands, for a throwable with no blast
// the stance: the right arm comes up along the aim while you aim, hold the trigger or have just fired
const RAISED_S = 1.2, // the arm stays up this long after a shot
  ARM_EASE_PER_S = 18, // the arm follows the aim's pitch this fast (1/s), so crossing something near doesn't flick it
  WIND_UP_RAD = -0.9; // the arm goes back this far while you hold a throw
// a two-handed weapon's other hand (#1077): the left arm comes up with the right, a little lower so its hand is under
// the gun, and turned in across the body to reach it: under a long gun's stock by the fist, or at the minigun's side.
// From the shoulders 0.66 m apart (person-body.ts), 0.8 rad puts the left hand 0.4 m ahead and 0.43 m to the right
const SUPPORT_LOW_RAD = 0.1,
  SUPPORT_IN_RAD = 0.8;
/**
 * a shot on foot and its puff leave this far ahead of the barrel's end, along it: at the end itself the puff sits inside
 * the barrel and the shot's first stretch is drawn over the gun
 */
const MUZZLE_AHEAD_M = 0.03;
// through a scope the gun before your eyes is hidden, and the arm's barrel is out to your right: a scoped shot leaves
// from where the barrel lies under the scope instead, this far out along your line of sight and this far below it (m)
const SCOPED_AHEAD_M = 0.5,
  SCOPED_BELOW_M = 0.05;
/** how thick a body lying on the ground is to a shot, about its middle line from head to feet (m): a person's chest */
const LYING_RADIUS_M = 0.22;
const PUFF_FROM_CAR_M = 2; // a shot from a car puffs this far out from the car's middle, clear of its body
const FLARE_MARK_S = 0.4; // a bass box's stream ticks a hit at most this often: once a beat of its music's 150 bpm
const HIT_MARK_S = 0.15; // the crosshair's ticks stay this long after a hit on a person or a car, then fade (the game's page): 0.1 s was missed on one hit far off
// a headshot (onHead): the crosshair stays red this long, and the hit does more: a harder throw, a longer stare or dance
const HEAD_MARK_S = 0.35,
  HEAD_THROW_K = 1.5,
  HEAD_STARE_K = 2,
  HEAD_DANCE_K = 1.5;
// fotanglar: they lie where they land for a while (./sim/spikes.ts). Someone who steps on one hops on and walks
// slowly; a car that drives over one gets a flat tyre (Car.flat); you are hurt, unless you jump over
const FLAT_LINES = ['”PANG! Dä va däcket, dä.”', '”Punka! Klart dä skulle hända nu.”', '”Nu small dä i ett däck.”'],
  LIMP_S = 6, // someone who stepped on one limps this long,
  LIMP_SPEED = 0.35, // at this share of their speed,
  LIMP_HOP_M = 0.14, // hopping this high,
  LIMP_HOP_HZ = 2.4,
  SPIKE_HURT_HP = 6, // what stepping on one costs you, or a Halmgubbe in the arena,
  SPIKE_HURT_EVERY_S = 1; // at most this often

/**
 * For this long after leaving, a shot you fire in first person has its streak reach back to the barrel it left (s), so
 * it reads as a line from the gun into the crosshair: seen from the eye, a streak trailing only one frame behind its
 * shot lies along your line of sight and shrinks to a dash under the crosshair. Only for shots with a streak.
 */
const FP_TRACER_S = 0.08; // five frames: long enough to read on a single shot, short enough not to read as a laser
/**
 * m: a tracer's back end stays this far ahead of the barrel. At the barrel itself, under half a metre from the eye, a
 * streak the shot's size spans a third of the view's height, a Pickadoll's most of all (its shot is the thickest); here
 * it is a third of that, and the muzzle's puff still joins it to the gun.
 */
const TRACER_GAP_M = 0.9;
// and a tracer is drawn this share of its shot's size, as the gun and its puff are drawn smaller than life before your
// eyes (GunView's scale, about this); shot-fx.ts keeps it SHOT_MIN_PX thick on screen, however small
const TRACER_SIZE_K = 0.6;

type Point = { x: number; z: number };
type Point3 = { x: number; y: number; z: number };
// a shot in the air: its ammo (index in AMMOS), its roll for colour and spread, the car it left, which it passes through
// until it first bounces, its size as a share of its weapon's (1 but for an RC toy's gun), and whether it is yours:
// another player's toy's only splats and pushes here, and never marks your crosshair, scores a round or reaches the
// heist's ears (its impact still sounds); and whether it is from an RC toy's guns, yours or another player's: it hurts
// nobody (TOY_AMMOS), and yours can hit another player's plane (toyShotHits)
type FlyingShot = Shot & {
  seed: number;
  ammo: number;
  from: RenderedCar | null;
  sizeK: number;
  isMine: boolean;
  // yours, fired where shooting is a crime (shootingIsCrime, asked as it left): a grenade thrown from the range's firing
  // line is free wherever it goes off, and one thrown in the village isn't, wherever you stand by then
  isCrime: boolean;
  flare?: Readonly<ShotFlare>; // a look and sound of its own, instead of its weapon's
  isShard?: boolean; // one of those shards: its landing is part of its shot's, so it doesn't count as a hit of its own
  fromToy: boolean;
  hitsPlanes: boolean; // yours, from your RC plane's guns: only those count as hits on another player's plane (toyShotHits)
  isTracer: boolean; // yours, fired in first person from the gun drawn before your eyes (FP_TRACER_S)
  reLitM?: number; // a homing pea's bright trail left to draw, since it locked onto a new target off a bounce (m)
  hurtsYouHp?: number; // not yours, and it hits you (an arena bot's, fireAtYou): the health a hit takes (HP); 0 or none for every other
  isFriends: boolean; // a friend's in a multiplayer room (fireFriends): drawn and heard where it lands, and harms nothing here
};

/** you as a shot that can hit you sees you (ShotWorld.you): a person's height and radius (m) at your body's size 1 */
const YOU_TALL_M = PERSON_TALL_M,
  YOU_RADIUS_M = PERSON_RADIUS_M;
/** a hit on you shakes the view as a crash of this much damage would */
const HIT_YOU_SHAKE = 6;

/** The look a shot's recoil turns: the one you aim with on foot, or none (in a car the camera follows the car). */
const RecoilLook = { NONE: 'none', AIM: 'aim', FIRST_PERSON: 'first-person', HIP: 'hip' } as const;
type RecoilLook = (typeof RecoilLook)[keyof typeof RecoilLook];

export interface PickadollDeps {
  input: Pick<Input, 'addControl' | 'keys'>;
  commands: Pick<Commands, 'register' | 'run'>; // the weapons add weapon, ammo, aim, slot and holster, and their keys and buttons run them
  /** every item there is: the weapons register theirs, so `give <weapon>` can give one */
  items: Items;
  /** what you own and hold (game.inventory): the weapons you can take out are the ones in it, and the one out is in your hands */
  inventory: Inventory;
  /** what you own or hold changed here (the range's loan): the bag and the HUD follow, and so does ownedChanged */
  itemsChanged(id: string): void;
  canvas: Pick<HTMLCanvasElement, 'focus' | 'after' | 'clientWidth' | 'clientHeight'>;
  $(id: string): HTMLElement;
  coarse: boolean;
  /**
   * the body you play, times a grown-up's size, as its own rules size it now (EPA-lillebror's lab), which its model is
   * drawn at: he is smaller on foot, his shots leave his own barrel, and a small body is thrown about more by a kick
   */
  readonly bodySizeK: number;
  game: Pick<GameState, 'started' | 'paused' | 'inCar' | 'pcar' | 'ride' | 'titleCardT'>;
  readonly steeringToy?: boolean; // you steer a toy by remote: both hands are on the remote, so no aim and no shot
  readonly handsBusy?: boolean; // swimming in deep water (#92), on a ladder or diving (#2603): both hands are taken, so no aim, no shot and no swing, and the weapon out isn't drawn
  readonly onHandlebar?: boolean; // up on a bass box you man (lab crews, #2140): both hands on its handlebar, the trigger its own
  switchOnHandlebar?(): void; // Q, or the weapon button, up there: the box's music and firing modes in place of the wheel
  readonly toyGunsInHand?: boolean; // the toy you steer has guns, which the trigger fires: Fire shows for them on touch
  /**
   * a shot of your RC plane's guns (with lab multiplayer) moved from `a` to `b` this frame: whether it hit another
   * player's plane, which takes it, so it flies no further
   */
  toyShotHits?(a: Readonly<Point3>, b: Readonly<Point3>, ammo: AmmoId): boolean;
  view: Pick<ViewState, 'camYaw' | 'camPitch'>;
  calmMotion: { readonly matches: boolean }; // prefers-reduced-motion: the camera changes place at once
  readonly knockedDown?: boolean; // you are flat on your back (sim/knockdown.ts): no shot until you are up
  recoilBody?(kick: BodyKick, yaw: number): void; // a heavy shot on foot moves you (sim/body-recoil.ts)
  player: PlayerState & Emoting & { mesh: Person }; // emote: aiming or firing ends one (#296)
  readonly bodyY: number; // how high your body is drawn this frame (m), lifted as the game's camera is (first-person.ts): the aim's cameras sit on it
  readonly feet: Readonly<{ x: number; z: number }>; // where your feet are drawn, between the game's steps (loop.ts): not the model, which a crouch moves back
  world: Pick<ShotWorld, 'groundAt' | 'collide'>;
  waterLevelAt(x: number, z: number): number; // the water's surface (m) where it is wet, -Infinity where it is dry
  crowd: { readonly npcs: Npc[]; stare(o: Point, r: number, s: number): boolean };
  /** the model a pedestrian is drawn with (PedestrianMeshes.meshOf): the weapons pose it over the crowd's drawing */
  meshOf(n: Npc): PersonMesh | undefined;
  cars: readonly RenderedCar[];
  ragdolls: Pick<Ragdolls, 'push' | 'nudge' | 'hipsOf' | 'knockedOutLying'> & { readonly bodies?: Ragdolls['bodies'] };
  /** the box of someone lying down nearest a point, for a shot's paint to stick to (RagdollMeshes.partNear) */
  lyingPartNear?(n: Npc, x: number, y: number, z: number, out: SplatBox): boolean;
  placeCar(c: RenderedCar): void;
  fx: ShotFx;
  rnd: Rnd; // its own stream: the spread and the colours
  readonly menuOpen: boolean;
  readonly consoleOpen: boolean; // the dev console: Q let go as it opens picks nothing from the wheel
  readonly inside: boolean; // in a safehouse
  toast(msg: string, secs?: number): void;
  hurtPlayer(n: number): boolean; // true when it took any: not in god mode, nor at none left
  shake(dmg: number): void; // the camera's jolt, as a crash of `dmg` damage gives it: a blast near you
  holdPicture(seconds: number): void; // a hit pause: the picture holds this long while the game runs on (#1491)
  /** Rapier's world once it has loaded, whose ray casts then find what a shot hits; null without it */
  readonly physics: Pick<
    PhysicsWorld,
    'castSegment' | 'knockProp' | 'isTarget' | 'isLoose' | 'moversNow' | 'boardsNow'
  > | null;
  /** the model of the range target that is prop i, which a shot's splat sticks to; null for other props, or without it */
  targetMesh(i: number): Object3D | null;
  /** the model of the box placed while you play with this handle (an arena's bale or wall), which a splat sticks to, so it goes with it */
  blockMesh?(handle: number): Object3D | null;
  /**
   * a shot fired from the row at `weaponIndex` (gunAt) met range target i at (x, y, z), which the round asks whether it
   * can set its best (countsForBest): true when it scored in a round, or met a standing board the round doesn't count,
   * which knocks the board down either way
   */
  hitTarget(i: number, x: number, y: number, z: number, weaponIndex: number): boolean;
  readonly god: boolean; // god mode: the car you drive takes no damage, as in a crash
  // you look from your own eyes: the crosshair is in the middle, aiming stays at your eyes, and the aim's pitch is
  // handed back as you stop, so the view doesn't jump
  readonly firstPerson: { readonly on: boolean; pitch: number };
  /**
   * In first person, where the barrel of the gun drawn before your eyes ends, `aheadM` metres on along it, into `out`:
   * false when no gun is drawn there (not in first person, through a scope, or a weapon with no model). Your body's gun
   * is hidden then, and lower and further back than the one you see, so a shot from it would leave from above the barrel
   */
  firstPersonMuzzle(aheadM: number, out: { x: number; y: number; z: number }): boolean;
  /** the camera's place: in first person, whether a wall stands before that barrel is looked for from your eyes */
  readonly eye: Readonly<{ x: number; y: number; z: number }>;
  /**
   * A character's own weapon, which takes the place of the one it was made from and is theirs from the start: Kaparen's
   * Tysta Tora (?character=kaparen).
   */
  ownWeapons?: readonly { weapon: WeaponId; replaces: WeaponId }[];
  /** Pulls the vehicle you ride this hard (m/s², along the ground) in every step from now on, until told 0, 0: Entrahaken's tow. */
  tow?(ax: number, az: number): void;
  /**
   * The model of the gun in your hand for a weapon and how it is held, or null for the placeholder box; also told when
   * the gun goes away, and the build it is drawn as (buildOf). The same look each time for a weapon and build (ShotFx.lookGun).
   */
  gunLook?(weapon: WeaponId | null, build?: GunBuild): GunLook | null;
  now(): number; // the game's time (s) as the frame draws it, for the limping and dancing hops: it stops while paused
  sounds: Pick<WeaponSound, 'fired' | 'firedOwn' | 'landed' | 'marked' | 'gun' | 'shattered' | 'missile' | 'relock'>; // what firing, landing and hitting sound like (#512)
  noises?: Pick<Noises, 'raise'>; // what NPCs hear (sim/senses.ts): your shots
  /** whether a shot of yours fired now is a crime: not on the range's firing line, nor in the arena (#34). Asked as it leaves */
  shootingIsCrime?(): boolean;
  /** you fired a gun's shot, a crime for whoever sees or hears it; one that isn't `loud` (isLoudShot) is heard only close by: the witnesses' deed (#34) */
  shotFired?(loud: boolean): void;
  /**
   * you fired a pull of `weapon`'s trigger, of `ammo`, making `noise` at the muzzle (QUIET_SHOT with a suppressor), from (x, y, z)
   * (m) along yaw (from north) and pitch (rad): the others in a multiplayer room see it (lab multiplayer, net/room-shots.ts)
   */
  firedShot?(
    weapon: WeaponId,
    ammo: AmmoId,
    noise: ShotNoise,
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
  ): void;
  /**
   * something you threw where it is a crime went off at (x, z) (m), thrown `thrownAgoS` ago (a grenade): a crime for
   * whoever sees or hears it, as a shot (WitnessLab.blast, #34)
   */
  blastWentOff?(x: number, z: number, thrownAgoS: number): void;
  /**
   * your gun's shot, or a blast of yours, hit `n`, before it knocks them over: they report it when `isCrime` (as the shot
   * was fired), and its knock-down is no crime of its own either way (WitnessLab.victim and shotHit, #34). `isBlast`:
   * a blast hit them (told of by blastWentOff just before), not a gun's shot
   */
  shotPerson?(n: Npc, isCrime: boolean, isBlast: boolean): void;
  /** a shot landed at (x, y, z) (m) on a `kind` of surface: the night heist breaks a street lamp it hit (lab heist, #1722) */
  landed?(x: number, y: number, z: number, kind: HitKind): void;
  /** a shot of yours hit `car`: its crew turns on you (lab crews, #2136) */
  shotCar?(car: RenderedCar): void;
  /**
   * fighting up close (#2185), handed the trigger and the aim while no weapon is out: on Hands they shove and kick,
   * with the shovel in your hands the trigger swings it. Left out, they do nothing there
   */
  readonly melee?: Pick<Melee, 'press'> | null;
  /**
   * a bus shelter's glass (#3057): a shot of yours breaks the first pane on its way this step, and the shelter it broke
   * on stays standing, as does one whose frame a shot meets where a pane is already out. Left out, shots break no glass
   */
  readonly glass?: Pick<Glass, 'shot' | 'brokenPaneAt' | 'paneAt'> | null;
  /** the id of the street furniture that prop i is, null for any other prop: which shelter a shot met (RapierLabState) */
  propPlacementId?(i: number): string | null;
  /** each weapon's picture for the weapon plate and the wheel (render/weapon-icons.ts); left out, they show icons */
  pictures?: Pick<WeaponIcons, 'now' | 'want' | 'missing'>;
}

// a car as something moving on the ground, written into `o`: where it is, its nose (rad) and its velocity (m/s), from its
// speed along its line of travel
const _bike = { x: 0, z: 0, h: 0, vx: 0, vz: 0 },
  _hook = { x: 0, z: 0, h: 0, vx: 0, vz: 0 };
function movingOf(c: RenderedCar, o: typeof _bike) {
  o.x = c.x;
  o.z = c.z;
  o.h = c.h;
  const way = c.mode === CarMode.AI ? c.h : c.vh; // traffic steers by h alone, and leaves vh as it was (cars.ts)
  o.vx = Math.sin(way) * c.v;
  o.vz = -Math.cos(way) * c.v;
  return o;
}

/** The weapons: built once, stepped every frame. */
export class Pickadoll {
  private readonly g: PickadollDeps;
  private readonly shots: FlyingShot[] = [];
  private readonly you = { x: 0, z: 0, baseY: 0, tallM: YOU_TALL_M, radiusM: YOU_RADIUS_M };
  private readonly spareShots: FlyingShot[] = []; // landed, to be fired again
  private othersInAir = 0; // of the shots, other players' toys' and friends' (OTHERS_SHOTS_MAX)
  private readonly friendsRnd = makeRnd(1305); // friends' shots' spread and colours, apart from the game's rolls (fireFriends)
  private readonly dancers: { npc: Npc; leftS: number }[] = [];
  private readonly staggering: { npc: Npc; leftS: number; hopS: number; dx: number; dz: number }[] = []; // hopS: the stumble's time so far by the frame's clock, for a hop as smooth as the screen
  private readonly spikes: Spike[] = [];
  private readonly spikeWorld: { -readonly [K in keyof SpikeWorld]: SpikeWorld[K] };
  private readonly spikeStep = newSpikeStep();
  private readonly push = { dx: 0, dz: -1 };
  private readonly hips = { x: 0, z: 0 }; // where someone lying in a blast lies
  private startedFrames = 0; // frames since Start, up to 2
  private readonly limping: { npc: Npc; leftS: number; speed: number }[] = [];
  private spikeHurtS = 0; // s until a fotangel can hurt you again
  private readonly arc: number[] = [];
  private readonly arcEnd = newHit();
  private isWindingUp = false; // a throw is held back, its arc showing
  private raisedS = 0; // s the arm stays up
  private armPitch = 0; // rad: the arm's pitch, easing after the aim's
  private markS = 0; // s the crosshair's hit ticks stay on
  private flareMarkS = 0; // s until a flare's stream may tick a hit again
  private markedHits = 0; // hits on a person or a car, for the test hook
  private headMarkS = 0; // s the crosshair stays red after a headshot
  // the feel of firing (./sim/gun-feel.ts): the gun's kick (rad), which the arm, the gun and the crosshair show, the
  // view's spring that follows a share of it, the side the last shot's view kick went (-1..1), and a hit's punch (share
  // of the field of view); and what the crosshair last showed of them, so it changes only on a change
  private kickUp = 0;
  private readonly viewKick: ViewKick = { angle: 0, speed: 0 };
  // the barrels and heat of each weapon that spins up and overheats (./sim/gun-heat.ts), by its id: a build fitted at
  // the bench (fitWeapon) is the same gun refitted, so it keeps its gun's heat, which an index past WEAPONS would lose
  private readonly heatById = new Map<WeaponId, GunHeat & { rule: GunHeatRule }>(
    WEAPONS.flatMap(w => {
      const rule = GUN_HEAT[w.id];
      return rule ? [[w.id, { ...newGunHeat(), rule }] as const] : [];
    }),
  );
  private readonly heats = [...this.heatById.values()]; // to cool every frame without asking the map for its values
  private heatOf(weapon: number) {
    return this.heatById.get(gunAt(weapon).id) ?? null;
  }
  private kickSideSign = 0;
  private punch = 0;
  private shownBloom = 1;
  private shownCool = -1;
  private readonly coolRing: HTMLElement; // fills up on the crosshair while a slow weapon gets ready
  private headshots = 0; // for the test hook
  private punctures = 0; // tyres a shot burst, for the test hook
  private readonly hit = newHit();
  private glassPlacement: string | null = null; // the shelter whose pane the shot landing now broke on its way, by id
  private readonly before = newShotBefore(); // a shot as its step began, for one that flies on through a pane's opening
  private readonly lying: LyingBody[] = []; // those on the ground, as the shots meet them (syncLying)
  private readonly lyingPart: SplatBox = { box: null, halfX: 0, halfY: 0, halfZ: 0, topY: 0, isHead: false }; // what a shot paints on one
  private readonly from3: Point3 = { x: 0, y: 0, z: 0 }; // a toy's shot's way this frame, reused
  private readonly to3: Point3 = { x: 0, y: 0, z: 0 };
  private readonly sized: SizedShot = { shotM: 0, splatM: 0, pushNs: 0, damage: 0 }; // what a hit's shot is at its size
  private readonly aimHit = newHit();
  private readonly line = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: -1 };
  private readonly crossLine = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: -1 }; // crossInSight's, with its hit
  private readonly crossHit = newHit();
  private readonly aim = { yaw: 0, pitch: 0 };
  private readonly probe = { x: 0, z: 0 };
  private readonly muzzle = { x: 0, y: 0, z: 0 }; // the gun's arm at your shoulder this frame: a shot from a car leaves here
  // where you (or your car) stood this frame and the last, when the first-person gun was last placed: it is drawn after
  // the shot, so a shot reads it a frame late and moves it on by how far you have gone since (barrelEnd). Your body, not
  // the shoulder: a first shot turns you to the camera, which swings the shoulder round without moving the gun drawn
  // before your eyes, and moving the barrel by that swing sent the first shot or two from above the gun
  private readonly body = { x: 0, y: 0, z: 0 };
  private readonly lastBody = { x: 0, y: 0, z: 0 };
  private readonly barrel = { x: 0, y: 0, z: 0 }; // where a shot on foot leaves: the end of the gun's barrel as drawn (barrelEnd)
  private isBarrelInView = false; // that barrel is the gun drawn before your eyes in first person, as barrelEnd last found
  private readonly barrelHit = newHit(); // what stands between your shoulder and the barrel, if anything
  // Entrahaken: the hook in flight and where it left from, the reel once it caught, and the car it caught on, with
  // where on it (m from its middle; the reel follows the car)
  private hookShot: Shot | null = null;
  private readonly hookFrom = { x: 0, y: 0, z: 0 };
  private reel: Reel | null = null;
  private readonly pulledTo = { x: 0, z: 0 }; // where the reel last put you, to tell when something else moved you
  // where on the car it caught: m ahead of its middle and to its right, which turn with it, and up from the ground
  private reelCar: { car: RenderedCar; ahead: number; right: number; dy: number } | null = null;
  private tow: Tow | null = null; // from the motocross bike, the car the hook caught tows you (where on it: reelCar)
  private readonly towAt = { x: 0, y: 0, z: 0 }; // where the hook holds on the car that tows you
  private readonly towPull = { ax: 0, az: 0 };
  private readonly tie = { x: 0, y: 0, z: 0 }; // where the line is tied at his hands while the reel pulls him
  private carVx = 0; // the speed of the car you fire from, which its shots keep (m/s); 0 on foot
  private carVz = 0;
  private crossY = -1; // where the crosshair was last put
  /**
   * where the crosshair was in the frame last drawn, with the camera the line of sight is read from: on the frame aiming
   * starts or stops the crosshair moves at once, but the camera only follows after the line is read
   */
  private shownCrossY = CROSSHAIR_NDC_Y;
  // a homing shot as it would leave now, flown no further: what it would lock onto is the homing lock's (lockFor)
  private readonly lockShot: Parameters<typeof lockHome>[0] = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, lifeS: 0 };
  private readonly lockNow: LockTarget = { x: 0, y: 0, z: 0, upM: 0, kind: LockKind.BODY, target: null };
  private isLocked = false; // a homing gun in your hands would lock onto lockNow if it fired now
  private readonly flown: Shot = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    ageS: 0,
    weapon: 0,
    bounced: 0,
    lifeS: 0,
    lying: false,
  }; // the throw's arc is this one, flown ahead
  private readonly crosshair: HTMLElement;
  private readonly scope: HTMLElement; // the scope's dark edge and cross, over the view
  private isScoped = false; // looking through the scope: its edge shows and you are hidden
  private readonly world: ShotWorld & {
    cars: RenderedCar[];
    movers: StandingTarget[];
    boards: StandingTarget[];
  };
  private readonly hud: WeaponHud; // the Fire, Aim, weapon and ammo buttons, shown once you have a weapon
  private weapon = START_WEAPON;
  private chosenAmmo = 0; // the ammo picked last, in AMMOS; a weapon that doesn't fire it fires its own (ammo)
  private readonly trigger: Control; // held while the trigger is down
  private readonly wheelHold: Control; // held while the weapon button is, for the wheel
  private readonly aimHold: Control; // held while the right mouse button is
  private pulledS = -1; // s since a pull that hasn't fired yet, -1 for none: a weapon that isn't automatic fires once per pull
  private coolS = 0;
  private burstLeft = 0; // shots still to come in the burst a pull started
  private introS = INTRO_AFTER_S;
  private isIntroShown = false;
  private isSwingToldOf = false; // whether the first swing has said what a knock-down costs
  private aimKept = false; // aiming was switched on with C or the Aim button
  // you start on Hands, the first slot: nothing in your hand, no crosshair, and the trigger and the aim do nothing yet
  // (a shove: #616). Q or the weapon button steps on from Hands through the weapons and back to it, and Shift+Q back the
  // other way (Shift is also run: Q while running steps back). The `holster` command jumps between Hands and the weapon
  // held last (this.weapon); H on foot instead puts away what you hold or takes out what you put away last, the shovel
  // as well as a weapon (main.ts, sim/inventory.ts handsLine), and runs `holster` only before anything was put away.
  // Whether a weapon is out is the inventory's (holstered)
  private heldSeen: string | null = null; // what was in your hands when syncHands last looked
  private ridingSeen = false; // whether you were riding when the HUD was last drawn: melee's buttons show on foot only
  private lent: Loadout | null = null; // what you held before a round at the range lent you the pickadoll, to give back
  private isLoaned = false; // the round gave you the pickadoll, which you didn't own: it goes back with the round
  private lentHeld: string | null = null; // what else was in your hands as the round began (the shovel), back in them after
  private lentLastHeld: string | null = null; // what H would have taken out as the round began, for H to take out after
  private isBorrowing = false; // practising at the range, with a weapon from its table in your hands (borrow)
  private borrowed: WeaponId | null = null; // the one it lent you, which you didn't own: back on the table with the next, or as you leave
  private borrowHeld: string | null = null; // what else was in your hands as practice began (the shovel), back in them after
  private borrowLastHeld: string | null = null; // and what H would have taken out
  private isKitLent = false; // in the arena, with the kit its rack lends (lendKit)
  private readonly kitLent = new Set<string>(); // the items it lent you, which you didn't own: back as it ends
  private kitHeld: string | null = null; // what else was in your hands as the arena began (the shovel), back in them after
  private kitLastHeld: string | null = null; // and what H would have taken out
  private aimK = 0; // 0 the game's camera, 1 over the shoulder
  private aimPitch = 0; // rad above level, while aiming
  private readonly recoil = newRecoil(); // what the kicks have turned the aim by and not yet given back (sim/recoil.ts)
  private readonly recoilTurn: AimTurn = { up: 0, side: 0 };
  private readonly shooter: Shooter; // who fires, for the recoil: a thumb or a mouse, a child's body or a grown-up's
  private recoilLook: RecoilLook = RecoilLook.NONE; // the look the recoil turned last step: another clears what it owes
  private recoilPitchSeen = 0; // where that look was, up and round, as the recoil left it, to tell your own look from it
  private recoilYawSeen = 0;
  private wasAiming = false; // aiming last frame: a new aim starts where you look
  private ready = false;
  private handsHidden = false; // whether the weapon out was hidden for busy hands (#92, #2603)
  private castThrough: PickadollDeps['physics'] = null; // the world this.world.cast asks
  private sittingIn: RenderedCar | null = null; // the car you sit in this frame, which the aim and your blasts pass by
  // your shots fired and hits landed so far, for the test hook (state); another player's toy's aren't counted
  private fired = 0;
  private hits = 0;
  // the wheel: its slots (those of the weapons you own), what you held before, how long Q or the weapon button
  // went down, and where its pointer is
  private readonly wheel: WeaponWheel;
  private allSlots: Loadout[]; // every slot, owned or not; a slot's ammo changes from the wheel's fan
  private slots: Loadout[]; // the ones you own (ownedSlots), the same objects as in allSlots
  private ownsWeapon = false; // you own a weapon, any in the arsenal: kept with what you own, so `update` reads it without a list
  // the weapons there are, as indices in WEAPONS, in the order Q goes through the ones you own: every one, but a
  // character's own weapon only for that character, in place of the one it was made from (PickadollDeps.ownWeapons)
  private readonly arsenal: number[];
  private readonly fitted = new Map<WeaponId, GunBuild>(); // your own builds of a gun (fit), by its id
  private readonly history: LoadoutHistory = { now: DEFAULT_SLOTS[0], last: null };
  private isStepBack = false; // Shift was held as Q went down: a tap steps back
  private scopeTimes: number = gunAt(START_WEAPON).scope; // the scope's magnification now, which the wheel changes
  private wheelDownMs = -1; // performance.now() when Q or the weapon button went down, -1 while neither is held
  private readonly wheelPointer = { x: 0, y: 0 };
  private wheelPointed = -1; // the slot the pointer is on, -1 for none
  private wheelPointedMs = -1; // performance.now() when the pointer came onto that slot: held there, its ammo fans out
  private fanPointed = -1; // the ammo pointed at in the open fan, -1 for none
  private wheelAmmos: Ammo[][] = []; // the ammos each slot can hold, worked out as the wheel opens
  private wheelShown: readonly Loadout[] = []; // the slots the open wheel shows, as they were when it opened
  private isTriggerSpent = false; // the trigger was down while the wheel was open: it fires again only after a fresh pull
  private readonly picturesAwaited = new WeakSet<Promise<string | null>>(); // the weapons' pictures asked for, each shown once it comes

  constructor(g: PickadollDeps) {
    this.g = g;
    this.shooter = {
      touch: g.coarse,
      // read as it is now: lillebror's size eases as he gets on the bike or off it
      get sizeK() {
        return g.bodySizeK;
      },
    };
    const own = g.ownWeapons ?? [],
      swap = (id: WeaponId) => own.find(o => o.replaces === id)?.weapon ?? id;
    this.arsenal = WEAPONS.flatMap((w, i) =>
      (OWN_WEAPONS.has(w.id) ? own.some(o => o.weapon === w.id) : !own.some(o => o.replaces === w.id)) ? [i] : [],
    );
    // each weapon you can have is an item, owned once and never in the hands slot: a weapon is held through these
    // controls instead. A character's own weapons are theirs from the start (Kaparen's Tysta Tora and Entrahaken)
    for (const i of this.arsenal) g.items.register(weaponItem(gunAt(i)));
    for (const o of own) give(g.items, g.inventory, o.weapon);
    this.allSlots = DEFAULT_SLOTS.map(l => (l.weapon ? { ...l, weapon: swap(l.weapon) } : l));
    this.slots = ownedSlots(this.allSlots, w => this.owns(w));
    this.ownsWeapon = this.ownedWeapons.length > 0;
    this.world = {
      groundAt: g.world.groundAt,
      collide: g.world.collide,
      people: g.crowd.npcs,
      cars: [],
      movers: [],
      boards: [],
      opening: hit => this.inOpening(hit, true), // the aim arc flies through a shelter's glass, as the throw will
    };
    this.spikeWorld = {
      cars: g.cars,
      people: g.crowd.npcs,
      walker: null,
      // a car with a flat already, or one a crash spares, leaves the spikes for the next car
      canPuncture: k => g.cars[k].flat === NO_FLAT && !this.spared(g.cars[k]),
    };
    // The controls, through the game's input: the left mouse button or X fires, the right one aims while held, C keeps
    // aiming on, Q changes the weapon (Hands among them), G its ammo, and H on foot puts away what you hold or takes out
    // what you put away last, a weapon or not (main.ts). A press of the trigger is kept a moment (pulledS); on Hands it
    // shoves and the aim kicks, and with the shovel in your hands the trigger swings it
    this.trigger = g.input.addControl({
      codes: [LAB_KEYS.FIRE.code],
      mouseButton: MouseButton.LEFT,
      press: () => {
        if (!this.holstered) this.pulledS = 0;
        else this.swing(MeleeButton.HIT);
      },
    });
    this.aimHold = g.input.addControl({ mouseButton: MouseButton.RIGHT, press: () => this.swing(MeleeButton.KICK) });
    g.input.addControl({ codes: [LAB_KEYS.AIM.code], press: () => this.aimOrKick() });
    g.input.addControl({
      codes: [LAB_KEYS.WEAPON.code],
      press: () => this.holdWheel(!!this.g.input.keys.run),
      release: () => this.letGoWheel(),
    });
    g.input.addControl({ codes: [LAB_KEYS.AMMO.code], press: () => this.runFromInput(LAB_COMMANDS.AMMO) });
    // H is main.ts's: on foot it puts away what you hold or takes out what you last put away (sim/inventory.ts handsLine),
    // calling holsterFromKey only before anything was; in a car it is the horn (Q still puts a weapon away there)
    // a number key takes the slice in its place on the wheel, whatever it holds; the one you already hold stays as it
    // is (Q, and H on foot, put a weapon away), and a key past the last slice does nothing
    for (const [i, key] of SLOT_KEYS.entries())
      g.input.addControl({
        codes: key.codes,
        ignoresRepeats: true, // the menus pick with these keys too: one held as a menu closes takes no slot
        press: () => {
          // not while Q is down either: its tap would step on from the slot at once; nor behind an open screen, which
          // takes 1-9 for itself but not 0, so the tenth slot's key would swap the gun in your hand behind it
          if (
            !this.g.menuOpen &&
            !this.wheel.open &&
            this.wheelDownMs < 0 &&
            i < this.slots.length &&
            heldSlot(this.slots, this.loadout) !== i
          )
            this.runFromInput(LAB_COMMANDS.SLOT, String(i + 1));
        },
      });
    this.crosshair = document.createElement('div');
    this.crosshair.id = 'lab-crosshair';
    this.crosshair.hidden = true;
    this.coolRing = document.createElement('div');
    this.coolRing.className = 'lab-cool';
    this.coolRing.hidden = true;
    this.crosshair.append(this.coolRing);
    this.scope = document.createElement('div');
    this.scope.id = 'lab-scope';
    g.canvas.after(this.scope); // over the view and under the HUD, which stays readable
    this.scope.after(this.crosshair); // over the view too, and under the HUD and the menus, which cover it when open
    if (g.player.mesh.hands) g.fx.giveGun(g.player.mesh.hands[1]);
    g.fx.holsterGun(true);
    this.wheel = new WeaponWheel(g.$('stage'));
    // The weapon button's hold is also a control of the game's input, so that the pause and the console, which let go
    // of every control (Input.releaseKeys), close the wheel too, picking nothing. The pause can keep the finger's
    // pointerup from ever arriving; without this, the wheel would still be held, and open, after Resume. The control
    // listens on a stand-in rather than on the button: on the button it would hear every finger, and a second finger's
    // lift would let go of the hold the first one keeps. The button's handlers press and lift the stand-in only for the
    // finger that holds the wheel
    const buttonHold = new EventTarget();
    this.wheelHold = g.input.addControl({ release: () => this.letGoWheel(false) });
    this.wheelHold.hold(buttonHold);
    this.hud = new WeaponHud(
      {
        pad: g.$('pad'),
        plates: g.$('tr'),
        keys: {
          fire: LAB_KEYS.FIRE.label,
          aim: LAB_KEYS.AIM.label,
          weapon: LAB_KEYS.WEAPON.label,
          ammo: LAB_KEYS.AMMO.label,
        },
        holdTrigger: button => this.trigger.hold(button),
        toggleAim: () => this.aimOrKick(),
        holdWheel: () => {
          this.holdWheel();
          buttonHold.dispatchEvent(new Event('pointerdown'));
        },
        isWheelHeld: () => this.wheelDownMs >= 0,
        pointWheel: (dx, dy, isTouch) => this.pointWheel(dx, dy, isTouch),
        letGoWheel: byPlayer => {
          this.letGoWheel(byPlayer); // first: the control's release then finds nothing held
          buttonHold.dispatchEvent(new Event('pointerup'));
        },
        nextWeapon: () => (this.g.onHandlebar ? this.g.switchOnHandlebar?.() : this.runFromInput(LAB_COMMANDS.WEAPON)), // up on a bass box, its modes
        nextAmmo: () => this.runFromInput(LAB_COMMANDS.AMMO),
        refocus: () => g.canvas.focus(),
      },
      this.weaponName,
      this.weaponLook,
      this.ammoLabel,
    );
    this.drawHud();
    this.wantPictures();
    this.registerCommands(); // last: a command never reaches weapons that failed half-built
  }

  // Q or the weapon button went down: the wheel opens if it stays down (update)
  private holdWheel(isStepBack = false) {
    if (this.g.onHandlebar) {
      this.g.switchOnHandlebar?.();
      return;
    }
    if (this.wheelDownMs < 0) this.isStepBack = isStepBack;
    if (this.wheelDownMs < 0) this.wheelDownMs = performance.now();
  }

  private openWheel() {
    this.wheelPointer.x = this.wheelPointer.y = 0;
    this.wheelPointed = this.fanPointed = -1;
    this.wheelShown = this.slots;
    this.wheelAmmos = this.slots.map(slotAmmos);
    const held = this.loadout;
    this.wheel.show(
      this.slots.map((s, i) => ({ ...wheelView(s, this.slotLook(s)), key: SLOT_KEYS[i]?.label })),
      heldSlot(this.slots, held),
      wheelView(held, HANDS_LOOK), // the middle names it, with no picture
    );
    this.pulledS = -1; // a pull while it opens doesn't fire once it closes
    this.isTriggerSpent = true;
  }

  /** The look with the wheel open: true when it took the mouse or the drag, so the camera doesn't turn. Raw, before
   * the look speed and invert Y, so up on the mouse is always up on the wheel. */
  wheelLook(dx: number, dy: number): boolean {
    if (!this.wheel.open) return false;
    this.pointWheel(dx, dy);
    return true;
  }

  // the look or a drag on the weapon button, while the wheel is open, moves its pointer
  private pointWheel(dx: number, dy: number, isTouch = false) {
    if (!this.wheel.open) return;
    const p = this.wheelPointer,
      fan = this.wheel.fanOpen;
    movePointer(p, dx, dy, fan ? FAN_REACH_PX : WHEEL_REACH_PX);
    const n = this.slots.length,
      far = Math.hypot(p.x, p.y) > FAN_FROM_PX;
    let index = pointedSlot(p.x, p.y, n, WHEEL_DEAD_PX);
    // out in the open fan, the pointer stays on its slot and picks an ammo; on another slot, back on the ring or far
    // out on another side of the wheel, the fan folds away
    const fanIndex =
      fan && far ? pointedFan(p.x, p.y, this.wheelPointed / n, this.wheelAmmos[this.wheelPointed].length) : -1;
    if (fanIndex >= 0) index = this.wheelPointed;
    else if (fan && (far || index !== this.wheelPointed)) this.wheel.closeFan();
    // a finger covers the slice it moves onto: a tick under it says it changed (Android; iOS has no vibrate)
    if (isTouch && (index !== this.wheelPointed || fanIndex !== this.fanPointed) && (index >= 0 || fanIndex >= 0))
      navigator.vibrate?.(WHEEL_TICK_MS);
    if (index !== this.wheelPointed) this.wheelPointedMs = performance.now();
    this.wheelPointed = index;
    this.fanPointed = fanIndex;
    // the dot stays inside the disc: in the fan it waits at the disc's edge
    const k = Math.max(WHEEL_REACH_PX, Math.hypot(p.x, p.y));
    this.wheel.point(index, p.x / k, p.y / k);
    this.wheel.pointFan(fanIndex);
  }

  // the pointer has stayed on a slot long enough: its ammo fans out (update)
  private fanWheel() {
    const i = this.wheelPointed;
    if (!this.wheel.open || this.wheel.fanOpen || i < 0) return;
    if (performance.now() - this.wheelPointedMs < FAN_AFTER_S * 1000) return;
    const ammos = this.wheelAmmos[i];
    if (!ammos.length) return;
    this.wheel.openFan(
      i,
      ammos.map(a => ({ name: a.name, icon: AMMO_ICONS[a.id] })),
      ammos.findIndex(a => a.id === this.slots[i].ammo),
    );
  }

  // Q or the weapon button let go: from the open wheel, the slot pointed at; after a tap, the next weapon. Not when
  // the game let go of it (the pause, the console, the window losing focus, a cancelled touch): that only closes it
  private letGoWheel(byPlayer = true) {
    const downMs = this.wheelDownMs,
      { game, menuOpen, consoleOpen } = this.g,
      picks = byPlayer && !game.paused && !menuOpen && !consoleOpen && document.hasFocus();
    this.wheelDownMs = -1;
    if (downMs < 0) return;
    if (this.wheel.open) {
      const index = this.wheelPointed,
        ammo = this.fanPointed >= 0 ? this.wheelAmmos[index][this.fanPointed] : undefined;
      this.wheel.hide();
      if (picks && index >= 0) this.runFromInput(LAB_COMMANDS.SLOT, String(index + 1) + (ammo ? ' ' + ammo.id : ''));
    } else if (picks) this.runFromInput(LAB_COMMANDS.WEAPON, this.isStepBack ? WEAPON_BACK : undefined);
  }

  // whether the inventory holds `weapon`
  private owns(weapon: WeaponId): boolean {
    return countOf(this.g.inventory, weapon) > 0;
  }

  // the weapons you own, as indices in WEAPONS, in the order Q goes through them: a round at the range lends you the
  // pickadoll as an item, so it is among them for the round
  private get ownedWeapons(): number[] {
    return this.arsenal.filter(i => this.owns(gunAt(i).id));
  }

  /** What you own or hold changed (`give`, the inventory's commands, the bag, a car): the wheel's slots, the weapon out and the HUD follow. */
  ownedChanged() {
    this.slots = ownedSlots(this.allSlots, w => this.owns(w));
    this.ownsWeapon = this.ownedWeapons.length > 0;
    this.syncHands();
    this.drawHud();
    this.wantPictures();
  }

  /** The pictures of the weapons among `items` (a mode's loadout), drawn ahead of a mode lending them, as your own builds. */
  wantPicturesOf(items: readonly string[]) {
    for (const item of items) {
      const index = weaponIn(this.arsenal, item);
      if (index !== undefined) this.lookOf(gunAt(index).id, Hand);
    }
  }

  // the pictures of the weapons you own, drawn ahead of the wheel opening on them
  private wantPictures() {
    for (const i of this.ownedWeapons) this.lookOf(gunAt(i).id, Hand);
  }

  // a weapon as its picture shows it: drawn already, or asked for, and the plate and the wheel shown it once it is.
  // Until then the tile shows `icon`, and a question mark on paper once none is to come (tileLook)
  private lookOf(weapon: WeaponId, icon: LucideIcon): WeaponLook {
    const build = this.buildOf(weapon),
      pictures = this.g.pictures,
      picture = pictures?.now(weapon, build) ?? null;
    if (pictures && picture === null) {
      const coming = pictures.want(weapon, build);
      if (!this.picturesAwaited.has(coming)) {
        this.picturesAwaited.add(coming);
        coming.then(() => this.showPictures()); // a picture, or the placeholder for none
      }
    }
    return tileLook(picture, !!pictures?.missing(weapon, build), tileOf(weapon, build), icon, CircleHelp);
  }

  private slotLook(l: Loadout): WeaponLook {
    return l.weapon === null ? HANDS_LOOK : this.lookOf(l.weapon, slotIcon(l));
  }

  // a picture came in: the plate and the open wheel show it
  private showPictures() {
    this.hud.look = this.weaponLook;
    // the slots it opened with: `slots` changes with what you own, and the pictures would land on their neighbours
    if (this.wheel.open) this.wheel.redraw(this.wheelShown.map(s => this.slotLook(s)));
  }

  /** How far the last shots have kicked the arm up (rad), easing back: the first-person gun kicks with it. */
  get gunKickRad() {
    return this.kickUp;
  }

  /** How far you aim (0..1), eased as the camera goes over the shoulder, at once with less motion: the first-person gun rises with it. */
  get aimShare() {
    return this.aimK;
  }

  /** Whether you look through a scope: its view hides the first-person gun. */
  get scoped() {
    return this.isScoped;
  }

  // whether no weapon is out: the weapon out is the one in your hands, so anything else there (the shovel, nothing) is Hands
  private get holstered(): boolean {
    return this.g.inventory.held !== gunAt(this.weapon).id;
  }

  // follows what is in your hands, however it changed: these controls, or from outside (the `hold` and `stow`
  // commands, the bag, a car, a weapon taken from you). Another weapon there becomes the one held last; none puts the
  // gun away, as holster(true) does
  private syncHands() {
    const held = this.g.inventory.held;
    if (held === this.heldSeen) return;
    this.heldSeen = held;
    const index = weaponIn(this.arsenal, held);
    if (index !== undefined && index !== this.weapon) this.becomeWeapon(index);
    this.g.fx.holsterGun(this.holstered || this.handsHidden);
    this.drawHud();
    if (this.holstered) this.letGoOfWeapon();
  }

  // what is in your hand, as a slot would hold it
  private get loadout(): Loadout {
    return this.holstered ? { weapon: null, ammo: null } : { weapon: gunAt(this.weapon).id, ammo: AMMOS[this.ammo].id };
  }

  /** A round at the range lends you the pickadoll, loaded with gegga, keeping what you held to give back after. */
  lend() {
    if (!this.lent) {
      this.lent = this.loadout;
      this.lentHeld = this.holstered ? this.g.inventory.held : null;
      this.lentLastHeld = this.g.inventory.lastHeld;
      this.isLoaned = give(this.g.items, this.g.inventory, WeaponId.PICKADOLL) > 0;
      if (this.isLoaned) this.g.itemsChanged(WeaponId.PICKADOLL);
    }
    this.pickLoadout({ weapon: WeaponId.PICKADOLL, ammo: AmmoId.GEGGA });
  }

  /** The round is over: what you held before it lent you the pickadoll is back in your hand. */
  giveBack() {
    const l = this.lent;
    if (!l) return;
    this.lent = null;
    this.pickLoadout(l);
    if (this.isLoaned) take(this.g.inventory, WeaponId.PICKADOLL);
    this.isLoaned = false;
    const was = this.lentHeld,
      last = this.lentLastHeld;
    this.lentHeld = null;
    this.lentLastHeld = null;
    this.handBack(was, last);
    this.g.itemsChanged(was ?? WeaponId.PICKADOLL);
  }

  // what was in your hands (`was`, not a weapon) and what H took out (`last`) as a loan began, back as it ends
  private handBack(was: string | null, last: string | null) {
    const { items, inventory } = this.g;
    // on foot it's back in your hands (refused, and left in your pocket, if it went in the meantime); a loan that
    // ended as you got into a car leaves it put away, as getting in does, for H to take out once you're out
    if (was !== null && !this.g.game.ride) hold(items, inventory, was);
    else if (was !== null && countOf(inventory, was) > 0) inventory.lastHeld = was;
    // empty hands as it began: putting the lent weapon away and taking it back wiped what H takes out, so it's back
    else if (inventory.held === null && last !== null && countOf(inventory, last) > 0) inventory.lastHeld = last;
  }

  /** What `weapon` is built of: your own build of it (fit), or its default; none for a weapon not built from parts. */
  buildOf(weapon: WeaponId): GunBuild | undefined {
    return this.fitted.get(weapon) ?? GUN_BUILDS[weapon];
  }

  /**
   * Puts `build` on your `weapon` (the gun bench): from now on it fires with the numbers its parts give and is drawn as
   * them, whether you own it now or are lent it later. False, and nothing changes, for a weapon you can't have or one
   * not built from parts, and for a build whose parts refuse to go together.
   */
  fit(weapon: WeaponId, build: GunBuild): boolean {
    const k = this.arsenal.findIndex(i => gunAt(i).id === weapon),
      index = k < 0 ? null : fitWeapon(weapon, build);
    if (index === null) return false;
    const wasHeld = this.arsenal[k] === this.weapon;
    this.arsenal[k] = index;
    this.fitted.set(weapon, build);
    if (wasHeld) this.becomeWeapon(index);
    this.drawHud();
    return true;
  }

  /** `weapon` as you would hold it: your own build once fitted (fit), else its row; undefined for one you can't have. */
  rowOf(weapon: string): Weapon | undefined {
    const index = weaponIn(this.arsenal, weapon);
    return index === undefined ? undefined : gunAt(index);
  }

  /** Whether the range can lend you `weapon`: one there is, and not another character's own in its place. */
  canBorrow(weapon: string): boolean {
    // every frame, for each of the table's guns: weaponIn is a plain loop
    return weaponIn(this.arsenal, weapon) !== undefined;
  }

  /**
   * Practice at the range: its table lends you `weapon` if you don't own it, putting back the one it lent before, and
   * it is out in your hands. False for a weapon there isn't, or that isn't yours to have (another character's own).
   */
  borrow(weapon: string): boolean {
    const index = weaponIn(this.arsenal, weapon);
    if (index === undefined) return false;
    const { items, inventory } = this.g,
      { id } = gunAt(index);
    if (!this.isBorrowing) {
      this.isBorrowing = true;
      this.borrowHeld = this.holstered ? inventory.held : null;
      this.borrowLastHeld = inventory.lastHeld;
    }
    if (this.borrowed !== id) {
      this.returnBorrowed();
      if (!this.owns(id) && give(items, inventory, id) > 0) this.borrowed = id;
      this.g.itemsChanged(id);
    }
    this.pickWeapon(index);
    return true;
  }

  /** Practice is over: what the table lent goes back, from your hands too, and what you own stays. */
  putBack() {
    if (!this.isBorrowing) return;
    this.isBorrowing = false;
    const was = this.borrowHeld,
      last = this.borrowLastHeld,
      lent = this.borrowed;
    this.returnBorrowed();
    this.borrowHeld = this.borrowLastHeld = null;
    // a round never lends while you practise (the range gives its loan back first), so there's no loan to hand over to
    this.handBack(was, last);
    this.g.itemsChanged(was ?? lent ?? WeaponId.PICKADOLL);
  }

  // the weapon the table lent you goes back to it
  private returnBorrowed() {
    const id = this.borrowed;
    if (!id) return;
    this.borrowed = null;
    take(this.g.inventory, id);
  }

  /**
   * The arena's loan: each of `kit` you don't own (guns, thrown ones, the shovel) is lent you, and what it lent before
   * and isn't in `kit` goes back; what you own stays. `out` is put in your hands, if you have it now, or with none, the
   * first of `kit` when what you held went back. What you held as the first loan began comes back with returnKit. One
   * lent before and used up since (a grenade thrown) is lent again only as `out`, or with `isFresh` (a stage laid anew),
   * so taking or putting back another item doesn't hand it back for free.
   */
  lendKit(kit: readonly string[], out: string | null, isFresh = false) {
    const { items, inventory } = this.g;
    if (!this.isKitLent) {
      this.isKitLent = true;
      this.kitHeld = this.holstered ? inventory.held : null;
      this.kitLastHeld = inventory.lastHeld;
    }
    const wasHolding = inventory.held !== null;
    for (const id of [...this.kitLent]) if (!kit.includes(id)) this.returnLent(id);
    for (const id of kit) {
      if (countOf(inventory, id) > 0 || (this.kitLent.has(id) && !isFresh && id !== out)) continue;
      if (give(items, inventory, id) > 0) this.kitLent.add(id);
    }
    // what you held went back: the first of the rest in your hands instead, so putting one back doesn't leave you empty-handed
    if (out === null && wasHolding && inventory.held === null) out = kit.find(id => countOf(inventory, id) > 0) ?? null;
    if (out !== null && countOf(inventory, out) > 0) {
      const index = this.arsenal.find(i => gunAt(i).id === out); // gunAt: a gun built at the bench is past WEAPONS
      if (index !== undefined) this.pickWeapon(index);
      else hold(items, inventory, out);
    }
    this.g.itemsChanged(out ?? kit[0] ?? WeaponId.PICKADOLL);
  }

  /**
   * Whether the arena's loan has `item` out to you: lent, not your own, and not used up (a grenade thrown). One used up
   * stays in kitLent, so lendKit knows not to hand it back unasked.
   */
  hasOnLoan(item: string): boolean {
    return this.kitLent.has(item) && countOf(this.g.inventory, item) > 0;
  }

  /** Whether `weapon` is out to you on any loan (the range's round, its table, the arena's rack), not your own. */
  isOnLoan(weapon: string): boolean {
    if (countOf(this.g.inventory, weapon) === 0) return false;
    return this.kitLent.has(weapon) || this.borrowed === weapon || (this.isLoaned && weapon === WeaponId.PICKADOLL);
  }

  /**
   * `weapon`, out to you on a loan, is yours to keep from now (one like it picked up where it lay, drops.ts): its loan
   * ends without taking it back, and the rest of the loan goes on as it was.
   */
  keepLoaned(weapon: string) {
    this.kitLent.delete(weapon);
    if (this.borrowed === weapon) this.borrowed = null;
    if (weapon === WeaponId.PICKADOLL) this.isLoaned = false;
  }

  /** The arena is over: what it lent goes back, from your hands too, and what you held as it began is back in them. */
  returnKit() {
    if (!this.isKitLent) return;
    this.isKitLent = false;
    for (const id of [...this.kitLent]) this.returnLent(id);
    const was = this.kitHeld,
      last = this.kitLastHeld;
    this.kitHeld = this.kitLastHeld = null;
    if (!this.holstered) this.holster(true); // a weapon of your own out stays yours, but put away, as before the loan
    this.handBack(was, last);
    this.g.itemsChanged(was ?? WeaponId.PICKADOLL);
  }

  // one item the arena lent goes back
  private returnLent(id: string) {
    this.kitLent.delete(id);
    take(this.g.inventory, id);
  }

  // a slot's weapon and ammo at once: the ammo first, so the HUD and the history see only the loadout you end up with
  private pickLoadout(l: Loadout) {
    if (l.weapon === null) return this.holster(true);
    const ammo = AMMOS.findIndex(a => a.id === l.ammo),
      weapon = weaponIn(this.arsenal, l.weapon); // your own build once one is fitted (fit)
    if (weapon === undefined) return; // not one of yours to have: another character's own stands in its place
    if (ammo >= 0) this.keepAmmoPick(weapon, ammo);
    this.pickWeapon(weapon);
  }

  // a press of the trigger or the aim while no weapon is out, handed to melee when you can move
  private swing(button: MeleeButton) {
    if (!this.canSwing || !this.g.melee?.press(button)) return false;
    this.g.player.emote = null; // as a shot ends one
    if (!this.isSwingToldOf) {
      this.isSwingToldOf = true;
      this.g.toast(
        'Two shoves in a row knock someone over, and so does a kick or the shovel: a knock-down costs a star.',
        5,
      );
    }
    return true;
  }

  // on Hands, on foot, with nothing else taking the press: the wheel open picks from it instead, as it keeps a pull from firing
  private get canSwing() {
    return !!this.g.melee && this.holstered && this.ready && !this.g.game.ride && !this.wheel.open;
  }

  // C and the Aim button: aiming with a weapon out, a kick on Hands; in a car the aim command still says
  // why there's nothing to aim with
  private aimOrKick() {
    if (this.canSwing) this.swing(MeleeButton.KICK);
    else this.runFromInput(LAB_COMMANDS.AIM);
  }

  private drawHud() {
    // nothing to take out, no weapon plates; Fire and Aim on Hands shove and kick, so those two show,
    // on foot only: a swing never runs while you ride. None of them show while your hands are busy (#92, #2603)
    this.ridingSeen = !!this.g.game.ride;
    const isShown = this.ownsWeapon && !this.handsHidden,
      hasMelee = !!this.g.melee && !this.ridingSeen && !this.handsHidden;
    // a finger still on Fire or the weapon button as it goes never lets go there, so it is let go here
    if (!isShown && !hasMelee && (this.hud.isShown || this.hud.isMeleeShown)) this.trigger.dropAll();
    if (!isShown && this.hud.isShown) this.wheelHold.dropAll();
    this.hud.showFor(isShown, hasMelee);
    const held = this.g.inventory.held;
    this.hud.handsLabel = hasMelee && this.holstered ? handsLabel(held) : null;
    this.hud.weapon = this.weaponName;
    this.hud.look = this.weaponLook;
    this.hud.ammo = this.ammoLabel;
    const { id } = gunAt(this.weapon),
      [lengthM, thickM] = GUN_BOX_M[id];
    this.g.fx.sizeGun(lengthM, thickM);
    this.g.fx.lookGun(this.g.gunLook?.(this.holstered || this.handsHidden ? null : id, this.buildOf(id)) ?? null); // none in first person while you swim (#92)
    changeTo(this.history, this.loadout); // every change of weapon or ammo passes here
  }

  // Fire on the touch pad for an RC toy's guns, or a bass box you man (lab crews); a finger still on it as it goes never
  // lets go there, so it is let go here
  private showToyFire() {
    const toyGuns = !!this.g.toyGunsInHand || !!this.g.onHandlebar;
    if (toyGuns === this.hud.isFireShown) return;
    if (!toyGuns && !this.hud.isShown && !this.hud.isMeleeShown) this.trigger.dropAll();
    this.hud.showFireFor(toyGuns);
  }

  // C and the Aim button switch aiming on until they switch it off
  private keepAim(on: boolean) {
    this.aimKept = on;
    this.hud.isAimKept = on;
  }

  private pickWeapon(index: number) {
    this.becomeWeapon(index);
    this.holster(false); // changing the weapon takes it out
    this.drawHud();
  }

  // the weapon held last is now `index`, out or not
  private becomeWeapon(index: number) {
    this.weapon = index;
    this.scopeTimes = gunAt(index).scope;
    this.burstLeft = 0; // a burst stops with its weapon
    this.coolS = Math.min(this.coolS, gunAt(index).coolS); // the wait left, at most the new weapon's own
  }

  // what the weapon button and the console call what is in your hand
  private get ammoLabel(): AmmoLabel {
    const ammo = AMMOS[this.ammo];
    return { name: ammo.name, icon: AMMO_ICONS[ammo.id] };
  }

  private nameOf(weapon: WeaponId) {
    return WEAPONS.find(w => w.id === weapon)?.name ?? weapon;
  }

  private get weaponName() {
    return this.holstered ? HANDS_NAME : gunAt(this.weapon).name;
  }

  // the picture beside the weapon plate's name
  private get weaponLook(): WeaponLook {
    return this.holstered ? HANDS_LOOK : this.lookOf(gunAt(this.weapon).id, AMMO_ICONS[AMMOS[this.ammo].id]);
  }

  // to Hands, which also stops aiming and a throw held back, or back to the weapon held last, in your hands in place of
  // whatever was there
  private holster(away: boolean) {
    const { items, inventory } = this.g;
    if (!away && this.onHorse) return; // both hands on the reins: the weapon stays put away
    if (!away) hold(items, inventory, gunAt(this.weapon).id);
    else if (inventory.held !== null) stow(inventory); // Hands is empty hands, the shovel's as well as a weapon's
    this.syncHands();
    this.drawHud();
    if (away) this.letGoOfWeapon();
  }

  // on a horse (lab horses), not in a car, where a gun stays in your hands
  private get onHorse() {
    const { game } = this.g;
    return !!game.ride && !game.inCar;
  }

  // the weapon is away: aiming stops, and so does a throw held back
  private letGoOfWeapon() {
    this.keepAim(false);
    this.isWindingUp = false;
    this.pulledS = -1;
    this.raisedS = 0; // the arm a last shot raised goes down with it
  }

  private pickAmmo(index: number) {
    this.keepAmmoPick(this.weapon, index);
    this.drawHud();
  }

  // an ammo only its own weapon fires is never kept as the pick: the next weapon goes back to the ammo picked before.
  // Nor is one on a weapon that fires only one ammo (Entrahaken), where there is nothing to choose: a slot that holds it
  // leaves the pick made on another weapon as it was
  private keepAmmoPick(weapon: number, ammo: number) {
    const choosing = AMMOS.filter(a => accepts(gunAt(weapon), a.id)).length > 1;
    if (AMMOS[ammo].anyWeapon && choosing) this.chosenAmmo = ammo;
  }

  // the ammo the weapon in your hand fires: the one picked last, if it fires that
  private get ammo() {
    return ammoFor(gunAt(this.weapon), this.chosenAmmo);
  }

  // weapon, ammo and aim: with no word each goes on to the next, which is what Q, G, C and the buttons run. Firing and
  // holding the aim are not commands: they are held, as throttle and steer are
  private registerCommands() {
    const { commands } = this.g;
    commands.register(
      LAB_COMMANDS.WEAPON,
      command({
        help: 'change to the next weapon, Hands among them, the one before, or the one you name',
        details: 'Only a weapon you own: give in the dev console gives one.',
        examples: ['weapon', 'weapon ' + WEAPON_BACK, 'weapon ' + WeaponId.HAGELBOSSA, 'weapon ' + HANDS], // one everyone holds
        access: 'player', // Q runs it
        // every weapon there is, owned or not, so naming one you don't own says so rather than calling it unknown
        args: [optional(choice('weapon', [HANDS, WEAPON_BACK, ...this.arsenal.map(i => gunAt(i).id)]))],
        run: ({ weapon }) => {
          if (weapon !== HANDS && this.onHorse) return refuse(REFUSED.RIDING, 'Not while you ride.');
          if (weapon === HANDS) this.holster(true);
          else if (weapon !== undefined && weapon !== WEAPON_BACK) {
            const index = weaponIn(this.arsenal, weapon) ?? WEAPONS.findIndex(w => w.id === weapon); // your build, once fitted
            if (!this.owns(weapon)) return refuse(REFUSED.NOT_OWNED, "You don't have " + gunAt(index).name + '.');
            this.pickWeapon(index);
          } else {
            // the next or the one before in the cycle, Hands among them; with nothing to hold, there is nothing to step to
            const held = this.ownedWeapons,
              next = stepWeapon(held, this.weapon, this.holstered, weapon === WEAPON_BACK);
            if (next === null && !held.length && this.holstered)
              return refuse(REFUSED.NO_WEAPONS, 'No weapons to take out.');
            if (next === null) this.holster(true);
            else this.pickWeapon(next);
          }
          return 'Weapon: ' + this.weaponName + '.';
        },
      }),
    );
    commands.register(
      LAB_COMMANDS.AMMO,
      command({
        help: "change the weapon's ammo to the next it fires, or to the one you name",
        examples: ['ammo', 'ammo dans'],
        access: 'player',
        args: [
          optional(
            choice(
              'ammo',
              AMMOS.map(a => a.id),
            ),
          ),
        ],
        run: ({ ammo }) => {
          const weapon = gunAt(this.weapon);
          if (ammo !== undefined && !accepts(weapon, ammo))
            throw new UsageError(
              weapon.name +
                ' fires ' +
                AMMOS.filter(a => accepts(weapon, a.id))
                  .map(a => a.name)
                  .join(', ') +
                ', not that.',
            );
          this.pickAmmo(ammo === undefined ? nextAmmo(weapon, this.ammo) : AMMOS.findIndex(a => a.id === ammo));
          return 'Ammo: ' + AMMOS[this.ammo].name + '.';
        },
      }),
    );
    commands.register(
      LAB_COMMANDS.AIM,
      command({
        help: 'keep aiming over the shoulder, or stop: switches when you say neither',
        examples: ['aim', 'aim off'],
        access: 'player',
        args: [optional(toggle('kept'))],
        run: ({ kept }) => {
          if (this.holstered && kept !== false) return 'Nothing to aim with: Q takes a weapon out.';
          this.keepAim(kept ?? !this.aimKept);
          return this.aimKept ? 'Aiming.' : 'Not aiming.';
        },
      }),
    );
    commands.register(
      LAB_COMMANDS.SLOT,
      command({
        help: 'take a wheel slot, loading it with an ammo first; last: what you held before',
        examples: ['slot 2', 'slot 2 pang', 'slot ' + SLOT_LAST],
        access: 'player',
        args: [
          choice('slot', () => [...this.slots.map((_s, i) => String(i + 1)), SLOT_LAST]), // grows with each weapon given
          optional(
            choice(
              'ammo',
              AMMOS.map(a => a.id),
            ),
          ),
        ],
        run: ({ slot, ammo }) => {
          const asked = slot === SLOT_LAST ? this.history.last : this.slots[Number(slot) - 1];
          if (asked && asked.weapon !== null && this.onHorse) return refuse(REFUSED.RIDING, 'Not while you ride.');
          if (ammo !== undefined) {
            const i = Number(slot) - 1,
              ammos = slot === SLOT_LAST ? null : slotAmmos(this.slots[i]);
            if (!ammos) throw new UsageError('Only a numbered slot takes an ammo.');
            if (!ammos.some(a => a.id === ammo))
              throw new UsageError(
                ammos.length
                  ? 'That slot takes ' + ammos.map(a => a.name).join(', ') + ', not that.'
                  : "That slot's ammo can't be changed.",
              );
            this.allSlots = withAmmo(this.allSlots, this.allSlots.indexOf(this.slots[i]), ammo);
            this.slots = ownedSlots(this.allSlots, w => this.owns(w));
          }
          const l = slot === SLOT_LAST ? this.history.last : this.slots[Number(slot) - 1];
          if (!l) throw new UsageError('Nothing held before this yet.');
          // what a round lent you is back with the range once it is over
          if (l.weapon !== null && !this.owns(l.weapon))
            return refuse(REFUSED.NOT_OWNED, "You don't have " + this.nameOf(l.weapon) + ' any more.');
          this.pickLoadout(l);
          return 'Weapon: ' + this.weaponName + (this.holstered ? '' : ', ammo: ' + AMMOS[this.ammo].name) + '.';
        },
      }),
    );
    commands.register(
      LAB_COMMANDS.HOLSTER,
      command({
        help: 'go to Hands, or back to your last weapon with off; switches with neither',
        examples: ['holster', 'holster off'],
        access: 'player',
        args: [optional(toggle('away'))],
        run: ({ away }) => {
          const putAway = away ?? !this.holstered;
          if (!putAway && this.onHorse) return refuse(REFUSED.RIDING, 'Not while you ride.');
          // the weapon held last may be one a round lent you and took back, or none yet (the pickadoll you start
          // pointed at): then the first weapon you may hold comes out instead
          if (!putAway && this.holstered) {
            const out = weaponToTakeOut(this.ownedWeapons, this.weapon);
            if (out === undefined) return refuse(REFUSED.NO_WEAPONS, 'No weapons to take out.');
            this.pickWeapon(out);
          } else this.holster(putAway);
          return 'Weapon: ' + this.weaponName + '.';
        },
      }),
    );
  }

  // a key or a button runs its command through the registry, as a typed line does, so the hooks see it too. The line
  // that comes back is for the console: here the HUD shows what changed
  /** H on foot (main.ts) before anything was put away: the first weapon you may hold comes out, as the `holster` command. */
  holsterFromKey() {
    this.runFromInput(LAB_COMMANDS.HOLSTER);
  }

  private runFromInput(command: LabCommand, word?: string) {
    this.g.commands.run(word ? command + ' ' + word : command, 'input');
  }

  /** What the test hook shows. */
  get state() {
    return {
      fired: this.fired,
      hits: this.hits,
      markedHits: this.markedHits,
      headshots: this.headshots,
      punctures: this.punctures,
      splats: this.g.fx.splatted,
      weapon: this.holstered ? HANDS : gunAt(this.weapon).id,
      ammo: AMMOS[this.ammo].id,
      aiming: this.aimK > 0.5,
      scoped: this.isScoped,
      holstered: this.holstered,
      owned: this.ownedWeapons.map(i => gunAt(i).id), // the weapons you own, by id
      wheel: this.wheel.open,
      spikes: this.spikes.length,
      limping: this.limping.length,
      throughPhysics: !!this.world.cast, // Rapier's ray casts find the hits
      reeling: !!this.reel, // Entrahaken's line is reeling you in
      towing: !!this.tow, // or a car it caught is towing your bike
    };
  }

  /** Every frame, after the crowd has moved: fires, moves the shots, lands the hits and draws them. */
  update(dt: number) {
    this.syncHands(); // what is in your hands may have changed from outside since the last step
    if (!!this.g.game.ride !== this.ridingSeen) this.drawHud(); // getting in or out may change nothing you hold
    const { game, view, player, fx, coarse } = this.g,
      weapon = gunAt(this.weapon),
      car = game.inCar ? (game.pcar as RenderedCar | null) : null,
      from: Point = car ?? player;
    // after the start line has had its time, and once you own a weapon or the range lends you one: with none, there is
    // nothing to say yet; and not over a screen (the gun bench lends one), where a click doesn't fire: after it closes
    if (game.started && this.introS > 0) this.introS -= dt;
    if (this.introS <= 0 && !this.isIntroShown && this.ownsWeapon && !this.g.menuOpen) {
      this.isIntroShown = true;
      this.g.toast(
        coarse
          ? 'Weapons: tap Hands at the top to take one out, or hold it for the wheel; Fire fires, Aim aims, tap the ammo to change it.'
          : `Weapons: Q takes one out, Shift+Q steps back, hold Q for the wheel${game.ride ? '' : ', H puts away what you hold and takes it out again'}; click or X fires, right button or C aims, G changes the ammo.`,
        6,
      );
    }
    this.showToyFire();
    this.coolS -= dt;
    this.reelIn(dt, car);
    // every car can be hit; a shot passes through the one it left (world.passCar), and the aim through yours
    const cars = this.world.cars;
    cars.length = 0;
    for (const c of this.g.cars) cars.push(c);
    this.sittingIn = car;
    this.world.passCar = car;
    const { physics } = this.g;
    if (physics) {
      physics.moversNow(this.world.movers);
      physics.boardsNow(this.world.boards);
    } else this.world.movers.length = this.world.boards.length = 0;
    if (physics !== this.castThrough) {
      this.castThrough = physics;
      this.world.cast = physics ? physicsCast(physics, this.world) : undefined;
    }

    // The line of sight is read from the camera as the last frame left it. On the first frame after Start that is
    // still the intro's, circling far off, so the weapons wait one frame
    this.startedFrames = game.started ? Math.min(2, this.startedFrames + 1) : 0;
    const ready =
      this.startedFrames > 1 &&
      !this.g.menuOpen &&
      !this.g.inside &&
      game.titleCardT <= 0 &&
      !this.g.steeringToy &&
      !this.g.handsBusy &&
      !this.g.onHandlebar &&
      !this.g.knockedDown;
    this.ready = ready;
    if (!!this.g.handsBusy !== this.handsHidden) {
      this.handsHidden = !this.handsHidden;
      this.g.fx.holsterGun(this.holstered || this.handsHidden); // out of sight while your hands are busy, and back after
      this.drawHud(); // and the first-person gun with it
    }
    if (
      this.wheelDownMs >= 0 &&
      !this.wheel.open &&
      ready &&
      this.slots.length > 1 && // Hands alone: no wheel to pick from
      performance.now() - this.wheelDownMs >= WHEEL_HOLD_S * 1000
    )
      this.openWheel();
    this.fanWheel();
    if (this.wheelDownMs >= 0 && !ready) {
      // a menu or a building took over: nothing is picked, and the wheel doesn't open once it is over
      if (this.wheel.open) this.wheel.hide();
      this.wheelDownMs = -1;
    }
    const armed = ready && !this.holstered && !this.wheel.open, // the weapon is out and can be used
      aiming = this.aiming;
    // a pull made while the wheel is open, still held as it closes, doesn't fire: only a fresh one does; nor does one
    // held from a bass box's handlebar (lab crews) as you climb down
    if (this.wheel.open || this.g.onHandlebar) this.isTriggerSpent = true;
    else if (!this.trigger.held) this.isTriggerSpent = false;
    const pulling = this.trigger.held && !this.isTriggerSpent;
    // going over to the shoulder: the crosshair moves to the middle of the screen with the camera
    const fp = this.g.firstPerson;
    // in first person a new aim starts at the view's tilt even while the last one eases out: you looked on from it since
    if (aiming && !this.wasAiming && fp.on) this.aimPitch = fp.pitch;
    else if (aiming && this.aimK === 0)
      this.aimPitch = clamp(Math.asin(this.line.dy), -LOOK_PITCH_MAX_RAD, LOOK_PITCH_MAX_RAD); // keep looking where you looked
    this.wasAiming = aiming;
    this.aimK = this.g.calmMotion.matches
      ? aiming
        ? 1
        : 0
      : clamp(this.aimK + (aiming ? 1 : -1) * AIM_IN_PER_S * dt, 0, 1);
    const crossY = this.g.firstPerson.on ? 0 : CROSSHAIR_NDC_Y * (1 - this.aimK);
    if (crossY !== this.crossY) {
      this.crossY = crossY;
      this.crosshair.style.top = 50 - crossY * 50 + '%';
    }
    if (aiming && fp?.on) fp.pitch = this.aimPitch; // first person goes on from where the aim looked
    if (aiming && !this.g.onHandlebar) {
      // you face where you aim, and walk sideways; on a bass box you face the way it is turned (crews-lab.ts)
      player.h = view.camYaw;
      player.mesh.rotation.y = -player.h;
    }
    // what is under the crosshair: the line of sight from the camera, looked along from where it passes you
    // The muzzle: on foot at your right shoulder, where the gun's arm hangs (person-body.ts), whether you aim or fire
    // from the hip, since you face the way you fire either way; in a car at your right side while you aim. Up with you
    // in a jump. The aim is worked out from it, not from your middle, or a shot would pass beside what is under the
    // crosshair, and leave from the middle of you instead of from the gun
    // Sideways from the way the body faces: the camera's when you are about to face it (aiming, the arm up, a pull of a
    // gun), else the way you last walked, so a throw's wind-up and a hook's rope start at the drawn right hand
    const sizeK = this.g.bodySizeK,
      side = car ? this.aimK * AIM_MUZZLE_SIDE_M : GUN_SHOULDER_SIDE_M * sizeK,
      facesCam = car || aiming || this.raisedS > 0 || (pulling && !gunAt(this.weapon).thrown),
      sideYaw = facesCam ? view.camYaw : player.h,
      muzzle = this.muzzle;
    const { body, lastBody } = this,
      groundY = this.g.world.groundAt(from.x, from.z);
    lastBody.x = body.x;
    lastBody.y = body.y;
    lastBody.z = body.z;
    body.x = from.x;
    body.y = groundY + (car ? 0 : Math.max(0, player.y));
    body.z = from.z;
    muzzle.x = from.x + Math.cos(sideYaw) * side;
    muzzle.z = from.z + Math.sin(sideYaw) * side;
    // crouched, the gun comes down with you, as far as your size takes your body down (loop.ts)
    muzzle.y =
      body.y + (car ? muzzleAboveFeetM(1) : muzzleAboveFeetM(sizeK) - (player.crouched ? CROUCH_DROP_M * sizeK : 0));
    this.syncLying(); // who lies on the ground, where, for the line of sight and the shots this frame
    // the line of sight through the crosshair as last drawn, with the camera it was drawn with: what you clicked on
    const line = fx.sightLine(this.shownCrossY, this.line),
      pastM = Math.hypot(muzzle.x - line.x, muzzle.y - line.y, muzzle.z - line.z),
      seen =
        armed &&
        sight(
          line.x,
          line.y,
          line.z,
          line.dx,
          line.dy,
          line.dz,
          pastM,
          pastM + (this.isScoped ? SCOPE_SIGHT_M : SIGHT_M),
          this.world,
          this.aimHit,
        );
    this.shownCrossY = crossY;
    let tx = this.aimHit.x,
      ty = this.aimHit.y,
      tz = this.aimHit.z,
      onTarget = seen && isAimTarget(this.aimHit, this.world.lying); // not on someone lying: the assist looks past them
    // not through a scope: its view is far narrower than the cone, and the shot would go to someone you can't see
    // not on a bass box either (lab crews): its paint goes along its turret, never to the assist's target
    if (coarse && !onTarget && !this.isScoped && !this.g.onHandlebar) {
      const t = assistTarget(
        from.x,
        from.z,
        view.camYaw,
        this.world,
        car ? ASSIST_CONE_CAR_RAD : ASSIST_CONE_RAD,
        ASSIST_RANGE_M,
      );
      if (t) {
        tx = t.x;
        tz = t.z;
        ty = this.g.world.groundAt(tx, tz) + TARGET_UP_M;
        onTarget = true;
      }
    }
    // a shot from a moving car keeps the car's speed, and the aim allows for it, so it still lands under the crosshair
    this.carVx = car ? Math.sin(car.vh) * car.v : 0;
    this.carVz = car ? -Math.cos(car.vh) * car.v : 0;
    // on foot a shot leaves from the gun's barrel (fire), so it is aimed from there, or it would fly parallel to the
    // shoulder's line and land the barrel's height above the crosshair. A throw leaves from the shoulder, as its arc shows
    // (fire measures the barrel the same way, along the camera, so the shot leaves where it was aimed from); holstered,
    // there is no barrel to cast to
    const origin = car || weapon.thrown || !armed ? muzzle : this.barrelEnd(view.camYaw);
    aimAtMoving(weapon.speedMs, origin.x, origin.y, origin.z, tx, ty, tz, this.carVx, this.carVz, this.aim);
    // nothing under the crosshair (the sky, or past a lamp post): the shot goes along the line of sight itself, with no
    // allowance for its drop. Aiming at the line's far end, 160 m out, made a slow weapon lob at the sky, so the arm
    // swung up whenever the crosshair left a post or a wall
    if (!seen && !onTarget) {
      // from a moving car the shot keeps the car's speed, so it leaves along w = k·line − car, with |w| the weapon's
      // speed: w plus the car's speed then points along the line. On foot the car's speed is 0 and w is the line
      const v = weapon.speedMs,
        along = line.dx * this.carVx + line.dz * this.carVz,
        room = along * along - (this.carVx * this.carVx + this.carVz * this.carVz) + v * v,
        k = room > 0 ? along + Math.sqrt(room) : v, // the car outruns the shot sideways: as on foot
        wx = k * line.dx - (room > 0 ? this.carVx : 0),
        wy = k * line.dy,
        wz = k * line.dz - (room > 0 ? this.carVz : 0);
      this.aim.yaw = Math.atan2(wx, -wz);
      this.aim.pitch = Math.asin(clamp(wy / Math.hypot(wx, wy, wz), -1, 1));
    }
    const { yaw, pitch } = this.aim;
    // what a homing gun's shot would lock onto if it fired now, from where it would leave: its brackets show it
    const homing = armed && !weapon.thrown ? homingOf(this.weapon) : undefined;
    if (homing) {
      const probe = this.lockShot;
      aimShot(weapon, yaw, pitch, 0, 0, probe);
      probe.x = origin.x;
      probe.y = origin.y;
      probe.z = origin.z;
      probe.vx += this.carVx;
      probe.vz += this.carVz;
    }
    this.isLocked = !!homing && this.lockFor(this.lockShot, homing, this.lockNow, car);
    this.crosshair.hidden = !armed && !(this.g.onHandlebar && aiming); // on a bass box, where its paint goes
    this.crosshair.classList.toggle('on', onTarget);
    this.markS -= dt;
    this.crosshair.classList.toggle('hit', this.markS > 0);
    this.headMarkS -= dt;
    this.crosshair.classList.toggle('head', this.headMarkS > 0);
    this.feel(dt, weapon, armed);
    // a click a moment before the weapon is ready still fires; an older one is dropped, so clicks never queue up
    if (this.pulledS >= 0) this.pulledS += dt;
    if (!armed || this.pulledS > PULL_KEEP_S + dt) this.pulledS = -1;
    // a throwable is held back while the trigger is down, with its arc showing, and thrown when you let go
    let thrown = false;
    if (weapon.thrown && armed && pulling && this.coolS <= 0) this.isWindingUp = true;
    else if (this.isWindingUp) {
      thrown = weapon.thrown && armed && !this.trigger.held;
      this.isWindingUp = false;
    }
    if (this.isWindingUp) {
      const flown = Object.assign(this.flown, muzzle);
      aimShot(weapon, yaw, pitch, 0, 0, flown);
      flown.vx += this.carVx;
      flown.vz += this.carVz;
      flown.ageS = flown.lifeS = flown.bounced = 0;
      flown.lying = false;
      flown.weapon = this.weapon;
      fx.drawArc(
        this.arc,
        flightPath(flown, this.world, ARC_STEP_S, ARC_POINTS, this.arc, this.arcEnd),
        weapon.blastM || ARC_RING_M,
      );
    } else fx.drawArc(this.arc, 0, 0);
    if (!armed) this.burstLeft = 0;
    // the one in hand spins while its trigger is held; every one cools, so changing weapons doesn't cool one faster
    const heat = this.heatOf(this.weapon);
    for (const h of this.heats) stepGunHeat(h, h.rule, h === heat && armed && pulling, dt);
    this.g.sounds.gun(
      armed ? (heat ?? null) : null,
      armed && pulling,
      this.muzzle.x,
      this.muzzle.y,
      this.muzzle.z,
      game.paused,
    );
    if (
      armed &&
      this.coolS <= 0 &&
      !heat?.overheated &&
      (this.burstLeft > 0 || (weapon.thrown ? thrown : weapon.auto ? pulling : this.pulledS >= 0))
    ) {
      this.pulledS = -1;
      // a pull fires the weapon's burst, BURST_GAP_S apart, and the weapon waits its coolS after the last of it
      this.burstLeft = this.burstLeft > 0 ? this.burstLeft - 1 : weapon.burst - 1;
      // what this frame overshot comes off the next wait
      this.coolS =
        Math.max(this.coolS, -dt) +
        (this.burstLeft > 0 ? BURST_GAP_S : heat ? spunWaitS(weapon.coolS, heat) : weapon.coolS);
      if (heat) heatShot(weapon.coolS, heat.rule, heat);
      this.raisedS = RAISED_S;
      this.fire(car, yaw, pitch);
    }
    // the stance, drawn over the walk's arm swing or an emote's pose: the right arm along the aim, or back for a throw.
    // The gun's arm stays out of an emote (#296): its sideways swing and shortened reach would turn or shrink the gun.
    // Aiming, firing or a throw ends the emote, as E does, since its lean would tip the aim off the crosshair
    this.raisedS -= dt;
    const arms = player.mesh.arms,
      raised = aiming || this.raisedS > 0 || (pulling && !weapon.thrown);
    // the shot goes at the aim's own pitch; only the arm eases, and it starts from the aim when it comes up
    this.armPitch = raised ? this.armPitch + (pitch - this.armPitch) * (1 - Math.exp(-ARM_EASE_PER_S * dt)) : pitch;
    if (arms && !car && armed) {
      const stance = this.isWindingUp
        ? WIND_UP_RAD
        : raised
          ? Math.PI / 2 + this.armPitch + this.kickUp * GUN_FEEL.ARM_KICK_K
          : null;
      if (stance !== null) {
        player.emote = null;
        // against the body's lean as drawn (a crouch hunches it forward), so the arm keeps to the aim
        const level = stance - player.mesh.rotation.x;
        arms[1].rotation.set(level, 0, 0);
        if (raised && 'twoHanded' in weapon) arms[0].rotation.set(level - SUPPORT_LOW_RAD, 0, SUPPORT_IN_RAD);
      } else arms[1].rotation.z = 0;
      arms[1].scale.y = 1;
    }
    // while the arm is up you keep facing the aim, as aiming does: walking then moves you sideways or back. Otherwise
    // the walk turned you to the way you walk between shots and each shot turned you back, a flicker with a quick weapon
    if (!car && armed && raised && !aiming && !weapon.thrown) {
      player.h = yaw;
      player.mesh.rotation.y = -yaw;
    }

    this.flareMarkS -= dt;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i],
        { x, y, z } = s; // where it was when the frame began
      this.world.passCar = s.from;
      this.world.you = !s.isMine && s.hurtsYouHp && !this.g.game.ride ? this.youBody() : null;
      keepShotBefore(s, this.before);
      let step = stepShot(s, dt, this.world, this.hit);
      this.world.you = null; // for this shot alone: a throw's aim arc steps through the same world
      // your shot through a shelter's glass breaks the pane, along its way this step to where it is or what it hit
      if (s.isMine && step !== ShotStep.GONE && this.g.glass) {
        const to = step === ShotStep.HIT ? this.hit : s;
        this.glassPlacement = this.g.glass.shot(x, y, z, to.x, to.y, to.z, firesShot(gunAt(s.weapon))); // a throw's or the hook's glass is vandalism
      } else this.glassPlacement = null;
      // where a shelter's pane is out, broken before or on this step's way, its frame's solid doesn't stop the shot
      if (step === ShotStep.HIT && this.inOpening(this.hit, false)) {
        flyOnThrough(s, this.before, this.hit);
        step = ShotStep.FLYING;
      }
      // an RC toy's missile's motor, heard while it burns; a bounce cuts it for good, as the motor tumbles
      if (s.burnS !== undefined && !s.isShard)
        this.g.sounds.missile(s, step === ShotStep.FLYING && s.lifeS <= s.burnS && !s.bounced);
      // a homing pea leaves a short trail along the way it flew, so its curve shows: to where it hit, on a hit. None
      // in its first metre, which in first person is before your eyes, where solid balls would block the view
      if (
        step !== ShotStep.GONE &&
        (s.homing || shotsHome(s.weapon)) &&
        s.lifeS * Math.hypot(s.vx, s.vy, s.vz) > TRAIL_FROM_M
      ) {
        const to = step === ShotStep.HIT ? this.hit : s,
          litM = s.reLitM ?? 0;
        fx.trail(x, y, z, to.x, to.y, to.z, this.radiusOf(s), this.flightColourOf(s), litM > 0);
        if (litM > 0) s.reLitM = Math.max(0, litM - Math.hypot(to.x - x, to.y - y, to.z - z));
      }
      // your RC plane's shot, through another player's plane on its way: it is taken there, and lands nowhere else
      if (s.hitsPlanes && s.isMine && step !== ShotStep.GONE && this.toyShotHit(s, x, y, z, step === ShotStep.HIT)) {
        if (s.burnS !== undefined) this.g.sounds.missile(s, false); // its motor goes with it
        s.homing = s.burnS = s.flare = s.reLitM = undefined; // a missile's or its shard's: the next to fire it has its own look
        s.isShard = false;
        this.spareShots.push(s);
        this.shots[i] = this.shots[this.shots.length - 1];
        this.shots.pop();
        continue;
      }
      // Entrahaken's hook: it flies until it catches or runs out of line, and catching starts the reel. No splat
      if ('hook' in gunAt(s.weapon)) {
        // only the latest hook flies on and catches: a new one, or a let-go line, lets an older one fall away
        const from = this.hookFrom,
          isLatest = this.hookShot === s;
        if (
          isLatest &&
          step === ShotStep.FLYING &&
          Math.hypot(s.x - from.x, s.y - from.y, s.z - from.z) <= HOOK_REACH_M
        )
          continue;
        if (isLatest && step === ShotStep.HIT) this.catchHook(this.hit, car);
        if (isLatest) this.hookShot = null;
      } else if (step === ShotStep.FLYING) {
        // without room for every smaller one it flies on whole: each carries only its share, so fewer would hit for less.
        // It is still in the pool while they go in
        // others' shots keep to their share of the air (OTHERS_SHOTS_MAX), a friend's too, so theirs never crowd out yours
        const into = gunAt(s.weapon).scatterInto;
        if (
          !shouldScatter(s, this.world, dt) ||
          !hasRoomFor(this.shots.length + into - 1, this.othersInAir + (s.isMine ? 0 : into - 1), s.isMine, SHOTS_MAX)
        )
          continue;
        this.scatter(s); // it splits where it is, into smaller ones that rain on; it is gone itself
      } else if (step === ShotStep.HIT) {
        const hit = this.hit;
        this.land(s, hit);
        // the pea locked onto a new target off this bounce: a glint over its ting, and its new line drawn bright, so it
        // reads as the same pea curving away, not a second shot. Not a missile's, which homes by its own flight
        if (hit.reLocked && !s.homing) {
          this.g.sounds.relock(hit.x, hit.y, hit.z);
          s.reLitM = RELOCK_TRAIL_M;
        } else if (hit.fliesOn) s.reLitM = undefined; // a later bounce that keeps its line ends the bright stretch
        if (hit.fliesOn) continue; // it flies on
        const streakM = this.streakOf(s);
        if (streakM) fx.endStreak(x, y, z, hit.x, hit.y, hit.z, streakM, this.drawnRadiusOf(s), this.flightColourOf(s));
        if (s.flare?.shatterInto && !hit.wentOff) this.shatter(s, s.flare.shatterInto, hit);
        // seen on what it hit for a moment, not gone a little short of it: on the ground or a wall, which stay put. Not on
        // a car, a person or a prop, which move on and would leave it in the air; nor one that went off, nor a fotangel
        if (
          (hit.kind === HitKind.GROUND || hit.kind === HitKind.WALL) &&
          !hit.wentOff &&
          !effectOf(AMMOS[s.ammo], EffectKind.SPIKES)
        )
          fx.impact(hit, this.radiusOf(s), this.flightColourOf(s)); // at the size it flew, a scattered pea's smaller
        // a few droplets fly off whatever it hit, in its splat's colour; not off one that went off, nor a fotangel
        if (!hit.wentOff && !effectOf(AMMOS[s.ammo], EffectKind.SPIKES)) fx.spray(hit, this.colourOf(s), s.sizeK);
      }
      if (!s.isMine) this.othersInAir--;
      s.flare = undefined; // the next to fire it has its weapon's look, unless it brings its own
      if (s.burnS !== undefined) this.g.sounds.missile(s, false); // a missile scattered or gone: its motor with it
      s.homing = s.burnS = s.reLitM = undefined; // and its weapon's flight: a missile's homing and motor are its own
      s.isShard = false;
      s.hurtsYouHp = 0; // nor hurts you, unless fired at you again
      this.spareShots.push(s);
      this.shots[i] = this.shots[this.shots.length - 1];
      this.shots.pop();
    }
    fx.drawShots(this.shots, this.flightColourOf, this.drawnRadiusOf, this.streakOf, dt);
    // Entrahaken's line, from his hand to the hook in flight or where it caught
    const hookAt = this.hookShot ?? this.reel?.at ?? (this.tow ? this.towAt : undefined);
    // from the hook gun drawn before your eyes in first person, not from your shoulder below the view; only while armed,
    // as only then does barrelEnd move that point on with you, so with the wheel open it would stay where you were
    const lineFrom = !car && armed && this.isBarrelInView ? this.barrel : this.muzzle;
    fx.drawHookLine(hookAt ? lineFrom : null, hookAt ?? lineFrom);
    this.dance(dt);
    this.hopStumbles(dt);
    this.stepSpikes(dt);
  }

  // whether your toy's shot hit another player's plane between where it was, (x, y, z), and where it is now, or where it
  // hit something else when `landed`
  private toyShotHit(s: FlyingShot, x: number, y: number, z: number, landed: boolean) {
    const test = this.g.toyShotHits;
    if (!test) return false;
    const to = landed ? this.hit : s;
    this.from3.x = x;
    this.from3.y = y;
    this.from3.z = z;
    this.to3.x = to.x;
    this.to3.y = to.y;
    this.to3.z = to.z;
    return test(this.from3, this.to3, AMMOS[s.ammo].id);
  }

  // a gun's shot is drawn at its real calibre (CALIBRE_MM_BY_WEAPON), sized with its shooter, an arena bot's paintball
  // at you too (hurtsYouHp, which fireFrom marks a toy's); an RC toy's smaller shot no smaller than SHOT_MIN_M, so its
  // stream can be followed. Either hits at its own size
  private readonly radiusOf = (s: FlyingShot) => {
    const calibreMm = s.fromToy && !s.hurtsYouHp ? undefined : CALIBRE_MM_BY_WEAPON[gunAt(s.weapon).id as WeaponId],
      radiusM =
        calibreMm !== undefined ? (calibreMm / 2000) * s.sizeK : Math.max(SHOT_MIN_M, gunAt(s.weapon).shotM * s.sizeK);
    return radiusM * (s.scattered ? SCATTERED_SIZE_K : 1);
  };
  // as it is drawn in the air: a tracer's streak thinner (TRACER_SIZE_K), easing back to its full size over the second
  // FP_TRACER_S, as its length eases back to its usual streak, so its thickness doesn't pop. Its impact keeps the size
  // it hits with
  private readonly drawnRadiusOf = (s: FlyingShot) => {
    if (!this.isTracing(s) || this.streakOf(s) <= 0) return this.radiusOf(s); // a round pea keeps its size
    const eased = Math.min(1, Math.max(0, s.ageS / FP_TRACER_S - 1));
    return this.radiusOf(s) * (TRACER_SIZE_K + (1 - TRACER_SIZE_K) * eased);
  };
  // a tracer still reaching back towards the barrel (FP_TRACER_S); not once it has bounced, when it would reach back
  // through the wall
  private readonly isTracing = (s: FlyingShot) => s.isTracer && !s.bounced && s.ageS < 2 * FP_TRACER_S;
  // a toy's shot is a pea of the Pickadoll's, fired much slower than it (toy-parts.ts), so it stays a ball and takes
  // none of the Pickadoll's streak
  private readonly streakOf = (s: FlyingShot) => {
    const streakM = s.flare?.streakM ?? (s.fromToy ? 0 : gunAt(s.weapon).streakM);
    // a tracer: up to FP_TRACER_S it reaches back to TRACER_GAP_M ahead of the barrel (how far it has flown is speed
    // times age, up to the step it hit in as well); then its back end leaves at twice the shot's speed until it is its
    // usual streak, rather than snapping short. Never 0, which drawShots would draw round: a ball at its front
    if (streakM <= 0 || !this.isTracing(s)) return streakM;
    const speed = Math.hypot(s.vx, s.vy, s.vz),
      reachM = Math.max(streakM, speed * (2 * FP_TRACER_S - s.ageS));
    return Math.max(0.001, Math.min(reachM, speed * s.ageS - TRACER_GAP_M));
  };

  /** What the homing gun in your hands would lock onto if it fired now (render/homing-lock.ts), or null. */
  get homingLock(): Readonly<LockTarget> | null {
    return this.isLocked ? this.lockNow : null;
  }

  /**
   * What a homing shot leaving as `shot` says would lock onto, homing as `spec` says (sim/homing.ts lockHome), among what
   * your shots meet this frame, written to `out`: where it aims on that target and what the target is. False for nothing
   * in its sights. `ownCar` is the car it would leave, never its target. Your own gun's lock asks it, and an RC
   * helicopter's homing missiles do.
   */
  lockFor(shot: Readonly<GunShot>, spec: HomingSpec, out: LockTarget, ownCar: RenderedCar | null = null): boolean {
    const probe = this.lockShot;
    probe.x = shot.x;
    probe.y = shot.y;
    probe.z = shot.z;
    probe.vx = shot.vx;
    probe.vy = shot.vy;
    probe.vz = shot.vz;
    probe.lifeS = 0;
    lockHome(probe, this.world, spec, ownCar);
    const t = probe.home;
    if (!t) return false;
    out.upM = probe.homeUpM ?? 0;
    out.x = t.x;
    out.z = t.z;
    out.y = this.g.world.groundAt(t.x, t.z) + out.upM;
    out.kind = this.world.cars.includes(t as RenderedCar)
      ? LockKind.CAR
      : this.world.boards.includes(t as StandingTarget)
        ? LockKind.BOARD
        : LockKind.BODY;
    out.target = t;
    return true;
  }

  /** The trigger is held (the left mouse button, X or the Fire button), whatever is in your hands: an RC plane's guns read
   * it, and a bass box you man (lab crews). */
  get triggerHeld() {
    return this.trigger.held;
  }

  /** The right mouse button is held, which aims on foot: an RC helicopter's missiles read it. */
  get aimButtonHeld() {
    return this.aimHold.held;
  }

  /**
   * Fires a shot of `ammo` from somewhere other than your hands, an RC toy's gun or a bass box (lab crews): from
   * where `shot` says and at its speed, `sizeK` the size of the pickadoll's, and its splat with it, its colour from `seed`
   * (0 to 1). It flies, hits and splats as yours do. A toy's, from no car, hurts nobody: it throws or knocks no one down,
   * and dents, punctures or shoves no car (TOY_AMMOS); a bass box's, from the car it stands on, hurts as the weapons' do,
   * and never counts as a hit on another player's plane. One that isn't yours (`isMine` false: another player's toy) only splats and pushes:
   * it doesn't mark your crosshair, score in your round or raise the heist's noise, and such shots have a share of
   * the shots in the air of their own (OTHERS_SHOTS_MAX), so yours always have room. `from` is the car it leaves, which it
   * passes through: a bass box's (lab crews). With a `flare` it has a look of its own: its streak, and a puff where it starts.
   * With a `flight` it flies as an RC toy's missile: on its motor without falling for its burnS, homing as it says.
   * Only with `hitsPlanes` (yours, from your RC plane's guns) can it hit another player's plane: the fights are between
   * planes, and a hit is checked against the shooter's plane's guns (net/toy-fights.ts).
   */
  fireFrom(
    shot: Readonly<GunShot>,
    sizeK: number,
    seed: number,
    ammo: AmmoId,
    isMine: boolean,
    from: RenderedCar | null = null,
    flare: Readonly<ShotFlare> | null = null,
    flight: Readonly<MissileFlight> | null = null,
    hitsPlanes = false,
  ) {
    if (!hasRoomFor(this.shots.length, this.othersInAir, isMine, SHOTS_MAX)) return;
    const s = this.spareShots.pop() ?? {
      ...this.flown,
      seed: 0,
      ammo: GEGGA,
      from: null,
      sizeK,
      isMine,
      isCrime: false,
      fromToy: true,
      hitsPlanes: false,
      isTracer: false,
      isFriends: false,
    };
    s.x = shot.x;
    s.y = shot.y;
    s.z = shot.z;
    s.vx = shot.vx;
    s.vy = shot.vy;
    s.vz = shot.vz;
    s.ageS = s.bounced = s.lifeS = 0;
    s.lying = false;
    s.scattered = false;
    s.weapon = TOY_GUN_WEAPON;
    s.from = from; // a bass box's shots pass through the car it stands on
    s.seed = seed;
    s.ammo = Math.max(
      0,
      AMMOS.findIndex(a => a.id === ammo),
    ); // a peer's word, which their build had checked: gegga if not
    s.sizeK = sizeK;
    s.isMine = isMine;
    s.isCrime = false; // a toy's, a bass box's or another player's: no crime of yours
    s.flare = flare ?? undefined;
    s.homing = flight?.homing;
    s.burnS = flight?.burnS;
    s.fromToy = from === null; // an RC toy's guns are on no car; a bass box's shots leave the car it stands on
    s.hitsPlanes = s.fromToy && hitsPlanes;
    s.isTracer = false;
    s.hurtsYouHp = 0;
    s.isFriends = false;
    if (!isMine) this.othersInAir++;
    this.shots.push(s);
    if (flare?.sound) this.g.sounds.firedOwn(flare.sound, shot.x, shot.y, shot.z);
    if (!flare?.puffM) return;
    const speed = Math.hypot(shot.vx, shot.vy, shot.vz) || 1;
    this.g.fx.puff(
      shot.x,
      shot.y,
      shot.z,
      shot.vx / speed,
      shot.vy / speed,
      shot.vz / speed,
      flare.puffM,
      this.colourOf(s),
    );
  }

  /**
   * Fires a paintball at you from someone else's gun: an arena bot's (arena.ts). It flies, splats and sounds as a toy's
   * shot from fireFrom does, hurting nobody else, and a hit on you takes `hurtHp` of your health. Cover stops it.
   */
  fireAtYou(shot: Readonly<GunShot>, seed: number, hurtHp: number) {
    const was = this.shots.length;
    this.fireFrom(shot, 1, seed, AmmoId.GEGGA, false);
    if (this.shots.length > was) this.shots[this.shots.length - 1].hurtsYouHp = hurtHp; // none when the air was full
  }

  /**
   * Fires a pull of a friend's trigger in a multiplayer room (net/room-shots.ts): `weapon`'s pellets of `ammo` from
   * (x, y, z) along yaw and pitch (rad), each with its spread and the speed (vx, vz) (m/s) of `car`, the car they fire
   * from, which they pass through, and its puff and its sound, as theirs looked. They fly and splat as yours do, in the
   * share of the air kept for others' shots (OTHERS_SHOTS_MAX), and harm nothing here (landFriends). A hook, which only
   * its own player draws, fires nothing.
   */
  fireFriends(
    weapon: WeaponId,
    ammo: AmmoId,
    noise: ShotNoise,
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
    vx: number,
    vz: number,
    car: RenderedCar | null,
  ) {
    if (!hasRoomFor(this.shots.length, this.othersInAir, false, SHOTS_MAX)) return; // the air is full of others' shots
    const index = WEAPONS.findIndex(w => w.id === weapon),
      gun: Weapon | undefined = WEAPONS[index];
    if (!gun || 'hook' in gun) return;
    const rnd = this.friendsRnd,
      // an ammo the weapon doesn't fire is drawn as the first it does, whatever the friend's game said: caltrops as
      // caltrops (ammoFor, as the wheel picks)
      ammoAt = Math.max(
        0,
        ammoFor(
          gun,
          AMMOS.findIndex(a => a.id === ammo),
        ),
      );
    let last: FlyingShot | null = null;
    for (let i = 0; i < gun.pellets && hasRoomFor(this.shots.length, this.othersInAir, false, SHOTS_MAX); i++) {
      const s = this.spareShots.pop() ?? {
        ...this.flown,
        seed: 0,
        ammo: ammoAt,
        from: null,
        sizeK: 1,
        isMine: false,
        fromToy: false,
        hitsPlanes: false,
        isTracer: false,
        isCrime: false, // a friend's: no crime of yours
        isFriends: true,
      };
      aimShot(gun, yaw, pitch, rnd() * 2 - 1, rnd() * 2 - 1, s);
      s.vx += vx;
      s.vz += vz;
      s.x = x;
      s.y = y;
      s.z = z;
      s.ageS = s.bounced = s.lifeS = 0;
      s.lying = false;
      s.scattered = false;
      s.weapon = index;
      s.from = car;
      s.seed = rnd();
      s.ammo = ammoAt;
      s.sizeK = 1;
      s.isMine = false;
      s.fromToy = false;
      s.hitsPlanes = false;
      s.isTracer = false;
      s.hurtsYouHp = 0;
      s.isCrime = false;
      s.isFriends = true;
      this.othersInAir++;
      this.shots.push(s);
      last = s;
    }
    if (!last) return;
    // a suppressor's shot makes no bang and no puff, as theirs made none: their build's, not the gun as it comes,
    // so a Tysta Tora rebuilt without one bangs, and any gun fitted with one is quiet
    if (noise === NoiseKind.QUIET_SHOT) return;
    this.g.sounds.fired(gun.id, x, y, z);
    const cp = Math.cos(pitch),
      dx = Math.sin(yaw) * cp,
      dy = Math.sin(pitch),
      dz = -Math.cos(yaw) * cp;
    this.g.fx.puff(x, y, z, dx, dy, dz, puffOf(gun), this.colourOf(last));
  }

  // you, for the shots that can hit you: where you stand and how tall
  private youBody() {
    const { player, world } = this.g,
      you = this.you;
    you.x = player.x;
    you.z = player.z;
    you.baseY = world.groundAt(player.x, player.z) + player.y;
    you.tallM = (YOU_TALL_M - (player.crouched ? CROUCH_DROP_M : 0)) * this.g.bodySizeK; // the child is shorter, and the shots pass over; crouched, so are you
    you.radiusM = YOU_RADIUS_M * this.g.bodySizeK;
    return you;
  }

  /**
   * What the line of sight through the middle of the view meets past you, as the crosshair's target: the ground, a
   * house, a person or a car, within SIGHT_M, written to `out`; false when it meets nothing, `out` then its far end. It
   * starts IN_SIGHT_PAST_M past you and passes through `under`, the car you stand on, so neither it nor the box you man
   * is it. A bass box's paint shots go to it (lab crews). Asked from the game's steps, between two of update's frames,
   * so its line and its hit are its own, and the car the aim passes through is put back.
   */
  crossInSight(out: { x: number; y: number; z: number }, under: ShotWorld['passCar']): boolean {
    const l = this.g.fx.sightLine(0, this.crossLine),
      { player } = this.g,
      // along the line, as sight() measures: from the camera to you, then past you
      pastM =
        Math.hypot(player.x - l.x, this.g.world.groundAt(player.x, player.z) + player.y - l.y, player.z - l.z) +
        IN_SIGHT_PAST_M,
      hit = this.crossHit,
      passing = this.world.passCar;
    this.world.passCar = under;
    const seen = sight(l.x, l.y, l.z, l.dx, l.dy, l.dz, pastM, pastM + SIGHT_M, this.world, hit);
    this.world.passCar = passing;
    out.x = hit.x;
    out.y = hit.y;
    out.z = hit.z;
    return seen;
  }

  // on foot only: from a car you aim with the car's own camera. Up on a bass box you man (lab crews) the camera stays
  // over your shoulder, so the box's shots fly down the middle of the view, clear of you
  private get aiming() {
    if (this.g.onHandlebar) return this.startedFrames > 1 && !this.g.menuOpen && !this.g.game.ride;
    return this.ready && !this.holstered && !this.g.game.ride && (this.aimHold.held || this.aimKept);
  }

  // the held weapon's scope, or 0 for none: none up on a bass box, whose handlebar takes both hands
  private get scopeNow() {
    return this.g.onHandlebar ? 0 : gunAt(this.weapon).scope;
  }

  /**
   * The wheel or a pinch, which `factor` multiplies the camera's distance by: through a scope it zooms the scope
   * instead, and true says it took it, so the camera doesn't move behind it.
   */
  zoomScope(factor: number): boolean {
    if (!this.isScoped) return false;
    const { scope } = gunAt(this.weapon);
    this.scopeTimes = clamp(this.scopeTimes / factor, scope * SCOPE_ZOOM_MIN_K, scope * SCOPE_ZOOM_MAX_K);
    return true;
  }

  /** The look while aiming: true when it took the mouse or the drag, so the game's camera doesn't. */
  aimLook(dx: number, dy: number): boolean {
    if (!this.aiming) return false;
    const { view, fx } = this.g,
      scope = this.scopeNow,
      // through a scope the look slows with the view, so the picture moves as far for the same move of the hand
      k = AIM_LOOK_K * (scope ? fx.magnified(this.scopeTimes) : 1);
    view.camYaw = wrap(view.camYaw + dx * LOOK_YAW_K * k);
    this.aimPitch = clamp(this.aimPitch - dy * LOOK_PITCH_K * k, -LOOK_PITCH_MAX_RAD, LOOK_PITCH_MAX_RAD);
    return true;
  }

  /** After the game's camera is placed: moves it over your shoulder while you aim, and back when you stop. */
  aimCamera() {
    this.placeAim();
    // the kick and the punch go on top, wherever the camera is; none with less motion, but called with zeros all the
    // same, so a kick that was on when reduced motion was switched on is cleared and sightLine reads the real view
    const up = this.g.calmMotion.matches ? 0 : this.viewKick.angle;
    this.g.fx.kickView(
      up,
      up * GUN_FEEL.KICK_SIDE_SHARE * this.kickSideSign,
      this.g.calmMotion.matches ? 0 : this.punch,
    );
  }

  private placeAim() {
    const { player, view, world, fx, game } = this.g,
      scope = this.scopeNow,
      isScoped = scope > 0 && this.aimK > SCOPE_ON_K;
    if (isScoped !== this.isScoped) {
      this.isScoped = isScoped;
      this.scope.classList.toggle('on', isScoped);
      // through the scope you see from your own eye, so you are not in the picture; first person keeps your body out
      // of it its own way, leaving your shadow (first-person.ts)
      player.mesh.visible = !isScoped && !game.inCar && !this.g.inside;
    }
    if (this.aimK <= 0) {
      fx.aimCamera(0, 0, 0, 0, 0, 0, 0, 1);
      return;
    }
    // easing out of an aim in first person, the look tilts first person's view: the aim eases toward it as it is now,
    // not toward where you let go, which would pull the view back for a moment
    const fp = this.g.firstPerson;
    if (fp.on && !this.aiming) this.aimPitch = fp.pitch;
    const yaw = view.camYaw,
      cp = Math.cos(this.aimPitch),
      lookX = Math.sin(yaw) * cp,
      lookY = Math.sin(this.aimPitch),
      lookZ = -Math.cos(yaw) * cp,
      // where you are drawn, between the game's steps (loop.ts), not where the last step left you: the camera followed
      // the steps and you were drawn between them, so you shook in the view while you walked and aimed
      { x: px, z: pz } = this.g.feet;
    // through a scope, or in first person, you aim from your own eye
    if (scope || this.g.firstPerson.on) {
      // forward of your middle, but back from a wall you stand against: nearer than the camera draws, the wall would
      // be cut away and you would look into the house
      // in first person without a scope the eye stays where first person puts it, so aiming doesn't push the view on
      const ahead = scope ? SCOPE_FWD_M : 0;
      let fwd = ahead;
      for (let d = 0; scope && d < SCOPE_CLEAR_M; d += 0.15)
        if (!this.clear(px + Math.sin(yaw) * (ahead + d), pz - Math.cos(yaw) * (ahead + d))) {
          fwd = ahead + d - SCOPE_CLEAR_M;
          break;
        }
      const ex = px + Math.sin(yaw) * fwd,
        ez = pz - Math.cos(yaw) * fwd,
        // as first person places it, so starting and stopping an aim doesn't jump: above the water too
        ey = Math.max(this.g.bodyY + EYE_M, this.waterFloor(ex, ez));
      fx.aimCamera(
        this.aimK,
        ex,
        ey,
        ez,
        ex + lookX,
        ey + lookY,
        ez + lookZ,
        scope ? fx.magnified(this.scopeTimes) : AIM_ZOOM,
      );
      return;
    }
    // the shoulder, pulled in when a wall is beside you
    const onBox = !!this.g.onHandlebar;
    const { canvas } = this.g;
    let side = onBox
      ? BOX_AIM_SIDE_M *
        clamp(canvas.clientWidth / Math.max(1, canvas.clientHeight) / BOX_AIM_WIDE, BOX_AIM_NARROW_K, 1)
      : AIM_SIDE_M;
    for (; side > 0; side -= 0.2) if (this.clear(px + Math.cos(yaw) * side, pz + Math.sin(yaw) * side)) break;
    side = Math.max(0, side);
    const sx = px + Math.cos(yaw) * side,
      sz = pz + Math.sin(yaw) * side,
      sy = Math.max(this.g.bodyY + (onBox ? BOX_AIM_UP_M : AIM_UP_M), this.waterFloor(sx, sz)); // with the body as drawn, as the eye is
    // back from the shoulder as far as there is room: not into a wall, not under the ground or the water
    let back = onBox ? BOX_AIM_BACK_M : AIM_BACK_M;
    for (; back > 0.3; back -= 0.25) {
      const x = sx - lookX * back,
        z = sz - lookZ * back,
        y = sy - lookY * back;
      if (this.clear(x, z) && y > world.groundAt(x, z) + AIM_ROOM_M && y >= this.waterFloor(x, z)) break;
    }
    const cx = sx - lookX * back,
      cz = sz - lookZ * back;
    fx.aimCamera(
      this.aimK,
      cx,
      Math.max(sy - lookY * back, this.waterFloor(cx, cz)), // pulled all the way in and still under: up out of it
      cz,
      sx + lookX,
      sy + lookY,
      sz + lookZ,
      AIM_ZOOM,
    );
  }

  // the lowest an aim's camera may be at (x, z): above the water's surface, or anywhere where it is dry
  private waterFloor(x: number, z: number) {
    return this.g.waterLevelAt(x, z) + EYE_ABOVE_WATER_M;
  }

  // no wall within AIM_ROOM_M of (x, z)
  private clear(x: number, z: number) {
    this.probe.x = x;
    this.probe.z = z;
    return !this.g.world.collide(this.probe, AIM_ROOM_M);
  }

  private readonly colourOf = (s: { seed: number; ammo: number }) => {
    const { colours } = AMMOS[s.ammo];
    return colours[Math.floor(s.seed * colours.length)];
  };
  // the shot in the air: its ammo's flight colour, else the colour it marks with
  private readonly flightColourOf = (s: { seed: number; ammo: number }) => {
    const ammo: Ammo = AMMOS[s.ammo];
    return ammo.flightColour ?? this.colourOf(s);
  };

  // Entrahaken's hook caught. On foot the reel starts, towards where it caught, or towards that spot on a car as the car
  // moves. On the motocross bike only a car holds it, and tows you; anything else lets the line fall
  private catchHook(hit: ShotHit, riding: RenderedCar | null) {
    const car = hit.kind === HitKind.CAR ? this.world.cars[hit.target] : undefined,
      sh = car ? Math.sin(car.h) : 0,
      ch = car ? Math.cos(car.h) : 0,
      dx = car ? hit.x - car.x : 0,
      dz = car ? hit.z - car.z : 0;
    this.reelCar = car
      ? { car, ahead: dx * sh - dz * ch, right: dx * ch + dz * sh, dy: hit.y - this.g.world.groundAt(car.x, car.z) }
      : null;
    if (!riding) {
      this.reel = startReel(hit);
      return;
    }
    if (!car) return;
    const hook = movingOf(car, _hook);
    this.holdOn(this.towAt);
    hook.x = this.towAt.x;
    hook.z = this.towAt.z;
    this.tow = startTow(movingOf(riding, _bike), hook);
  }

  // where the hook holds on the car it caught, as the car has moved and turned since
  private holdOn(at: { x: number; y: number; z: number }) {
    const on = this.reelCar;
    if (!on) return;
    const { car, ahead, right } = on,
      sh = Math.sin(car.h),
      ch = Math.cos(car.h);
    at.x = car.x + ahead * sh + right * ch;
    at.z = car.z - ahead * ch + right * sh;
    at.y = this.g.world.groundAt(car.x, car.z) + on.dy;
  }

  // the line lets go: no reel, no tow, and nothing pulls on what you ride
  private letGo() {
    this.reel = this.reelCar = null;
    if (!this.tow) return;
    this.tow = null;
    this.g.tow?.(0, 0);
  }

  // Entrahaken's reel pulls you along the line, through the air; on the motocross bike a car it caught tows you, and in
  // any other car the line lets go
  private reelIn(dt: number, car: RenderedCar | null) {
    const { player, world, game, inside } = this.g;
    // the line lets go with another weapon or none in hand, under a title card (Gripen!, a respawn) or in a safehouse,
    // and when something else moved you since its last pull (a respawn, the console's place commands)
    const moved = Math.hypot(player.x - this.pulledTo.x, player.z - this.pulledTo.z) > TELEPORT_M;
    if (
      (car && !car.T.twoWheel) ||
      this.holstered ||
      !('hook' in gunAt(this.weapon)) ||
      game.titleCardT > 0 ||
      inside
    ) {
      this.hookShot = null;
      this.letGo();
      return;
    }
    if (car) {
      this.towBy(dt, car);
      return;
    }
    if (this.tow) this.letGo(); // you got off the bike
    const { reel } = this;
    if (!reel) return;
    if (moved && reel.pulledS > 0) {
      this.letGo();
      return;
    }
    if (this.reelCar) {
      // the car the hook caught has been removed: let go at once, as a tow does, rather than reel to where it was
      if (!this.g.cars.includes(this.reelCar.car)) {
        this.letGo();
        return;
      }
      this.holdOn(reel.at);
    }
    // the line is tied at his hands, so a hook lower than that (on the ground, a low prop) is reached at his hands'
    // height: else he never comes within reach of it and hangs over it
    reel.at.y = Math.max(reel.at.y, world.groundAt(reel.at.x, reel.at.z) + LINE_TIE_M);
    const { tie } = this;
    tie.x = player.x;
    tie.y = world.groundAt(player.x, player.z) + player.y + LINE_TIE_M;
    tie.z = player.z;
    const letGoUpMs = stepReel(reel, tie, dt);
    player.x = tie.x;
    player.z = tie.z;
    player.y = Math.max(0, tie.y - LINE_TIE_M - world.groundAt(tie.x, tie.z));
    player.vy = 0;
    player.h = Math.atan2(reel.at.x - tie.x, -(reel.at.z - tie.z)); // facing the hook
    this.pulledTo.x = player.x;
    this.pulledTo.z = player.z;
    if (letGoUpMs === null) return;
    player.vy = letGoUpMs;
    this.letGo();
  }

  // the car the hook caught tows the bike you ride, until the line snaps on a hard turn or a hard pull, or the car is
  // gone (taken away, or the hook was on one that has since been removed)
  private towBy(dt: number, bike: RenderedCar) {
    if (this.reel) this.letGo(); // a reel from before you got on
    const { tow, reelCar: on } = this;
    if (!tow || !on) return;
    if (!this.g.cars.includes(on.car)) {
      this.letGo();
      return;
    }
    const hook = movingOf(on.car, _hook);
    this.holdOn(this.towAt);
    hook.x = this.towAt.x;
    hook.z = this.towAt.z;
    if (stepTow(tow, movingOf(bike, _bike), hook, dt, this.towPull)) {
      this.g.tow?.(this.towPull.ax, this.towPull.az);
      return;
    }
    this.letGo();
    this.g.toast('”Där brast linan!”', 2);
  }

  /**
   * Where a shot on foot leaves, and its puff: just ahead of the end of the gun's barrel as it is drawn now (MUZZLE_AHEAD_M).
   * From behind, that is along the arm and up from it to the barrel; in first person, the gun drawn before your eyes.
   * Your shoulder when something stands between it and the barrel, so a gun pushed into a wall can't fire through it.
   */
  private barrelEnd(yaw: number) {
    const { muzzle, barrel, world, body, lastBody } = this;
    this.isBarrelInView = this.isScoped ? this.scopedBarrel(barrel) : this.g.firstPersonMuzzle(MUZZLE_AHEAD_M, barrel);
    if (this.isBarrelInView) {
      // placed with last frame's camera: on with you, or a shot on the run leaves from behind the barrel
      barrel.x += body.x - lastBody.x;
      barrel.y += body.y - lastBody.y;
      barrel.z += body.z - lastBody.z;
    } else {
      const pitch = this.armPitch + this.kickUp * GUN_FEEL.ARM_KICK_K,
        cp = Math.cos(pitch),
        sp = Math.sin(pitch),
        // the arm and its gun are drawn at the body's size: lillebror's reach less far, and their barrel lower over the arm
        sizeK = this.g.bodySizeK,
        reach = (this.g.fx.gunReachM - this.kickUp * GUN_FEEL.GUN_BACK_M_PER_RAD) * sizeK + MUZZLE_AHEAD_M,
        above = this.g.fx.gunAboveArmM * sizeK;
      barrel.x = muzzle.x + Math.sin(yaw) * cp * reach - Math.sin(yaw) * sp * above;
      barrel.y = muzzle.y + sp * reach + cp * above;
      barrel.z = muzzle.z - Math.cos(yaw) * cp * reach + Math.cos(yaw) * sp * above;
    }
    this.probe.x = barrel.x;
    this.probe.z = barrel.z;
    // from your eyes to the barrel drawn before them, moved on with you as it is: from your shoulder, below the view
    // for lillebror, a bonnet or a low wall under the gun you see would hold the shot back
    const { eye } = this.g,
      fromX = this.isBarrelInView ? eye.x + body.x - lastBody.x : muzzle.x,
      fromY = this.isBarrelInView ? eye.y + body.y - lastBody.y : muzzle.y,
      fromZ = this.isBarrelInView ? eye.z + body.z - lastBody.z : muzzle.z;
    const blocked = world.cast
      ? world.cast(fromX, fromY, fromZ, barrel.x, barrel.y, barrel.z, this.barrelHit) !== null
      : world.collide(this.probe, 0);
    return blocked ? muzzle : barrel;
  }

  /**
   * Where a scoped shot leaves: under the sight, out along the line of sight last drawn, from your eyes as last frame's
   * camera had them, as firstPersonMuzzle places the gun before them (barrelEnd moves it on with you). Always true.
   */
  private scopedBarrel(out: { x: number; y: number; z: number }): boolean {
    const { eye } = this.g,
      l = this.line;
    out.x = eye.x + l.dx * SCOPED_AHEAD_M;
    out.y = eye.y + l.dy * SCOPED_AHEAD_M - SCOPED_BELOW_M;
    out.z = eye.z + l.dz * SCOPED_AHEAD_M;
    return true;
  }

  private fire(car: RenderedCar | null, yaw: number, pitch: number) {
    const { rnd, player } = this.g,
      weapon = gunAt(this.weapon),
      ammo = this.ammo;
    if (!car) player.h = yaw; // you turn to face where you fire
    // a shot from a moving car keeps the car's speed
    const cvx = this.carVx,
      cvz = this.carVz;
    const from = car || weapon.thrown ? this.muzzle : this.barrelEnd(this.g.view.camYaw),
      // from the gun drawn before your eyes, not your shoulder behind a wall
      isTracer = from === this.barrel && this.isBarrelInView,
      isCrime = this.g.shootingIsCrime?.() ?? true; // judged where you fire or throw it, not where it lands or goes off
    for (let i = 0; i < weapon.pellets && this.shots.length < SHOTS_MAX; i++) {
      // a shot that has landed is used again, so firing makes no garbage once the pool has grown
      const s = this.spareShots.pop() ?? {
        ...this.flown,
        seed: 0,
        ammo,
        from: null,
        sizeK: 1,
        isMine: true,
        isCrime: false,
        fromToy: false,
        hitsPlanes: false,
        isTracer: false,
        isFriends: false,
      };
      aimShot(weapon, yaw, pitch, rnd() * 2 - 1, rnd() * 2 - 1, s);
      s.vx += cvx;
      s.vz += cvz;
      s.x = from.x;
      s.y = from.y;
      s.z = from.z;
      s.ageS = s.bounced = s.lifeS = 0;
      s.lying = false;
      s.scattered = false;
      s.weapon = this.weapon;
      s.from = car;
      s.seed = rnd();
      s.ammo = ammo;
      s.sizeK = 1;
      s.isMine = true;
      s.isCrime = isCrime;
      s.fromToy = false;
      s.hitsPlanes = false;
      s.isTracer = isTracer;
      s.isFriends = false;
      this.shots.push(s);
      if ('hook' in weapon) {
        // a new hook lets go of the last one
        this.hookShot = s;
        this.letGo();
        Object.assign(this.hookFrom, this.muzzle);
      }
    }
    this.fired++;
    // a suppressor's shot makes no bang, for you as for anyone near: its muffled thud waits on Tysta Tora's sound (#1769)
    if (!('suppressed' in weapon)) this.g.sounds.fired(weapon.id, this.muzzle.x, this.muzzle.y, this.muzzle.z);
    // the others in a room see it (lab multiplayer): as its gun as it comes, but for its noise, which is this player's
    // own build's (a suppressor's is quiet). Not a hook, whose line runs from a hand they don't draw
    if (!('hook' in weapon))
      this.g.firedShot?.(
        weapon.id,
        AMMOS[ammo].id,
        'suppressed' in weapon ? NoiseKind.QUIET_SHOT : NoiseKind.SHOT,
        from.x,
        from.y,
        from.z,
        yaw,
        pitch,
      );
    if (firesShot(weapon)) {
      const loud = isLoudShot(weapon),
        noise = loud ? NoiseKind.SHOT : NoiseKind.QUIET_SHOT;
      this.g.noises?.raise(this.muzzle.x, this.muzzle.z, NOISE_RADIUS_M[noise], noise, NoiseSource.PLAYER);
      this.g.shotFired?.(loud);
    }
    // the kick: up, and a little to one side, which side by the last shot's own roll, so it takes nothing from rnd
    const kick = kickOf(weapon),
      last = this.shots[this.shots.length - 1];
    this.kickUp += kick;
    pushViewKick(this.viewKick, kick);
    this.kickSideSign = (last?.seed ?? 0.5) * 2 - 1;
    this.kickAim(kick, last?.seed ?? 0.5);
    // a puff where the shot leaves, along the aim, or just outside the car. On foot that is where the gun is drawn
    // this frame (barrelEnd): from behind, the arm tipped up by the kick just added (as the stance below draws it), the
    // gun pulled back along it. At the barrel even when a wall stands between it and your shoulder, where barrelEnd
    // gives the shot your shoulder: a puff there would bloom inside you
    if (!car) this.barrelEnd(this.g.view.camYaw);
    const puffPitch = car ? pitch : this.armPitch + this.kickUp * GUN_FEEL.ARM_KICK_K,
      cp = Math.cos(puffPitch),
      dx = Math.sin(yaw) * cp,
      dy = Math.sin(puffPitch),
      dz = -Math.cos(yaw) * cp,
      { muzzle } = this,
      at = car ? null : this.barrel;
    // a suppressed weapon's shot leaves no puff, so nobody sees where it came from. Through the scope none either: its
    // shot leaves half a metre before your eye (scopedBarrel), where a puff magnified twelve times would hide the hit
    if (!('suppressed' in weapon && weapon.suppressed) && !this.isScoped)
      this.g.fx.puff(
        at ? at.x : muzzle.x + dx * PUFF_FROM_CAR_M,
        at ? at.y : muzzle.y + dy * PUFF_FROM_CAR_M,
        at ? at.z : muzzle.z + dz * PUFF_FROM_CAR_M,
        dx,
        dy,
        dz,
        puffOf(weapon),
        this.colourOf({ seed: last?.seed ?? 0, ammo }),
        at, // on foot it rides with the barrel, which aiming moves every frame
        at !== null && this.isBarrelInView, // and before your eyes, at the gun's scale there
      );
    // feel() ran before this shot, so the gun jerks back now, in the frame the arm tips up and the puff shows
    this.g.fx.kickGun(this.kickUp * GUN_FEEL.GUN_BACK_M_PER_RAD);
    // last, so the shot has left before your body moves
    if (!car && !weapon.thrown) {
      const kick = bodyRecoil(knockbackOf(weapon) * weapon.pellets, this.g.bodySizeK);
      if (kick) this.g.recoilBody?.(kick, yaw);
    }
  }

  // the look the recoil turns now: none in a car, nor with less motion, where nothing moves the camera by itself
  private get liveLook(): RecoilLook {
    const { game, calmMotion, steeringToy, onHandlebar } = this.g;
    // steering a toy or up on a bass box, the camera is theirs (rc-lab.ts, crews-lab.ts)
    if (game.ride || calmMotion.matches || steeringToy || onHandlebar) return RecoilLook.NONE;
    if (this.aiming) return RecoilLook.AIM;
    return this.g.firstPerson.on ? RecoilLook.FIRST_PERSON : RecoilLook.HIP;
  }

  // how far `look` looks up (rad): the game's camera from behind tilts the other way, down
  private pitchOf(look: RecoilLook): number {
    if (look === RecoilLook.AIM) return this.aimPitch;
    if (look === RecoilLook.FIRST_PERSON) return this.g.firstPerson.pitch;
    return look === RecoilLook.HIP ? -this.g.view.camPitch : 0;
  }

  // turns `look` up and right (rad) within its limits; how far up it really went, which is all the recoil may give back
  private turnLook(look: RecoilLook, up: number, side: number): number {
    if (up === 0 && side === 0) return 0; // a look the recoil isn't turning is left alone, whoever else moves it
    const was = this.pitchOf(look),
      { view } = this.g;
    const fp = this.g.firstPerson;
    // in first person the aim and the view are one tilt kept in two places, so a turn of either moves both: what was
    // owed while aiming comes back to the view when you let go, and back to the aim when you take it up
    if (look === RecoilLook.AIM) {
      this.aimPitch = clamp(was + up, -LOOK_PITCH_MAX_RAD, LOOK_PITCH_MAX_RAD);
      if (fp.on) fp.pitch = this.aimPitch;
    } else if (look === RecoilLook.FIRST_PERSON)
      this.aimPitch = fp.pitch = clamp(was + up, -LOOK_PITCH_MAX_RAD, LOOK_PITCH_MAX_RAD);
    else if (look === RecoilLook.HIP) view.camPitch = clamp(view.camPitch - up, CAM_PITCH_MIN_RAD, CAM_PITCH_MAX_RAD);
    else return 0;
    view.camYaw = wrap(view.camYaw + side);
    return this.pitchOf(look) - was;
  }

  // every step, before a shot: what you looked yourself since the last pays the recoil off, then the aim comes back a
  // little more. A new look (aiming, first person, a car) starts owing nothing
  private stepAimRecoil(dt: number) {
    const look = this.liveLook,
      r = this.recoil,
      turn = this.recoilTurn;
    if (look !== this.recoilLook) {
      this.turnLook(this.recoilLook, -r.climbRad, -r.driftRad); // what hadn't come back goes back to the look it was in
      clearRecoil(r);
      this.recoilLook = look;
    } else if (look !== RecoilLook.NONE)
      recoilLooked(r, this.pitchOf(look) - this.recoilPitchSeen, wrap(this.g.view.camYaw - this.recoilYawSeen));
    stepRecoil(r, dt, turn);
    this.turnLook(look, turn.up, turn.side);
    this.seeRecoilLook(look);
  }

  // a shot of a gun that kicks `kick` (rad) turns the aim up, and to the side in fast fire; `seed` is the shot's roll
  private kickAim(kick: number, seed: number) {
    const look = this.liveLook,
      turn = recoilShot(this.recoil, kick, seed, this.shooter, this.recoilTurn);
    if (look === RecoilLook.NONE || look !== this.recoilLook) return;
    owe(this.recoil, this.turnLook(look, turn.up, turn.side), turn.side);
    this.seeRecoilLook(look);
  }

  private seeRecoilLook(look: RecoilLook) {
    this.recoilPitchSeen = this.pitchOf(look);
    this.recoilYawSeen = this.g.view.camYaw;
  }

  // the kick eases back, the crosshair opens with it and a slow weapon's ring fills up; the gun jerks back in the hand.
  // With less motion the view and the crosshair stay still: only the arm and the gun move
  private feel(dt: number, weapon: Weapon, armed: boolean) {
    this.stepAimRecoil(dt);
    const back = Math.exp(-GUN_FEEL.KICK_RETURN_PER_S * dt);
    this.kickUp *= back;
    stepViewKick(this.viewKick, dt);
    this.punch *= Math.exp(-GUN_FEEL.PUNCH_RETURN_PER_S * dt);
    if (this.kickUp < 1e-5) this.kickUp = 0;
    this.g.fx.kickGun(this.kickUp * GUN_FEEL.GUN_BACK_M_PER_RAD);
    const bloom = this.g.calmMotion.matches ? 1 : 1 + this.kickUp * GUN_FEEL.BLOOM_PER_RAD;
    if (Math.abs(bloom - this.shownBloom) > 0.01 || (bloom === 1 && this.shownBloom !== 1)) {
      this.shownBloom = bloom;
      // its size grows, not a scale, which would thicken its line too (the game's page)
      this.crosshair.style.setProperty('--bloom', bloom.toFixed(3));
    }
    // the share of the wait done, in steps of 2%; -1 hides the ring. A gun that spins up shows its spin while it comes
    // up to speed, and its cooling down once it has overheated
    const heat = this.heatOf(this.weapon);
    const cool =
      armed && heat?.overheated
        ? Math.round((1 - heat.heat) * 50) / 50
        : armed && heat && heat.spin > 0 && heat.spin < 1
          ? Math.round(heat.spin * 50) / 50
          : armed && !weapon.thrown && weapon.coolS >= GUN_FEEL.COOL_RING_MIN_S && this.coolS > 0 && !this.burstLeft
            ? Math.round((1 - this.coolS / weapon.coolS) * 50) / 50
            : -1;
    if (cool !== this.shownCool) {
      this.shownCool = cool;
      this.coolRing.hidden = cool < 0;
      if (cool >= 0) this.coolRing.style.setProperty('--cool', String(cool));
    }
  }

  // a flare's shot goes off where it lands: a pop of its paint, and shards of it thrown out all round, up off what it hit,
  // that splat about the spot. Small shots of their own, not a scatter's shares: each pushes as a small one does
  private shatter(s: FlyingShot, n: number, hit: ShotHit) {
    const { fx } = this.g,
      rnd = s.isFriends ? this.friendsRnd : this.g.rnd, // a friend's rolls apart from the game's
      colour = this.colourOf(s);
    this.g.sounds.shattered(hit.x, hit.y, hit.z);
    fx.puff(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, SHATTER_POP_M * s.sizeK, colour);
    // others' shards keep to their share of the air (OTHERS_SHOTS_MAX), so they never crowd out your shots
    for (let k = 0; k < n && hasRoomFor(this.shots.length, this.othersInAir, s.isMine, SHOTS_MAX); k++) {
      const c = this.spareShots.pop() ?? {
          ...this.flown,
          seed: 0,
          ammo: s.ammo,
          from: null,
          sizeK: 1,
          isMine: true,
          isCrime: false,
          fromToy: false,
          hitsPlanes: false,
          isTracer: false,
          isFriends: false,
        },
        a = ((k + rnd() * SHARD_JITTER) / n) * Math.PI * 2,
        out = SHARD_MS[0] + rnd() * (SHARD_MS[1] - SHARD_MS[0]);
      // thrown off the way the surface faces: one headed into a wall, a car's side or a person turns back out of it
      let ox = Math.cos(a),
        oz = Math.sin(a);
      const into = ox * hit.nx + oz * hit.nz;
      if (into < 0) {
        ox -= 2 * into * hit.nx;
        oz -= 2 * into * hit.nz;
      }
      c.x = hit.x + hit.nx * SHARD_LIFT_M;
      c.y = hit.y + hit.ny * SHARD_LIFT_M;
      c.z = hit.z + hit.nz * SHARD_LIFT_M;
      c.vx = ox * out;
      c.vy = SHARD_UP_MS * (SHARD_UP_K[0] + rnd() * (SHARD_UP_K[1] - SHARD_UP_K[0]));
      c.vz = oz * out;
      c.ageS = c.bounced = c.lifeS = 0;
      c.lying = false;
      c.scattered = false;
      c.weapon = s.weapon;
      c.seed = s.seed;
      c.ammo = s.ammo;
      c.from = s.from; // through the car the box stands on, as its shot went: none splat it, nor anger its crew
      c.isShard = true;
      c.fromToy = s.fromToy;
      c.hitsPlanes = s.hitsPlanes;
      c.isTracer = false;
      c.sizeK = s.sizeK * SHARD_SIZE_K;
      c.isMine = s.isMine;
      c.isFriends = s.isFriends;
      c.isCrime = s.isCrime;
      if (!c.isMine) this.othersInAir++;
      this.shots.push(c);
    }
  }

  // a shot splits where it is into its weapon's scatterInto smaller ones, which keep its ammo and rain on
  private scatter(s: FlyingShot) {
    const rnd = s.isFriends ? this.friendsRnd : this.g.rnd; // a friend's rolls apart from the game's
    const into = gunAt(s.weapon).scatterInto;
    for (let k = 0; k < into && hasRoomFor(this.shots.length, this.othersInAir, s.isMine, SHOTS_MAX); k++) {
      const c = this.spareShots.pop() ?? {
        ...this.flown,
        seed: 0,
        ammo: s.ammo,
        from: null,
        sizeK: 1,
        isMine: true,
        isCrime: false,
        fromToy: false,
        hitsPlanes: false,
        isTracer: false,
        isFriends: false,
      };
      scatterSpeed(s, rnd, c);
      c.x = s.x;
      c.y = s.y;
      c.z = s.z;
      c.ageS = c.bounced = c.lifeS = 0;
      c.lying = false;
      c.scattered = true;
      c.weapon = s.weapon;
      c.seed = rnd();
      c.ammo = s.ammo;
      c.from = s.bounced ? null : s.from; // as their shot would: through the car it left, until it had bounced
      c.sizeK = s.sizeK;
      c.isMine = s.isMine;
      c.isCrime = s.isCrime;
      c.fromToy = s.fromToy;
      c.hitsPlanes = s.hitsPlanes;
      c.isTracer = false;
      c.isFriends = s.isFriends;
      if (!c.isMine) this.othersInAir++;
      this.shots.push(c);
    }
  }

  /**
   * Whether `hit` met a shelter's frame in the opening of a pane that is out (#3057), broken before or on this step's
   * way, where a shot flies on through (flyOnThrough); with `wholeToo`, or of one still whole, as a throw's aim arc asks,
   * since the throw breaks it on its way. A car is still stopped by the frame: the car's own test.
   */
  private inOpening(hit: ShotHit, wholeToo: boolean) {
    const { glass, propPlacementId } = this.g;
    if (hit.kind !== HitKind.PROP || !glass || !propPlacementId) return false;
    const placementId = propPlacementId(hit.target);
    return (
      placementId !== null &&
      (wholeToo ? glass.paneAt(hit.x, hit.y, hit.z) : glass.brokenPaneAt(hit.x, hit.y, hit.z)) === placementId
    );
  }

  // what a hit does: its ammo's effects, on who or what it landed on; a weapon with a blast then reaches everyone around it
  private land(s: FlyingShot, hit: ShotHit) {
    const { fx, crowd, rnd } = this.g,
      weapon = gunAt(s.weapon),
      ammo: Ammo = (s.fromToy ? TOY_AMMOS : AMMOS)[s.ammo], // a toy's shot hurts nobody: it only splats
      colour = this.colourOf(s),
      splat = effectOf(ammo, EffectKind.SPLAT),
      sized = sizedShot(weapon, s.sizeK, this.sized), // the weapon's own at sizeK 1
      splatM = sized.splatM * (splat?.sizeK ?? 0);
    // a shard's landing is part of its shot's shatter, which sounds as one spatter, and so is its shot's own. A
    // friend's on a person is silent: it knocks nobody over here, nor paints them, so a thud or a splat would be a lie
    if (!s.isShard && !s.flare?.shatterInto && !(s.isFriends && hit.kind === HitKind.PERSON))
      this.g.sounds.landed(
        weapon.id,
        ammo.id,
        hit.kind,
        hit.x,
        hit.y,
        hit.z,
        sized.pushNs * shareOf(s),
        hit.fliesOn,
        hit.wentOff,
        !!s.flare,
      );
    if (hit.fliesOn && weapon.fuseS) return; // a grenade only bounces and lies until its fuse runs out
    if (s.isFriends) return this.landFriends(s, hit, splat ? splatM : 0, colour);
    // a crime to whoever it hits, or sees or hears it go off: your gun's shot, or your blast (a grenade). Not a toy's, nor
    // another player's, nor a throw that doesn't go off (a fotangel)
    const isYourCrime = s.isMine && !s.fromToy && (firesShot(weapon) || weapon.blastM > 0);
    // a gun's shot was the crime as it was fired; a throw's is its going off, heard as far as a shot is
    if (isYourCrime && s.isCrime && !firesShot(weapon)) this.g.blastWentOff?.(hit.x, hit.z, s.lifeS);
    if (hit.kind === HitKind.PERSON && hit.target === YOU_TARGET) {
      // a bot's shot on you: your health, a jolt, and its paint on you
      if (this.g.hurtPlayer(s.hurtsYouHp ?? 0)) this.g.shake(HIT_YOU_SHAKE);
      if (splat) fx.splatOn(this.g.player.mesh, hit, splatM, colour, s.seed);
      return;
    }
    if (s.isMine && !s.isShard) {
      this.hits++;
      this.g.landed?.(hit.x, hit.y, hit.z, hit.kind); // the heist hears yours, not another player's
    }
    if (effectOf(ammo, EffectKind.SPIKES)) {
      dropSpike(this.spikes, hit, this.g.world.groundAt, s.seed);
      fx.drawSpikes(this.spikes);
      return;
    }
    const person = hit.kind === HitKind.PERSON ? crowd.npcs[hit.target] : null;
    // a blast never lands here, so returning skips none: a grenade, the one weapon with a blast, has a fuse, and shots with
    // one pass lying bodies (stepShot) and go off on the ground
    if (person?.down) {
      // someone lying on the ground: the shot's paint on the body where it met it, a jolt along the shot's way from an
      // ammo that knocks or throws (#2909), and a fighter's health, as standing, but for a headshot. No hit pause, and
      // no crime but the shot's own (shotPerson)
      this.hurtLying(
        person,
        ammo,
        fighterHpLossOf(weapon.id, sized.pushNs * shareOf(s), shareOf(s) * s.sizeK ** 3),
        s.isMine,
      );
      if (splat?.onPeople && this.g.lyingPartNear?.(person, hit.x, hit.y, hit.z, this.lyingPart))
        fx.splatOnBox(this.lyingPart, hit, sized.splatM * splat.sizeK, colour, s.seed);
      if (isYourCrime) this.g.shotPerson?.(person, s.isCrime, !firesShot(weapon));
      this.joltLying(
        person,
        ammo,
        hit.dx,
        hit.dz,
        sized.pushNs * shareOf(s),
        isYourCrime ? JoltBy.YOUR_SHOT : JoltBy.OTHER,
      );
      return;
    }
    const car = hit.kind === HitKind.CAR ? this.world.cars[hit.target] : null,
      share = shareOf(s),
      knockbackNs = sized.pushNs * share;
    // how far the person's middle is to the side of the shot's way (hit.dx, hit.dz is a unit vector along the ground)
    const isHead =
      !!person &&
      onHead(
        hit.y - this.g.world.groundAt(person.x, person.z),
        (person.x - hit.x) * hit.dz - (person.z - hit.z) * hit.dx,
        person.scale,
      );
    let movedProp = false; // whether a prop hit is knocked (all but a range target standing, under its fall)
    if (person && isYourCrime) this.g.shotPerson?.(person, s.isCrime, !firesShot(weapon));
    if (person)
      this.hitPerson(
        person,
        s.isMine,
        ammo,
        hit.dx,
        hit.dz,
        hit.y,
        knockbackNs,
        sized.splatM,
        colour,
        s.seed,
        isHead,
        sized.pushNs, // weighed whole for a stumble, a rain's drops too
        fighterHpLossOf(weapon.id, knockbackNs, share * s.sizeK ** 3, isHead), // the gun's own, sized as its push is
      );
    else if (car) {
      // the tyre first: a heavy shot's shove moves the car away from where the shot met it
      const wheel = effectOf(ammo, EffectKind.PUNCTURE)
        ? tyreHit(car, hit, hit.y - this.g.world.groundAt(hit.x, hit.z))
        : null;
      if (wheel !== null && this.burst(car, wheel)) this.punctures++;
      this.hitCar(car, ammo, hit.dx, hit.dz, knockbackNs, sized.damage * share);
      if (s.isMine) this.g.shotCar?.(car);
      if (splat) fx.splatOn(car.mesh, hit, splatM, colour, s.seed);
    } else if (hit.kind === HitKind.PROP) {
      // a range target keeps the mark, on its model, and only the hardest pushes knock it over, though any shot moves
      // one already down; street furniture is
      // knocked over by any shot, with no splat: a mark left in the air where it stood would hang there
      const isTarget = !!this.g.physics?.isTarget(hit.target),
        board = isTarget ? this.g.targetMesh(hit.target) : null;
      if (splat && board) fx.splatOn(board, hit, splatM, colour, s.seed);
      // a board that scores in a round goes down whatever hit it, gegga too: the hit has to show. Only yours score, and
      // only the round's gun as it comes sets a best: a bench build of it fires from a row of its own (countsForBest)
      const scored = isTarget && s.isMine && this.g.hitTarget(hit.target, hit.x, hit.y, hit.z, s.weapon),
        pushNs = scored ? Math.max(knockbackNs, TARGET_FALL_NS) : knockbackNs;
      // a shelter whose pane this shot broke stays standing: the glass took the shot. So does one it met where a pane is
      // out, whether a shot before broke it or this one did a frame ago: it went through the opening (#3057)
      const placementId = this.g.propPlacementId?.(hit.target) ?? null,
        throughGlass =
          placementId !== null &&
          (placementId === this.glassPlacement || this.g.glass?.brokenPaneAt(hit.x, hit.y, hit.z) === placementId);
      movedProp =
        !throughGlass && (!isTarget || scored || fellsTarget(knockbackNs) || !!this.g.physics?.isLoose(hit.target));
      if (movedProp)
        this.g.physics?.knockProp(
          hit.target,
          hit.x,
          hit.y,
          hit.z,
          hit.dx * pushNs,
          pushNs * KNOCKBACK_UP_SHARE,
          hit.dz * pushNs,
        );
    } else if (splat) {
      // a box placed while you play keeps the mark on its model, which takes it away with it: not left in the air
      const block = hit.kind === HitKind.WALL && hit.target >= 0 ? this.g.blockMesh?.(hit.target) : null;
      if (block) fx.splatOn(block, hit, splatM, colour, s.seed);
      else fx.splat(hit, splatM, colour, s.seed);
    }
    // a stream with a flare of its own (a bass box's) ticks at most once a FLARE_MARK_S, and its shards not at all: held
    // on someone, twenty a second would be a chime's run
    if ((person || car) && s.isMine && !s.isShard && (!s.flare || this.flareMarkS <= 0)) {
      if (s.flare) this.flareMarkS = FLARE_MARK_S;
      this.mark(isHead);
    }
    // a heavy shot holds the picture on whatever it moves: a person, a car or a prop it knocks (a prop has no head),
    // not a range target that stays standing
    if (person || car || movedProp) {
      const holdS = hitStopOf(knockbackNs * (isHead ? HEAD_THROW_K : 1));
      if (holdS > 0) this.g.holdPicture(holdS);
    }
    if (!weapon.blastM) return;
    const near = this.g.game.ride ?? this.g.player,
      shake = blastShake(Math.hypot(hit.x - near.x, hit.z - near.z));
    if (shake > 0) this.g.shake(shake);
    const { push, hips } = this;
    for (const n of crowd.npcs) {
      if (n === person) continue;
      // someone lying in it is jolted away from its middle, from where the body lies: a victim of the blast, as anyone
      // it hits
      if (n.down) {
        if (this.g.ragdolls.hipsOf(n, hips) && blastPush(hit.x, hit.z, weapon.blastM, hips.x, hips.z, push)) {
          if (isYourCrime) this.g.shotPerson?.(n, s.isCrime, true);
          this.hurtLying(n, ammo, hpLossOf(knockbackNs * BLAST_SHARE), s.isMine);
          this.joltLying(
            n,
            ammo,
            push.dx,
            push.dz,
            knockbackNs * BLAST_SHARE,
            isYourCrime ? JoltBy.YOUR_SHOT : JoltBy.OTHER,
          );
        }
        continue;
      }
      if (!blastPush(hit.x, hit.z, weapon.blastM, n.x, n.z, push)) continue;
      if (isYourCrime) this.g.shotPerson?.(n, s.isCrime, true);
      this.hitPerson(
        n,
        s.isMine,
        ammo,
        push.dx,
        push.dz,
        hit.y + 1,
        knockbackNs * BLAST_SHARE,
        weapon.splatM,
        colour,
        rnd(),
      );
      this.mark();
    }
    for (const c of this.world.cars)
      if (c !== car && c !== this.sittingIn && blastPush(hit.x, hit.z, weapon.blastM, c.x, c.z, push))
        this.hitCar(c, ammo, push.dx, push.dz, knockbackNs * BLAST_SHARE, sized.damage * share * BLAST_SHARE);
    const spatter = effectOf(ammo, EffectKind.SPATTER);
    if (spatter) this.spatter(hit, weapon, spatter.drops, colour, rnd);
  }

  // a friend's shot landed (fireFriends): only its paint, where it stays put, and its blast's spatter. It hurts, knocks,
  // dents, punctures, drops a fotangel on and moves nothing: each game's people, cars and props are its own, and a hit
  // on another player waits for the room's host to settle it (#1305)
  private landFriends(s: FlyingShot, hit: ShotHit, splatM: number, colour: string) {
    const { fx } = this.g,
      rnd = this.friendsRnd,
      weapon = gunAt(s.weapon),
      ammo = AMMOS[s.ammo];
    if (effectOf(ammo, EffectKind.SPIKES)) return;
    if (splatM > 0) {
      const car = hit.kind === HitKind.CAR ? this.world.cars[hit.target] : null,
        board =
          hit.kind === HitKind.PROP && this.g.physics?.isTarget(hit.target) ? this.g.targetMesh(hit.target) : null,
        block = hit.kind === HitKind.WALL && hit.target >= 0 ? this.g.blockMesh?.(hit.target) : null;
      if (car) fx.splatOn(car.mesh, hit, splatM, colour, s.seed);
      else if (board) fx.splatOn(board, hit, splatM, colour, s.seed);
      else if (block) fx.splatOn(block, hit, splatM, colour, s.seed);
      else if (hit.kind === HitKind.GROUND || hit.kind === HitKind.WALL) fx.splat(hit, splatM, colour, s.seed);
    }
    const spatter = weapon.blastM ? effectOf(ammo, EffectKind.SPATTER) : undefined;
    if (spatter) this.spatter(hit, weapon, spatter.drops, colour, rnd);
  }

  // a blast's spatter: `drops` splats of `colour` on the ground round the hit, out to the blast's radius, rolled from
  // `rnd` (the game's, or friends' shots' own stream)
  private spatter(hit: ShotHit, weapon: Weapon, drops: number, colour: string, rnd: Rnd) {
    for (let i = 0; i < drops; i++) {
      const a = rnd() * Math.PI * 2,
        reach = weapon.blastM * (DROP_REACH_K[0] + rnd() * (DROP_REACH_K[1] - DROP_REACH_K[0])),
        x = hit.x + Math.cos(a) * reach,
        z = hit.z + Math.sin(a) * reach;
      this.g.fx.splat(
        { kind: HitKind.GROUND, x, y: this.g.world.groundAt(x, z), z, nx: 0, ny: 1, nz: 0 },
        weapon.splatM * (DROP_SIZE_K[0] + rnd() * (DROP_SIZE_K[1] - DROP_SIZE_K[0])),
        colour,
        rnd(),
      );
    }
  }

  // tells you a shot landed on someone or something that counts, however far off it was
  private mark(isHead = false) {
    this.markedHits++;
    this.g.sounds.marked(isHead);
    this.markS = HIT_MARK_S;
    if (!isHead) return;
    this.punch = Math.max(this.punch, GUN_FEEL.PUNCH_K);
    this.headshots++;
    this.headMarkS = HEAD_MARK_S;
    // each headshot kicks the ring again, in a burst too: the class comes off, a layout, and it goes back on
    this.crosshair.classList.remove('head');
    void this.crosshair.offsetWidth;
    this.crosshair.classList.add('head');
  }

  // a burst tyre, from a shot or a fotangel: one flat per car, and your own says so. True when it burst
  private burst(c: RenderedCar, wheel: Wheel) {
    if (c.flat !== NO_FLAT || this.spared(c)) return false;
    c.flat = wheel;
    if (c === this.g.game.pcar)
      this.g.toast(FLAT_LINES[Math.floor(this.g.rnd() * FLAT_LINES.length)] + ' A tyre is flat.', 3);
    return true;
  }

  /**
   * Those lying on the ground, as the shots meet them (ShotWorld.lying): each knocked-over body from its head to between
   * its feet, as the physics has it now. Written over in place each frame: no garbage
   */
  private syncLying() {
    const bodies = this.g.ragdolls.bodies,
      { npcs } = this.g.crowd,
      { lying } = this;
    let k = 0;
    if (bodies)
      for (const b of bodies) {
        const person = npcs.indexOf(b.npc);
        if (person < 0) continue;
        const p = b.shown, // as drawn this frame, so a shot meets them where they are seen
          l = lying[k] ?? { person: 0, headX: 0, headY: 0, headZ: 0, feetX: 0, feetY: 0, feetZ: 0, radiusM: 0 };
        lying[k] = l;
        l.person = person;
        l.headX = p[HEAD * 3];
        l.headZ = p[HEAD * 3 + 2];
        l.feetX = (p[L_FOOT * 3] + p[R_FOOT * 3]) / 2;
        l.feetZ = (p[L_FOOT * 3 + 2] + p[R_FOOT * 3 + 2]) / 2;
        l.headY = p[HEAD * 3 + 1];
        l.feetY = (p[L_FOOT * 3 + 1] + p[R_FOOT * 3 + 1]) / 2;
        l.radiusM = LYING_RADIUS_M * b.r.scale;
        k++;
      }
    lying.length = k;
    this.world.lying = k ? lying : undefined;
  }

  // a fighter lying down, with health left, takes a hit that knocks or throws as health, as one standing does; the blow
  // that takes the last of it leaves them utslagen where they lie, and drops what a knock-out drops when it was yours
  private hurtLying(n: Npc, ammo: Ammo, hpLoss: number, byYou: boolean) {
    if (!n.fighter || !(effectOf(ammo, EffectKind.KNOCK) || effectOf(ammo, EffectKind.THROW))) return;
    if (damageFighter(n.fighter, hpLoss)) this.g.ragdolls.knockedOutLying(n, byYou);
  }

  // a shot or a blast that meets n lying on the ground (#2909): the body jolted along (dx, dz), by its push (N·s), from
  // an ammo that knocks or throws someone standing. `by`: your gun's shot or blast, a crime already (shotPerson), or
  // nobody's (a toy's, another player's, a bot's)
  private joltLying(n: Npc, ammo: Ammo, dx: number, dz: number, pushNs: number, by: JoltBy) {
    if (effectOf(ammo, EffectKind.KNOCK) || effectOf(ammo, EffectKind.THROW))
      this.g.ragdolls.nudge(n, dx, dz, downJoltMsOf(pushNs), by);
  }

  // the ammo's effects on a person; (dx, dz): the way the hit pushes them, a unit vector along the ground. `byYou`: your
  // own shot, not another player's, so what a knock-down drops is yours (Ragdolls.push)
  private hitPerson(
    n: Npc,
    byYou: boolean,
    ammo: Ammo,
    dx: number,
    dz: number,
    y: number,
    knockbackNs: number,
    splatM: number,
    colour: string,
    turn: number,
    isHead = false, // a headshot: more of each effect (HEAD_*_K)
    shotNs = knockbackNs, // the whole shot's push (N·s), before a rain's share: whether a knock stumbles them
    hpLoss = hpLossOf(knockbackNs, isHead), // what a fighter loses (HP): a blast's by its push
  ) {
    const { fx, crowd, ragdolls } = this.g;
    // a fighter (the arena's Halmgubben) takes the hit as health, by its push, from an ammo that knocks or throws; the hit
    // that floors them throws them down utslagen, and then only its splat shows
    const isFloored =
      !!n.fighter &&
      !!(effectOf(ammo, EffectKind.KNOCK) || effectOf(ammo, EffectKind.THROW)) &&
      damageFighter(n.fighter, hpLoss);
    if (isFloored) ragdolls.push(n, dx, dz, FIGHTER.UTSLAGEN_THROW_MS, byYou);
    for (const e of ammo.effects) {
      if (isFloored && e.kind !== EffectKind.SPLAT) continue;
      switch (e.kind) {
        case EffectKind.SPLAT:
          if (e.onPeople) {
            const mesh = this.g.meshOf(n);
            if (mesh) fx.splatOnPerson(mesh, dx, dz, y, splatM * e.sizeK, colour, turn, isHead);
          }
          break;
        case EffectKind.STARE:
          crowd.stare(n, 0.1, e.s * (isHead ? HEAD_STARE_K : 1));
          break;
        case EffectKind.THROW:
          if (staggers(knockbackNs * (isHead ? HEAD_THROW_K : 1))) {
            this.stagger(n, dx, dz);
            break;
          }
          if (
            !ragdolls.push(
              n,
              dx,
              dz,
              (PANG_THROW_MS + knockbackNs * PANG_THROW_MS_PER_NS) * (isHead ? HEAD_THROW_K : 1),
              byYou,
            )
          ) {
            // too many down already: they are only knocked a step back
            n.x += dx * PANG_STEP_BACK_M;
            n.z += dz * PANG_STEP_BACK_M;
            break;
          }
          this.punch = Math.max(this.punch, GUN_FEEL.PUNCH_K); // a throw punches the view, as a headshot does
          break;
        case EffectKind.KNOCK:
          // a heavy hit tips them over even mid-stumble
          if (knocksDown(knockbackNs * (isHead ? HEAD_THROW_K : 1)) && ragdolls.push(n, dx, dz, KNOCK_DOWN_MS, byYou))
            break;
          // too light a hit (an RC toy's pellet) only splats and stares: no stumble
          if (!stumbles(shotNs * (isHead ? HEAD_THROW_K : 1))) break;
          // a stream of light hits (the Minigun's) keeps one stumble going rather than starting it over, which would push
          // them back a step every hit
          if (!this.staggering.some(s => s.npc === n)) this.stagger(n, dx, dz);
          break;
        case EffectKind.DANCE:
          if (this.dancers.some(d => d.npc === n)) break;
          crowd.stare(n, 0.1, e.s * (isHead ? HEAD_DANCE_K : 1)); // stops them where they are
          this.dancers.push({ npc: n, leftS: e.s * (isHead ? HEAD_DANCE_K : 1) });
          break;
      }
    }
  }

  // the cars a crash spares (crashes.ts): Plåt-Pelle's for sale, which also stand still, and the one you drive in god mode
  private spared(c: RenderedCar) {
    return c.saleKr > 0 || (this.g.god && c === this.g.game.pcar);
  }

  // the ammo's effects on a car: its damage, and a slide when the push beats its brakes
  private hitCar(c: RenderedCar, ammo: Ammo, dx: number, dz: number, knockbackNs: number, damage: number) {
    if (this.spared(c)) return;
    if (effectOf(ammo, EffectKind.DAMAGE)) damageCar(c, damage);
    if (!effectOf(ammo, EffectKind.SHOVE) || !slideCar(c, dx, dz, knockbackNs)) return;
    pushBodyOut(c, this.world.collide); // or shot by shot it would go through a wall, as a car shoved by a crash (cars.ts)
    this.g.placeCar(c);
  }

  // what the fotanglar on the ground do to who comes by
  private stepSpikes(dt: number) {
    const { game, player, crowd, fx, cars } = this.g,
      { spikes, limping, spikeWorld } = this;
    this.spikeHurtS -= dt;
    // you, on foot and on the ground: a jump clears them
    spikeWorld.walker = !game.ride && player.y <= 0 ? player : null;
    const step = stepSpikes(spikes, dt, spikeWorld, this.spikeStep);
    // a car that rolls over one gets a flat tyre, the police's and your own too; one flat per car
    for (let n = 0; n < step.cars.length; n++) this.burst(cars[step.cars[n]], step.wheels[n]);
    for (const i of step.people) {
      const n = crowd.npcs[i];
      if (limping.some(l => l.npc === n)) continue;
      limping.push({ npc: n, leftS: LIMP_S, speed: n.speed });
      n.speed *= LIMP_SPEED;
      // a fighter (the arena's Halmgubbar) also loses health to one, as you do, as the arena moves him, not his speed;
      // the step that floors him trips him over forwards, utslagen
      if (n.fighter && damageFighter(n.fighter, SPIKE_HURT_HP))
        this.g.ragdolls.push(n, Math.sin(n.h), -Math.cos(n.h), FIGHTER.UTSLAGEN_THROW_MS);
    }
    if (step.walker && this.spikeHurtS <= 0) {
      this.spikeHurtS = SPIKE_HURT_EVERY_S;
      this.g.hurtPlayer(SPIKE_HURT_HP);
      this.g.toast('”Aj! Fotanglar!”', 2);
    }
    if (step.changed) fx.drawSpikes(spikes);
    // limping is drawn over the crowd's own pose: a hop on one foot, and their speed back when it wears off
    for (let i = limping.length - 1; i >= 0; i--) {
      const l = limping[i];
      l.leftS -= dt;
      if (l.leftS <= 0 || !crowd.npcs.includes(l.npc)) {
        l.npc.speed = l.speed;
        limping.splice(i, 1);
        continue;
      }
      const mesh = this.g.meshOf(l.npc);
      if (l.npc.down || !mesh) continue;
      this.hopFromGround(mesh, Math.abs(Math.sin(this.g.now() * Math.PI * LIMP_HOP_HZ)) * LIMP_HOP_M);
      mesh.legs[0].rotation.x = -1.1; // one foot held up
    }
  }

  // a hop is set from the ground where they're drawn: this runs every frame, after render/pedestrian-meshes.ts has
  // placed them on it
  private hopFromGround(mesh: { position: { x: number; y: number; z: number } }, hopM: number) {
    mesh.position.y = this.g.world.groundAt(mesh.position.x, mesh.position.z) + hopM;
  }

  // dancing is drawn over the crowd's own pose: they spin and hop where they stand
  private dance(dt: number) {
    const t = this.g.now();
    for (let i = this.dancers.length - 1; i >= 0; i--) {
      const d = this.dancers[i];
      d.leftS -= dt;
      if (d.leftS <= 0 || d.npc.down || !this.g.crowd.npcs.includes(d.npc)) {
        this.dancers.splice(i, 1);
        continue;
      }
      const mesh = this.g.meshOf(d.npc);
      if (!mesh) continue;
      mesh.rotation.y = t * DANCE_SPIN_RADS;
      this.hopFromGround(mesh, Math.abs(Math.sin(t * Math.PI * DANCE_HOP_HZ)) * DANCE_HOP_M);
    }
  }

  // a light hit: they stumble back along (dx, dz) and stop to look; another hit while they stumble starts it again
  /** `n` flinches and steps back along (dx, dz), as a light hit makes them (melee's shove too) */
  stagger(n: Npc, dx: number, dz: number) {
    let s = this.staggering.find(e => e.npc === n);
    if (!s) {
      s = { npc: n, leftS: 0, hopS: 0, dx: 0, dz: 0 };
      this.staggering.push(s);
    }
    s.leftS = STAGGER_S;
    s.hopS = 0;
    s.dx = dx;
    s.dz = dz;
    this.g.crowd.stare(n, 0.1, STAGGER_STARE_S);
  }

  /**
   * On each of the game's steps, after the crowd's: moves the stumbling back, quick at first and slowing. A step's move,
   * so the pedestrians' drawing smooths it between steps as it does their walk; moved every frame, it would show a frame
   * late and only partly.
   */
  stepStumbles(dt: number) {
    for (let i = this.staggering.length - 1; i >= 0; i--) {
      const s = this.staggering[i];
      s.leftS -= dt;
      if (s.leftS <= 0 || s.npc.down || !this.g.crowd.npcs.includes(s.npc)) {
        this.staggering.splice(i, 1);
        continue;
      }
      const t = 1 - s.leftS / STAGGER_S,
        step = ((2 * (1 - t)) / STAGGER_S) * STAGGER_BACK_M * dt; // over the stumble these add up to about STAGGER_BACK_M
      s.npc.x += s.dx * step;
      s.npc.z += s.dz * step;
    }
  }

  // the stumbles' hop, drawn over the crowd's own pose every frame
  private hopStumbles(dt: number) {
    for (const s of this.staggering) {
      const mesh = this.g.meshOf(s.npc);
      if (s.npc.down || !mesh) continue;
      s.hopS = Math.min(s.hopS + dt, STAGGER_S); // by the frame, not the step: on a 144 Hz screen the step's clock would hold each height for two frames
      this.hopFromGround(mesh, Math.sin((Math.PI * s.hopS) / STAGGER_S) * STAGGER_HOP_M);
    }
  }
}
