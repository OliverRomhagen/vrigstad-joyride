// Conny's moves (#1527): the raggare from Moheda, whose own way through Vrigstad is the air. His farts are thrust: a
// higher hop than the box person's, a boost on a jump in the air, a hover while Jump is held there, and a slam on Use in
// the air. One gas meter limits them and fills while he stands on anything, a roof included (#1526).
// Plain data and functions: no DOM, no three.js. The `?character=conny` page code (conny-lab.ts) steps it.
import type { HopStep, PlayerState } from '#game/player';

// Each number's unit, range and meaning are in registerCharacterTunables (character-tunables.ts), and only there, so
// they can't drift apart; the comments here keep the reasons.
export const CONNY = {
  // the box person's 16 m/s², a little floatier: his hop reaches 1.1 m against their 0.85 m
  GRAVITY_MS2: 12,
  JUMP_MS: 5.2, // the box person's take-off: the gravity alone makes it higher
  // a boost at the top of his hop reaches a one-storey eave (2.8 m at the lowest, 3.35 m reached)
  BOOST_MS: 7.3,
  BOOST_GAS: 0.3, // three boosts in a row from a full meter: 7.7 m, "two storeys if you spend everything"
  // a hover pushes up this much harder than the gravity, up to a slow rise, so it catches a fall within about a second
  HOVER_MS2: 20,
  HOVER_RISE_MS: 0.5,
  HOVER_GAS_S: 0.4, // a full meter hovers for 2.5 s
  REFILL_S: 0.5, // standing, an empty meter fills in 2 s: running out costs a fall, never a trip to the kiosk
  SLAM_MS: 14, // straight down, at once
  SLAM_GRAVITY_K: 2, // and pulled down this much harder, so a slam from 7 m lands in about half a second
  SLAM_R_M: 3, // the ring he lands in: the reach of Markslaget, the raggare pair's slam in the draft
  // above his own hop's top (1.1 m): a hop beside a car still takes it on E, and a slam takes a boost first
  SLAM_MIN_M: 1.5,
};

const RISE_EPS_MS = 1e-6; // a hover holds him at its rise, give or take a rounding error

/** Conny's meter and moves. `gas` is a share of the meter, 0 to 1. */
export interface ConnyState {
  gas: number;
  /** whether he hovers this step: Jump held in the air, with gas */
  hovering: boolean;
  /** whether he's on his way down in a slam */
  slamming: boolean;
  /** a slam was asked for (Use in the air), taken by the next step */
  slamQ: boolean;
  /** how many boosts he has made, ever: what draws a puff counts them */
  boosts: number;
}

/** Calls off a slam or a hover under way: he was put somewhere else (back at Torget, out of a car), not landed. */
export function settleConny(s: ConnyState) {
  s.slamming = s.slamQ = s.hovering = false;
}

export const newConny = (): ConnyState => ({ gas: 1, hovering: false, slamming: false, slamQ: false, boosts: 0 });

/** What the player does this step, as Conny's moves read it. */
export interface ConnyInput {
  /** a fresh Jump press: take-off on a floor, a boost in the air */
  jump: boolean;
  /** Jump held: a hover in the air */
  jumpHeld: boolean;
  /** whether he stood on his floor as the step started */
  standing: boolean;
}

/** Where a slam landed, for what reacts to it. */
export interface Slam {
  x: number;
  z: number;
  /** how far it reaches (m) */
  r: number;
}

/**
 * Whether a slam can start: well up in the air (SLAM_MIN_M over his floor), and not already slamming. Use there slams
 * instead of what E does on the ground.
 */
export const canSlam = (s: ConnyState, p: Pick<PlayerState, 'y' | 'floor'>) =>
  !s.slamming && p.y - p.floor >= CONNY.SLAM_MIN_M;

/**
 * One step of Conny's moves, before hop(): a boost or the start of a slam changes `p.vy`, and `out` gets the hop's numbers
 * for this step, his gravity with a hover's push or a slam's pull in it. Returns the slam that landed as this step began,
 * or null.
 */
export function stepConny(
  s: ConnyState,
  p: PlayerState,
  dt: number,
  input: ConnyInput,
  out: HopStep,
  landed: Slam,
): Slam | null {
  const c = CONNY,
    air = !input.standing,
    climbing = p.y < p.floor; // pulling himself up onto an edge: no thrust helps, and none is spent
  let slam: Slam | null = null;
  if (s.slamming && !air) {
    s.slamming = false;
    landed.x = p.x;
    landed.z = p.z;
    landed.r = c.SLAM_R_M;
    slam = landed;
  }
  if (!air) {
    s.gas = Math.min(1, s.gas + c.REFILL_S * dt);
    s.slamQ = false;
  }
  if (air && s.slamQ) {
    s.slamQ = false;
    s.slamming = true;
    p.vy = Math.min(p.vy, -c.SLAM_MS);
  }
  if (air && input.jump && !s.slamming && !climbing && s.gas >= c.BOOST_GAS) {
    s.gas -= c.BOOST_GAS;
    p.vy = Math.max(p.vy, c.BOOST_MS);
    s.boosts++;
  }
  // a hover pushes only once he rises slower than its speed: held through a take-off or a boost, it waits for the top
  s.hovering = air && input.jumpHeld && !s.slamming && !climbing && s.gas > 0 && p.vy <= c.HOVER_RISE_MS + RISE_EPS_MS;
  out.jumpMs = c.JUMP_MS;
  out.grabsEdges = !s.slamming; // a slam goes down past an eave, not up onto it
  out.gravityMs2 = s.slamming ? c.GRAVITY_MS2 * c.SLAM_GRAVITY_K : c.GRAVITY_MS2;
  if (s.hovering) {
    s.gas = Math.max(0, s.gas - c.HOVER_GAS_S * dt);
    // pushed up at most HOVER_MS2 over the gravity, and no further than the hover's rise: there it holds him
    out.gravityMs2 = Math.max(c.GRAVITY_MS2 - c.HOVER_MS2, (p.vy - c.HOVER_RISE_MS) / dt);
  }
  return slam;
}
