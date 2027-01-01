// The arena: a battle simulator on the open ground north-west of the range, the village switched off around it. While
// it is on, no traffic drives, nobody walks the streets and the police leave you be; the houses and the parked cars stay.
// `spawn halmgubbe` fills it: Halmgubben, the gun club's training dummy, a straw man in an old overall who takes your
// shots as health (sim/fighter.ts), goes utslagen at none, and gets up whole again, then walks back to his spot and
// turns to face you. Each one spawned has his own mobility (standing still, or strafing his lane) and health, so a macro
// of spawns is a scenario, at its own difficulty: the `arena` mode and its gateways (Galne Gunnar at the range, his notice
// at Torget) run one. `arena off`, the Play tab's Leave or walking off the grounds end it, and the village comes back.
// Shooting back and obstacles are here; waves and the other enemy kinds come later, on the same fighter. `spawn bale`
// and `spawn wall` put obstacles on the grounds (sim/obstacles.ts), which stop you, them and the shots, and which they
// walk round on paths from a grid over the grounds (sim/nav-grid.ts): a macro lays out a course as it spawns the
// targets. A Halmgubbe spawned with an accuracy shoots back: paintballs at you through the weapons' own shots, each hit a
// heart, and at none you go down where you stand.
// `arena challenge` makes it a round: those downed stay down, you win when all are, and lose when you are.
// A stage is all of that as plain data (sim/arena-stages.ts): `arena stage <id>` lays one out, and `arena copy` gives the
// grounds as they stand as one, to paste into the code. The gun club's rack behind your start spot lends what you pick
// (`arena take`, `arena put`), starting from the stage's arsenal; a challenge round waits while you pick, and starts as
// you step forward past the start, or hit one of them.
// Plain data and rules, no three.js or DOM: render/fighter-marks.ts draws the health bar and the birds, render/arena-rack.ts the rack.

import type { WorldBounds } from '#world/data';
import type { Vec3Like } from '#world/heightfield';
import { wrap } from '#world/math';
import { makeRnd } from '#world/random';
import type { Look } from './appearance-colours';
import { type Car, CarMode } from './cars';
import { choice, command, group, int, num, optional } from './command-args';
import { type Command, type Commands, refuse } from './commands';
import { HP_MAX } from './health';
import type { Crowd, Npc } from './pedestrians';
import { CROUCH_DROP_M, EDGE_M } from './player';
import {
  ARENA,
  ARENA_COURSES,
  ARENA_LEVEL_RANGE,
  ARENA_LEVELS,
  ARENA_SETUP_FIRST,
  ARENA_SQUADS,
  ARENA_STAGES,
  type ArenaCourseId,
  type ArenaSquadId,
  type ArenaStage,
  type ArenaStageId,
  type ArenaTrack,
  BOT_SIGHT_M,
  BOT_WEAPONS,
  BotRole,
  onTrainingFloor,
  RACK_ITEMS,
  ROOM_FLOOR,
  ROOM_FLOOR_Y,
  type StageBot,
  type StageObstacle,
  TRAINING_ROOM,
} from './sim/arena-stages';
import { FIGHTER, FIGHTER_HP_BY_WEAPON, isUtslagen, letGetUp, newFighter, Team } from './sim/fighter';
import { spotBeside, trainingSite } from './sim/gateways';
import { GUN_STAT_ROWS } from './sim/gun-stats';
import { isDown, KNOCKDOWN, type Knockdown, knockDown, standUp } from './sim/knockdown';
import { MELEE_MOVES, MeleeMove, type MeleeMoveSpec } from './sim/melee';
import {
  fillSlots,
  type LevelField,
  type MapMark,
  MapMarkKind,
  type ModeSetup,
  NONE_PICKED,
  type RosterRow,
  type RosterStat,
  SetupEmphasis,
  SetupFieldKind,
  type SetupMap,
  type SetupPreview,
  type SetupStat,
  type SetupValues,
  type SlotsField,
} from './sim/mode-setup';
import { NavGrid } from './sim/nav-grid';
import { OBSTACLE_SIZE, type Obstacle, ObstacleKind, Obstacles } from './sim/obstacles';
import type { Pickup } from './sim/pickups';
import { aimAt, MUZZLE_M, WEAPONS, type Weapon, WeaponId } from './sim/shots';
import { SHOVEL } from './sim/shovel';
import type { GunShot } from './sim/toy-guns';
import type { Tunables } from './sim/tunables';
import type { GameState } from './state';

/** how far north of Halmgubben the arena puts you, facing him (m) */
const START_BACK_M = 8;
/** walking further than this from the arena's middle ends it, and the village comes back (m) */
const ARENA_GROUNDS_M = 45;
/** Halmgubben faces north, towards where you start */
const DUMMY_H = 0;
/** several Halmgubbar stand in rows across the grounds, this far apart (m), */
const BOT_SPACING_M = 4;
/** this many to a row, */
const BOTS_PER_ROW = 4;
/** each row this much further from you than the one before (m) */
const ROW_BACK_M = 4;
/** at mobility 1, each strafes this far either side of his spot (m): half the spacing less a gap, so
 * two side by side never walk into each other */
const STRAFE_HALF_M = 1.6;
/** at this speed (m/s): a jog, quick enough at 8 m that the pickadoll's shot has to lead him */
const STRAFE_MS = 3.5;
/** and turns back at random, after somewhere between these (s), so his turns can't be counted */
const STRAFE_TURN_MIN_S = 0.4;
const STRAFE_TURN_MAX_S = 1.8;
/** the arena's own stream of rolls, so its strafing shifts nothing else's (AGENTS.md, Architecture rule 5) */
const ARENA_SEED = 6203;
/** knocked off his spot by more than this, he walks back to it (m), */
const DUMMY_BACK_M = 0.4;
/** until he is this near it (m), */
const DUMMY_HOME_M = 0.05;
/** at this speed (m/s) */
const DUMMY_WALK_MS = 1.2;
/** and turns to face you this fast: the share of the turn left that he makes in a second */
const DUMMY_TURN_K = 4;
/** his old blue overall and the straw for hair */
const DUMMY_LOOK: Look = { shirt: '#3c5a86', pants: '#3c5a86', hair: '#d8b45a' };
/** what `spawn` can put on the grounds besides obstacles: Halmgubben for now; the enemies that shoot back and fight come as kinds of their own */
const SpawnKind = { HALMGUBBE: 'halmgubbe' } as const;
/** the most obstacles on the grounds at once */
const MAX_OBSTACLES = 32;
/** an obstacle spawned with no place given stands this far ahead of you, its long side across your view (m) */
const OBSTACLE_AHEAD_M = 4;
/** and none stands nearer the grounds' edge than this (m), so walking round it never ends the arena */
const OBSTACLE_EDGE_M = 4;
/** the paths' grid: half-metre cells over the grounds and a little past them (m), */
const NAV_HALF_M = 48;
const NAV_CELL_M = 0.5;
/** each obstacle grown by a fighter's radius, as the crowd pushes him off it (pedestrians.ts standClear), and a margin (m) */
const NAV_CLEAR_M = 0.35 + 0.15;
/** on his way back, a point of his path counts as reached this near (m), the last one at DUMMY_HOME_M */
const WAYPOINT_ARRIVE_M = 0.4;
/** a path is planned again when his spot has moved off its end, or when he has made less than this much way (m) in STUCK_S, pushed off it by you or another */
const STUCK_PROGRESS_M = 0.2;
const STUCK_S = 1;
/** with no way to his spot at all, he stands this long before he looks again (s) */
const NO_WAY_HOLD_S = 1;
/** with you standing this near his spot (m), as near as the crowd lets him come to you, he waits for you to step off */
const SPOT_TAKEN_M = 0.9;
/**
 * A Halmgubbe with an accuracy (0 to 1) shoots back, as often and as quick as his aggression (0 to 1, his accuracy when
 * left out). Each pair is the number at 0 and at 1, blended between: accuracy sets his aim (spread and lead), aggression
 * his reaction, rate and memory. The two equal make one battle level (the systems design: one at 0.5 downs you standing in the open in about
 * 13 s, a squad sooner, and a first peek shorter than his reaction draws no fire; he remembers you for BOT_FORGET_S,
 * so peeks close together add up). His paintball flies at BOT_SHOT_MS, 0.25 s at 10 m: a strafe before it beats it more
 * than a step after it is seen. A hit takes one heart
 */
const BOT_SHOT_MS = 40;
const BOT_HIT_HP = HP_MAX / 5;
/** between his shots (s), each × (1 ± BOT_FIRE_JITTER) */
const BOT_FIRE_S = [2.3, 0.9] as const;
const BOT_FIRE_JITTER = 0.2;
/** from first seeing you to his first shot (s), plus up to BOT_REACT_JITTER_S */
const BOT_REACT_S = [0.9, 0.3] as const;
const BOT_REACT_JITTER_S = 0.2;
/** out of his sight this long (s), he has to see you anew: a keener one keeps you in mind longer */
const BOT_FORGET_S = [1, 2.5] as const;
/** how much of your way he leads you by, as a share of where you will be when it gets there */
const BOT_LEAD = [0.2, 0.9] as const;
/** his aim's spread (rad, one standard deviation), and how much wider while he strafes */
const BOT_SPREAD_RAD = [0.06, 0.015] as const;
const BOT_STRAFE_SPREAD_K = 1.5;
/**
 * the whole squad fires one shot at a time, at least BOT_SQUAD_GAP_S apart (s): eight are no harder than two in the open,
 * and never two balls at once, which can't both be dodged
 */
const BOT_SQUAD_GAP_S = 0.8;
/**
 * before each shot he plants his feet and aims this long (s), at aggression 0 and 1, a mark over him warning of it:
 * time to duck behind cover, where his ball then goes, or to hit him first, which spoils it. The calmer give longer
 */
const BOT_AIM_S = [0.6, 0.3] as const;
/**
 * His gun (StageBot.weapon) sets his shots against the pickadoll's, which the numbers above are for, so a squad with the
 * pickadoll plays as it always has. Each by the square root of the gun's own against the pickadoll's, so the guns keep
 * their order without a moose rifle's shot no strafe can beat: his shot's speed by its muzzle speed, the time between
 * his pulls by its time between shots. A pull fires its pellets and its burst (an automatic, BOT_AUTO_BURST shots), and
 * takes about a heart a second of firing however it is split: a heart times the time between pulls, from one heart
 * (the quick guns, whose stream would be next to harmless otherwise) to BOT_PULL_MAX_HEARTS (no rifle shot takes more
 * of you than that), shared by the balls of a pull. Pellets spread over the gun's own cone; one ball, over his aim's alone
 */
const BOT_AUTO_BURST = 6;
const BOT_PULL_MAX_HEARTS = 1.5;
/** between the shots of his burst (s), and an automatic's: no quicker than the gun fires */
const BOT_BURST_GAP_S = 0.12;
/** his aim before a pull by the time between his pulls, kept within this: the slow guns give a longer warning */
const BOT_AIM_K = [0.75, 1.75] as const;
/**
 * the squad's next aim waits for the last one's aim and burst to end, and this much after (s), if that is longer than
 * BOT_SQUAD_GAP_S: a slow gun's long aim or a stream doesn't let a second ball come at once
 */
const BOT_SQUAD_AFTER_S = 0.2;
/** one given a gun and no accuracy shoots this true */
const BOT_ARMED_ACCURACY = 0.5;
/** he fires only once he faces you this nearly (rad): no shots from the chest while he turns, and a turn to read */
const BOT_FACING_RAD = (25 * Math.PI) / 180;
/** his eyes and your chest, as his sight (BOT_SIGHT_M) runs between them (m above the ground) */
const BOT_EYE_M = 1.55;
const YOU_CHEST_M = 1.2;
/** his paintball leaves this far ahead of him (m): out of his own body, which a shot would meet first */
const BOT_MUZZLE_AHEAD_M = 0.6;
/** the bots hold their fire this long after the arena or a round starts (s): time to see where they are and get to cover */
const HOLD_FIRE_S = 3;
/** downed in the arena, you lie this long before you get up whole (s) */
const YOU_DOWN_S = 4;
/** a heart's worth of health: in the challenge, health comes back only to the top of the heart you are on */
const HEART_HP = HP_MAX / 5;
/** at most this many paths are planned in a step, the rest a step later */
const SEARCHES_PER_STEP = 2;
/** strafing, held off his line by more than this (you in his way), he turns back from where he is (m) */
const STRAFE_SLIP_M = 0.15;
/** his lane is looked along in steps this long, to stop it short of an obstacle (m) */
const LANE_STEP_M = 0.25;
/** the most Halmgubbar on the grounds at once: two rows of four */
const MAX_BOTS = 8;
/** the most health one can be spawned with */
const MAX_HP = 1000;
/** the furthest a Halmgubbe can be given to see (m): a sniper's, down the longest lane the room has room for */
const MAX_SIGHT_M = 200;
/** on a track, the most Halmgubbar and obstacles: its sections hold more than one fight's grounds do */
const MAX_TRACK_BOTS = 16;
const MAX_TRACK_OBSTACLES = 96;
/** the most sections a Halmgubbe on a track can be woken by: a section index a spawn line can give is under it */
const MAX_TRACK_SECTIONS = 16;
/** a track's fence runs this far north of your start spot, behind the rack, and this far past its finish line (m) */
const TRACK_NORTH_M = 13;
const TRACK_PAST_FINISH_M = 6;
/** on a track, a body keeps this far off the fence (m): a fighter's radius, as the crowd keeps one off a wall */
const FENCE_BODY_M = 0.35;
/** the floor's box in the physics world, under the training room, for the shots to stop at: half its thickness (m) */
const FLOOR_SLAB_HALF_M = 0.25;
/** woken, a Halmgubbe takes between these to face you and bring his gun up before he moves or aims (s) */
const WAKE_ALERT_S = [0.8, 1.2] as const;
/**
 * A rusher (BotRole.RUSHER) runs at RUSH_RUN_MS: faster than you walk (4.6 m/s) and slower than you run (8), so a run
 * breaks off from him and a walk lets him close. He stops to shoot inside RUSH_STOP_M and runs at you again past
 * RUSH_RECHASE_M, the gap between the two so he doesn't flicker between running and standing; out of sight longer than
 * RUSH_LOST_S, he runs to where he saw you last, round the obstacles, and stands there once he has nothing newer
 */
