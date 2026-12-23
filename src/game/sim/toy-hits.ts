// Hits on an RC plane from another player's toy guns (#703, lab rc with lab multiplayer): a dogfight, as in Toy
// Commander. What a hit does comes from its ammo's effects (./ammo.ts): paint splats on it, a knock or a throw wobbles
// it, and damage wears it. Worn past half, its drag rises and its motor sputters; worn through, it is shot down: the
// motor dies, the stick answers a little, it spirals down and breaks at the first touch, and is back at its stand mended.
// Plain data and functions: no three.js, no DOM.
import { clamp } from '#world/math';
import { hash01 } from '#world/random';
import { type Ammo, EffectKind } from './ammo';
import type { PlaneSpec, PlaneStick, RcPlane } from './rc-plane';
import type { GunPart } from './toy-parts';

/** m round a plane's middle that a shot passing counts as a hit: about half its wing's span */
export const HIT_RADIUS_M = 0.7;
/** m the plane's middle is above its `y`: the fuselage, GEAR_M under `y` and 0.2 m over its wheels' bottom */
const MIDDLE_UP_M = 0.08;
/** rad a knock or a throw rolls the plane, one way or the other, and pitches its nose down, per kick */
const WOBBLE_ROLL_RAD = 0.15,
  WOBBLE_NOSE_RAD = 0.03;
/**
 * kicks a second a stream of hits wobbles it at most, however many land: 0.12 rad/s of nose down under steady fire,
 * which a trainer's own levelling (PITCH_LEVEL_PER_S, 0.8/s) holds at about 0.15 rad below level, well above the
 * CRASH_NOSE_RAD it would crash on near the ground (0.35)
 */
export const WOBBLE_KICKS_PER_S = 4;
/** paint a hit puts on, per share of its ammo's splat and of the gun's size: about nine of a gegga gun's to cover it */
const PAINT_PER_SPLAT = 0.25;
/** s with no paint landing before the paint starts to wear off, and how fast it does (share a second) */
const PAINT_HOLD_S = 4,
  PAINT_FADE_PER_S = 0.04;
/** the wear past which it flies worse; below it a hit only wobbles it */
const WORN_FROM = 0.5;
/** the drag at full wear, times its own; and the least its top speed may fall to, times its stall */
const WORN_DRAG_MAX_K = 1.5,
  WORN_TOP_OVER_STALL = 1.3;
/** worn, its motor sputters once every SPUTTER_EVERY_S, for SPUTTER_S, at this share of its thrust */
const SPUTTER_EVERY_S = 1,
  SPUTTER_S = 0.2,
  SPUTTER_THRUST_K = 0.7;
/** shot down: the share of the stick it still answers, the bank it rolls towards (rad), and s before it breaks anyway */
const DOWNED_STICK_K = 0.3,
  SPIRAL_BANK_RAD = 0.6,
  DOWNED_BREAK_S = 6;
/** s after a throw that no hit lands, so a plane can't be shot down out of its owner's hand */
const THROWN_IMMUNE_S = 1.5;

/** Whether no hit lands on the plane now: on its wheels, shot down or broken, or just thrown. */
export function isImmune(p: Readonly<RcPlane>) {
  return p.onGround || p.downed || p.broken || p.thrownS < THROWN_IMMUNE_S;
}

/**
 * `hits` hits from a gun `gun` firing `ammo` on the plane `p`: what each of the ammo's effects does to a plane. A splat
 * paints it in the ammo's colours, a knock or a throw wobbles it (its way rolled from `seed`, 0 to 1; at most
 * WOBBLE_KICKS_PER_S times a second), and damage wears
 * it by the gun's own damage, unless `damages` is false (the room's rule, ToyHits.PAINT). Nothing lands on an immune
 * plane. Returns whether this shot it down.
 */
export function hitToy(
  p: RcPlane,
  ammo: Ammo,
  gun: Pick<GunPart, 'sizeK' | 'damage'>,
  hits: number,
  seed: number,
  damages = true,
): boolean {
  if (hits <= 0 || isImmune(p)) return false;
  for (const e of ammo.effects) {
    if (e.kind === EffectKind.SPLAT) {
      p.paint = Math.min(1, p.paint + PAINT_PER_SPLAT * e.sizeK * gun.sizeK * hits);
      p.paintAmmo = ammo.id;
      p.paintedS = 0;
    } else if (e.kind === EffectKind.KNOCK || e.kind === EffectKind.THROW) {
      if (p.wobbledS >= 1 / WOBBLE_KICKS_PER_S) {
        p.roll += (hash01(seed, 0) < 0.5 ? -1 : 1) * WOBBLE_ROLL_RAD;
        p.pitch -= WOBBLE_NOSE_RAD;
        p.wobbledS = 0;
      }
    } else if (e.kind === EffectKind.DAMAGE && damages) p.wear = Math.min(1, p.wear + gun.damage * hits);
  }
  if (p.wear < 1) return false;
  p.downed = true;
  p.downedS = 0;
  return true;
}

