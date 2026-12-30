// Bulten, Plåt-Pelle's yard dog (#687): roams Skroten's yard, barks when you come near, and with stars, or once Plåt-Pelle
// has lost his patience after closing, chases you out, nipping at your heels. Without stars E pets him. Plain data and rules:
// render/yard-dog-mesh.ts draws him. He meets your cat too: mostly he barks at it, and scares it (cats.ts), but enough good
// meetings in a row and they are friends, who play tag instead.
//
// His rules are written in the shape docs/plans/npc-behaviour.md proposes for every NPC: a mode from an `as const` map, how
// long he has been in it, and a countdown of its own, on plain data. The shared brain (`src/game/sim/brain.ts`, #1118)
// isn't built yet; when it is, these modes become his table on it.
import { wrap } from '#world/math';
import type { Rnd } from '#world/random';
import { type BoxPart, type Taper, TaperTo } from './box-part';
import { eyeGlint, mirrored } from './cast/body';
import { GREY_BEARD, PELLE_RED } from './cast/plat-pelle';
import { type Cat, CatState, dogFriends } from './cats';
import { awaySide, carComing, type DodgeRule, dodgeBy, type Incoming } from './sim/dodge';
import { OWNER_SAYS } from './skroten';
import { worldToYard, YARD, yardToWorld } from './skroten-yard';
import { faceTowards, type Gait, stepTowards, turnTowards, type YardGround } from './yard-walk';

/** Whom he is keeping company on his way about the yard. */
const Company = { NONE: 0, OWNER: 1, YOU: 2 } as const;
type Company = (typeof Company)[keyof typeof Company];

/** What Bulten is doing. */
export const DogMode = {
  ROAM: 0, // ambles from spot to spot in the yard
  GREET: 1, // you came near without stars: he barked once and stands facing you, wagging
  PETTED: 2, // sits for a pet
  CHASE: 3, // you have stars, or Plåt-Pelle sent him: runs at you while you are in the yard
  GUARD: 4, // you are out of the yard, still wanted: he holds the gate and barks
  LEAP: 5, // a car is coming at him: he jumps out of its way, then goes back to what he was doing
  CAT: 6, // a bad meeting with your cat (you have no stars): he barks at it, now and then after a dash at it
  SNIFF: 7, // a good meeting, before they are friends: he walks up to your cat and sniffs it
  PLAY: 8, // they are friends: he and your cat take turns chasing each other
} as const;
export type DogMode = (typeof DogMode)[keyof typeof DogMode];

export const DOG_NAME = 'Bulten';
const DOG_SAYS = DOG_NAME + ': ';
const WALK_MS = 1.1, // ambling about the yard (m/s)
  RUN_MS = 6.5; // chasing: faster than your walk (4.6), slower than your sprint (8), so you get away by running
/** half as wide as Bulten collides (m) */
export const DOG_R_M = 0.35;
// he turns at 12 rad/s, about in a quarter of a second
const DOG_GAIT: Gait = { r: DOG_R_M, turnRadS: 12 };
const NOTICE_M = 14; // he notices you, on foot or in a car, from this close (m)
const FORGET_M = 30; // and forgets you once you are this far (m)
// he hears you coming, from further than he notices you: he trots over to greet you, or to the gate if you're still outside
const HEAR_M = 35, // on foot (m)
  HEAR_CAR_M = 55; // a car, louder (m)
const GREET_FORGET_M = 70; // he forgets having greeted you once you're this far off, out of the yard (m): coming back gets a new greeting
const GREET_MS = 2.6, // trotting over to greet you (m/s)
  GREET_M = 2, // stopping this short of you on foot (m); of a car, CAR_KEEP_M
  GREET_REACH_S = 40; // and greeting from wherever he got to after this long (s): the yard's far corners are 85 m apart
const GREET_S = 8; // stands facing you this long, once you're close, then goes back to roaming
// he likes company: some of his roaming spots are by Plåt-Pelle, or by you while you're in the yard on foot, and he stays longer there
const COMPANY_SHARE = 0.5,
  YOU_SHARE = 0.5, // of those, the share by you rather than Plåt-Pelle, while you're on foot in the yard
  COMPANY_NEAR_M = 1.5, // a spot this far from them
  COMPANY_FAR_M = 3, // to this far (m)
  COMPANY_PAUSE_TIMES = 2; // times as long a stay
const ROAM_PAUSE_S = 2.5,
  ROAM_PAUSE_SPREAD_S = 4; // stands this long and up to this much more at each spot before the next
const ROAM_GIVE_UP_S = 10; // a spot he can't reach (a wreck in the way) is given up this long after he'd have walked there
const ARRIVE_M = 0.4; // close enough to a spot to call it reached (m)
const CAR_KEEP_M = 4.5; // runs no closer than this to a car you drive (m): barks beside it, with room to get out of its way
// a car coming at him makes him leap aside: one moving faster than LEAP_CAR_MS, that would reach him within LEAP_WARN_S, and whose
// path passes closer than LEAP_PATH_HALF_M to him (half a car's width and his own, and a margin)
const LEAP_CAR_MS = 1,
  LEAP_WARN_S = 1.3,
  LEAP_PATH_HALF_M = 2.2;
const LEAP_RULE: DodgeRule = { minMs: LEAP_CAR_MS, warnS: LEAP_WARN_S, pathHalfM: LEAP_PATH_HALF_M },
  _incoming: Incoming = { fx: 0, fz: 0, ahead: 0, side: 0 }; // carComing writes here: no allocation per car per step
const LEAP_CLEAR_M = 1, // he lands this far outside the car's path (m)
  LEAP_MS = 9, // and how fast (m/s)
  LEAP_S = 0.5; // the longest a leap lasts (s); then he goes back to what he was doing
const GATE_IN_M = 2; // guards the gate this far inside it (m)
const GUARD_SLACK_M = 2, // at the gate he stands facing you until his spot level with you is this far off (m); then he goes
  GUARD_TURN_FIRST_RAD = 1; // turning to go there first, if it's further round than this (rad): he walks there, not crabwise
