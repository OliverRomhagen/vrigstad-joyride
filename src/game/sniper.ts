// Prickskytt, the gun club's marksman exercise (sim/sniper-mission.ts): you up the scaffold on the church tower with
// the club's Älgstudsare lent (Kaparen brings his Tysta Tora), and the club's Halmgubbar as a party at Vrigstad Värdshus below. This runs it in
// the village: the street's people, the traffic and the police out of the way while it is on, as the arena does; the
// party's gubbar walked and turned; what each funktionär and guest sees and hears, by the senses' own sight and noise;
// the alarm; and the verdict. `prickskytt` starts it (the mode and the gateway at the scaffold's foot run that),
// `prickskytt again` lays it out anew, and `prickskytt off`, or walking away from the church, ends it.
// Plain data and rules, no three.js or DOM: the party's bodies are the crowd's fighters, which the crowd draws.
import { wrap } from '#world/math';
import type { Look } from './appearance-colours';
import { type Car, CarMode } from './cars';
import { type Commands, refuse } from './commands';
import { wrecked } from './health';
import type { Crowd, Npc } from './pedestrians';
import { isUtslagen, newFighter, Team } from './sim/fighter';
import type { ModeSetup, SetupValues } from './sim/mode-setup';
import { newPatrolDrive, PATROL_BRAKE_MS2, type PatrolDrive, type PatrolRoute, stepPatrol } from './sim/patrol';
import {
  type ClearLine,
  fillEye,
  NoiseKind,
  NoiseSource,
  type Noises,
  newEye,
  newHeardNoise,
  newSightTarget,
  SightPose,
  visibleShare,
} from './sim/senses';
import {
  ALARM_FREEZE_S,
  ARRIVAL_FLEE_MS,
  ARRIVAL_MS,
  ARRIVE_M,
  arrivalLeftM,
  coverRunFrom,
  DOOR_OUT_M,
  FLEE_NEAR_M,
  GUARD_SENSES,
  GUEST_SENSES,
  headingTo,
  type Mission,
  MissionRating,
  MissionState,
  newRound,
  newWatch,
  PARKED_BELOW_MS,
  PARTY_HP,
  PAST_NOSE_M,
  type PartyGuest,
  PartyRole,
  type Round,
  RUN_MS,
  ratingOf,
  type Sensed,
  stepRound,
  stepWatch,
  sweepHeading,
  VARDSHUSET,
  WALK_MS,
  type Watch,
  WatchState,
} from './sim/sniper-mission';
import { WeaponId } from './sim/weapon-id';
import type { GameState } from './state';

/** walking further than this from where you lie ends the exercise (m): off past the churchyard, the inn's far side */
const LEAVE_M = 260;
/** how fast a gubbe turns to where he faces (1/s) */
const TURN_K = 5;
/** how far a painted gubbe's fall is heard, by a hearScale of 1 (m): a thud on the paving */
const FALL_NOISE_M = 8;
/**
 * a painted gubbe lies on the ground: he is looked at as someone in a car sunk this far (m), so the sight's one point
 * (a cabin's at 1.2, senses.ts) falls on his body lying there, at 0.4, and counts for all of him: a low table hiding a
 * lower point can't hide him whole
 */
const LYING_SINK_M = 0.8;
/**
 * you on the scaffold are a figure against the sky: seen as if this lit at least (0 dark … 1 day), so after dark the
 * funktionärer still see you there out to half their day sight, rather than only from under the tower
 */
const SKYLINE_LIGHT = 0.5;
/** each watcher thinks once in this many steps, in turn (15 a second at 60): his senses cost rays, his mind dwell */
const THINK_EVERY = 4;
/** the most painted gubbar a watcher looks at for in a step, in the party's order: what is cast stays bounded */
const DOWN_LOOKS_MAX = 4;
/** a source id no noise has: a funktionär hears every noise, yours and the falls' (NoiseSource.NONE) alike */
const IGNORE_NONE = -2;
/** at the start nobody sees you for this long (s), even past a shot heard: time to find the party before anyone looks up */
const START_GRACE_S = 5;
/** until a verdict's toast goes (s) */
const LINE_S = 4;
/** won or lost, the end screen opens this long after (s): time to see him fall, or the verdict's toast, as the arena's */
const OVER_MENU_S = 2;
/** a screen already open (the console), the end screen tries again this often (s) */
const OVER_RETRY_S = 0.5;

