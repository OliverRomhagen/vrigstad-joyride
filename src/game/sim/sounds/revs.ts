// Pretend revs (docs/plans/audio.md, "How the engine would work"): the cars have a speed and a throttle but no engine,
// so what the engine's sound follows is worked out here. Revs climb with speed inside a gear and drop at each gear
// change, and that rise and drop is most of what makes a sound read as a car. Plain data and functions: only the sound
// reads them, the driving doesn't.
import { GAME_INPUT, type GameInput } from './kinds';
import { TURBO_SPARK, type TurboSpark } from './tyres';

/** how many gears the car's top speed is divided into */
const GEARS = 3;
/** where the revs land after a change up, as a share of the rev range: the drop that is heard as the change */
const REVS_AFTER_SHIFT = 0.45;
/**
 * where top gear's revs end at top speed, as a share of the rev range: a cruise, not the limiter. Players drive flat
 * out most of the time, and at 1 every engine screamed all the way across the village (a playtest, #1415). The lower
 * gears still rev out, so pulling away is still heard
 */
export const TOP_GEAR_REVS = 0.8;
/**
 * a change down waits until the speed is this far, as a share of top speed, under where the change up came, so a car
 * held at that speed doesn't hunt between two gears
 */
const SHIFT_DOWN_MARGIN = 0.05;
/** how far the throttle alone lifts the revs of a car standing still, as a share of the rev range: the blip as you set off */
const FREE_REVS = 0.25;

/**
 * The start: the engine's own sound, turned over by the starter below its idle, then catching. Revs are shares, below
 * 0 under idle (kinds.ts): cranking is about 7 to 10 firings a second for every car, each at its own pitch. Times
 * after the catch are counted from the catch. Tuned with the audio director, to be tuned by ear.
 */
export const START = {
  /** the revs as the starter begins, once it has gathered speed, and as it catches */
  CRANK_FROM: -0.7,
  CRANK_GATHERED: -0.58,
  GATHERED_S: 0.25,
  CRANK_TO: -0.55,
  /** the flare as it catches, about 1150 rpm in the Volvo, reached this fast (s) */
  FLARE: 0.3,
  FLARE_S: 0.1,
  /** a dip just under idle as it settles, the old engine nearly stumbling, and when it idles (s, from the catch) */
  STUMBLE: -0.05,
  STUMBLE_S: 0.6,
  IDLE_S: 1.1,
  /** the first fire's whump: a blip of throttle at the catch, at its top this soon and closed again by then (s) */
  BLIP: 0.45,
  BLIP_TOP_S: 0.06,
  BLIP_DONE_S: 0.4,
  /** the damage's share while it cranks, for compressions that come unevenly; gone by the flare's top */
  CRANK_ROUGHNESS: 0.35,
} as const;

/** What the start gives the engine's inputs at one moment. */
export interface StartShares {
  revs: number;
  throttle: number;
  /** the least damage the engine sounds with */
  roughness: number;
}

export const newStartShares = (): StartShares => ({ revs: 0, throttle: 0, roughness: 0 });

// from a to b as t goes from 0 to 1, easing out of a and into b
const ease = (a: number, b: number, t: number) => {
  const s = Math.min(1, Math.max(0, t));
  return a + (b - a) * s * s * (3 - 2 * s);
};

/**
 * The start's inputs `sinceKeyS` after the key is turned, for a starter that cranks for `crankS`, written into `out`
 * (given, so nothing is made each frame): below idle while it cranks, then the catch's flare and blip, the stumble and
 * the settle. Null once it idles, when the driving's inputs take over.
 */
