// The arena: a battle simulator on the open ground east of the shooting range, the village switched off around it. While
// it is on, no traffic drives, nobody walks the streets and the police leave you be; the houses and the parked cars stay.
// `spawn halmgubbe` fills it: Halmgubben, the gun club's training dummy, a straw man in an old overall who takes your
// shots as health (sim/fighter.ts), goes utslagen at none, and gets up whole again, then walks back to his spot and
// turns to face you. Each one spawned has his own mobility (standing still, or strafing his lane) and health, so a macro
// of spawns is a scenario, at its own difficulty: the `arena` mode and its gateway run one. `arena off`, the gateway
// again or walking off the grounds end it, and the village comes back. Enemies that shoot back and fight, obstacles and
// waves come later, as kinds of their own on the same fighter. `spawn bale` and `spawn wall` put obstacles on the grounds
// (sim/obstacles.ts), which stop you, them and the shots, and which they walk round on paths from a grid over the
// grounds (sim/nav-grid.ts): a macro lays out a course as it spawns the targets.
// Plain data and rules, no three.js or DOM: render/fighter-marks.ts draws the health bar and the birds.

import { wrap } from '#world/math';
import { makeRnd } from '#world/random';
import type { Look } from './appearance-colours';
import { type Car, CarMode } from './cars';
import { command, group, int, num, optional } from './command-args';
import { type Command, type Commands, refuse } from './commands';
import type { Crowd, Npc } from './pedestrians';
import { FIGHTER, newFighter, Team } from './sim/fighter';
import { NavGrid } from './sim/nav-grid';
import { type Obstacle, ObstacleKind, Obstacles } from './sim/obstacles';
import { WeaponId } from './sim/shots';
import type { GameState } from './state';

/**
 * the arena's middle, where Halmgubben stands (world, m): open ground east of the range's earth bank, out of its line of
 * fire, with no house within 90 m. Its own spot, not one of the range's, so moving the range (#545) leaves it where it is
 */
export const ARENA = { x: 620, z: 50 };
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
/** the word that ends the arena: `arena off` */
const ARENA_OFF = 'off';

/** Why `arena` didn't switch it on. */
const ARENA_REFUSAL = {
  NOT_STARTED: 'not-started',
  WANTED: 'wanted',
  IN_ROOM: 'in-room',
  NOT_ON: 'not-on',
  FULL: 'full',
  OFF_GROUNDS: 'off-grounds',
  HALF_A_PLACE: 'half-a-place',
} as const;

/** what the gun club says as it lends you the pickadoll for Halmgubben, and when he goes down */
const START_LINE = "Halmgubben tål en hel dä. Ge'n bara, han ställer sej opp igen.";
const UTSLAGEN_LINE = 'Halmgubben ä utslagen!';
const END_LINE = 'The village is back: traffic, people and the police.';
/** how long those lines stay in the toast (s) */
const LINE_S = 3;

/** What the arena reads from the rest of the game. The getters are read when used. */
export interface ArenaDeps {
  commands: Pick<Commands, 'register'>;
  crowd: Pick<Crowd, 'addFighter' | 'removeFighter'>;
  /** where you stand, and which way you face: an obstacle spawned with no place goes ahead of you */
  player: { readonly x: number; readonly z: number; readonly h: number };
  groundAt(x: number, z: number): number;
  /** the physics world once it has loaded, which the shots cast in: each obstacle gets a box in it */
  readonly physics: {
    addBlock(b: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }): number;
    removeBlock(handle: number): void;
  } | null;
  game: Pick<GameState, 'started' | 'titleCardT'>;
  /** every car in the village, to take the traffic out of */
  cars: readonly Car[];
  removeCar(c: Car): void;
  /** a car into the traffic, out of sight of the player */
  spawnTraffic(): void;
  wanted: { readonly stars: number; clear(): void };
  /** puts you at (x, z) on foot, facing h: out of any car first */
  standAt(x: number, z: number, h: number): void;
  /**
   * the range's weapons: the arena lends the pickadoll as practice does, and takes it back. One loan for both: lending ends
   * the range's practice first, and taking it back leaves a weapon practice has lent since
   */
  weapons: { borrow(weapon: string): boolean; putBack(): void };
  toast(msg: string, secs?: number): void;
  /** ?lab=multiplayer: emptying the village for one player would leave the others' out of step */
  readonly inRoom: boolean;
  /** the arena is over, however it ended: its gateway's mode ends with it */
  ended(): void;
}

