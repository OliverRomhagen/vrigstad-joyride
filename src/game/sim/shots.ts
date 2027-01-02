// Shots (#17): the weapons, how a shot flies and what it hits. A proof of concept for trying weapons
// and ammo side by side: the weapon decides how a shot is delivered, the ammo (./ammo.ts) what it does on landing.
// Plain data and functions: no three.js, no DOM.
import { CarMode } from '#game/cars';
import { BUS_SHELTER } from '#world/furniture/definitions';
import { AmmoId, type AmmoRule } from './ammo';
import { bodyRadius, type CarBody, nearestOnSpine, PERSON_RADIUS_M } from './car-body';
import { buildKey, GUN_BUILDS, type GunBuild, type GunTraits, gunTraits, TYSTA_TORA_BUILD } from './gun-builds';
import { type GunStats, gunStats } from './gun-stats';
import { type Home, type HomingSpec, lockHome, steerHome } from './homing';
import { type StandingTarget, SurfaceKind } from './physics-world';
import { shotOf } from './splat';

// the ids live in weapon-id.ts, so the builds can name them while the weapons read the builds (gunTraits)
import { WeaponId } from './weapon-id';

export { WeaponId };

/** How a weapon delivers its shots, and which ammo it fires (AmmoRule: null for every ammo any weapon fires). */
export interface Weapon extends AmmoRule {
  id: WeaponId;
  name: string;
  speedMs: number; // muzzle speed
  coolS: number; // between shots
  auto: boolean; // fires for as long as the trigger is held
  pellets: number; // shots per pull
  burst: number; // times a pull fires, BURST_GAP_S apart, before the weapon waits coolS: 1 for once
  spreadRad: number; // each shot leaves within this angle of the aim
  shotMassKg: number; // what a shot weighs, at the game's scale, not a real bullet's: times speedMs, the push its hit gives (knockbackOf)
  damage: number; // what a hit does to a car's damage, with an ammo that damages (EffectKind.DAMAGE)
  splatM: number; // radius of the mark a hit leaves
  blastM: number; // a hit also reaches everyone within this radius; 0 for none
  bounces: number; // how many times a shot bounces off the ground, a wall or a car before it stops
  thrown: boolean; // lobbed by hand, not fired
  fuseS: number; // it goes off this long after it leaves, wherever it is by then, or at once on a person; until then it only bounces and lies. 0 for none
  shotM: number; // the radius it is drawn with
  streakM: number; // its paintball is drawn stretched this long along its flight: for a shot too fast to see round. 0 for round
  scope: number; // aiming looks through a scope that magnifies this many times; 0 for none
  // a shot that comes this near a person or a car, or tops a lob (SCATTER_LOB_M), splits into scatterInto smaller
  // ones that rain on, out and down: the Ärtpuffra's twist. 0 for never
  scatterNearM: number;
  scatterInto: number;
  suppressed?: true; // a shot leaves no puff at the muzzle and no streak, and no bang: it is heard only close by (isLoudShot)
  twoHanded?: true; // a long gun or the minigun, too big for one hand: the other comes up under it while it's raised (#1077)
  hook?: true; // it fires a hook on a line, which reels you to where it catches (sim/hook.ts), not a paintball
}

/**
 * A built gun's numbers, from its parts (gun-stats.ts): its shot (shotOf) and what else its parts set. A weapon with no
 * build, or one whose parts refuse to go together, throws here, so the game fails as it loads instead of firing a gun
 * nobody built.
 */
function statsOf(id: WeaponId, build: GunBuild | undefined = GUN_BUILDS[id]): GunStats {
  if (!build) throw new Error(`Weapon ${id} has no build`);
  const { stats, refusal } = gunStats(build);
  if (!stats) throw new Error(`Weapon ${id}'s build is refused: ${refusal}`);
  return stats;
}

/** A built gun's row in WEAPONS, but for what no part sets (its name, its ammo, and the throwables' fields). */
function built(id: WeaponId, build = GUN_BUILDS[id]) {
  return partsRow(statsOf(id, build), gunTraits(build));
}

/** The fields of a weapon's row that a build's parts set: its numbers, and what its parts' traits do to its shot. */
function partsRow({ splat, auto, bounces, scope, scatterNearM, twoHanded }: GunStats, traits: GunTraits) {
  return {
    ...shotOf(splat),
    auto,
    bounces,
    scope,
    scatterNearM,
    ...(twoHanded && { twoHanded: true as const }), // left out, not false, for a one-handed gun (`'twoHanded' in`)
    // a suppressor's shot draws no streak that gives away where it came from, and makes no bang (isLoudShot)
    ...(traits.suppressed && { streakM: 0, suppressed: true as const }),
  };
}

/** Tysta Tora's scope, stronger than its parts': no part sets it */
const TYSTA_TORA_SCOPE = 12;

/**
 * How big each gun's shot in flight is drawn, as the real gun's calibre (mm across): the paint gun's .68 paintball, a
 * pea for the pea shooters, and the bore of the gun each is modelled on (the Kpisten's m/45 9 mm, the Ak 5's 5.56 for
 * Repan, the Älgstudsare's 9.3×62, a minigun's 7.62, 00 buckshot, an air rifle's 4.5). Only its look: what it hits and how
 * hard is its blot's (splatM, its push) and, on a Halmgubbe, its gun's (sim/fighter.ts FIGHTER_HP_BY_WEAPON). A gun
 * not here, the thrown ones and the toys' shots, keeps the size its blot gives it (shotM)
 */
export const CALIBRE_MM_BY_WEAPON: Partial<Record<WeaponId, number>> = {
  [WeaponId.ARTPUFFRA]: 8,
  [WeaponId.GULDARTPUFFRA]: 8,
  [WeaponId.PICKADOLL]: 17.3,
  [WeaponId.KPISTEN]: 9,
  [WeaponId.REPAN]: 5.56,
  [WeaponId.HAGELBOSSA]: 8.4,
  [WeaponId.LUFTGEVAR]: 4.5,
  [WeaponId.ALGSTUDSARE]: 9.3,
  [WeaponId.TYSTA_TORA]: 9.3,
  [WeaponId.MINIGUN]: 7.62,
};

/**
 * The pistol ladder from #17, a scatter gun, the village-built bazooka, a minigun, a legendary, a pistol that fires as
 * fast as a real one, two rifles with a scope and two throwables. The guns with a build (GUN_BUILDS) take their numbers
 * from its parts.
 */