export function startShares(sinceKeyS: number, crankS: number, out: StartShares): StartShares | null {
  const S = START;
  const t = sinceKeyS;
  if (t < crankS) {
    out.revs =
      t < S.GATHERED_S
        ? ease(S.CRANK_FROM, S.CRANK_GATHERED, t / S.GATHERED_S)
        : ease(S.CRANK_GATHERED, S.CRANK_TO, (t - S.GATHERED_S) / (crankS - S.GATHERED_S));
    out.throttle = 0; // nothing burns yet
    out.roughness = S.CRANK_ROUGHNESS;
    return out;
  }
  const c = t - crankS;
  if (c >= S.IDLE_S) return null;
  out.revs =
    c < S.FLARE_S
      ? ease(S.CRANK_TO, S.FLARE, c / S.FLARE_S)
      : c < S.STUMBLE_S
        ? ease(S.FLARE, S.STUMBLE, (c - S.FLARE_S) / (S.STUMBLE_S - S.FLARE_S))
        : ease(S.STUMBLE, 0, (c - S.STUMBLE_S) / (S.IDLE_S - S.STUMBLE_S));
  out.throttle =
    c < S.BLIP_TOP_S
      ? ease(0, S.BLIP, c / S.BLIP_TOP_S)
      : ease(S.BLIP, 0, (c - S.BLIP_TOP_S) / (S.BLIP_DONE_S - S.BLIP_TOP_S));
  out.roughness = ease(S.CRANK_ROUGHNESS, 0, c / S.FLARE_S);
  return out;
}

/** The gear a car's engine is in; one per car that sounds. */
export interface Gearbox {
  gear: number;
}

export const newGearbox = (): Gearbox => ({ gear: 0 });

/** What a car is doing, as its engine's sound needs it. */
export interface Driving {
  /** m/s, either way */
  speedMs: number;
  /** the car's top speed (m/s) */
  topMs: number;
  /** the throttle as the car answers it, −1 (reverse) to 1 */
  throttle: number;
  /** damage as a share of a wreck, 0 to 1 */
  damageShare: number;
}

/**
 * the inputs the engine doesn't take: the skid and the ground under it are the tyres' own, a hit's hardness the impacts', a wheel's turns the wheels' and
 * the place, the hour and the wind the ambience's
 */
type NotEngineInput =
  | typeof GAME_INPUT.SKID
  | typeof GAME_INPUT.TREAD
  | typeof GAME_INPUT.CHARGE
  | typeof GAME_INPUT.SPARK
  | typeof GAME_INPUT.HARD
  | typeof GAME_INPUT.GRAVEL
  | typeof GAME_INPUT.GRASS
  | typeof GAME_INPUT.IMPACT
  | typeof GAME_INPUT.WHEEL
  | typeof GAME_INPUT.PRESENCE
  | typeof GAME_INPUT.CHORUS
  | typeof GAME_INPUT.WIND;
/** The game's values for a sound's inputs, each a share from 0 to 1 (kinds.ts). */
export type EngineShares = Record<Exclude<GameInput, NotEngineInput>, number>;

export const newEngineShares = (): EngineShares => ({
  [GAME_INPUT.REVS]: 0,
  [GAME_INPUT.THROTTLE]: 0,
  [GAME_INPUT.OVERRUN]: 1,
  [GAME_INPUT.BOOST]: 0,
  [GAME_INPUT.KICK]: 0,
  [GAME_INPUT.SPEED]: 0,
  [GAME_INPUT.DAMAGE]: 0,
  [GAME_INPUT.STARTER]: 0,
});

const share = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Changes gear if the speed calls for it, and writes the engine's inputs into `out` (given, so nothing is made each
 * frame): the revs within the gear, the throttle either way, the speed and the damage.
 */