/**
 * the party's clothes: the guests in the club's old overalls in blues, greens and greys (as the arena's), the funktionärer
 * in yellow vests, and Målgubben red from head to toe, the only red at the party, so 150 m off through the scope he is
 * the one red figure: a red cap alone was a few pixels, and a reddish-brown guest was shot for him
 */
const GUEST_LOOKS: readonly Look[] = [
  { shirt: '#3c5a86', pants: '#3c5a86', hair: '#d8b45a' },
  { shirt: '#6d6f73', pants: '#3a3a40', hair: '#d8b45a' },
  { shirt: '#5c6b3a', pants: '#2b3a55', hair: '#c9a35a' },
];
const GUARD_LOOK: Look = { shirt: '#e3c22a', pants: '#2f3440', hair: '#d8b45a' };
const TARGET_LOOK: Look = { shirt: '#c41e24', pants: '#8e1418', hair: '#c41e24' };
/** his car's paint: the Volvo's own wine red, as near his red as its paints come */
const TARGET_CAR_COLOUR = '#7a2530';

const START_LINE = `Målgubben, the straw man all in red, is on his way to the inn in his red Volvo. Paint him once he is out, before he gets away. The funktionärer in yellow vests hear every shot and look up here, and the rail hides nobody: a suppressor keeps them looking elsewhere. Paint them too, if nobody sees.`;
const ALARM_LINE = 'Larm! Målgubben springer mot farstun!';
/** the alarm while he still drives: his car splattered, or a funktionär who saw you */
const ALARM_DRIVING_LINE = 'Larm! Målgubben trampar gasen i botten!';
const LOST_LINE = 'Målgubben kom undan.';
const WON_LINES: Readonly<Record<MissionRating, string>> = {
  [MissionRating.TYST]: 'Målgubben ä målad, å ingen märkte nåt. Tyst å fint!',
  [MissionRating.REN]: 'Målgubben ä målad, fast larmet gick.',
  [MissionRating.SLARVIG]: 'Målgubben ä målad, men du målade gästerna å. Slarvigt.',
};
const END_LINE = 'The exercise is over: the village is back.';
/** the end screen's heading, by how it went: the verdict once won, or that he got away */
const OVER_TITLES: Readonly<Record<MissionRating, string>> = {
  [MissionRating.TYST]: 'Målgubben painted, and nobody noticed',
  [MissionRating.REN]: 'Målgubben painted, though the alarm went',
  [MissionRating.SLARVIG]: 'Målgubben painted, and guests with him',
};
const LOST_TITLE = 'Målgubben got away';

/** Why `prickskytt` didn't start it. */
const SNIPER_REFUSAL = {
  NOT_STARTED: 'not-started',
  IN_ROOM: 'in-room',
  WANTED: 'wanted',
  ARENA_ON: 'arena-on',
  NOT_ON: 'not-on',
} as const;
const SNIPER_OFF = 'off',
  SNIPER_AGAIN = 'again';

