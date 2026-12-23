// The crews (?lab=crews, #704): the gangs the game runs, going about as one. The first is EPA-gänget, who hang behind
// their gang EPA in the car park behind Hemköp and now and then all get in and cruise a lap or two of the village at
// 30 km/h (sim/crew-epa-gang.ts). Their car can be taken only while it stands or crawls; taken or wrecked, they stand
// where it was lost without it. Once you are well away from them and their spot, they take their own car back if it was
// left on the spot, or get a new one there; when another car stands on the spot, after STRANDED_GIVE_UP_S they get it a
// little further along their lap. Shoot their car or crash into it and they turn on you for ANGRY_S: their gunner climbs
// onto the load bed, turns the bass box on you and fires it as the bass cannon on the music's kicks (#2136,
// sim/bass-cannon.ts), while the crew stays at its spot or drives its lap as before, the gunner riding the bed to the
// end of it. A respawn or a safehouse loses them. The rules are in sim/crews.ts; the
// members are drawn by render/crew-members.ts. No three.js or DOM here.

import { makeRnd, type Rnd } from '#world/random';
import { type Car, CarMode, SPAWN_CLEAR_M } from './cars';
import { type Commands, UsageError } from './commands';
import { wrecked } from './health';
import { BASS_CANNON, type Blast, eachKick, type KickTrack } from './sim/bass-cannon';
import { bodyRadius, nearestBetweenSpines } from './sim/car-body';
import { aimMount, aimOff, mountAt, mountHeading } from './sim/car-mount';
import { PART_SLOTS } from './sim/car-part-types';
import { EPA_CREW } from './sim/crew-epa-gang';
import {
  BOARD_S,
  type CrewDef,
  CrewMode,
  type CrewState,
  clearParkAlongM,
  homeCrew,
  newCrew,
  parkCrewCar,
  parkPoseAt,
  stepCrew,
  strandCrew,
} from './sim/crews';
import { BASS_BOX_MOUNT } from './sim/parts/bass-box';
import { inPatrolWay } from './sim/patrol';
import type { CarType } from './sim/vehicle-spec';

/** the crews' own random stream, so their rolls don't shift the rest of the game's (AGENTS.md, rule 5) */
const CREWS_SEED = 7040;
/** a stranded crew gets its car back once you are this far from where they stand and from their spot, where the new car
 * appears (m): out of sight, and further than their spot is from Torget (92 m), where Gripen! drops you */
const NEW_CAR_FAR_M = 130;
/** past this from you (m), its car looks for nothing in its way: nobody is there to see it drive through */
const LOOK_FAR_M = 300;
/** a stranded crew whose spot a car stands on, one it can't take back, waits this long (s), while you are far away, then
 * gets its new car a little further along its lap instead */
const STRANDED_GIVE_UP_S = 60;
/** how long a crew stays turned on you after you shot or rammed its car (s), each hit starting it again */
const ANGRY_S = 25;
/** its gunner fires only with you this far from the turret at most (m), a little past the cone's reach, so the blast
 * at your heels is seen; not at the village at large */
const FIRE_FROM_M = BASS_CANNON.REACH_M * 1.5;
/** what the gunner shouts as they turn on you */
const ANGRY_LINES = [
  '”Hörru! Rör inte våran EPA!”',
  '”Nu jävlar, vrid upp basen!”',
  '”Dä där fick du inte göra!”',
] as const;
const ANGRY_HINT = ' EPA-gänget turn their bass box on you.';
/** the car you drive touching theirs, sides this close (m), closing on it faster than this (m/s), is a ram: not
 * parking beside it, driving past it, or being run into by it */
const RAM_GAP_M = 0.3;
const RAM_MS = 2;
/** in a safehouse, they lose you only with their car further than this (m), as the police must be (places.ts's
 * SAFE_SEEN_M): ducking into a door under their fire doesn't shake them */
const LOSE_INSIDE_M = 60;

/** What the bass cannon (#2136) needs of the game: the kicks it fires on, the beat each box's music has got to, and
 * what a blast does. */