const RUSH_RUN_MS = 5;
const RUSH_STOP_M = 5;
const RUSH_RECHASE_M = 8;
const RUSH_LOST_S = 0.6;
/** where he stops short of you is this far off the straight line from you, either way by his place in the list (rad): two don't make for one spot */
const RUSH_BEARING_RAD = (25 * Math.PI) / 180;
/** his way to you is planned again only once you have moved this far from where it was planned to (m): the planner is shared */
const RUSH_REPLAN_M = 1.5;
/** the share of RUSH_STOP_M short of you he runs to, so he arrives inside the distance he stops at, not at its edge */
const RUSH_STOP_SHARE = 0.8;
/** how a rusher walks his way: at a run, planned again past RUSH_REPLAN_M, and making for you even where you stand */
const RUSH_WALK = { tolM: RUSH_REPLAN_M, speedMs: RUSH_RUN_MS, isChase: true } as const;
/** a stage's parts as the arena builds them up from spawns, to change */
type Writable<T> = { -readonly [K in keyof T]: T[K] };
/** the word that ends the arena, `arena off`, and the one that starts a challenge round, `arena challenge` */
const ARENA_OFF = 'off';
const ARENA_CHALLENGE = 'challenge';
/** the word that plays the last challenge round again, on the same course with the same squad: `arena again` */
const ARENA_AGAIN = 'again';
/** `arena stage <id>` lays out a stage, `arena copy` gives the grounds as one, `arena take <item>` and `arena put <item>` change what the rack lends */
const ARENA_STAGE = 'stage';
const ARENA_COPY = 'copy';
const ARENA_TAKE = 'take';
const ARENA_PUT = 'put';
/** `arena setup` opens the setup screen; its Start runs `arena play <course> <squad> <round> <kit> <aim> <rate> <health>` */
const ARENA_SETUP = 'setup';
const ARENA_PLAY = 'play';
/** `arena track` opens the tracks' setup screen; its Start runs `arena track <track> <kit> <aim> <rate> <health>` */
const ARENA_TRACK = 'track';
/** a round over, won or lost, its screen opens this long after (s): time to see the last one fall, or yourself */
const ROUND_OVER_MENU_S = 2;
/** a screen already open, the round's screen tries again this often (s) */
const ROUND_OVER_RETRY_S = 0.5;

/** The kinds of round the setup screen offers: `arena play`'s third word. */
const RoundKind = { CHALLENGE: 'challenge', FREE: 'free' } as const;
/** the setup screen's fields, by their ids, and its level's sliders: the order is `arena play`'s words */
const SetupField = {
  COURSE: 'course',
  SQUAD: 'squad',
  ROUND: 'round',
  KIT: 'kit',
  LEVEL: 'level',
  TRACK: 'track',
} as const;
const LevelSlider = { AIM: 'aim', RATE: 'rate', HEALTH: 'health' } as const;
/**
 * A round's loadout holds one of each (`arena play`, the setup screen's slots), in this order, the first filled in your
 * hands: a two-handed gun, a one-handed one, something to hit with (fists when empty) and something to throw
 */
const LoadoutSlot = { MAIN: 'main', SIDEARM: 'sidearm', MELEE: 'melee', THROWN: 'thrown' } as const;
type LoadoutSlot = (typeof LoadoutSlot)[keyof typeof LoadoutSlot];
/** what the setup screen calls each slot, and each slot empty */
const SLOT_NAMES: Record<LoadoutSlot, { label: string; empty: string }> = {
  [LoadoutSlot.MAIN]: { label: 'Main gun', empty: 'None' },
  [LoadoutSlot.SIDEARM]: { label: 'Sidearm', empty: 'None' },
  [LoadoutSlot.MELEE]: { label: 'Melee', empty: 'Fists' },
  [LoadoutSlot.THROWN]: { label: 'Throwable', empty: 'None' },
};

/**
 * The rows the setup's loadout shows for an item, by what each says. The guns' four are the gun bench's (GUN_STAT_ROWS),
 * bars and all, so the two screens agree; rows of the same label are compared, so one label means one number.
 */
const ItemStat = {
  RATE: GUN_STAT_ROWS.RATE.label,
  PELLETS: GUN_STAT_ROWS.PELLETS.label,
  SPEED: GUN_STAT_ROWS.SPEED.label,
  SPREAD: GUN_STAT_ROWS.SPREAD.label,
  THROW_SPEED: 'Throw speed',
  BLAST: 'Blast',
  FUSE: 'Fuse',
  REACH: 'Reach',
  SWING: 'Swing',
  ARC: 'Arc',
} as const;
/** where a thrown item's bars are full: its throw speed (m/s), blast (m) and fuse (s, less is better) */
const THROW_SPEED_TOP_MS = 20,
  BLAST_TOP_M = 6,
  FUSE_TOP_S = 4;
/** a swing's bars: reach (m), how long it takes (s, less is better) and how wide (degrees) */
const REACH_TOP_M = 2.5,
  SWING_TOP_S = 1,
  ARC_TOP_DEG = 180;
/** what the setup's loadout says an item is, as tags over its rows */
const ItemTrait = {
  AUTO: 'Auto',
  TWO_HANDS: 'Two hands',
  THROWN: 'Thrown',
  SCATTERS: 'Scatters',
} as const;

/** The arena's numbers in the tunables registry (`arena.*`, registerArenaTunables): read as each Halmgubbe is spawned. */
export const ARENA_TUNE = {
  /** the health of a Halmgubbe whose stage or spawn gives none: the player's own HP_MAX, so his bar reads as yours would (HP) */
  BOT_HP: FIGHTER.DUMMY_HP,
};

/** Adds the arena's numbers to the registry, under `arena.`. */
export function registerArenaTunables(t: Tunables): void {
  t.addFields('arena', ARENA_TUNE, {
    BOT_HP: {
      name: 'bot-health',
      unit: 'HP',
      min: 1,
      max: MAX_HP,
      help: 'how much a Halmgubbe takes before he goes utslagen, unless his stage or spawn says; from the next spawn or round',
    },
  });
  // what each gun's body hit takes from him (a headshot twice as much): arena.gun-hp.kpisten and the rest
  const gunHp = FIGHTER_HP_BY_WEAPON as Record<string, number>;
  t.addFields(
    'arena.gun-hp',
    gunHp,
    Object.fromEntries(
      Object.keys(gunHp).map(id => [
        id,
        { name: id, unit: 'HP', min: 0, max: MAX_HP, help: `what a body hit from the ${id} takes from a Halmgubbe` },
      ]),
    ),
  );
}

/**
 * the rack runs east to west this far behind your start spot (m), its items spread along it, the end ones this far in
 * from its ends (m): room for the shovel, lying flat, to stay on it
 */
const RACK_BACK_M = 1.8;
const RACK_END_M = 0.7;
const RACK_SPACING_M = ((OBSTACLE_SIZE[ObstacleKind.RACK].hx - RACK_END_M) * 2) / (RACK_ITEMS.length - 1);
/** the rack's middle, metres south of the arena's middle (north of it, so less than 0), as any place on its grounds */
const RACK_SOUTH_M = -START_BACK_M - RACK_BACK_M;
/** The rack of the grounds whose middle is `mid`: its places along it, east to west. */
function rackAt(mid: { x: number; z: number }): readonly Pickup[] {
  return RACK_ITEMS.map((item, i) => ({
    item,
    x: mid.x + (i - (RACK_ITEMS.length - 1) / 2) * RACK_SPACING_M,
    z: mid.z + RACK_SOUTH_M,
    h: Math.PI,
  }));
}
/**
 * The gun club's rack, behind where the arena puts you: each item lies on it, facing south towards the grounds, while
 * you don't have it. E at one takes it into your arsenal, and at an empty place puts back what lay there
 */
export const ARENA_RACK = rackAt(ARENA);
/** the training room's rack, behind a track's start, as the arena's is */
export const ROOM_RACK = rackAt(TRAINING_ROOM);
/** how near an item's place on the rack you stand for E to take it or put it back (m): within the spacing, so one at a time */
const RACK_REACH_M = 1.2;
/** in a challenge, the round starts as you step this far south of your start spot, towards them (m): short of where a
 * wall right before the start stops you (a body's 0.35 m off its face), so stepping out from behind it counts too */
const START_LINE_M = 0.5;

/** How a challenge round stands. */
export const ChallengeState = {
  /** laid out, and waiting while you pick at the rack: it starts as you step forward, or hit one */
  READY: 'ready',
  RUNNING: 'running',
  /** every Halmgubbe down */
  WON: 'won',
  /** you down */
  LOST: 'lost',
} as const;
type ChallengeState = (typeof ChallengeState)[keyof typeof ChallengeState];

/** How a track's section stands, as its wake line on the floor shows it. */
export const SectionState = {
  /** its Halmgubbar stand asleep: you haven't crossed its line */
  ASLEEP: 'asleep',
  /** woken, and one of them still up */
  LIVE: 'live',
  /** woken, and all of them down */
  CLEARED: 'cleared',
} as const;
export type SectionState = (typeof SectionState)[keyof typeof SectionState];

/** A track in the training room as it stands, for the room's drawing: the track, each section's state, and the room's middle. */
export interface RoomView {
  readonly track: ArenaTrack;
  readonly sections: readonly SectionState[];
  readonly x: number;
  readonly z: number;
  /** where you start, and the fence's north and south ends, in metres south of the middle */
  readonly startSouth: number;
  readonly fenceNorth: number;
  readonly fenceSouth: number;
  /** every Halmgubbe down: the finish gate is open */
  readonly isFinishOpen: boolean;
}

/** Why `arena` didn't switch it on. */
const ARENA_REFUSAL = {
  NOT_STARTED: 'not-started',
  WANTED: 'wanted',
  IN_ROOM: 'in-room',
  NOT_ON: 'not-on',
  FULL: 'full',
  OFF_GROUNDS: 'off-grounds',
  HALF_A_PLACE: 'half-a-place',
  NO_ROUND: 'no-round',
  NO_STAGE: 'no-stage',
  NOT_ON_RACK: 'not-on-rack',
  ONE_PER_SLOT: 'one-per-slot',
  NOT_LENT: 'not-lent',
  ROUND_RUNNING: 'round-running',
  BAD_SETUP: 'bad-setup',
  SCREEN_BUSY: 'screen-busy',
  EXERCISE_ON: 'exercise-on',
} as const;

/** what the gun club says as it lends you the pickadoll for Halmgubben, and when he goes down */
const START_LINE = "Halmgubben tål en hel dä. Ge'n bara, han ställer sej opp igen.";
const UTSLAGEN_LINE = 'Halmgubben ä utslagen!';
const CHALLENGE_LINE = 'Fäll alla halmgubbar innan di fäller dej!';
const READY_LINE = 'Ta va du vill ha från stället, å gå fram när du ä klar.';
const WON_LINE = 'Alla halmgubbar ä nere!';
/** on a track, every Halmgubbe down: the clock runs on to the finish line */
const RUN_IN_LINE = 'Alla ä nere! Spring i mål!';
const LOST_LINE = 'Halmgubbarna fällde dej.';
const YOU_DOWN_LINE = 'Du ä utslagen!';
const END_LINE = 'The village is back: traffic, people and the police.';
/** how long those lines stay in the toast (s) */
const LINE_S = 3;

/** What the arena reads from the rest of the game. The getters are read when used. */
export interface ArenaDeps {
  commands: Pick<Commands, 'register'>;
  /** takes away what the Halmgubbar dropped (drops.ts): the grounds laid anew, a round begun or the arena left */
  clearDrops(): void;
  crowd: Pick<Crowd, 'addFighter' | 'removeFighter'>;
  /** where you stand, and which way you face: an obstacle spawned with no place goes ahead of you */
  player: { readonly x: number; readonly z: number; h: number; readonly y: number; readonly crouched?: boolean };
  /** your body's size beside a grown-up's (1); smaller as lillebror: where the Halmgubbar aim */
  readonly bodySizeK: number;
  groundAt(x: number, z: number): number;
  /** the physics world once it has loaded, which the shots cast in: each obstacle gets a box in it */
  readonly physics: {
    addBlock(b: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }): number;
    removeBlock(handle: number): void;
  } | null;
  game: Pick<GameState, 'started' | 'titleCardT' | 'inCar'>;
  /** your health, which the Halmgubbars' hits take, and its hearts drawn again after the arena changes it */
  health: { hp: number };
  drawHealth(): void;
  /** you knocked flat (sim/knockdown.ts): the arena keeps you down there when its bots down you */
  knockdown: Knockdown;
  /** a paintball at you from a bot's gun, which a hit on you takes `hurtHp` of your health with (Pickadoll.fireAtYou) */
  fireAtYou(shot: Readonly<GunShot>, seed: number, hurtHp: number): void;
  /** a bot's aim starting, at his gun (world, m): his warning, heard (WEAPON_SOUND.BOT_AIM) */
  aimed(at: Readonly<Vec3Like>): void;
  /** every car in the village, to take the traffic out of */
  cars: readonly Car[];
  removeCar(c: Car): void;
  /** a car into the traffic, out of sight of the player */
  spawnTraffic(): void;
  wanted: { readonly stars: number; clear(): void };
  /** puts you at (x, z) on foot, facing h: out of any car first */
  standAt(x: number, z: number, h: number): void;
  /** lays n, a Halmgubbe with his health, down along (dx, dz), to lie until a hit takes some (Ragdolls.layDown) */
  layDown?(n: Npc, dx: number, dz: number): void;
  /** where you can walk: a track's fence in the training room, or null for the world's own edge again */
  setWalkBounds(bounds: WorldBounds | null): void;
  /**
   * the gun club's loan: the items of `kit` you don't own lent you, the rest of what it lent before back, and `out` in
   * your hands (Pickadoll.lendKit); all of it back as the arena ends. One used up (a grenade thrown) is lent again as
   * `out`, or with `isFresh`, for a stage laid anew. Lending ends the range's practice first
   */
  weapons: {
    lendKit(kit: readonly string[], out: string | null, isFresh?: boolean): void;
    returnKit(): void;
    /** whether the rack can lend `item` to you: not another character's own weapon in its place */
    canLend(item: string): boolean;
    /** whether you have `item`, lent or your own */
    has(item: string): boolean;
    /** whether the loan has `item` out to you now: lent, not your own, and not used up (a grenade thrown) */
    lent(item: string): boolean;
    /**
     * the weapon `item` as the loan hands it you: your own build once you fitted one at the gun bench (Pickadoll.fit),
     * else its row in WEAPONS; undefined for what isn't a weapon (the shovel)
     */
    rowOf(item: string): Weapon | undefined;
  };
  toast(msg: string, secs?: number): void;
  /** ?lab=multiplayer: emptying the village for one player would leave the others' out of step */
  readonly inRoom: boolean;
  /** whether the sniper exercise (Prickskytt) is on, which has the village to itself already */
  readonly sniperOn: boolean;
  /**
   * the arena is over, however it ended: its gateway's mode ends with it. `wasAsked`: you left it (`arena off`, from its
   * Leave or a round's screen), so the gateway sees you out beside it; else you walked off, or Gripen! or a knock-out
   * took you away, and you stay where that put you
   */
  ended(wasAsked: boolean): void;
  /** opens the setup screen with `setup`'s fields, holding `values` (ModeSetupScreen.open): false when another screen is open */
  openSetup(setup: ModeSetup, values: SetupValues): boolean;
  /** whether a window or screen is open (the console, the tune panel): a screen the arena opens unasked waits for it */
  anyPanelOpen?(): boolean;
}

