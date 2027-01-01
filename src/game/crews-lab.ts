// The crews (?lab=crews, #704): the gangs the game runs, going about as one. The first is EPA-gänget, who hang behind
// their gang EPA in the car park behind Hemköp and now and then all get in and cruise a lap or two of the village at
// 30 km/h (sim/crew-epa-gang.ts). Their car can be taken only while it stands or crawls; taken or wrecked, they stand
// where it was lost without it. Once you are well away from them and their spot, they take their own car back if it was
// left on the spot, or get a new one there; when another car stands on the spot, after STRANDED_GIVE_UP_S they get it a
// little further along their lap. Shoot their car or crash into it and they turn on you for ANGRY_S: their gunner climbs
// onto the load bed, turns the bass box on you and fires it as the bass cannon on the music's kicks (#2136,
// sim/bass-cannon.ts), while the crew stays at its spot or drives its lap as before, the gunner riding the bed to the
// end of it. A respawn or a safehouse loses them. A car with a box that isn't theirs (their EPA, taken and parked) you can
// man yourself (#2140): E at its tail climbs you onto its bed, the turret turns to where you look, and with the fire
// input held it fires on the kicks at the people in its way, sparing you; E, a respawn or the car moving gets you down. The rules are in sim/crews.ts; the
// members are drawn by render/crew-members.ts. No three.js or DOM here.

import { makeRnd, type Rnd } from '#world/random';
import { type Car, CarMode, SPAWN_CLEAR_M } from './cars';
import { type Commands, UsageError } from './commands';
import { wrecked } from './health';
import { carTopAt } from './player';
import { GEGGA_LIME, GEGGA_PINK, geggaSeedOf } from './sim/ammo';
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
  homingIn,
  newCrew,
  parkCrewCar,
  parkPoseAt,
  stepCrew,
  strandCrew,
} from './sim/crews';
import {
  BASS_BOX_CONE_APART_M,
  BASS_BOX_DEPTH_M,
  BASS_BOX_GUNNER_M,
  BASS_BOX_MOUNT,
  BASS_BOX_SEAT_MOUNT,
  BASS_BOX_SPEAKER,
  BassBoxMode,
} from './sim/parts/bass-box';
import { inPatrolWay } from './sim/patrol';
import { Keeper } from './sim/riding';
import { conePush } from './sim/shots';
import { WEAPON_SOUND } from './sim/sounds/weapons';
import type { GunShot, ShotFlare } from './sim/toy-guns';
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
/** a box you can climb onto (#2140): its car standing this still (m/s), and you within this of its tail (m) */
const CLIMB_STILL_MS = 0.5;
const CLIMB_M = 1.5;
/** you are thrown off a box whose car moves faster than this (m/s): the first version is parked */
const OFF_BOX_MS = 1;
/** you climb down this far behind the car's tail (m) */
const DOWN_BEHIND_M = 0.6;
/** the turret turns towards a point this far along your look (m); your drop's wave lands this far along its aim */
const AIM_AHEAD_M = 10;
const WAVE_AHEAD_M = 12;
/** the box's paint shots, in its fire mode: PAINT_SHOTS_PER_BEAT of the music's beat (s, a 32nd: 0.05 s at its 150
 * bpm), from each cone in turn, pink from the left and lime from the right, this fast (m/s: a stream of streaks, as the
 * minigun's, slow enough to see the colours), lofted this much (rad) so they carry, at this share of the pickadoll's
 * size; drawn as streaks this long (m) */
const PAINT_MS = 220;
const PAINT_LOFT_RAD = 0.012;
/** they go to what you look at, down at most this steeply (rad) and up at most this (rad) */
const PAINT_DIP_MAX_RAD = 0.45; // the nearest land about 3 m out, clear of your own car
const PAINT_RISE_MAX_RAD = 0.6; // onto a roof across the street, or a balcony
const PAINT_SIZE_K = 0.7; // each a throw, as a minigun shot is, a little over its push
const PAINT_STREAK_M = 2.2;
/** the stream plays on the music's grid, a shot on each 32nd of its beat: a kick's own shot pomps, and of the rest every
 * other one ticks, a closed hi-hat on the 16ths and an open one on the offbeat 8th (its place in the beat's 8), the
 * others silent. With the music switched off the box keeps its own time, silent */