export interface CrewCannonDeps {
  readonly kicks: KickTrack;
  /** the car you drive, or null on foot: ramming theirs turns them on you */
  readonly driving: Car | null;
  /** the beat `car`'s box's music has got to, null while none plays (no sound): its crew then keeps its own beat */
  beatOf(car: Car): number | null;
  /** one blast from (x, z) along `heading` (rad, as a car's) */
  blast(x: number, z: number, heading: number, b: Blast): void;
  /** a bass wave sent from (x, z) to the ground at (tx, tz), on the drop (sim/bass-cannon.ts, BASS_WAVE) */
  sendWave(x: number, z: number, tx: number, tz: number): void;
  /** you are where they can't follow you: in a safehouse, where they lose you as the police do */
  readonly hidden: boolean;
  toast(msg: string, secs?: number): void;
}

export interface CrewsLabDeps {
  /** adds a car to the world, standing at (x, z) facing `h`, in `mode`, painted `colour` */
  addCar(type: CarType, x: number, z: number, h: number, mode: CarMode, colour: string): Car;
  removeCar(c: Car): void;
  /** a car moved outside the driving model: draw it where it now is */
  placeCar(c: Car): void;
  readonly cars: readonly Car[];
  /** the game has started: the title screen is gone */
  readonly started: boolean;
  /** where you are: you on foot, or the car you drive */
  readonly you: { readonly x: number; readonly z: number };
  /** the bass cannon; without it a crew never turns on you */
  readonly cannon?: CrewCannonDeps;
}

/** What the test hook reads of each crew: its id, its mode by name, and where its car is and how fast it goes. */
export type CrewsReport = readonly {
  id: string;
  mode: string | null;
  car: { x: number; z: number; v: number } | null;
  /** turned on you, its gunner on the bass cannon */
  angry: boolean;
  /** blasts its cannon has fired at you */
  fired: number;
}[];

/** One crew out in the village: its rules' state and its car. */
export interface CrewOut {
  readonly def: CrewDef;
  readonly state: CrewState;
  /** its car; once stranded, the one it lost, until it gets a new one */
  car: Car | null;
  /** how long it has stood stranded, you far away, with a car on its spot (s) */
  blockedS: number;
  /** how long it stays turned on you (s), 0 while it isn't */
  angryS: number;
  /** the beat its box's music had got to at the last step, null before the first */
  lastBeat: number | null;
  /** blasts its cannon has fired */
  fired: number;
  /** turned on you before its car came: its gunner shouts once they man it */
  shoutDue: boolean;
  /** its gunner stands on the load bed: from manning the cannon until the car is back at its spot, so one who climbed
   * up on a lap rides it out there rather than vanish into the cab when the anger ends */
  onBed: boolean;
}

export class CrewsLab {
  readonly crews: CrewOut[] = [
    {
      def: EPA_CREW,
      state: newCrew(EPA_CREW, makeRnd(CREWS_SEED)),
      car: null,
      blockedS: 0,
      angryS: 0,
      lastBeat: null,
      fired: 0,
      shoutDue: false,
      onBed: false,
    },
  ];
  private readonly rnd: Rnd = makeRnd(CREWS_SEED + 1);
  private readonly g: CrewsLabDeps;
  /** where the crew's car parks on its spot: scratch, written each stranded step */
  private readonly park = { x: 0, z: 0, h: 0 };
  /** the car the clearance checks overlook: a stranded crew's own wreck, about to be taken away */
  private ignore: Car | null = null;
  /** the crew whose kicks this step's eachKick calls back for (fireOn): a field, so the callback is made once */
  private firing: CrewOut | null = null;
  private angryLine = 0;
  private readonly at = { x: 0, z: 0 };
  private readonly onYours = { x: 0, z: 0 };
  private readonly onTheirs = { x: 0, z: 0 };

  constructor(g: CrewsLabDeps) {
    this.g = g;
  }

  /** One fixed step (`dt`, s). */
  step(dt: number) {
    if (!this.g.started) return;
    for (const c of this.crews) this.stepOne(c, dt);
  }

