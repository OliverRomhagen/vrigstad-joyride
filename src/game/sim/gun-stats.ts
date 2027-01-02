// A gun's numbers from its parts (#511): one rule, so any build is one well-defined gun. The built guns' rows in WEAPONS
// (shots.ts) are made from it, and they are default builds whose parts give exactly the numbers they were tuned to,
// which a unit test holds them to. Each number belongs to one slot, which sets it; other slots only multiply it; the
// result is capped, then rounded to a fixed step (docs/plans/builds.md). Plain data and functions: no three.js, no DOM.
import { GunBarrel, GunBody, type GunBuild, GunFeed, GunMuzzle, GunPower, GunSight, GunUnder } from './gun-builds';
import { blotPushOf, Landing, type SplatDef } from './splat';

/** What a body sets: the wait between pulls, and whether both hands hold it. It multiplies the spread. */
interface BodyPart {
  readonly beatS: number;
  readonly twoHanded: boolean;
  readonly spreadK: number;
}

/**
 * What a barrel sets: most of how a shot leaves. It multiplies the body's beat. `fits` lists the only bodies a special
 * barrel goes on; none fits every body.
 */
interface BarrelPart {
  readonly speedMs: number;
  readonly radiusM: number; // its bore: one blot's radius
  readonly blots: number;
  readonly spreadRad: number;
  readonly landing: Landing;
  readonly bounces: number;
  readonly twoHanded: boolean; // a long barrel needs the other hand, whatever body it is on
  readonly beatK: number;
  readonly fits?: readonly GunBody[];
}

const BODIES: Record<GunBody, BodyPart> = {
  [GunBody.KIOSKEN]: { beatS: 0.1, twoHanded: false, spreadK: 1 },
  [GunBody.SKROTEN]: { beatS: 0.4, twoHanded: false, spreadK: 1.25 }, // welded from scrap: it wanders
  [GunBody.JAKTLAGET]: { beatS: 0.2, twoHanded: true, spreadK: 1 },
  [GunBody.SMEDJAN]: { beatS: 0.2, twoHanded: true, spreadK: 1 },
  [GunBody.FORRADET]: { beatS: 0.12, twoHanded: true, spreadK: 1 },
  [GunBody.EPA]: { beatS: 0.1, twoHanded: true, spreadK: 1 }, // the semi-auto: it cycles itself, twice Smedjan's pump
  [GunBody.KARBIN]: { beatS: 0.1, twoHanded: true, spreadK: 1 },
};

const blot = { landing: Landing.BLOT, blots: 1, bounces: 0, twoHanded: false, beatK: 1 } as const;
const BARRELS: Record<GunBarrel, BarrelPart> = {
  // the Ärtpuffra's: one shot of seven peas that rains near its target (RAIN_SCATTER_NEAR_M)
  [GunBarrel.PEA]: {
    ...blot,
    speedMs: 32,
    radiusM: 0.16,
    blots: 7,
    spreadRad: 0.012,
    landing: Landing.RAIN,
    beatK: 0.8,
  },
  [GunBarrel.SHORT]: { ...blot, speedMs: 160, radiusM: 0.6, spreadRad: 0.012 },
  [GunBarrel.DOUBLE]: { ...blot, speedMs: 110, radiusM: 0.51, blots: 8, spreadRad: 0.09, twoHanded: true, beatK: 4 },
  [GunBarrel.LONG]: { ...blot, speedMs: 204, radiusM: 0.36, spreadRad: 0.002, twoHanded: true, beatK: 3.5 },
  [GunBarrel.SPRING]: { ...blot, speedMs: 30, radiusM: 0.402, spreadRad: 0.024, bounces: 3, twoHanded: true },
  // the minigun's six barrels: the motor drum at its back is Förrådet's, so it goes on no other body
  [GunBarrel.ROTARY]: {
    ...blot,
    speedMs: 384,
    radiusM: 0.44,
    spreadRad: 0.055,
    twoHanded: true,
    beatK: 0.25,
    fits: [GunBody.FORRADET],
  },
  // the double barrel's eight pellets from one long barrel: they reach further and spread less
  [GunBarrel.VENT_RIB]: { ...blot, speedMs: 140, radiusM: 0.51, blots: 8, spreadRad: 0.05, twoHanded: true, beatK: 4 },
  // a fast, tight shot that leaves at the body's own beat: on a feed that keeps firing, a steady automatic
  [GunBarrel.CARBINE]: { ...blot, speedMs: 200, radiusM: 0.4, spreadRad: 0.015, twoHanded: true },
};

/**
 * What a feed sets: the shots a pull fires, and whether it keeps firing while the trigger is held: a belt from the ammo
 * can or a magazine does, a glass that drops balls in one at a time doesn't. It multiplies the blot.
 */
