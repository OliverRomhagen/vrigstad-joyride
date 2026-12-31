// Pastorn at the church (#719): he strolls about the churchyard in front of the tower, pausing here and there and
// looking about, and comes back to the tower's door; E beside him starts his conversation (dialogue/pastorn.ts), and he
// stops and turns to you while you talk. His stroll is Dragen's lingering at a stop (sim/linger.ts), one stay after
// another, each planned from a stream of its own. Plain data and rules, no three.js or DOM: render/pastorn.ts draws him,
// and main.ts shows his answers on the menu plate.
//
// His stroll runs on a clock of his own, which stops while you talk to him, so he picks up where he was rather than
// jump to where the plan had walked on to. So two players see him in different places: fine while he is nobody's
// errand yet (#4 may tie him to the day's clock, as Knallen's round is).

import { type Linger, type LingerStyle, lingerAt, planLinger } from '#game/sim/linger';
import type { Speech } from '#game/sim/speech';
import { SpeakerKind } from '#game/sim/speech';
import { CHURCH, landmarkPoint } from '#world/landmarks';
import { wrap } from '#world/math';
import { makeRnd } from '#world/random';
import { NamedCharacter } from './characters';
import { command, int } from './command-args';
import type { Commands, Outcome } from './commands';
import { refuse } from './commands';
import {
  ANSWERS_MAX,
  answerTalk,
  Fact,
  type FactValue,
  newMemory,
  openTalk,
  type TalkContext,
  type TalkStep,
} from './dialogue/conversation';
import { PASTORN_TALK } from './dialogue/pastorn';
import { INTERACTION_RANK, INTERACTION_REFUSAL, type Interaction, PromptNoteKind } from './interactions';

/** the menu plate's kind while his answers show (menu.ts) */
export const TALK_MENU_KIND = 'talk';

/** the command E runs beside him, and the one an answer on the menu plate runs */
export const PastornCommand = { TALK: 'talk-pastorn', ANSWER: 'answer' } as const;

/** E offers to talk to him this near (m), */
export const PASTORN_REACH_M = 2.5;
/** and the conversation ends once you are this far from him (m): a step back doesn't end it */
export const PASTORN_LEAVE_M = PASTORN_REACH_M + 2;

/** The tower door's step, in the church's frame (landmarks.ts: the tower's north portal at u 10.8, its lanterns at
 * v −48.2): his home, a couple of metres out on the path between the lanterns, facing out, the way a visitor comes. */
const HOME_UV = { u: 10.8, v: -49.8 } as const;
export const PASTORN_HOME = landmarkPoint(CHURCH, HOME_UV.u, HOME_UV.v);
/** the way he faces at home: out from the tower, along the church's −v (rad; 0 looks north) */
const PASTORN_HOME_H = CHURCH.angle;

/** his stroll's pace (m/s): render/pastorn.ts paces his stride by it */
export const STROLL_MS = 0.55;

// his stroll (sim/linger.ts): a mild man in his sixties, slower than Dragen, all round the tower's front
const PASTORN_LINGERS: Readonly<LingerStyle> = {
  look: { everyS: 6, spreadS: 9, rad: 0.8 }, // another way every 6 to 15 s, up to 45° either side
  roam: {
    minM: 3, // spots 3 to 12 m from the door,
    spreadM: 9,
    sideRad: 0, // ahead of him, out over the churchyard,
    arcRad: Math.PI / 2 + 0.35, // and round to the tower's corners each side; canStand keeps him off its walls
    ms: STROLL_MS, // unhurried
    pauseS: 8, // he stands 8 to 20 s at each spot, looking about
    pauseSpreadS: 12,
    lookRad: 1.2,
    homeS: 15, // and is at the door the first and last of each stay (s)
  },
  turnS: 1.4,
};
/** his body's radius (m): you, the crowd and cars stop at it as at a wall, as at Galne Gunnar's */
export const PASTORN_BODY_R_M = 0.3;
/** he waits while you stand on foot this near where his next step takes him, nearer than he is now (m) */
const BLOCKED_M = PASTORN_BODY_R_M + 0.35 + 0.4;
/** how fast he turns to you and back (rad/s): steadily, from where he faces, so he never swings round the far way */
const TURN_RAD_S = 3;
/** each stay is this long (s), then the next is planned from the next stream */
const STAY_S = 600;
/** his streams: this plus the stay's number */
const STAY_SEED = 719_000;