export const WEAPONS = [
  // its seven peas rain near a target: the twist
  {
    id: WeaponId.ARTPUFFRA,
    name: 'Ärtpuffra',
    ...built(WeaponId.ARTPUFFRA),
    blastM: 0,
    thrown: false,
    fuseS: 0,
    ammo: null,
  },
  // near the Luftgevär's crispness, under it so the scoped rifle is still the step up: at 84 m/s a shot hung in the air
  // long enough to lead a mover by a body's width, which played loose. The lob is the pea guns' to keep
  {
    id: WeaponId.PICKADOLL,
    name: 'Pickadoll',
    ...built(WeaponId.PICKADOLL),
    blastM: 0,
    thrown: false,
    fuseS: 0,
    ammo: null,
  },
  // three at a pull, as fast as the Pickadoll's
  { id: WeaponId.KPISTEN, name: 'Kpisten', ...built(WeaponId.KPISTEN), blastM: 0, thrown: false, fuseS: 0, ammo: null },
  // Förrådet's carbine: a steady automatic, accurate at middle range, where the minigun sprays close up
  { id: WeaponId.REPAN, name: 'Repan', ...built(WeaponId.REPAN), blastM: 0, thrown: false, fuseS: 0, ammo: null },
  // its pellets work close up: the gain is the feel, a crack and not a lob
  {
    id: WeaponId.HAGELBOSSA,
    name: 'Hagelbössa',
    ...built(WeaponId.HAGELBOSSA),
    blastM: 0,
    thrown: false,
    fuseS: 0,
    ammo: null,
  },
  // a fast shot, so the stream reads as a line of streaks
  { id: WeaponId.MINIGUN, name: 'Minigun', ...built(WeaponId.MINIGUN), blastM: 0, thrown: false, fuseS: 0, ammo: null },
  // the legendary one from #17: the weakest gun, but its peas bounce, and home on what they fly towards: its build's
  // super scope homes them (gun-builds.ts). Homing pays for itself: three bounces where it had twelve, and a slower
  // trigger. Its blot is just over STAGGER_BELOW_NS, so a body hit still throws, as at its tuned 12 N·s
  {
    id: WeaponId.GULDARTPUFFRA,
    name: 'Guldärtpuffran',
    ...built(WeaponId.GULDARTPUFFRA),
    blastM: 0,
    thrown: false,
    fuseS: 0,
    ammo: null,
  },
  // rifles with a scope: slow to fire, and they go where the cross is. The air rifle is the gentle one: a 0.51 m blot
  // kept its old 24 N·s, but read too big for an air rifle in the playtest, where 0.35 m looked right. Its push follows
  // the blot down, so a body hit now staggers instead of throwing; 0.36 m, which looks the same, keeps a headshot just
  // over STAGGER_BELOW_NS, so the scope still pays: 8.6 N·s, 12.9 on the head
  {
    id: WeaponId.LUFTGEVAR,
    name: 'Luftgevär',
    ...built(WeaponId.LUFTGEVAR),
    blastM: 0,
    thrown: false,
    fuseS: 0,
    ammo: null,
  },
  // the sniper of #17: a moose rifle, its blot the 200 N·s it was tuned to
  {
    id: WeaponId.ALGSTUDSARE,
    name: 'Älgstudsare',
    ...built(WeaponId.ALGSTUDSARE),
    blastM: 0,
    thrown: false,
    fuseS: 0,
    ammo: null,
  },
  // Kaparen's own (?character=kaparen, #1484): the club's Älgstudsare he took to the woods, blacked over, with a suppressor and
  // a stronger scope. The same blot, slower in flight and to fire again for the suppressor. Its shot draws no streak, and
  // is heard only close by
  {
    id: WeaponId.TYSTA_TORA,
    name: 'Tysta Tora',
    // the Älgstudsare's parts and a suppressor (TYSTA_TORA_BUILD), so it hits as that does even when that is retuned,
    // and is quiet for its part, as any gun with a suppressor is
    ...built(WeaponId.TYSTA_TORA, TYSTA_TORA_BUILD),
    blastM: 0,
    thrown: false,
    fuseS: 0,
    scope: TYSTA_TORA_SCOPE,
    ammo: null,
  },
  // Kaparen's boarding hook (?character=kaparen, #1494): a grappling hook on a line of baler twine, welded from a speargun
  // and a tractor's winch. It doesn't splat or hurt: where it catches, it reels him there (sim/hook.ts)
  {
    id: WeaponId.ENTRAHAKEN,
    name: 'Entrahaken',
    speedMs: 45,
    coolS: 0.6,
    auto: false,
    pellets: 1,
    burst: 1,
    spreadRad: 0,
    shotMassKg: 0.05,
    damage: 0,
    splatM: 0,
    blastM: 0,
    bounces: 0,
    thrown: false,
    fuseS: 0,
    shotM: 0.07,
    streakM: 0,
    scope: 0,
    scatterNearM: 0,
    scatterInto: 0,
    ammo: [AmmoId.GEGGA], // one ammo, so the wheel shows no fan for it: what it shoots doesn't splat, so ammo changes nothing
    hook: true,
  },
  // throwables (#17): lobbed by hand
  {
    id: WeaponId.GRANAT,
    name: 'Granat',
    speedMs: 15,
    coolS: 0.9,
    auto: false,
    pellets: 1,
    burst: 1,
    spreadRad: 0.01,
    shotMassKg: 8,
    damage: 6,
    splatM: 1.8,
    blastM: 5,
    bounces: 6,
    thrown: true,
    fuseS: 2.2,
    shotM: 0.13,
    streakM: 0,
    scope: 0,
    scatterNearM: 0,
    scatterInto: 0,
    ammo: null,
  },
  {
    id: WeaponId.FOTANGLAR,
    name: 'Fotanglar',
    speedMs: 11,
    coolS: 1,
    auto: false,
    pellets: 7,
    burst: 1,
    spreadRad: 0.16,
    shotMassKg: 0,
    damage: 0,
    splatM: 0,
    blastM: 0,
    bounces: 0,
    thrown: true,
    fuseS: 0,
    shotM: 0.1,
    streakM: 0,
    scope: 0,
    scatterNearM: 0,
    scatterInto: 0,
    ammo: [AmmoId.FOTANGLAR],
  },
] as const satisfies readonly Weapon[];

/** how each weapon's shots home, from its build's parts, by index (gunAt): none for most */
const HOMING_BY_WEAPON: (HomingSpec | undefined)[] = WEAPONS.map(
  w => gunTraits(w.id === WeaponId.TYSTA_TORA ? TYSTA_TORA_BUILD : GUN_BUILDS[w.id]).homing,
);
/** whether the shots of the weapon at `weapon` (gunAt) home on a target: the Guldärtpuffran's peas */
export const shotsHome = (weapon: number) => HOMING_BY_WEAPON[weapon] !== undefined;
/** how the shots of the weapon at `weapon` (gunAt) home, or undefined for one whose shots fly straight */
export const homingOf = (weapon: number): HomingSpec | undefined => HOMING_BY_WEAPON[weapon];
/** whether firing `weapon` is a shot, a crime for whoever sees it (DeedKind.SHOT): a gun's is; a throw (a grenade, caltrops) and the grappling hook aren't */
export const firesShot = (weapon: Weapon) => !weapon.thrown && !('hook' in weapon);
/** whether firing `weapon` is a loud shot (NoiseKind.SHOT): a gun's is, but one with a suppressor (Tysta Tora's, or one fitted at the gun bench) is quiet */
export const isLoudShot = (weapon: Weapon) => firesShot(weapon) && !('suppressed' in weapon);

// A player's own builds of a gun (the gun bench, #511): each build that isn't its gun's default gets a row of its own,
// made once, after WEAPONS's, so a shot still names its weapon by one index and every rule reads its row as before. The
// rows are this page's own: a room sends no weapon (net/), so nobody else needs them
const FITTED: Weapon[] = [];
const fittedByKey = new Map<string, number>();

/** The weapon at `index`: one of WEAPONS, or past them one of the players' own builds (fitWeapon). */
export function gunAt(index: number): Weapon {
  return index < WEAPONS.length ? WEAPONS[index] : FITTED[index - WEAPONS.length];
}

/**
 * The index (gunAt) of `id` built as `build`: its row in WEAPONS when `build` is its default, else a row made for it,
 * once, with the numbers its parts give and the rest (its name, its ammo) its gun's. Null for a weapon that isn't
 * built from parts, and for a build whose parts refuse to go together.
 */
export function fitWeapon(id: WeaponId, build: GunBuild): number | null {
  const base = WEAPONS.findIndex(w => w.id === id),
    standard = GUN_BUILDS[id];
  if (base < 0 || !standard) return null;
  const key = buildKey(build);
  if (key === buildKey(standard)) return base;
  const fitKey = `${id}:${key}`,
    seen = fittedByKey.get(fitKey);
  if (seen !== undefined) return seen;
  const { stats } = gunStats(build);
  if (!stats) return null;
  // its gun's row, less a two hands and a silence its own parts may not have, with what its parts set over it
  const { twoHanded: _twoHanded, suppressed: _suppressed, ...rest }: Weapon = WEAPONS[base],
    index = WEAPONS.length + FITTED.length;
  FITTED.push({ ...rest, ...partsRow(stats, gunTraits(build)) });
  HOMING_BY_WEAPON[index] = gunTraits(build).homing;
  fittedByKey.set(fitKey, index);
  return index;
}

/**
 * The index (gunAt) of the weapon `id` in `arsenal`, a player's weapons as indices: your own build's row once one is
 * fitted, not its row in WEAPONS. Undefined for a weapon the arsenal doesn't hold.
 */
export function weaponIn(arsenal: readonly number[], id: string | null): number | undefined {
  // a plain loop: the range's table asks for each of its guns every frame
  for (const i of arsenal) if (gunAt(i).id === id) return i;
  return undefined;
}

export const GRAVITY_MS2 = 9.8;
// a scatter: a shot splits into smaller ones near a target, or at the top of a lob, and they rain on from there
export const SCATTER_LOB_M = 4; // a shot whose arc tops out this high above the ground splits there
const SCATTER_ABOVE_M = 6, // near a target, it splits no higher than this above the ground
  SCATTER_KEEP = 0.5, // the share of the shot's speed the smaller ones keep,
  SCATTER_SPREAD_MS = 3, // plus up to this much every way along the ground,
  SCATTER_DOWN_MS = 2, // and up to this much down
  // it splits by a person or a car only once it has flown this far: a car's length and the scatter's reach, so a pea
  // fired beside a parked car, or by someone you stand next to, flies on rather than raining at the muzzle
  SCATTER_ARMED_M = 7;
