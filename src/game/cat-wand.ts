// Playing with your cat with a cat wand (#1892): Leka puts a wand in your hand, its feather on a string from the tip,
// and your cat stalks it, wiggles and pounces, or leaps up at it dangled in the air. Yank the feather away as it jumps,
// or flick it up, and it misses; hold it still and it catches it. Walk or run on, and you drag the feather behind you, your
// cat running after it (#1906). Plain data and functions: cats.ts moves the cat, the page reads where you look, render/ draws it.
import type { PointXZ as Point } from '#world/buildings';
import { clamp, wrap } from '#world/math';
import type { Cat } from './cats';
import type { ClearStep } from './sim/grid-path';
import { makeRope, type Point3, type Rope, stepRope } from './sim/rope';

// You hold the wand out, and the string hangs from its tip (sim/rope.ts, #1904): where you look moves the tip, and the
// string and the feather on its end follow as gravity has them, dragged along the ground, swung, flicked up into the
// air by a quick sweep, or dangled.
// While you play, the camera holds still and your look (the mouse, a drag on a touch screen) moves the wand instead,
// like a pointer: across the screen it turns you and the wand, and up and down it raises and lowers it. You hold your
// arm and the wand out straight, one line from the shoulder: the lower you point it, the nearer the tip.
/** where your right shoulder is, over the ground and to the right of you, and how long the arm and the stick are (m) */
const SHOULDER_Y_M = 1.42, // as the player's model has it (render/player-pose.ts)
  SHOULDER_RIGHT_M = 0.33,
  ARM_M = 0.66, // the hand is this far along the arm (render/cat-wand.ts's HAND_Y)
  STICK_M = 0.75,
  REACH_M = ARM_M + STICK_M;
/** how far below level you can point the arm and the wand: highest, above level, and lowest, the tip near the ground;
 * and at first, the feather lying on the ground (rad) */
const ARM_UP_RAD = -0.6,
  ARM_LOW_RAD = 0.95,
  ARM_START_RAD = 0.75;
/** walking, you swing your arm back this far below level, past straight down, and the wand with it: its tip low behind
 * you, the feather dragged along the ground after you (rad) */
const ARM_TRAIL_RAD = Math.PI / 2 + 0.6;
/** you first aim this far to the right of where the camera looks (rad): straight ahead, you'd stand between the camera
 * and the feather, and hide it and your cat */
const START_RIGHT_RAD = 0.45;
/** how far your look moves the tip across (m per pixel of look): about what it turns the camera at arm's length */
export const WAND_STEER_M_PER_PX = 0.008;
/** you turn with the wand no further than this either side of where the camera looks (rad): further round, you'd
 * stand between the camera and the feather */
const TURN_MOST_RAD = 1.2;
/** and how far it raises or lowers the arm and the wand (rad per pixel of look): the same, at arm's length */
export const WAND_TILT_RAD_PER_PX = WAND_STEER_M_PER_PX / REACH_M;
export const WAND_STRING_M = 0.85, // the string, from the tip to the feather: long enough to reach the ground from the tip held level
  WAND_STRING_POINTS = 8;
const TIP_MS = 5, // your hand moves the tip this fast at most (m/s): a mouse can turn the camera faster than an arm swings
  ARM_SWING_RADS = TIP_MS / REACH_M, // and so swings the arm and the wand round this fast, behind you and back (rad/s)
  STRING_DRAG = 0.06; // the share of its move the string and the feather lose to the air each step: a feather floats
const TOY_MOVING_MS = 0.3, // the feather faster than this, along or up and down, moves, and catches the cat's eye (m/s)
  TOY_FLICK_MS = 0.8; // and rising faster than this it was flicked up: it twitches
