// Recoil that moves the aim (#17): a share of each shot's kick turns the look you aim with up, and a little to one side
// in fast fire, as a debt that comes back once you stop. Fire faster than it comes back and the aim climbs, which you
// hold down; a slow gun hops and is back before its next shot. Pulling the aim down yourself pays the debt off, so the
// way back never pulls against you. The kick itself is gun-feel.ts's; the arm, the gun and the view's spring still
// show it on top. Pure: no DOM, no three.js. The look it turns is the weapons' (pickadoll.ts).
import type { Tunables } from './tunables';

/** What the aim owes the kicks so far, plain data: one per player, for the look they aim with. */
export interface Recoil {
  /** how far the kicks have turned the aim up and not yet come back (rad, 0 or more) */
  climbRad: number;
  /** and to the side (rad, either way: + to the right) */
  driftRad: number;
  /** since the last shot (s) */
  sinceShotS: number;
  /** the way this hold of the trigger leans: -1 left, +1 right, from its first shot's seed */
  pullSide: number;
}

// Each number's unit, range and meaning are in registerRecoilTunables below, and only there; the comments keep reasons.
export const RECOIL = {
  // a quarter of the gun's kick stays in the aim: a shotgun's 3.4° kick moves it 0.84°, a pea's barely at all
  CLIMB_SHARE: 0.25,
  // a shot this soon after the last counts as fast fire, and climbs this much more: spamming a pistol costs something,
  // and the Minigun at full speed climbs about 3.4°, which the overheat ends before it goes further
  STACK_S: 0.15,
  STACK_K: 1.5,
  // only fast fire goes to the side, and mostly one way per hold: a jitter every shot read as noise (#920's playtest)
  SIDE_SHARE: 0.35,
  SIDE_LEAN: 0.7,
  // the way back: slow while still firing, so fast fire levels off rather than climbing for ever; then nine tenths back
  // within 0.4 s of the last shot
  HOLD_S: 0.1,
  RECOVER_FIRING_PER_S: 1,
  RECOVER_PER_S: 8,
  // a guard for tuned-up numbers: no gun reaches it at these
  MAX_RAD: 0.09,
  // a thumb can't make fine corrections: half the climb on a touch screen, and no drift
  TOUCH_K: 0.5,
  // a small shooter is thrown about more, a big one is sturdier: the climb is divided by the body's size to this power,
  // so EPA-lillebror, drawn at two thirds, climbs 1.5 times a grown-up's, and a body half as big again two thirds of it
  SIZE_POWER: 1,
};

/** Who fires, as far as the recoil cares. */
export interface Shooter {
  /** aims with a thumb on a touch screen */
  readonly touch: boolean;
  /** the body's size, times a grown-up's: under 1 for a child, over 1 for a big one */
  readonly sizeK: number;
}

/** the sizes the recoil takes, times a grown-up's: past these a body is no longer one the game draws */
const SIZE_MIN_K = 0.25,
  SIZE_MAX_K = 4;

/** How much a body of `sizeK` (times a grown-up's) is thrown about by a kick, times a grown-up's: more when small. */
export const steadinessOf = (sizeK: number) => Math.min(SIZE_MAX_K, Math.max(SIZE_MIN_K, sizeK)) ** -RECOIL.SIZE_POWER;

/** A recoil with nothing owed. */
export const newRecoil = (): Recoil => ({
  climbRad: 0,
  driftRad: 0,
  sinceShotS: Number.POSITIVE_INFINITY,
  pullSide: 1,
});

/** Forgets what is owed: the look you aim with changed (aiming on or off, first person on or off, into a car). */
export function clearRecoil(r: Recoil): void {
  r.climbRad = r.driftRad = 0;
}

/** A turn of the aim (rad): up, and to the right. */
export interface AimTurn {
  up: number;
  side: number;
}

/**
 * One shot of a gun that kicks `kickRad` (kickOf), fired by `shooter`: the turn it gives the aim, in `out`. `seed` is the shot's own roll
 * (0..1), already drawn for it, so this takes nothing from the game's random numbers. Add what the look really turned,
 * after its limits, with owe().
 */
export function recoilShot(r: Recoil, kickRad: number, seed: number, shooter: Shooter, out: AimTurn): AimTurn {
  const isFast = r.sinceShotS < RECOIL.STACK_S;
  if (!isFast) r.pullSide = seed < 0.5 ? -1 : 1; // a new hold of the trigger picks its way
  r.sinceShotS = 0;
  const { touch } = shooter,
    up =
      RECOIL.CLIMB_SHARE *
      kickRad *
      (isFast ? RECOIL.STACK_K : 1) *
      (touch ? RECOIL.TOUCH_K : 1) *
      steadinessOf(shooter.sizeK);
  out.up = up;
  out.side =
    isFast && !touch
      ? RECOIL.SIDE_SHARE * up * (RECOIL.SIDE_LEAN * r.pullSide + (1 - RECOIL.SIDE_LEAN) * (2 * seed - 1))
      : 0;
  return out;
}