export const MUZZLE_M = 1.35; // a shot leaves this far above a grown-up shooter's feet
/** How far above the feet a shot leaves a shooter `sizeK` times a grown-up's size (m): from their own shoulder. */
export const muzzleAboveFeetM = (sizeK: number) => MUZZLE_M * sizeK;
const RANGE_S = 4; // a shot that has hit nothing by then is gone; a bounce starts the count again
/** how much longer than its reach at its gun's speed a pea locked on the range flies: its curve is longer than the line, and one fired from a reversing car leaves slower */
const RANGE_FLIGHT_SPARE = 1.2;
/**
 * How long shot `s` flies before it is gone, having hit nothing: RANGE_S, or for one locked on a range board or moving
 * target, long enough at its gun's speed to cover its homing's reach there (rangeReachM), which is farther than
 * RANGE_S flies (#2690). A lock it lets go of, or one on a person or car, keeps RANGE_S, as a pea in the village does
 */
function flightS(s: Shot, world: ShotWorld, homing: HomingSpec | undefined): number {
  const t = s.home;
  if (!t || !homing?.rangeReachM) return RANGE_S;
  // `includes` compares by identity and makes no closure: this runs on every sub-step of a locked pea
  const onRange = !!world.boards?.includes(t as StandingTarget) || !!world.movers?.includes(t as StandingTarget);
  return onRange ? Math.max(RANGE_S, (RANGE_FLIGHT_SPARE * homing.rangeReachM) / gunAt(s.weapon).speedMs) : RANGE_S;
}
const BOUNCE_KEEP = 0.78, // the share of its speed a shot keeps in a bounce
  THROWN_BOUNCE_KEEP = 0.4, // and a thrown thing, which thuds: it lands near where it was thrown at
  BOUNCE_MIN_MS = 4, // slower than this after a bounce, it stops there
  BOUNCE_CLEAR_M = 0.08; // a bounced shot starts this far off the surface, so it isn't hit again at once
// These checks are a stand-in until the physics world's ray casts take over (#54), so they are kept
// simple and their known limits left: a wall thinner than STEP_M minus twice WALL_PROBE_M, such as a bridge's railing
// (a line), can be passed between two checks; every check tests every person and car; and the line of sight
// (sight) checks every STEP_M, some 640 checks a frame and 1,680 through a scope.
const STEP_M = 0.25; // a shot is checked every this far along its path, so it can't skip through a person
const CAST_STEP_M = 2; // with a world's ray cast, a shot's path is cast in straight pieces this long: its arc bends little over one
const WALL_MAX_M = 9; // houses are taken to be this tall: a shot above it flies over
export const PERSON_TALL_M = 1.85; // a standard person, to the top of the head
const CAR_TALL_M = 1.5;
const HEAD_FROM_K = 0.83, // a hit this share of a person's height up, or higher, is on the head: from 1.54 m on a 1.85 m person
  HEAD_SIDE_M = 0.15; // and no further than this from their middle, across the shot's way: past it is a shoulder
const WALL_PROBE_M = 0.05; // the radius of the circle that feels for a wall
const SLOPE_STEP_M = 0.5; // the ground's slope where a shot lands is read over this distance
// with a ray cast, the ground as drawn is looked for this often along a shot's path, then narrowed down to where the
// path crosses it; the line of sight reaches 420 m, so it looks less often, a curb's length being what it can miss (m)
const DRAWN_GROUND_STEP_M = STEP_M,
  SIGHT_DRAWN_GROUND_STEP_M = 1,
  CROSSING_HALVINGS = 8, // to within 1/256 of a step
  // a shot's step (2 m at most) with both ends this far above the ground as drawn is taken not to dip under it between
  // them: more than a curb or a road lift, and than Rapier's ground is off by. Most of a flight then costs two reads (m)
  STEP_CLEAR_OF_GROUND_M = 1;
const AIM_ROUNDS = 4; // aimAtMoving: the drift and the time in the air settle each other in this many rounds
export const SHOTS_MAX = 256; // in the air at once
export const BURST_GAP_S = 0.06; // between the shots of a burst

/** One shot in the air. Metres and m/s; y is up. */
export interface Shot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ageS: number;
  weapon: number; // index in WEAPONS
  bounced: number; // times it has bounced so far
  lifeS: number; // s since it left, bounces and all: the fuse counts this
  lying: boolean; // a shot with a fuse that has come to rest, waiting for it
  scattered?: boolean; // one of the shots a scatter split into: it doesn't split again
  home?: Home | null; // what a homing shot turns towards (homing.ts), or null for nothing in its sights
  homeUpM?: number; // and how high above that one's feet it aims (m)
  homing?: HomingSpec; // how it homes, its own rather than its weapon's: an RC toy's homing missile (toy-parts.ts)
  burnS?: number; // s it flies on its motor without falling, from when it left: an RC toy's missile
}

/**
 * Someone lying on the ground (knocked over, utslagen), as a shot meets them: a round body `radiusM` thick from their
 * head at (headX, headY, headZ) to between their feet at (feetX, feetY, feetZ) (world m), so one in the air or getting
 * up slopes as they do. `person` is their index in ShotWorld.people.
 */
export interface LyingBody {
  person: number;
  headX: number;
  headY: number;
  headZ: number;
  feetX: number;
  feetY: number;
  feetZ: number;
  radiusM: number;
}

const _toLying = { t: 0, u: 0 };

/**
 * Where along the line from (x0, y0, z0) to (x1, y1, z1), as a share of it and no further than `maxT`, it first comes
 * within a lying body: written to `out` as a hit on that person, its normal from the body's middle line out to the
 * point, and the share returned; null when it meets none of them first.
 */
function lyingHit(
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  lying: readonly LyingBody[],
  maxT: number,
  out: ShotHit,
): number | null {
  let best = -1,
    bestT = maxT;
  for (let i = 0; i < lying.length; i++) {
    const b = lying[i],
      d = closestOnSegments(x0, y0, z0, x1, y1, z1, b.headX, b.headY, b.headZ, b.feetX, b.feetY, b.feetZ, _toLying);
    if (d <= b.radiusM) {
      const t = entryT(x0, y0, z0, x1, y1, z1, b, d, _toLying.t);
      if (t <= bestT) {
        best = i;
        bestT = t;
      }
    }
  }
  if (best < 0) return null;
  const b = lying[best],
    t = bestT,
    px = x0 + (x1 - x0) * t,
    py = y0 + (y1 - y0) * t,
    pz = z0 + (z1 - z0) * t,
    // out from the body's middle line where the shot goes in: back towards the shooter, mostly
    ax = b.feetX - b.headX,
    ay = b.feetY - b.headY,
    az = b.feetZ - b.headZ,
    a2 = ax * ax + ay * ay + az * az,
    u = a2 > 1e-9 ? clamp01(((px - b.headX) * ax + (py - b.headY) * ay + (pz - b.headZ) * az) / a2) : 0,
    nx = px - (b.headX + ax * u),
    ny = py - (b.headY + ay * u),
    nz = pz - (b.headZ + az * u),
    len = Math.hypot(nx, ny, nz),
    sx = x1 - x0,
    sy = y1 - y0,
    sz = z1 - z0,
    sLen = Math.hypot(sx, sy, sz) || 1,
    flat = Math.hypot(x1 - x0, z1 - z0);
  out.x = px;
  out.y = py;
  out.z = pz;
  out.dx = flat > 1e-6 ? (x1 - x0) / flat : 0;
  out.dz = flat > 1e-6 ? (z1 - z0) / flat : -1;
  // dead on the middle line (a shot from right above, say): straight back along the shot
  if (len > 1e-6) surface(out, HitKind.PERSON, b.person, nx / len, ny / len, nz / len);
  else surface(out, HitKind.PERSON, b.person, -sx / sLen, -sy / sLen, -sz / sLen);
  return t;
}

// the share of the way along P0–P1 where it goes into body b, having come within `d` of its middle line at share `t`:
// back from there by how far it travels inside the round body to that point, along the part of its way across the body
function entryT(
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  b: LyingBody,
  d: number,
  t: number,
): number {
  const sx = x1 - x0,
    sy = y1 - y0,
    sz = z1 - z0,
    sLen = Math.hypot(sx, sy, sz);
  if (sLen < 1e-9) return t;
  const ax = b.feetX - b.headX,
    ay = b.feetY - b.headY,
    az = b.feetZ - b.headZ,
    aLen = Math.hypot(ax, ay, az) || 1,
    along = (sx * ax + sy * ay + sz * az) / (sLen * aLen), // the cosine between the shot and the body
    across = Math.sqrt(Math.max(1e-6, 1 - along * along)), // the share of the shot's way that crosses the body
    inM = Math.sqrt(Math.max(0, b.radiusM * b.radiusM - d * d)) / across;
  return Math.max(0, t - inM / sLen);
}

/**
 * How near the segments P0–P1 and Q0–Q1 come (m), with where along each, as shares, in `out` (t on P, u on Q): the
 * usual closest points of two segments, clamped to their ends.
 */