export const PET_M = 1.6; // reach to pet him (m)
const PET_S = 3; // sits for a pet this long, and can't be petted again until he's up
export const NIP_M = 1.1; // reaches your heels from this close (m)
const CHASE_KEEP_M = NIP_M * 0.8; // chasing you on foot, he runs up to this close (m): well inside his reach
const NIP_PUSH_M = 1.2, // a nip pushes you this far towards the gate (m)
  NIP_OUT_V_M = -4, // towards a spot this far outside it (yard frame v, m)
  NIP_COOL_S = 1.6; // then he waits this long before the next
export const NIP_HP = 3; // health a nip takes
const BARK_S = 1.8; // a bark's toast
const BARK_GAP_S = 5; // while chasing he barks at most this often (s)
const GUARD_BARK_DOUBLINGS = 3; // at the gate the gap doubles with each bark, up to 2³ times BARK_GAP_S (40 s)
// your cat: he meets it when it comes this close, and after the meeting leaves it be a while; only meetings in the yard count
const CAT_NOTICE_M = 10; // (m)
const CAT_AGAIN_S = 15; // (s)
const CAT_GOOD_SHARE = 0.5; // the share of meetings that go well: with CAT_DOG_PALS in a row they are friends, as with adopting
const CAT_S = 7; // a bad meeting: barks at it this long (s)
const CAT_BARK_GAP_S = 2.5; // barks at it this often (s); each bark scares it afresh, shown or not
const CAT_DASH_SHARE = 0.5, // the share of goes he starts with a dash at it
  CAT_DASH_S = 1.2, // a dash lasts at most this long (s)
  CAT_DASH_STOP_M = 1.5; // and stops this short of the cat (m): he never gets it
const SNIFF_MS = 2.2, // a good meeting: he trots up to your cat (m/s)
  SNIFF_M = 0.9, // stops this short of it (m)
  SNIFF_SLACK_M = 0.2, // and counts as there within this much more, so a cat shifting about doesn't keep him coming (m); in tag too
  SNIFF_S = 4; // and sniffs it this long once he is there (s)
const SNIFF_BARK_GAP_S = ROAM_GIVE_UP_S + SNIFF_S; // longer than a sniff can last: one soft bark a meeting
const PLAY_S = 12, // a game of tag lasts this long (s)
  PLAY_TURN_S = 2.5, // each takes a turn at chasing this long (s), he first
  PLAY_MS = 3.8, // running in play (m/s): a little faster than the cat, so he gains on it
  PLAY_FLEE_MS = 2.8, // and slower when it's the cat's turn, so it catches him and pounces
  PLAY_START_M = 2.5, // he trots up this close before the game starts (m)
  PLAY_REACH_S = 6, // or starts it wherever he is after this long (s)
  PLAY_STOP_M = 0.8, // chasing it, he stops this short of it (m)
  PLAY_AWAY_M = 3, // chased, he runs for a spot this far from it (m)
  PLAY_STUCK_SHARE = 0.6, // slower than this share of PLAY_FLEE_MS, sliding along the fence, he counts as stuck and runs sideways
  PLAY_BARK_GAP_S = 6; // while playing he barks at most this often (s)
const NIP_LINE_S = 1.5; // what you say when he nips: shorter than his cooldown, so a line can get in between nips
const HOME_UV = { u: -9, v: 13 } as const; // by the hut and Plåt-Pelle, where he starts (yard frame, m)
const ROAM_U = [YARD.uMin + 2, YARD.uMax - 2] as const, // where he picks spots to amble to, in the yard frame (m)
  ROAM_V = [3, YARD.depth - 4] as const;

const BARKS = ['”VOFF! VOFF!”', '”Voff voff voff!”', '”Vuff!”'];
const CAT_BARKS = ['”VOFF! VOFF! VOFF!”', '”Vuff vuff vuff vuff!”', '”Voff! Grrr… VOFF!”'];
const SNIFF_BARKS = ['”Vuff.”', '”Mmf… vuff?”'];
const PLAY_BARKS = ['”Vuff!”', '”Voff voff!”', '”Vuff vuff!”'];
const FRIENDS_LINE = '”Nämen titta! {n} å Bulten ä kompisar nu!”'; // you say it; {n}: your cat's name
const GROWLS = ['”GRRR… VOFF VOFF VOFF!”', '”Grrrrr… VOFF!”', '”VOFF! VOFF! VOFF!”'];
// \n puts each speaker on their own line: Bulten first, then you, as the cats' lines do
const PET_LINES = [
  DOG_SAYS + '”Voff!”\n”Ja, du ä en go vovve, du, Bulten.”',
  DOG_SAYS + '”Hrmf.”\n”Kli bakom örat? Där ja.”',
  DOG_SAYS + '”*viftar*”\n”Vem ä en go vakthund? Bulten ä dä!”',
];
const NIP_LINES = ['”AJ! Han nappa mä i hälen!”', '”Släpp byxbenet, din byracka!”', '”Aj aj aj! Ja går ju!”'];
/** What Plåt-Pelle shouts when he sends Bulten after you once he has closed. */
export const SENT_LINE = OWNER_SAYS + '”BULTEN! Visa’n vägen ut!”';

type Point = { x: number; z: number };
/** A car as Bulten sees it: where it is, its heading (rad, forward along (sin h, −cos h)) and its speed (m/s, below 0 reversing). */
export type DogCar = Point & { h: number; v: number };
/** Bulten as plain data: where he is, which way he faces (rad, as the cats' h), and what he is doing. */
export interface Dog extends Point {
  h: number;
  mode: DogMode;
  /** seconds in this mode */
  modeS: number;
  /** the mode's own countdown (s): a roaming pause, a greeting, a pet */
  waitS: number;
  /** how fast he moves this step (m/s); 0 standing */
  speed: number;
  /** where he is going, for the modes that walk somewhere */
  tx: number;
  tz: number;
  /** wagging: greeting you, being petted, or sniffing or playing with your cat */
  wagging: boolean;
  /** how long this leap's hop lasts (s): from the step he takes off on to the last before he lands */
  leapS: number;
}

