// Pretend revs (docs/plans/audio.md, "How the engine would work"): the cars have a speed and a throttle but no engine,
// so what the engine's sound follows is worked out here. Revs climb with speed inside a gear and drop at each gear
// change, and that rise and drop is most of what makes a sound read as a car. Plain data and functions: only the sound
// reads them, the driving doesn't.
import { GAME_INPUT, type GameInput } from './kinds';

/** how many gears the car's top speed is divided into */
const GEARS = 3;
/** where the revs land after a change up, as a share of the rev range: the drop that is heard as the change */
const REVS_AFTER_SHIFT = 0.45;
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

/** the skid and the ground under it are the tyres' own, and a hit's hardness the impacts' */
type TyreInput =
  | typeof GAME_INPUT.SKID
  | typeof GAME_INPUT.TREAD
  | typeof GAME_INPUT.CHARGE
  | typeof GAME_INPUT.SPARK
  | typeof GAME_INPUT.HARD
  | typeof GAME_INPUT.GRAVEL
  | typeof GAME_INPUT.GRASS
  | typeof GAME_INPUT.IMPACT
  | typeof GAME_INPUT.SHATTER;
/** The game's values for a sound's inputs, each a share from 0 to 1 (kinds.ts). */
export type EngineShares = Record<Exclude<GameInput, TyreInput>, number>;

export const newEngineShares = (): EngineShares => ({
  [GAME_INPUT.REVS]: 0,
  [GAME_INPUT.THROTTLE]: 0,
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
  const fromSpeed = low + (1 - low) * through;
  // standing still, the throttle revs the engine before the car has moved; the speed takes over as it gathers
  const free = box.gear === 0 ? FREE_REVS * throttle * (1 - through) : 0;
  out[GAME_INPUT.REVS] = share(Math.max(fromSpeed, free));
  out[GAME_INPUT.THROTTLE] = throttle;
  out[GAME_INPUT.SPEED] = speed;
  out[GAME_INPUT.DAMAGE] = share(d.damageShare);
  out[GAME_INPUT.STARTER] = 0; // only the start turns it on (EngineSound)
  return out;
}