function closestOnSegments(
  px0: number,
  py0: number,
  pz0: number,
  px1: number,
  py1: number,
  pz1: number,
  qx0: number,
  qy0: number,
  qz0: number,
  qx1: number,
  qy1: number,
  qz1: number,
  out: { t: number; u: number },
): number {
  const dx = px1 - px0,
    dy = py1 - py0,
    dz = pz1 - pz0,
    ex = qx1 - qx0,
    ey = qy1 - qy0,
    ez = qz1 - qz0,
    rx = px0 - qx0,
    ry = py0 - qy0,
    rz = pz0 - qz0,
    a = dx * dx + dy * dy + dz * dz,
    e = ex * ex + ey * ey + ez * ez,
    f = ex * rx + ey * ry + ez * rz;
  let t = 0,
    u = 0;
  if (a <= 1e-12) u = e > 1e-12 ? clamp01(f / e) : 0;
  else {
    const c = dx * rx + dy * ry + dz * rz;
    if (e <= 1e-12) t = clamp01(-c / a);
    else {
      const b = dx * ex + dy * ey + dz * ez,
        den = a * e - b * b;
      t = den > 1e-12 ? clamp01((b * f - c * e) / den) : 0;
      u = (b * t + f) / e;
      if (u < 0) {
        u = 0;
        t = clamp01(-c / a);
      } else if (u > 1) {
        u = 1;
        t = clamp01((b - c) / a);
      }
    }
  }
  out.t = t;
  out.u = u;
  return Math.hypot(rx + dx * t - ex * u, ry + dy * t - ey * u, rz + dz * t - ez * u);
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** What a shot can hit. */
export interface ShotWorld {
  groundAt(x: number, z: number): number;
  /** pushes the circle `o` (radius r, m) out of any house it overlaps, true on contact: BuildingIndex.collide */
  collide(o: { x: number; z: number }, r: number): boolean;
  /**
   * who stands in the way: `scale` is their size, 1 for the standard person; `down` ones lie on the ground, and are hit
   * only as `lying` has them
   */
  people: readonly { x: number; z: number; scale: number; down?: boolean }[];
  /** those of `people` lying on the ground, as their bodies lie: a shot or the line of sight meets them there */
  lying?: readonly LyingBody[];
  cars: readonly CarBody[];
  /** the car in `cars` whose body is passed through: the one a shot left, which stepShot keeps only until it first bounces; null for none */
  passCar?: CarBody | null;
  /** the range's moving targets where they are now, in MOVING_TARGETS' order, which a homing shot follows; none without a physics world */
  movers?: readonly StandingTarget[];
  /** the range's standing boards, in rangeTargets()' order, and whether each is knocked over, which a homing shot skips */
  boards?: readonly StandingTarget[];
  /**
   * What the straight line from (x0, y0, z0) to (x1, y1, z1) meets first, written to `out`, or null: a physics world's
   * ray cast (Rapier's, shot-physics.ts). With it, shots and the line of sight ask it instead of the checks below,
   * and the ground as drawn still stops a shot it would let through. Without it, before Rapier's world has loaded or
   * when it failed to, those checks find the hit.
   */
  cast?(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, out: ShotHit): ShotHit | null;
  /**
   * you, standing on foot, for a shot that can hit you (an arena bot's): a person's upright body at (x, z), from `baseY`
   * up, `tallM` tall and `radiusM` round. A hit on you is a PERSON with the target YOU_TARGET. Null for every other shot
   */
  you?: { x: number; z: number; baseY: number; tallM: number; radiusM: number } | null;
  /**
   * whether `hit`, on a prop, is in an opening a shot flies on through (flyOnThrough): a bus shelter's frame where a
   * pane is out, or whole but broken by the shot on its way (#3057). Only flightPath asks it, for a throw's aim arc:
   * the shots in the air break the glass between their step and this test, so their loop asks the glass itself
   */
  opening?(hit: ShotHit): boolean;
}

/** a hit's target when what it met was you (ShotWorld.you), not one of world.people */
export const YOU_TARGET = -2;

/**
 * what a shot can land on, the kinds a physics world's ray cast meets: a prop is street furniture, which only a world
 * with a ray cast holds
 */
export const HitKind = SurfaceKind;
export type HitKind = SurfaceKind;

/** Where a shot landed, on what, and how it was flying. `n` is the surface's normal; `d` the way the shot flew along the ground. */
export interface ShotHit {
  kind: HitKind;
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  dx: number;
  dz: number;
  /**
   * index in world.people or world.cars for a person or a car, the prop's number for a prop, the box's handle for a wall
   * that is a box placed while you play (PhysicsWorld.addBlock: the arena's bales and walls), YOU_TARGET for a person
   * that is you (ShotWorld.you), else -1
   */
  target: number;
  /** the shot stays in play: it bounced off and flies on, or it lies here waiting for its fuse; false when it's spent */
  fliesOn: boolean;
  /** its fuse ran out here: it goes off, in the air or on the ground */
  wentOff: boolean;
  /** it bounced and locked onto a new target, so it curves away on a new line: never its lock as it leaves (homing.ts) */
  reLocked: boolean;
}

/**
 * The speed a shot leaves with: `yaw` is the heading (0 is north, as the camera's), `pitch` radians above the horizon,
 * and `spreadYaw` and `spreadPitch` what the weapon's spread adds, each -1..1 times its spreadRad. Written to `out`
 * when one is passed, so aiming every frame allocates nothing.
 */
export function aimShot(
  weapon: Weapon,
  yaw: number,
  pitch: number,
  spreadYaw = 0,
  spreadPitch = 0,
  out: { vx: number; vy: number; vz: number } = { vx: 0, vy: 0, vz: 0 },
) {
  const y = yaw + spreadYaw * weapon.spreadRad,
    p = pitch + spreadPitch * weapon.spreadRad,
    flat = Math.cos(p) * weapon.speedMs;
  out.vx = Math.sin(y) * flat;
  out.vy = Math.sin(p) * weapon.speedMs;
  out.vz = -Math.cos(y) * flat;
  return out;
}

const _probe = { x: 0, z: 0 },
  _onCar = { x: 0, z: 0 };

/** The push a weapon's hit gives, in N·s: what its shot weighs times the speed it leaves at. A faster weapon pushes harder. */
export const knockbackOf = (w: Pick<Weapon, 'shotMassKg' | 'speedMs'>) => w.shotMassKg * w.speedMs;

/**
 * The share of its weapon's push and damage a shot carries: one of the smaller shots a scatter made carries its
 * share of the whole one's, so the rain together hits as one shot would.
 */
export const shareOf = (s: Pick<Shot, 'weapon' | 'scattered'>) => (s.scattered ? 1 / gunAt(s.weapon).scatterInto : 1);

// a light throw (pang), as a pea's: who it hits stumbles back a step instead of falling; the Minigun's 16 N·s still throws
const STAGGER_BELOW_NS = 12;
/** Whether a throw that pushes `pushNs` (N·s, a headshot's extra included) only staggers who it hits. */
export const staggers = (pushNs: number) => pushNs < STAGGER_BELOW_NS;

// a gegga hit lighter than this splats and stares but leaves who it hits on their feet, no stumble: an RC toy's pellet
// (3.6 N·s, ./toy-guns.ts) on the body, so a stream of them doesn't stagger someone as a full Pickadoll hit does. Below
// the Artpuffra's whole rain (5.3 N·s), which is weighed whole, not drop by drop, and so stumbles them as before
const STUMBLE_FROM_NS = 4.5;
/**
 * Whether a knock (gegga) makes who it hits stumble, for a shot that pushes `pushNs` whole (N·s, before a rain's share,
 * a headshot's extra included).
 */
export const stumbles = (pushNs: number) => pushNs >= STUMBLE_FROM_NS;

// a gegga hit this hard sits who it hits down on the ground, instead of a stumble: the Älgstudsare's (200 N·s),
// not the Pickadoll's 40 N·s even on the head, so falling over stays a heavy gun's
const KNOCK_DOWN_FROM_NS = 100;
/** Whether a knock (gegga) that pushes `pushNs` (N·s, a headshot's extra included) puts who it hits on the ground. */
export const knocksDown = (pushNs: number) => pushNs >= KNOCK_DOWN_FROM_NS;
/**
 * Whether a gun's shot that put who it hit on the ground knocks them out (utslagen, as the arena's heroes are): one on
 * the head, hard enough to knock anyone down (knocksDown, `pushNs` with the headshot's extra), so a heavy gun's, as Tysta
 * Tora's. They come to knowing nothing of who did it (Ragdolls.knockOut, WitnessLab.knockedOut).
 */
export const knocksOut = (isHead: boolean, pushNs: number) => isHead && knocksDown(pushNs);

// a shot on someone lying on the ground jolts the body (#2909) at this speed for each N·s of its push: the Minigun's
// 16 N·s a twitch, the Pickadoll's 40 N·s 3 m/s, about a metre, and from about 67 N·s (a rifle) the cap on a jolt,
// sim/ragdoll.ts' DOWN_SHOVE.MAX_MS
const DOWN_JOLT_MS_PER_NS = 0.075;
/**
 * How fast a shot that pushes `pushNs` (N·s) jolts someone lying on the ground (m/s, before the jolt's cap): 0 for one
 * too light to make someone standing stumble, an RC toy's pellet or a drop of a rain.
 */
export const downJoltMsOf = (pushNs: number) => (stumbles(pushNs) ? pushNs * DOWN_JOLT_MS_PER_NS : 0);

const CAR_HOLD_NS = 60, // a parked car's brakes hold against a smaller push: a light shot marks it, a rifle's shoves it
  CAR_SLIDE_M_PER_NS = 0.0035; // past that, it slides this far for each N·s of the push

/**
 * A hit `upM` above a person's feet, `sideM` to the side of their middle (across the shot's way), is on their head;
 * `scale` is their size, 1 for the standard person.
 */
export function onHead(upM: number, sideM: number, scale: number): boolean {
  return upM >= HEAD_FROM_K * PERSON_TALL_M * scale && Math.abs(sideM) <= HEAD_SIDE_M * scale;
}

/**
 * A parked car pushed along (dx, dz) by `knockbackNs`: it slides when the push beats its brakes. A car that drives stays
 * where its driving puts it. True when the car moved, so whoever draws it places it again.
 */
export function slideCar(
  c: { x: number; z: number; mode: CarMode },
  dx: number,
  dz: number,
  knockbackNs: number,
): boolean {
  if (c.mode !== CarMode.PARKED || knockbackNs < CAR_HOLD_NS) return false;
  c.x += dx * knockbackNs * CAR_SLIDE_M_PER_NS;
  c.z += dz * knockbackNs * CAR_SLIDE_M_PER_NS;
  return true;
}

/**
 * Whether a shot splits now, by its weapon's scatter: near a person standing or a car once it has flown SCATTER_ARMED_M,
 * or at the top of a lob, where it turned to fall this step of dt seconds. Never a shot that is itself one a scatter made.
 */
export function shouldScatter(
  s: Shot,
  world: Pick<ShotWorld, 'groundAt' | 'people' | 'cars' | 'passCar'>,
  dt: number,
): boolean {
  const { scatterNearM, speedMs } = gunAt(s.weapon);
  if (!scatterNearM || s.scattered || s.lying) return false;
  const up = s.y - world.groundAt(s.x, s.z);
  if (up >= SCATTER_LOB_M && s.vy <= 0 && s.vy + GRAVITY_MS2 * dt > 0) return true;
  // how far it has flown, near enough: it slows only by falling, and a scatter gun doesn't bounce
  if (up > SCATTER_ABOVE_M || s.lifeS * speedMs < SCATTER_ARMED_M) return false;
  for (const p of world.people)
    if (!p.down && Math.hypot(p.x - s.x, p.z - s.z) <= scatterNearM + PERSON_RADIUS_M * p.scale) return true;
  // not by the car it left, which it passes through until it bounces: fired from a car, it would split at once
  for (const c of world.cars)
    if ((s.bounced || c !== world.passCar) && Math.hypot(c.x - s.x, c.z - s.z) <= scatterNearM + c.T.lengthM / 2)
      return true;
  return false;
}

/** The speed of one of the smaller shots a scatter splits `s` into, written to `out`: `rnd` gives its share of the spread. */
export function scatterSpeed(
  s: Pick<Shot, 'vx' | 'vy' | 'vz'>,
  rnd: () => number,
  out: Pick<Shot, 'vx' | 'vy' | 'vz'>,
) {
  out.vx = s.vx * SCATTER_KEEP + (rnd() * 2 - 1) * SCATTER_SPREAD_MS;
  out.vz = s.vz * SCATTER_KEEP + (rnd() * 2 - 1) * SCATTER_SPREAD_MS;
  out.vy = Math.min(0, s.vy) * SCATTER_KEEP - rnd() * SCATTER_DOWN_MS;
  return out;
}

/** What a step did to a shot (stepShot). */
export const ShotStep = { FLYING: 'flying', HIT: 'hit', GONE: 'gone' } as const;
export type ShotStep = (typeof ShotStep)[keyof typeof ShotStep];

/**
 * Moves a shot on by dt seconds: HIT when it hit something or went off, which `out` then describes, GONE when it
 * ran out of range, and FLYING while it still flies, or lies until its fuse runs out.
 */
export function stepShot(s: Shot, dt: number, world: ShotWorld, out: ShotHit): ShotStep {
  const { passCar } = world;
  if (!s.bounced || !passCar) return moveShot(s, dt, world, out, passCar);
  // a shot passes through the car it left only until it first bounces: a ricochet can come back and hit it
  world.passCar = null;
  const step = moveShot(s, dt, world, out, passCar);
  world.passCar = passCar;
  return step;
}

// ownCar: the car the shot was fired from, which a homing shot never turns to, though world.passCar is cleared after a bounce
function moveShot(s: Shot, dt: number, world: ShotWorld, out: ShotHit, ownCar: CarBody | null | undefined): ShotStep {
  const fuseS = gunAt(s.weapon).fuseS;
  out.wentOff = out.reLocked = false;
  if (s.lying) {
    s.lifeS += dt;
    if (s.lifeS < fuseS) return ShotStep.FLYING;
    burst(s, world, out);
    return ShotStep.HIT;
  }
  const homing = s.homing ?? HOMING_BY_WEAPON[s.weapon];
  // a homing shot locks on as it leaves
  if (homing && s.lifeS === 0) lockHome(s, world, homing, ownCar);
  const { cast } = world,
    speed = Math.hypot(s.vx, s.vy, s.vz),
    steps = Math.max(1, Math.ceil((speed * dt) / (cast ? CAST_STEP_M : STEP_M))),
    h = dt / steps;
  for (let i = 0; i < steps; i++) {
    s.lifeS += h;
    if (fuseS && s.lifeS >= fuseS) {
      burst(s, world, out);
      return ShotStep.HIT;
    }
    const x0 = s.x,
      y0 = s.y,
      z0 = s.z;
    if (s.home && homing) steerHome(s, world, homing, h);
    if (!s.burnS || s.lifeS > s.burnS) s.vy -= GRAVITY_MS2 * h; // a missile's motor holds it up while it burns
    s.x += s.vx * h;
    s.y += s.vy * h;
    s.z += s.vz * h;
    s.ageS += h;
    const hit = cast
      ? castOrGround(cast, x0, y0, z0, s.x, s.y, s.z, world, out, DRAWN_GROUND_STEP_M, STEP_CLEAR_OF_GROUND_M)
      : hitAt(s, world, out);
    // someone lying on the ground, nearer along the step than what it met
    // a shot with a fuse goes on to the ground past them and lies there, as it does past anyone lying down
    let onBody = false;
    if (world.lying?.length && !fuseS) {
      const len = Math.hypot(s.x - x0, s.y - y0, s.z - z0),
        hitT = !hit ? 1 : len > 1e-6 ? Math.hypot(hit.x - x0, hit.y - y0, hit.z - z0) / len : 0;
      // out may hold the cast's hit, but its share is read: written over only when the body is nearer
      onBody = lyingHit(x0, y0, z0, s.x, s.y, s.z, world.lying, hitT, out) !== null;
    }
    // you, for a shot that can hit you: when you are nearer along the step than what it met, cover and all, it meets
    // you. A body lying between is cover too (#2825): out then holds where the shot meets it
    if (world.you && hitsYou(s, x0, y0, z0, world.you, onBody ? out : hit, onBody ? out : cast ? out : null, out)) {
      surface(out, HitKind.PERSON, YOU_TARGET, -out.dx, 0, -out.dz);
      out.fliesOn = false;
      return ShotStep.HIT;
    }
    if (onBody) {
      s.x = out.x;
      s.y = out.y;
      s.z = out.z;
      out.fliesOn = false; // a paintball bursts on a body
      return ShotStep.HIT;
    }
    if (hit) {
      hit.fliesOn = bounce(s, hit);
      // and again off each bounce, onto what it now flies towards
      if (homing && hit.fliesOn) {
        const was = s.home;
        lockHome(s, world, homing, ownCar);
        out.reLocked = s.home != null && s.home !== was;
      }
      // a shot with a fuse that is out of bounces or speed lies where it stopped until the fuse runs out
      if (!hit.fliesOn && fuseS && hit.kind !== HitKind.PERSON) {
        s.x = hit.x + hit.nx * BOUNCE_CLEAR_M;
        s.z = hit.z + hit.nz * BOUNCE_CLEAR_M;
        s.y = world.groundAt(s.x, s.z);
        s.vx = s.vy = s.vz = 0;
        s.lying = true;
        hit.fliesOn = true;
      }
      return ShotStep.HIT;
    }
    if (s.ageS > RANGE_S && s.ageS > flightS(s, world, homing)) return ShotStep.GONE;
  }
  return ShotStep.FLYING;
}

/**
 * Whether the shot's step from (x0, y0, z0) to where it is now meets `you` (an upright cylinder) before `hit`, which a
 * ray cast puts at `cast`'s point and the checks without one at the step's end. When it does, it is moved to where it
 * meets you and `out` gets that point and the way along the ground it flew (out may be `cast` itself: read first).
 */
function hitsYou(
  s: Shot,
  x0: number,
  y0: number,
  z0: number,
  you: NonNullable<ShotWorld['you']>,
  hit: ShotHit | null,
  cast: ShotHit | null,
  out: ShotHit,
): boolean {
  const dx = s.x - x0,
    dy = s.y - y0,
    dz = s.z - z0,
    a = dx * dx + dz * dz;
  if (a < 1e-12) return false; // straight down: never through you, standing
  const fx = x0 - you.x,
    fz = z0 - you.z,
    b = fx * dx + fz * dz,
    c = fx * fx + fz * fz - you.radiusM * you.radiusM,
    disc = b * b - a * c;
  if (disc < 0) return false;
  const t = c <= 0 ? 0 : (-b - Math.sqrt(disc)) / a; // where it first comes within your radius, 0..1 along the step
  if (t < 0 || t > 1) return false;
  const y = y0 + dy * t;
  if (y < you.baseY || y > you.baseY + you.tallM) return false;
  const len = Math.sqrt(a + dy * dy),
    tHit = !hit ? Infinity : cast ? Math.hypot(cast.x - x0, cast.y - y0, cast.z - z0) / len : 1;
  if (t > tHit) return false; // a bale or a wall was in the way
  s.x = x0 + dx * t;
  s.y = y;
  s.z = z0 + dz * t;
  const flat = Math.sqrt(a);
  out.x = s.x;
  out.y = s.y;
  out.z = s.z;
  out.dx = dx / flat;
  out.dz = dz / flat;
  return true;
}

// the fuse ran out: it goes off where it is, and what it leaves lands on the ground below
function burst(s: Shot, world: ShotWorld, out: ShotHit) {
  surface(out, HitKind.GROUND, -1, 0, 1, 0);
  out.x = s.x;
  out.y = world.groundAt(s.x, s.z);
  out.z = s.z;
  out.dx = 0;
  out.dz = -1;
  out.fliesOn = false;
  out.wentOff = true;
}

// off the ground, a wall or a car, if its weapon's shots bounce and it has bounces and speed left: the shot is turned
// back from the surface and flies on from it. People stop a shot.
function bounce(s: Shot, hit: ShotHit): boolean {
  if (hit.kind === HitKind.PERSON || s.bounced >= gunAt(s.weapon).bounces) return false;
  const into = s.vx * hit.nx + s.vy * hit.ny + s.vz * hit.nz;
  if (into >= 0) return false; // already leaving the surface
  const keep = gunAt(s.weapon).thrown ? THROWN_BOUNCE_KEEP : BOUNCE_KEEP;
  s.vx = (s.vx - 2 * into * hit.nx) * keep;
  s.vy = (s.vy - 2 * into * hit.ny) * keep;
  s.vz = (s.vz - 2 * into * hit.nz) * keep;
  if (Math.hypot(s.vx, s.vy, s.vz) < BOUNCE_MIN_MS) return false;
  s.x = hit.x + hit.nx * BOUNCE_CLEAR_M;
  s.y = hit.y + hit.ny * BOUNCE_CLEAR_M;
  s.z = hit.z + hit.nz * BOUNCE_CLEAR_M;
  s.bounced++;
  s.ageS = 0;
  return true;
}

// what the shot touches where it is now, if anything. `people` and `cars` narrow it to those indices in the world's lists
function hitAt(
  s: Shot,
  world: ShotWorld,
  out: ShotHit,
  people?: readonly number[],
  cars?: readonly number[],
): ShotHit | null {
  at(s, out);
  const up = s.y - world.groundAt(s.x, s.z);
  for (let k = 0, n = people ? people.length : world.people.length; k < n; k++) {
    const i = people ? people[k] : k,
      p = world.people[i];
    if (p.down || up > PERSON_TALL_M * p.scale) continue;
    if (Math.hypot(p.x - s.x, p.z - s.z) > PERSON_RADIUS_M * p.scale) continue;
    return surface(out, HitKind.PERSON, i, -out.dx, 0, -out.dz);
  }
  if (up < CAR_TALL_M)
    for (let k = 0, n = cars ? cars.length : world.cars.length; k < n; k++) {
      const i = cars ? cars[k] : k,
        c = world.cars[i];
      if (c === world.passCar) continue;
      if (Math.abs(c.x - s.x) > c.T.lengthM || Math.abs(c.z - s.z) > c.T.lengthM) continue;
      nearestOnSpine(c, s.x, s.z, _onCar);
      const ex = s.x - _onCar.x,
        ez = s.z - _onCar.z,
        d = Math.hypot(ex, ez);
      if (d > bodyRadius(c)) continue;
      // on the body's side, not where the shot was noticed, up to a step inside it
      const nx = d > 0.01 ? ex / d : -out.dx,
        nz = d > 0.01 ? ez / d : -out.dz;
      out.x = _onCar.x + nx * bodyRadius(c);
      out.z = _onCar.z + nz * bodyRadius(c);
      return surface(out, HitKind.CAR, i, nx, 0, nz);
    }
  if (up <= 0) return onGround(s, world, out, up, STEP_M);
  if (up < WALL_MAX_M) {
    _probe.x = s.x;
    _probe.z = s.z;
    if (world.collide(_probe, WALL_PROBE_M)) {
      // the way the wall pushed the probe out is the way it faces
      const ex = _probe.x - s.x,
        ez = _probe.z - s.z,
        d = Math.hypot(ex, ez);
      const nx = d > 1e-4 ? ex / d : -out.dx,
        nz = d > 1e-4 ? ez / d : -out.dz;
      // on the wall's face: the probe ends its own radius outside it
      out.x = _probe.x - nx * WALL_PROBE_M;
      out.z = _probe.z - nz * WALL_PROBE_M;
      return surface(out, HitKind.WALL, -1, nx, 0, nz);
    }
  }
  return null;
}

// where the shot is now, and the way it flies along the ground, before what it met is known
function at(s: Shot, out: ShotHit) {
  const flat = Math.hypot(s.vx, s.vz) || 1;
  out.x = s.x;
  out.y = s.y;
  out.z = s.z;
  out.dx = s.vx / flat;
  out.dz = s.vz / flat;
  out.target = -1;
}

/**
 * With a world's ray cast: what the line from (x0, y0, z0) to (x1, y1, z1) meets first, the ground as drawn included.
 * The cast's own ground is coarser and can lie below it (by the water, between its samples), so a line that passes
 * under the drawn ground before the cast's hit lands there instead. The drawn ground is looked for every `stepM`, unless
 * both ends are `clearM` above it (0: always looked for).
 */
function castOrGround(
  cast: NonNullable<ShotWorld['cast']>,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  world: ShotWorld,
  out: ShotHit,
  stepM: number,
  clearM: number,
): ShotHit | null {
  const hit = cast(x0, y0, z0, x1, y1, z1, out);
  if (clearM > 0 && Math.min(y0, y1) > Math.max(world.groundAt(x0, z0), world.groundAt(x1, z1)) + clearM) return hit;
  const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0),
    // how far along the line the cast's hit is, as a share of it: the drawn ground counts only before it
    hitT = hit && len > 1e-6 ? Math.hypot(out.x - x0, out.y - y0, out.z - z0) / len : 1,
    t = groundCrossing(x0, y0, z0, x1, y1, z1, world, hitT, Math.max(1, Math.ceil((len * hitT) / stepM)));
  if (t === null) return hit;
  const dx = x1 - x0,
    dz = z1 - z0,
    flat = Math.hypot(dx, dz);
  out.x = x0 + dx * t;
  out.z = z0 + dz * t;
  // straight down, the way along the ground is any: north, as a burst's
  out.dx = flat > 1e-6 ? dx / flat : 0;
  out.dz = flat > 1e-6 ? dz / flat : -1;
  return groundHit(world, out);
}