/** What Bulten reads from the rest of the game. The getters are read when used, so main.ts can declare those later. */
export interface YardDogDeps extends YardGround {
  rnd: Rnd; // his own stream (AGENTS.md, rule 5)
  readonly you: Point; // where you are: on foot, or what you ride
  readonly owner: Point; // Plåt-Pelle, whom he likes to hang about
  readonly riding: boolean;
  readonly stars: number;
  readonly sentAfterYou: boolean; // Plåt-Pelle has run out of patience after closing (closing-time.ts)
  readonly cars: readonly DogCar[]; // every car: one coming at him makes him leap aside
  readonly canSpeak: boolean; // nothing else is being said: barks wait their turn rather than cover a line
  readonly cat: (Point & Pick<Cat, 'name' | 'dogPals' | 'state'>) | null; // your cat, while it's out on foot: not at home, nor in a car
  metCat(good: boolean): void; // counts a meeting towards being friends, or starts the count over
  scareCat(from: Point): void; // he barked at your cat from `from`
  playCat(from: Point, chasing: boolean): void; // each step of a game of tag: he is at `from`, and chasing it or chased
  toast(msg: string, secs?: number): void;
  shove(dx: number, dz: number, hp: number): boolean; // pushes you on foot and hurts you; false when you can't be pushed
}

const GATE = yardToWorld(0, 0); // the middle of the gate
const YARD_MIDDLE = yardToWorld(0, YARD.depth / 2);
const CAT_MODES: readonly DogMode[] = [DogMode.CAT, DogMode.SNIFF, DogMode.PLAY]; // a meeting with your cat
const _uv = { u: 0, v: 0 },
  _p = { x: 0, z: 0 },
  _probe = { x: 0, z: 0 };

/** Bulten and his rules; `update` runs every fixed step. */
export class YardDog {
  readonly dog: Dog;
  private readonly g: YardDogDeps;
  private greeted = false; // he has greeted you since you last came near
  private company: Company = Company.NONE; // whom the spot he is going to is by
  private keeping: Company = Company.NONE; // and whom he is keeping company at the spot he is at
  private walkS = ROAM_GIVE_UP_S; // how long he walks to the next spot before he gives up on it (s)
  private owesBark = false; // his greeting's bark, said once nothing else is being said
  private guardBarks = 0; // barks at the gate since he took it: each waits longer than the last
  private barkS = 0; // until he can bark again
  private nipS = 0; // until he can nip again
  private shouted = false; // Plåt-Pelle has sent him after you, this time
  private catAgainS = 0; // until he goes for your cat again
  private dashing = false; // this go at your cat started with a dash
  private catBarkS = 0; // until his next bark at your cat, which scares it whether or not the bark can be shown
  private guardGoing = false; // at the gate, on his way to his spot level with you, to look at you again once there
  private playS = -1; // how long the game of tag has gone (s); below 0 while he is still trotting up to start it
  private readonly resume = { mode: DogMode.ROAM as DogMode, modeS: 0, waitS: 0, tx: 0, tz: 0 }; // what he goes back to after a leap

  constructor(g: YardDogDeps) {
    this.g = g;
    const at = yardToWorld(HOME_UV.u, HOME_UV.v);
    this.dog = {
      x: at.x,
      z: at.z,
      h: 0,
      mode: DogMode.ROAM,
      modeS: 0,
      waitS: ROAM_PAUSE_S,
      speed: 0,
      tx: at.x,
      tz: at.z,
      wagging: false,
      leapS: 0,
    };
  }

  /**
   * You can pet him: on foot, within reach, he isn't after you, and he is nearer you than each of `rivals` (Plåt-Pelle, the
   * car E would get you into), so E goes to whichever you stand by.
   */
  canPet(...rivals: (Point | null)[]) {
    const { g, dog } = this,
      d = Math.hypot(g.you.x - dog.x, g.you.z - dog.z);
    return (
      !g.riding &&
      !this.hostile &&
      dog.mode !== DogMode.PETTED &&
      d < PET_M &&
      rivals.every(r => !r || d < Math.hypot(g.you.x - r.x, g.you.z - r.z))
    );
  }

  /** E beside him: he sits and you give him a scratch. */
  pet = () => {
    if (!this.canPet()) return;
    this.enter(DogMode.PETTED, PET_S); // he turns to you as he sits, at his usual rate
    this.g.toast(PET_LINES[Math.floor(this.g.rnd() * PET_LINES.length)]!, 3);
  };

  private get hostile() {
    return this.g.stars > 0 || this.g.sentAfterYou;
  }

  private enter(mode: DogMode, waitS = 0) {
    const { dog } = this;
    if (CAT_MODES.includes(dog.mode) && mode !== dog.mode) this.catAgainS = CAT_AGAIN_S; // however it ends: petted, stars, done
    if (mode === DogMode.ROAM) {
      this.guardBarks = 0; // calmed down: the next time at the gate starts barking afresh
      this.barkS = 0; // and a long wait from the gate doesn't swallow his next greeting
    } else if (mode !== DogMode.GUARD) this.barkS = Math.min(this.barkS, BARK_GAP_S); // nor his growl when you step back in
    dog.mode = mode;
    dog.modeS = 0;
    dog.waitS = waitS;
  }

