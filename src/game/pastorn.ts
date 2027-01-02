// Pastorn at the church (#719): she strolls about the churchyard in front of the tower, pausing here and there and
// looking about, and comes back to the tower's door; E beside her starts her conversation (dialogue/pastorn.ts, run by
// dialogue/talks.ts, as anyone's is), and she stops and turns to you while you talk. Her stroll is Dragen's lingering
// at a stop (sim/linger.ts), one stay after another, each planned from a stream of its own. Plain data and rules, no
// three.js or DOM: render/pastorn.ts draws her, and main.ts shows her answers on the menu plate.
//
// Her stroll runs on a clock of her own, which stops while you talk to her, so she picks up where she was rather than
// jump to where the plan had walked on to. So two players see her in different places: fine while she is nobody's
// errand yet (#4 may tie her to the day's clock, as Knallen's round is).

import { pushOutOfBody } from '#game/sim/body-push';
import { type Linger, type LingerStyle, lingerAt, planLinger } from '#game/sim/linger';
import { SpeakerKind } from '#game/sim/speech';
import { CHURCH, CHURCH_LANTERNS, landmarkPoint, WallSide } from '#world/landmarks';
import { wrap } from '#world/math';
import { makeRnd } from '#world/random';
import { ACTION_REFUSAL } from './actions';
import { CHARACTERS, NamedCharacter } from './characters';
import { command } from './command-args';
import type { Commands, Outcome } from './commands';
import { refuse } from './commands';
import { newMemory } from './dialogue/conversation';
import { PASTORN_TALK } from './dialogue/pastorn';
import type { Talker, Talks } from './dialogue/talks';
import { INTERACTION_RANK, INTERACTION_REFUSAL, type Interaction, PromptNoteKind } from './interactions';

/** the command E runs beside her */
export const PastornCommand = { TALK: 'talk-pastorn' } as const;

/** E offers to talk to her this near (m), */
export const PASTORN_REACH_M = 2.5;
/** and the conversation ends once you are this far from her (m): a step back doesn't end it */
export const PASTORN_LEAVE_M = PASTORN_REACH_M + 2;

/** how far out past the lanterns her home is (m) */
const HOME_PAST_LANTERNS_M = 1.6;
const TOWER_DOOR = CHURCH.doors!.find(d => d.mass === 'tower' && d.wall === WallSide.NORTH)!;
/** The tower door's step, in the church's frame (landmarks.ts): her home, in line with the door and a little out past
 * its lanterns, on the path between them, facing out, the way a visitor comes. */
const HOME_UV = { u: TOWER_DOOR.s, v: CHURCH_LANTERNS[0].v - HOME_PAST_LANTERNS_M } as const;
export const PASTORN_HOME = landmarkPoint(CHURCH, HOME_UV.u, HOME_UV.v);
/** the way she faces at home: out from the tower, along the church's −v (rad; 0 looks north) */
const PASTORN_HOME_H = CHURCH.angle;

/** her stroll's pace (m/s): render/pastorn.ts paces her stride by it */
export const STROLL_MS = 0.55;

// her stroll (sim/linger.ts): a mild woman in her sixties, slower than Dragen, all round the tower's front
const PASTORN_LINGERS: Readonly<LingerStyle> = {
  look: { everyS: 6, spreadS: 9, rad: 0.8 }, // another way every 6 to 15 s, up to 45° either side
  roam: {
    minM: 3, // spots 3 to 12 m from the door,
    spreadM: 9,
    sideRad: 0, // ahead of her, out over the churchyard,
    arcRad: Math.PI / 2 + 0.35, // and round to the tower's corners each side; canStand keeps her off its walls
    ms: STROLL_MS, // unhurried
    pauseS: 8, // she stands 8 to 20 s at each spot, looking about
    pauseSpreadS: 12,
    lookRad: 1.2,
    homeS: 15, // and is at the door the first and last of each stay (s)
  },
  turnS: 1.4,
};
/** her body's radius (m): you, the crowd and cars stop at it as at a wall, as at Galne Gunnar's */
export const PASTORN_BODY_R_M = 0.3;
/** she waits while you stand on foot this near where her next step takes her, nearer than she is now (m) */
const BLOCKED_M = PASTORN_BODY_R_M + 0.35 + 0.4;
/** how fast she turns to you and back (rad/s): steadily, from where she faces, so she never swings round the far way */
const TURN_RAD_S = 3;
/** each stay is this long (s), then the next is planned from the next stream */
const STAY_S = 600;
/** her streams: this plus the stay's number */
const STAY_SEED = 719_000;

/** the bounds [u0, u1, v0, v1] of an outline of u and v in turn */
function boundsOf(p: readonly number[]): readonly [number, number, number, number] {
  let u0 = Infinity,
    u1 = -Infinity,
    v0 = Infinity,
    v1 = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    u0 = Math.min(u0, p[i]!);
    u1 = Math.max(u1, p[i]!);
    v0 = Math.min(v0, p[i + 1]!);
    v1 = Math.max(v1, p[i + 1]!);
  }
  return [u0, u1, v0, v1];
}
/** the church's walls, portals and lanterns, in its own frame: [u0, u1, v0, v1], read from landmarks.ts's masses and
 * solids, so they move with the church */
