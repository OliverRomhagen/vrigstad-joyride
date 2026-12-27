// The arena: a battle simulator on the open ground east of the shooting range, the village switched off around it. While
// it is on, no traffic drives, nobody walks the streets and the police leave you be; the houses and the parked cars stay.
// Its first fighter is Halmgubben, the gun club's training dummy: a straw man in an old overall who takes your shots as
// health (sim/fighter.ts), goes utslagen at none, and gets up whole again, then walks back to his spot and turns to face
// you. The `arena` mode and its gateway run `arena`; `arena off`, the gateway again or walking off the grounds end it,
// and the village comes back. Enemies that move and shoot back, obstacles and waves come later, on the same fighter.
// Plain data and rules, no three.js or DOM: render/fighter-marks.ts draws the health bar and the birds.

import { wrap } from '#world/math';
import type { Look } from './appearance-colours';
import { type Car, CarMode } from './cars';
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
const START_BACK_M = 12;
/** walking further than this from the arena's middle ends it, and the village comes back (m) */
const ARENA_GROUNDS_M = 45;
/** Halmgubben faces north, towards where you start */
const DUMMY_H = 0;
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
/** the word that ends the arena: `arena off` */
const ARENA_OFF = 'off';

/** Why `arena` didn't switch it on. */
const ARENA_REFUSAL = {
  NOT_STARTED: 'not-started',
  WANTED: 'wanted',
  IN_ROOM: 'in-room',
  NOT_ON: 'not-on',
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

/** The arena, and Halmgubben while it is on. */
export class Arena {
  private readonly g: ArenaDeps;
  private dummy: Npc | null = null;
  /** the traffic the arena took out, to drive back in when it ends */
  private trafficTaken = 0;
  private wasOut = false;
  /** Halmgubben is walking back to his spot */
  private isReturning = false;

  constructor(g: ArenaDeps) {
    this.g = g;
    g.commands.register('arena', {
      help: 'the arena east of the range: the village switched off, and Halmgubben to shoot',
      details:
        'Puts you on foot in front of Halmgubben with the pickadoll lent. No traffic, people or police while it is on; ' +
        'arena off, or walking off its grounds, brings the village back.',
      examples: ['arena', 'arena off'],
      run: words => {
        if (words[0]?.toLowerCase() === ARENA_OFF) {
          if (!this.dummy) return refuse(ARENA_REFUSAL.NOT_ON, 'The arena is not on.');
          this.end();
          return END_LINE;
        }
        if (!g.game.started) return refuse(ARENA_REFUSAL.NOT_STARTED, 'Press Start first.');
        if (g.inRoom) return refuse(ARENA_REFUSAL.IN_ROOM, 'The arena is for one player, not in a room.');
        if (g.wanted.stars > 0 && !this.dummy) return refuse(ARENA_REFUSAL.WANTED, 'Lose the police first.');
        this.start();
        return 'In the arena: shoot Halmgubben.';
      },
    });
  }

  /** whether the arena is on: the crowd is emptied and the traffic out while it is */
  get on() {
    return !!this.dummy;
  }

  /** Halmgubben, while the arena is on: for the health bar and the birds, and the test hook */
  get fighter() {
    return this.dummy?.fighter ?? null;
  }

  private start() {
    const { g } = this;
    g.standAt(ARENA.x, ARENA.z - START_BACK_M, Math.PI); // facing south, at him
    if (this.dummy) return; // on already: only put back in front of him
    g.wanted.clear();
    for (let i = g.cars.length - 1; i >= 0; i--) {
      const c = g.cars[i];
      if (c.mode !== CarMode.AI) continue;
      g.removeCar(c);
      this.trafficTaken++;
    }
    this.dummy = this.g.crowd.addFighter(
      ARENA.x,
      ARENA.z,
      DUMMY_H,
      DUMMY_LOOK,
      newFighter(Team.TARGETS, FIGHTER.DUMMY_HP),
    );
    this.wasOut = false;
    this.isReturning = false;
    g.weapons.borrow(WeaponId.PICKADOLL);
    g.toast(START_LINE, LINE_S);
  }

  private end() {
    const { g } = this;
    if (!this.dummy) return;
    this.g.crowd.removeFighter(this.dummy);
    this.dummy = null;
    for (; this.trafficTaken > 0; this.trafficTaken--) g.spawnTraffic();
    g.weapons.putBack();
    g.ended();
  }

  /** One step of the rules: the police kept off, the arena ended off its grounds, and Halmgubben back to his spot. */
  step(dt: number) {
    const { g, dummy: n } = this;
    if (!n?.fighter) return;
    if (Math.hypot(g.player.x - ARENA.x, g.player.z - ARENA.z) > ARENA_GROUNDS_M) {
      this.end();
      if (g.game.titleCardT <= 0) g.toast(END_LINE, LINE_S); // not over Gripen! or Däckad!, which took you away
      return;
    }
    if (g.wanted.stars > 0) g.wanted.clear(); // nothing here is a crime: the police leave the arena be
    const out = n.fighter.outS > 0;
    if (out && !this.wasOut) g.toast(UTSLAGEN_LINE, LINE_S);
    this.wasOut = out;
    if (n.down || out || n.fighter.flinchS > 0) return; // lying, or still stumbling from the last hit
    const bx = ARENA.x - n.x,
      bz = ARENA.z - n.z,
      back = Math.hypot(bx, bz);
    this.isReturning = back > (this.isReturning ? DUMMY_HOME_M : DUMMY_BACK_M);
    let want: number;
    if (this.isReturning) {
      const s = Math.min(back, DUMMY_WALK_MS * dt) / back;
      n.x += bx * s;
      n.z += bz * s;
      n.phase += DUMMY_WALK_MS * dt * 2.1; // the legs swing as a walker's (pedestrians.ts)
      want = Math.atan2(bx, -bz);
    } else {
      n.phase *= 0.8;
      want = Math.atan2(g.player.x - n.x, -(g.player.z - n.z));
    }
    n.h = wrap(n.h + wrap(want - n.h) * Math.min(1, dt * DUMMY_TURN_K));
  }
}