  update(dt: number) {
    const { g, dog } = this,
      { you } = g,
      d = Math.hypot(you.x - dog.x, you.z - dog.z),
      youInYard = g.inYard(you.x, you.z),
      near = d < NOTICE_M || youInYard,
      heard = d < (g.riding ? HEAR_CAR_M : HEAR_M) || youInYard;
    dog.modeS += dt;
    dog.waitS = Math.max(0, dog.waitS - dt);
    this.barkS = Math.max(0, this.barkS - dt);
    this.nipS = Math.max(0, this.nipS - dt);
    this.catAgainS = Math.max(0, this.catAgainS - dt);
    if (d > GREET_FORGET_M && !youInYard) this.greeted = false;
    if (!g.sentAfterYou) this.shouted = false;
    else if (g.stars > 0) this.shouted = true; // already after you for the stars: no word from Plåt-Pelle to wait for when they clear

    if (this.leaping(dt)) return;

    // the modes' switches, in priority order: a reaction always wins over business
    // once he's after you, he holds the gate until you are well off from it
    const atGate =
      dog.mode === DogMode.CHASE || dog.mode === DogMode.GUARD
        ? Math.hypot(you.x - GATE.x, you.z - GATE.z) < FORGET_M
        : false;
    if (this.hostile && (near || atGate)) {
      const mode = youInYard ? DogMode.CHASE : DogMode.GUARD;
      if (dog.mode !== mode) this.enter(mode);
      if (g.sentAfterYou && !this.shouted && g.canSpeak) {
        this.shouted = true;
        this.barkS = BARK_S;
        g.toast(SENT_LINE, 3);
      }
    } else if (dog.mode === DogMode.CHASE || dog.mode === DogMode.GUARD) this.enter(DogMode.ROAM, ROAM_PAUSE_S);
    else if (CAT_MODES.includes(dog.mode)) {
      const { cat } = g;
      if (this.hostile || dog.waitS <= 0 || !cat || Math.hypot(cat.x - dog.x, cat.z - dog.z) > FORGET_M)
        this.enter(DogMode.ROAM, ROAM_PAUSE_S); // with stars he has no time for it, even with you far off
    } else if (!this.hostile && dog.mode !== DogMode.PETTED && this.catAgainS <= 0 && this.catInReach())
      this.meetCat(g.cat!);
    else if (dog.mode === DogMode.PETTED && dog.waitS <= 0) this.enter(DogMode.GREET, GREET_S);
    else if (dog.mode === DogMode.ROAM && heard && !this.greeted) {
      this.greeted = true;
      this.owesBark = true;
      this.enter(DogMode.GREET, GREET_S);
    } else if (dog.mode === DogMode.GREET && (dog.waitS <= 0 || !heard)) this.enter(DogMode.ROAM, ROAM_PAUSE_S);
    if (dog.mode !== DogMode.GREET) this.owesBark = false; // a greeting bark nothing let him say is dropped, not saved for the next
    // sent after you once he has closed, he waits for Plåt-Pelle's word before he goes: until then, he only stands and looks
    const waitsForWord = g.sentAfterYou && !this.shouted && g.stars === 0;

    // what the mode does
    dog.wagging =
      dog.mode === DogMode.GREET ||
      dog.mode === DogMode.PETTED ||
      dog.mode === DogMode.SNIFF ||
      dog.mode === DogMode.PLAY;
    dog.speed = 0;
    switch (dog.mode) {
      case DogMode.ROAM:
        this.roam(dt);
        break;
      case DogMode.GREET: {
        // over to you, or to the inside of the gate, level with you, while you're still outside
        let tx = you.x,
          tz = you.z,
          stop = g.riding ? CAR_KEEP_M : GREET_M;
        if (!youInYard) {
          worldToYard(you.x, you.z, _uv);
          const at = yardToWorld(Math.max(-YARD.gateHalf + 1, Math.min(YARD.gateHalf - 1, _uv.u)), GATE_IN_M, _p);
          tx = at.x;
          tz = at.z;
          stop = 0;
        }
        const left = Math.hypot(tx - dog.x, tz - dog.z) - stop,
          there = left <= ARRIVE_M || dog.modeS >= GREET_REACH_S; // or as near as he got
        if (!there) this.moveTo(tx, tz, GREET_MS, dt, left);
        else {
          this.face(you, dt);
          if (this.owesBark && this.bark(BARKS)) this.owesBark = false; // there: his greeting's bark
        }
        // the greeting's time starts once he's there, and at the gate once you've come up to it too
        if (!there || (!youInYard && d > NOTICE_M)) dog.waitS = GREET_S;
        break;
      }
      case DogMode.PETTED:
        this.face(you, dt);
        break;
      case DogMode.CAT: {
        const { cat } = g;
        if (!cat) break;
        const dc = Math.hypot(cat.x - dog.x, cat.z - dog.z);
        if (this.dashing && dog.modeS < CAT_DASH_S && dc > CAT_DASH_STOP_M)
          this.moveTo(cat.x, cat.z, RUN_MS, dt, dc - CAT_DASH_STOP_M, cat);
        else {
          this.dashing = false;
          this.face(cat, dt);
        }
        this.catBarkS = Math.max(0, this.catBarkS - dt);
        if (this.catBarkS <= 0) {
          // the cat hears him whatever is being said; only the bark's toast waits its turn
          this.catBarkS = CAT_BARK_GAP_S;
          g.scareCat(dog);
          this.barkS = 0;
          this.bark(CAT_BARKS, CAT_BARK_GAP_S);
        }
        break;
      }
      case DogMode.SNIFF: {
        const { cat } = g;
        if (!cat) break;
        const dc = Math.hypot(cat.x - dog.x, cat.z - dog.z);
        if (dc > SNIFF_M + SNIFF_SLACK_M && g.inYard(cat.x, cat.z)) {
          this.moveTo(cat.x, cat.z, SNIFF_MS, dt, dc - SNIFF_M, cat);
          if (dog.modeS < ROAM_GIVE_UP_S) dog.waitS = SNIFF_S; // the sniff's time starts once he's there, unless he can't get there
        } else this.face(cat, dt);
        this.bark(SNIFF_BARKS, SNIFF_BARK_GAP_S); // once, softly
        break;
      }
      case DogMode.PLAY: {
        const { cat } = g;
        if (!cat) break;
        const dx = cat.x - dog.x,
          dz = cat.z - dog.z,
          dc = Math.hypot(dx, dz) || 1;
        if (this.playS < 0) {
          // trots up first: the game and its time start once he's close
          if (dc > PLAY_START_M + SNIFF_SLACK_M && dog.modeS < PLAY_REACH_S) {
            this.moveTo(cat.x, cat.z, PLAY_MS, dt, dc - PLAY_START_M);
            dog.waitS = PLAY_S;
            break;
          }
          this.playS = 0;
        }
        this.playS += dt;
        const chasing = Math.floor(this.playS / PLAY_TURN_S) % 2 === 0;
        if (chasing) {
          if (dc > PLAY_STOP_M) this.moveTo(cat.x, cat.z, PLAY_MS, dt, dc - PLAY_STOP_M, cat);
          else this.face(cat, dt);
        } else this.runFrom(dx / dc, dz / dc, dt);
        g.playCat(dog, chasing);
        this.bark(PLAY_BARKS, PLAY_BARK_GAP_S);
        break;
      }
      case DogMode.CHASE: {
        if (waitsForWord) {
          this.face(you, dt);
          break;
        }
        const keep = g.riding ? CAR_KEEP_M : CHASE_KEEP_M;
        if (d > keep)
          this.moveTo(you.x, you.z, RUN_MS, dt, d - keep, you); // eyes on you, sliding along the fence too
        else this.face(you, dt);
        this.bark(GROWLS);
        if (!g.riding && d < NIP_M && this.nipS <= 0) this.nip();
        break;
      }
      case DogMode.GUARD: {
        // the gate's inside, level with you along it, as far as the gate is wide
        worldToYard(you.x, you.z, _uv);
        const u = Math.max(-YARD.gateHalf + 1, Math.min(YARD.gateHalf - 1, _uv.u)),
          at = yardToWorld(u, GATE_IN_M, _p),
          left = Math.hypot(at.x - dog.x, at.z - dog.z);
        // he lets you wander a little, facing you; then he goes to where he's level with you again, and looks once there
        if (left > GUARD_SLACK_M) this.guardGoing = true;
        if (this.guardGoing && left > ARRIVE_M && !waitsForWord) {
          const way = Math.atan2(at.x - dog.x, -(at.z - dog.z));
          if (Math.abs(wrap(way - dog.h)) > GUARD_TURN_FIRST_RAD) this.turnTo(way, dt);
          else this.moveTo(at.x, at.z, RUN_MS, dt, left);
        } else {
          this.guardGoing = false;
          this.face(you, dt);
        }
        // each bark at the gate waits twice as long as the last, so he doesn't keep on all night at someone by the road
        if (this.bark(GROWLS, BARK_GAP_S * 2 ** Math.min(this.guardBarks, GUARD_BARK_DOUBLINGS))) this.guardBarks++;
        break;
      }
    }
  }

