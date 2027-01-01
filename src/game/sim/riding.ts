// What the player can ride (#55): a car today, a horse (#97) and a moose (#33) later. Each kind keeps its own type and its
// own array; `Rideable` is only the part riding needs, which every kind you can ride has. Shared behaviour across kinds is
// a narrow contract like this one per behaviour, not an ECS (ARCHITECTURE.md, Decisions). Plain data and functions.

/** Whose a ride is, which decides whether taking it is a crime. */
export const Keeper = {
  /** nobody's: a wild animal. Riding it is no crime */
  NOBODY: 'nobody',
  /** someone in the village's: a parked car, a farm's horse. Riding it off is theft */
  VILLAGE: 'village',
  /** yours: stolen, bought or given */
  PLAYER: 'player',
} as const;
export type Keeper = (typeof Keeper)[keyof typeof Keeper];

/** Something the player can ride, as riding sees it: a car, later a horse. */
export interface Rideable {
  x: number;
  z: number;
  h: number; // heading (rad)
  v: number; // speed along the heading (m/s)
  keeper: Keeper;
  dmg: number; // damage taken (health.ts)
}

/** Takes a ride for the player: it is theirs from now on. True when that was theft, from someone in the village. */
export function takeRide(r: Pick<Rideable, 'keeper'>): boolean {
  const theft = r.keeper === Keeper.VILLAGE;
  r.keeper = Keeper.PLAYER;
  return theft;
}

/** What the rider asks of a ride that isn't a car, from the move keys or the touch stick. */
export interface RideIntent {
  /** forward (W, 1) or back (S, −1), or how far the stick is pushed forward or back */
  ahead: number;
  /** right (D, 1) or left (A, −1) */
  steer: number;
  /** how fast you ask it to go, 0 to 1: W alone asks for a little, W with Shift for all it has, a touch stick as far as it is pushed */
  pace: number;
}

/** How the camera follows a ride that isn't a car: this far behind, further the faster it goes, aimed this high (m, m per m/s). */
export interface RideView {
  readonly distM: number;
  readonly distPerMs: number;
  readonly lookM: number;
}

/**
 * A ride you sit on that isn't a car (a horse, #97; a moose, #33, later), as the game rides it: the loop steps it with
 * your intent each step, the camera follows it, and getting off goes through it. A car keeps its own path (cars.ts).
 */
export interface RideControl {
  readonly ride: Rideable;
  /** what it is, in a line: "Get off the horse first." */
  readonly noun: string;
  /** its name, as you would say it: "You got off Sir Kaffekask." */
  readonly name: string;
  /** too fast to step off: getting off is a jump, and you land knocked flat */
  readonly tooFastToStepOff: boolean;
  /** its size, as a car that hits it sees it: a circle round its middle (m) */
  readonly radiusM: number;
  readonly view: RideView;
  step(dt: number, intent: RideIntent): void;
  /** something in its way (a car) pushed it off (x, z), where it stood: met squarely it stops, at a glance it turns along it and slows */
  bumped(x: number, z: number): void;
  /** you are off it: it stops, and goes on without you where it stands */
  letGo(): void;
  /** you are off it far away (Gripen!, R, knocked out): it is put back where it belongs */
  sendHome(): void;
}
