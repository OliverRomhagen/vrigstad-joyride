// The arena's stages, as plain data: what stands on the grounds (its obstacles), who is on them (the Halmgubbar, each
// with where he stands, how he moves and shoots and how much he takes), what the gun club lends you, and whether it is
// a challenge round. `arena stage <id>` lays one out; `arena copy` gives the grounds as they stand as one of these, to
// paste in here, so a stage is built in the console with `spawn` and kept as data (players' own stages are #2418).
// Places are the console's: metres east and south of the arena's middle, turns in degrees. Plain data: no three.js, no DOM.
import { ObstacleKind } from './obstacles';
import { SHOVEL } from './shovel';
import { WeaponId } from './weapon-id';

/**
 * the arena's middle, which a stage's places are from, where Halmgubben stands (world, m): open ground about half a
 * kilometre north-west of the range, off the side of its lanes, which shoot north-east, with no house within 90 m. Its
 * own spot, not one of the range's, so moving the range (#545) leaves it where it is
 */
export const ARENA = { x: 620, z: 50 };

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
 * A Halmgubbe on a stage: `spawn halmgubbe <mobility> <health> <accuracy> <aggression> <weapon> <east> <south>`. Each
 * left out is the console's default: standing still, the arena's `arena.bot-health`, not shooting, as aggressive as he
 * is accurate, the pickadoll, and his place in the rows of four across from you.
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
  /**
   * the gun he holds, one of BOT_WEAPONS: how fast his shots fly, how often, how many at once and how much each takes
   * follow it. Left out, the pickadoll; given, he shoots, at BOT_ARMED_ACCURACY when no accuracy is given
   */
  readonly weapon?: string;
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

/**
 * Five Halmgubbar each with a gun of his own: a sniper with the Älgstudsare far back, a strafer with the Kpisten, one
 * with the Hagelbössa behind the near bale, for whoever comes round it, the Luftgevär and the Minigun
 */
const ARMED_SQUAD: readonly StageBot[] = [
  { mobility: 0, accuracy: 0.8, aggression: 0.3, weapon: WeaponId.ALGSTUDSARE, east: 0, south: 14 },
  { mobility: 0.6, accuracy: 0.4, weapon: WeaponId.KPISTEN, east: -3, south: 1 },
  { mobility: 0.3, accuracy: 0.5, weapon: WeaponId.HAGELBOSSA, east: 6, south: -0.5 },
  { mobility: 0.2, accuracy: 0.6, aggression: 0.4, weapon: WeaponId.LUFTGEVAR, east: 3, south: 4 },
  { mobility: 0, accuracy: 0.3, weapon: WeaponId.MINIGUN, east: -5, south: 5 },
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
  /** the course with a squad that each holds a gun of his own, as a challenge round */
  armed: { challenge: true, arsenal: SQUAD_ARSENAL, obstacles: SQUAD_COURSE, bots: ARMED_SQUAD },
} as const satisfies Record<string, ArenaStage>;
export type ArenaStageId = keyof typeof ARENA_STAGES;

/**
 * The courses and the squads the setup screen offers apart, to mix (`arena setup`, `arena play`), by the ids `arena
 * play` takes, each with what the screen calls it. An id never changes once on main: a saved setup or a macro names it.
 */
export const ARENA_COURSES = {
  open: { label: 'Open grounds', hint: 'Nothing to hide behind, for you or them.', obstacles: [] },
  cover: {
    label: 'Cover on both sides',
    hint: 'Plank walls on your side to step out from, bales and a wall on theirs.',
    obstacles: SQUAD_COURSE,
  },
} as const satisfies Record<string, { label: string; hint: string; obstacles: readonly StageObstacle[] }>;
export type ArenaCourseId = keyof typeof ARENA_COURSES;

export const ARENA_SQUADS = {
  halmgubben: { label: 'Halmgubben alone', hint: "One who stands still and doesn't shoot back.", bots: [{}] },
  squad: {
    label: 'The squad',
    hint: 'Four with the pickadoll, from a still sharpshooter to a quick strafer.',
    bots: SQUAD,
  },
  armed: {
    label: 'The armed squad',
    hint: 'Five, each with a gun of his own: Älgstudsare, Kpisten, Hagelbössa, Luftgevär, Minigun.',
    bots: ARMED_SQUAD,
  },
} as const satisfies Record<string, { label: string; hint: string; bots: readonly StageBot[] }>;
export type ArenaSquadId = keyof typeof ARENA_SQUADS;

/**
 * The levels of the setup screen: each scales the squad's accuracy, aggression and health from its stage's values, by
 * these factors (accuracy and aggression kept to 1 at most). Its Advanced sliders set the three apart, within
 * ARENA_LEVEL_RANGE
 */
export const ARENA_LEVELS = {
  easy: { label: 'Easy', hint: 'They miss more, fire less and go down sooner.', aim: 0.6, rate: 0.6, health: 0.6 },
  normal: { label: 'Normal', hint: 'The squad as it is.', aim: 1, rate: 1, health: 1 },
  hard: { label: 'Hard', hint: 'Truer, quicker, and they take half again as much.', aim: 1.3, rate: 1.3, health: 1.5 },
} as const satisfies Record<string, { label: string; hint: string; aim: number; rate: number; health: number }>;
export type ArenaLevelId = keyof typeof ARENA_LEVELS;
/** how far the Advanced sliders go each way, as factors */
export const ARENA_LEVEL_RANGE = { MIN: 0.25, MAX: 3, STEP: 0.05 } as const;

/** what the setup screen starts with, the first time: the challenge stage's course, squad and arsenal, at Normal */
export const ARENA_SETUP_FIRST = {
  course: 'cover',
  squad: 'squad',
  arsenal: SQUAD_ARSENAL,
  level: 'normal',
} as const satisfies { course: ArenaCourseId; squad: ArenaSquadId; arsenal: readonly string[]; level: ArenaLevelId };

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

/**
 * The guns a Halmgubbe can hold, as `spawn halmgubbe` and a stage's `weapon` name them: the rack's guns. Nothing thrown
 * and no shovel yet: those want an arm that throws and a swing of his own (bots that fight up close come later)
 */
export const BOT_WEAPONS: readonly WeaponId[] = [
  WeaponId.ARTPUFFRA,
  WeaponId.PICKADOLL,
  WeaponId.KPISTEN,
  WeaponId.HAGELBOSSA,
  WeaponId.LUFTGEVAR,
  WeaponId.ALGSTUDSARE,
  WeaponId.MINIGUN,
];