  /** For the test hook: each crew's mode, by name, where its car is, and its cannon. */
  get report(): CrewsReport {
    return this.crews.map(c => ({
      id: c.def.id,
      mode: Object.keys(CrewMode).find(k => CrewMode[k as keyof typeof CrewMode] === c.state.mode) ?? null,
      car: c.car ? { x: c.car.x, z: c.car.z, v: c.car.v } : null,
      angry: this.mans(c),
      fired: c.fired,
    }));
  }

  /** You shot or rammed `car`: the crew it belongs to turns on you, if it has a cannon to turn. */
  provoke(car: Car) {
    for (const c of this.crews) if (c.car === car) this.anger(c);
  }

  /** Whether `c`'s gunner is up on its car's bass cannon: turned on you, with its own car and a box on it. */
  mans(c: CrewOut): boolean {
    return (
      c.angryS > 0 &&
      !!c.car &&
      !wrecked(c.car) &&
      c.state.mode !== CrewMode.STRANDED &&
      c.def.gunner !== undefined &&
      !!c.car.parts[PART_SLOTS.BASS_BOX]
    );
  }

  /** Whether `c`'s gunner is drawn on its car's load bed (onBed), with the car still theirs. */
  rides(c: CrewOut): boolean {
    return c.onBed && !!c.car && c.state.mode !== CrewMode.STRANDED;
  }

  /** You are put back somewhere safe (a respawn: Gripen!, R or knocked out): every crew loses you and cools off. */
  calm() {
    for (const c of this.crews) {
      c.angryS = 0;
      c.shoutDue = false;
    }
  }

  /** Whether `car`'s bass box is manned as the cannon. */
  armed(car: Car): boolean {
    for (const c of this.crews) if (c.car === car && this.mans(c)) return true; // once a frame a box: no closure
    return false;
  }

  /** The dev console's `crews angry`: every crew turns on you, as if you had shot its car. */
  registerCommands(commands: Pick<Commands, 'register'>) {
    commands.register('crews', {
      usage: 'angry',
      help: 'every crew turns on you, as if you had shot their car (lab crews)',
      examples: ['crews angry'],
      run: a => {
        if (a[0]?.toLowerCase() !== 'angry') throw new UsageError(a[0] ? `No crews ${a[0]}.` : '');
        if (!this.g.cannon) return 'No crew has a cannon to turn.';
        let n = 0;
        for (const c of this.crews) if (this.anger(c)) n++;
        return n ? 'EPA-gänget are after you.' : 'No crew has its car to turn on you from.';
      },
    });
  }

  // turns `c` on you for ANGRY_S, its gunner shouting as they climb up; whether it now mans its cannon
  private anger(c: CrewOut): boolean {
    const { cannon } = this.g;
    if (!cannon) return false;
    const was = this.mans(c);
    c.angryS = ANGRY_S;
    // before the first step their car isn't there yet (a link's `crews angry`): they man it as it comes, and shout then
    if (!c.car && c.state.mode !== CrewMode.STRANDED) {
      c.shoutDue = true;
      return true;
    }
    if (!this.mans(c)) {
      c.angryS = 0;
      return false;
    }
    if (!was) this.shout();
    return true;
  }

  private shout() {
    this.g.cannon?.toast(ANGRY_LINES[this.angryLine++ % ANGRY_LINES.length] + ANGRY_HINT, 3);
  }

  private stepOne(c: CrewOut, dt: number) {
    const { g } = this,
      s = c.state;
    if (!c.car) {
      c.car = this.spawnCar(c.def);
      parkCrewCar(s, c.def, c.car);
      g.placeCar(c.car);
    }
    const car = c.car;
    // taken (it isn't the crew's to drive any more) or wrecked: they stand where it was lost, without it
    if (s.mode !== CrewMode.STRANDED && (car.mode !== CarMode.CREW || wrecked(car) || !g.cars.includes(car))) {
      strandCrew(s, car);
      c.angryS = 0; // with no car, no cannon: back with one, they've cooled off
      c.onBed = false;
      car.engineOff = false; // yours now, or a wreck: whoever drives it next runs it
    }
    if (s.mode === CrewMode.STRANDED) {
      this.stepStranded(c, car, dt);
      return;
    }
    const cruising = s.mode === CrewMode.CRUISE;
    let blocked = false,
      hold = false;
    if (cruising && Math.hypot(car.x - g.you.x, car.z - g.you.z) < LOOK_FAR_M) {
      // it waits for you, on foot or driving, as long as you stay in its way; other cars it drives through after a while
      hold = inPatrolWay(car, g.you.x, g.you.z);
      for (let k = 0; k < g.cars.length && !blocked; k++) {
        const o = g.cars[k];
        if (o !== car) blocked = inPatrolWay(car, o.x, o.z);
      }
    }
    // turned on you at its spot, it stays there to fight rather than set off
    if (this.mans(c) && s.mode === CrewMode.HANG) s.waitS += dt;
    stepCrew(s, c.def, car, blocked, hold, dt, this.rnd);
    // parked at its spot, with them beside it, it stands with its lamps and engine off
    car.engineOff = s.mode !== CrewMode.CRUISE;
    if (cruising) g.placeCar(car);
    this.stepCannon(c, car, dt);
  }