/** One Halmgubbe on the grounds: his body in the crowd, how much he moves, where and how he strafes, and his way back. */
interface Bot {
  n: Npc;
  /** how much he moves: 0 stands still, 1 strafes the whole lane at a jog (STRAFE_HALF_M, STRAFE_MS) */
  mobility: number;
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
}

/** Where the i-th of `count` Halmgubbar stands: rows of four, across from you, each row further back. */
function homeOf(i: number, count: number): { x: number; z: number } {
  const row = Math.floor(i / BOTS_PER_ROW),
    inRow = Math.min(BOTS_PER_ROW, count - row * BOTS_PER_ROW);
  return {
    x: ARENA.x + ((i % BOTS_PER_ROW) - (inRow - 1) / 2) * BOT_SPACING_M,
    z: ARENA.z + row * ROW_BACK_M,
  };
}

const _snap = { x: 0, z: 0 };

/** The arena, and the Halmgubbar and obstacles spawned on it while it is on. */
export class Arena {
  /** the obstacles on the grounds: BuildingIndex asks them as a barrier (main.ts), so they stop everything that collides */
  readonly obstacles = new Obstacles();
  private readonly g: ArenaDeps;
  private isOn = false;
  private readonly bots: Bot[] = [];
  private readonly rnd = makeRnd(ARENA_SEED);
  /** the paths' grid, made the first time the arena is on: its arrays are a few MB, which a game with no arena never needs */
  private navGrid: NavGrid | null = null;
  /** the obstacles' version the grid was built from */
  private navVersion = -1;
  /** each obstacle's box in the physics world, by its handle */
  private readonly blockByObstacle = new Map<Obstacle, number>();
  /** the paths planned this step (SEARCHES_PER_STEP) */
  private searches = 0;
  /** the traffic the arena took out, to drive back in when it ends */
  private trafficTaken = 0;