const FEEDS: Record<GunFeed, { readonly burst: number; readonly auto: boolean; readonly radiusK: number }> = {
  [GunFeed.TUBE]: { burst: 1, auto: false, radiusK: 1 },
  [GunFeed.JAR]: { burst: 1, auto: false, radiusK: 1 },
  [GunFeed.JAM_JAR]: { burst: 3, auto: false, radiusK: 0.85 }, // three at a pull, each a little thinner
  [GunFeed.AMMO_CAN]: { burst: 1, auto: true, radiusK: 1 },
  [GunFeed.CURVED_MAG]: { burst: 1, auto: true, radiusK: 1 },
};

/** What a power source multiplies: the speed, the blot and the beat. */
const POWERS: Record<GunPower, { readonly speedK: number; readonly radiusK: number; readonly beatK: number }> = {
  [GunPower.CARTRIDGE]: { speedK: 1, radiusK: 1, beatK: 1 },
  [GunPower.BOTTLE]: { speedK: 1, radiusK: 1, beatK: 1 },
  // the long barrel on gasol is the moose rifle: 5 × 204 m/s, which SPEED_MAX_MS caps at its 912
  [GunPower.GASOL]: { speedK: 5, radiusK: 2.85, beatK: 2 },
};

/** What a sight sets: how many times aiming magnifies, 0 for not at all. It multiplies the spread. */
const SIGHTS: Record<GunSight, { readonly scope: number; readonly spreadK: number }> = {
  [GunSight.NONE]: { scope: 0, spreadK: 1 },
  [GunSight.IRON]: { scope: 0, spreadK: 0.5 },
  [GunSight.SHORT_SCOPE]: { scope: 3, spreadK: 0.5 },
  [GunSight.SCOPE]: { scope: 8, spreadK: 0 }, // the shot goes where the cross is
  [GunSight.SUPER]: { scope: 0, spreadK: 1 }, // it homes the shots instead (SIGHT_TRAITS in gun-builds.ts)
  [GunSight.HOLO]: { scope: 0, spreadK: 0.4 }, // a steadier aim than iron sights, at the hip's view
};

/** What an under-barrel part multiplies: the spread. */
const UNDERS: Record<GunUnder, { readonly spreadK: number }> = {
  [GunUnder.NONE]: { spreadK: 1 },
  [GunUnder.LEGS]: { spreadK: 0.5 },
  [GunUnder.GRIP]: { spreadK: 0.75 }, // steadier, though not rested on anything as the legs are
};

/**
 * What a muzzle part multiplies: the speed, as the suppressor's gas, held back to quiet the shot, pushes the bullet less
 * (a moose rifle's 912 m/s to about 730, which drops it a hand's width more at 150 m), and the beat, slower to fire
 * again. `fits` lists the only barrels
 * it screws onto: one bore, not two or six, nor the pea shower's open spout.
 */
const MUZZLES: Record<
  GunMuzzle,
  { readonly speedK: number; readonly beatK: number; readonly fits?: readonly GunBarrel[] }
> = {
  [GunMuzzle.NONE]: { speedK: 1, beatK: 1 },
  [GunMuzzle.SUPPRESSOR]: {
    speedK: 0.8,
    beatK: 1.3,
    fits: [GunBarrel.SHORT, GunBarrel.LONG, GunBarrel.SPRING, GunBarrel.VENT_RIB, GunBarrel.CARBINE],
  },
};

/** Whether `muzzle` goes on `barrel`: the model draws a suppressor only where it screws on (render/gun-models.ts). */
export const muzzleFits = (muzzle: GunMuzzle, barrel: GunBarrel): boolean =>
  MUZZLES[muzzle].fits?.includes(barrel) ?? true;

// the caps and floors, so no combination runs away
const SPEED_MIN_MS = 8,
  SPEED_MAX_MS = 912, // the Älgstudsare's, the fastest the game has: retuning it retunes the moose rifle
  // a rain is looked at once a step (1/60 s), so a faster one could fly past the 2.5 m it splits within
  RAIN_SPEED_MAX_MS = 120,
  PUSH_PER_PULL_MAX_NS = 200, // a pull's blots times its burst: about the Älgstudsare's one blot (199.8 N·s)
  // a pull's push over its beat: the minigun's 525 fits; rotary on gasol would be an automatic moose rifle without it
  PUSH_PER_S_MAX_NS = 600,
  BEAT_MIN_S = 0.03, // the minigun's
  BEAT_MAX_S = 2, // of the gun itself: a muzzle part's share comes on top
  SPREAD_MAX_RAD = 0.12; // just over the double barrel on Skroten (0.1125)

/** m: a rain splits this near a person or a car (Weapon.scatterNearM in shots.ts) */
const RAIN_SCATTER_NEAR_M = 2.5;

// the steps a number is rounded to at the end, so a default build's product (0.36 × 2.85) lands on the number its gun
// was tuned to (1.026), not one binary digit off it: one integer over another rounds correctly
const SPEED_STEPS_PER_MS = 10,
  RADIUS_STEPS_PER_M = 1000,
  BEAT_STEPS_PER_S = 1000,
  SPREAD_STEPS_PER_RAD = 10000,
  BEAT_ROUND_TOLERANCE = 1e-6; // of a step

const onStep = (x: number, stepsPerUnit: number) => Math.round(x * stepsPerUnit) / stepsPerUnit;
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