/** One Halmgubbe on the grounds: his body in the crowd, how much he moves, where and how he strafes, and his way back. */
interface Bot {
  n: Npc;
  /** what he was spawned as, for `arena copy` and the round played again */
  spec: StageBot;
  /** how much he moves: 0 stands still, 1 strafes the whole lane at a jog (STRAFE_HALF_M, STRAFE_MS) */
  mobility: number;
  /** how true he shoots, 0 to 1; null for one who doesn't shoot at all, nor holds a gun */
  accuracy: number | null;
  /** the gun he holds, and its numbers for his shots */
  weapon: WeaponId;
  gun: BotGun;
  /** shots left of his burst, and until the next (s) */
  burstLeft: number;
  burstS: number;
  /** how quick and how often he shoots, 0 to 1 */
  aggression: number;
  /** how long he has seen you (s), and how long since he last did (s) */
  seeS: number;
  lostS: number;
  /** how long from seeing you to his first shot, rolled each time he sees you anew (s) */
  reactS: number;
  /** until he can shoot again (s), and how long he has been ready and waiting for the squad's turn (s) */
  fireS: number;
  readyS: number;
  /** strafing this step: his aim is wider */
  isStrafing: boolean;
  /** he was strafing as his aim began, and stopped for it: the shot is still rushed, as wide */
  aimsRushed: boolean;
  /** his spot, which he strafes across (world, m): his place in the rows, moved off any obstacle */
  homeX: number;
  homeZ: number;
  /** how far his lane runs west and east of his spot at mobility 1 (m): STRAFE_HALF_M, or short of an obstacle */
  laneW: number;
  laneE: number;
  /** how far east of his spot he strafes to now (m), and which way he goes: 1 east, -1 west */
  off: number;
  dir: number;
  /** until he turns back (s) */
  turnS: number;
  /** walking back to where he should be, after a hit knocked him off it */
  isReturning: boolean;
  wasOut: boolean;
  /** his way back: the points to walk to as x, z pairs, the one he walks to now, and the grid and the spot it was planned for */
  path: number[];
  pathI: number;
  pathVersion: number;
  goalX: number;
  goalZ: number;
  /** how long he has made too little way, and from where (s, m) */
  stuckS: number;
  checkX: number;
  checkZ: number;
  /** with no way back, until he looks again (s) */
  holdS: number;
  /** where he stood a step ago, so his legs swing as far as he really went (m) */
  lastX: number;
  lastZ: number;
  /** how he fights: from his spot, or coming at you */
  role: BotRole;
  /** on a track, the section whose line wakes him, or -1 for one awake from the start */
  section: number;
  /** asleep until his section wakes: standing there, neither seeing nor shooting */
  isAsleep: boolean;
  /** woken, until he moves or aims (s): he faces you and brings his gun up */
  alertS: number;
  /** how far he sees you (m) */
  sightM: number;
  /** whether he saw you this step, and where he last did (world, m) */
  sees: boolean;
  seenX: number;
  seenZ: number;
  /** a rusher, running at you rather than standing to shoot */
  isCharging: boolean;
  /** a rusher's side of you to stop at: -1 or 1, by his place in the list */
  side: number;
}

/** Where the i-th of `count` Halmgubbar stands: rows of four, across from you, each row further back. */
/** A round's time (s) as m:ss, as the round's end says it and the plate shows it. */
export function clockOf(s: number): string {
  const whole = Math.floor(Math.max(0, s));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** Where a Halmgubbe given a place stands (world, m) on the grounds whose middle is `mid`, or null for one who takes his place in the rows. */
function spotOf(spec: StageBot, mid: { x: number; z: number }): { x: number; z: number } | null {
  return spec.east === undefined || spec.south === undefined ? null : { x: mid.x + spec.east, z: mid.z + spec.south };
}

function homeOf(i: number, count: number, mid: { x: number; z: number }): { x: number; z: number } {
  const row = Math.floor(i / BOTS_PER_ROW),
    inRow = Math.min(BOTS_PER_ROW, count - row * BOTS_PER_ROW);
  return {
    x: mid.x + ((i % BOTS_PER_ROW) - (inRow - 1) / 2) * BOT_SPACING_M,
    z: mid.z + row * ROW_BACK_M,
  };
}

const _snap = { x: 0, z: 0 },
  _aim = { yaw: 0, pitch: 0 },
  _shot: GunShot = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };

/** The number at `t` (0 to 1) between a pair's two ends: at an accuracy or an aggression. */
const lerp = ([a, b]: readonly [number, number], t: number) => a + (b - a) * t;

/** the Advanced sliders' range, each a factor */
const SLIDER_RANGE = {
  min: ARENA_LEVEL_RANGE.MIN,
  max: ARENA_LEVEL_RANGE.MAX,
  step: ARENA_LEVEL_RANGE.STEP,
  prefix: '×',
}; // a factor on the level's normal

/** A level's slider values, by slider id. */
function levelValues(id: keyof typeof ARENA_LEVELS): Readonly<Record<string, number>> {
  const l = ARENA_LEVELS[id];
  return { [LevelSlider.AIM]: l.aim, [LevelSlider.RATE]: l.rate, [LevelSlider.HEALTH]: l.health };
}

/** A setup choice's options from a table of them by id. */
function optionsOf(table: Readonly<Record<string, { label: string; hint: string }>>) {
  return Object.entries(table).map(([id, o]) => ({ id, label: o.label, hint: o.hint }));
}

/** The stages laid in the training room, by their ids: those with a track, which the tracks' setup offers. */
const TRACK_STAGE_IDS = (Object.keys(ARENA_STAGES) as ArenaStageId[]).filter(
  id => (ARENA_STAGES[id] as ArenaStage).track,
);

/** The setup screen's difficulty: a level, with Advanced sliders on the squad's aim, rate of fire and health. */
function levelField(): LevelField {
  return {
    kind: SetupFieldKind.LEVEL,
    id: SetupField.LEVEL,
    label: 'Difficulty',
    levels: Object.entries(ARENA_LEVELS).map(([id, l]) => ({
      id,
      label: l.label,
      hint: l.hint,
      values: levelValues(id as keyof typeof ARENA_LEVELS),
    })),
    sliders: [
      { id: LevelSlider.AIM, label: 'Their aim', ...SLIDER_RANGE },
      { id: LevelSlider.RATE, label: 'How quick they fire', ...SLIDER_RANGE },
      { id: LevelSlider.HEALTH, label: 'Their health', ...SLIDER_RANGE },
    ],
  };
}

/** What the loadout asks of the weapons: what the rack lends, and each weapon as built (ArenaDeps' weapons). */
type KitWeapons = Pick<ArenaDeps['weapons'], 'canLend' | 'rowOf'>;

/**
 * The loadout slot a rack item goes in: by whether it is held in two hands, thrown or swung, as you have it built: a
 * Pickadoll rebuilt at the bench on a two-handed body is a main gun.
 */
function slotOf(item: string, rowOf: KitWeapons['rowOf']): LoadoutSlot {
  if (item === SHOVEL.id) return LoadoutSlot.MELEE;
  const w = rowOf(item);
  if (w?.thrown) return LoadoutSlot.THROWN;
  return w && 'twoHanded' in w ? LoadoutSlot.MAIN : LoadoutSlot.SIDEARM;
}

/** The setup screen's loadout: a slot of each kind, of what the rack can lend you now. */
function kitField({ canLend, rowOf }: KitWeapons): SlotsField {
  return {
    kind: SetupFieldKind.SLOTS,
    id: SetupField.KIT,
    label: 'Your loadout',
    emphasis: SetupEmphasis.HERO, // what the screen is most about: the rest is 'The fight'
    slots: Object.values(LoadoutSlot).map(slot => ({
      id: slot,
      ...SLOT_NAMES[slot],
      options: RACK_ITEMS.filter(item => slotOf(item, rowOf) === slot && canLend(item)).map(id => ({
        id,
        label: itemName(id),
        lang: id === SHOVEL.id ? undefined : 'sv', // the guns' names are Swedish, the shovel's English
        stats: itemStats(id, rowOf(id)),
        traits: itemTraits(rowOf(id)),
      })),
      // bare hands shove
      ...(slot === LoadoutSlot.MELEE && { emptyStats: swingStats(MELEE_MOVES[MeleeMove.SHOVE]) }),
    })),
    firstHint: 'in your hands',
    emptyHint: 'Nothing: bare hands.',
    showsItems: true,
  };
}

/** A swing's rows: how far it reaches, how long it takes and how wide it is. */
function swingStats(move: MeleeMoveSpec): SetupStat[] {
  const arcDeg = (move.arcRad * 180) / Math.PI;
  return [
    { label: ItemStat.REACH, value: move.reachM, top: REACH_TOP_M, text: `${move.reachM.toFixed(1)} m` },
    {
      label: ItemStat.SWING,
      value: move.swingS,
      top: SWING_TOP_S,
      text: `${move.swingS.toFixed(2)} s`,
      lowerIsBetter: true,
    },
    { label: ItemStat.ARC, value: arcDeg, top: ARC_TOP_DEG, text: `${Math.round(arcDeg)}°` },
  ];
}

/**
 * What the setup's loadout shows of a rack item in numbers. A gun: the gun bench's four rows. A throwable: how fast it
 * leaves, and its pellets, blast and fuse where it has them. The shovel: its swing. No damage: what a hit takes off a
 * Halmgubbe follows its push and its ammo, not a number of the weapon's.
 */
function itemStats(id: string, w: Weapon | undefined): SetupStat[] {
  if (id === SHOVEL.id) return swingStats(MELEE_MOVES[MeleeMove.SHOVEL]);
  if (!w) return [];
  // a pea gun's row fires one shot that rains into its drops (scatterInto), which the gun bench counts as its pellets
  const pellets = (w.scatterInto || w.pellets) * w.burst,
    pelletRow: SetupStat = {
      label: ItemStat.PELLETS,
      value: pellets,
      top: GUN_STAT_ROWS.PELLETS.top,
      text: String(pellets),
    };
  if (w.thrown) {
    const rows: SetupStat[] = [
      { label: ItemStat.THROW_SPEED, value: w.speedMs, top: THROW_SPEED_TOP_MS, text: `${Math.round(w.speedMs)} m/s` },
    ];
    if (pellets > 1) rows.push(pelletRow);
    if (w.blastM > 0) rows.push({ label: ItemStat.BLAST, value: w.blastM, top: BLAST_TOP_M, text: `${w.blastM} m` });
    if (w.fuseS > 0)
      rows.push({ label: ItemStat.FUSE, value: w.fuseS, top: FUSE_TOP_S, text: `${w.fuseS} s`, lowerIsBetter: true });
    return rows;
  }
  // a pull's shots over the wait between pulls, as the gun bench counts them (the burst's own short gaps left out)
  const rate = w.burst / w.coolS,
    spreadDeg = (w.spreadRad * 180) / Math.PI;
  return [
    {
      label: ItemStat.RATE,
      value: rate,
      top: GUN_STAT_ROWS.RATE.top,
      text: rate.toFixed(1), // an auto gun says so in its tags, so the number stays short
    },
    pelletRow,
    { label: ItemStat.SPEED, value: w.speedMs, top: GUN_STAT_ROWS.SPEED.top, text: `${Math.round(w.speedMs)} m/s` },
    {
      label: ItemStat.SPREAD,
      value: spreadDeg,
      top: GUN_STAT_ROWS.SPREAD.top,
      text: `${spreadDeg.toFixed(1)}°`,
      lowerIsBetter: true,
    },
  ];
}

/** What the setup's loadout says a rack item is, in a word or two each, as built. */
function itemTraits(w: Weapon | undefined): string[] {
  if (!w) return [];
  const traits: string[] = [];
  if (w.auto) traits.push(ItemTrait.AUTO);
  if ('twoHanded' in w) traits.push(ItemTrait.TWO_HANDS);
  if (w.thrown) traits.push(ItemTrait.THROWN);
  if (w.scope > 0) traits.push(`Scope ×${w.scope}`);
  if (w.bounces > 0) traits.push(`Bounces ${w.bounces}`);
  if (w.scatterNearM > 0) traits.push(ItemTrait.SCATTERS);
  return traits;
}

/** What the setup screen calls an item: a weapon's name, or the shovel's. */
function itemName(id: string): string {
  return WEAPONS.find(w => w.id === id)?.name ?? (id === SHOVEL.id ? SHOVEL.name : id);
}

/** the margin round what the setup's map takes in (m) */
const MAP_MARGIN_M = 2;
/** a roster's health bar is full at this (HP): three times the arena's usual Halmgubbe */
const ROSTER_FULL_HP = 300;
/** a roster's words for a share: at or over the first, the first word, and so on down (accuracy, aggression) */
const AIM_WORDS: readonly (readonly [number, string])[] = [
  [0.7, 'sharp'],
  [0.4, 'fair'],
  [0, 'wild'],
];
const RATE_WORDS: readonly (readonly [number, string])[] = [
  [0.7, 'quick'],
  [0.4, 'steady'],
  [0, 'slow'],
];
const wordFor = (words: readonly (readonly [number, string])[], share: number) =>
  words.find(([at]) => share >= at)?.[1] ?? '';

/** How a Halmgubbe at `mobility` moves, in the roster's words. */
function moveWords(mobility: number): string {
  if (mobility <= 0) return 'Stands still';
  if (mobility < 0.5) return 'Steps side to side';
  return mobility < 1 ? 'Strafes' : 'Strafes at a jog';
}

/**
 * The setup screen's map of `course` with `squad` on it, from where the arena puts you: you face south, so your right
 * is west and ahead is south (mode-setup.ts MapMark). The squad stands where spawnBot would put them.
 */
function arenaMap(course: ArenaCourseId, squad: ArenaSquadId): SetupMap {
  const marks: MapMark[] = [{ kind: MapMarkKind.START, across: 0, ahead: 0 }],
    view = (east: number, south: number) => ({ across: -east, ahead: south + START_BACK_M }),
    rack = OBSTACLE_SIZE[ObstacleKind.RACK],
    obstacles = ARENA_COURSES[course].obstacles,
    bots: readonly StageBot[] = ARENA_SQUADS[squad].bots;
  marks.push({
    kind: MapMarkKind.FIXTURE,
    ...view(0, RACK_SOUTH_M),
    width: rack.hx * 2,
    depth: rack.hz * 2,
    label: 'Rack',
  });
  for (const o of obstacles) {
    const size = OBSTACLE_SIZE[o.kind];
    marks.push({
      kind: o.kind === ObstacleKind.WALL ? MapMarkKind.FULL_COVER : MapMarkKind.LOW_COVER,
      ...view(o.east, o.south),
      width: size.hx * 2,
      depth: size.hz * 2,
      turn: o.turn, // a turn's long side runs along (cos, sin) of east and south, which the map's flip keeps
    });
  }
  const unplaced = bots.filter(b => !spotOf(b, ARENA)).length;
  let row = 0;
  bots.forEach((b, i) => {
    const at = spotOf(b, ARENA) ?? homeOf(row++, unplaced, ARENA);
    marks.push({
      kind: MapMarkKind.FOE,
      ...view(at.x - ARENA.x, at.z - ARENA.z),
      n: i + 1,
      lane: (b.mobility ?? 0) * STRAFE_HALF_M,
    });
  });
  let [minA, maxA, minH, maxH] = [0, 0, 0, 0];
  for (const m of marks) {
    const r = Math.max(m.width ?? 0, m.depth ?? 0) / 2 + (m.lane ?? 0);
    minA = Math.min(minA, m.across - r);
    maxA = Math.max(maxA, m.across + r);
    minH = Math.min(minH, m.ahead - r);
    maxH = Math.max(maxH, m.ahead + r);
  }
  const cover = obstacles.length;
  return {
    label: `${bots.length} ${bots.length === 1 ? 'Halmgubbe' : 'Halmgubbar'}, ${cover ? `${cover} pieces of cover` : 'no cover'}`,
    caption: 'You start at the bottom, facing them; the rack is behind you.',
    across: [minA - MAP_MARGIN_M, maxA + MAP_MARGIN_M],
    ahead: [minH - MAP_MARGIN_M, maxH + MAP_MARGIN_M],
    marks,
  };
}