const CHURCH_BOXES: readonly (readonly [number, number, number, number])[] = [
  ...Object.values(CHURCH.masses).map(({ u0, u1, v0, v1 }) => [u0, u1, v0, v1] as const),
  ...(CHURCH.solids ?? []).map(boundsOf),
];
/** she keeps this far from a wall (m): a person's half width, and a little */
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

/** Where she is and the way she faces (rad, 0 looking north), as her rules have her. */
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
  /** you are in a car or on a horse; inside a house; knocked down: why you aren't on foot, for the refusal */
  riding(): boolean;
  inside(): boolean;
  knockedDown(): boolean;
  /** what to say while you ride: out of the car, or off the horse (Actions.offFirst) */
  offFirst(): string;
  /** the conversation going on now, which runs her */
  talks: Pick<Talks, 'start' | 'with' | 'node'>;
  /** whether she can stand at (x, z) off the church: off the carriageway, out of the water, clear of the churchyard's
   * wall and stones. The map as drawn only, never what changes in play. Anywhere off the church, without it */
  canStand?(x: number, z: number): boolean;
}

const away = (reason: string) => refuse(INTERACTION_REFUSAL.NOT_IN_REACH, reason);

/** Pastorn's rules: her stroll, and her part in a conversation with you. */
export class Pastorn implements Talker {
  readonly conversation = PASTORN_TALK;
  readonly speaker = { kind: SpeakerKind.PASTORN, id: 0 } as const;
  readonly name = CHARACTERS[NamedCharacter.PASTORN].name;
  /** where she is now: read, never written, by what draws her */
  readonly pose: PastornAt = { x: PASTORN_HOME.x, z: PASTORN_HOME.z, h: PASTORN_HOME_H };
  /** what she remembers of you */
  readonly memory = newMemory();
  private readonly g: PastornDeps;
  private strollS = 0; // her own clock (s): stops while you talk
  private stay = -1; // which stay is planned
  private plan: Linger | null = null;
  private turnedAway = false; // turned from her stroll's way: to you, or still turning back after
  private readonly strolled = { x: 0, z: 0, h: 0 };
  private readonly ahead = { x: 0, z: 0, h: 0 };

  constructor(g: PastornDeps) {
    this.g = g;
    this.update(0);
  }

  /** You are talking to her now: her answers are showing. */
  get talking(): boolean {
    return this.g.talks.with === this;
  }

  /** The node of her conversation you are at, or null when you aren't talking to her. */
  get node(): string | null {
    return this.talking ? this.g.talks.node : null;
  }

  /** Pushes the circle `o` (radius r, m) out of her body, as a wall does: main.ts adds her to the buildings as a
   * barrier, as Galne Gunnar is. True on contact. */
  collide(o: { x: number; z: number }, r: number): boolean {
    return pushOutOfBody(o, r, this.pose, PASTORN_BODY_R_M);
  }

  /** How far you are from her (m). */
  distM(): number {
    const y = this.g.you();
    return Math.hypot(y.x - this.pose.x, y.z - this.pose.z);
  }

  /** E's offer beside her. */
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

  /** Whether the conversation can go on: you are on foot and still near her. The menu plate closes it when not. */
  stillHere = (): boolean => this.g.onFoot() && this.distM() < PASTORN_LEAVE_M;

  /** One of the game's steps. */
  update(dt: number) {
    const talking = this.talking;
    if (talking) this.turnedAway = true;
    const y = this.g.you();
    // her clock runs unless she talks, is still turning back from you, or someone on foot stands in the way of her next
    // step, whom she waits for rather than walk through
    // (not across two stays, where she stands at the door, so no stay is planned twice over)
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
    // to you while you talk, then back to her stroll's way, her clock held until she faces it again
    const target = talking ? Math.atan2(y.x - at.x, -(y.z - at.z)) : at.h,
      off = wrap(target - h),
      most = TURN_RAD_S * dt;
    this.pose.h = wrap(h + Math.max(-most, Math.min(most, off)));
    if (!talking && Math.abs(off) <= most) {
      this.turnedAway = false;
      this.pose.h = at.h;
    }
  }

  // seconds into the stay that `s` on her clock falls in
  private inStay(s: number) {
    return s - Math.floor(s / STAY_S) * STAY_S;
  }

  // the plan of the stay that `s` on her clock falls in, planned the first time it is asked for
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

  /** E beside her: she greets you, and her answers show. */
  start(): string | Outcome {
    if (this.g.riding()) return refuse(INTERACTION_REFUSAL.ALREADY_DRIVING, this.g.offFirst());
    // what E says elsewhere (actions.ts)
    if (this.g.inside()) return refuse(ACTION_REFUSAL.INDOORS, 'You are inside a house.');
    if (this.g.knockedDown()) return refuse(ACTION_REFUSAL.KNOCKED_DOWN, 'Get up first.');
    if (this.distM() >= PASTORN_REACH_M) return away('Pastorn isn’t in reach.');
    return this.g.talks.start(this);
  }

  /** The player's `talk-pastorn`. */
  registerCommands(commands: Pick<Commands, 'register'>) {
    commands.register(
      PastornCommand.TALK,
      command({
        help: 'talk to Pastorn at the church',
        details: 'What E does beside her. Her answers show on the menu plate: 1–3 picks one, Esc says goodbye.',
        examples: [PastornCommand.TALK],
        access: 'player',
        args: [],
        run: () => this.start(),
      }),
    );
  }
}