/** What the exercise reads from the rest of the game. The getters are read when used. */
export interface SniperDeps {
  commands: Pick<Commands, 'register'>;
  crowd: Pick<Crowd, 'addFighter' | 'removeFighter'>;
  /** where you stand, and your feet's height over the ground there (m) */
  player: { readonly x: number; readonly z: number; readonly y: number };
  /** where you are: the car you drive, else you on foot, whose `player` stays where you got in */
  readonly you: { readonly x: number; readonly z: number };
  groundAt(x: number, z: number): number;
  /** whether you stand on the scaffold's planks, up in the sky's light */
  readonly onPerch: boolean;
  /** puts you on foot on the scaffold at (x, z), facing h */
  standOnPerch(x: number, z: number, h: number): void;
  /** the noises the funktionärer hear: a shot, and a gubbe's fall, which this raises */
  noises: Pick<Noises, 'clearestHeard' | 'raise' | 'newestSerial'>;
  /** the line of sight from `n`'s eyes, as the witnesses' (sight world: houses, roofs, hedges), past his own body */
  clearLineFrom(n: Npc): ClearLine;
  /** how lit a spot is, 0 dark … 1 day */
  lightAt(x: number, z: number): number;
  game: Pick<GameState, 'started' | 'titleCardT'>;
  cars: readonly Car[];
  removeCar(c: Car): void;
  /** adds Målgubben's car, a Volvo 240 painted `colour`, standing at (x, z) facing `h`, driven by the game (CarMode.CREW) */
  addCar(x: number, z: number, h: number, colour: string): Car;
  /** a car moved outside the driving model: draw it where it now is */
  placeCar(c: Car): void;
  spawnTraffic(): void;
  wanted: { readonly stars: number; clear(): void };
  /** the gun club's loan (as the arena's): what of `kit` you don't own lent, `out` in your hands; all back at the end */
  weapons: {
    lendKit(kit: readonly string[], out: string | null): void;
    returnKit(): void;
    canLend(item: string): boolean;
  };
  toast(msg: string, secs?: number): void;
  /** ?lab=multiplayer: emptying the village for one player would leave the others' out of step */
  readonly inRoom: boolean;
  /** whether the arena is on, which has the village to itself already */
  readonly arenaOn: boolean;
  /** looking from your own eyes: on for the exercise, since behind you the camera would stand inside the tower */
  firstPerson: { readonly chosen: boolean; choose(on: boolean): void };
  /** the exercise is over, however it ended: its gateway's mode ends with it. `wasAsked`: you left it (`prickskytt off`) */
  ended(wasAsked: boolean): void;
  /** opens the arena's mode screen (ModeSetupScreen.open), here with no fields: Try again or Leave. False when another screen is open */
  openSetup(setup: ModeSetup, values: SetupValues): boolean;
  /** whether a window or screen is open (the console, the tune panel): the end screen waits for it */
  anyPanelOpen(): boolean;
}

/** Someone at the party, as it runs: their body, their round, and a watcher's mind. */
interface Partygoer {
  spec: PartyGuest;
  n: Npc;
  round: Round;
  watch: Watch;
  /** painted down: lying there for the rest of the exercise */
  isDown: boolean;
  /** where he stood a step ago, so his legs swing as far as he went */
  lastX: number;
  lastZ: number;
  /** the noise serial he has heard up to */
  heardUpTo: number;
}

/** The exercise's state for the test hook and the HUD: what stands, the verdict once won, and who is up. */
export interface SniperReport {
  readonly state: MissionState;
  readonly rating: MissionRating | null;
  readonly painted: number;
  readonly suspicious: number;
}

export class Sniper {
  private isOn = false;
  /** first person was already chosen as the exercise started: it stays on as it ends */
  private wasFirstPerson = false;
  private mission: Mission = VARDSHUSET;
  private party: Partygoer[] = [];
  private stateNow: MissionState = MissionState.CALM;
  private rating: MissionRating | null = null;
  private wasAlarmed = false;
  /** guests painted: the funktionärer are fair game, a guest isn't */
  private guestsPainted = 0;
  private t = 0;
  /** steps since the party was laid out, which sets whose turn it is to think */
  private steps = 0;
  /** until the funktionärer can see you at all (s): START_GRACE_S from the start */
  private graceS = 0;
  /** where on the mission's coverRun Målgubben runs to, once the alarm is out; -1 before */
  private coverRunI = -1;
  /** at the alarm, how long Målgubben stands frozen yet before he runs (s) */
  private frozenS = 0;
  /** won or lost, until the end screen opens (s); -1 with none to open */
  private overMenuS = -1;
  private trafficTaken = 0;
  /** Målgubben's car, from the start until the exercise ends; parked once he is out */
  private car: Car | null = null;
  private drive: PatrolDrive = newPatrolDrive();
  /** the alarm caught him driving, far enough out to turn: back along his way in (away), and gone at its end */
  private isFleeing = false;
  private away: PatrolRoute = [];
  /** on his way in: 0 in the car, 1 and 2 out and round its nose (pastNose), 3 on his round */
  private arrivalStep = 0;
  /** the point ahead of the parked car's nose he walks to before his round */
  private readonly pastNose = [
    { x: 0, z: 0 },
    { x: 0, z: 0 },
  ];
  private readonly eye = newEye();
  private readonly target = newSightTarget();
  private readonly heard = newHeardNoise();
  private readonly sensed: Sensed = { youShare: 0, downShare: 0, heard: null };

