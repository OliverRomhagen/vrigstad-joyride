// Getting into a car and out of it, as it is drawn and heard (#548): the one timeline the body's climb, the driver's door
// (render/car-entry.ts) and the door's sound (audio/door-sound.ts) keep to. The game swaps you in and out at once, so you
// can drive off straight away; this only says where in the climb a moment `t` s after the swap is.
import { smoothstep } from '#world/math';

/** Which way the climb goes: into the driver's seat, or out of it. */
export const CarEntryMode = { ENTER: 'enter', EXIT: 'exit' } as const;
export type CarEntryMode = (typeof CarEntryMode)[keyof typeof CarEntryMode];

/** the door swings open over this long (s) */
export const DOOR_OPEN_S = 0.15;
/** the body is in the seat, or out on its feet, this long after the swap (s); the door starts to shut then */
export const CLIMB_S = 0.35;
/** the door is shut, and its thunk heard, this long after the swap (s): the climb's end */
export const DOOR_SHUT_S = 0.55;
/** how far the door swings open (rad): about 60°, room for a body */
export const DOOR_OPEN_RAD = 1.05;
/** getting in: the steps to the door's opening end at ENTER_WALK_S, and the climb through it starts at ENTER_CLIMB_FROM_S (s) */
const ENTER_WALK_S = 0.15;
const ENTER_CLIMB_FROM_S = 0.1;
/** getting out: the climb out of the seat runs from EXIT_CLIMB_FROM_S to EXIT_CLIMB_TO_S, then the step away to CLIMB_S (s) */
const EXIT_CLIMB_FROM_S = 0.05;
const EXIT_CLIMB_TO_S = 0.26;
/** the share of the climb, seat 1, at which the body passes the door's pillar, and is inside the car */
const PILLAR_SHARE = 0.55;

/** How far the driver's door is open `t` s after the swap: 0 shut to 1 open. It swings shut fastest as it lands, a slam. */
export function doorShare(t: number) {
  if (t <= 0 || t >= DOOR_SHUT_S) return 0;
  if (t < DOOR_OPEN_S) return smoothstep(0, DOOR_OPEN_S, t);
  if (t <= CLIMB_S) return 1;
  const u = (t - CLIMB_S) / (DOOR_SHUT_S - CLIMB_S);
  return 1 - u * u;
}

/** Where the body is in the climb: `walk` 1 at the door's opening, `climb` 1 in the seat. Filled in, not made, each frame. */
export type ClimbShares = { walk: number; climb: number };

/**
 * The body's shares `t` s after the swap. Getting in, it steps from where it stood to the door's opening (walk 0 to 1),
 * then climbs through it into the seat (climb 0 to 1). Getting out, the same backwards: out of the seat to the opening
 * (climb 1 to 0), then away from it to where the game stood you (walk 1 to 0).
 */
export function climbShares(mode: CarEntryMode, t: number, out: ClimbShares) {
  if (mode === CarEntryMode.ENTER) {
    out.walk = smoothstep(0, ENTER_WALK_S, t);
    out.climb = smoothstep(ENTER_CLIMB_FROM_S, CLIMB_S, t);
  } else {
    out.climb = 1 - smoothstep(EXIT_CLIMB_FROM_S, EXIT_CLIMB_TO_S, t);
    out.walk = 1 - smoothstep(EXIT_CLIMB_TO_S, CLIMB_S, t);
  }
  return out;
}

/** Whether the body shows at climb share `climb`: until it is past the door's pillar, inside the car's shell. */
export const outsideCar = (climb: number) => climb < PILLAR_SHARE;