  // a car coming at him beats everything: he leaps aside, and afterwards picks up where he was. True while he is still leaping
  private leaping(dt: number) {
    const { dog, resume } = this,
      { tx, tz } = dog; // where he was going: leapFromCar sets where he lands in their place
    if (dog.mode !== DogMode.LEAP && this.leapFromCar()) {
      resume.mode = dog.mode;
      resume.modeS = dog.modeS;
      resume.waitS = dog.waitS;
      resume.tx = tx;
      resume.tz = tz;
      dog.mode = DogMode.LEAP;
      dog.modeS = 0;
      dog.waitS = LEAP_S;
      // a step a frame at LEAP_MS until he is within ARRIVE_M, or LEAP_S is up; the hop ends on the last of them
      const steps = Math.min(
        Math.ceil((Math.hypot(dog.tx - dog.x, dog.tz - dog.z) - ARRIVE_M) / (LEAP_MS * dt)),
        Math.round(LEAP_S / dt),
      );
      dog.leapS = Math.max(0, steps - 1) * dt;
    }
    if (dog.mode !== DogMode.LEAP) return false;
    dog.wagging = false;
    dog.speed = 0;
    const left = Math.hypot(dog.tx - dog.x, dog.tz - dog.z);
    if (dog.waitS > 0 && left > ARRIVE_M) {
      const { h } = dog;
      this.moveTo(dog.tx, dog.tz, LEAP_MS, dt, left);
      dog.h = h; // he jumps sideways, still looking the way he did
      return true;
    }
    // back to it, without the fresh start a new mode gets (his barks keep their spacing), and on his way to where he was going
    dog.mode = resume.mode;
    dog.modeS = resume.modeS; // a dash or a game of tag goes on where it was, not from the start
    dog.waitS = resume.waitS;
    dog.tx = resume.tx;
    dog.tz = resume.tz;
    return false;
  }

  // a car coming at him: sets where he leaps to, out of its path to the side he is on, or the other side if that is fenced off
  private leapFromCar() {
    const { dog, g } = this;
    for (const c of g.cars) {
      if (!carComing(dog, c.x, c.z, c.h, c.v, LEAP_RULE, _incoming)) continue;
      const { fx, fz } = _incoming,
        away = awaySide(_incoming);
      for (const s of [away, -away]) {
        const by = dodgeBy(_incoming, s, LEAP_PATH_HALF_M, LEAP_CLEAR_M), // across the path, from where he is to where he lands
          tx = dog.x - fz * by,
          tz = dog.z + fx * by;
        if (!g.inYard(tx, tz)) continue;
        dog.tx = tx;
        dog.tz = tz;
        return true;
      }
    }
    return false;
  }

  // chased in tag: away from the cat, along (fx, fz) from it; sideways, towards the yard's middle, when the fence is in the way
  private runFrom(fx: number, fz: number, dt: number) {
    const { dog } = this,
      ox = dog.x,
      oz = dog.z,
      oh = dog.h;
    this.moveTo(dog.x - fx * PLAY_AWAY_M, dog.z - fz * PLAY_AWAY_M, PLAY_FLEE_MS, dt, PLAY_AWAY_M);
    if (dog.speed > PLAY_FLEE_MS * PLAY_STUCK_SHARE) return; // sliding slowly along the fence is no way to get away
    // one step a frame: the sideways run goes from where he was, not on top of the slide
    dog.x = ox;
    dog.z = oz;
    dog.h = oh;
    const side = (YARD_MIDDLE.x - dog.x) * fz - (YARD_MIDDLE.z - dog.z) * fx >= 0 ? 1 : -1; // the turn that faces the middle
    this.moveTo(dog.x + fz * side * PLAY_AWAY_M, dog.z - fx * side * PLAY_AWAY_M, PLAY_FLEE_MS, dt, PLAY_AWAY_M);
  }

  // a meeting with your cat: friends play; otherwise it goes well or badly, and counts towards being friends or starts over.
  // Through the fence it doesn't count: he barks at it, or, friends, stands wagging at it
  private meetCat(cat: NonNullable<YardDogDeps['cat']>) {
    const { g } = this;
    this.greeted = true; // the meeting stands in for his greeting
    this.catBarkS = 0;
    this.playS = -1;
    this.dashing = false;
    const inside = g.inYard(cat.x, cat.z);
    if (dogFriends(cat)) {
      this.enter(inside ? DogMode.PLAY : DogMode.SNIFF, inside ? PLAY_S : SNIFF_S);
      return;
    }
    const good = inside && g.rnd() < CAT_GOOD_SHARE;
    if (inside) g.metCat(good);
    if (!good) {
      this.dashing = g.rnd() < CAT_DASH_SHARE;
      this.enter(DogMode.CAT, CAT_S);
    } else if (dogFriends(cat)) {
      // that was the meeting that made them friends: they play at once
      this.enter(DogMode.PLAY, PLAY_S);
      this.barkS = BARK_S; // your line first
      g.toast(
        FRIENDS_LINE.replace('{n}', () => cat.name),
        3,
      );
    } else this.enter(DogMode.SNIFF, SNIFF_S);
  }