const PAINT_SHOTS_PER_BEAT = 8;
const PAINT_OPEN_AT = 4;
const PAINT_FLARE: Readonly<ShotFlare> = { streakM: PAINT_STREAK_M, puffM: 0, sound: null, shatterInto: 0 };
const PAINT_TICK_FLARE: Readonly<ShotFlare> = { ...PAINT_FLARE, sound: WEAPON_SOUND.PAINT_TICK };
const PAINT_OPEN_FLARE: Readonly<ShotFlare> = { ...PAINT_FLARE, sound: WEAPON_SOUND.PAINT_TICK_OPEN };
/** its own feel: the first shot after each of the music's kicks throbs with it, this much bigger, in a longer streak
 * and a bigger puff, and shatters where it lands */
const PAINT_KICK_SIZE_K = 1.3; // a stumble, as the pickadoll's: knocking down stays a heavy gun's (shots.ts)
const PAINT_KICK_FLARE: Readonly<ShotFlare> = {
  streakM: 3.6,
  puffM: 0.45,
  sound: WEAPON_SOUND.PAINT_POMP,
  shatterInto: 8,
};
const PAINT_SEEDS = [geggaSeedOf(GEGGA_PINK), geggaSeedOf(GEGGA_LIME)] as const;
/** what you say as you switch the box you man to each mode */
const MODE_SAID: Readonly<Record<BassBoxMode, string>> = {
  [BassBoxMode.MUSIC]: '”Baskanonen. Känn på dunket!”',
  [BassBoxMode.FIRE]: '”Färgkanonen. Rosa och grönt!”',
};

/** What the bass cannon (#2136) needs of the game: the kicks it fires on, the beat each box's music has got to, and
 * what a blast does. */
export interface CrewCannonDeps {
  readonly kicks: KickTrack;
  /** the car you drive, or null on foot: ramming theirs turns them on you */
  readonly driving: Car | null;
  /** the beat `car`'s box's music has got to, null while none plays (no sound): its crew then keeps its own beat */
  beatOf(car: Car): number | null;
  /** one blast from (x, z) along `heading` (rad, as a car's) */
  blast(x: number, z: number, heading: number, b: Blast, sparesYou?: boolean): void;
  /** a bass wave sent from (x, z) to the ground at (tx, tz), on the drop (sim/bass-cannon.ts, BASS_WAVE) */
  sendWave(x: number, z: number, tx: number, tz: number, yours?: boolean): void;
  /** you are where they can't follow you: in a safehouse, where they lose you as the police do */
  readonly hidden: boolean;
  toast(msg: string, secs?: number): void;
}

/** What manning a box yourself (#2140) needs: you on foot, whom it puts on the box's spot, where you look and whether
 * you fire. */
export interface BassBoxSeatDeps {
  readonly player: { x: number; z: number; h: number; y: number; vy: number; floor: number };
  /** you are on foot, out of a house */
  readonly onFoot: boolean;
  /** the way the camera looks (rad, 0 north, as a car's heading) */
  readonly aimYaw: number;
  /** the fire input is held */
  readonly firing: boolean;
  /** what the middle of the view is on past you (the ground, a house, a person, a car), written to `out`, or its line's far
   * end when it is on nothing, as the false answer says; past `under`, the car the box stands on. The paint shots go there */
  lookingAt(out: { x: number; y: number; z: number }, under: Car): boolean;
  /** the height (m) `car` is drawn at, its wheels' bottom: the cones stand BASS_BOX_SPEAKER.y over it */
  heightOf(car: Car): number;
  /** fires one of the box's paint shots, as the weapons fly theirs: `sizeK` of the pickadoll's, its colour from `seed`;
   * it passes through `from`, the car the box stands on, and looks as `flare` says */
  shoot(shot: Readonly<GunShot>, sizeK: number, seed: number, from: Car, flare: Readonly<ShotFlare>): void;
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
  /** manning a box yourself, with the cannon (#2140) */
  readonly seat?: BassBoxSeatDeps;
}

