// The arena's stages, as plain data: what stands on the grounds (its obstacles), who is on them (the Halmgubbar, each
// with where he stands, how he moves and shoots and how much he takes), what the gun club lends you, and whether it is
// a challenge round. `arena stage <id>` lays one out; `arena copy` gives the grounds as they stand as one of these, to
// paste in here, so a stage is built in the console with `spawn` and kept as data (players' own stages are #2418).
// Places are the console's: metres east and south of the arena's middle, turns in degrees. Plain data: no three.js, no DOM.
import { ObstacleKind } from './obstacles';
import { SHOVEL } from './shovel';
import { WeaponId } from './weapon-id';

/** An obstacle on a stage: `spawn <kind> <east> <south> <turn>`. */
export interface StageObstacle {
  readonly kind: ObstacleKind;
  /** metres east and south of the arena's middle */
  readonly east: number;
  readonly south: number;
  /** degrees: 0 runs east to west, across your line of fire from the start */
  readonly turn: number;
}

/**
 * A Halmgubbe on a stage: `spawn halmgubbe <mobility> <health> <accuracy> <aggression> <east> <south>`. Each left out is
 * the console's default: standing still, the arena's `arena.bot-health`, not shooting, as aggressive as he is accurate,
 * and his place in the rows of four across from you.
 */
export interface StageBot {
  /** 0 stands still, 1 strafes his lane at a jog */
  readonly mobility?: number;
  /** how much he takes before he goes utslagen (HP) */
  readonly health?: number;
  /** how true he shoots back, 0 to 1; left out, he doesn't */
  readonly accuracy?: number;
  /** how quick and how often he shoots, 0 to 1 */
  readonly aggression?: number;
  /** where he stands, metres east and south of the arena's middle; both or neither */
  readonly east?: number;
  readonly south?: number;
}

/** One stage of the arena. */
export interface ArenaStage {
  /** a challenge round: those downed stay down, won when all are, lost when you are; otherwise they get up again */
  readonly challenge: boolean;
  /** what the gun club lends you to start with, by item id: the guns, the thrown ones, the shovel. The rack changes it */
  readonly arsenal: readonly string[];
  readonly obstacles: readonly StageObstacle[];
  readonly bots: readonly StageBot[];
}

/**
 * The course the squad fights on: cover on your side (a plank wall right before you, which hides you from the whole row,
 * and two more with gaps to step out to and shoot through: a bale is too low to hide a standing body) and on theirs (two
 * bales and a wall)
 */
const SQUAD_COURSE: readonly StageObstacle[] = [
  { kind: ObstacleKind.WALL, east: -3.5, south: -5.5, turn: 0 },
  { kind: ObstacleKind.WALL, east: 3.5, south: -5.5, turn: 0 },
  { kind: ObstacleKind.WALL, east: 0, south: -6.8, turn: 0 },
  { kind: ObstacleKind.BALE, east: -6, south: -2.5, turn: 0 },
  { kind: ObstacleKind.BALE, east: 6, south: -2.5, turn: 0 },
  { kind: ObstacleKind.WALL, east: 0, south: -1, turn: 90 },
];

/**
 * Four Halmgubbar who shoot back: a still sharpshooter slow to fire, one at level 0.4, a quick strafer spraying wild,
 * and one strafing at a jog with twice the health at level 0.6
 */
const SQUAD: readonly StageBot[] = [
  { mobility: 0, accuracy: 0.9, aggression: 0.2 },
  { mobility: 0.4, accuracy: 0.4 },
  { mobility: 0.7, accuracy: 0.2, aggression: 0.9 },
  { mobility: 1, health: 200, accuracy: 0.6 },
];

/** the pickadoll and gegga: what the arena has always lent */
const PICKADOLL_ONLY: readonly string[] = [WeaponId.PICKADOLL];
/** a gun, something to throw and something to hit with, for a round with cover to work round */
const SQUAD_ARSENAL: readonly string[] = [WeaponId.PICKADOLL, WeaponId.GRANAT, SHOVEL.id];

/** The stages there are, by the id `arena stage` takes. An id never changes once on main: modes name them. */
export const ARENA_STAGES = {
  /** Halmgubben alone, standing still: to shoot until he's utslagen, and again */
  halmgubben: { challenge: false, arsenal: PICKADOLL_ONLY, obstacles: [], bots: [{}] },
  /** the squad among the course, getting up again */
  squad: { challenge: false, arsenal: SQUAD_ARSENAL, obstacles: SQUAD_COURSE, bots: SQUAD },
  /** the squad among the course as a challenge round */
  challenge: { challenge: true, arsenal: SQUAD_ARSENAL, obstacles: SQUAD_COURSE, bots: SQUAD },
} as const satisfies Record<string, ArenaStage>;
export type ArenaStageId = keyof typeof ARENA_STAGES;

/**
 * What the arena's rack holds, west to east, to pick your arsenal from before a round: the guns a round suits (not the
 * golden one, a prize), then the thrown ones, then the shovel
 */
export const RACK_ITEMS: readonly string[] = [
  WeaponId.ARTPUFFRA,
  WeaponId.PICKADOLL,
  WeaponId.KPISTEN,
  WeaponId.HAGELBOSSA,
  WeaponId.LUFTGEVAR,
  WeaponId.ALGSTUDSARE,
  WeaponId.MINIGUN,
  WeaponId.GRANAT,
  WeaponId.FOTANGLAR,
  SHOVEL.id,
];