  // your cat is close to him, on either side of the fence, and out in the open: one still hiding or cowering from the last
  // meeting is left be until it has come out
  private catInReach() {
    const { cat } = this.g,
      { dog } = this;
    return (
      !!cat &&
      cat.state !== CatState.UNDER &&
      cat.state !== CatState.COWER &&
      Math.hypot(cat.x - dog.x, cat.z - dog.z) < CAT_NOTICE_M
    );
  }

  private roam(dt: number) {
    const { dog, g } = this;
    const left = Math.hypot(dog.tx - dog.x, dog.tz - dog.z);
    if (dog.waitS > 0) {
      // standing about at a spot, looking at whoever he came to keep company
      const by = this.companyAt(this.keeping);
      if (by) this.face(by, dt);
      // the walk to the next spot is timed from when he sets off, not from when he got here, and by how far it is
      dog.modeS = 0;
      this.walkS = left / WALK_MS + ROAM_GIVE_UP_S;
      return;
    }
    if (left < ARRIVE_M || dog.modeS > this.walkS) {
      this.keeping = left < ARRIVE_M ? this.company : Company.NONE;
      this.pickSpot();
      const pause = ROAM_PAUSE_S + g.rnd() * ROAM_PAUSE_SPREAD_S;
      this.enter(DogMode.ROAM, this.keeping === Company.NONE ? pause : pause * COMPANY_PAUSE_TIMES);
      return;
    }
    this.moveTo(dog.tx, dog.tz, WALK_MS, dt, left);
  }

  // where whoever he keeps company is: Plåt-Pelle, or you while you're on foot in the yard; null for nobody, or you gone
  private companyAt(who: Company): Point | null {
    const { g } = this;
    if (who === Company.OWNER) return g.owner;
    if (who === Company.YOU && !g.riding && g.inYard(g.you.x, g.you.z)) return g.you;
    return null;
  }

  // a spot in the yard for him to amble to: now and then by Plåt-Pelle or you, else anywhere; tries a few, and stays put if
  // none is clear
  private pickSpot() {
    const { dog, g } = this;
    this.company = Company.NONE;
    if (g.rnd() < COMPANY_SHARE) {
      const who = this.companyAt(Company.YOU) && g.rnd() < YOU_SHARE ? Company.YOU : Company.OWNER,
        by = this.companyAt(who)!;
      for (let i = 0; i < 6; i++) {
        const a = g.rnd() * Math.PI * 2,
          r = COMPANY_NEAR_M + g.rnd() * (COMPANY_FAR_M - COMPANY_NEAR_M);
        _probe.x = by.x + Math.sin(a) * r;
        _probe.z = by.z - Math.cos(a) * r;
        if (!g.inYard(_probe.x, _probe.z)) continue;
        const { x, z } = _probe;
        if (g.collide(_probe, DOG_R_M)) continue;
        dog.tx = x;
        dog.tz = z;
        this.company = who;
        return;
      }
    }
    for (let i = 0; i < 6; i++) {
      const u = ROAM_U[0] + g.rnd() * (ROAM_U[1] - ROAM_U[0]),
        v = ROAM_V[0] + g.rnd() * (ROAM_V[1] - ROAM_V[0]),
        at = yardToWorld(u, v, _p);
      if (!g.inYard(at.x, at.z)) continue;
      _probe.x = at.x;
      _probe.z = at.z;
      if (g.collide(_probe, DOG_R_M)) continue; // inside a wreck or a heap
      dog.tx = at.x;
      dog.tz = at.z;
      return;
    }
    dog.tx = dog.x;
    dog.tz = dog.z;
  }

  private moveTo(x: number, z: number, speed: number, dt: number, left: number, look?: Point) {
    stepTowards(this.dog, this.g, DOG_GAIT, x, z, speed, dt, left, look);
  }

  private face(p: Point, dt: number) {
    faceTowards(this.dog, DOG_GAIT, p, dt);
  }

  private turnTo(h: number, dt: number) {
    turnTowards(this.dog, DOG_GAIT, h, dt);
  }

  // true when he barked: not again so soon, and never over another line
  private bark(lines: readonly string[], gapS = BARK_GAP_S) {
    if (this.barkS > 0 || !this.g.canSpeak) return false;
    this.barkS = gapS;
    this.g.toast(DOG_SAYS + lines[Math.floor(this.g.rnd() * lines.length)]!, BARK_S);
    return true;
  }

  // at your heels: a push towards the gate's outside, and a little hurt
  private nip() {
    const { g } = this;
    worldToYard(g.you.x, g.you.z, _uv);
    const out = yardToWorld(Math.max(-YARD.gateHalf + 1, Math.min(YARD.gateHalf - 1, _uv.u)), NIP_OUT_V_M, _p),
      dx = out.x - g.you.x,
      dz = out.z - g.you.z,
      d = Math.hypot(dx, dz) || 1;
    if (!g.shove((dx / d) * NIP_PUSH_M, (dz / d) * NIP_PUSH_M, NIP_HP)) return;
    this.nipS = NIP_COOL_S;
    // the push and the hurt land whatever is being said; what you say about it waits its turn, as his barks do
    if (g.canSpeak) g.toast(NIP_LINES[Math.floor(g.rnd() * NIP_LINES.length)]!, NIP_LINE_S);
  }
}

const DOG_COAT = '#6f6b65', // salt-and-pepper grey
  DOG_PAWS = GREY_BEARD, // his feet, gone grey-white as his whiskers have
  DOG_LEG_RUST = '#7b6650'; // a dirty brownish tinge on his legs, from the yard