  constructor(private readonly g: SniperDeps) {
    g.commands.register('prickskytt', {
      help: 'the gun club’s marksman exercise, from the scaffold up the church tower',
      details:
        'Puts you on the scaffold up the church tower with the Älgstudsare lent (Kaparen has his Tysta Tora), and lays out Halmgubbens ' +
        'dag at Vrigstad Värdshus: guests and three funktionärer in yellow vests. Målgubben, all in red, comes up ' +
        'Värdshusvägen in his Volvo, parks at the inn and walks his round. Paint him. Nobody watches the tower until a funktionär hears a shot or a fall and looks where it ' +
        'came from; one who sees you then, or a painted gubbe lying there, sounds the alarm, and Målgubben stands a ' +
        'moment, then runs for the porch. The rail hides nobody, crouched or not. Splatter his car and he knows at once. ' +
        'No traffic, people or police while it is on. Won or lost, a screen offers Try again or Leave. prickskytt again ' +
        'lays it out anew; prickskytt off, or walking away from the church, ends it.',
      examples: ['prickskytt', 'prickskytt again', 'prickskytt off'],
      run: words => {
        const word = words[0]?.toLowerCase();
        if (word === SNIPER_OFF) {
          if (!this.isOn) return refuse(SNIPER_REFUSAL.NOT_ON, 'The exercise is not on.');
          this.end(true);
          return END_LINE;
        }
        if (!g.game.started) return refuse(SNIPER_REFUSAL.NOT_STARTED, 'Press Start first.');
        if (g.inRoom) return refuse(SNIPER_REFUSAL.IN_ROOM, 'The exercise is for one player, not in a room.');
        if (g.wanted.stars > 0 && !this.isOn) return refuse(SNIPER_REFUSAL.WANTED, 'Lose the police first.');
        if (g.arenaOn) return refuse(SNIPER_REFUSAL.ARENA_ON, 'Leave the arena first.');
        this.start(word === SNIPER_AGAIN || this.isOn);
        return `${this.mission.label}: paint Målgubben, all in red.`;
      },
    });
  }

  /** Whether the exercise is on: the village's people, traffic and police kept away. */
  get on() {
    return this.isOn;
  }

  /** For the test hook and the HUD: null while it is off. */
  get report(): SniperReport | null {
    if (!this.isOn) return null;
    let painted = 0,
      suspicious = 0;
    for (const p of this.party) {
      if (p.isDown) painted++;
      if (p.watch.state === WatchState.SUSPICIOUS) suspicious++;
    }
    return { state: this.stateNow, rating: this.rating, painted, suspicious };
  }

  /** One step: the police kept off, the party walked, each watcher's senses, and the alarm and the verdict. */
  step(dt: number) {
    const { g } = this;
    if (!this.isOn) return;
    const { perch } = this.mission;
    if (Math.hypot(g.you.x - perch.x, g.you.z - perch.z) > LEAVE_M) {
      this.end();
      if (g.game.titleCardT <= 0) g.toast(END_LINE, LINE_S);
      return;
    }
    if (g.arenaOn) {
      // a guard: `arena` refuses while the exercise is on (ArenaDeps.sniperOn), but were it ever on over it, it has the
      // village to itself and its loan took the rifles back, so the exercise steps aside without handing them back
      this.end(false, true);
      return;
    }
    if (g.wanted.stars > 0) g.wanted.clear(); // straw and paint: nothing here is a crime
    if (this.overMenuS >= 0) {
      this.overMenuS -= dt;
      if (this.overMenuS < 0 && !this.openOver()) this.overMenuS = OVER_RETRY_S;
    }
    this.t += dt;
    this.graceS = Math.max(0, this.graceS - dt);
    this.stepArrival(dt);
    for (const p of this.party) this.stepDown(p);
    for (const p of this.party) if (!p.isDown) this.stepMove(p, dt);
    this.steps++;
    if (this.stateNow === MissionState.CALM)
      for (let i = 0; i < this.party.length; i++) {
        const p = this.party[i]!;
        if (!p.isDown && !p.n.down && (i + this.steps) % THINK_EVERY === 0) this.stepSenses(p, dt * THINK_EVERY);
      }
  }