/**
 * Where, as a share of the way from (x0, y0, z0) to (x1, y1, z1) and no further than `maxT`, the line first reaches
 * the ground as drawn, or null: looked at in `steps` even steps, then narrowed down by halving the step it crossed in.
 */
function groundCrossing(
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  world: ShotWorld,
  maxT: number,
  steps: number,
): number | null {
  if (underGround(x0, y0, z0, x1, y1, z1, world, 0)) return 0;
  let above = 0;
  for (let i = 1; i <= steps; i++) {
    const t = (maxT * i) / steps;
    if (!underGround(x0, y0, z0, x1, y1, z1, world, t)) {
      above = t;
      continue;
    }
    let below = t;
    for (let k = 0; k < CROSSING_HALVINGS; k++) {
      const mid = (above + below) / 2;
      if (underGround(x0, y0, z0, x1, y1, z1, world, mid)) below = mid;
      else above = mid;
    }
    return below;
  }
  return null;
}

// whether the point `t` of the way along the line is at or under the ground as drawn: a function of its own, not a
// closure, as it runs on every cast step of every shot and makes no garbage that way
function underGround(
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  world: Pick<ShotWorld, 'groundAt'>,
  t: number,
) {
  return y0 + (y1 - y0) * t <= world.groundAt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
}