/** The setup screen's roster of `squad` at a level: each as spawnBot would arm him, his numbers as the level scales them. */
function arenaRoster(squad: ArenaSquadId, aim: number, rate: number, health: number): RosterRow[] {
  return ARENA_SQUADS[squad].bots.map((spec: StageBot, i) => {
    const b = scaledBot(spec, aim, rate, health),
      given = BOT_WEAPONS.find(w => w === b.weapon),
      accuracy = b.accuracy ?? (given === undefined ? undefined : BOT_ARMED_ACCURACY),
      aggression = b.aggression ?? accuracy,
      hp = b.health ?? ARENA_TUNE.BOT_HP,
      shoots: RosterStat[] =
        accuracy === undefined
          ? [{ label: 'Aim', share: 0, text: "doesn't shoot back" }]
          : [
              { label: 'Aim', share: accuracy, text: wordFor(AIM_WORDS, accuracy) },
              { label: 'Fire rate', share: aggression ?? 0, text: wordFor(RATE_WORDS, aggression ?? 0) },
            ];
    return {
      n: i + 1,
      label: itemName(given ?? WeaponId.PICKADOLL),
      lang: 'sv', // the guns' names are Swedish
      move: moveWords(b.mobility ?? 0),
      stats: [...shoots, { label: 'Health', share: Math.min(1, hp / ROSTER_FULL_HP), text: `${hp} HP` }],
    };
  });
}

/**
 * `b` at a level: his accuracy and aggression (his accuracy when his stage gives none) times `aim` and `rate`, at most 1,
 * and his health times `health`. At Normal he is as written, so a copy of the grounds reads as the stage does
 */
function scaledBot(b: StageBot, aim: number, rate: number, health: number): StageBot {
  if (aim === 1 && rate === 1 && health === 1) return b;
  const r = (v: number) => Math.round(Math.min(1, v) * 100) / 100,
    out: Writable<StageBot> = { ...b },
    aggression = b.aggression ?? b.accuracy;
  if (b.accuracy !== undefined) out.accuracy = r(b.accuracy * aim);
  if (aggression !== undefined) out.aggression = r(aggression * rate);
  out.health = Math.max(1, Math.min(MAX_HP, Math.round((b.health ?? ARENA_TUNE.BOT_HP) * health)));
  return out;
}

/** A Halmgubbe's gun as his shots take it (BOT_AUTO_BURST and the rest): the same for every one who holds it. */
interface BotGun {
  /** his shot's speed (m/s) */
  shotMs: number;
  /** the time between his pulls, and his aim before one, by the pickadoll's */
  fireK: number;
  aimK: number;
  /** balls a shot of the burst fires, shots a pull fires, BOT_BURST_GAP_S apart */
  pellets: number;
  burst: number;
  /** the cone the pellets spread over (rad); 0 for one ball */
  spreadRad: number;
  /** the health a ball takes (HP) */
  hitHp: number;
}

const botGuns = new Map<WeaponId, BotGun>();
/** `weapon`'s numbers in a Halmgubbe's hands, worked out the first time and kept. */
function botGun(weapon: WeaponId): BotGun {
  const kept = botGuns.get(weapon);
  if (kept) return kept;
  const w = WEAPONS.find(x => x.id === weapon)!,
    p = WEAPONS.find(x => x.id === WeaponId.PICKADOLL)!,
    fireK = Math.sqrt(w.coolS / p.coolS),
    burst = w.auto ? BOT_AUTO_BURST : w.burst,
    gun: BotGun = {
      shotMs: BOT_SHOT_MS * Math.sqrt(w.speedMs / p.speedMs),
      fireK,
      aimK: Math.min(BOT_AIM_K[1], Math.max(BOT_AIM_K[0], fireK)),
      pellets: w.pellets,
      burst,
      spreadRad: w.pellets > 1 ? w.spreadRad : 0,
      hitHp: (BOT_HIT_HP * Math.min(BOT_PULL_MAX_HEARTS, Math.max(1, fireK))) / (w.pellets * burst),
    };
  botGuns.set(weapon, gun);
  return gun;
}

/**
 * What the drawing reads of a Halmgubbe: who he is, the gun he holds, whether he holds it at all (an accuracy: he
 * shoots) and whether he is still firing a burst, when his gun stays up after his aim (his fighter's aimS) runs out
 */
export interface BotHolding {
  readonly n: Npc;
  readonly weapon: WeaponId;
  readonly accuracy: number | null;
  readonly burstLeft: number;
}

/** The arena, and the Halmgubbar and obstacles spawned on it while it is on. */
export class Arena {
  /** the obstacles on the grounds: BuildingIndex asks them as a barrier (main.ts), so they stop everything that collides */
  readonly obstacles = new Obstacles();
  /**
   * what stands on the grounds while the arena is on, whatever is spawned: the rack. A barrier as the obstacles are, with a
   * box for the shots and in the paths' grid, but neither spawned, copied nor counted against MAX_OBSTACLES
   */
  readonly fixtures = new Obstacles();
  /** the place on the rack offered last, kept so the prompt, which asks every frame, gets no new object */
  private readonly rackPlace = { item: '', isLent: false };
  private readonly g: ArenaDeps;
  private isOn = false;
  private readonly bots: Bot[] = [];
  private readonly rnd = makeRnd(ARENA_SEED);
  /** the paths' grid, made the first time the arena is on: its arrays are a few MB, which a game with no arena never needs */
  private navGrid: NavGrid | null = null;
  /** the obstacles' version the grid was built from */
  private navVersion = -1;
  private navFixturesVersion = -1;
  /** each obstacle's box in the physics world, by its handle */
  private readonly blockByObstacle = new Map<Obstacle, number>();
  /** the paths planned this step (SEARCHES_PER_STEP) */
  private searches = 0;
  /** the course and squad laid out for the challenge round, by its stage or its spawns, which `arena again` lays out again */
  private course: { obstacles: StageObstacle[]; bots: StageBot[]; track?: ArenaTrack } | null = null;
  /** what the rack lends you, by item id: the stage's arsenal, as you have changed it at the rack */
  private kit: string[] = [];
  /** what the setup screen last started (or starts with, the first time): it opens holding it again */
  private setupValues: SetupValues = {
    [SetupField.COURSE]: ARENA_SETUP_FIRST.course,
    [SetupField.SQUAD]: ARENA_SETUP_FIRST.squad,
    [SetupField.ROUND]: RoundKind.CHALLENGE,
    [SetupField.KIT]: ARENA_SETUP_FIRST.arsenal,
    [SetupField.LEVEL]: levelValues(ARENA_SETUP_FIRST.level),
  };
  /** what the tracks' setup screen holds: the first track, with its own arsenal, at Normal; then the last picks */
  private trackValues: SetupValues = {
    [SetupField.TRACK]: TRACK_STAGE_IDS[0],
    [SetupField.KIT]: [...ARENA_STAGES[TRACK_STAGE_IDS[0]].arsenal],
    [SetupField.LEVEL]: levelValues(ARENA_SETUP_FIRST.level),
  };
  /** a round over, how long until its screen opens (s); -1 with none to open */
  private roundOverS = -1;
  /**
   * the round on the grounds was laid from a setup's picks (arena play, arena track), so its screen plays it again;
   * one laid any other way (arena challenge and spawns, arena stage) is played again as it was, by arena again
   */
  private isSetupRound = false;
  /** the challenge round, or null for the free arena */
  private round: ChallengeState | null = null;
  /** how long the round has run (s) */
  private roundS = 0;
  /** downed: how long you still lie there (s); 0 standing */
  private youDownS = 0;
  /** in a challenge, the most health can come back to: the top of the lowest heart you have been on */
  private youTopHp = HP_MAX;
  /** until the bots may open fire (s): HOLD_FIRE_S from a start */
  private holdFireS = 0;
  /** until the squad may fire its next shot (s): BOT_SQUAD_GAP_S after the last */
  private squadGapS = 0;
  /** where you stood a step ago, and how fast you go, which the bots lead you by (m, m/s) */
  private youX = 0;
  private youZ = 0;
  private youVX = 0;
  private youVZ = 0;
  /** the traffic the arena took out, to drive back in when it ends */
  private trafficTaken = 0;
  // your health as you came in (HP): the arena heals you for its fights, but a free heal mustn't follow you out
  private hpIn = HP_MAX;
  /** the middle of the grounds in use: the arena's own, or the training room's while a track is laid there */
  private mid: { readonly x: number; readonly z: number } = ARENA;
  /** the track laid in the training room, or null on the arena's own grounds */
  private track: ArenaTrack | null = null;
  /** whether each of the track's sections has woken */
  private awakeBySection: boolean[] = [];
  /** the training room's floor in the physics world, while you are in it */
  private floorBlock: number | null = null;
  /** on a track, all down and the finish line still to cross: said once */
  private isRunningIn = false;
  /** what roomView hands the drawing, kept and written over */
  private readonly view: Writable<RoomView> & { sections: SectionState[] } = {
    track: { label: '', hint: '', halfWidth: 0, finish: 0, sections: [] },
    sections: [],
    x: 0,
    z: 0,
    startSouth: -START_BACK_M + START_LINE_M,
    fenceNorth: -START_BACK_M - TRACK_NORTH_M,
    fenceSouth: 0,
    isFinishOpen: false,
  };

  constructor(g: ArenaDeps) {
    this.g = g;
    g.commands.register('arena', {
      help: 'the arena north-west of the range: the village off, for a stage or spawns',
      details:
        'Puts you on foot on the grounds with the pickadoll lent. No traffic, people or police while it is on; ' +
        'arena off, or walking off its grounds, brings the village back. spawn puts targets and obstacles on it. ' +
        'arena challenge starts a round on cleared grounds: those you down stay down, and it is won when all are, lost ' +
        'when they down you; it waits while you pick at the rack behind you, and starts as you step forward. arena again ' +
        'plays the last round again, on the same course with the same squad, or starts it over while it runs. ' +
        'arena setup opens a screen to pick the course, the squad, the round, your loadout and the difficulty (in the ' +
        'training room, the track, your loadout and the difficulty: arena track); its ' +
        'Start runs arena play with them: arena play <course> <squad> <round> <kit> <aim> <rate> <health>, the kit ' +
        `comma-separated (${NONE_PICKED} for none), the last three factors on the squad's accuracy, aggression and health. ` +
        'arena track <track> <kit> <aim> <rate> <health> lays a track out in the training room the same way. ' +
        `A round over opens its screen again, to try again or leave. arena stage lays out one of the stages (${Object.keys(ARENA_STAGES).join(', ')}), and arena copy gives the ` +
        'grounds as they stand as a stage, to paste into src/game/sim/arena-stages.ts. arena take and arena put lend ' +
        'you an item from the rack and put it back, as E there does, but not while a round runs.',
      examples: [
        'arena',
        'arena challenge',
        'arena stage challenge',
        'arena setup',
        'arena track',
        'arena track mixed kpisten,algstudsare,granat 1 1 1',
        'arena play cover armed challenge pickadoll,granat 1.3 1.3 1.5',
        'arena again',
        'arena copy',
        'arena take granat',
        'arena put granat',
        'arena off',
      ],
      run: words => {
        const word = words[0]?.toLowerCase(),
          what = words[1]?.toLowerCase();
        if (word === ARENA_OFF) {
          if (!this.isOn) return refuse(ARENA_REFUSAL.NOT_ON, 'The arena is not on.');
          this.end(true);
          return END_LINE;
        }
        if (word === ARENA_COPY) {
          if (!this.isOn) return refuse(ARENA_REFUSAL.NOT_ON, 'Go into the arena first: arena.');
          return JSON.stringify(this.stageNow(), null, 2);
        }
        if (word === ARENA_TAKE || word === ARENA_PUT) return this.rackCommand(word === ARENA_TAKE, what);
        if (!g.game.started) return refuse(ARENA_REFUSAL.NOT_STARTED, 'Press Start first.');
        if (g.inRoom) return refuse(ARENA_REFUSAL.IN_ROOM, 'The arena is for one player, not in a room.');
        if (g.wanted.stars > 0 && !this.isOn) return refuse(ARENA_REFUSAL.WANTED, 'Lose the police first.');
        // the exercise took the village's cars, which only it puts back
        if (g.sniperOn) return refuse(ARENA_REFUSAL.EXERCISE_ON, 'Leave the exercise first: prickskytt off.');
        if (word === ARENA_TRACK) return words.length > 1 ? this.playTrack(words.slice(1)) : this.openTrackSetup();
        if (word === ARENA_SETUP && this.inTrainingRoom) return this.openTrackSetup();
        if (word === ARENA_SETUP) {
          if (!g.openSetup(this.setup(), this.shownValues(this.setupValues)))
            return refuse(ARENA_REFUSAL.SCREEN_BUSY, 'Close what is open first.');
          this.start(); // the free arena under the screen, once it is open: Cancel leaves you in it, with the rack
          if (this.round !== null) this.freeArena(); // after a round too (Play again), and in place of one still running
          return 'Set up your round.';
        }
        if (word === ARENA_PLAY) return this.play(words.slice(1));
        if (word === ARENA_STAGE) {
          const stage: ArenaStage | null =
            what !== undefined && Object.hasOwn(ARENA_STAGES, what) ? ARENA_STAGES[what as ArenaStageId] : null;
          if (!stage)
            return refuse(ARENA_REFUSAL.NO_STAGE, `No such stage. There are: ${Object.keys(ARENA_STAGES).join(', ')}.`);
          this.start(stage.track ?? null);
          this.lay(stage);
          return stage.challenge ? `Stage ${what}: pick at the rack, then step forward.` : `Stage ${what}.`;
        }
        if (word === ARENA_AGAIN) {
          // the last round's course, though the free arena came back after it (Play again, then Cancel)
          if (!this.isOn || !this.course)
            return refuse(ARENA_REFUSAL.NO_ROUND, 'No challenge round to play again: arena challenge.');
          this.start(this.course.track ?? null);
          this.lay({ challenge: true, arsenal: this.kit, ...this.course });
          return 'The round again, on the same course.';
        }
        this.start();
        if (word === ARENA_CHALLENGE) {
          this.clearGrounds();
          this.isSetupRound = false;
          this.beginRound();
          return 'A challenge round: those you down stay down. spawn halmgubbe puts them on the grounds.';
        }
        if (this.round !== null) this.freeArena();
        return 'In the arena: spawn halmgubbe puts one on it.';
      },
    });
    g.commands.register(
      'spawn',
      group({
        help: 'puts a target or an obstacle on the arena grounds',
        details:
          'Only in the arena. A macro of spawns lays out a course: its obstacles, and the targets with how much each moves and takes.',
        examples: ['spawn halmgubbe 0.5', 'spawn bale', 'spawn wall -6 4 90'],
        subcommands: {
          [SpawnKind.HALMGUBBE]: command({
            help: 'a Halmgubbe: how he moves, takes and shoots, and where he stands',
            details:
              'mobility is from 0, standing still, to 1, strafing at a jog and turning back at random; health is how ' +
              'much he takes before he goes utslagen (the tunable arena.bot-health when left out). accuracy, from 0 to 1, has him shoot ' +
              "back, truer the higher it is (left out, he doesn't shoot); aggression, from 0 to 1, how quick and how often " +
              '(his accuracy when left out: the two as one battle level). weapon is the gun he holds, which sets how fast, ' +
              `how often and how many he fires (the pickadoll when left out; given, he shoots, at ${BOT_ARMED_ACCURACY} with no accuracy). ` +
              "east and south are metres from the middle of the grounds in use (the arena's, or the training room's on a track) " +
              `where he stands; left out, he takes his place in rows of four across from you. role is how he fights (${Object.values(BotRole).join(' or ')}; ` +
              'a holder when left out), section the track section whose stripe wakes him (awake from the start when left out ' +
              `or off a track), and sight how far he sees you, in metres (${BOT_SIGHT_M} when left out). ` +
              `Up to ${MAX_BOTS} at once, ${MAX_TRACK_BOTS} on a track.`,
            examples: [
              'spawn halmgubbe',
              'spawn halmgubbe 0.5',
              'spawn halmgubbe 1 200',
              'spawn halmgubbe 0.4 100 0.5',
              'spawn halmgubbe 0 100 0.9 0.2',
              'spawn halmgubbe 0.5 100 0.5 0.5 kpisten',
              'spawn halmgubbe 0 100 0.8 0.3 algstudsare 0 14',
              'spawn halmgubbe 0 100 0.5 0.5 hagelbossa 3 20 rusher 0',
              'spawn halmgubbe 0 100 0.8 0.3 algstudsare 6 72 holder 1 80',
            ],
            args: [
              optional(num('mobility', { min: 0, max: 1 })),
              optional(int('health', { min: 1, max: MAX_HP })),
              optional(num('accuracy', { min: 0, max: 1 })),
              optional(num('aggression', { min: 0, max: 1 })),
              optional(choice('weapon', BOT_WEAPONS)),
              optional(num('east', { min: -ROOM_FLOOR.halfWidthM, max: ROOM_FLOOR.halfWidthM })),
              optional(num('south', { min: -ROOM_FLOOR.northM, max: ROOM_FLOOR.southM })),
              optional(choice('role', Object.values(BotRole))),
              optional(int('section', { min: 0, max: MAX_TRACK_SECTIONS - 1 })),
              optional(num('sight', { min: 1, max: MAX_SIGHT_M })),
            ],
            run: ({ mobility, health, accuracy, aggression, weapon, east, south, role, section, sight }) => {
              if (!this.isOn) return refuse(ARENA_REFUSAL.NOT_ON, 'Go into the arena first: arena.');
              if (this.bots.length >= this.maxBots)
                return refuse(ARENA_REFUSAL.FULL, `The arena holds ${this.maxBots} at most.`);
              if ((east === undefined) !== (south === undefined))
                return refuse(ARENA_REFUSAL.HALF_A_PLACE, 'Give both east and south, or neither.');
              const spec: Writable<StageBot> = {}; // only what was given, so `arena copy` writes no defaults
              if (mobility !== undefined) spec.mobility = mobility;
              if (health !== undefined) spec.health = health;
              if (accuracy !== undefined) spec.accuracy = accuracy;
              if (aggression !== undefined) spec.aggression = aggression;
              if (weapon !== undefined) spec.weapon = weapon;
              if (role !== undefined) spec.role = role;
              if (section !== undefined) spec.section = section;
              if (sight !== undefined) spec.sight = sight;
              if (east !== undefined && south !== undefined) {
                if (!this.isOnGrounds(east, south, OBSTACLE_EDGE_M))
                  return refuse(ARENA_REFUSAL.OFF_GROUNDS, 'Too near the edge of the grounds.');
                spec.east = east;
                spec.south = south;
              }
              this.spawnBot(spec);
              return `Halmgubbe ${this.bots.length} on the grounds.`;
            },
          }),
          [ObstacleKind.BALE]: this.obstacleCommand(ObstacleKind.BALE, 'a big square straw bale: low cover'),
          [ObstacleKind.WALL]: this.obstacleCommand(ObstacleKind.WALL, 'a plank wall taller than a man: full cover'),
        },
      }),
    );
  }