  private start(isAnew: boolean) {
    const { g } = this;
    if (!this.isOn) {
      this.isOn = true;
      this.wasFirstPerson = g.firstPerson.chosen; // put back as it ends
      g.wanted.clear();
      for (let i = g.cars.length - 1; i >= 0; i--) {
        const c = g.cars[i];
        if (c.mode !== CarMode.AI) continue;
        g.removeCar(c);
        this.trafficTaken++;
      }
      // the club's Älgstudsare, whose shot is heard at the inn; Tysta Tora, its suppressed kin, is Kaparen's own and
      // nobody else's (OWN_WEAPONS in pickadoll.ts), so it is only in his hands, first. It is lent as you last built it
      // at the gun bench (Pickadoll.fit): one you fitted a suppressor to is unheard here too, a way to play it
      const kit = [WeaponId.TYSTA_TORA, WeaponId.ALGSTUDSARE].filter(w => g.weapons.canLend(w));
      g.weapons.lendKit(kit, kit[0] ?? null);
    } else if (!isAnew) return;
    this.lay();
    const { perch } = this.mission;
    g.standOnPerch(perch.x, perch.z, perch.h);
    g.firstPerson.choose(true);
    g.toast(START_LINE, LINE_S + 2);
  }

  // the party laid out anew: everyone at their first stop, nobody painted, nobody alarmed
  private lay() {
    const { g } = this;
    while (this.party.length) g.crowd.removeFighter(this.party.pop()!.n);
    this.stateNow = MissionState.CALM;
    this.rating = null;
    this.wasAlarmed = false;
    this.guestsPainted = 0;
    this.t = 0;
    this.graceS = START_GRACE_S;
    this.coverRunI = -1;
    this.frozenS = 0;
    this.overMenuS = -1;
    this.steps = 0;
    this.arrivalStep = 0;
    this.dropCar();
    const route = this.mission.arrival,
      [ax, az] = route[0]!,
      [bx, bz] = route[1]!;
    this.car = g.addCar(ax, az, headingTo(bx - ax, bz - az), TARGET_CAR_COLOUR);
    this.drive = newPatrolDrive();
    this.isFleeing = false;
    this.away = [...route].reverse();
    let guests = 0;
    for (const spec of this.mission.party) {
      if (spec.role === PartyRole.TARGET) continue; // he comes by car (stepArrival)
      const s = spec.stops[0]!,
        look = spec.role === PartyRole.GUARD ? GUARD_LOOK : GUEST_LOOKS[guests++ % GUEST_LOOKS.length]!,
        h = s.h ?? (spec.sweep ? sweepHeading(spec.sweep, 0, spec.sweepAt) : 0);
      this.party.push({
        spec,
        n: g.crowd.addFighter(s.x, s.z, h, look, newFighter(Team.TARGETS, PARTY_HP, true)),
        round: newRound(),
        watch: newWatch(),
        isDown: false,
        lastX: s.x,
        lastZ: s.z,
        heardUpTo: g.noises.newestSerial,
      });
    }
  }

  /** Your shot met a car: his, while he is still in it, and he knows he is shot at, whether or not anyone heard it. */
  carShot(c: Car) {
    if (!this.isOn || c !== this.car || this.arrivalStep > 0 || this.stateNow !== MissionState.CALM) return;
    this.raiseAlarm();
  }