  constructor(g: ArenaDeps) {
    this.g = g;
    g.commands.register('arena', {
      help: 'the arena east of the range: the village switched off, for spawn to fill',
      details:
        'Puts you on foot on the grounds with the pickadoll lent. No traffic, people or police while it is on; ' +
        'arena off, or walking off its grounds, brings the village back. spawn puts targets and obstacles on it.',
      examples: ['arena', 'arena off'],
      run: words => {
        if (words[0]?.toLowerCase() === ARENA_OFF) {
          if (!this.isOn) return refuse(ARENA_REFUSAL.NOT_ON, 'The arena is not on.');
          this.end();
          return END_LINE;
        }
        if (!g.game.started) return refuse(ARENA_REFUSAL.NOT_STARTED, 'Press Start first.');
        if (g.inRoom) return refuse(ARENA_REFUSAL.IN_ROOM, 'The arena is for one player, not in a room.');
        if (g.wanted.stars > 0 && !this.isOn) return refuse(ARENA_REFUSAL.WANTED, 'Lose the police first.');
        this.start();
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
            help: 'a Halmgubbe in the rows, with how much he moves and how much he takes',
            details:
              'mobility is from 0, standing still, to 1, strafing at a jog and turning back at random; health is how ' +
              `much he takes before he goes utslagen (${FIGHTER.DUMMY_HP} when left out). Up to ${MAX_BOTS} at once, in rows of four.`,
            examples: ['spawn halmgubbe', 'spawn halmgubbe 0.5', 'spawn halmgubbe 1 200'],
            args: [optional(num('mobility', { min: 0, max: 1 })), optional(int('health', { min: 1, max: MAX_HP }))],
            run: ({ mobility, health }) => {
              if (!this.isOn) return refuse(ARENA_REFUSAL.NOT_ON, 'Go into the arena first: arena.');
              if (this.bots.length >= MAX_BOTS)
                return refuse(ARENA_REFUSAL.FULL, `The arena holds ${MAX_BOTS} at most.`);
              this.spawnBot(mobility ?? 0, health ?? FIGHTER.DUMMY_HP);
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

  /** how many Halmgubbar are on the grounds */
  get botCount() {
    return this.bots.length;
  }

  /** the obstacle whose box in the physics world has this handle: what a shot hit, for its splat to stick to */
  obstacleOfBlock(handle: number): Obstacle | null {
    for (const [o, h] of this.blockByObstacle) if (h === handle) return o;
    return null;
  }

  private get nav() {
    this.navGrid ??= new NavGrid(
      { x0: ARENA.x - NAV_HALF_M, z0: ARENA.z - NAV_HALF_M, x1: ARENA.x + NAV_HALF_M, z1: ARENA.z + NAV_HALF_M },
      NAV_CELL_M,
      NAV_CLEAR_M,
    );
    return this.navGrid;
  }

  private obstacleCommand(kind: ObstacleKind, help: string): Command {
    const edge = ARENA_GROUNDS_M - OBSTACLE_EDGE_M;
    return command({
      help,
      details:
        "east and south are metres from the arena's middle, where the first Halmgubbe stands, and turn is degrees: 0 " +
        `runs east to west, across your line of fire from the start. Left out, it stands ${OBSTACLE_AHEAD_M} m ahead of you, ` +
        `across your view. Up to ${MAX_OBSTACLES} at once.`,
      examples: [`spawn ${kind}`, `spawn ${kind} 0 -4`, `spawn ${kind} -6 4 90`],
      args: [
        optional(num('east', { min: -edge, max: edge })),
        optional(num('south', { min: -edge, max: edge })),
        optional(num('turn', { min: -360, max: 360 })),
      ],
      run: ({ east, south, turn }) => {
        const { g } = this;
        if (!this.isOn) return refuse(ARENA_REFUSAL.NOT_ON, 'Go into the arena first: arena.');
        if (this.obstacles.items.length >= MAX_OBSTACLES)
          return refuse(ARENA_REFUSAL.FULL, `The arena holds ${MAX_OBSTACLES} obstacles at most.`);
        if ((east === undefined) !== (south === undefined))
          return refuse(ARENA_REFUSAL.HALF_A_PLACE, 'Give both east and south, or neither.');
        const ahead = east === undefined || south === undefined,
          x = ahead ? g.player.x + Math.sin(g.player.h) * OBSTACLE_AHEAD_M : ARENA.x + east,
          z = ahead ? g.player.z - Math.cos(g.player.h) * OBSTACLE_AHEAD_M : ARENA.z + south,
          yaw = ahead ? g.player.h : ((turn ?? 0) * Math.PI) / 180; // facing h, the long side runs along (cos h, sin h)
        if (Math.hypot(x - ARENA.x, z - ARENA.z) > edge)
          return refuse(ARENA_REFUSAL.OFF_GROUNDS, 'Too near the edge of the grounds.');
        this.obstacles.add(kind, x, z, yaw);
        this.syncBlocks();
        return `A ${kind} on the grounds.`;
      },
    });
  }

  private start() {
    const { g } = this;
    g.standAt(ARENA.x, ARENA.z - START_BACK_M, Math.PI); // facing south, at the grounds
    if (this.isOn) return; // on already: only put back in front of them
    this.isOn = true;
    g.wanted.clear();
    for (let i = g.cars.length - 1; i >= 0; i--) {
      const c = g.cars[i];
      if (c.mode !== CarMode.AI) continue;
      g.removeCar(c);
      this.trafficTaken++;
    }
    g.weapons.borrow(WeaponId.PICKADOLL);
    g.toast(START_LINE, LINE_S);
  }

  /** One more Halmgubbe on the grounds: those there already walk to their new spots in the rows. */
  private spawnBot(mobility: number, hp: number) {
    const count = this.bots.length + 1,
      home = homeOf(count - 1, count);
    this.bots.push({
      n: this.g.crowd.addFighter(home.x, home.z, DUMMY_H, DUMMY_LOOK, newFighter(Team.TARGETS, hp)),
      mobility,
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
    });
    this.placeBots();
  }

  /** Gives each Halmgubbe his spot in the rows, off any obstacle, and his lane, short of one. */
  private placeBots() {
    const count = this.bots.length;
    this.bots.forEach((b, i) => {
      const at = homeOf(i, count),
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
    const { physics } = this.g;
    if (!physics) return;
    for (const o of this.obstacles.items)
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

  private end() {
    const { g } = this;
    if (!this.isOn) return;
    this.isOn = false;
    while (this.bots.length) this.g.crowd.removeFighter(this.bots.pop()!.n);
    const { physics } = g;
    if (physics) for (const handle of this.blockByObstacle.values()) physics.removeBlock(handle);
    this.blockByObstacle.clear();
    this.obstacles.clear(); // or they would stand in the village, unseen, still in the way
    for (; this.trafficTaken > 0; this.trafficTaken--) g.spawnTraffic();
    g.weapons.putBack();
    g.ended();
  }

  /** One step of the rules: the police kept off, the arena ended off its grounds, and each Halmgubbe on his feet moved. */
  step(dt: number) {
    const { g } = this;
    if (!this.isOn) return;
    if (Math.hypot(g.player.x - ARENA.x, g.player.z - ARENA.z) > ARENA_GROUNDS_M) {
      this.end();
      if (g.game.titleCardT <= 0) g.toast(END_LINE, LINE_S); // not over Gripen! or Däckad!, which took you away
      return;
    }
    if (g.wanted.stars > 0) g.wanted.clear(); // nothing here is a crime: the police leave the arena be
    if (this.navVersion !== this.obstacles.version) {
      this.nav.rebuild(this.obstacles.items);
      this.navVersion = this.obstacles.version;
      this.placeBots();
    }
    this.syncBlocks(); // the physics world can load after the obstacles were spawned
    this.searches = 0;
    for (const b of this.bots) this.stepBot(b, dt);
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
      return; // lying, or still stumbling from the last hit
    }
    if (moved > 1e-3 && moved < 1)
      n.phase += moved * 2.1; // the legs swing as a walker's (pedestrians.ts), as far as he went
    else n.phase *= 0.8;
    const spotX = b.homeX + b.off,
      back = Math.hypot(spotX - n.x, b.homeZ - n.z);
    const wasReturning = b.isReturning;
    b.isReturning = back > (b.isReturning ? DUMMY_HOME_M : DUMMY_BACK_M);
    if (b.isReturning && !wasReturning) b.path.length = 0; // off his spot again: a way from where he is now
    let want = Math.atan2(this.g.player.x - n.x, -(this.g.player.z - n.z)); // facing you
    if (b.isReturning) want = this.walkBack(b, spotX, b.homeZ, dt) ?? want;
    else if (Math.abs(n.x - b.homeX - b.off) > STRAFE_SLIP_M) {
      // held off his line (you in his way): he strafes on from where he stands, back the other way, or, pushed past his
      // lane's end, walks back onto it
      b.off = Math.max(-b.laneW * b.mobility, Math.min(b.laneE * b.mobility, n.x - b.homeX));
      if (Math.abs(n.x - b.homeX - b.off) > STRAFE_SLIP_M) {
        b.isReturning = true;
        b.path.length = 0;
      } else b.dir = -b.dir;
    } else this.strafe(b, dt);
    n.h = wrap(n.h + wrap(want - n.h) * Math.min(1, dt * DUMMY_TURN_K));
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
  private walkBack(b: Bot, gx: number, gz: number, dt: number): number | null {
    const { n } = b,
      { player } = this.g;
    if (Math.hypot(player.x - gx, player.z - gz) < SPOT_TAKEN_M) return null; // you stand on it: no way there to plan
    if (b.holdS > 0) {
      b.holdS -= dt;
      return null;
    }
    const isStale =
      !b.path.length || b.pathVersion !== this.navVersion || Math.hypot(gx - b.goalX, gz - b.goalZ) > DUMMY_HOME_M;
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
      step = Math.min(d, Math.max(DUMMY_WALK_MS, STRAFE_MS * b.mobility) * dt);
    n.x += ((tx - n.x) / d) * step;
    n.z += ((tz - n.z) / d) * step;
    b.stuckS += dt;
    if (Math.hypot(n.x - b.checkX, n.z - b.checkZ) > STUCK_PROGRESS_M) {
      b.stuckS = 0;
      b.checkX = n.x;
      b.checkZ = n.z;
    }
    return facing;
  }
}