// his fur's shapes (src/game/box-part.ts): tufts that taper to soft points sweeping back read as a scruffy, friendly
// dog; pointing up or forward they read as spikes, an angry one. From the art-director agent's review (#1152)
const swept = (back: number): Taper => ({ to: TaperTo.UP, tip: [0.45, 0.35], lean: [0, 0, back] }), // a tuft on his back; over 0.04 m back, a 4 cm tuft's tip loses its ink line (INK_CREASE_DEG)
  FRINGE: Taper = { to: TaperTo.DOWN, tip: [0.5, 0.6], lean: [0, 0, 0.02] }, // his belly's, hanging
  sideTuft = (side: number): Taper => ({
    to: side > 0 ? TaperTo.X_PLUS : TaperTo.X_MINUS,
    tip: [0.5, 0.5],
    lean: [0, -0.015, 0.045],
  }), // his sides', lying back: standing out, they read as a hedgehog's spines
  HEAD_TUFT: Taper = { to: TaperTo.UP, tip: [0.5, 0.45], lean: [0, 0, 0.02] }, // his head's, small and swept back
  BOOT: Taper = { to: TaperTo.UP, tip: [0.85, 0.85] }, // his legs', widest at the paw: narrower at the top, it would sink into the leg
  brow = (side: number): Taper => ({ to: TaperTo.Z_MINUS, tip: [0.6, 0.5], lean: [side * 0.008, -0.008, 0] }); // out over an eye

/**
 * Bulten's body as boxes, nose towards -z and feet at y = 0, as the cats' parts are: a scruffy, wiry grey mutt, darker and
 * shaggier than the jägare's neat jämthund (docs/plans/npc-drafts/people-model.ts), short in the leg with a big head and
 * nose (taller legs and a chin beard read as a goat), bushy brows, whiskers, ragged tufts along his back, one ear half up
 * and one flopped, his fur tapering to soft points (src/game/box-part.ts). His red collar, in Plåt-Pelle's red, sits
 * below his jaw and wider than his head, so it shows from every side, with a brass nut for a tag: "bulten" is the bolt.
 * The tufts stick out at uneven heights on purpose: that is the scruff. His tail and his legs are parts of their own (dogTailParts, dogLegs), so the tail can wag and the legs swing. From the art-director agent's review (#1152).
 */
export function dogParts(): BoxPart[] {
  const coat = DOG_COAT,
    dark = '#45423e', // the darker grizzle on his back, ears and brows
    pale = GREY_BEARD; // his whiskers, brows and chest, gone grey-white: Plåt-Pelle's beard is the same grey
  return [
    [0.26, 0.24, 0.6, 0, 0.36, 0, coat], // body
    [0.27, 0.05, 0.42, 0, 0.495, 0.03, dark], // a darker back
    [0.06, 0.045, 0.05, -0.06, 0.5325, -0.2, dark, swept(0.04)], // small ragged tufts all along his back, at uneven heights, swept back
    [0.05, 0.04, 0.05, 0.05, 0.53, -0.12, coat, swept(0.04)],
    [0.07, 0.05, 0.06, -0.02, 0.535, -0.04, dark, swept(0.04)],
    [0.05, 0.045, 0.05, 0.07, 0.5325, 0.04, dark, swept(0.04)],
    [0.06, 0.04, 0.05, -0.06, 0.53, 0.1, coat, swept(0.04)],
    [0.07, 0.05, 0.06, 0.02, 0.535, 0.17, dark, swept(0.04)],
    [0.05, 0.045, 0.05, -0.03, 0.5325, 0.25, coat, swept(0.04)],
    [0.025, 0.04, 0.06, 0.135, 0.41, -0.12, coat, sideTuft(1)], // a few tufts down his sides, lying back against him, not quite the same on either side
    [0.025, 0.04, 0.06, 0.135, 0.37, 0.05, dark, sideTuft(1)],
    [0.025, 0.04, 0.06, 0.135, 0.42, 0.2, coat, sideTuft(1)],
    [0.025, 0.04, 0.06, -0.135, 0.38, -0.18, dark, sideTuft(-1)],
    [0.025, 0.04, 0.06, -0.135, 0.42, -0.02, coat, sideTuft(-1)],
    [0.025, 0.04, 0.06, -0.135, 0.37, 0.16, coat, sideTuft(-1)],
    [0.03, 0.07, 0.08, -0.14, 0.265, -0.12, coat, FRINGE], // the shaggy belly fringe, hanging in points
    [0.03, 0.065, 0.08, 0.14, 0.2675, -0.06, coat, FRINGE],
    [0.03, 0.075, 0.08, -0.14, 0.2625, 0.05, dark, FRINGE],
    [0.03, 0.07, 0.08, 0.14, 0.265, 0.13, coat, FRINGE],
    [0.03, 0.06, 0.08, -0.14, 0.265, 0.21, dark, FRINGE], // its tip 5 mm under his belly, not flush with it
    [0.2, 0.17, 0.06, 0, 0.32, -0.31, pale, { to: TaperTo.DOWN, tip: [0.7, 0.6], lean: [0, 0, -0.02] }], // shaggy chest,
    [0.1, 0.09, 0.05, 0.03, 0.225, -0.3, pale, { to: TaperTo.DOWN, tip: [0.4, 0.5], lean: [0, 0, -0.01] }], // ending ragged
    [0.27, 0.07, 0.14, 0, 0.47, -0.29, PELLE_RED], // the collar, wider than his head and below his jaw: seen all round
    [0.07, 0.06, 0.02, 0, 0.455, -0.37, '#a8843f'], // a brass nut for a tag,
    [0.025, 0.025, 0.005, 0, 0.455, -0.382, '#2e2e2e'], // its hole
    [0.25, 0.23, 0.22, 0, 0.6, -0.4, coat], // head, big for his size
    [0.04, 0.03, 0.035, -0.04, 0.725, -0.46, dark, HEAD_TUFT], // little tufts on top of his head, away from his ears
    [0.035, 0.025, 0.035, 0.025, 0.7225, -0.43, coat, HEAD_TUFT],
    [0.035, 0.03, 0.035, -0.07, 0.725, -0.38, coat, HEAD_TUFT],
    [0.04, 0.03, 0.035, 0, 0.725, -0.36, dark, HEAD_TUFT],
    [0.035, 0.025, 0.035, -0.035, 0.7225, -0.31, dark, HEAD_TUFT],
    [0.16, 0.1, 0.12, 0, 0.55, -0.56, coat], // muzzle, short and wide
    // whiskers drooping from the muzzle's sides, a moustache wider than long: no goat's beard
    ...mirrored([
      0.11,
      0.05,
      0.07,
      0.085,
      0.535,
      -0.57,
      pale,
      { to: TaperTo.X_PLUS, tip: [0.4, 0.4], lean: [0, -0.02, 0] },
    ]),
    // a shorter row of whiskers under the first, tufts hanging from the muzzle's sides and shaggy cheeks: beardy, all at the
    // sides, so still no goat's beard under his chin
    ...mirrored([
      0.07,
      0.035,
      0.05,
      0.075,
      0.51,
      -0.59,
      pale,
      { to: TaperTo.X_PLUS, tip: [0.4, 0.4], lean: [0, -0.015, 0] },
    ]),
    ...mirrored([0.05, 0.04, 0.05, 0.05, 0.485, -0.56, pale, { to: TaperTo.DOWN, tip: [0.5, 0.5] }]),
    ...mirrored([
      0.05,
      0.06,
      0.06,
      0.13,
      0.55,
      -0.46,
      coat,
      { to: TaperTo.X_PLUS, tip: [0.5, 0.5], lean: [0, -0.015, 0.01] },
    ]),
    [0.07, 0.05, 0.04, 0, 0.585, -0.635, '#141414'], // a big black nose, the clearest "dog"
    ...DOG_EYES, // as big as the cast's, to read at 10 m
    ...DOG_EYES.map(e => eyeGlint(e, TaperTo.Z_MINUS)),
    [0.09, 0.045, 0.05, -0.065, 0.68, -0.52, pale, brow(-1)], // bushy brows, jutting out a little over his eyes
    [0.09, 0.045, 0.05, 0.07, 0.685, -0.52, pale, brow(1)],
    // the left ear flopped, the right half up and folded over
    [0.04, 0.15, 0.08, -0.14, 0.58, -0.38, dark, { to: TaperTo.DOWN, tip: [0.6, 0.6], lean: [-0.02, 0, 0] }],
    [0.07, 0.07, 0.03, 0.095, 0.745, -0.36, dark, { to: TaperTo.UP, tip: [0.8, 0.8] }], // blunt: a point would read as a spike
    [0.07, 0.03, 0.06, 0.11, 0.775, -0.39, dark, { to: TaperTo.X_PLUS, tip: [0.4, 0.4], lean: [0, -0.02, 0] }],
  ];
}