const WAND_BORED_S = 4, // a feather still this long bores the cat: playing ends (s)
  WAND_STALK_M = 4, // the cat creeps toward a moving feather from this far (m)
  WAND_TWITCH_STALK_M = 6, // and toward a twitching one from this far: a flick catches its eye (m)
  WAND_TWITCH_S = 0.8, // a flick twitches the feather for this long (s)
  WAND_TWITCH_REST_S = 0.3, // and cuts the cat's rest after a pounce down to this: it can't resist (s)
  WAND_CATCH_UP_M = 0.15, // a feather higher than this is off the ground: a pounce that lands under it misses (m)
  WAND_POUNCE_FAR_M = 1.4, // and pounces at it from this close (m)
  WAND_POUNCE_NEAR_M = 0.5, // but not closer, where it just watches it
  WAND_REAIM_RAD = 0.8, // crouched, it keeps its aim on a feather this far to either side of where it first was (rad)
  WAND_LEAP_M = 0.6, // a feather dangled up off the ground, this close across, it leaps up at (m)
  WAND_LEAP_TOP_M = 0.9, // up to this high: higher, it waits for it to come down (m)
  WAND_SNATCH_M = 0.25, // at the top of its leap the feather is this close to the height it leapt for: snatched (m)
  WAND_FRESH_S = 1, // it pounces only at a feather that has moved this lately (s)
  WAND_CATCH_M = 0.3, // it lands this close to the feather: caught
  WAND_LEVEL_M = 0.5, // a bridge's deck this far above or below the ground you stand on isn't what the feather lies on: you wade beside it (m)
  WAND_REST_S = 1.5, // after a pounce, caught or missed, it sits this long before it plays on (s)
  WAND_CATCHES = 3, // it is tired after this many catches
  WAND_LONGEST_S = 60, // and playing ends after this long whatever happens (s)
  WAND_CHASE_MS = 1.2, // a feather dragged along the ground faster than this, it runs after rather than pounce at (m/s)
  WAND_CHASE_KEEP_M = 0.9, // running after it, it keeps this far behind it: in pouncing reach once it slows
  WAND_CHASE_K = 3, // and runs this much faster for each metre further back than that (m/s per m)
  WAND_CHASE_TOP_MS = 10, // up to this fast: faster than you run (player.ts's RUN_MS), so it keeps up and catches up (m/s)
  WAND_CHASE_AFTER_S = 3, // and runs on this long after you stop, at most: long enough to make up the ground a missed pounce at a run loses; then gives up (s)
  WAND_LOST_M = 3; // and still this far from the feather then, along its way round, a wall or the water held it up: at its top speed it would have come up on it, so it is lost behind them (m)
// Round a wall, your cat runs your way (#2393): the trail keeps the corners you turned, each where the straight line from
// the one before stopped being clear, so it runs from corner to corner. Where you went a way it can't (over a fence,
// through the water), it looks for its own way round, over a footbridge's end, say (sim/grid-path.ts); with none, it is
// held up at the edge, and loses you.
const WAND_TRAIL_LEG_M = 4, // a trail's leg is at most this long, so checking whether it is clear stays cheap (m)
  WAND_TRAIL_JUMP_M = 2, // you moved this far in one step: you were moved, and the trail starts again (m)
  WAND_TRAIL_POINTS = 32, // corners kept, oldest first: at most 128 m of trail, far longer than you can get from your cat
  WAND_TRAIL_LOOK_S = 0.2, // how often your cat looks whether it can see the feather, or the next corner (s)
  WAND_TRAIL_LOOKS = 3, // and how many corners further on it looks for, each time
  WAND_TRAIL_AT_M = 0.4, // this close to a corner, it has rounded it (m)
  WAND_WAY_AGAIN_S = 1; // after looking for its own way, it looks again no sooner than this, if it's held up again (s)
/** how far up a cat's paws reach over its body in a leap (m): it leaps this much less high than the feather */
const CAT_PAW_REACH_M = 0.25,
  CAT_LEAP_LEAST_M = 0.3; // and a leap goes at least this high: higher than a pounce along the ground (render/cat-meshes.ts)
export const WAND_STALK_MS = 0.5, // how fast it creeps (m/s)
  WAND_CROUCH_MIN_S = 0.8, // how long it crouches before each pounce, its rear wiggling at the end: a little different each time (s)
  WAND_CROUCH_SPREAD_S = 0.4,
  WAND_LEAP_CROUCH_S = 0.35; // and before a leap up, a quick one: the feather won't hang there long (s)