/** The look turned `up` and `side` (rad) for a shot, as far as its limits let it: that much is owed back. */
export function owe(r: Recoil, up: number, side: number): void {
  r.climbRad = Math.min(RECOIL.MAX_RAD, Math.max(0, r.climbRad + up));
  r.driftRad = Math.max(-RECOIL.MAX_RAD, Math.min(RECOIL.MAX_RAD, r.driftRad + side));
}

/**
 * You turned the aim yourself, `up` and `side` (rad): down pays the climb off, and against the drift pays it off,
 * never past nothing; up, or with the drift, owes nothing more.
 */
export function recoilLooked(r: Recoil, up: number, side: number): void {
  if (up < 0) r.climbRad = Math.max(0, r.climbRad + up);
  if (side * r.driftRad < 0)
    r.driftRad = r.driftRad > 0 ? Math.max(0, r.driftRad + side) : Math.min(0, r.driftRad + side);
}

/** Moves the way back on by `dt` (s): the turn it gives the aim this step, in `out` (down and back from the side). */
export function stepRecoil(r: Recoil, dt: number, out: AimTurn): AimTurn {
  r.sinceShotS += dt;
  const k = r.sinceShotS < RECOIL.HOLD_S ? RECOIL.RECOVER_FIRING_PER_S : RECOIL.RECOVER_PER_S,
    share = 1 - Math.exp(-k * dt),
    up = r.climbRad * share,
    side = r.driftRad * share;
  r.climbRad -= up;
  r.driftRad -= side;
  if (r.climbRad < 1e-6) r.climbRad = 0;
  if (Math.abs(r.driftRad) < 1e-6) r.driftRad = 0;
  out.up = -up;
  out.side = -side;
  return out;
}

/** Adds the recoil's numbers to the registry, as `feel.recoil*`, beside the rest of the feel (registerGunFeelTunables). */
export function registerRecoilTunables(t: Tunables): void {
  t.addFields('feel', RECOIL, {
    CLIMB_SHARE: {
      name: 'recoil',
      unit: 'share',
      min: 0,
      max: 1,
      help: "how much of the gun's kick turns the aim for real, and comes back after; 0 for a kick you only see",
    },
    STACK_S: {
      name: 'recoil-fast-gap',
      unit: 's',
      min: 0,
      max: 0.5,
      help: 'a shot this soon after the last counts as fast fire: it climbs more and goes to the side',
    },
    STACK_K: { name: 'recoil-fast', unit: 'share', min: 1, max: 3, help: 'how much more fast fire climbs, times' },
    SIDE_SHARE: {
      name: 'recoil-side',
      unit: 'share',
      min: 0,
      max: 1,
      help: "how much of fast fire's climb also goes to the side",
    },
    SIDE_LEAN: {
      name: 'recoil-side-lean',
      unit: 'share',
      min: 0,
      max: 1,
      help: 'how much of the side is one steady lean for each hold of the trigger (1) rather than a jitter each shot (0)',
    },
    HOLD_S: {
      name: 'recoil-hold',
      unit: 's',
      min: 0,
      max: 0.5,
      help: 'for this long after a shot the aim comes back at recoil-return-firing, after that at recoil-return',
    },
    RECOVER_FIRING_PER_S: {
      name: 'recoil-return-firing',
      unit: '1/s',
      min: 0,
      max: 10,
      help: 'how fast the aim comes back while still firing: where fast fire levels off',
    },
    RECOVER_PER_S: {
      name: 'recoil-return',
      unit: '1/s',
      min: 1,
      max: 40,
      help: 'how fast the aim comes back once you stop firing; higher is snappier',
    },
    MAX_RAD: { name: 'recoil-max', unit: 'rad', min: 0, max: 0.5, help: 'the most the aim can owe, up or to the side' },
    TOUCH_K: {
      name: 'recoil-touch',
      unit: 'share',
      min: 0,
      max: 1,
      help: 'how much of the climb a touch screen gets, times; it gets no side',
    },
    SIZE_POWER: {
      name: 'recoil-size',
      unit: 'power',
      min: 0,
      max: 3,
      help: "how much a small body climbs more and a big one less: the climb is divided by the body's size to this power",
    },
  });
}