  // the bass cannon: the turret turns to you while manned and back to straight behind when not, and on each of the
  // music's kicks, with you near and in its sights, a blast; the loop's first kick a drop
  private stepCannon(c: CrewOut, car: Car, dt: number) {
    const { cannon, you } = this.g;
    if (!cannon || !car.parts[PART_SLOTS.BASS_BOX]) {
      c.onBed = false;
      return;
    }
    const lost = cannon.hidden && Math.hypot(car.x - you.x, car.z - you.z) > LOSE_INSIDE_M;
    c.angryS = lost ? 0 : Math.max(0, c.angryS - dt);
    if (this.rams(cannon.driving, car)) this.anger(c);
    const manned = this.mans(c);
    // up on the bed while manning; down again only once the car stands at its spot, not off a moving one, and after a
    // lap once the others have walked out of its doors, so the gunner isn't drawn coming out of the cab
    const walkingOut = c.state.mode === CrewMode.HANG && c.state.fromCar && c.state.modeS < BOARD_S;
    if (manned) c.onBed = true;
    else if (c.state.mode !== CrewMode.CRUISE && !walkingOut) c.onBed = false;
    if (manned && c.shoutDue) this.shout();
    c.shoutDue = false;
    if (manned) car.turretYaw = aimMount(car.turretYaw, car, BASS_BOX_MOUNT, you.x, you.z, dt);
    else {
      const most = BASS_BOX_MOUNT.turnRadS * dt;
      car.turretYaw -= Math.max(-most, Math.min(most, car.turretYaw));
    }
    // the music's beat, or with none playing its own, at the piece's tempo from where it was
    const last = c.lastBeat,
      beat = cannon.beatOf(car) ?? (last ?? 0) + (dt * cannon.kicks.bpm) / 60;
    c.lastBeat = beat;
    // a stall or a jump in the music fires nothing it missed
    // switched off it fires nothing: no kick to hear or ring to see coming
    if (!manned || car.bassBoxOff || last === null || beat <= last || beat - last > 1) return;
    this.firing = c;
    eachKick(cannon.kicks, last, beat, this.fireOn);
    this.firing = null;
  }

  // whether `yours`, the car you drive, runs into `theirs`: a crash, whichever driving model moves your car
  private rams(yours: Car | null, theirs: Car): boolean {
    if (!yours || yours === theirs || Math.abs(yours.v) < RAM_MS) return false;
    nearestBetweenSpines(yours, theirs, this.onYours, this.onTheirs);
    const ex = this.onTheirs.x - this.onYours.x,
      ez = this.onTheirs.z - this.onYours.z,
      d = Math.hypot(ex, ez);
    if (d >= bodyRadius(yours) + bodyRadius(theirs) + RAM_GAP_M || d < 1e-6) return false;
    // your speed along the way to theirs, theirs taken off: you drive into it, not it into you, nor past it
    const way = (c: Car) => (c.mode === CarMode.AI ? c.h : c.vh), // traffic steers by h alone (cars.ts)
      closing =
        ((Math.sin(way(yours)) * yours.v - Math.sin(way(theirs)) * theirs.v) * ex -
          (Math.cos(way(yours)) * yours.v - Math.cos(way(theirs)) * theirs.v) * ez) /
        d;
    return closing > RAM_MS;
  }