  /** whether the arena is on: the crowd is emptied and the traffic out while it is */
  get on() {
    return this.isOn;
  }

  /** the first Halmgubbe's fighter, while one is on the grounds: for the test hook */
  get fighter() {
    return this.bots[0]?.n.fighter ?? null;
  }

  /** The gun Halmgubbe `n` holds, which he drops when floored (drops.ts): null for one who holds none, or anyone else. */
  gunOf(n: Npc): WeaponId | null {
    for (const b of this.bots) if (b.n === n) return b.accuracy === null ? null : b.weapon;
    return null;
  }

  /** the Halmgubbar on the grounds, for the drawing to put their guns in their hands: those with an accuracy hold one */
  get holdings(): readonly BotHolding[] {
    return this.bots;
  }

  /** how many Halmgubbar are on the grounds */
  get botCount() {
    return this.bots.length;
  }

  /** the challenge round, while there is one: running, won or lost; null in the free arena */
  get challenge() {
    return this.round;
  }

  /** how long the challenge round has run, or ran (s) */
  get roundTime() {
    return this.roundS;
  }

  /** how many Halmgubbar are still up in a challenge round: those downed for good don't count */
  get botsUp() {
    let up = 0;
    for (const b of this.bots) if (!isUtslagen(b.n.fighter!)) up++;
    return up;
  }

  /** Whether E plays the round again: one is over, won or lost. */
  get canPlayAgain() {
    return this.isOn && (this.round === ChallengeState.WON || this.round === ChallengeState.LOST);
  }

  /**
   * Your health is gone. In the arena you go down where you stand, and get up whole a while later; in a challenge round
   * that loses it. True when the arena has taken it, so the village's Däckad! (actions.ts) doesn't move you away.
   */
  downYou(): boolean {
    if (!this.isOn || (this.g.game.inCar && this.youDownS <= 0)) return false; // in a car, the village's Däckad! as ever
    if (this.youDownS > 0) return true;
    this.youDownS = YOU_DOWN_S;
    knockDown(this.g.knockdown, this.g.player, 0, 0);
    if (this.round === ChallengeState.RUNNING) this.endRound(ChallengeState.LOST);
    else this.g.toast(YOU_DOWN_LINE, LINE_S);
    return true;
  }

  /**
   * A stage on cleared grounds, you up and whole and facing them: its obstacles, its Halmgubbar and its arsenal lent. A
   * challenge waits while you pick at the rack behind you; otherwise they shoot once you have found your feet
   */
  private lay(stage: ArenaStage) {
    const { g } = this;
    this.isSetupRound = false; // play and layTrack say otherwise once it is laid
    this.goTo(stage.track ?? null);
    this.clearGrounds();
    if (stage.challenge) this.beginRound();
    else {
      this.round = null;
      this.course = null;
      this.holdFireS = HOLD_FIRE_S;
      g.health.hp = HP_MAX;
      g.drawHealth();
    }
    this.kit = stage.arsenal.filter(item => RACK_ITEMS.includes(item) && g.weapons.canLend(item));
    g.weapons.lendKit(this.kit, this.kit[0] ?? null, true); // a stage anew: a grenade thrown in the last one is back
    if (this.course && stage.track) this.course.track = stage.track;
    for (const o of stage.obstacles.slice(0, this.maxObstacles))
      this.addObstacle(o.kind, this.mid.x + o.east, this.mid.z + o.south, (o.turn * Math.PI) / 180);
    for (const b of stage.bots.slice(0, this.maxBots)) this.spawnBot(b);
    g.standAt(this.mid.x, this.mid.z - START_BACK_M, Math.PI); // facing them: the rack is behind you, out of the camera's way
  }

  /** The setup screen's fields, as the arena offers them now: the loadout only what the rack can lend you. */
  private setup(): ModeSetup {
    return {
      title: 'The arena',
      command: `arena ${ARENA_PLAY}`,
      start: 'Into the round',
      leave: 'Free practice', // the screen opens over the free arena, which closing it leaves you in, by the rack
      preview: values => this.preview(values),
      mapAfter: SetupField.COURSE,
      rosterAfter: SetupField.SQUAD,
      compactLabel: 'The fight',
      fields: [
        { kind: SetupFieldKind.CHOICE, id: SetupField.COURSE, label: 'Course', options: optionsOf(ARENA_COURSES) },
        { kind: SetupFieldKind.CHOICE, id: SetupField.SQUAD, label: 'Squad', options: optionsOf(ARENA_SQUADS) },
        {
          kind: SetupFieldKind.CHOICE,
          id: SetupField.ROUND,
          label: 'Round',
          options: [
            {
              id: RoundKind.CHALLENGE,
              label: 'Challenge',
              hint: 'Those you down stay down: down them all before they down you.',
            },
            { id: RoundKind.FREE, label: 'Free', hint: 'They get up again, and so do you.' },
          ],
        },
        kitField(this.g.weapons),
        levelField(),
      ],
    };
  }

  /** The tracks' setup screen: which track, your loadout and the difficulty, in `arena track`'s order. */
  private trackSetup(): ModeSetup {
    return {
      title: 'The training room',
      command: `arena ${ARENA_TRACK}`,
      start: 'Onto the track',
      leave: 'Look round first', // the track is laid under the screen: closing it leaves you at its start, by the rack
      compactLabel: 'The challenge',
      fields: [
        {
          kind: SetupFieldKind.CHOICE,
          id: SetupField.TRACK,
          label: 'Track',
          options: TRACK_STAGE_IDS.map(id => {
            const t = (ARENA_STAGES[id] as ArenaStage).track!;
            return { id, label: t.label, hint: t.hint };
          }),
        },
        kitField(this.g.weapons),
        levelField(),
      ],
    };
  }

  /** `values` with its loadout filled into the loadout's slots, as the screen holds it. */
  private shownValues(values: SetupValues): SetupValues {
    const kit = values[SetupField.KIT];
    return { ...values, [SetupField.KIT]: fillSlots(kitField(this.g.weapons), Array.isArray(kit) ? kit : []) };
  }

  /**
   * `arena track`, or `arena setup` in the training room: the tracks' setup screen, over the track laid ready as it
   * holds it, so closing it leaves you on the track the screen shows
   */
  private openTrackSetup() {
    const { g } = this;
    if (!g.openSetup(this.trackSetup(), this.shownValues(this.trackValues)))
      return refuse(ARENA_REFUSAL.SCREEN_BUSY, 'Close what is open first.');
    this.layTrack(this.trackValues[SetupField.TRACK] as ArenaStageId, this.trackKit(), levelFactors(this.trackValues));
    return 'Set up your track.';
  }

  private trackKit(): readonly string[] {
    const kit = this.trackValues[SetupField.KIT];
    return Array.isArray(kit) ? kit : [];
  }

  /** `arena track <track> <kit> <aim> <rate> <health>`: the tracks' setup screen's Start, or a macro's. */
  private playTrack(words: readonly string[]) {
    const [id, kitWord, ...factorWords] = words.map(w => w.toLowerCase());
    if (id === undefined || !(TRACK_STAGE_IDS as readonly string[]).includes(id))
      return refuse(ARENA_REFUSAL.BAD_SETUP, `No such track. There are: ${TRACK_STAGE_IDS.join(', ')}.`);
    const picks = this.loadoutOf(kitWord, factorWords);
    if (!('kit' in picks)) return picks;
    const { kit, aim, rate, health } = picks;
    this.trackValues = {
      [SetupField.TRACK]: id,
      [SetupField.KIT]: kit,
      [SetupField.LEVEL]: { [LevelSlider.AIM]: aim, [LevelSlider.RATE]: rate, [LevelSlider.HEALTH]: health },
    };
    this.layTrack(id as ArenaStageId, kit, [aim, rate, health]);
    return 'Your track: pick at the rack, then step forward.';
  }

  /** The track stage `id` laid ready in the training room, with this loadout and its Halmgubbar at these factors. */
  private layTrack(id: ArenaStageId, kit: readonly string[], [aim, rate, health]: readonly [number, number, number]) {
    const stage: ArenaStage = ARENA_STAGES[id];
    this.start(stage.track ?? null);
    this.lay({ ...stage, arsenal: kit, bots: stage.bots.map(b => scaledBot(b, aim, rate, health)) });
    this.isSetupRound = true;
  }

  /**
   * The screen a round over opens with: the setup it was played from, or could have been (the track's in the training
   * room, else the arena's), headed with how it went, its Start the round again with what it holds, and a way out
   */
  private openRoundOver(): boolean {
    if (this.g.anyPanelOpen?.()) return false; // not over the console, or what is typed in it would go
    const isTrack = this.inTrainingRoom,
      how = this.round === ChallengeState.WON ? 'Round won' : 'Round lost',
      over = {
        title: `${how}: ${clockOf(this.roundS)}`,
        start: 'Try again',
        leave: isTrack ? 'Leave the training room' : 'Leave the arena',
        leaveLine: `arena ${ARENA_OFF}`,
      };
    // a round not from a setup has no picks to show: Try again plays it again as it was
    if (!this.isSetupRound) return this.g.openSetup({ ...over, command: `arena ${ARENA_AGAIN}`, fields: [] }, {});
    const base = isTrack ? this.trackSetup() : this.setup();
    return this.g.openSetup({ ...base, ...over }, this.shownValues(isTrack ? this.trackValues : this.setupValues));
  }

  /** The setup screen's map and roster for the picks now; a pick it doesn't know is the first setup's. */
  private preview(values: SetupValues): SetupPreview {
    const course = values[SetupField.COURSE],
      squad = values[SetupField.SQUAD],
      [aim, rate, health] = levelFactors(values),
      courseId = typeof course === 'string' && Object.hasOwn(ARENA_COURSES, course) ? course : ARENA_SETUP_FIRST.course,
      squadId = typeof squad === 'string' && Object.hasOwn(ARENA_SQUADS, squad) ? squad : ARENA_SETUP_FIRST.squad;
    return {
      map: arenaMap(courseId as ArenaCourseId, squadId as ArenaSquadId),
      roster: arenaRoster(squadId as ArenaSquadId, aim, rate, health),
    };
  }

  /**
   * A typed loadout and factors, as `arena play` and `arena track` take them: the kit comma-separated (NONE_PICKED for
   * none), put in the slots' order, then the squad's aim, rate and health; or why not
   */
  private loadoutOf(kitWord: string | undefined, factorWords: readonly string[]) {
    const { g } = this;
    const typed = kitWord === undefined || kitWord === NONE_PICKED ? [] : kitWord.split(',').filter(Boolean);
    for (const item of typed)
      if (!RACK_ITEMS.includes(item) || !g.weapons.canLend(item))
        return refuse(ARENA_REFUSAL.NOT_ON_RACK, `The rack lends: ${RACK_ITEMS.filter(g.weapons.canLend).join(', ')}.`);
    const slotFor = (item: string) => slotOf(item, g.weapons.rowOf);
    if (new Set(typed.map(slotFor)).size < typed.length)
      return refuse(
        ARENA_REFUSAL.ONE_PER_SLOT,
        'One of each at most: a main gun, a sidearm, something to hit with and something to throw.',
      );
    // in the slots' order, as the setup screen sends it, so the first in your hands is the main gun, else the sidearm,
    // whatever order a typed line or a macro gave
    const slotOrder: readonly LoadoutSlot[] = Object.values(LoadoutSlot),
      kit = [...typed].sort((a, b) => slotOrder.indexOf(slotFor(a)) - slotOrder.indexOf(slotFor(b)));
    const factors = [1, 1, 1];
    for (let i = 0; i < factors.length && i < factorWords.length; i++) {
      const k = Number(factorWords[i]);
      if (!Number.isFinite(k) || k < ARENA_LEVEL_RANGE.MIN || k > ARENA_LEVEL_RANGE.MAX)
        return refuse(
          ARENA_REFUSAL.BAD_SETUP,
          `The squad's aim, rate and health are factors from ${ARENA_LEVEL_RANGE.MIN} to ${ARENA_LEVEL_RANGE.MAX}.`,
        );
      factors[i] = k;
    }
    const [aim, rate, health] = factors as [number, number, number];
    return { kit, aim, rate, health };
  }