  // the alarm: Målgubben runs for cover after a moment's stare; still driving, he stops and runs near the inn, else turns
  // and drives off (stepArrival)
  private raiseAlarm() {
    if (this.stateNow !== MissionState.CALM) return; // a second watcher in the same step: he is already turned round
    this.stateNow = MissionState.ALARM;
    this.wasAlarmed = true;
    this.frozenS = ALARM_FREEZE_S;
    const { car, drive } = this;
    if (this.arrivalStep > 0 || !car) {
      this.g.toast(ALARM_LINE, LINE_S);
      return;
    }
    const route = this.mission.arrival;
    if (arrivalLeftM(route, drive.leg, drive.t) < FLEE_NEAR_M) {
      // nearly there: he stops where he is, out, and runs for it (getOut tells the farstun line)
      car.v = 0;
      car.engineOff = true;
      this.getOut(car);
      return;
    }
    // out on the road: he turns and drives off the way he came, from a stop, on the other side of it
    const legM = Math.hypot(
      route[drive.leg + 1]![0] - route[drive.leg]![0],
      route[drive.leg + 1]![1] - route[drive.leg]![1],
    );
    this.drive = { ...newPatrolDrive(route.length - 2 - drive.leg), t: legM - drive.t, first: false };
    this.isFleeing = true;
    this.g.toast(ALARM_DRIVING_LINE, LINE_S);
  }

  // Målgubben's car on its way in: up the road to the inn, braking to stand at its end; there he gets out
  private stepArrival(dt: number) {
    const { car, drive } = this;
    if (!car) return;
    if (car.mode !== CarMode.CREW) {
      // you took it: it is yours now, never driven or taken away by the exercise, and he gets out where it stands
      this.car = null;
      if (this.arrivalStep === 0) this.getOut(car);
      return;
    }
    if (this.arrivalStep > 0) return;
    if (wrecked(car)) {
      // shot to a wreck on the way: it stops where it is, and he gets out
      car.v = 0;
      car.engineOff = true;
      this.getOut(car);
      return;
    }
    const route = this.isFleeing ? this.away : this.mission.arrival,
      leftM = arrivalLeftM(route, drive.leg, drive.t),
      // brake for the end of the road, as hard as the patrol brakes for what stands in its way
      isBraking = leftM <= (drive.v * drive.v) / (2 * PATROL_BRAKE_MS2) + ARRIVE_M;
    if (isBraking && drive.v < PARKED_BELOW_MS) {
      car.v = 0;
      car.engineOff = true;
      this.g.placeCar(car);
      if (!this.isFleeing) this.getOut(car);
      else if (this.stateNow === MissionState.ALARM) {
        // back where he came from, and away: he never got out, and his car goes with him
        this.dropCar();
        this.stateNow = MissionState.FAILED;
        this.g.toast(LOST_LINE, LINE_S + 2);
        this.overMenuS = OVER_MENU_S;
      }
      return;
    }
    stepPatrol(
      car,
      drive,
      route,
      isBraking,
      dt,
      false,
      this.stateNow === MissionState.ALARM ? ARRIVAL_FLEE_MS : ARRIVAL_MS,
    );
    this.g.placeCar(car);
  }

  // his car taken away, unless you took it, which leaves it yours
  private dropCar() {
    if (this.car?.mode === CarMode.CREW) this.g.removeCar(this.car);
    this.car = null;
  }

  // out of the parked car at the driver's door, on the left, to walk round its nose to his round
  private getOut(car: Car) {
    const spec = this.mission.party.find(p => p.role === PartyRole.TARGET)!,
      fx = Math.sin(car.h),
      fz = -Math.cos(car.h),
      // the car's left, facing along it (x east, z south)
      lx = fz,
      lz = -fx,
      x = car.x + lx * DOOR_OUT_M,
      z = car.z + lz * DOOR_OUT_M;
    // ahead of its nose on the driver's side, then on the other: the inn lies on that side
    for (const [i, side] of [
      [0, 1],
      [1, -1],
    ] as const) {
      this.pastNose[i]!.x = car.x + fx * PAST_NOSE_M + lx * DOOR_OUT_M * side;
      this.pastNose[i]!.z = car.z + fz * PAST_NOSE_M + lz * DOOR_OUT_M * side;
    }
    this.arrivalStep = 1;
    if (this.stateNow === MissionState.ALARM) {
      // the alarm went while he drove: warned all the way in, he runs for it at once
      this.frozenS = 0;
      this.g.toast(ALARM_LINE, LINE_S);
    }
    this.party.push({
      spec,
      n: this.g.crowd.addFighter(x, z, car.h, TARGET_LOOK, newFighter(Team.TARGETS, PARTY_HP, true)),
      round: newRound(),
      watch: newWatch(),
      isDown: false,
      lastX: x,
      lastZ: z,
      heardUpTo: this.g.noises.newestSerial,
    });
  }