  private readonly fireOn = (_beat: number, isDrop: boolean) => {
    const c = this.firing,
      car = c?.car,
      { cannon, you } = this.g;
    if (!c || !car || !cannon) return;
    const at = mountAt(car, BASS_BOX_MOUNT, this.at),
      heading = mountHeading(car.h, car.turretYaw);
    if (Math.hypot(you.x - at.x, you.z - at.z) > FIRE_FROM_M) return;
    if (aimOff(at, heading, you.x, you.z) > BASS_CANNON.AIM_RAD) return;
    cannon.blast(at.x, at.z, heading, BASS_CANNON.KICK);
    if (isDrop) cannon.sendWave(at.x, at.z, you.x, you.z); // where you stand now: run, and it misses
    c.fired++;
  };

  /** A stranded crew, once you are well away from them and from their spot, takes back its own car if it was left on
   * the spot with nobody in it, or gets a new one there, or, a car having stood on the spot STRANDED_GIVE_UP_S, a little
   * further along its lap. */
  private stepStranded(c: CrewOut, lost: Car, dt: number) {
    const { g } = this,
      { def, state: s } = c,
      park = parkPoseAt(def, 0, this.park);
    // while you are near, nothing happens, the wait for a taken spot included
    if (Math.hypot(g.you.x - s.spot.x, g.you.z - s.spot.z) < NEW_CAR_FAR_M) return;
    if (Math.hypot(g.you.x - park.x, g.you.z - park.z) < NEW_CAR_FAR_M) return;
    const there = g.cars.includes(lost);
    if (
      there &&
      !wrecked(lost) &&
      (lost.mode === CarMode.PARKED || lost.mode === CarMode.IDLE) &&
      Math.hypot(lost.x - park.x, lost.z - park.z) < SPAWN_CLEAR_M &&
      this.isClear(park.x, park.z, lost)
    ) {
      // their own, driven back to the spot and left there: it's theirs again
      lost.mode = CarMode.CREW;
      lost.owned = false;
      this.home(c, lost, 0);
      return;
    }
    // a wreck still theirs is taken away; one you took is yours now, and stays
    this.ignore = there && lost.mode === CarMode.CREW ? lost : null;
    let alongM = 0;
    if (!this.isClear(park.x, park.z, this.ignore)) {
      c.blockedS += dt;
      if (c.blockedS < STRANDED_GIVE_UP_S) return;
      alongM = clearParkAlongM(def, SPAWN_CLEAR_M, this.clearOfOthers);
      if (alongM < 0) return;
    }
    if (this.ignore) g.removeCar(this.ignore);
    this.home(c, this.spawnCar(def), alongM);
  }

  private home(c: CrewOut, car: Car, alongM: number) {
    c.car = car;
    c.blockedS = 0;
    homeCrew(c.state, c.def, car, this.rnd, alongM);
    car.engineOff = true; // parked, the crew beside it, from the first frame: stepOne switches it on when they set off
    this.g.placeCar(car);
  }

  /** no car but `old` stands within SPAWN_CLEAR_M of (x, z) */
  private isClear(x: number, z: number, old: Car | null): boolean {
    for (const o of this.g.cars) if (o !== old && Math.hypot(o.x - x, o.z - z) < SPAWN_CLEAR_M) return false;
    return true;
  }

  /** isClear but for `ignore`, the crew's wreck about to be taken away, and out of your sight, NEW_CAR_FAR_M from you, as
   * a place along the lap can be nearer you than the spot is: made once, so a search makes nothing */
  private readonly clearOfOthers = (x: number, z: number) =>
    Math.hypot(this.g.you.x - x, this.g.you.z - z) >= NEW_CAR_FAR_M && this.isClear(x, z, this.ignore);

  private spawnCar(def: CrewDef): Car {
    const { ride } = def,
      [x, z] = def.lap[def.spotLeg],
      car = this.g.addCar(ride.type, x, z, 0, CarMode.CREW, ride.color);
    car.decal = ride.decal;
    car.parts = { ...ride.parts };
    return car;
  }
}