// a shot `up` metres above the ground, at or below it: back along its path, at most the `stepM` it last moved, to
// where it met the ground
function onGround(s: Shot, world: ShotWorld, out: ShotHit, up: number, stepM: number): ShotHit {
  const pastS = s.vy < 0 ? Math.min(up / s.vy, stepM / (Math.hypot(s.vx, s.vy, s.vz) || 1)) : 0;
  out.x = s.x - s.vx * pastS;
  out.z = s.z - s.vz * pastS;
  return groundHit(world, out);
}

// `out` on the ground at its x and z, facing the way the ground does there
function groundHit(world: Pick<ShotWorld, 'groundAt'>, out: ShotHit): ShotHit {
  out.y = world.groundAt(out.x, out.z);
  // the way the ground faces there: on a slope a shot bounces off the slope, not off level ground
  const d = SLOPE_STEP_M,
    sx = world.groundAt(out.x - d, out.z) - world.groundAt(out.x + d, out.z),
    sz = world.groundAt(out.x, out.z - d) - world.groundAt(out.x, out.z + d),
    len = Math.hypot(sx, 2 * d, sz);
  return surface(out, HitKind.GROUND, -1, sx / len, (2 * d) / len, sz / len);
}

function surface(out: ShotHit, kind: HitKind, target: number, nx: number, ny: number, nz: number): ShotHit {
  out.kind = kind;
  out.target = target;
  out.nx = nx;
  out.ny = ny;
  out.nz = nz;
  return out;
}