/** One game with the wand: your cat, where the feather is and where you aim it, and how the game goes. */
export interface WandPlay {
  cat: Cat;
  /** where you aim the wand's tip (y over the ground), and how far below level the arm points for it (m, rad): your look
   * moves it (steerWand) */
  aim: Point3;
  aimArmRad: number;
  /** and which way you face for it (rad, 0 north) */
  aimHeading: number;
  /** whether you have moved the wand yet this game: until you do, the cat only watches */
  hasSteered: boolean;
  /** where the wand's tip is (y over the ground), behind your aim as a hand moves, and the string hanging from it, the
   * feather on its end (m) */
  tip: Point3;
  /** which way you face (rad, 0 north), and how far below level you point your arm and the wand (rad), for the pose:
   * at the tip, so the arm and the stick stay one line */
  heading: number;
  armRad: number;
  rope: Rope;
  /** where the feather lies, and lay a step before (m): the string's end, read for the cat; and how fast it moves
   * along the ground (m/s) */
  toy: Point;
  was: Point;
  toyMs: number;
  /** whether you dragged the feather off behind you, walking or running, and your cat is still coming after it: set as
   * you move, and cleared once you have stopped, the feather has settled and it is in pouncing reach, or it has given up;
   * and how long since you stopped, counted only while the feather is low enough for your cat to chase (s) */
  dragged: boolean;
  stoppedS: number;
  /** whether it gave up the chase still far from the feather, held up by a wall or the water: it ends the game */
  lost: boolean;
  /** the corners of the way you walked, oldest first (recordTrail), and where you stood a step before (m); the first
   * corner your cat hasn't rounded yet (an index into `trail`: its length when it last saw the feather, so the first
   * corner you turned since that look is where it starts once it loses sight of it), and until it looks again which way to run
   * (s); and whether your last step wasn't clear, into the water or over a fence, so the trail starts where you come out */
  trail: Point[];
  trailWas: Point;
  trailAt: number;
  trailLookS: number;
  trailCut: boolean;
  /** whether, when it last looked, your cat could see a clear way to the feather: it runs straight at it until it
   * looks again, past any corner you turned since */
  seesToy: boolean;
  /** your cat's own way round, where yours went where it can't (FindWay), the next point of it it hasn't reached (an
   * index into `way`: its length when it isn't on it), whether it goes all the way to the feather or only as near as
   * it can get, and until it may look for one again (s) */
  way: Point[];
  wayAt: number;
  wayReaches: boolean;
  wayS: number;
  /** whether, when it last looked, your cat could see neither the feather nor a way on to it */
  heldUp: boolean;
  /** how high the feather is off the ground (m) */
  toyY: number;
  /** until its twitch from a flick is over (s) */
  twitchS: number;
  /** how long it has been playing, and since the feather last moved (s) */
  t: number;
  stillS: number;
  /** the cat's catches so far, and how long it rests before it plays on (s) */
  catches: number;
  restS: number;
  /** where the pounce under way is to land, where the feather is as the cat crouches: null between pounces */
  landing: Point | null;
  /** which way the feather was from the cat when it crouched (rad, 0 north) */
  crouchRad: number;
  /** for a leap up at a dangled feather, how high the feather was (m; 0 for a pounce along the ground), and whether the
   * cat had it at the top of the leap (null until it gets there) */
  leapM: number;
  snatched: boolean | null;
}

/** Why a game with the wand ended. */
export const WandEnd = {
  PUT_AWAY: 'put-away', // E, or the Use button
  BORED: 'bored', // the feather lay still
  TIRED: 'tired', // enough catches, or long enough
  CALLED_OFF: 'called-off', // a car, a house, Bulten, a scare: something else took over
  LOST: 'lost', // your cat fell far behind: held up by a wall or the water as it ran after the feather
  LEFT: 'left', // you were moved, and left it: R, Gripen! or a knock-out
} as const;
export type WandEnd = (typeof WandEnd)[keyof typeof WandEnd];