/** His eyes. */
const DOG_EYES = mirrored([0.04, 0.04, 0.01, 0.06, 0.635, -0.515, '#141414']);

/** How high his legs turn, at the top of each, just inside his body (m). */
const DOG_HIP_Y = 0.26;
const HIP_STUB_M = 0.06; // how tall each leg's top is, centred on its hip, inside his body (m)

/** One of his legs: its boxes, placed on him as in dogParts, and its hip, where it turns (m). */
export interface DogLeg {
  boxes: BoxPart[];
  hip: { x: number; y: number; z: number };
}

/**
 * His four legs, each its own part so it can swing as he walks, trots and gallops (render/yard-dog-mesh.ts): front left
 * (−x, as he faces −z), front right, hind left and hind right, in the order a gait lists its legs
 * (render/four-legged-gait.ts). Each has the wiry, dirty furnishings round its lower leg, widest at the paw and not quite
 * the same on any two, and the front ones his big paws.
 */
export function dogLegs(): DogLeg[] {
  // a leg at (x, z) `w` wide, its furnishings `boot` (width, height, how high their middle is) and, in front, a paw
  const leg = (x: number, z: number, w: number, boot: readonly [number, number, number], paw: boolean): DogLeg => {
    const [bw, bh, by] = boot,
      boxes: BoxPart[] = [
        [w, DOG_HIP_Y, w, x, DOG_HIP_Y / 2, z, DOG_COAT],
        // the leg's top, carried on up into his body, a hair narrower so it sits inside his sides: a leg swung far back
        // would otherwise show its top corner below his belly
        [w - 0.01, HIP_STUB_M, w - 0.01, x, DOG_HIP_Y, z, DOG_COAT],
        [bw, bh, bw, x, by, z, DOG_LEG_RUST, BOOT],
      ];
    // a paw 5 mm past the furnishings' foot each side, where they reach it: as wide, their sides would z-fight
    if (paw) boxes.push([0.11, 0.03, 0.11, x, 0.015, z - 0.02, DOG_PAWS]);
    return { boxes, hip: { x, y: DOG_HIP_Y, z } };
  };
  return [
    leg(-0.085, -0.22, 0.08, [0.1, 0.1, 0.09], true),
    leg(0.085, -0.22, 0.08, [0.1, 0.12, 0.08], true),
    leg(-0.085, 0.22, 0.09, [0.11, 0.09, 0.1], false),
    leg(0.085, 0.22, 0.09, [0.11, 0.11, 0.09], false),
  ];
}

/** His tail, from its root at (0, 0, 0): it is drawn on a pivot at his rump, which turns it to wag. Shaggy at the end. */
export function dogTailParts(): BoxPart[] {
  return [
    [0.05, 0.05, 0.2, 0, 0.05, 0.1, DOG_COAT, { to: TaperTo.Z_PLUS, tip: [0.8, 0.8] }],
    [0.08, 0.07, 0.12, 0, 0.05, 0.22, '#45423e', { to: TaperTo.Z_PLUS, tip: [0.55, 0.6], lean: [0, 0.015, 0] }], // a brush, narrowing
    // scruffy tufts along it, swept towards its tip
    [0.03, 0.03, 0.04, 0, 0.085, 0.07, '#6f6b65', { to: TaperTo.UP, tip: [0.5, 0.5], lean: [0, 0, 0.02] }],
    [0.03, 0.03, 0.04, 0.035, 0.055, 0.17, '#45423e', { to: TaperTo.X_PLUS, tip: [0.5, 0.5], lean: [0, 0, 0.02] }],
    [0.03, 0.03, 0.04, 0, 0.085, 0.15, '#45423e', { to: TaperTo.UP, tip: [0.5, 0.5], lean: [0, 0, 0.02] }],
  ];
}
/** Where his tail's root is on his body (m). */
export const DOG_TAIL_AT = { y: 0.46, z: 0.3 } as const;