/** the church's walls, portals and lanterns, in its own frame: [u0, u1, v0, v1] (landmarks.ts's masses and solids) */
const CHURCH_BOXES: readonly (readonly [number, number, number, number])[] = [
  [0, 21.1, -39.2, -5], // the nave
  [6.6, 15, -45.8, -37.4], // the tower
  [8.3, 13.3, -46.5, -45.8], // its portal
  [4.6, 16.5, -12, 0.1], // the chancel
  [7.65, 7.95, -48.35, -48.05], // the lanterns
  [13.65, 13.95, -48.35, -48.05],
];
/** he keeps this far from a wall (m): a man's half width, and a little */
const WALL_CLEAR_M = 0.6;

/** whether (x, z) is clear of the church itself */
function clearOfChurch(x: number, z: number) {
  const c = Math.cos(CHURCH.angle),
    s = Math.sin(CHURCH.angle),
    dx = x - CHURCH.x,
    dz = z - CHURCH.z,
    u = dx * c + dz * s, // the inverse of landmarkPoint's turn
    v = -dx * s + dz * c,
    m = WALL_CLEAR_M;
  return !CHURCH_BOXES.some(([u0, u1, v0, v1]) => u > u0 - m && u < u1 + m && v > v0 - m && v < v1 + m);
}

/** Where he is and the way he faces (rad, 0 looking north), as his rules have him. */
export interface PastornAt {
  x: number;
  z: number;
  h: number;
}

/** What Pastorn reads from the rest of the game. */
export interface PastornDeps {
  /** where you are, on foot or in a car */
  you(): { readonly x: number; readonly z: number };
  /** you are on foot, outside and standing: only then can you talk, and a talk ends when you aren't */
  onFoot(): boolean;
  /** it is dark (the day's clock) */
  night(): boolean;
  /** your wanted level, 0–3 */
  stars(): number;
  speech: Pick<Speech, 'say' | 'hush'>;
  /** a seeded roll, 0 … 1, for which of a set of lines he says */
  roll(): number;
  /** shows the answers you can give to `talk` (the menu plate), or closes them with null */
  show(talk: TalkStep | null): void;
  /** whether his answers are still showing: a screen of the game's own can close them */
  showing(): boolean;
  /** runs a command line an answer runs (a sale, later an errand), as if typed */
  run(line: string): Outcome;
  /** whether he can stand at (x, z) off the church: off the carriageway, out of the water, clear of the churchyard's
   * wall and stones. The map as drawn only, never what changes in play. Anywhere off the church, without it */
  canStand?(x: number, z: number): boolean;
}

const away = (reason: string) => refuse(INTERACTION_REFUSAL.NOT_IN_REACH, reason);

/** Pastorn's rules: his stroll, and his conversation with you. */
export class Pastorn {
  /** where he is now: read, never written, by what draws him */
  readonly pose: PastornAt = { x: PASTORN_HOME.x, z: PASTORN_HOME.z, h: PASTORN_HOME_H };
  /** what he remembers of you */
  readonly memory = newMemory();
  private readonly g: PastornDeps;
  private talk: TalkStep | null = null;
  private strollS = 0; // his own clock (s): stops while you talk
  private stay = -1; // which stay is planned
  private plan: Linger | null = null;
  private turnedAway = false; // turned from his stroll's way: to you, or still turning back after
  private readonly strolled = { x: 0, z: 0, h: 0 };
  private readonly ahead = { x: 0, z: 0, h: 0 };

