// The arena's stages, as plain data: what stands on the grounds (its obstacles), who is on them (the Halmgubbar, each
// with where he stands, how he moves and shoots and how much he takes), what the gun club lends you, and whether it is
// a challenge round. `arena stage <id>` lays one out; `arena copy` gives the grounds as they stand as one of these, to
// paste in here, so a stage is built in the console with `spawn` and kept as data (players' own stages are #2418).
// Places are the console's: metres east and south of the arena's middle, turns in degrees. Plain data: no three.js, no DOM.
import { MELEE_MOVES, MeleeMove } from './melee';
import { ObstacleKind } from './obstacles';
import { SHOVEL } from './shovel';
import { WeaponId } from './weapon-id';

/**
 * the arena's middle, which a stage's places are from, where Halmgubben stands (world, m): open ground about half a
 * kilometre north-west of the range, off the side of its lanes, which shoot north-east, with no house within 90 m. Its
 * own spot, not one of the range's, so moving the range (#545) leaves it where it is
 */
export const ARENA = { x: 620, z: 50 };

/**
 * the training room's middle, which a track's places are from as the arena's are from ARENA (world, m): a battle
 * simulator's floor of its own, 6 km east of the village and out past its edge (WorldData.bounds), so the village is
 * beyond the camera's reach while you are in it and nothing of it needs hiding. A track (ArenaStage.track) is laid here
 */
export const TRAINING_ROOM = { x: 6000, z: 0 };
/** the room's floor, as flat as a hall's (world m above the village's lowest ground): above the far ground plane, at -1.5 */
export const ROOM_FLOOR_Y = 0;
/** how far the room's floor runs east and west of its middle, and north and south of it (m): room for any track on it */
export const ROOM_FLOOR = { halfWidthM: 40, northM: 40, southM: 260 } as const;

/**
 * how far round the room's middle the ground out here is level with its floor (m): far past its drawn floor, so a line
 * of sight that leaves the floor (the crosshair's, a shot's, the camera's) meets no ground until it falls to the floor's
 * height. The village's heightfield, held at its edge's height out here, stands well above the floor and would take
 * every shot aimed past the floor's edge (they flew up into it)
 */
const ROOM_GROUND_M = 2000;

/**
 * The ground's height at (x, z) out by the training room, or null in the village: level with the room's floor for
 * ROOM_GROUND_M round it, where nobody stands on the village's ground. Whether you are on the drawn floor itself is
 * onTrainingFloor.
 */
export function trainingFloorAt(x: number, z: number): number | null {
  return Math.abs(x - TRAINING_ROOM.x) <= ROOM_GROUND_M && Math.abs(z - TRAINING_ROOM.z) <= ROOM_GROUND_M
    ? ROOM_FLOOR_Y
    : null;
}

/** Whether (x, z) is on the training room's drawn floor: off it, you have left the room. */
export function onTrainingFloor(x: number, z: number): boolean {
  const dx = x - TRAINING_ROOM.x,
    dz = z - TRAINING_ROOM.z;
  return Math.abs(dx) <= ROOM_FLOOR.halfWidthM && dz >= -ROOM_FLOOR.northM && dz <= ROOM_FLOOR.southM;
}

/** How a Halmgubbe fights: from his spot, or coming at you. */
export const BotRole = {
  /** holds his spot, strafing his lane if he moves at all, and walks back to it when knocked off: the arena's first */
  HOLDER: 'holder',
  /** once awake, runs at you round the obstacles, stops a few metres off to shoot, and closes again when you back off */
  RUSHER: 'rusher',
} as const;
export type BotRole = (typeof BotRole)[keyof typeof BotRole];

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
  /** how he fights (BotRole); left out, he holds his spot */
  readonly role?: BotRole;
  /** on a track, the section (an index in its sections) whose wake line wakes him: asleep till then, he neither sees nor shoots */
  readonly section?: number;
  /** how far he sees you (m); left out, the arena's own sight, BOT_SIGHT_M. A sniper down a long lane sees further */
  readonly sight?: number;
  /**
   * laid lying on the ground as the stage is laid, with all his health, there to be kicked (#2909): he lies there until
   * a hit takes some of it, then is up on a fighter's clock; left out, standing
   */
  readonly lying?: boolean;
}

/** a Halmgubbe sees you this far at most (m), from his eyes to your chest, unless his StageBot gives his own sight */
export const BOT_SIGHT_M = 60;

/** A part of a track, woken as you cross its line: its Halmgubbar stand asleep till then, there to be seen. */
export interface TrackSection {
  /** its name in the data, for whoever writes or reads a track: nothing shows it to a player yet */
  readonly name: string;
  /** its wake line, across the track, in metres south of the middle: crossing it, or hitting one of its own, wakes them */
  readonly wake: number;
}

