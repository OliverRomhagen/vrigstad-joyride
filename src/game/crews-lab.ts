// The crews (?lab=crews, #704): the gangs the game runs, going about as one. The first is EPA-gänget, who hang behind
// their gang EPA in the car park behind Hemköp and now and then all get in and cruise a lap or two of the village at
// 30 km/h (sim/crew-epa-gang.ts). Their car can be taken only while it stands or crawls; taken or wrecked, they stand
// at the roadside without it, and get a new one once you are well away from them and their spot, and the spot is clear.
// The rules are in sim/crews.ts; the members are drawn by render/crew-members.ts. No three.js or DOM here.

import { makeRnd, type Rnd } from '#world/random';
import { type Car, CarMode, SPAWN_CLEAR_M } from './cars';
import { wrecked } from './health';
import { EPA_CREW } from './sim/crew-epa-gang';
import {
  type CrewDef,
  CrewMode,
  type CrewState,
  homeCrew,
  newCrew,
  parkCrewCar,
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
/** past this from you (m), its car looks for nothing in its way: nobody is there to see it drive through */
const LOOK_FAR_M = 300;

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
  /** how far (x, z) is from the nearest road's edge (m), negative on the road (RoadNetwork.nearestRoad) */
  roadEdgeM(x: number, z: number): number;
}

/** What the test hook reads of each crew: its id, its mode by name, and where its car is and how fast it goes. */
export type CrewsReport = readonly {
  id: string;
  mode: string | null;
  car: { x: number; z: number; v: number } | null;
}[];

/** One crew out in the village: its rules' state and its car. */
export interface CrewOut {
  readonly def: CrewDef;
  readonly state: CrewState;
  /** its car; once stranded, the one it lost, until it gets a new one */
  car: Car | null;
}

export class CrewsLab {
  readonly crews: CrewOut[] = [{ def: EPA_CREW, state: newCrew(EPA_CREW, makeRnd(CREWS_SEED)), car: null }];
  private readonly rnd: Rnd = makeRnd(CREWS_SEED + 1);
  private readonly g: CrewsLabDeps;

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
      car: car ? { x: car.x, z: car.z, v: car.v } : null,
    }));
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
    // taken (it isn't the crew's to drive any more) or wrecked: they stand beside the road without it
    if (s.mode !== CrewMode.STRANDED && (car.mode !== CarMode.CREW || wrecked(car) || !g.cars.includes(car))) {
      strandCrew(s, car, g.roadEdgeM(car.x, car.z));
      car.engineOff = false; // yours now, or a wreck: whoever drives it next runs it
    }
    if (s.mode === CrewMode.STRANDED) {
      // a wreck still theirs is taken away; one you took is yours now, and stays
      const old = car.mode === CarMode.CREW && g.cars.includes(car) ? car : null;
      if (!this.canBringCar(c.def, s, old)) return;
      if (old) g.removeCar(old);
      c.car = this.spawnCar(c.def);
      homeCrew(s, c.def, c.car, this.rnd);
      g.placeCar(c.car);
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
    stepCrew(s, c.def, car, blocked, hold, dt, this.rnd);
    // parked at its spot, with them beside it, it stands with its lamps and engine off
    car.engineOff = s.mode !== CrewMode.CRUISE;
    if (cruising) g.placeCar(car);
  }

  /** Whether a stranded crew can be given its new car: you are well away both from them and from their spot, and no car
   * stands on the spot (the one they lost, perhaps, parked back there), but `old`, which is about to be taken away. */
  private canBringCar(def: CrewDef, s: CrewState, old: Car | null): boolean {
    const { g } = this,
      [hx, hz] = def.lap[def.spotLeg];
    if (Math.hypot(g.you.x - s.spot.x, g.you.z - s.spot.z) < NEW_CAR_FAR_M) return false;
    if (Math.hypot(g.you.x - hx, g.you.z - hz) < NEW_CAR_FAR_M) return false;
    for (const o of g.cars) if (o !== old && Math.hypot(o.x - hx, o.z - hz) < SPAWN_CLEAR_M) return false;
    return true;
  }

  private spawnCar(def: CrewDef): Car {
    const { ride } = def,
      [x, z] = def.lap[def.spotLeg],
      car = this.g.addCar(ride.type, x, z, 0, CarMode.CREW, ride.color);
    car.decal = ride.decal;
    car.parts = { ...ride.parts };
    return car;
  }
}
