// The arena: a battle simulator on the open ground east of the shooting range, the village switched off around it. While
// it is on, no traffic drives, nobody walks the streets and the police leave you be; the houses and the parked cars stay.
// `spawn halmgubbe` fills it: Halmgubben, the gun club's training dummy, a straw man in an old overall who takes your
// shots as health (sim/fighter.ts), goes utslagen at none, and gets up whole again, then walks back to his spot and
// turns to face you. Each one spawned has his own mobility (standing still, or strafing his lane) and health, so a macro
// of spawns is a scenario, at its own difficulty: the `arena` mode and its gateway run one. `arena off`, the gateway
// again or walking off the grounds end it, and the village comes back. Enemies that shoot back and fight, obstacles and
// waves come later, as kinds of their own on the same fighter.
// Plain data and rules, no three.js or DOM: render/fighter-marks.ts draws the health bar and the birds.

import { wrap } from '#world/math';
import { makeRnd } from '#world/random';
import type { Look } from './appearance-colours';
import { type Car, CarMode } from './cars';
import { choice, command, int, num, optional } from './command-args';
import { type Commands, refuse } from './commands';
import type { Crowd, Npc } from './pedestrians';
import { FIGHTER, newFighter, Team } from './sim/fighter';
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
/** what `spawn` can put on the grounds: Halmgubben for now; the enemies that shoot back and fight come as kinds of their own */
const SpawnKind = { HALMGUBBE: 'halmgubbe' } as const;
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
  player: { readonly x: number; readonly z: number };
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

/** One Halmgubbe on the grounds: his body in the crowd, how much he moves, and where and how he strafes. */
interface Bot {
  n: Npc;
  /** how much he moves: 0 stands still, 1 strafes the whole lane at a jog (STRAFE_HALF_M, STRAFE_MS) */
  mobility: number;
  /** his spot, which he strafes across (world, m) */
  homeX: number;
  homeZ: number;
  /** how far east of his spot he strafes to now (m), and which way he goes: 1 east, -1 west */
  off: number;
  dir: number;
  /** until he turns back (s) */
  turnS: number;
  /** walking back to where he should be, after a hit knocked him off it */
  isReturning: boolean;
  wasOut: boolean;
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

/** The arena, and the Halmgubbar spawned on it while it is on. */
export class Arena {
  private readonly g: ArenaDeps;
  private isOn = false;
  private readonly bots: Bot[] = [];
  private readonly rnd = makeRnd(ARENA_SEED);
  /** the traffic the arena took out, to drive back in when it ends */
  private trafficTaken = 0;

  constructor(g: ArenaDeps) {
    this.g = g;
    g.commands.register('arena', {
      help: 'the arena east of the range: the village switched off, for spawn to fill',
      details:
        'Puts you on foot on the grounds with the pickadoll lent. No traffic, people or police while it is on; ' +
        'arena off, or walking off its grounds, brings the village back. spawn halmgubbe puts the targets on it.',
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
      command({
        help: 'puts a target on the arena grounds, with how much he moves and how much he takes',
        details:
          'Only in the arena. mobility is from 0, standing still, to 1, strafing at a jog and turning back at random; ' +
          `health is how much he takes before he goes utslagen (${FIGHTER.DUMMY_HP} when left out). Up to ${MAX_BOTS} at once, in rows of four.`,
        examples: ['spawn halmgubbe', 'spawn halmgubbe 0.5', 'spawn halmgubbe 1 200'],
        args: [
          choice('kind', Object.values(SpawnKind)),
          optional(num('mobility', { min: 0, max: 1 })),
          optional(int('health', { min: 1, max: MAX_HP })),
        ],
        run: ({ mobility, health }) => {
          if (!this.isOn) return refuse(ARENA_REFUSAL.NOT_ON, 'Go into the arena first: arena.');
          if (this.bots.length >= MAX_BOTS) return refuse(ARENA_REFUSAL.FULL, `The arena holds ${MAX_BOTS} at most.`);
          this.spawn(mobility ?? 0, health ?? FIGHTER.DUMMY_HP);
          return `Halmgubbe ${this.bots.length} on the grounds.`;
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
  private spawn(mobility: number, hp: number) {
    const count = this.bots.length + 1,
      home = homeOf(count - 1, count);
    this.bots.push({
      n: this.g.crowd.addFighter(home.x, home.z, DUMMY_H, DUMMY_LOOK, newFighter(Team.TARGETS, hp)),
      mobility,
      homeX: home.x,
      homeZ: home.z,
      off: 0,
      dir: count % 2 ? 1 : -1, // neighbours set off opposite ways
      turnS: this.turnAfter(),
      isReturning: false,
      wasOut: false,
    });
    this.bots.forEach((b, i) => {
      const at = homeOf(i, count);
      b.homeX = at.x;
      b.homeZ = at.z;
    });
  }

  private turnAfter() {
    return STRAFE_TURN_MIN_S + this.rnd() * (STRAFE_TURN_MAX_S - STRAFE_TURN_MIN_S);
  }

  private end() {
    const { g } = this;
    if (!this.isOn) return;
    this.isOn = false;
    while (this.bots.length) this.g.crowd.removeFighter(this.bots.pop()!.n);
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
    for (const b of this.bots) this.stepBot(b, dt);
  }

  private stepBot(b: Bot, dt: number) {
    const { n } = b,
      f = n.fighter!;
    const out = f.outS > 0;
    if (out && !b.wasOut) this.g.toast(UTSLAGEN_LINE, LINE_S);
    b.wasOut = out;
    if (n.down || out || f.flinchS > 0) return; // lying, or still stumbling from the last hit
    const half = STRAFE_HALF_M * b.mobility,
      speed = STRAFE_MS * b.mobility;
    const bx = b.homeX + b.off - n.x,
      bz = b.homeZ - n.z,
      back = Math.hypot(bx, bz);
    b.isReturning = back > (b.isReturning ? DUMMY_HOME_M : DUMMY_BACK_M);
    let want = Math.atan2(this.g.player.x - n.x, -(this.g.player.z - n.z)); // facing you
    if (b.isReturning) {
      const walk = Math.max(DUMMY_WALK_MS, speed) * dt,
        s = Math.min(back, walk) / back;
      n.x += bx * s;
      n.z += bz * s;
      n.phase += walk * 2.1; // the legs swing as a walker's (pedestrians.ts)
      want = Math.atan2(bx, -bz);
    } else if (speed > 0) {
      b.turnS -= dt;
      const was = b.off;
      b.off += b.dir * speed * dt;
      if (Math.abs(b.off) >= half) {
        b.off = Math.sign(b.off) * half;
        b.dir = -Math.sign(b.off);
        b.turnS = this.turnAfter();
      } else if (b.turnS <= 0) {
        b.dir = -b.dir;
        b.turnS = this.turnAfter();
      }
      n.x += b.off - was; // by the step, not to the spot: the crowd's push off you and each other stays
      n.phase += Math.abs(b.off - was) * 2.1;
    } else n.phase *= 0.8;
    n.h = wrap(n.h + wrap(want - n.h) * Math.min(1, dt * DUMMY_TURN_K));
  }
}