  /** `arena play <course> <squad> <round> <kit> <aim> <rate> <health>`: the setup screen's Start, or a macro's. */
  private play(words: readonly string[]) {
    const [course, squad, round, kitWord, ...factorWords] = words.map(w => w.toLowerCase());
    if (course === undefined || !Object.hasOwn(ARENA_COURSES, course))
      return refuse(ARENA_REFUSAL.BAD_SETUP, `No such course. There are: ${Object.keys(ARENA_COURSES).join(', ')}.`);
    if (squad === undefined || !Object.hasOwn(ARENA_SQUADS, squad))
      return refuse(ARENA_REFUSAL.BAD_SETUP, `No such squad. There are: ${Object.keys(ARENA_SQUADS).join(', ')}.`);
    if (round !== RoundKind.CHALLENGE && round !== RoundKind.FREE)
      return refuse(ARENA_REFUSAL.BAD_SETUP, `A round is ${RoundKind.CHALLENGE} or ${RoundKind.FREE}.`);
    const picks = this.loadoutOf(kitWord, factorWords);
    if (!('kit' in picks)) return picks;
    const { kit, aim, rate, health } = picks;
    this.setupValues = {
      [SetupField.COURSE]: course,
      [SetupField.SQUAD]: squad,
      [SetupField.ROUND]: round,
      [SetupField.KIT]: kit,
      [SetupField.LEVEL]: { [LevelSlider.AIM]: aim, [LevelSlider.RATE]: rate, [LevelSlider.HEALTH]: health },
    };
    this.start();
    this.lay({
      challenge: round === RoundKind.CHALLENGE,
      arsenal: kit,
      obstacles: ARENA_COURSES[course as keyof typeof ARENA_COURSES].obstacles,
      bots: ARENA_SQUADS[squad as keyof typeof ARENA_SQUADS].bots.map(b => scaledBot(b, aim, rate, health)),
    });
    this.isSetupRound = true;
    return round === RoundKind.CHALLENGE ? 'Your round: step forward when you are ready.' : 'Your round.';
  }

  /** Empty grounds, and you up: every Halmgubbe and obstacle gone. */
  private clearGrounds() {
    const { g } = this;
    g.clearDrops();
    if (this.youDownS > 0) this.getUp();
    if (isDown(g.knockdown)) standUp(g.knockdown);
    while (this.bots.length) g.crowd.removeFighter(this.bots.pop()!.n);
    this.clearObstacles();
  }

  /**
   * A challenge round on the grounds as they are (cleared first by its callers): the Halmgubbar spawned from now stay
   * down once downed, and its course is laid out anew from the spawns that follow. It waits at READY until you step
   * forward or hit one
   */
  private beginRound() {
    const { g } = this;
    g.clearDrops();
    this.course = { obstacles: [], bots: [] };
    this.round = ChallengeState.READY;
    this.roundOverS = -1;
    this.roundS = 0;
    this.isRunningIn = false;
    this.holdFireS = HOLD_FIRE_S;
    this.youTopHp = HP_MAX;
    g.health.hp = HP_MAX;
    g.drawHealth();
    g.toast(READY_LINE, LINE_S);
  }

  /**
   * The free arena again, after a round or in place of one: the Halmgubbar it downed for good get up a while later, as
   * from any hit, and they shoot once you have found your feet
   */
  private freeArena() {
    this.round = null;
    this.holdFireS = HOLD_FIRE_S;
    for (const b of this.bots) letGetUp(b.n.fighter!);
  }

  /** The round set off: you stepped forward, or hit one of them. */
  private goRound() {
    this.round = ChallengeState.RUNNING;
    this.roundS = 0;
    this.holdFireS = HOLD_FIRE_S;
    this.g.toast(CHALLENGE_LINE, LINE_S);
  }

  /** The grounds as they stand, as a stage: what `arena copy` gives, to paste into sim/arena-stages.ts. */
  private stageNow(): ArenaStage {
    const r = (v: number) => Math.round(v * 100) / 100; // to the centimetre, and a hundredth of a degree
    return {
      challenge: this.round !== null,
      arsenal: [...this.kit],
      obstacles: this.obstacles.items.map(o => ({
        kind: o.kind,
        east: r(o.x - this.mid.x),
        south: r(o.z - this.mid.z),
        turn: r((wrap(o.yaw) * 180) / Math.PI),
      })),
      bots: this.bots.map(b => b.spec),
      ...(this.track ? { track: this.track } : {}),
    };
  }

  // what the rack lends now, as the setup screen next opens holding it: the picks there are the round's too
  private keepKit() {
    if (this.inTrainingRoom) this.trackValues = { ...this.trackValues, [SetupField.KIT]: [...this.kit] };
    else this.setupValues = { ...this.setupValues, [SetupField.KIT]: [...this.kit] };
  }

  /** `arena take <item>` and `arena put <item>`: the rack lends you one more, or takes back one it lent. */
  private rackCommand(isTake: boolean, item: string | undefined) {
    const { g } = this;
    if (!this.isOn) return refuse(ARENA_REFUSAL.NOT_ON, 'Go into the arena first: arena.');
    if (this.round === ChallengeState.RUNNING)
      return refuse(ARENA_REFUSAL.ROUND_RUNNING, 'Not while the round runs: the rack is for before it.');
    if (item === undefined || !RACK_ITEMS.includes(item) || !g.weapons.canLend(item))
      return refuse(ARENA_REFUSAL.NOT_ON_RACK, `The rack lends: ${RACK_ITEMS.filter(g.weapons.canLend).join(', ')}.`);
    if (isTake) {
      if (g.weapons.has(item) && !g.weapons.lent(item)) return `You have ${item} already.`;
      if (!this.kit.includes(item)) this.kit.push(item);
      g.weapons.lendKit(this.kit, item);
      this.keepKit();
      return `${item}: in your arsenal.`;
    }
    if (!g.weapons.lent(item)) return refuse(ARENA_REFUSAL.NOT_LENT, `The rack hasn't lent you ${item}.`);
    this.kit = this.kit.filter(i => i !== item);
    g.weapons.lendKit(this.kit, null);
    this.keepKit();
    return `${item}: back on the rack.`;
  }