  // `isTakenOver`: the arena started over it, and keeps the village and the loan as they are
  private end(wasAsked = false, isTakenOver = false) {
    const { g } = this;
    if (!this.isOn) return;
    this.isOn = false;
    while (this.party.length) g.crowd.removeFighter(this.party.pop()!.n);
    this.dropCar();
    if (isTakenOver) this.trafficTaken = 0;
    else {
      for (; this.trafficTaken > 0; this.trafficTaken--) g.spawnTraffic();
      g.weapons.returnKit();
    }
    if (!this.wasFirstPerson) g.firstPerson.choose(false);
    g.ended(wasAsked);
  }

  /** The end screen, won or lost: Try again lays it out anew, Leave ends it. False while another screen is open. */
  private openOver(): boolean {
    if (this.g.anyPanelOpen()) return false; // not over the console, or what is typed in it would go
    return this.g.openSetup(
      {
        title: this.rating ? OVER_TITLES[this.rating] : LOST_TITLE,
        command: `prickskytt ${SNIPER_AGAIN}`,
        start: 'Try again',
        leave: 'Leave the exercise',
        leaveLine: `prickskytt ${SNIPER_OFF}`,
        fields: [],
      },
      {},
    );
  }

  // a gubbe just painted down: the verdict if it was Målgubben, else one more painted; and the thud of his fall
  private stepDown(p: Partygoer) {
    if (p.isDown || !p.n.fighter || !isUtslagen(p.n.fighter)) return;
    p.isDown = true;
    this.g.noises.raise(p.n.x, p.n.z, FALL_NOISE_M, NoiseKind.LANDING, NoiseSource.NONE);
    if (p.spec.role !== PartyRole.TARGET) {
      if (p.spec.role === PartyRole.GUEST) this.guestsPainted++;
      return;
    }
    if (this.stateNow === MissionState.WON || this.stateNow === MissionState.FAILED) return;
    this.stateNow = MissionState.WON;
    this.rating = ratingOf(this.wasAlarmed, this.guestsPainted);
    this.g.toast(WON_LINES[this.rating], LINE_S + 2);
    this.overMenuS = OVER_MENU_S;
  }

  private stepMove(p: Partygoer, dt: number) {
    const { n, spec } = p,
      f = n.fighter;
    if (n.down || (f && f.flinchS > 0)) return; // knocked or stumbling from a hit that didn't paint him down
    let want: number | null;
    if (spec.role === PartyRole.TARGET && this.stateNow === MissionState.FAILED) return; // in cover: he stays there
    if (
      spec.role === PartyRole.TARGET &&
      this.arrivalStep > 0 &&
      this.arrivalStep <= this.pastNose.length &&
      this.stateNow !== MissionState.WON &&
      !(this.stateNow === MissionState.ALARM && this.frozenS > 0)
    ) {
      // just out of his car: round its nose before he turns for the party, or for cover at a run with the alarm out
      const to = this.pastNose[this.arrivalStep - 1]!,
        dx = to.x - n.x,
        dz = to.z - n.z,
        d = Math.hypot(dx, dz),
        step = Math.min(d, (this.stateNow === MissionState.ALARM ? RUN_MS : WALK_MS) * dt);
      if (d <= ARRIVE_M) this.arrivalStep++;
      else {
        n.x += (dx / d) * step;
        n.z += (dz / d) * step;
      }
      want = headingTo(dx, dz);
    } else if (spec.role === PartyRole.TARGET && this.stateNow === MissionState.ALARM && this.frozenS > 0) {
      // the alarm just went: he stands, looking for where the shot came from, a last chance at a still target
      this.frozenS -= dt;
      const { perch } = this.mission;
      want = headingTo(perch.x - n.x, perch.z - n.z);
    } else if (spec.role === PartyRole.TARGET && this.stateNow === MissionState.ALARM) {
      // along his way to cover, from the stop on it nearest him, and the exercise failed at its end
      const { coverRun } = this.mission,
        last = coverRun[coverRun.length - 1]!;
      if (this.coverRunI < 0) this.coverRunI = coverRunFrom(coverRun, n.x, n.z);
      const s = coverRun[this.coverRunI]!,
        dx = s.x - n.x,
        dz = s.z - n.z,
        d = Math.hypot(dx, dz);
      if (d <= ARRIVE_M && s === last) {
        this.stateNow = MissionState.FAILED;
        this.g.toast(LOST_LINE, LINE_S + 2);
        this.overMenuS = OVER_MENU_S;
        return;
      }
      if (d <= ARRIVE_M) this.coverRunI++;
      const step = Math.min(d, RUN_MS * dt);
      if (d > 1e-6) {
        n.x += (dx / d) * step;
        n.z += (dz / d) * step;
      }
      want = headingTo(dx, dz);
    } else want = stepRound(n, p.round, spec.stops, WALK_MS, dt);
    if (spec.sweep) {
      const { perch } = this.mission,
        w = p.watch;
      want =
        this.stateNow === MissionState.ALARM
          ? headingTo(perch.x - n.x, perch.z - n.z) // they know where you are
          : w.state === WatchState.SUSPICIOUS
            ? headingTo(w.heardX - n.x, w.heardZ - n.z)
            : sweepHeading(spec.sweep, this.t, spec.sweepAt);
    }
    if (want !== null) n.h = wrap(n.h + wrap(want - n.h) * Math.min(1, dt * TURN_K));
    const moved = Math.hypot(n.x - p.lastX, n.z - p.lastZ);
    if (moved > 1e-3 && moved < 1) n.phase += moved * 2.1; // the legs swing as a walker's (pedestrians.ts)
    p.lastX = n.x;
    p.lastZ = n.z;
  }