export function startWand(cat: Cat, player: Point, camYaw: number): WandPlay {
  const aim = { x: 0, y: 0, z: 0 },
    heading = camYaw + START_RIGHT_RAD;
  place(aim, player, heading, ARM_START_RAD);
  const tip = { ...aim },
    // the string hangs from the tip to the ground and lies out beyond it
    out = Math.sqrt(Math.max(0, WAND_STRING_M ** 2 - tip.y ** 2)),
    end = { x: tip.x + Math.sin(heading) * out, y: 0, z: tip.z - Math.cos(heading) * out };
  return {
    cat,
    aim,
    aimArmRad: ARM_START_RAD,
    aimHeading: heading,
    hasSteered: false,
    tip,
    heading,
    armRad: ARM_START_RAD,
    rope: makeRope(WAND_STRING_POINTS, WAND_STRING_M, tip, end),
    toy: { x: end.x, z: end.z },
    was: { x: end.x, z: end.z },
    toyMs: 0,
    dragged: false,
    stoppedS: 0,
    lost: false,
    trail: [{ x: player.x, z: player.z }],
    trailWas: { x: player.x, z: player.z },
    trailAt: 1,
    trailLookS: 0,
    trailCut: false,
    seesToy: true,
    way: [],
    wayAt: 0,
    wayReaches: false,
    wayS: 0,
    heldUp: false,
    toyY: 0,
    twitchS: 0,
    t: 0,
    stillS: 0,
    catches: 0,
    restS: 0,
    landing: null,
    crouchRad: 0,
    leapM: 0,
    snatched: null,
  };
}

/**
 * Your look moves your aim (`dx` right across the screen, `dy` down it, in pixels of look, as the camera's look
 * speed has them): across the way the camera looks (`camYaw`, 0 north), turning you after it, and up the screen
 * raising your arm and the wand, down lowering them, as far as they go.
 */
export function steerWand(w: WandPlay, player: Point, dx: number, dy: number, camYaw: number) {
  if (dx || dy) w.hasSteered = true;
  // across by turning you: the tip goes about as far as the pointer moved, at its reach
  const r = Math.hypot(SHOULDER_RIGHT_M, REACH_M * Math.cos(w.aimArmRad)),
    turned = wrap(w.aimHeading + (dx * WAND_STEER_M_PER_PX) / r - camYaw);
  w.aimHeading = camYaw + clamp(turned, -TURN_MOST_RAD, TURN_MOST_RAD);
  w.aimArmRad = clamp(w.aimArmRad + dy * WAND_TILT_RAD_PER_PX, ARM_UP_RAD, ARM_LOW_RAD);
  place(w.aim, player, w.aimHeading, w.aimArmRad);
}

/** Where the wand's tip is, into `out`, with you facing `heading` (rad, 0 north) and the arm `armRad` below level. */
function place(out: Point3, player: Point, heading: number, armRad: number) {
  const r = REACH_M * Math.cos(armRad), // out from the shoulder, along the way you face
    s = SHOULDER_RIGHT_M;
  out.x = player.x + Math.cos(heading) * s + Math.sin(heading) * r;
  out.z = player.z + Math.sin(heading) * s - Math.cos(heading) * r;
  out.y = SHOULDER_Y_M - REACH_M * Math.sin(armRad);
}

/** `a` moved toward `b` by at most `step`. */
function toward(a: number, b: number, step: number) {
  return a + clamp(b - a, -step, step);
}

/** Which way you face (rad, 0 north) to have (`x`, `z`) straight ahead of your right shoulder. */
function facing(player: Point, x: number, z: number) {
  const dx = x - player.x,
    dz = z - player.z;
  return Math.atan2(dx, -dz) - Math.asin(SHOULDER_RIGHT_M / Math.max(Math.hypot(dx, dz), SHOULDER_RIGHT_M));
}

/**
 * Holds the wand's tip where your arm and the wand reach it, as near as they can to where it is: you turned so it is
 * straight ahead of your right shoulder, and your arm and the wand pointed at it in one line.
 */