/**
 * One step of what hits left on the plane: the paint wears off, the worn motor's sputter goes round, and a plane shot
 * down counts towards breaking. Returns true when a plane shot down has been in the air DOWNED_BREAK_S and breaks now.
 */
export function stepHits(p: RcPlane, dt: number): boolean {
  if (p.thrownS < THROWN_IMMUNE_S) p.thrownS += dt;
  p.wobbledS += dt;
  p.paintedS += dt;
  if (p.paintedS > PAINT_HOLD_S) p.paint = Math.max(0, p.paint - PAINT_FADE_PER_S * dt);
  if (p.paint === 0) p.paintAmmo = null;
  p.sputterS = p.wear > WORN_FROM ? (p.sputterS + dt) % SPUTTER_EVERY_S : 0;
  if (!p.downed || p.broken || p.onGround) return false;
  p.downedS += dt;
  return p.downedS >= DOWNED_BREAK_S;
}

/** Whether the worn motor sputters now. */
export const isSputtering = (p: Readonly<RcPlane>) => p.wear > WORN_FROM && !p.downed && p.sputterS < SPUTTER_S;

/** The drag a plane worn `wear` flies with, times its own: 1 to WORN_FROM, rising to WORN_DRAG_MAX_K at full wear. */
export const wornDragK = (wear: number) =>
  1 + (WORN_DRAG_MAX_K - 1) * clamp((wear - WORN_FROM) / (1 - WORN_FROM), 0, 1);

/**
 * What the plane `p`, built to fly as `P`, flies as now that it is worn: more drag, though never so much that its top
 * speed falls under WORN_TOP_OVER_STALL × its stall, and less thrust while its motor sputters. `P` itself while it
 * isn't worn; otherwise written into `out`.
 */
export function wornSpec(P: PlaneSpec, p: Readonly<RcPlane>, out: PlaneSpec): PlaneSpec {
  if (p.wear <= WORN_FROM) return P;
  Object.assign(out, P);
  const top = WORN_TOP_OVER_STALL * P.STALL_MS;
  out.DRAG_PER_M = Math.min(P.DRAG_PER_M * wornDragK(p.wear), Math.max(P.DRAG_PER_M, P.THRUST_MS2 / (top * top)));
  if (isSputtering(p)) out.THRUST_MS2 = P.THRUST_MS2 * SPUTTER_THRUST_K;
  return out;
}

/**
 * The stick a plane shot down flies on, from the stick its owner holds: no motor, a share of the stick, and a bank
 * towards SPIRAL_BANK_RAD the way it already leans, so it spirals down. Written into `out`.
 */
export function downedStick(p: Readonly<RcPlane>, stick: Readonly<PlaneStick>, bankMaxRad: number, out: PlaneStick) {
  const way = p.roll < 0 ? -1 : 1;
  out.bank = clamp((way * SPIRAL_BANK_RAD) / bankMaxRad + DOWNED_STICK_K * stick.bank, -1, 1);
  out.climb = DOWNED_STICK_K * stick.climb;
  out.throttle = 0;
  return out;
}

type Vec = { x: number; y: number; z: number };

/**
 * Whether a shot that moved from `a` to `b` this frame passed within HIT_RADIUS_M of the middle of a plane at `p` (its
 * `y` as the sim's, above sea level): the nearest point of the segment to it.
 */
export function shotPassesPlane(a: Readonly<Vec>, b: Readonly<Vec>, p: Readonly<Vec>): boolean {
  const cy = p.y + MIDDLE_UP_M,
    dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    len2 = dx * dx + dy * dy + dz * dz,
    t = len2 > 0 ? clamp(((p.x - a.x) * dx + (cy - a.y) * dy + (p.z - a.z) * dz) / len2, 0, 1) : 0,
    ex = a.x + dx * t - p.x,
    ey = a.y + dy * t - cy,
    ez = a.z + dz * t - p.z;
  return ex * ex + ey * ey + ez * ez <= HIT_RADIUS_M * HIT_RADIUS_M;
}