/** What a build fires: its splat (shotOf in splat.ts makes the rest of a weapon's shot from it), and what isn't one. */
export interface GunStats {
  readonly splat: SplatDef;
  readonly auto: boolean;
  readonly bounces: number;
  readonly scope: number;
  readonly scatterNearM: number;
  readonly twoHanded: boolean;
}

/** Why a build can't be made. */
export const GunRefusal = {
  WRONG_BODY: 'wrong-body', // a special part on a body it doesn't go on (BarrelPart.fits)
  WRONG_BARREL: 'wrong-barrel', // a muzzle part on a barrel it doesn't screw onto (MUZZLES' fits)
} as const;
export type GunRefusal = (typeof GunRefusal)[keyof typeof GunRefusal];

/**
 * A gun's numbers as screens show them, the gun bench's and the arena's loadout alike: each row's label, and where its
 * bar is full, a little past the most the bench's builds reach: shots a second, pellets a pull, shot speed (m/s) and
 * spread (degrees, less is better).
 */
export const GUN_STAT_ROWS = {
  RATE: { label: 'Shots a second', top: 12 },
  PELLETS: { label: 'Pellets a pull', top: 10 },
  SPEED: { label: 'Shot speed', top: 300 },
  SPREAD: { label: 'Spread', top: 6 },
} as const;

/** A build's numbers, or why it can't be made. */
export type GunResult =
  | { readonly stats: GunStats; readonly refusal: null }
  | { readonly stats: null; readonly refusal: GunRefusal };

/** Works a build's numbers out from its parts, or says why it can't be made. */
export function gunStats(build: GunBuild): GunResult {
  const body = BODIES[build.body],
    barrel = BARRELS[build.barrel],
    feed = FEEDS[build.feed],
    power = POWERS[build.power],
    sight = SIGHTS[build.sight],
    under = UNDERS[build.under],
    muzzle = MUZZLES[build.muzzle];
  if (barrel.fits && !barrel.fits.includes(build.body)) return { stats: null, refusal: GunRefusal.WRONG_BODY };
  if (!muzzleFits(build.muzzle, build.barrel)) return { stats: null, refusal: GunRefusal.WRONG_BARREL };

  const isRain = barrel.landing === Landing.RAIN,
    blotsPerPull = barrel.blots * feed.burst;
  const speedMs = onStep(
      // the cap first, then the muzzle: a suppressor slows a moose rifle from its capped 912, not from 1020
      clamp(barrel.speedMs * power.speedK, SPEED_MIN_MS, isRain ? RAIN_SPEED_MAX_MS : SPEED_MAX_MS) * muzzle.speedK,
      SPEED_STEPS_PER_MS,
    ),
    spreadRad = clamp(barrel.spreadRad * body.spreadK * sight.spreadK * under.spreadK, 0, SPREAD_MAX_RAD);
  // the blot is put on its step first, so both caps below see the blot the gun really fires
  let radiusM = onStep(barrel.radiusM * feed.radiusK * power.radiusK, RADIUS_STEPS_PER_M);
  // too much paint in a pull: each blot shrinks until the pull pushes no more than the cap, rounded down so the step
  // can't take it back over
  if (blotPushOf(radiusM) * blotsPerPull > PUSH_PER_PULL_MAX_NS)
    radiusM =
      Math.floor(Math.cbrt(PUSH_PER_PULL_MAX_NS / (blotPushOf(1) * blotsPerPull)) * RADIUS_STEPS_PER_M) /
      RADIUS_STEPS_PER_M;
  // too much paint a second: the beat waits longer. A burst's shots are counted as one pull's, though they leave
  // BURST_GAP_S apart, so a burst feed is held a little under the cap. The beat is rounded up, so its step only ever
  // makes it longer and can't take the gun back over the cap; the tolerance keeps a default build's product (0.2 × 3.5)
  // from rounding a step up for its last binary digit
  const bareBeatS = clamp(
    Math.ceil(
      Math.max(body.beatS * barrel.beatK * power.beatK, (blotPushOf(radiusM) * blotsPerPull) / PUSH_PER_S_MAX_NS) *
        BEAT_STEPS_PER_S -
        BEAT_ROUND_TOLERANCE,
    ) / BEAT_STEPS_PER_S,
    BEAT_MIN_S,
    BEAT_MAX_S,
  );
  // the muzzle after the caps, as with the speed: a suppressor slows any gun's fire by the same share
  const beatS = onStep(bareBeatS * muzzle.beatK, BEAT_STEPS_PER_S);

  return {
    stats: {
      splat: {
        radiusM,
        blots: barrel.blots,
        fanRad: onStep(spreadRad, SPREAD_STEPS_PER_RAD),
        speedMs,
        beatS,
        burst: feed.burst,
        landing: barrel.landing,
      },
      auto: feed.auto,
      bounces: barrel.bounces,
      scope: sight.scope,
      scatterNearM: isRain ? RAIN_SCATTER_NEAR_M : 0,
      twoHanded: body.twoHanded || barrel.twoHanded,
    },
    refusal: null,
  };
}