  // what a funktionär or a guest senses this step, and the alarm if he saw enough
  private stepSenses(p: Partygoer, dt: number) {
    const { g } = this,
      { n, spec } = p,
      isGuard = spec.role === PartyRole.GUARD;
    if (spec.role === PartyRole.TARGET) return;
    const senses = isGuard ? GUARD_SENSES : GUEST_SENSES,
      clearLine = g.clearLineFrom(n),
      eye = fillEye(this.eye, senses, n.x, n.z, n.h, g.groundAt(n.x, n.z)),
      sensed = this.sensed,
      target = this.target;
    // you, from your feet up: the scaffold's rail is only a rail, and hides nobody, crouched or not
    const isHidden = this.graceS > 0;
    sensed.youShare = 0;
    // nobody looks for a marksman up the church tower until something he heard turned him: a shot turns him up here,
    // a fall to the gubbe lying there, past which he sees you only if the tower is in his view
    if (isGuard && !isHidden && p.watch.state === WatchState.SUSPICIOUS) {
      target.x = g.player.x;
      target.z = g.player.z;
      target.baseY = g.groundAt(g.player.x, g.player.z) + g.player.y;
      target.pose = SightPose.STANDING;
      const light = g.lightAt(target.x, target.z);
      sensed.youShare = visibleShare(
        eye,
        senses,
        target,
        g.onPerch ? Math.max(light, SKYLINE_LIGHT) : light,
        clearLine,
      );
    }
    // the painted gubbar lying there, the first few in the party's order
    sensed.downShare = 0;
    let looks = 0;
    for (const o of this.party) {
      if (!o.isDown || looks++ >= DOWN_LOOKS_MAX) continue;
      target.x = o.n.x;
      target.z = o.n.z;
      target.baseY = g.groundAt(o.n.x, o.n.z) - LYING_SINK_M;
      target.pose = SightPose.IN_CAR;
      sensed.downShare = Math.max(
        sensed.downShare,
        visibleShare(eye, senses, target, g.lightAt(o.n.x, o.n.z), clearLine),
      );
    }
    // a funktionär hears what is new since he last listened: the Älgstudsare's shot, a fall
    sensed.heard = null;
    if (isGuard) {
      if (g.noises.clearestHeard(n.x, n.z, senses.hearScale, IGNORE_NONE, this.heard, p.heardUpTo))
        sensed.heard = this.heard;
      p.heardUpTo = g.noises.newestSerial;
    }
    if (stepWatch(p.watch, sensed, dt) === WatchState.ALARMED) this.raiseAlarm();
  }
}