export function engineShares(box: Gearbox, d: Driving, out: EngineShares): EngineShares {
  const speed = d.topMs > 0 ? share(Math.abs(d.speedMs) / d.topMs) : 0;
  const throttle = share(Math.abs(d.throttle));
  const span = 1 / GEARS;
  while (box.gear < GEARS - 1 && speed >= (box.gear + 1) * span) box.gear++;
  while (box.gear > 0 && speed < box.gear * span - SHIFT_DOWN_MARGIN) box.gear--;
  // how far through the gear the speed is; under 0 just after the change down's margin
  const through = share((speed - box.gear * span) / span);
  const low = box.gear === 0 ? 0 : REVS_AFTER_SHIFT;
  const high = box.gear === GEARS - 1 ? TOP_GEAR_REVS : 1;
  const fromSpeed = low + (high - low) * through;
  // standing still, the throttle revs the engine before the car has moved; the speed takes over as it gathers
  const free = box.gear === 0 ? FREE_REVS * throttle * (1 - through) : 0;
  out[GAME_INPUT.REVS] = share(Math.max(fromSpeed, free));
  out[GAME_INPUT.THROTTLE] = throttle;
  out[GAME_INPUT.OVERRUN] = 1 - throttle;
  out[GAME_INPUT.BOOST] = 0; // only a boost opens it (boostShares)
  out[GAME_INPUT.KICK] = 0; // only a boost firing kicks it (boostKick)
  out[GAME_INPUT.SPEED] = speed;
  out[GAME_INPUT.DAMAGE] = share(d.damageShare);
  out[GAME_INPUT.STARTER] = 0; // only the start turns it on (EngineSound)
  return out;
}

/**
 * A burnout (#1182): the wheels spinning against the brake rev the engine as if the clutch were in first, though the
 * car stands still. Revs as shares of the rev range; rates per second. Tuned with the sound designer, to be tuned by ear.
 */
export const BURNOUT_REVS = {
  /** the revs as the wheels first break loose, and how far above that their hardest spin takes them */
  FLOOR: 0.3,
  SPAN: 0.55,
  /** how fast they climb, and fall as the tyres bite: a burnout's revs don't jump either way */
  RISE_PER_S: 1.4,
  FALL_PER_S: 2.5,
} as const;

/** The revs a burnout gives the engine, as they follow it; one per car that sounds. */
export interface BurnoutRevs {
  revs: number;
}

export const newBurnoutRevs = (): BurnoutRevs => ({ revs: 0 });

/**
 * Moves a burnout's revs towards where `spin` (burnout() in tyres.ts, 0 to 1) puts them, over `dt` seconds, and
 * returns them: back at 0 once the wheels grip, so the driving's revs are the engine's again.
 */
export function followBurnout(state: BurnoutRevs, spin: number, dt: number): number {
  const target = spin > 0 ? BURNOUT_REVS.FLOOR + BURNOUT_REVS.SPAN * spin : 0;
  const rising = target > state.revs;
  const step = (rising ? BURNOUT_REVS.RISE_PER_S : BURNOUT_REVS.FALL_PER_S) * dt;
  state.revs = rising ? Math.min(target, state.revs + step) : Math.max(target, state.revs - step);
  return state.revs;
}

/**
 * The drift's mini-turbo firing (#1186): the revs lift and the throttle opens while it runs, the orange spark's more
 * than the blue's, and as it runs out the throttle shuts for a moment with the revs still up, so the engine's own
 * overrun crackles. Tuned with the sound designer, to be tuned by ear.
 */
export const BOOST_REVS = {
  /** how far the orange spark's boost lifts the revs; the blue's lifts them this share of that */
  LIFT: 0.18,
  BLUE_SHARE: 0.6,
  /** the throttle while each boost runs */
  ORANGE_THROTTLE: 1,
  BLUE_THROTTLE: 0.85,
  /** how long the throttle stays shut as a boost runs out (s) */
  CRACKLE_S: 0.3,
} as const;

/**
 * how far a drift charging its mini-turbo lifts the revs at the orange spark; the blue lifts them half that, the
 * spark's own share (TURBO_SPARK): the engine strains a step harder at each spark, as the car's own sound. Under the
 * boost's lift (BOOST_REVS.LIFT), so the revs still climb as the boost fires and this lift goes
 */
export const CHARGE_REVS_LIFT = 0.1;