/**
 * A stage run from start to finish: laid in the training room, fenced to its width and length, in sections. The round
 * is won by downing them all and then crossing the finish line; the clock runs from the start line to there
 */
export interface ArenaTrack {
  /** what the setup screen calls it, and a line on what is on it */
  readonly label: string;
  readonly hint: string;
  /** how far the track runs east and west of its middle line (m): the fence you can't walk past */
  readonly halfWidth: number;
  /** the finish line, in metres south of the middle */
  readonly finish: number;
  readonly sections: readonly TrackSection[];
}

/** One stage of the arena. */
export interface ArenaStage {
  /** a challenge round: those downed stay down, won when all are, lost when you are; otherwise they get up again */
  readonly challenge: boolean;
  /** what the gun club lends you to start with, by item id: the guns, the thrown ones, the shovel. The rack changes it */
  readonly arsenal: readonly string[];
  readonly obstacles: readonly StageObstacle[];
  readonly bots: readonly StageBot[];
  /** a track, laid in the training room, start to finish; left out, a fight on the arena's own grounds */
  readonly track?: ArenaTrack;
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

/** a plank wall and a bale on a track, at (east, south), turned by `turn` degrees */
const wall = (east: number, south: number, turn = 0): StageObstacle => ({ kind: ObstacleKind.WALL, east, south, turn });
const bale = (east: number, south: number, turn = 0): StageObstacle => ({ kind: ObstacleKind.BALE, east, south, turn });

/**
 * The mixed track's sections, north to south, each woken as you cross its line: you start 8 m north of the middle, so
 * a place's south is its distance from the start less 8. 15 m wide and 176 m from the start to the finish, about three
 * minutes a run: a zigzag of walls with two Kpisten rushers, a long lane down to a sniper, a barn of walls with two
 * Hagelbössa rushers round its corners, a crossfire lane with a second sniper off to one side, and the squad's course
 * for a mixed end, with the last of the rushers
 */
const MIXED_SECTIONS: readonly TrackSection[] = [
  { name: 'Gången', wake: 2 },
  { name: 'Långa raka', wake: 34 },
  { name: 'Ladan', wake: 77 },
  { name: 'Diket', wake: 98 },
  { name: 'Slutstriden', wake: 134 },
];

/** a row of four walls across the zigzag, leaving a 3 m gap at the east (1) or west (-1) side */
const zigzagRow = (south: number, gap: 1 | -1) =>
  (gap === 1 ? [-6, -3, 0, 3] : [-3, 0, 3, 6]).map(east => wall(east, south));

const MIXED_OBSTACLES: readonly StageObstacle[] = [
  // Gången: the rows' gaps alternate sides, so no line runs straight down it
  ...zigzagRow(6, 1),
  ...zigzagRow(14, -1),
  ...zigzagRow(22, 1),
  ...zigzagRow(30, -1),
  bale(5, 10, 90),
  bale(-5, 18, 90),
  // Långa raka: walls to hop between (a bale hides only the crouched), and one behind the sniper to stop what misses him
  wall(-4, 40),
  wall(4, 52),
  wall(-4, 64),
  bale(3, 46),
  bale(-3, 58),
  wall(6, 75),
  // Ladan: a barn the track's whole width, a door in its north wall east of the middle and one in its south wall west
  // of it, a wall inside between them and two bales
  wall(-6, 80),
  wall(-3, 80),
  wall(0, 80),
  wall(6, 80),
  wall(-6, 92),
  wall(0, 92),
  wall(3, 92),
  wall(6, 92),
  wall(0, 86, 90),
  bale(-3, 89),
  bale(3, 83),
  // Diket: cover across the lane, the sniper off to the west at its end, a wall behind him
  wall(0, 106),
  wall(-4, 118),
  wall(4, 124),
  bale(-5, 112),
  bale(5, 112),
  wall(-6, 133),
  // Slutstriden: the squad's own course, moved down the track, and two walls angled in at its mouth
  ...SQUAD_COURSE.map(o => ({ ...o, south: o.south + 147 })),
  wall(-5, 139, 30),
  wall(5, 139, -30),
  // the finish: a gate 9 m wide
  wall(-6, 168),
  wall(6, 168),
];

const MIXED_BOTS: readonly StageBot[] = [
  // Gången: two with the Kpisten who come at you through the gaps
  { role: BotRole.RUSHER, section: 0, accuracy: 0.3, weapon: WeaponId.KPISTEN, east: -5, south: 26 },
  { role: BotRole.RUSHER, section: 0, accuracy: 0.3, weapon: WeaponId.KPISTEN, east: 5, south: 18 },
  // Långa raka: the Älgstudsare at the far end, 38 m off at the wake line
  { section: 1, accuracy: 0.8, aggression: 0.3, weapon: WeaponId.ALGSTUDSARE, east: 6, south: 72, sight: 80 },
  // Ladan: two with the Hagelbössa, inside, round the corners from its doors
  { role: BotRole.RUSHER, section: 2, accuracy: 0.5, weapon: WeaponId.HAGELBOSSA, east: -3, south: 84 },
  { role: BotRole.RUSHER, section: 2, accuracy: 0.5, weapon: WeaponId.HAGELBOSSA, east: 3, south: 90 },
  // Diket: a truer sniper off to the side, so you change sides of your cover as you come
  { section: 3, accuracy: 0.9, aggression: 0.3, weapon: WeaponId.ALGSTUDSARE, east: -6, south: 130, sight: 80 },
  // Slutstriden: a still sniper at the back, a strafer with the Kpisten, a rusher with the Hagelbössa and the Luftgevär
  { section: 4, accuracy: 0.7, aggression: 0.3, weapon: WeaponId.ALGSTUDSARE, east: 0, south: 162, sight: 80 },
  { section: 4, mobility: 0.6, accuracy: 0.4, weapon: WeaponId.KPISTEN, east: -4, south: 152 },
  { role: BotRole.RUSHER, section: 4, accuracy: 0.5, weapon: WeaponId.HAGELBOSSA, east: 5, south: 154 },
  { section: 4, mobility: 0.2, accuracy: 0.6, aggression: 0.4, weapon: WeaponId.LUFTGEVAR, east: 3, south: 158 },
];

/** the mixed track's run: its width, its finish gate's line and its sections */
const MIXED_TRACK: ArenaTrack = {
  label: 'The mixed track',
  hint: 'Five sections: rushers with the Kpisten in the alleys, a sniper down the long lane, shotguns in the barn, then a ditch.',
  halfWidth: 7.5,
  finish: 168,
  sections: MIXED_SECTIONS,
};

/** something for every section: a quick gun for the rushers, the rifle for the long lanes, a grenade for the barn */
const TRACK_ARSENAL: readonly string[] = [WeaponId.KPISTEN, WeaponId.ALGSTUDSARE, WeaponId.GRANAT];

// the knocked-down stage's Halmgubbe: as much health as one blow of the shovel takes (HP), so a kick leaves him some
// and the swing after it takes the last and knocks him out where he lies; and how far north of the
// arena's middle he stands (m): you start 8 m north of it (arena.ts' START_BACK_M), so he stands 2.5 m in front of you
// and falls back to lie about 3 m off
const KNOCKED_DOWN_HP = MELEE_MOVES[MeleeMove.SHOVEL].hp,
  KNOCKED_DOWN_AHEAD_M = 5.5;

/** The stages there are, by the id `arena stage` takes. An id never changes once on main: modes name them. */
export const ARENA_STAGES = {
  /** Halmgubben alone, standing still: to shoot until he's utslagen, and again */
  halmgubben: { challenge: false, arsenal: PICKADOLL_ONLY, obstacles: [], bots: [{}] },
  /**
   * one Halmgubbe on his back a few steps in front of you, with all his health, and the shovel lent: to kick and hit
   * him where he lies (#2909). He waits there for your first hit, and takes one blow of the shovel, so the swing after
   * a kick knocks him out where he lies, and a swing floors him again once he's up. The `arena-knocked-down` mode lays it
   */
  'knocked-down': {
    challenge: false,
    arsenal: [SHOVEL.id],
    obstacles: [],
    bots: [{ health: KNOCKED_DOWN_HP, east: 0, south: -KNOCKED_DOWN_AHEAD_M, lying: true }],
  },
  /** the squad among the course, getting up again */
  squad: { challenge: false, arsenal: SQUAD_ARSENAL, obstacles: SQUAD_COURSE, bots: SQUAD },
  /** the squad among the course as a challenge round */
  challenge: { challenge: true, arsenal: SQUAD_ARSENAL, obstacles: SQUAD_COURSE, bots: SQUAD },
  /** the course with a squad that each holds a gun of his own, as a challenge round */
  armed: { challenge: true, arsenal: SQUAD_ARSENAL, obstacles: SQUAD_COURSE, bots: ARMED_SQUAD },
  /** the mixed track in the training room, start to finish, as a challenge round */
  mixed: {
    challenge: true,
    arsenal: TRACK_ARSENAL,
    obstacles: MIXED_OBSTACLES,
    bots: MIXED_BOTS,
    track: MIXED_TRACK,
  },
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
