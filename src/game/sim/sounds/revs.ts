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

/** The game's values for a sound's inputs, each a share from 0 to 1 (kinds.ts). */
/** the skid and the ground under it are the tyres' own */
type TyreInput =
  | typeof GAME_INPUT.SKID
  | typeof GAME_INPUT.TREAD
  | typeof GAME_INPUT.CHARGE
  | typeof GAME_INPUT.SPARK
  | typeof GAME_INPUT.HARD
  | typeof GAME_INPUT.GRAVEL
  | typeof GAME_INPUT.GRASS;
export type EngineShares = Record<Exclude<GameInput, TyreInput>, number>;

export const newEngineShares = (): EngineShares => ({
  [GAME_INPUT.REVS]: 0,
  [GAME_INPUT.THROTTLE]: 0,
  [GAME_INPUT.SPEED]: 0,
  [GAME_INPUT.DAMAGE]: 0,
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
  return out;
}