function holdTip(w: Pick<WandPlay, 'tip' | 'heading' | 'armRad'>, player: Point) {
  const { tip } = w,
    s = SHOULDER_RIGHT_M,
    r = Math.sqrt(Math.max(0, (tip.x - player.x) ** 2 + (tip.z - player.z) ** 2 - s * s));
  w.heading = facing(player, tip.x, tip.z);
  w.armRad = clamp(Math.atan2(SHOULDER_Y_M - tip.y, r), ARM_UP_RAD, ARM_LOW_RAD);
  place(tip, player, w.heading, w.armRad);
}

/**
 * One step of the wand: the tip toward where you aim, no faster than a hand moves it, the string swinging after it,
 * and the feather on its end. Flicked up off the ground, it twitches, and the cat can't resist it. `walking`, you face
 * the way you walk (the player's `h`), and swing the wand back to drag the feather behind you; stopped, it lies there
 * until your look moves the wand again, which swings it round in front of you.
 */
export function moveToy(w: WandPlay, player: Point & { h: number }, dt: number, walking = false) {
  w.t += dt;
  if (w.restS > 0) w.restS -= dt;
  if (dt <= 0) return;
  const { tip, aim } = w;
  if (walking) {
    // walking off moves it, as your look does
    w.hasSteered = true;
    w.heading = player.h;
    w.armRad = toward(w.armRad, ARM_TRAIL_RAD, ARM_SWING_RADS * dt);
    place(tip, player, w.heading, w.armRad);
    w.aimHeading = w.heading;
    w.aimArmRad = w.armRad;
    place(aim, player, w.heading, w.armRad);
  } else if (w.armRad > ARM_LOW_RAD) {
    // behind you, the wand swings round to your aim: about the shoulder, as an arm does, not through you
    w.heading += clamp(wrap(w.aimHeading - w.heading), -ARM_SWING_RADS * dt, ARM_SWING_RADS * dt);
    w.armRad = toward(w.armRad, w.aimArmRad, ARM_SWING_RADS * dt);
    place(tip, player, w.heading, w.armRad);
  } else {
    const dx = aim.x - tip.x,
      dy = aim.y - tip.y,
      dz = aim.z - tip.z,
      d = Math.hypot(dx, dy, dz),
      k = d > TIP_MS * dt ? (TIP_MS * dt) / d : 1;
    tip.x += dx * k;
    tip.y += dy * k;
    tip.z += dz * k;
    holdTip(w, player);
  }
  stepRope(w.rope, dt, tip, STRING_DRAG);
  const e = (w.rope.n - 1) * 3,
    at = w.rope.at,
    wasY = w.toyY;
  w.was.x = w.toy.x;
  w.was.z = w.toy.z;
  w.toy.x = at[e];
  w.toy.z = at[e + 2];
  w.toyY = at[e + 1];
  const upMs = (w.toyY - wasY) / dt;
  if (upMs > TOY_FLICK_MS) {
    w.twitchS = WAND_TWITCH_S;
    if (!w.landing) w.restS = Math.min(w.restS, WAND_TWITCH_REST_S); // flicked up, it can't sit still for long
  } else if (w.twitchS > 0) w.twitchS -= dt;
  const mx = w.toy.x - w.was.x,
    mz = w.toy.z - w.was.z,
    ms = Math.hypot(mx, mz, w.toyY - wasY) / dt;
  w.toyMs = Math.hypot(mx, mz) / dt;
  // the give-up counts only while the feather is low enough to chase: held up, the cat watches, and lowered late it
  // still gets its full time to come up before it counts as lost
  w.stoppedS = walking ? 0 : w.toyY <= WAND_CATCH_UP_M ? w.stoppedS + dt : w.stoppedS;
  if (walking) w.dragged = true;
  else if (w.dragged && w.toyMs < WAND_CHASE_MS && chaseM(w) <= WAND_POUNCE_FAR_M)
    w.dragged = false; // the feather has settled and it is upon it
  else if (w.dragged && w.stoppedS > WAND_CHASE_AFTER_S) {
    w.dragged = false; // it gave up: lost behind a wall or the water; or near, and plays on
    w.lost = chaseM(w) > WAND_LOST_M;
  }
  // still coming after it, the cat isn't bored, and pounces at it when it gets there
  w.stillS = ms > TOY_MOVING_MS || w.dragged ? 0 : w.stillS + dt;
}