  constructor(g: PastornDeps) {
    this.g = g;
    this.update(0);
  }

  /** You are talking to him now: his answers are showing. Only reads: update() forgets a talk closed from outside. */
  get talking(): boolean {
    return this.talk !== null && this.g.showing();
  }

  /** The node of his conversation you are at, or null when you aren't talking. */
  get node(): string | null {
    return this.talking ? this.talk!.node : null;
  }

  /** Pushes the circle `o` (radius r, m) out of his body, as a wall does: main.ts adds him to the buildings as a
   * barrier, as Galne Gunnar is. True on contact. */
  collide(o: { x: number; z: number }, r: number): boolean {
    const b = this.pose,
      dx = o.x - b.x,
      dz = o.z - b.z,
      apart = r + PASTORN_BODY_R_M;
    if (Math.abs(dx) >= apart || Math.abs(dz) >= apart) return false;
    const d = Math.hypot(dx, dz);
    if (d >= apart) return false;
    // dead on his middle: out the way he faces
    const nx = d > 1e-6 ? dx / d : Math.sin(b.h),
      nz = d > 1e-6 ? dz / d : -Math.cos(b.h);
    o.x = b.x + nx * apart;
    o.z = b.z + nz * apart;
    return true;
  }

  /** How far you are from him (m). */
  distM(): number {
    const y = this.g.you();
    return Math.hypot(y.x - this.pose.x, y.z - this.pose.z);
  }

  /** E's offer beside him. */
  readonly interaction: Interaction = {
    rank: INTERACTION_RANK.PASTORN,
    reaches: true,
    offer: () =>
      this.g.onFoot() && !this.talking && this.distM() < PASTORN_REACH_M
        ? {
            label: 'Talk to Pastorn',
            run: PastornCommand.TALK,
            distM: this.distM(),
            notes: [{ kind: PromptNoteKind.WHO, who: NamedCharacter.PASTORN }],
          }
        : null,
  };

  /** Whether the conversation can go on: you are on foot and still near him. The menu plate closes it when not. */
  stillHere = (): boolean => this.g.onFoot() && this.distM() < PASTORN_LEAVE_M;

  /** One of the game's steps. */
  update(dt: number) {
    if (this.talk && !this.g.showing()) this.talk = null; // closed from outside (E, Esc, a screen of the game's)
    const talking = this.talk !== null;
    if (talking) this.turnedAway = true;
    const y = this.g.you();
    // his clock runs unless he talks, is still turning back from you, or someone on foot stands in the way of his next
    // step, whom he waits for rather than walk through
    // (not across two stays, where he stands at the door, so no stay is planned twice over)
    const sameStay = this.inStay(this.strollS + dt) > this.inStay(this.strollS);
    if (!talking && !this.turnedAway && !sameStay) this.strollS += dt;
    else if (!talking && !this.turnedAway) {
      const next = lingerAt(this.planned(this.strollS + dt), this.inStay(this.strollS + dt), this.ahead),
        toNext = Math.hypot(y.x - next.x, y.z - next.z),
        blocked = this.g.onFoot() && toNext < BLOCKED_M && toNext < Math.hypot(y.x - this.pose.x, y.z - this.pose.z);
      if (!blocked) this.strollS += dt;
    }
    const at = lingerAt(this.planned(this.strollS), this.inStay(this.strollS), this.strolled),
      h = this.pose.h;
    this.pose.x = at.x;
    this.pose.z = at.z;
    if (!this.turnedAway) {
      this.pose.h = at.h;
      return;
    }
    // to you while you talk, then back to his stroll's way, his clock held until he faces it again
    const target = talking ? Math.atan2(y.x - at.x, -(y.z - at.z)) : at.h,
      off = wrap(target - h),
      most = TURN_RAD_S * dt;
    this.pose.h = wrap(h + Math.max(-most, Math.min(most, off)));
    if (!talking && Math.abs(off) <= most) {
      this.turnedAway = false;
      this.pose.h = at.h;
    }
  }

