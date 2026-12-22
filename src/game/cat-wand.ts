// Playing with your cat with a cat wand (#1892): Leka puts a wand in your hand, its feather on the ground where you
// look, and your cat stalks it, wiggles and pounces. Flick the feather away in the wiggle and it misses; hold it still
// and it catches it. Plain data and functions: cats.ts moves the cat, the page reads where you look, render/ draws it.
import type { PointXZ as Point } from '#world/buildings';
import type { Cat } from './cats';

/** where the feather lies from you, as you look down at it (steep, the camera's top pitch) and out (level) (m) */
export const WAND_NEAR_M = 0.8,
  WAND_FAR_M = 2.2,
  // and this far to the right of where the camera looks (rad), on your wand hand's side: straight ahead, you'd stand
  // between the camera and the feather, and hide it and your cat
  WAND_RIGHT_RAD = 0.45;
const PITCH_LEVEL = 0.06, // the camera's pitch, level and steepest (rad): the clamp main.ts keeps it in
  PITCH_STEEP = 1.25;
const TOY_MS = 4, // the feather follows your aim this fast at most (m/s), so it can't jump
  TOY_MOVING_MS = 0.3; // faster than this it moves, and catches the cat's eye (m/s)
const WAND_BORED_S = 4, // a feather still this long bores the cat: playing ends (s)
  WAND_STALK_M = 4, // the cat creeps toward a moving feather from this far (m)
  WAND_POUNCE_FAR_M = 1.4, // and pounces at it from this close (m)
  WAND_POUNCE_NEAR_M = 0.5, // but not closer, where it just watches it
  WAND_FRESH_S = 1, // it pounces only at a feather that has moved this lately (s)
  WAND_CATCH_M = 0.3, // it lands this close to the feather: caught
  WAND_REST_S = 1.5, // after a pounce, caught or missed, it sits this long before it plays on (s)
  WAND_CATCHES = 3, // it is tired after this many catches
  WAND_LONGEST_S = 60; // and playing ends after this long whatever happens (s)
export const WAND_STALK_MS = 0.5, // how fast it creeps (m/s)
  WAND_CROUCH_MIN_S = 0.8, // how long it crouches before each pounce, its rear wiggling at the end: a little different each time (s)
  WAND_CROUCH_SPREAD_S = 0.4;

/** One game with the wand: your cat, where the feather is and where you aim it, and how the game goes. */
export interface WandPlay {
  cat: Cat;
  /** where the feather lies, and lay a step before, to draw it between the two (m) */
  toy: Point;
  was: Point;
  /** how long it has been playing, and since the feather last moved (s) */
  t: number;
  stillS: number;
  /** the cat's catches so far, and how long it rests before it plays on (s) */
  catches: number;
  restS: number;
  /** where the pounce under way is to land, from where the feather was when the cat crouched (its `pounce`): null between pounces */
  landing: Point | null;
}

/** Why a game with the wand ended. */
export const WandEnd = {
  PUT_AWAY: 'put-away', // E, or the Use button
  WALKED: 'walked', // you walked off
  BORED: 'bored', // the feather lay still
  TIRED: 'tired', // enough catches, or long enough
  CALLED_OFF: 'called-off', // a car, a house, Bulten, a scare: something else took over
} as const;
export type WandEnd = (typeof WandEnd)[keyof typeof WandEnd];

export function startWand(cat: Cat, player: Point, yaw: number, pitch: number): WandPlay {
  const toy = wandAim(player, yaw, pitch, { x: 0, z: 0 });
  return { cat, toy, was: { ...toy }, t: 0, stillS: 0, catches: 0, restS: 0, landing: null };
}

/**
 * Where you aim the feather, into `out`: on the ground the way the camera looks (`yaw`, 0 north), a little to its right,
 * nearer the steeper you look down (`pitch`).
 */
export function wandAim(player: Point, yaw: number, pitch: number, out: Point) {
  const down = Math.min(1, Math.max(0, (pitch - PITCH_LEVEL) / (PITCH_STEEP - PITCH_LEVEL))),
    d = WAND_FAR_M + (WAND_NEAR_M - WAND_FAR_M) * down;
  out.x = player.x + Math.sin(yaw + WAND_RIGHT_RAD) * d;
  out.z = player.z - Math.cos(yaw + WAND_RIGHT_RAD) * d;
  return out;
}

const _aim = { x: 0, z: 0 };

/** One step of the feather: toward where you aim, no faster than TOY_MS. */
export function moveToy(w: WandPlay, player: Point, yaw: number, pitch: number, dt: number) {
  wandAim(player, yaw, pitch, _aim);
  w.was.x = w.toy.x;
  w.was.z = w.toy.z;
  const dx = _aim.x - w.toy.x,
    dz = _aim.z - w.toy.z,
    d = Math.hypot(dx, dz),
    step = Math.min(d, TOY_MS * dt);
  if (step > 0) {
    w.toy.x += (dx / d) * step;
    w.toy.z += (dz / d) * step;
  }
  w.t += dt;
  w.stillS = dt > 0 && step / dt > TOY_MOVING_MS ? 0 : w.stillS + dt;
  if (w.restS > 0) w.restS -= dt;
}

/** What the cat does about the feather this step, when it isn't pouncing or resting: watches it, stalks it, or pounces. */
export const WandMove = { WATCH: 'watch', STALK: 'stalk', POUNCE: 'pounce' } as const;
export type WandMove = (typeof WandMove)[keyof typeof WandMove];

export function wandMove(w: WandPlay): WandMove {
  if (w.restS > 0 || w.landing) return WandMove.WATCH;
  const d = Math.hypot(w.toy.x - w.cat.x, w.toy.z - w.cat.z),
    fresh = w.stillS < WAND_FRESH_S && w.stillS < w.t; // still for the whole game so far: you haven't flicked it yet
  if (fresh && d >= WAND_POUNCE_NEAR_M && d <= WAND_POUNCE_FAR_M) return WandMove.POUNCE;
  if (fresh && d > WAND_POUNCE_FAR_M && d < WAND_STALK_M) return WandMove.STALK;
  return WandMove.WATCH;
}

/** A pounce has landed: whether it caught the feather. Either way the cat rests a moment. */
export function landed(w: WandPlay) {
  const L = w.landing;
  w.landing = null;
  w.restS = WAND_REST_S;
  const caught = !!L && Math.hypot(w.toy.x - L.x, w.toy.z - L.z) < WAND_CATCH_M;
  if (caught) w.catches++;
  return caught;
}

/** Whether the game is over by itself: tired, or bored (not mid-pounce). */
export function wandOver(w: WandPlay): WandEnd | null {
  if (w.restS > 0 || w.landing) return null; // not in the middle of a pounce or the rest after it
  if (w.catches >= WAND_CATCHES || w.t >= WAND_LONGEST_S) return WandEnd.TIRED;
  if (w.stillS >= WAND_BORED_S) return WandEnd.BORED;
  return null;
}