/**
 * What the cat does about the feather this step, when it isn't pouncing or resting: watches it, stalks it, pounces at
 * it along the ground, leaps up at it dangled in the air, or runs after it dragged along behind you.
 */
export const WandMove = { WATCH: 'watch', STALK: 'stalk', POUNCE: 'pounce', LEAP: 'leap', CHASE: 'chase' } as const;
export type WandMove = (typeof WandMove)[keyof typeof WandMove];

export function wandMove(w: WandPlay): WandMove {
  // dragged off along the ground behind you, it runs after it, rested or not, until it is in reach of it when you stop:
  // it pounces then
  if (w.dragged && !w.landing && w.toyY <= WAND_CATCH_UP_M) return WandMove.CHASE;
  // a feather still since a while, or before you first move the wand, it only watches
  if (w.restS > 0 || w.landing || !w.hasSteered || w.stillS >= WAND_FRESH_S) return WandMove.WATCH;
  const d = Math.hypot(w.toy.x - w.cat.x, w.toy.z - w.cat.z),
    stalkM = w.twitchS > 0 ? WAND_TWITCH_STALK_M : WAND_STALK_M;
  if (w.toyY > WAND_CATCH_UP_M) {
    if (w.toyY > WAND_LEAP_TOP_M) return WandMove.WATCH; // out of reach: it waits for it to come down
    if (d <= WAND_LEAP_M) return WandMove.LEAP;
    return d < stalkM ? WandMove.STALK : WandMove.WATCH; // in under it
  }
  if (d >= WAND_POUNCE_NEAR_M && d <= WAND_POUNCE_FAR_M) return WandMove.POUNCE;
  if (d > WAND_POUNCE_FAR_M && d < stalkM) return WandMove.STALK;
  return WandMove.WATCH;
}

/** How fast the cat runs after the feather (WandMove.CHASE): as fast as it moves, and faster the further behind along its
 * way, up to its sprint (m/s); slowing as it comes up on a feather that lies still, into pouncing reach. */
export function chaseMs(w: WandPlay) {
  return clamp(w.toyMs + (chaseM(w) - WAND_CHASE_KEEP_M) * WAND_CHASE_K, 0, WAND_CHASE_TOP_MS);
}

/** A cat's own way from `a` towards `b`, round what is in the way, as the points to run through; null with none. */
export type FindWay = (a: Point, b: Point) => Point[] | null;

/**
 * How far the cat has to run to the feather (m): straight, when it last saw it; along its own way, while it is on one;
 * or round the corners of your trail it hasn't rounded yet, then to it.
 */
export function chaseM(w: WandPlay) {
  const { cat, toy } = w;
  if (w.seesToy) return Math.hypot(toy.x - cat.x, toy.z - cat.z);
  const onWay = w.wayAt < w.way.length,
    pts = onWay ? w.way : w.trail;
  let d = 0,
    x = cat.x,
    z = cat.z;
  for (let i = onWay ? w.wayAt : w.trailAt; i < pts.length; i++) {
    d += Math.hypot(pts[i].x - x, pts[i].z - z);
    x = pts[i].x;
    z = pts[i].z;
  }
  return d + Math.hypot(toy.x - x, toy.z - z);
}

/**
 * Keeps the corners of the way you walk, after you moved to `player` this step: where the straight line from the last
 * corner to you stops being clear, or grows longer than a leg, the spot you stood on a step before becomes a corner,
 * so the straight line from each corner to the next is clear. A step that isn't clear (over a fence, into the water) or
 * a jump (you were moved) starts the trail again where you are: your cat can't follow it there. Wading on (where you
 * stand isn't `dry`), it starts where you are each step, until the first step you come out on.
 */