  /**
   * The place on the rack within reach of (x, z), for E: the item that lies there, and whether it is in your arsenal (E
   * puts it back) or lies there for you (E takes it). Null out of reach, while a round runs, or at one you own yourself.
   */
  rackPlaceNear(x: number, z: number): { readonly item: string; readonly isLent: boolean } | null {
    if (!this.isOn || this.round === ChallengeState.RUNNING) return null;
    let best: Pickup | null = null,
      bestD = RACK_REACH_M;
    for (const p of this.mid === TRAINING_ROOM ? ROOM_RACK : ARENA_RACK) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD && this.g.weapons.canLend(p.item)) {
        best = p;
        bestD = d;
      }
    }
    if (!best) return null;
    // lent: E puts it back. Not yours at all (or thrown since, which the rack lends again): E takes it. Your own: nothing
    const isLent = this.g.weapons.lent(best.item);
    if (!isLent && this.g.weapons.has(best.item)) return null;
    this.rackPlace.item = best.item;
    this.rackPlace.isLent = isLent;
    return this.rackPlace;
  }

  private endRound(state: ChallengeState) {
    this.round = state;
    this.roundOverS = ROUND_OVER_MENU_S;
    this.g.toast(`${state === ChallengeState.WON ? WON_LINE : LOST_LINE} ${clockOf(this.roundS)}`, LINE_S * 2);
  }

  /** the obstacle whose box in the physics world has this handle: what a shot hit, for its splat to stick to */
  obstacleOfBlock(handle: number): Obstacle | null {
    for (const [o, h] of this.blockByObstacle) if (h === handle) return o;
    return null;
  }

  private get nav() {
    const { mid, track } = this;
    this.navGrid ??= new NavGrid(
      track
        ? {
            // a body's width inside the fence, past which nothing on it is free: no path runs round outside the rails
            x0: mid.x - track.halfWidth + FENCE_BODY_M,
            z0: mid.z - START_BACK_M - TRACK_NORTH_M + FENCE_BODY_M,
            x1: mid.x + track.halfWidth - FENCE_BODY_M,
            z1: mid.z + track.finish + TRACK_PAST_FINISH_M - FENCE_BODY_M,
          }
        : { x0: mid.x - NAV_HALF_M, z0: mid.z - NAV_HALF_M, x1: mid.x + NAV_HALF_M, z1: mid.z + NAV_HALF_M },
      NAV_CELL_M,
      NAV_CLEAR_M,
    );
    return this.navGrid;
  }

  /** the most Halmgubbar and obstacles on these grounds: more on a track */
  private get maxBots() {
    return this.track ? MAX_TRACK_BOTS : MAX_BOTS;
  }

  private get maxObstacles() {
    return this.track ? MAX_TRACK_OBSTACLES : MAX_OBSTACLES;
  }

  /**
   * Whether a place (metres east and south of the middle) is on the grounds, `edgeM` in from their edge: the arena's
   * round grounds, or inside a track's fence (where nothing is near enough its edge to end the arena, so only a body's
   * width in)
   */
  private isOnGrounds(east: number, south: number, edgeM: number) {
    const t = this.track;
    if (!t) return Math.hypot(east, south) <= ARENA_GROUNDS_M - edgeM;
    return (
      Math.abs(east) <= t.halfWidth - FENCE_BODY_M &&
      south >= -START_BACK_M - TRACK_NORTH_M + FENCE_BODY_M &&
      south <= t.finish + TRACK_PAST_FINISH_M - FENCE_BODY_M
    );
  }

  /** Whether the arena's grounds are the training room's now: a track is laid there. */
  get inTrainingRoom() {
    return this.isOn && this.mid === TRAINING_ROOM;
  }

  /** The track as it stands, for the room's drawing; null off a track. */
  get roomView(): RoomView | null {
    const { track } = this,
      v = this.view;
    if (!this.isOn || !track) return null;
    // one view and one list, written over each frame the room is drawn: no garbage per frame
    v.track = track;
    v.sections.length = track.sections.length;
    for (let i = 0; i < track.sections.length; i++) v.sections[i] = this.sectionState(i);
    v.x = this.mid.x;
    v.z = this.mid.z;
    v.fenceSouth = track.finish + TRACK_PAST_FINISH_M;
    v.isFinishOpen = this.botsUp === 0 && this.bots.length > 0;
    return v;
  }

  private sectionState(i: number): SectionState {
    if (!this.awakeBySection[i]) return SectionState.ASLEEP;
    for (const b of this.bots) if (b.section === i && !isUtslagen(b.n.fighter!)) return SectionState.LIVE;
    return SectionState.CLEARED;
  }

  /**
   * The grounds for `track`: the training room's for one, fenced to it, with its floor in the physics world; the arena's
   * own for none. Moving between them takes the rack along and plans the paths anew; laid again, its sections sleep
   */
  private goTo(track: ArenaTrack | null) {
    const { g } = this,
      mid = track ? TRAINING_ROOM : ARENA;
    this.awakeBySection = track ? track.sections.map(() => false) : [];
    if (mid === this.mid && track === this.track) return;
    // what stood on the grounds left behind is the other grounds': gone with them, not left standing out of reach
    this.clearGrounds();
    this.navGrid = null; // the grid's shape is the track's
    this.navVersion = this.navFixturesVersion = -1;
    this.track = track;
    const moved = mid !== this.mid;
    this.mid = mid;
    g.setWalkBounds(
      track
        ? [
            mid.x - track.halfWidth - EDGE_M + FENCE_BODY_M,
            mid.z - START_BACK_M - TRACK_NORTH_M - EDGE_M + FENCE_BODY_M,
            mid.x + track.halfWidth + EDGE_M - FENCE_BODY_M,
            mid.z + track.finish + TRACK_PAST_FINISH_M + EDGE_M - FENCE_BODY_M,
          ]
        : null,
    );
    if (!track) this.removeFloor();
    if (moved && this.isOn) this.placeRack();
  }

  /** The rack behind the start of the grounds in use, in place of any other. */
  private placeRack() {
    const { g } = this;
    this.removeBlocks(this.fixtures.items);
    this.fixtures.clear();
    const x = this.mid.x,
      z = this.mid.z + RACK_SOUTH_M;
    this.fixtures.add(ObstacleKind.RACK, x, z, 0, g.groundAt(x, z));
    this.syncBlocks();
  }

  private removeFloor() {
    if (this.floorBlock === null) return;
    this.g.physics?.removeBlock(this.floorBlock);
    this.floorBlock = null;
  }

  private obstacleCommand(kind: ObstacleKind, help: string): Command {
    return command({
      help,
      details:
        "east and south are metres from the middle of the grounds in use (the arena's, where the first Halmgubbe stands, or " +
        "the training room's on a track), and turn is degrees: 0 " +
        `runs east to west, across your line of fire from the start. Left out, it stands ${OBSTACLE_AHEAD_M} m ahead of you, ` +
        `across your view. Up to ${MAX_OBSTACLES} at once, ${MAX_TRACK_OBSTACLES} on a track.`,
      examples: [`spawn ${kind}`, `spawn ${kind} 0 -4`, `spawn ${kind} -6 4 90`],
      args: [
        optional(num('east', { min: -ROOM_FLOOR.halfWidthM, max: ROOM_FLOOR.halfWidthM })),
        optional(num('south', { min: -ROOM_FLOOR.northM, max: ROOM_FLOOR.southM })),
        optional(num('turn', { min: -360, max: 360 })),
      ],
      run: ({ east, south, turn }) => {
        const { g } = this;
        if (!this.isOn) return refuse(ARENA_REFUSAL.NOT_ON, 'Go into the arena first: arena.');
        if (this.obstacles.items.length >= this.maxObstacles)
          return refuse(ARENA_REFUSAL.FULL, `The arena holds ${this.maxObstacles} obstacles at most.`);
        if ((east === undefined) !== (south === undefined))
          return refuse(ARENA_REFUSAL.HALF_A_PLACE, 'Give both east and south, or neither.');
        const ahead = east === undefined || south === undefined,
          x = ahead ? g.player.x + Math.sin(g.player.h) * OBSTACLE_AHEAD_M : this.mid.x + east,
          z = ahead ? g.player.z - Math.cos(g.player.h) * OBSTACLE_AHEAD_M : this.mid.z + south,
          yaw = ahead ? g.player.h : ((turn ?? 0) * Math.PI) / 180; // facing h, the long side runs along (cos h, sin h)
        if (!this.isOnGrounds(x - this.mid.x, z - this.mid.z, OBSTACLE_EDGE_M))
          return refuse(ARENA_REFUSAL.OFF_GROUNDS, 'Too near the edge of the grounds.');
        this.addObstacle(kind, x, z, yaw);
        return `A ${kind} on the grounds.`;
      },
    });
  }

  /** An obstacle on the grounds, kept in the round's course to lay out again. */
  private addObstacle(kind: ObstacleKind, x: number, z: number, yaw: number) {
    const { g } = this;
    this.obstacles.add(kind, x, z, yaw, g.groundAt(x, z));
    if (this.isLayingOut)
      this.course?.obstacles.push({ kind, east: x - this.mid.x, south: z - this.mid.z, turn: (yaw * 180) / Math.PI });
    this.syncBlocks();
  }

  /** The arena on, at the grounds for `track` (the arena's own for none), and you at their start. */
  private start(track: ArenaTrack | null = null) {
    const { g } = this;
    this.goTo(track);
    g.standAt(this.mid.x, this.mid.z - START_BACK_M, Math.PI); // facing south, at the grounds
    if (this.isOn) return; // on already: only put back in front of them
    this.isOn = true;
    this.hpIn = g.health.hp;
    this.holdFireS = HOLD_FIRE_S;
    g.wanted.clear();
    for (let i = g.cars.length - 1; i >= 0; i--) {
      const c = g.cars[i];
      if (c.mode !== CarMode.AI) continue;
      g.removeCar(c);
      this.trafficTaken++;
    }
    this.placeRack();
    this.kit = g.weapons.canLend(WeaponId.PICKADOLL) ? [WeaponId.PICKADOLL] : [];
    g.weapons.lendKit(this.kit, this.kit[0] ?? null);
    g.toast(START_LINE, LINE_S);
  }

  /** One more Halmgubbe on the grounds: those there already walk to their new spots in the rows. */
  private spawnBot(spec: StageBot) {
    if (this.isLayingOut) this.course?.bots.push(spec);
    const count = this.bots.length + 1,
      home = spotOf(spec, this.mid) ?? homeOf(this.unplacedBots(), this.unplacedBots() + 1, this.mid),
      section =
        this.track && spec.section !== undefined && spec.section < this.track.sections.length ? spec.section : -1,
      staysDown = this.round !== null,
      hp = spec.health ?? ARENA_TUNE.BOT_HP,
      given = BOT_WEAPONS.find(w => w === spec.weapon),
      weapon = given ?? WeaponId.PICKADOLL,
      // a rusher always shoots: one who couldn't would run at you and stand there, seeing nothing (aimBot sees for him)
      accuracy = spec.accuracy ?? (given === undefined && spec.role !== BotRole.RUSHER ? null : BOT_ARMED_ACCURACY);
    this.bots.push({
      n: this.g.crowd.addFighter(home.x, home.z, DUMMY_H, DUMMY_LOOK, newFighter(Team.TARGETS, hp, staysDown)),
      spec,
      mobility: spec.mobility ?? 0,
      accuracy,
      aggression: spec.aggression ?? accuracy ?? 0,
      weapon,
      gun: botGun(weapon),
      burstLeft: 0,
      burstS: 0,
      seeS: 0,
      lostS: 0,
      reactS: 0,
      fireS: 0,
      readyS: 0,
      isStrafing: false,
      aimsRushed: false,
      homeX: home.x,
      homeZ: home.z,
      laneW: 0,
      laneE: 0,
      off: 0,
      dir: count % 2 ? 1 : -1, // neighbours set off opposite ways
      turnS: this.turnAfter(),
      isReturning: false,
      wasOut: false,
      path: [],
      pathI: 0,
      pathVersion: -1,
      goalX: home.x,
      goalZ: home.z,
      stuckS: 0,
      checkX: home.x,
      checkZ: home.z,
      holdS: 0,
      lastX: home.x,
      lastZ: home.z,
      role: spec.role ?? BotRole.HOLDER,
      section,
      isAsleep: section >= 0 && !this.awakeBySection[section],
      alertS: 0,
      sightM: spec.sight ?? BOT_SIGHT_M,
      sees: false,
      seenX: home.x,
      seenZ: home.z,
      isCharging: false,
      side: count % 2 ? 1 : -1,
    });
    this.placeBots();
    // one laid lying (#2909) goes over where he stands, on his back, away from where you start, with all his health:
    // there for you to take it where he lies, and knock him out with the hit that takes the last of it
    const b = this.bots[this.bots.length - 1]!;
    if (spec.lying) this.g.layDown?.(b.n, 0, 1);
  }

  /** how many Halmgubbar on the grounds have no place of their own, and stand in the rows */
  private unplacedBots() {
    let n = 0;
    for (const b of this.bots) if (!spotOf(b.spec, this.mid)) n++;
    return n;
  }

  /** Gives each Halmgubbe his spot, his own or in the rows, off any obstacle, and his lane, short of one. */
  private placeBots() {
    const count = this.unplacedBots();
    let row = 0;
    this.bots.forEach(b => {
      const at = spotOf(b.spec, this.mid) ?? homeOf(row++, count, this.mid),
        isFree = this.nav.snapFree(at.x, at.z, _snap); // walled in all round, his place in the rows is as good as any
      b.homeX = isFree ? _snap.x : at.x;
      b.homeZ = isFree ? _snap.z : at.z;
      b.laneW = this.laneRun(b, -1);
      b.laneE = this.laneRun(b, 1);
      b.off = Math.max(-b.laneW * b.mobility, Math.min(b.laneE * b.mobility, b.off));
    });
  }

  /** How far west (-1) or east (1) of his spot his lane runs before an obstacle, up to STRAFE_HALF_M (m). */
  private laneRun(b: Bot, dir: number) {
    let run = 0;
    while (run + LANE_STEP_M <= STRAFE_HALF_M && this.nav.isFree(b.homeX + dir * (run + LANE_STEP_M), b.homeZ))
      run += LANE_STEP_M;
    return run;
  }

  private turnAfter() {
    return STRAFE_TURN_MIN_S + this.rnd() * (STRAFE_TURN_MAX_S - STRAFE_TURN_MIN_S);
  }

  /** Gives every obstacle without one its box in the physics world, once it has loaded, so the shots it casts stop there. */
  private syncBlocks() {
    if (!this.g.physics) return;
    // a list at a time, not the two spread into one: step() calls it every frame
    this.syncBlocksOf(this.obstacles.items);
    this.syncBlocksOf(this.fixtures.items);
    if (this.track && this.floorBlock === null) {
      // under the whole floor, its top at the floor: the village's ground mesh doesn't reach out here
      const f = ROOM_FLOOR;
      this.floorBlock = this.g.physics.addBlock({
        x: TRAINING_ROOM.x,
        y: ROOM_FLOOR_Y - FLOOR_SLAB_HALF_M * 2,
        z: TRAINING_ROOM.z + (f.southM - f.northM) / 2,
        hx: f.halfWidthM,
        hy: FLOOR_SLAB_HALF_M,
        hz: (f.southM + f.northM) / 2,
        yaw: 0,
      });
    }
  }

  private syncBlocksOf(list: readonly Obstacle[]) {
    const { physics } = this.g;
    if (!physics) return;
    for (const o of list)
      if (!this.blockByObstacle.has(o))
        this.blockByObstacle.set(
          o,
          physics.addBlock({
            x: o.x,
            y: this.g.groundAt(o.x, o.z),
            z: o.z,
            hx: o.hx,
            hy: o.topM / 2,
            hz: o.hz,
            yaw: o.yaw,
          }),
        );
  }

  private clearObstacles() {
    this.removeBlocks(this.obstacles.items);
    this.obstacles.clear();
  }

  // each of these obstacles' boxes out of the physics world
  private removeBlocks(list: readonly Obstacle[]) {
    const { physics } = this.g;
    for (const o of list) {
      const handle = this.blockByObstacle.get(o);
      if (handle === undefined) continue;
      physics?.removeBlock(handle);
      this.blockByObstacle.delete(o);
    }
  }

  /** Up again after the bots downed you, whole. */
  private getUp() {
    this.youDownS = 0;
    for (const b of this.bots) b.seeS = 0; // each has to see you anew: no shot the moment you stand
    this.g.health.hp = HP_MAX;
    this.g.drawHealth();
  }

  private end(wasAsked = false) {
    const { g } = this;
    if (!this.isOn) return;
    this.isOn = false;
    g.clearDrops(); // what the Halmgubbar dropped goes with them
    while (this.bots.length) this.g.crowd.removeFighter(this.bots.pop()!.n);
    this.clearObstacles(); // or they would stand in the village, unseen, still in the way
    this.removeBlocks(this.fixtures.items); // the rack too
    this.fixtures.clear();
    if (this.mid === TRAINING_ROOM && onTrainingFloor(g.player.x, g.player.z)) {
      // out of the room, beside its gateway at the range, as its Leave would: a mode link came in without the gateway,
      // so nothing else sees you out
      const at = spotBeside(trainingSite());
      g.standAt(at.x, at.z, at.h);
    }
    this.goTo(null);
    this.round = null;
    this.roundOverS = -1;
    this.course = null;
    if (this.youDownS > 0) this.getUp();
    // Back as you came in, neither healed nor hurt by the fights; unless Gripen! or Däckad! took you away, whose wake-up is the village's
    if (g.game.titleCardT <= 0) g.health.hp = this.hpIn;
    g.drawHealth();
    for (; this.trafficTaken > 0; this.trafficTaken--) g.spawnTraffic();
    this.kit = [];
    g.weapons.returnKit();
    g.ended(wasAsked);
  }

  /** One step of the rules: the police kept off, the arena ended off its grounds, and each Halmgubbe on his feet moved. */
  step(dt: number) {
    const { g } = this;
    if (!this.isOn) return;
    // off the grounds: walked off the arena's, or put somewhere else from the room's (whose fence you can't walk past)
    const isOff = this.track
      ? !onTrainingFloor(g.player.x, g.player.z)
      : Math.hypot(g.player.x - ARENA.x, g.player.z - ARENA.z) > ARENA_GROUNDS_M;
    if (isOff) {
      this.end();
      if (g.game.titleCardT <= 0) g.toast(END_LINE, LINE_S); // not over Gripen! or Däckad!, which took you away
      return;
    }
    if (g.wanted.stars > 0) g.wanted.clear(); // nothing here is a crime: the police leave the arena be
    if (this.roundOverS >= 0) {
      // the round's screen, once you have seen it end; another screen open, it waits for that one to close
      this.roundOverS -= dt;
      if (this.roundOverS <= 0) this.roundOverS = this.canPlayAgain && !this.openRoundOver() ? ROUND_OVER_RETRY_S : -1;
    }
    if (this.navVersion !== this.obstacles.version || this.navFixturesVersion !== this.fixtures.version) {
      this.nav.rebuild([...this.obstacles.items, ...this.fixtures.items]);
      this.navVersion = this.obstacles.version;
      this.navFixturesVersion = this.fixtures.version;
      this.placeBots();
    }
    this.syncBlocks(); // the physics world can load after the obstacles were spawned
    this.searches = 0;
    this.squadGapS = Math.max(0, this.squadGapS - dt);
    this.holdFireS = Math.max(0, this.holdFireS - dt);
    this.youVX = (g.player.x - this.youX) / dt;
    this.youVZ = (g.player.z - this.youZ) / dt;
    if (Math.hypot(this.youVX, this.youVZ) > 20) this.youVX = this.youVZ = 0; // put somewhere, not running there
    this.youX = g.player.x;
    this.youZ = g.player.z;
    this.stepYou(dt);
    this.wakeSections();
    for (const b of this.bots) this.stepBot(b, dt);
    this.fireSquad();
    if (this.round === ChallengeState.READY && this.isRoundSetOff) this.goRound();
    if (this.round === ChallengeState.RUNNING) {
      this.roundS += dt;
      let isAllDown = this.bots.length > 0;
      for (const b of this.bots) if (!isUtslagen(b.n.fighter!)) isAllDown = false;
      if (!isAllDown) return;
      // on a track, the clock runs on to the finish line
      if (!this.track || g.player.z > this.mid.z + this.track.finish) this.endRound(ChallengeState.WON);
      else if (!this.isRunningIn) {
        this.isRunningIn = true;
        g.toast(RUN_IN_LINE, LINE_S);
      }
    }
  }

  /** Each of the track's sections you have crossed the line of, or hit one of, wakes: its Halmgubbar come to. */
  private wakeSections() {
    const { track } = this;
    if (!track) return;
    const { player } = this.g;
    for (let i = 0; i < track.sections.length; i++) {
      if (this.awakeBySection[i]) continue;
      let isWoken = player.z > this.mid.z + track.sections[i].wake;
      for (const b of this.bots) if (b.section === i && b.n.fighter!.hp < b.n.fighter!.hpMax) isWoken = true;
      if (!isWoken) continue;
      this.awakeBySection[i] = true;
      for (const b of this.bots) {
        if (b.section !== i) continue;
        b.isAsleep = false;
        b.alertS = WAKE_ALERT_S[0] + this.rnd() * (WAKE_ALERT_S[1] - WAKE_ALERT_S[0]);
        b.seenX = player.x; // he knows where the noise came from
        b.seenZ = player.z;
      }
    }
  }

  /** You, while the arena is on: kept down a while once downed, and in a challenge, lost hearts kept lost. */
  private stepYou(dt: number) {
    const { g } = this;
    if (this.youDownS > 0) {
      const k = g.knockdown;
      if (k.t > KNOCKDOWN.FALL_S) k.t = KNOCKDOWN.FALL_S; // lying flat, until the time is up
      this.youDownS -= dt;
      if (this.youDownS <= 0) this.getUp();
      return;
    }
    if (this.round !== ChallengeState.RUNNING) return;
    this.youTopHp = Math.min(this.youTopHp, Math.ceil(g.health.hp / HEART_HP) * HEART_HP);
    if (g.health.hp > this.youTopHp) {
      g.health.hp = this.youTopHp;
      g.drawHealth();
    }
  }

  /**
   * An ostkaka eaten mid-round (drops.ts): one lost heart back, and its health with it. False with no round running,
   * where an ostkaka heals as it does anywhere.
   */
  heartBack(): boolean {
    const { g } = this;
    if (this.round !== ChallengeState.RUNNING || this.youTopHp >= HP_MAX) return false; // no heart lost: it only heals
    this.youTopHp = Math.min(HP_MAX, this.youTopHp + HEART_HP);
    g.health.hp = Math.min(this.youTopHp, g.health.hp + HEART_HP);
    g.drawHealth();
    return true;
  }

  /** Whether what is spawned now is part of the round's course: before it is over, not after */
  private get isLayingOut() {
    return this.round === ChallengeState.READY || this.round === ChallengeState.RUNNING;
  }

  /** Whether a round waiting at the rack sets off: you stepped forward past the start, or hit one of them. */
  private get isRoundSetOff() {
    if (this.g.player.z > this.mid.z - START_BACK_M + START_LINE_M) return true;
    for (const b of this.bots) if (b.n.fighter!.hp < b.n.fighter!.hpMax) return true;
    return false;
  }

  /** Whether the bots shoot now: you on foot and standing, and no round over. */
  private get isOpenFire() {
    return (
      this.youDownS <= 0 &&
      this.holdFireS <= 0 &&
      !isDown(this.g.knockdown) &&
      !this.g.game.inCar &&
      (this.round === null || this.round === ChallengeState.RUNNING)
    );
  }

  /** Who of the bots ready to shoot does, once the squad's gap allows: the one who has waited longest. */
  private fireSquad() {
    if (this.squadGapS > 0) return;
    let next: Bot | null = null;
    for (const b of this.bots) if (b.readyS > 0 && (!next || b.readyS > next.readyS)) next = b;
    if (!next) return;
    next.readyS = 0;
    const f = next.n.fighter!;
    f.aimS = f.aimForS = lerp(BOT_AIM_S, next.aggression) * next.gun.aimK; // he fires once it runs out (aimBot)
    next.aimsRushed = next.isStrafing;
    const { n } = next;
    this.g.aimed({ x: n.x, y: this.g.groundAt(n.x, n.z) + MUZZLE_M, z: n.z });
    this.squadGapS = Math.max(BOT_SQUAD_GAP_S, f.aimS + (next.gun.burst - 1) * BOT_BURST_GAP_S + BOT_SQUAD_AFTER_S);
  }

  /** One pull of `b`'s trigger: its first shot now, the rest of its burst BOT_BURST_GAP_S apart (aimBot). */
  private fire(b: Bot) {
    b.readyS = 0;
    b.fireS = lerp(BOT_FIRE_S, b.aggression) * b.gun.fireK * (1 + (this.rnd() * 2 - 1) * BOT_FIRE_JITTER);
    b.burstLeft = b.gun.burst - 1;
    b.burstS = BOT_BURST_GAP_S;
    this.fireShot(b);
  }

  /** One shot of `b`'s gun at you, each of its pellets leading you by his accuracy's share, and spread by it. */
  private fireShot(b: Bot) {
    for (let i = 0; i < b.gun.pellets; i++) this.fireBall(b);
  }

  private fireBall(b: Bot) {
    const { g } = this,
      { n } = b,
      { shotMs, spreadRad } = b.gun,
      accuracy = b.accuracy ?? 0;
    const toX = g.player.x - n.x,
      toZ = g.player.z - n.z,
      flat = Math.hypot(toX, toZ) || 1,
      mx = n.x + (toX / flat) * BOT_MUZZLE_AHEAD_M,
      mz = n.z + (toZ / flat) * BOT_MUZZLE_AHEAD_M,
      my = g.groundAt(n.x, n.z) + MUZZLE_M,
      flyS = flat / shotMs,
      lead = lerp(BOT_LEAD, accuracy),
      tx = g.player.x + this.youVX * flyS * lead,
      tz = g.player.z + this.youVZ * flyS * lead,
      ty = this.yourChestY();
    aimAt(shotMs, mx, my, mz, tx, ty, tz, _aim);
    const spread = lerp(BOT_SPREAD_RAD, accuracy) * (b.aimsRushed ? BOT_STRAFE_SPREAD_K : 1),
      // a pellet somewhere in the gun's cone, its middle where he aims; one ball rolls nothing for it
      coneA = spreadRad > 0 ? this.rnd() * 2 * Math.PI : 0,
      coneR = spreadRad > 0 ? spreadRad * Math.sqrt(this.rnd()) : 0,
      yaw = _aim.yaw + this.gauss() * spread + Math.cos(coneA) * coneR,
      pitch = _aim.pitch + this.gauss() * spread + Math.sin(coneA) * coneR,
      across = Math.cos(pitch) * shotMs;
    _shot.x = mx;
    _shot.y = my;
    _shot.z = mz;
    _shot.vx = Math.sin(yaw) * across; // yaw 0 north (-z), as the weapons aim
    _shot.vy = Math.sin(pitch) * shotMs;
    _shot.vz = -Math.cos(yaw) * across;
    g.fireAtYou(_shot, this.rnd(), b.gun.hitHp);
  }

  // the height he aims and looks at: your chest, lower on a smaller body, as the shots' own of you is (youBody)
  private yourChestY() {
    const { player, bodySizeK } = this.g;
    return (
      this.g.groundAt(player.x, player.z) + player.y + (YOU_CHEST_M - (player.crouched ? CROUCH_DROP_M : 0)) * bodySizeK
    );
  }

  /** One roll of a standard bell curve, from the arena's own rolls (Box–Muller). */
  private gauss() {
    return Math.sqrt(-2 * Math.log(1 - this.rnd())) * Math.cos(2 * Math.PI * this.rnd());
  }

  /** Whether `b` sees you, how long, and whether he is ready to shoot, for fireSquad. */
  private aimBot(b: Bot, dt: number, isFree: boolean) {
    const { g } = this,
      { n } = b;
    if (b.accuracy === null) return;
    const f = b.n.fighter!;
    if (b.burstLeft > 0) {
      // the rest of his burst, each shot at where you are then: you down or gone, or he pushed off his spot, ends it
      if (!this.isOpenFire || !isFree) b.burstLeft = 0;
      else {
        b.burstS -= dt;
        if (b.burstS > 0) return;
        b.burstLeft--;
        b.burstS += BOT_BURST_GAP_S;
        this.fireShot(b);
      }
      return;
    }
    if (f.aimS > 0) {
      // you down, gone or the round over, or he pushed off his spot to walk back to it: he lowers his gun
      f.aimS = this.isOpenFire && isFree ? Math.max(0, f.aimS - dt) : 0;
      if (f.aimS === 0 && this.isOpenFire && isFree) this.fire(b); // where you are now: behind cover, it meets the cover
      return;
    }
    b.fireS -= dt;
    const px = g.player.x,
      pz = g.player.z,
      eyeY = g.groundAt(n.x, n.z) + BOT_EYE_M,
      chestY = this.yourChestY(), // crouched behind a bale, out of sight
      sees =
        Math.hypot(px - n.x, pz - n.z) < b.sightM &&
        !this.obstacles.blocksLine(n.x, eyeY, n.z, px, chestY, pz) &&
        !this.fixtures.blocksLine(n.x, eyeY, n.z, px, chestY, pz);
    b.sees = sees;
    if (sees) {
      if (b.seeS === 0) b.reactS = lerp(BOT_REACT_S, b.aggression) + this.rnd() * BOT_REACT_JITTER_S;
      b.seeS += dt;
      b.lostS = 0;
      b.seenX = px;
      b.seenZ = pz;
    } else {
      b.lostS += dt;
      if (b.lostS > lerp(BOT_FORGET_S, b.aggression)) b.seeS = 0;
    }
    const turn = Math.atan2(px - n.x, -(pz - n.z)) - n.h,
      isFacing = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < BOT_FACING_RAD,
      isReady = isFree && sees && isFacing && b.seeS >= b.reactS && b.fireS <= 0 && this.isOpenFire;
    b.readyS = isReady ? b.readyS + dt : 0;
  }

  private stepBot(b: Bot, dt: number) {
    const { n } = b,
      f = n.fighter!;
    const moved = Math.hypot(n.x - b.lastX, n.z - b.lastZ);
    b.lastX = n.x;
    b.lastZ = n.z;
    const out = f.outS > 0;
    if (out && !b.wasOut) this.g.toast(UTSLAGEN_LINE, LINE_S);
    b.wasOut = out;
    if (n.down || out || f.flinchS > 0) {
      b.path.length = 0; // knocked somewhere new: a fresh way back once he is up
      b.readyS = 0;
      b.isStrafing = false;
      f.aimS = 0; // a hit that floors or staggers him spoils his aim, and the rest of his burst
      b.burstLeft = 0;
      if (b.accuracy !== null) b.fireS = Math.max(b.fireS, b.reactS / 2); // a hit puts him off his aim a while
      return; // lying, or still stumbling from the last hit
    }
    if (moved > 1e-3 && moved < 1)
      n.phase += moved * 2.1; // the legs swing as a walker's (pedestrians.ts), as far as he went
    else n.phase *= 0.8;
    if (b.isAsleep) return; // standing there till his section wakes: nothing seen, nothing aimed
    if (b.alertS > 0) {
      // just woken: he turns to you and brings his gun up, and goes no further yet
      b.alertS -= dt;
      b.readyS = 0;
      this.face(b, Math.atan2(this.g.player.x - n.x, -(this.g.player.z - n.z)), dt);
      return;
    }
    if (b.role === BotRole.RUSHER) return this.rush(b, dt);
    const spotX = b.homeX + b.off,
      back = Math.hypot(spotX - n.x, b.homeZ - n.z);
    const wasReturning = b.isReturning;
    b.isReturning = back > (b.isReturning ? DUMMY_HOME_M : DUMMY_BACK_M);
    if (b.isReturning && !wasReturning) b.path.length = 0; // off his spot again: a way from where he is now
    let want = Math.atan2(this.g.player.x - n.x, -(this.g.player.z - n.z)); // facing you
    b.isStrafing = !b.isReturning && b.mobility > 0 && f.aimS <= 0 && b.burstLeft === 0;
    this.aimBot(b, dt, !b.isReturning); // he shoots from his spot, not walking back to it
    if (b.isReturning) want = this.walkBack(b, spotX, b.homeZ, dt) ?? want;
    else if (Math.abs(n.x - b.homeX - b.off) > STRAFE_SLIP_M) {
      // held off his line (you in his way): he strafes on from where he stands, back the other way, or, pushed past his
      // lane's end, walks back onto it
      b.off = Math.max(-b.laneW * b.mobility, Math.min(b.laneE * b.mobility, n.x - b.homeX));
      if (Math.abs(n.x - b.homeX - b.off) > STRAFE_SLIP_M) {
        b.isReturning = true;
        b.path.length = 0;
      } else b.dir = -b.dir;
    } else if (f.aimS <= 0 && b.burstLeft === 0) this.strafe(b, dt); // aiming or firing, he stands
    this.face(b, want, dt);
  }

  /** Turns him towards `want` (rad), as fast as DUMMY_TURN_K lets him. */
  private face(b: Bot, want: number, dt: number) {
    b.n.h = wrap(b.n.h + wrap(want - b.n.h) * Math.min(1, dt * DUMMY_TURN_K));
  }

  /**
   * A rusher's step: he stands to shoot while he sees you inside RUSH_STOP_M, and runs at you again once you are past
   * RUSH_RECHASE_M or have been out of his sight a while, never in the middle of his aim or his burst. Running, he makes
   * for a spot RUSH_STOP_M short of you on his own side of you while he sees you, and for where he saw you last when he
   * doesn't, round the obstacles; he stands where he got to when there is nowhere newer to go.
   */
  private rush(b: Bot, dt: number) {
    const { n } = b,
      f = n.fighter!,
      { player } = this.g;
    const d = Math.hypot(player.x - n.x, player.z - n.z),
      isShooting = f.aimS > 0 || b.burstLeft > 0;
    if (b.isCharging) {
      if (b.sees && d < RUSH_STOP_M) {
        b.isCharging = false;
        b.path.length = 0;
      }
    } else if (!isShooting && (d > RUSH_RECHASE_M || b.lostS > RUSH_LOST_S)) b.isCharging = true;
    let want = Math.atan2(player.x - n.x, -(player.z - n.z)); // facing you
    this.aimBot(b, dt, !b.isCharging); // he shoots standing, not running
    if (b.isCharging) {
      let gx = b.seenX,
        gz = b.seenZ;
      if (b.sees) {
        // a spot short of you on his side, turned off the straight line by his own side, so two don't make for one
        const away = Math.atan2(n.x - gx, n.z - gz) + b.side * RUSH_BEARING_RAD,
          stopM = RUSH_STOP_M * RUSH_STOP_SHARE;
        gx += Math.sin(away) * stopM;
        gz += Math.cos(away) * stopM;
        if (this.nav.snapFree(gx, gz, _snap)) {
          gx = _snap.x;
          gz = _snap.z;
        }
      }
      const way = this.walkBack(b, gx, gz, dt, RUSH_WALK);
      if (way !== null) want = way;
      // at the end of his way with you in sight and near, as when you stepped back while he came: he stands and shoots
      else if (b.sees && d <= RUSH_RECHASE_M) {
        b.isCharging = false;
        b.path.length = 0;
      }
    }
    this.face(b, want, dt);
  }

  /** Strafes him along his lane, turning back at its ends and at random. */
  private strafe(b: Bot, dt: number) {
    const speed = STRAFE_MS * b.mobility;
    if (speed <= 0) return;
    const west = -b.laneW * b.mobility,
      east = b.laneE * b.mobility,
      was = b.off;
    b.turnS -= dt;
    b.off += b.dir * speed * dt;
    if (b.off >= east || b.off <= west) {
      b.off = Math.max(west, Math.min(east, b.off));
      b.dir = b.off >= east ? -1 : 1;
      b.turnS = this.turnAfter();
    } else if (b.turnS <= 0) {
      b.dir = -b.dir;
      b.turnS = this.turnAfter();
    }
    b.n.x += b.off - was; // by the step, not to the spot: the crowd's push off you and each other stays
  }

  /**
   * Walks him a step along his path back to (gx, gz), planning it first when there is none, the obstacles or his spot
   * have changed since, or he is stuck. Returns the way he faces, or null while he waits for a path.
   */
  private walkBack(
    b: Bot,
    gx: number,
    gz: number,
    dt: number,
    o: Readonly<{ tolM: number; speedMs: number; isChase: boolean }> | null = null,
  ): number | null {
    const { n } = b,
      { player } = this.g;
    // you stand on it: no way there to plan. A rusher makes for you, to come round what hides you
    if (!o?.isChase && Math.hypot(player.x - gx, player.z - gz) < SPOT_TAKEN_M) return null;
    if (b.holdS > 0) {
      b.holdS -= dt;
      return null;
    }
    const isStale =
      !b.path.length ||
      b.pathVersion !== this.navVersion ||
      Math.hypot(gx - b.goalX, gz - b.goalZ) > (o?.tolM ?? DUMMY_HOME_M);
    if (isStale || b.stuckS > STUCK_S) {
      if (this.searches >= SEARCHES_PER_STEP) return null; // a step later
      this.searches++;
      b.stuckS = 0;
      b.checkX = n.x;
      b.checkZ = n.z;
      if (!this.nav.findPath(n.x, n.z, gx, gz, b.path)) {
        b.holdS = NO_WAY_HOLD_S;
        return null;
      }
      b.pathI = 0;
      b.pathVersion = this.navVersion;
      b.goalX = gx;
      b.goalZ = gz;
    }
    let tx = b.path[b.pathI],
      tz = b.path[b.pathI + 1],
      d = Math.hypot(tx - n.x, tz - n.z);
    while (d < WAYPOINT_ARRIVE_M && b.pathI + 2 < b.path.length) {
      b.pathI += 2;
      tx = b.path[b.pathI];
      tz = b.path[b.pathI + 1];
      d = Math.hypot(tx - n.x, tz - n.z);
    }
    if (d < 1e-6) return null;
    const facing = Math.atan2(tx - n.x, -(tz - n.z)),
      step = Math.min(d, (o?.speedMs ?? Math.max(DUMMY_WALK_MS, STRAFE_MS * b.mobility)) * dt);
    n.x += ((tx - n.x) / d) * step;
    n.z += ((tz - n.z) / d) * step;
    // near you, the crowd's push off you holds him where he is: not stuck, and no way planned anew for it
    if (!o?.isChase || Math.hypot(player.x - n.x, player.z - n.z) > RUSH_RECHASE_M) b.stuckS += dt;
    if (Math.hypot(n.x - b.checkX, n.z - b.checkZ) > STUCK_PROGRESS_M) {
      b.stuckS = 0;
      b.checkX = n.x;
      b.checkZ = n.z;
    }
    return facing;
  }
}

/** A setup's level sliders as the squad's aim, rate and health factors: 1 for a slider it doesn't hold. */
function levelFactors(values: SetupValues): [aim: number, rate: number, health: number] {
  const level = values[SetupField.LEVEL],
    f = typeof level === 'object' && !Array.isArray(level) ? (level as Readonly<Record<string, number>>) : {};
  return [f[LevelSlider.AIM] ?? 1, f[LevelSlider.RATE] ?? 1, f[LevelSlider.HEALTH] ?? 1];
}