  // seconds into the stay that `s` on his clock falls in
  private inStay(s: number) {
    return s - Math.floor(s / STAY_S) * STAY_S;
  }

  // the plan of the stay that `s` on his clock falls in, planned the first time it is asked for
  private planned(s: number): Linger {
    const n = Math.floor(s / STAY_S);
    if (n !== this.stay || !this.plan) {
      this.stay = n;
      this.plan = planLinger(
        makeRnd(STAY_SEED + n),
        {
          around: PASTORN_HOME,
          home: PASTORN_HOME,
          h: PASTORN_HOME_H,
          leaveH: PASTORN_HOME_H,
          stayS: STAY_S,
          canStand: (x, z) => clearOfChurch(x, z) && (this.g.canStand?.(x, z) ?? true),
        },
        PASTORN_LINGERS,
      );
    }
    return this.plan;
  }

  private context(): TalkContext {
    const { night, stars, roll } = this.g;
    return {
      facts: (f): FactValue => (f === Fact.NIGHT ? night() : stars()),
      memory: this.memory,
      roll,
    };
  }

  // he says his line, and the answers show; with none to give, it ends on his line
  private reach(talk: TalkStep | null) {
    this.talk = talk?.answers.length ? talk : null;
    if (talk) this.g.speech.say({ kind: SpeakerKind.PASTORN, id: 0 }, talk.said, { asked: true });
    this.g.show(this.talk);
  }

  /** E beside him: he greets you, and his answers show. */
  start(): string | Outcome {
    if (!this.g.onFoot()) return refuse(INTERACTION_REFUSAL.ALREADY_DRIVING, 'Get out of the car to talk to Pastorn.');
    if (this.distM() >= PASTORN_REACH_M) return away('Pastorn isn’t in reach.');
    const talk = openTalk(PASTORN_TALK, this.context());
    this.reach(talk);
    return talk ? 'Pastorn: ”' + talk.said.sv + '”' : 'Pastorn says nothing.';
  }

  /** You give answer `n` (1 for the first): what he says to it, or the end. */
  answer(n: number): string | Outcome {
    const talk = this.talking ? this.talk : null;
    if (!talk) return away('You aren’t talking to anyone.');
    const reply = answerTalk(PASTORN_TALK, talk, n - 1, this.context());
    if (!reply) return refuse(INTERACTION_REFUSAL.NOT_IN_REACH, `There is no answer ${n}.`);
    const ran = reply.answer.run === undefined ? null : this.g.run(reply.answer.run);
    const next = reply.next(ran !== null && !ran.ok);
    this.reach(next);
    const you = 'You: ”' + reply.answer.line.sv + '”';
    return next ? you + ' Pastorn: ”' + next.said.sv + '”' : you;
  }

  /** The conversation ends without a word: you said goodbye with Esc, walked away or got into a car. */
  end() {
    this.talk = null;
  }

  /** The player's `talk-pastorn` and `answer`. */
  registerCommands(commands: Pick<Commands, 'register'>) {
    commands.register(
      PastornCommand.TALK,
      command({
        help: 'talk to Pastorn at the church',
        details: 'What E does beside him. His answers show on the menu plate: 1–3 picks one, Esc says goodbye.',
        examples: [PastornCommand.TALK],
        access: 'player',
        args: [],
        run: () => this.start(),
      }),
    );
    commands.register(
      PastornCommand.ANSWER,
      command({
        help: 'give an answer in a conversation',
        details: 'What the number keys do while a conversation’s answers show: answer 1 is the first.',
        examples: ['answer 1'],
        access: 'player',
        args: [int('n', { min: 1, max: ANSWERS_MAX })],
        run: ({ n }) => this.answer(n),
      }),
    );
  }
}
