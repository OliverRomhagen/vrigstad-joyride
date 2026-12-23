// The crews (?lab=crews, #704): the gangs the game runs, going about as one. The first is EPA-gänget, who hang behind
// their gang EPA in the car park behind Hemköp and now and then all get in and cruise a lap or two of the village at
// 30 km/h (sim/crew-epa-gang.ts). Their car can be taken only while it stands or crawls; taken or wrecked, they stand
// where it was lost without it. Once you are well away from them and their spot, they take their own car back if it was
// left on the spot, or get a new one there; when another car stands on the spot, after STRANDED_GIVE_UP_S they get it a
// little further along their lap. The rules are in sim/crews.ts; the members are drawn by render/crew-members.ts. No
// three.js or DOM here.

import { makeRnd, type Rnd } from '#world/random';
import { type Car, CarMode, SPAWN_CLEAR_M } from './cars';
import { wrecked } from './health';
import { EPA_CREW } from './sim/crew-epa-gang';
import {
  type CrewDef,
  CrewMode,
  type CrewState,
  clearParkAlongM,
  homeCrew,
  homingIn,
  newCrew,
  parkCrewCar,
  parkPoseAt,
  stepCrew,
  strandCrew,
} from './sim/crews';
import { inPatrolWay } from './sim/patrol';
import type { CarType } from './sim/vehicle-spec';

/** the crews' own random stream, so their rolls don't shift the rest of the game's (AGENTS.md, rule 5) */
const CREWS_SEED = 7040;
/** a stranded crew gets its car back once you are this far from where they stand and from their spot, where the new car
 * appears (m): out of sight, and further than their spot is from Torget (92 m), where Gripen! drops you */
const NEW_CAR_FAR_M = 130;
/** past this from you (m), its car looks for nothing in its way, nobody being there to see it drive through: but for
 * coming home, as what it would park in stays there (homingIn) */
const LOOK_FAR_M = 300;
/** a stranded crew whose spot a car stands on, one it can't take back, waits this long (s), while you are far away, then
 * gets its new car a little further along its lap instead */
const STRANDED_GIVE_UP_S = 60;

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
}

/** What the test hook reads of each crew: its id, its mode by name, and where its car is and how fast it goes. */
export type CrewsReport = readonly {
  id: string;
  mode: string | null;
  lapsLeft: number; // of its outing, while it cruises
  car: { x: number; z: number; v: number } | null;
}[];

/** One crew out in the village: its rules' state and its car. */
export interface CrewOut {
  readonly def: CrewDef;
  readonly state: CrewState;
  /** its car; once stranded, the one it lost, until it gets a new one */
  car: Car | null;
  /** how long it has stood stranded, you far away, with a car on its spot (s) */
  blockedS: number;
}

export class CrewsLab {
  readonly crews: CrewOut[] = [
    { def: EPA_CREW, state: newCrew(EPA_CREW, makeRnd(CREWS_SEED)), car: null, blockedS: 0 },
  ];
  private readonly rnd: Rnd = makeRnd(CREWS_SEED + 1);
  private readonly g: CrewsLabDeps;
  /** where the crew's car parks on its spot: scratch, written each stranded step */
  private readonly park = { x: 0, z: 0, h: 0 };
  /** the car the clearance checks overlook: a stranded crew's own wreck, about to be taken away */
  private ignore: Car | null = null;

  constructor(g: CrewsLabDeps) {
    this.g = g;
  }

  /** One fixed step (`dt`, s). */
  step(dt: number) {
    if (!this.g.started) return;
    for (const c of this.crews) this.stepOne(c, dt);
  }

  /** For the test hook: each crew's mode, by name, and where its car is. */
  get report(): CrewsReport {
    return this.crews.map(({ def, state, car }) => ({
      id: def.id,
      mode: Object.keys(CrewMode).find(k => CrewMode[k as keyof typeof CrewMode] === state.mode) ?? null,
      lapsLeft: state.lapsLeft,
      car: car ? { x: car.x, z: car.z, v: car.v } : null,
    }));
  }

  private stepOne(c: CrewOut, dt: number) {
    const { g } = this,
      s = c.state;
    if (!c.car) {
      // a car parked on the spot when the lab starts: theirs stands at the first clear place along the lap instead
      const park = parkPoseAt(c.def, 0, this.park),
        alongM = this.isClear(park.x, park.z, null) ? 0 : clearParkAlongM(c.def, SPAWN_CLEAR_M, this.clearOfAll);
      c.car = this.spawnCar(c.def);
      parkCrewCar(s, c.def, c.car, Math.max(0, alongM));
      g.placeCar(c.car);
    }
    const car = c.car;
    // taken (it isn't the crew's to drive any more) or wrecked: they stand where it was lost, without it
    if (s.mode !== CrewMode.STRANDED && (car.mode !== CarMode.CREW || wrecked(car) || !g.cars.includes(car))) {
      strandCrew(s, car);
      car.engineOff = false; // yours now, or a wreck: whoever drives it next runs it
    }
    if (s.mode === CrewMode.STRANDED) {
      this.stepStranded(c, car, dt);
      return;
    }
    const cruising = s.mode === CrewMode.CRUISE;
    let blocked = false,
      hold = false;
    if (cruising && (Math.hypot(car.x - g.you.x, car.z - g.you.z) < LOOK_FAR_M || homingIn(s, c.def))) {
      // it waits for you, on foot or driving, as long as you stay in its way; other cars it drives through after a while
      hold = inPatrolWay(car, g.you.x, g.you.z);
      for (let k = 0; k < g.cars.length && !blocked; k++) {
        const o = g.cars[k];
        if (o !== car) blocked = inPatrolWay(car, o.x, o.z);
      }
    }
    stepCrew(s, c.def, car, blocked, hold, dt, this.rnd);
    // parked at its spot, with them beside it, it stands with its lamps and engine off
    car.engineOff = s.mode !== CrewMode.CRUISE;
    if (cruising) g.placeCar(car);
  }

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

  /** isClear of every car, made once, so a search makes nothing */
  private readonly clearOfAll = (x: number, z: number) => this.isClear(x, z, null);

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