export const newHit = (): ShotHit => ({
  kind: HitKind.GROUND,
  x: 0,
  y: 0,
  z: 0,
  nx: 0,
  ny: 1,
  nz: 0,
  dx: 0,
  dz: -1,
  target: -1,
  fliesOn: false,
  wentOff: false,
  reLocked: false,
});

/**
 * a shot that meets a shelter's frame in an opening flies on from this far past where it met it (m): through the frame's
 * solid, BUS_SHELTER.frameM thick, at a slant of up to 60° (#3057)
 */
export const OPENING_PASS_M = 2 * BUS_SHELTER.frameM;

/** What a shot's step changes that flying on through an opening undoes: the shot as its step began (keepShotBefore). */
export interface ShotBefore {
  vx: number;
  vy: number;
  vz: number;
  bounced: number;
  ageS: number;
  lying: boolean;
  /** a homing shot's target, which a bounce can lock anew (stepShot) */
  home: Home | null | undefined;
}

export const newShotBefore = (): ShotBefore => ({
  vx: 0,
  vy: 0,
  vz: 0,
  bounced: 0,
  ageS: 0,
  lying: false,
  home: undefined,
});

/** Keeps in `b` what of shot `s` its next step may change, for flyOnThrough. */
export function keepShotBefore(s: Shot, b: ShotBefore) {
  b.vx = s.vx;
  b.vy = s.vy;
  b.vz = s.vz;
  b.bounced = s.bounced;
  b.ageS = s.ageS;
  b.lying = s.lying;
  b.home = s.home;
}

/**
 * Shot `s`, which met a shelter's frame at `hit` this step where a pane is out (ShotWorld.opening): the bus shelters'
 * solids are whole walls, glass and all, so it would stop in the air where the glass was. It flies on as it came (`b`,
 * from keepShotBefore), from OPENING_PASS_M past the frame, to break the pane behind or land beyond; its bounce, a
 * grenade coming to rest there and a homing pea's new target from that bounce are undone.
 */
export function flyOnThrough(s: Shot, b: Readonly<ShotBefore>, hit: { x: number; y: number; z: number }) {
  const k = OPENING_PASS_M / (Math.hypot(b.vx, b.vy, b.vz) || 1);
  s.vx = b.vx;
  s.vy = b.vy;
  s.vz = b.vz;
  s.bounced = b.bounced;
  s.ageS = b.ageS;
  s.lying = b.lying;
  s.home = b.home;
  s.x = hit.x + b.vx * k;
  s.y = hit.y + b.vy * k;
  s.z = hit.z + b.vz * k;
}

const _before = newShotBefore();

/**
 * The path a shot would fly: where it is every `stepS` seconds, as x, y, z after each other in `out`, at most `max`
 * points, until it stops, goes off or is out of range. `s` is flown there, so pass a shot made for it. Returns the
 * number of points; the last one is where it ends, which `end` also holds.
 */
export function flightPath(s: Shot, world: ShotWorld, stepS: number, max: number, out: number[], end: ShotHit): number {
  let n = 0;
  while (n < max - 1) {
    out[n * 3] = s.x;
    out[n * 3 + 1] = s.y;
    out[n * 3 + 2] = s.z;
    n++;
    if (world.opening) keepShotBefore(s, _before);
    const step = stepShot(s, stepS, world, end);
    if (step === ShotStep.GONE) return n;
    if (step === ShotStep.HIT && world.opening?.(end)) {
      flyOnThrough(s, _before, end); // through a shelter's glass, as the throw itself will go
      continue;
    }
    if (s.lying) {
      // where a shot with a fuse comes to rest is where it will go off
      end.x = s.x;
      end.y = s.y;
      end.z = s.z;
      break;
    }
    if (step === ShotStep.HIT && !end.fliesOn) break;
  }
  out[n * 3] = end.x;
  out[n * 3 + 1] = end.y;
  out[n * 3 + 2] = end.z;
  return n + 1;
}

/**
 * Whether a blast of `blastM` metres at (cx, cz) reaches (x, z), along the ground. Writes the way it pushes what stands
 * there to `out`, a unit vector away from the middle; at the very middle that is north, so nobody is left standing.
 */
export function blastPush(
  cx: number,
  cz: number,
  blastM: number,
  x: number,
  z: number,
  out: { dx: number; dz: number },
) {
  const ex = x - cx,
    ez = z - cz,
    d = Math.hypot(ex, ez);
  if (d > blastM) return false;
  out.dx = d > 0.01 ? ex / d : 0;
  out.dz = d > 0.01 ? ez / d : -1;
  return true;
}

/** what a cone's push is down to at its far end, as a share of its tip's */
const CONE_EDGE = 0.4;

/**
 * How hard a cone from (cx, cz), `reachM` metres long, opening `halfRad` either side of `heading` (rad, 0 north, as a
 * car's), reaches (x, z): 0 outside it, 1 at its tip, falling to CONE_EDGE at its end. Writes the way it pushes what
 * stands there to `out`, a unit vector away from the tip, along the cone's line at the very tip. A bass blast's
 * (bass-cannon.ts), as blastPush is a round blast's.
 */
export function conePush(
  cx: number,
  cz: number,
  heading: number,
  reachM: number,
  halfRad: number,
  x: number,
  z: number,
  out: { dx: number; dz: number },
): number {
  const ex = x - cx,
    ez = z - cz,
    d = Math.hypot(ex, ez);
  if (d > reachM) return 0;
  const fx = Math.sin(heading),
    fz = -Math.cos(heading);
  if (d > 0.01) {
    // within the opening: the angle between the cone's line and the way to (x, z)
    if ((ex * fx + ez * fz) / d < Math.cos(halfRad)) return 0;
    out.dx = ex / d;
    out.dz = ez / d;
  } else {
    out.dx = fx;
    out.dz = fz;
  }
  return 1 - (1 - CONE_EDGE) * (d / reachM);
}
const _nearPeople: number[] = [],
  _nearCars: number[] = [];
const SIGHT_CAR_REACH = 1.5; // a car can be met within this many of its lengths from its middle: hitAt's box, corner to corner