export function recordTrail(w: WandPlay, player: Point, clear: ClearStep, dry: (p: Point) => boolean) {
  const { trail, trailWas: was } = w,
    step = Math.hypot(player.x - was.x, player.z - was.z);
  if (step < 1e-3) return;
  const last = trail[trail.length - 1],
    jumped = step > WAND_TRAIL_JUMP_M,
    cut = !jumped && (!dry(player) || !clear(was, player)); // a step is shorter than clear looks, so where you stand counts
  if (jumped || (cut && !w.trailCut)) {
    trail.length = 0;
    w.trailAt = 0;
    trail.push({ x: player.x, z: player.z });
    if (jumped) w.way.length = w.wayAt = 0; // a way to where the feather was
  } else if (cut || w.trailCut) {
    last.x = player.x; // still in the water, or just out: the trail is the one spot you come out from
    last.z = player.z;
  } else if (Math.hypot(player.x - last.x, player.z - last.z) > WAND_TRAIL_LEG_M || !clear(last, player)) {
    trail.push({ x: was.x, z: was.z });
    if (trail.length > WAND_TRAIL_POINTS) {
      trail.shift();
      w.trailAt = Math.max(0, w.trailAt - 1);
    }
  }
  w.trailCut = cut;
  was.x = player.x;
  was.z = player.z;
}

/**
 * Where your cat runs to as it chases the feather, `dt` after the last step: straight at the feather when it can see a
 * clear way to it; otherwise to the next corner of your trail, or a later one it can already see, and on round the
 * corners as it reaches them. Where it can see neither, your way went where it can't, and it looks for its own
 * (`findWay`), at most once a second, and follows that. Each corner it rounds on a way to the feather counts as coming
 * after it, so a long way round isn't given up as lost; one that only gets it as near as it can doesn't.
 */
export function chaseTo(w: WandPlay, clear: ClearStep, findWay: FindWay, dt: number): Point {
  const { cat, way } = w;
  w.trailLookS -= dt;
  w.wayS -= dt;
  if (w.trailLookS <= 0) {
    w.trailLookS = WAND_TRAIL_LOOK_S;
    const was = w.trailAt,
      wasOnWay = w.wayAt;
    w.heldUp = false;
    w.seesToy = clear(cat, w.toy);
    if (w.seesToy) {
      w.trailAt = w.trail.length;
      w.way.length = w.wayAt = 0;
      w.wayS = 0;
    } else {
      const onWay = w.wayAt < way.length,
        pts = onWay ? way : w.trail;
      let at = onWay ? w.wayAt : w.trailAt;
      for (let i = 0; i < WAND_TRAIL_LOOKS && at + 1 < pts.length && clear(cat, pts[at + 1]); i++) at++;
      if (onWay) w.wayAt = at;
      else w.trailAt = at;
      const next = pts[at];
      w.heldUp = !next || !clear(cat, next);
      if (w.heldUp && w.wayS <= 0) {
        w.wayS = WAND_WAY_AGAIN_S;
        const found = findWay(cat, w.toy),
          end = found?.at(-1);
        if (found && end) {
          w.way = found;
          w.wayAt = 0;
          w.wayReaches = end.x === w.toy.x && end.z === w.toy.z;
          w.heldUp = false;
          if (w.wayReaches) {
            w.stoppedS = 0;
            w.trailAt = w.trail.length; // it goes to where the feather is: your corners up to there are behind it
          }
        }
      }
    }
    if (w.trailAt > was || (w.wayReaches && w.wayAt > wasOnWay)) w.stoppedS = 0;
  }
  if (w.seesToy) return w.toy; // a corner you turned since it looked is behind the feather: it runs on at the feather
  const onWay = w.wayAt < w.way.length,
    next = onWay ? w.way[w.wayAt] : w.trail[w.trailAt];
  if (next && Math.hypot(next.x - cat.x, next.z - cat.z) < WAND_TRAIL_AT_M) {
    if (onWay) w.wayAt++;
    else w.trailAt++;
    if (!onWay || w.wayReaches) w.stoppedS = 0;
  }
  return (w.wayAt < w.way.length ? w.way[w.wayAt] : w.trail[w.trailAt]) ?? w.toy;
}

/**
 * The cat crouches to pounce at the feather, or to leap up at it (`leap`), its eyes on it at `crouchRad` (rad, 0 north).
 * Gives how high its body leaps (m; 0 for a pounce along the ground, which goes as any hop).
 */
