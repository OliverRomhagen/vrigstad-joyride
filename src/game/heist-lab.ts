// The night heist (?lab=heist, #1722): at night, steal Ängeln from the vault behind Gamla Bankgården and get out to
// Ägostigen, past two police cars on their rounds that see you only where you're lit. Each patrol looks with the police's
// eyes (sim/police-sight.ts); one that is sure it's you joins the chase with a star, and the chase takes over. Running is
// heard, and so is a street lamp shot out. Caught, and Ängeln goes back. The plan and the rounds are in sim/bank-heist.ts;
// what the player sees of it is heist-hud.ts and render/heist-props.ts. No three.js or DOM here.
import type { Car } from './cars';
import { lightAt } from './light-at';
import { outOfChase, type Wanted } from './police';
import { BANK_HEIST, PATROLS } from './sim/bank-heist';
import {
  abandonHeist,
  atHeistStart,
  caughtInHeist,
  HeistEvent,
  HeistPhase,
  type HeistState,
  heistRunning,
  newHeist,
  noteSeen,
  resetHeist,
  startHeist,
  stepHeist,
} from './sim/heist';
import { inPatrolWay, newPatrolDrive, type PatrolDrive, type PatrolRoute, stepPatrol } from './sim/patrol';
import { SurfaceKind } from './sim/physics-world';
import {
  fillPoliceEye,
  NIGHT_DARK,
  newPoliceEyes,
  type PoliceEyes,
  PoliceMode,
  stepPoliceEyes,
} from './sim/police-sight';
import {
  type ClearLine,
  NOISE_RADIUS_M,
  NoiseKind,
  NoiseSource,
  Noises,
  newEye,
  newSightTarget,
  SightPose,
} from './sim/senses';
import type { StreetLamps } from './street-lamps';
import type { Waypoint } from './waypoint';

/** an ended heist, escaped or caught, shows how it ended this long, then is set up again (s) */
const ENDED_SHOWN_S = 10;
/** on foot faster than this you run, and are heard (m/s): a walk is 4.6 (player.ts) */
const SPRINT_FROM_MS = 5;
/** running is heard at most this often (s): one noise a stride or so, not one a step */
const SPRINT_NOISE_EVERY_S = 0.5;
/** a shot that lands this near a lamp's head, along the ground (m), breaks it … */
const LAMP_SHOT_M = 2;
/** … if it hit the lamp itself, or landed at least this high above the ground (m): a lamp's head, not the pavement under it */
const LAMP_HEAD_MIN_M = 2.5;
/** with the chase full, a patrol that radioed you in waits this long before it can again (s): one call, not one a second */
const RADIO_AGAIN_S = 15;

// what a patrol says: a shout once it is sure it's you, a mutter as it starts to wonder
const SHOUT = '”Stopp där! Ja ser dej, ja ä inte blind!”';
const MUTTER = '”Va va dä där?”';
/** what a patrol says to someone it is sure of who hasn't taken anything yet: a word, not a star */
const SEND_HOME = '”Hörru, va gör du ute så här sent? Gå hem nu!”';

/** why a heist was given up, said by the toast and the HUD's objective alike */
const AbandonWhy = { DAWN: 'Dawn.', LEFT: 'You left.' } as const;

/** What the heist reads from the game, and the few things it does to it. Getters are read when used. */
export interface HeistLabDeps {
  /** adds a police car to the world, standing at (x, z) facing `h` */
  spawnPolice(x: number, z: number, h: number): Car;
  removeCar(c: Car): void;
  /** a car moved outside the driving model: draw it where it now is */
  placeCar(c: Car): void;
  wanted: Pick<Wanted, 'addStar' | 'join' | 'police'>;
  /** the map's waypoint: the heist points it at the vault, then at the bike */
  waypoint: Pick<Waypoint, 'set' | 'clear' | 'current'>;
  /** the street lamps, and the clock's dark they keep (never ?lights='s, so a test parameter can't make it night) */
  lamps: Pick<StreetLamps, 'lampLightAt' | 'lampNear' | 'breakLamp' | 'dark'>;
  readonly cars: readonly Car[];
  /** the game has started: the title screen is gone */
  readonly started: boolean;
  /** where you are: you on foot, or the car you drive */
  readonly you: { readonly x: number; readonly z: number };
  /** how fast you move (m/s) */
  readonly speed: number;
  /** on foot, not in a car: running is heard */
  readonly onFoot: boolean;
  /** how high above the ground you are (m): on a roof or in the air on foot, a car's jump when you drive */
  readonly youLift: number;
  /** inside a safehouse: nobody sees you */
  readonly hidden: boolean;
  /** the Raggarpoäng of the car you drive, 0 on foot: a patrol grows sure of a loud car quicker (sim/raggar.ts) */
  readonly raggar?: number;
  /** the police's line of sight (police-sight.ts's physicsClearLine) */
  clearLine: ClearLine;
  groundAt(x: number, z: number): number;
  toast(msg: string, secs?: number): void;
}