// how far (x, z) is from the line from (ax, az) to (bx, bz), along the ground
function offLine(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const ex = bx - ax,
    ez = bz - az,
    len2 = ex * ex + ez * ez,
    t = len2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / len2)) : 0;
  return Math.hypot(x - ax - ex * t, z - az - ez * t);
}

const _sight: Shot = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ageS: 0, weapon: 0, bounced: 0, lifeS: 0, lying: false };

/**
 * What a straight line of sight meets: from (x, y, z) along the unit vector (dx, dy, dz), between `fromM` and `toM`
 * along it. The crosshair's target. Writes the point to `out` and returns true; when the line meets nothing, `out` is
 * its far end and the answer false.
 */
export function sight(
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  fromM: number,
  toM: number,
  world: ShotWorld,
  out: ShotHit,
): boolean {
  const s = _sight;
  s.vx = dx;
  s.vy = dy;
  s.vz = dz;
  if (world.cast) {
    // one straight line, which the ray cast follows to what it meets first, and the ground as drawn, as a shot does
    const met = castOrGround(
      world.cast,
      x + dx * fromM,
      y + dy * fromM,
      z + dz * fromM,
      x + dx * toM,
      y + dy * toM,
      z + dz * toM,
      world,
      out,
      SIGHT_DRAWN_GROUND_STEP_M,
      0, // a line hundreds of metres long can pass over a rise between its ends
    );
    if (sightLying(x, y, z, dx, dy, dz, fromM, toM, world, met !== null, out)) return true;
    if (met) return true;
    return miss(x, y, z, dx, dy, dz, toM, out);
  }
  // only who and what stands near the line can be met: found once, so each step along it tests a few, not everyone
  const ax = x + dx * fromM,
    az = z + dz * fromM,
    bx = x + dx * toM,
    bz = z + dz * toM;
  _nearPeople.length = _nearCars.length = 0;
  for (let i = 0; i < world.people.length; i++) {
    const p = world.people[i];
    if (!p.down && offLine(p.x, p.z, ax, az, bx, bz) <= PERSON_RADIUS_M * p.scale) _nearPeople.push(i);
  }
  for (let i = 0; i < world.cars.length; i++) {
    const c = world.cars[i];
    if (c !== world.passCar && offLine(c.x, c.z, ax, az, bx, bz) <= c.T.lengthM * SIGHT_CAR_REACH) _nearCars.push(i);
  }
  for (let d = fromM; d <= toM; d += STEP_M) {
    s.x = x + dx * d;
    s.y = y + dy * d;
    s.z = z + dz * d;
    if (hitAt(s, world, out, _nearPeople, _nearCars)) {
      sightLying(x, y, z, dx, dy, dz, fromM, toM, world, true, out);
      return true;
    }
  }
  if (sightLying(x, y, z, dx, dy, dz, fromM, toM, world, false, out)) return true;
  return miss(x, y, z, dx, dy, dz, toM, out);
}

// the line of sight from `fromM` to `toM` along (dx, dy, dz) meets someone lying on the ground before what `out` holds
// (`met`: it holds something, else nothing): written over it, and true
function sightLying(
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  fromM: number,
  toM: number,
  world: ShotWorld,
  met: boolean,
  out: ShotHit,
): boolean {
  if (!world.lying?.length || toM <= fromM) return false;
  const maxT = met ? (Math.hypot(out.x - x, out.y - y, out.z - z) - fromM) / (toM - fromM) : 1;
  return (
    lyingHit(
      x + dx * fromM,
      y + dy * fromM,
      z + dz * fromM,
      x + dx * toM,
      y + dy * toM,
      z + dz * toM,
      world.lying,
      maxT,
      out,
    ) !== null
  );
}

// the line of sight met nothing: `out` is its far end
function miss(x: number, y: number, z: number, dx: number, dy: number, dz: number, toM: number, out: ShotHit) {
  surface(out, HitKind.GROUND, -1, 0, 1, 0);
  out.x = x + dx * toM;
  out.y = y + dy * toM;
  out.z = z + dz * toM;
  return false;
}

/**
 * The yaw and pitch that send a shot at `speedMs` from (x, y, z) through (tx, ty, tz), allowing for its drop: the
 * flattest way there. Out of reach it goes as far as it can towards it: at the pitch that reaches farthest at the
 * point's height (45° on level ground), or along the line to the point where that is steeper. The first meets the
 * flattest way at the edge of reach, so the aim doesn't jump as the crosshair crosses it; and aiming farther never
 * lands nearer. The sky is no point: the pickadoll sends a shot at it along the line of sight instead.
 */
export function aimAt(
  speedMs: number,
  x: number,
  y: number,
  z: number,
  tx: number,
  ty: number,
  tz: number,
  out: { yaw: number; pitch: number },
) {
  const fx = tx - x,
    fz = tz - z,
    flat = Math.hypot(fx, fz),
    up = ty - y,
    v2 = speedMs * speedMs,
    reach = v2 * v2 - GRAVITY_MS2 * (GRAVITY_MS2 * flat * flat + 2 * up * v2),
    below = v2 - 2 * GRAVITY_MS2 * up; // over 0 when the point's height can be reached at all
  // the pitch that carries farthest at the point's height: tan θ = v / √(v² − 2g·up)
  const farthest = below > 0 ? Math.atan(speedMs / Math.sqrt(below)) : -Math.PI / 2;
  out.yaw = Math.atan2(fx, -fz);
  out.pitch =
    flat < 0.01
      ? Math.sign(up) * (Math.PI / 2)
      : reach < 0
        ? Math.max(Math.atan2(up, flat), farthest)
        : Math.atan((v2 - Math.sqrt(reach)) / (GRAVITY_MS2 * flat));
  return out;
}

/**
 * `aimAt` for a shooter that moves along the ground at (vx, vz) m/s, as from a car: the shot keeps that speed on top of
 * its own, so it is aimed at where the point is once the drift is taken off. Out of reach when the shooter drives away
 * from the point faster than the shot flies.
 */
export function aimAtMoving(
  speedMs: number,
  x: number,
  y: number,
  z: number,
  tx: number,
  ty: number,
  tz: number,
  vx: number,
  vz: number,
  out: { yaw: number; pitch: number },
) {
  let ax = tx,
    az = tz;
  // the drift depends on the time in the air, which depends on the aim: a few rounds settle it
  for (let i = 0; (vx || vz) && i < AIM_ROUNDS; i++) {
    aimAt(speedMs, x, y, z, ax, ty, az, out);
    const airS = Math.hypot(ax - x, az - z) / Math.max(0.01, Math.cos(out.pitch) * speedMs),
      nx = tx - vx * airS,
      nz = tz - vz * airS;
    // out of reach the time in the air is overcounted, and a slow throw from a fast car would be aimed behind you: it
    // can't land on the point anyway, so it keeps the last aim that still points towards it
    if ((nx - x) * (tx - x) + (nz - z) * (tz - z) <= 0) break;
    ax = nx;
    az = nz;
  }
  return aimAt(speedMs, x, y, z, ax, ty, az, out);
}

/**
 * Whether what the crosshair is on counts as a target: a car, or a person who isn't lying on the ground (`lying`, as
 * ShotWorld.lying has them). Someone lying takes paint and nothing more, so the crosshair isn't on a target there, and
 * on a touch screen the assist (assistTarget) still looks past them for one standing.
 */
export function isAimTarget(
  hit: Pick<ShotHit, 'kind' | 'target'>,
  lying: readonly Pick<LyingBody, 'person'>[] | undefined,
): boolean {
  if (hit.kind === HitKind.CAR) return true;
  if (hit.kind !== HitKind.PERSON) return false;
  if (lying) for (const l of lying) if (l.person === hit.target) return false;
  return true;
}

/**
 * The soft lock: the person or car nearest to where you look, by the angle from the heading `yaw`, within `coneRad`
 * of it and `rangeM` of (x, z), or null when there is none.
 */
export function assistTarget(
  x: number,
  z: number,
  yaw: number,
  world: Pick<ShotWorld, 'people' | 'cars' | 'passCar'>,
  coneRad: number,
  rangeM: number,
): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null,
    bestOff = coneRad;
  for (let pass = 0; pass < 2; pass++) {
    const list: readonly { x: number; z: number; down?: boolean }[] = pass ? world.cars : world.people;
    for (const t of list) {
      if (t.down || t === world.passCar) continue;
      const d = Math.hypot(t.x - x, t.z - z);
      if (d > rangeM || d < 1) continue;
      const to = Math.atan2(t.x - x, -(t.z - z)),
        off = Math.abs(Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)));
      if (off < bestOff) {
        bestOff = off;
        best = t;
      }
    }
  }
  return best;
}