export function crouchAt(w: WandPlay, leap: boolean, crouchRad: number) {
  w.landing = { x: w.toy.x, z: w.toy.z };
  w.crouchRad = crouchRad;
  w.snatched = null;
  return reaim(w, leap);
}

/**
 * Whether the cat, crouched, keeps its aim on the feather: on the ground, still as far off as it pounces from and to the
 * side it crouched toward; dangled, still over it and in reach. Swung round it or pulled away, it jumps at where it
 * last had it, and misses.
 */
export function wandInReach(w: WandPlay) {
  const dx = w.toy.x - w.cat.x,
    dz = w.toy.z - w.cat.z,
    d = Math.hypot(dx, dz);
  if (w.leapM > 0) return d <= WAND_LEAP_M && w.toyY > WAND_CATCH_UP_M && w.toyY <= WAND_LEAP_TOP_M;
  return (
    w.toyY <= WAND_CATCH_UP_M &&
    d >= WAND_POUNCE_NEAR_M &&
    d <= WAND_POUNCE_FAR_M &&
    Math.abs(wrap(Math.atan2(dx, -dz) - w.crouchRad)) <= WAND_REAIM_RAD
  );
}

/** The crouched cat aims again at the feather where it is now (wandInReach): gives how high it will leap (m), as crouchAt. */
export function reaim(w: WandPlay, leap = w.leapM > 0) {
  w.landing!.x = w.toy.x;
  w.landing!.z = w.toy.z;
  w.leapM = leap ? w.toyY : 0;
  return leap ? Math.max(CAT_LEAP_LEAST_M, w.toyY - CAT_PAW_REACH_M) : 0;
}

/** The cat got up from its crouch without pouncing: no pounce is under way. */
export function pounceDropped(w: WandPlay) {
  w.landing = null;
  w.leapM = 0;
  w.snatched = null;
}

/** The cat is at the top of its leap: it has the feather if it is still there, and about as high as it leapt for. */
export function leapTop(w: WandPlay) {
  const L = w.landing;
  w.snatched =
    !!L && Math.abs(w.toyY - w.leapM) <= WAND_SNATCH_M && Math.hypot(w.toy.x - L.x, w.toy.z - L.z) < WAND_CATCH_M;
}

/** What the wand's string and feather lie on: the ground, a bridge's deck where there is one (m), and the decks alone. */
export interface WandGround {
  groundAt(x: number, z: number): number;
  deckAt(x: number, z: number): number | null;
}

/**
 * Whether the wand's string at (x, z) is under a bridge's deck rather than on it, from the ground you stand on
 * (`standY`, m): wading beside a bridge, the deck is high over you, and what you dangle under it is in the water.
 */
export function underDeck(g: WandGround, x: number, z: number, standY: number) {
  const deck = g.deckAt(x, z);
  return deck !== null && Math.abs(deck - standY) > WAND_LEVEL_M;
}

/**
 * A pounce has landed: whether it caught the feather, there and low enough to reach, or snatched it at the top of a leap,
 * where the cat can get at it (`reachable`): not under a bridge it is on. Either way the cat rests a moment.
 */
export function landed(w: WandPlay, reachable = true) {
  const L = w.landing;
  const caught =
    reachable &&
    (w.leapM > 0
      ? w.snatched === true
      : !!L && w.toyY <= WAND_CATCH_UP_M && Math.hypot(w.toy.x - L.x, w.toy.z - L.z) < WAND_CATCH_M);
  pounceDropped(w);
  w.restS = WAND_REST_S;
  if (caught) w.catches++;
  return caught;
}

/** Whether the game is over by itself: your cat lost behind a wall, tired, or bored (not mid-pounce). */
export function wandOver(w: WandPlay): WandEnd | null {
  if (w.restS > 0 || w.landing) return null; // not in the middle of a pounce or the rest after it
  if (w.lost) return WandEnd.LOST;
  if (w.catches >= WAND_CATCHES || w.t >= WAND_LONGEST_S) return WandEnd.TIRED;
  if (w.stillS >= WAND_BORED_S) return WandEnd.BORED;
  return null;
}