/** One patrol: its car, where it is on its round, and what it makes of you. */
interface Patrol {
  readonly car: Car;
  readonly route: PatrolRoute;
  readonly drive: PatrolDrive;
  /** what it makes of you; a fresh pair once it is wrecked, or has radioed you in */
  eyes: PoliceEyes;
  /** it saw you and joined the chase: the chase drives it now */
  chasing: boolean;
  /** what it made of you last step, to mutter once as it starts to wonder */
  wasMode: PoliceMode;
  /** time left before it can radio you in again (s), after it did with the chase full */
  radioS: number;
}

/** What the HUD shows over a police car of the heist: its suspicion, "?" filling, "!" once it is sure. */
export interface HeistMarker {
  readonly car: Pick<Car, 'x' | 'z'>;
  readonly mode: PoliceMode;
  readonly suspicion: number;
}

const NEVER_CLEAR: ClearLine = () => false; // inside a safehouse, no line reaches you
// what a patrol looks from and at, filled for each patrol each step
const _eye = newEye(),
  _target = newSightTarget();

/** "m:ss" for a time in seconds. */
export const runTime = (s: number) => {
  const whole = Math.floor(s);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

export class HeistLab {
  readonly plan = BANK_HEIST;
  readonly state: HeistState = newHeist(BANK_HEIST);
  /** the noises raised this step, heard by the patrols and the chase; cleared once the patrols have listened */
  readonly noises = new Noises();
  /** how lit you stand, 0 … 1 (lightAt's), as of the last step */
  light = 0;
  private readonly g: HeistLabDeps;
  private readonly patrols: Patrol[] = [];
  private readonly events: HeistEvent[] = [];
  private readonly markerList: { car: Car; mode: PoliceMode; suspicion: number }[] = [];
  private endedS = 0;
  private sprintNoiseS = 0;
  /** the last heist ended because the night did, not because you left; kept until the next one starts */
  private endedAtDawn = false;
  /** the waypoint the heist set, to clear it only if the player hasn't set their own since: each set is a new object */
  private waypointAt: { x: number; z: number } | null = null;

  constructor(g: HeistLabDeps) {
    this.g = g;
  }

  /** Dark enough for the heist. */
  get night() {
    return this.g.lamps.dark >= NIGHT_DARK;
  }

  /** One fixed step (`dt`, s), after the chase has had its own. */
  step(dt: number) {
    const { g, state: s, events } = this;
    if (s.phase === HeistPhase.IDLE) {
      // offered only at its start, so one that ended (a Gripen! drops you at Torget, 10 m off) waits for you to come back
      if (g.started && this.night && atHeistStart(this.plan, g.you.x, g.you.z) && startHeist(s, events)) {
        this.endedAtDawn = false;
        this.spawnPatrols();
      }
    } else if (!heistRunning(s)) {
      this.endedS += dt;
      if (this.endedS > ENDED_SHOWN_S) resetHeist(s);
    } else if (this.plan.nightOnly && !this.night && abandonHeist(s, events)) this.endedAtDawn = true;
    stepHeist(s, this.plan, g.you, dt, events);
    this.light = lightAt(g.you.x, g.you.z, g.lamps);
    this.stepPatrols(dt);
    this.noises.clear();
    // raised after the clear: the chase and the patrols hear it in the next step
    if (heistRunning(s) && g.onFoot && g.speed > SPRINT_FROM_MS && !g.hidden) {
      this.sprintNoiseS -= dt;
      if (this.sprintNoiseS <= 0) {
        this.noises.raise(g.you.x, g.you.z, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT, NoiseSource.PLAYER);
        this.sprintNoiseS = SPRINT_NOISE_EVERY_S;
      }
    } else this.sprintNoiseS = 0;
    this.handOn();
  }

  /** Caught by the police: a running heist ends, and Ängeln goes back. */
  caught() {
    if (caughtInHeist(this.state, this.events)) this.handOn();
  }

  /** Gone without being caught, by R or a knock-out: a running heist ends, and Ängeln goes back. */
  abandoned() {
    if (abandonHeist(this.state, this.events)) this.handOn();
  }

  /**
   * A shot landed at (x, y, z) (m) on a `kind` of surface: one that hit a street lamp's head breaks the lamp, dark until
   * morning, and the glass is heard.
   */
  shotLanded(x: number, y: number, z: number, kind: SurfaceKind) {
    if (kind !== SurfaceKind.PROP && y - this.g.groundAt(x, z) < LAMP_HEAD_MIN_M) return;
    const lamp = this.g.lamps.lampNear(x, z, LAMP_SHOT_M);
    if (lamp < 0) return;
    this.g.lamps.breakLamp(lamp);
    this.noises.raise(x, z, NOISE_RADIUS_M[NoiseKind.GLASS], NoiseKind.GLASS, NoiseSource.PLAYER); // the player shot it
  }

  /** Why the last heist was given up (ABANDONED): the dawn, or you left. */
  get abandonedWhy() {
    return this.endedAtDawn ? AbandonWhy.DAWN : AbandonWhy.LEFT;
  }

  /** The police cars of the heist and what each makes of you, for the HUD. Reused: read it, don't keep it. */
  get markers(): readonly HeistMarker[] {
    const list = this.markerList;
    list.length = this.patrols.length;
    for (let i = 0; i < this.patrols.length; i++) {
      const p = this.patrols[i];
      if (!list[i]) list[i] = { car: p.car, mode: PoliceMode.PATROL, suspicion: 0 };
      const m = list[i];
      m.car = p.car;
      m.mode = p.chasing ? PoliceMode.ALERT : p.eyes.mode;
      m.suspicion = p.chasing ? 1 : p.eyes.suspicion;
    }
    return list;
  }

  /** For the test hook: where the heist is, and what each patrol makes of you. */
  get hookState() {
    return {
      phase: this.state.phase,
      carrying: this.state.phase === HeistPhase.CARRYING,
      timeS: this.state.timeS,
      seen: this.state.seenCount,
      night: this.night,
      light: this.light,
      patrols: this.patrols.map(p => (p.chasing ? PoliceMode.ALERT : p.eyes.mode)),
    };
  }

  private spawnPatrols() {
    for (const { route, startLeg } of PATROLS) {
      const [x, z] = route[startLeg],
        [nx, nz] = route[(startLeg + 1) % route.length],
        car = this.g.spawnPolice(x, z, Math.atan2(nx - x, -(nz - z)));
      this.patrols.push({
        car,
        route,
        drive: newPatrolDrive(startLeg),
        eyes: newPoliceEyes(),
        chasing: false,
        wasMode: PoliceMode.PATROL,
        radioS: 0,
      });
    }
  }

  /** Takes away the patrols still on their rounds; one that joined the chase is the chase's to send off. */
  private despawnPatrols() {
    for (const p of this.patrols) if (!p.chasing) this.g.removeCar(p.car);
    this.patrols.length = 0;
  }

  private stepPatrols(dt: number) {
    const { g } = this,
      you = g.you;
    for (let i = this.patrols.length - 1; i >= 0; i--) {
      const p = this.patrols[i],
        car = p.car;
      if (p.chasing) {
        // the chase drives it, until it is called off or sends it away
        if (!g.wanted.police.includes(car)) this.patrols.splice(i, 1);
        continue;
      }
      if (outOfChase(car)) {
        // a wreck, or a car on a burst tyre, goes nowhere and looks for nobody
        car.v = 0;
        if (p.eyes.mode !== PoliceMode.PATROL || p.eyes.suspicion > 0) p.eyes = newPoliceEyes();
        continue;
      }
      let blocked = inPatrolWay(car, you.x, you.z);
      for (let k = 0; k < g.cars.length && !blocked; k++) {
        const o = g.cars[k];
        if (o !== car) blocked = inPatrolWay(car, o.x, o.z);
      }
      const wary = p.eyes.mode === PoliceMode.SUSPICIOUS || p.eyes.mode === PoliceMode.SEARCH;
      stepPatrol(car, p.drive, p.route, blocked, dt, wary);
      g.placeCar(car);
      fillPoliceEye(_eye, car, g.groundAt(car.x, car.z));
      _target.x = you.x;
      _target.z = you.z;
      _target.baseY = g.groundAt(you.x, you.z) + g.youLift;
      _target.pose = g.onFoot ? SightPose.STANDING : SightPose.IN_CAR;
      stepPoliceEyes(
        p.eyes,
        _eye,
        _target,
        g.speed,
        this.light,
        g.lamps.dark,
        dt,
        this.noises,
        g.hidden ? NEVER_CLEAR : g.clearLine,
        g.raggar ?? 0,
      );
      if (p.eyes.mode === PoliceMode.SUSPICIOUS && p.wasMode !== PoliceMode.SUSPICIOUS) g.toast(MUTTER, 2);
      p.wasMode = p.eyes.mode;
      p.radioS = Math.max(0, p.radioS - dt);
      // only while it sees you: one that turned sure during its wait stays alert, and calls you in once it sees you again
      if (p.eyes.mode === PoliceMode.ALERT && p.eyes.noticed && p.radioS === 0) {
        noteSeen(this.state);
        if (this.state.phase !== HeistPhase.CARRYING) {
          // out late with nothing taken is no crime: it tells you to go home, and keeps to its round
          this.calmPatrol(p);
          g.toast(SEND_HOME, 3);
          continue;
        }
        // with the chase already full, it radios you in and keeps to its round
        if (g.wanted.join(car)) p.chasing = true;
        else this.calmPatrol(p);
        g.wanted.addStar(SHOUT);
      }
    }
  }

  /** A patrol that has dealt with you: back to its round, fresh eyes, and no call again for RADIO_AGAIN_S. */
  private calmPatrol(p: Patrol) {
    p.eyes = newPoliceEyes();
    p.wasMode = PoliceMode.PATROL;
    p.radioS = RADIO_AGAIN_S;
  }

  /** Acts on what happened this step, then forgets it. */
  private handOn() {
    for (const e of this.events) {
      if (e === HeistEvent.STARTED) this.pointAt(this.plan.loot);
      if (e === HeistEvent.LOOTED) {
        this.g.toast(`${this.plan.loot.name} is yours. Now get out unseen.`, 3);
        this.pointAt(this.plan.exit);
      } else if (e === HeistEvent.ESCAPED)
        this.g.toast(`Escaped with ${this.plan.loot.name} in ${runTime(this.state.timeS)}.`, 4);
      else if (e === HeistEvent.ABANDONED) {
        this.g.toast(`${this.abandonedWhy} ${this.plan.loot.name} goes back in the vault.`, 3);
      }
      if (e === HeistEvent.ESCAPED || e === HeistEvent.CAUGHT || e === HeistEvent.ABANDONED) {
        this.endedS = 0;
        this.despawnPatrols();
        this.pointAt(null);
      }
    }
    this.events.length = 0;
  }

  /** Points the waypoint at `spot`, or with null clears the one the heist set, if the player hasn't set another since. */
  private pointAt(spot: { readonly x: number; readonly z: number } | null) {
    const { waypoint } = this.g,
      now = waypoint.current,
      ours = this.waypointAt;
    if (spot) {
      waypoint.set(spot.x, spot.z);
      this.waypointAt = waypoint.current;
    } else {
      if (now && now === ours) waypoint.clear();
      this.waypointAt = null;
    }
  }
}