/**
 * how long the engine's overrun crackles as a drift reaches each spark (s), its revs held, while it half pulls: a
 * "brap" in the car's own voice under the backfire, longer at the orange. Over 0.15 s, the glide the engine's pops once took (they
 * are gone, #1416, so this is now a brief dip: #1423 asks whether to keep it), or it barely opens; longer reads as the driver backing out of the drift
 */
export const CHARGE_LET_OFF_S = { BLUE: 0.2, ORANGE: 0.28 } as const;
/**
 * the throttle at most while it crackles at a drift's step: half lifted, as a driver blips. At full throttle the
 * engine's pull covers its own pops (measured: they add under 1 dB above 500 Hz); shut, the engine goes dull
 */
export const CHARGE_LET_OFF_THROTTLE = 0.5;

/** Writes a drift's charge into the engine's inputs in `out`: the revs a step up at each spark it has reached. */
export function chargeShares(spark: TurboSpark, out: EngineShares): EngineShares {
  out[GAME_INPUT.REVS] = share(out[GAME_INPUT.REVS] + CHARGE_REVS_LIFT * spark);
  return out;
}

/**
 * The boost's kick as it fires: the engine's own pull surging, through its own exhaust (the engine's `kick`), so the
 * boom is each car's own and comes through over its engine, where a boom of its own beside it was heard under the
 * engine, at the same loudness and in the same band. To be tuned by ear.
 */
export const BOOST_KICK = {
  /** how long the kick takes to die away (s): the orange's longer, as its whoff is */
  BLUE_S: 0.18,
  ORANGE_S: 0.3,
  /** how hard the blue's kick is, as a share of the orange's */
  BLUE_SHARE: 0.7,
} as const;

/**
 * The kick `sinceFireS` after a boost from `spark` fired, 0 to 1: full the moment it fires, then falling away in a
 * straight line; the engine's glide on it (KICK_SMOOTH_S in engine.ts) rounds the fall off into a hit's tail. 0 before
 * it fires and once it has died away.
 */
export function boostKick(spark: BoostSpark, sinceFireS: number): number {
  const orange = spark === TURBO_SPARK.ORANGE;
  const lengthS = orange ? BOOST_KICK.ORANGE_S : BOOST_KICK.BLUE_S;
  if (!(sinceFireS >= 0 && sinceFireS < lengthS)) return 0;
  return (1 - sinceFireS / lengthS) * (orange ? 1 : BOOST_KICK.BLUE_SHARE);
}

/** The spark a boost was fired from: a boost only ever comes from one (tyres.ts). */
export type BoostSpark = typeof TURBO_SPARK.BLUE | typeof TURBO_SPARK.ORANGE;

/** Where a boost is: running, just run out (the crackle), or neither. */
export const BOOST_PHASE = { NONE: 'none', FIRING: 'firing', CRACKLING: 'crackling' } as const;
export type BoostPhase = (typeof BOOST_PHASE)[keyof typeof BOOST_PHASE];

/** Writes a boost's lift into the engine's inputs in `out`, for a boost from `spark` that is at `phase`. */
export function boostShares(spark: BoostSpark, phase: BoostPhase, out: EngineShares): EngineShares {
  if (phase === BOOST_PHASE.NONE) return out;
  const orange = spark === TURBO_SPARK.ORANGE;
  // the engine opens up while it runs, the blue's less; not as it runs out, when it crackles
  out[GAME_INPUT.BOOST] = phase === BOOST_PHASE.FIRING ? (orange ? 1 : BOOST_REVS.BLUE_SHARE) : 0;
  out[GAME_INPUT.REVS] = share(out[GAME_INPUT.REVS] + BOOST_REVS.LIFT * (orange ? 1 : BOOST_REVS.BLUE_SHARE));
  out[GAME_INPUT.THROTTLE] =
    phase === BOOST_PHASE.FIRING
      ? Math.max(out[GAME_INPUT.THROTTLE], orange ? BOOST_REVS.ORANGE_THROTTLE : BOOST_REVS.BLUE_THROTTLE)
      : 0;
  return out;
}