/** What the test hook reads of each crew: its id, its mode by name, and where its car is and how fast it goes. */
export type CrewsReport = readonly {
  id: string;
  mode: string | null;
  lapsLeft: number; // of its outing, while it cruises
  car: { x: number; z: number; h: number; v: number } | null;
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
  private readonly push = { dx: 0, dz: 0 };
  /** the car whose bass box you man (#2140), null while you don't */
  private boxCar: Car | null = null;
  /** the last box you got down from, its turret turning back to straight behind: no crew of its own does that */
  private boxLeft: Car | null = null;
  /** the beat your box's music had got to at the last step, null before the first */
  private yourBeat: number | null = null;
  /** blasts you have fired from it */
  yourFired = 0;
  /** what the box you man fires: bass blasts on the kicks, or paint shots; kept from one box to the next */
  yourMode: BassBoxMode = BassBoxMode.MUSIC;
  /** paint shots the box you man has fired */
  yourShots = 0;
  /** the cone the next paint shot leaves (0 left, 1 right) */
  private paintCone = 0;
  private kickNow = false; // a kick of the music falls on the paint shot being fired: it is the big one
  private readonly paintShot: GunShot = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  private readonly lookAt = { x: 0, y: 0, z: 0 };

  constructor(g: CrewsLabDeps) {
    this.g = g;
  }

  /** One fixed step (`dt`, s). */
  step(dt: number) {
    if (!this.g.started) return;
    for (const c of this.crews) this.stepOne(c, dt);
    this.stepSeat(dt);
  }

  /** Whether you man a bass box yourself (#2140): up on its bed, aiming it. */
  get onBox(): boolean {
    return this.boxCar !== null;
  }

  /** The car whose box you could climb onto (#2140): one wearing a box, standing still, not a crew's, its tail within
   * CLIMB_M of you on foot; null if none. */
  boxNear(): Car | null {
    const { seat, cannon, cars } = this.g;
    if (!seat || !cannon || this.boxCar || !seat.onFoot) return null;
    for (const c of cars) {
      if (
        !c.parts[PART_SLOTS.BASS_BOX] ||
        c.mode === CarMode.CREW ||
        c.saleKr || // on Skroten's lot it is for sale, not to play
        wrecked(c) ||
        Math.abs(c.v) > CLIMB_STILL_MS
      )
        continue;
      const tail = c.T.lengthM / 2,
        tx = c.x - Math.sin(c.h) * tail,
        tz = c.z + Math.cos(c.h) * tail;
      if (Math.hypot(seat.player.x - tx, seat.player.z - tz) < CLIMB_M) return c;
    }
    return null;
  }

  /** E at a box's car: you climb onto its bed and man it; whether there was one to climb. */
  climbOn(): boolean {
    const c = this.boxNear();
    if (!c) return false;
    this.boxCar = c;
    this.yourBeat = null;
    this.standAtBox(c);
    return true;
  }

  /** E again, or the box no longer yours to man: you climb down behind its car. */
  climbDown() {
    const c = this.boxCar,
      p = this.g.seat?.player;
    this.boxCar = null;
    this.boxLeft = c;
    if (!c || !p) return;
    const back = c.T.lengthM / 2 + DOWN_BEHIND_M;
    p.x = c.x - Math.sin(c.h) * back;
    p.z = c.z + Math.cos(c.h) * back;
  }

  /** For the test hook: each crew's mode, by name, where its car is, and its cannon. */
  get report(): CrewsReport {
    return this.crews.map(c => ({
      id: c.def.id,
      mode: Object.keys(CrewMode).find(k => CrewMode[k as keyof typeof CrewMode] === c.state.mode) ?? null,
      lapsLeft: c.state.lapsLeft,
      car: c.car ? { x: c.car.x, z: c.car.z, h: c.car.h, v: c.car.v } : null,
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

  /** You are put back somewhere safe (a respawn: Gripen!, R or knocked out): every crew loses you and cools off, and you
   * are off any box you manned, where you were put. */
  calm() {
    this.boxLeft = this.boxCar ?? this.boxLeft;
    this.boxCar = null;
    for (const c of this.crews) {
      c.angryS = 0;
      c.shoutDue = false;
    }
  }

  /** Whether `car`'s bass box is manned as the cannon, by its crew's gunner or by you. */
  armed(car: Car): boolean {
    if (car === this.boxCar) return !!this.g.seat?.firing && this.yourMode === BassBoxMode.MUSIC; // your own box warns of nothing: armed only while it fires blasts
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
    if (cruising && (Math.hypot(car.x - g.you.x, car.z - g.you.z) < LOOK_FAR_M || homingIn(s, c.def))) {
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

  // the box you man: off it when its car moves, goes or turns its crew's; otherwise its turret turns to where you look,
  // you stand behind it, and with the fire input held, a blast on each of the music's kicks, the drop's a wave too
  private stepSeat(dt: number) {
    const c = this.boxCar,
      { seat, cannon, cars } = this.g,
      left = this.boxLeft;
    if (left && left !== c) {
      const most = BASS_BOX_MOUNT.turnRadS * dt;
      left.turretYaw -= Math.max(-most, Math.min(most, left.turretYaw));
      if (left.turretYaw === 0 || left.mode === CarMode.CREW) this.boxLeft = null; // a crew's own turns it from here
    }
    if (!c) return;
    if (
      !seat ||
      !cannon ||
      !seat.onFoot ||
      !cars.includes(c) ||
      wrecked(c) ||
      Math.abs(c.v) > OFF_BOX_MS ||
      c.mode === CarMode.CREW ||
      !c.parts[PART_SLOTS.BASS_BOX]
    ) {
      this.climbDown();
      return;
    }
    const at = mountAt(c, BASS_BOX_MOUNT, this.at);
    c.turretYaw = aimMount(
      c.turretYaw,
      c,
      BASS_BOX_SEAT_MOUNT,
      at.x + Math.sin(seat.aimYaw) * AIM_AHEAD_M,
      at.z - Math.cos(seat.aimYaw) * AIM_AHEAD_M,
      dt,
    );
    this.standAtBox(c);
    const last = this.yourBeat,
      beat = cannon.beatOf(c) ?? (last ?? 0) + (dt * cannon.kicks.bpm) / 60;
    this.yourBeat = beat;
    if (this.yourMode === BassBoxMode.FIRE) {
      this.spray(c, last, beat);
      return;
    }
    if (!seat.firing || c.bassBoxOff || last === null || beat <= last || beat - last > 1) return;
    eachKick(cannon.kicks, last, beat, this.fireYours);
  }

  /** Switches what the box you man fires; what you say, or null when you man none. */
  switchMode(): string | null {
    if (!this.boxCar) return null;
    this.yourMode = this.yourMode === BassBoxMode.MUSIC ? BassBoxMode.FIRE : BassBoxMode.MUSIC;
    return MODE_SAID[this.yourMode];
  }

  // the fire mode: while you hold fire, paint shots stream from the cones in turn, the music or no music
  private readonly markKick = () => {
    this.kickNow = true;
  };

  private spray(c: Car, last: number | null, beat: number) {
    const { seat, cannon } = this.g,
      n = PAINT_SHOTS_PER_BEAT;
    // a stall or a jump in the music fires nothing it missed
    if (!seat?.firing || !cannon || last === null || beat <= last || beat - last > 1) return;
    const first = Math.floor(last * n) + 1,
      end = Math.floor(beat * n);
    if (first > end) return; // no shot falls in this step: no cast either
    // one cast a step: the camera and what it looks at don't move between this step's slots
    const to = this.lookAt;
    seat.lookingAt(to, c); // on nothing, the line's far end: the sky's tilt
    for (let slot = first; slot <= end; slot++) {
      // switched off, the box has no kick to throb with
      this.kickNow = false;
      if (!c.bassBoxOff) eachKick(cannon.kicks, (slot - 1) / n, slot / n, this.markKick);
      const at = mountAt(c, BASS_BOX_MOUNT, this.at),
        heading = mountHeading(c.h, c.turretYaw),
        fx = Math.sin(heading),
        fz = -Math.cos(heading),
        side = this.paintCone === 0 ? -1 : 1, // left of the way it fires: the right's (cos h, sin h) turned round
        out = BASS_BOX_DEPTH_M / 2,
        s = this.paintShot;
      s.x = at.x + fx * out + Math.cos(heading) * side * BASS_BOX_CONE_APART_M;
      s.z = at.z + fz * out + Math.sin(heading) * side * BASS_BOX_CONE_APART_M;
      s.y = seat.heightOf(c) + BASS_BOX_SPEAKER.y; // as its music's speaker is (bass-boxes.ts), on a slope too
      const pitch = Math.max(
          -PAINT_DIP_MAX_RAD,
          Math.min(PAINT_RISE_MAX_RAD, Math.atan2(to.y - s.y, Math.hypot(to.x - s.x, to.z - s.z)) + PAINT_LOFT_RAD),
        ),
        flat = Math.cos(pitch) * PAINT_MS;
      s.vx = fx * flat;
      s.vz = fz * flat;
      s.vy = Math.sin(pitch) * PAINT_MS;
      const onKick = this.kickNow,
        inBeat = ((slot % n) + n) % n,
        flare = c.bassBoxOff
          ? PAINT_FLARE
          : onKick
            ? PAINT_KICK_FLARE
            : inBeat === PAINT_OPEN_AT
              ? PAINT_OPEN_FLARE
              : inBeat % 2 === 0
                ? PAINT_TICK_FLARE
                : PAINT_FLARE;
      seat.shoot(s, onKick ? PAINT_KICK_SIZE_K : PAINT_SIZE_K, PAINT_SEEDS[this.paintCone], c, flare);
      this.paintCone = 1 - this.paintCone;
      this.yourShots++;
    }
  }

  // you, on the gunner's spot behind the turret as it is turned, facing the way it fires
  private standAtBox(c: Car) {
    const p = this.g.seat?.player;
    if (!p) return;
    const at = mountAt(c, BASS_BOX_MOUNT, this.at),
      heading = mountHeading(c.h, c.turretYaw);
    p.x = at.x - Math.sin(heading) * BASS_BOX_GUNNER_M;
    p.z = at.z + Math.cos(heading) * BASS_BOX_GUNNER_M;
    p.h = heading;
    p.y = p.floor = carTopAt(c, p.x, p.z); // up on the bed, not in it
    p.vy = 0;
  }

  private readonly fireYours = (_beat: number, isDrop: boolean) => {
    const c = this.boxCar,
      { cannon } = this.g;
    if (!c || !cannon) return;
    const at = mountAt(c, BASS_BOX_MOUNT, this.at),
      heading = mountHeading(c.h, c.turretYaw);
    cannon.blast(at.x, at.z, heading, BASS_CANNON.KICK, true);
    // a crew whose car stands in the blast turns on you, as a shot at it does
    for (const crew of this.crews)
      if (
        crew.car &&
        crew.car !== c &&
        conePush(at.x, at.z, heading, BASS_CANNON.REACH_M, BASS_CANNON.HALF_RAD, crew.car.x, crew.car.z, this.push) > 0
      )
        this.anger(crew);
    if (isDrop)
      cannon.sendWave(
        at.x,
        at.z,
        at.x + Math.sin(heading) * WAVE_AHEAD_M,
        at.z - Math.cos(heading) * WAVE_AHEAD_M,
        true,
      );
    this.yourFired++;
  };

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
      lost.keeper = Keeper.VILLAGE;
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
