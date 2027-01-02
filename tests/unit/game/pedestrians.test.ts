import { describe, expect, it } from 'vitest';
import { SKIN } from '#game/appearance-colours';
import { BATHER_SPOTS, BATHERS_MAX, BatherKind } from '#game/bathers';
import { CarMode } from '#game/cars';
import {
  BATHER_COURT_LINES,
  BATHER_TOWEL_LINES,
  BATHER_WATER_LINES,
  CHAT_LINES,
  NIGHT_CHAT_LINES,
  TIRED_LINES,
} from '#game/dialogue/pedestrians';
import {
  Crowd,
  type CrowdCar,
  type CrowdDeps,
  DARK_WALK_ON_S,
  type Dodge,
  MAD_GIVE_UP_M,
  MAD_S,
  MAD_SHOUT_GAP_S,
  NIGHT_PACE_UP,
  NIGHT_STOP_CUT,
  NIGHT_WALK_LONGER,
  NPC_MAX,
  type Npc,
  PASS_GAP_S,
  PASS_M,
  SHOVE_HP,
  STAND_MIN_LIGHT,
  TALK_FORGET_S,
  TALK_REACH_M,
  TALK_STAND_S,
  TIRED_AFTER,
  TIRED_LOOK_S,
} from '#game/pedestrians';
import { PERSON_RADIUS_M } from '#game/sim/car-body';
import { damageFighter, FIGHTER, newFighter, Team } from '#game/sim/fighter';
import { GLANCE_BASE_M, GLANCE_RAGGAR_M, RAGGAR_MAX } from '#game/sim/raggar';
import { SpeakerKind, Speech } from '#game/sim/speech';
import { newWitness, type Witness, WitnessMode } from '#game/sim/witness-modes';
import type { BuildingIndex } from '#world/buildings';
import { type Label, LabelKind, type WorldData } from '#world/data';
import { Decks } from '#world/decks';
import { Heightfield } from '#world/heightfield';
import { landmarkPoint } from '#world/landmarks';
import { inFrame } from '#world/polygon';
import { makeRnd } from '#world/random';
import { ROAD_CELL_M, type RoadLine } from '#world/roads';
import {
  BATHING_JETTY,
  BEACH_LABEL,
  BEACH_SPOT,
  DIVING_JETTY,
  shallows,
  WAY_IN,
  withSlattsjon,
} from '#world/slattsjon';
import { WaterBodies } from '#world/water-shapes';
import data from '../../../data/vrigstad.json';

// a round car (as long as it's wide), so its spine is a point and the crowd's push is plain distance
const car = (x: number, z: number, v = 0, vh = 0, mode: CarMode = CarMode.PARKED): CrowdCar => ({
  x,
  z,
  h: vh,
  vh,
  v,
  mode,
  T: { lengthM: 1.8, widthM: 1.8 },
});

// One footpath along x from -200 to 200 and no roads in the grid (so nothing spawns); the player on foot at the origin.
// With sideM, it's a street instead, whose walkers keep that far to their side of the middle.
// With a town (below), its paths, houses and seeded stream replace those, and people spawn.
function crowd(sideM = 0, town?: ReturnType<typeof townAt>) {
  const toasts: string[] = [],
    later: string[] = [],
    hurts: number[] = [],
    shoves: { dx: number; dz: number }[] = [],
    rolls = { n: 0 }, // how often the game's stream is rolled
    // a house wall the crowd collides with: none unless a test sets one (pushes o out and says so, as BuildingIndex.collide)
    walls = {
      collide: (_o: { x: number; z: number }, _r: number, _from?: { x: number; z: number }) => false,
    },
    // no water unless a test puts some in; wet ground is 1 m deep unless a test says how deep
    lake = {
      isWet: (_x: number, _z: number) => false,
      depthAt: (x: number, z: number): number => (lake.isWet(x, z) ? 1 : 0),
    },
    // a jetty that keeps waders off (Decks.keepOff, from feet at the ground they came from): none unless a test sets one
    jetty = {
      keepOff: (_o: { x: number; z: number }, _x0: number, _z0: number) => false,
      // the way over the planks (Decks.wayOver): straight there unless a test sets a jetty
      wayOver: (from: { x: number; z: number }, to: { x: number; z: number }, out: { x: number; z: number }) => {
        out.x = to.x;
        out.z = to.z;
        return Math.hypot(to.x - from.x, to.z - from.z);
      },
    };
  const player = { x: 0, z: 0 },
    // knocks: whether the ragdolls take a car's hit (your car, fast enough, room for one more): they decide, not the crowd
    drive = {
      riding: false,
      rideRadiusM: null as number | null, // riding, what you ride if it isn't a car
      outOfReach: false,
      airborne: false,
      knocks: false,
      raggar: 0,
      emptied: false,
    },
    // how dark it is, and how lit the ground is wherever anyone stands (one value for the whole path)
    sky = { dark: 0, light: 1 },
    clock = { hour: 10 },
    cars: CrowdCar[] = [],
    speech = new Speech();
  const path: RoadLine = {
    p: [
      [-200, 0],
      [200, 0],
    ],
    c: sideM ? 3 : 9,
    n: '',
  } as unknown as RoadLine;
  const deps: CrowdDeps = {
    roads: town?.roads ?? { lines: [path], forEachCell: () => {} },
    // only what the pedestrians touch; a real index needs the map data
    buildings: {
      collide: (o: { x: number; z: number }, r: number, _over?: unknown, from?: { x: number; z: number }) =>
        walls.collide(o, r, from),
      footprints: town?.footprints ?? [],
    } as unknown as BuildingIndex,
    labels: town?.labels ?? [],
    walkOffset: () => sideM,
    coarse: false,
    get hour() {
      return clock.hour;
    },
    get dark() {
      return sky.dark;
    },
    lightAt: () => sky.light,
    inWater: (x, z) => lake.isWet(x, z),
    waterDepthAt: (x, z) => lake.depthAt(x, z),
    offDeck: (o, x0, z0) => jetty.keepOff(o, x0, z0),
    wayOver: (from, to, out) => jetty.wayOver(from, to, out),
    rnd: () => {
      rolls.n++;
      return town?.rnd() ?? 0.5;
    },
    pick: a => a[0],
    advance: n => {
      n.dir = -n.dir;
      n.a += n.dir > 0 ? 0 : 1;
    },
    cars,
    hit: () => drive.knocks,
    player,
    get riding() {
      return drive.riding;
    },
    get rideRadiusM() {
      return drive.rideRadiusM;
    },
    get outOfReach() {
      return drive.outOfReach;
    },
    get raggar() {
      return drive.raggar;
    },
    get emptied() {
      return drive.emptied;
    },
    toast: msg => {
      toasts.push(msg);
    },
    sayLater: line => {
      later.push(line);
    },
    speech,
    shove: (dx, dz, hp) => {
      if (drive.airborne) return false;
      shoves.push({ dx, dz });
      player.x += dx;
      player.z += dz;
      hurts.push(hp);
      return true;
    },
  };
  const c = new Crowd(deps);
  // standing still on the path 30 m east of the player
  const n: Npc = {
    id: 1,
    ri: 0,
    a: 0,
    dir: 1,
    t: 230,
    side: 1,
    speed: 1.2,
    idle: 100,
    walk: 20,
    x: 30,
    z: 0,
    h: 0,
    phase: 0,
    first: false,
    gawk: 0,
    mad: 0,
    cool: 0,
    look: { shirt: '', pants: '', hair: '' },
    scale: 1,
  };
  c.npcs.push(n);
  const run = (secs: number) => {
    for (let t = 0; t < secs; t += 0.05) c.update(player, 0.05);
  };
  return {
    c,
    n,
    player,
    drive,
    sky,
    clock,
    cars,
    toasts,
    later,
    hurts,
    shoves,
    rolls,
    walls,
    lake,
    jetty,
    speech,
    run,
  };
}

describe('people and the horse you ride', () => {
  it('are kept out of the horse, where in a car they are left to the car', () => {
    for (const rideRadiusM of [0.9, null]) {
      const w = crowd();
      w.drive.riding = true;
      w.drive.rideRadiusM = rideRadiusM;
      w.n.x = 0.5; // half a metre east of where you sit
      w.n.t = w.n.x + 200;
      w.run(0.05);
      if (rideRadiusM) expect(w.n.x).toBeGreaterThanOrEqual(rideRadiusM + PERSON_RADIUS_M - 1e-9);
      else expect(w.n.x).toBeCloseTo(0.5, 1);
    }
  });
});

describe('pedestrians glancing at your car', () => {
  // standing between the range everyone glances from and the range of the loudest car, north-facing, east of the player
  const standingBetween = (raggar: number) => {
    const w = crowd();
    w.drive.riding = true;
    w.drive.raggar = raggar;
    w.n.x = GLANCE_BASE_M + GLANCE_RAGGAR_M / 2;
    w.n.t = w.n.x + 200; // its place along the path, which starts at x = -200
    w.run(1);
    return w.n.h;
  };

  it('turn to look at a loud car from further off than at a plain one', () => {
    expect(standingBetween(RAGGAR_MAX)).toBeCloseTo(-Math.PI / 2, 1); // facing west, at the player
    expect(standingBetween(0)).toBe(0); // still facing north
  });
});

describe('a crowd larger than the area and the hour want', () => {
  // the fixture's grid has no roads, so it wants nobody: everyone is one too many
  it('loses one calm person at a time, far from the player, never anyone near, angry or knocked down', () => {
    const w = crowd();
    const far: Npc = { ...w.n, x: 180 },
      farther: Npc = { ...w.n, x: 190 },
      angry: Npc = { ...w.n, x: 185, mad: MAD_S },
      down: Npc = { ...w.n, x: 175, down: true };
    w.c.npcs.push(angry, down, far, farther);
    w.c.update(w.player, 0.05);
    expect(w.c.npcs).toHaveLength(4); // one went: the last calm one
    expect(w.c.npcs).not.toContain(farther);
    expect(w.c.npcs).toContain(w.n); // 30 m away: too near
    expect(w.c.npcs).toContain(angry);
    expect(w.c.npcs).toContain(down);
  });
});

describe('pedestrians you drive into', () => {
  it('get angry when a hit knocks them over', () => {
    const w = crowd();
    w.cars.push(car(30, 1)); // within reach: 0.9 m of body and 0.4 m of person, 1 m apart
    w.drive.riding = true;
    w.drive.knocks = true;
    w.run(0.05);
    expect(w.n.down).toBe(true);
    expect(w.n.mad).toBe(MAD_S);
    expect(w.later).toHaveLength(1); // after the police line, not over it
    expect(w.toasts).toHaveLength(0);
  });

  it('shout once for a car through a group, not once each', () => {
    const w = crowd();
    w.cars.push(car(30, 1));
    w.drive.riding = true;
    w.drive.knocks = true;
    const second: Npc = { ...w.n, x: 31 };
    w.c.npcs.push(second);
    w.run(0.05);
    expect(w.n.down && second.down).toBe(true);
    expect(second.mad).toBe(MAD_S); // both angry
    expect(w.later).toHaveLength(1);
    w.run(MAD_SHOUT_GAP_S);
    w.c.npcs.push({ ...w.n, down: false, mad: 0, x: 30 });
    w.run(0.05);
    expect(w.later).toHaveLength(2); // the next knock-down, once the gap is over
  });

  it("stay calm when a car's hit doesn't knock them over: too slow, another car's, or no ragdoll free", () => {
    const w = crowd();
    w.cars.push(car(30, 1));
    w.drive.riding = true;
    w.run(0.05);
    expect(w.n.down).toBeFalsy();
    expect(w.n.mad).toBe(0);
    expect(w.later).toHaveLength(0);
  });

  it('run the player down on foot and shove them', () => {
    const w = crowd();
    w.n.mad = MAD_S;
    w.run(8);
    expect(w.hurts[0]).toBe(SHOVE_HP);
    expect(w.shoves[0].dx).toBeLessThan(0); // pushed away from them: they came from the east
    expect(Math.hypot(w.player.x, w.player.z)).toBeGreaterThan(0.5);
    expect(w.toasts.length).toBeGreaterThan(0);
  });

  it('check the walls from where they stood after the last check, past a move made in between', () => {
    // a step back from a shot (pickadoll.ts) moves them without a wall check: the next one must start from before it,
    // or a room's thin wall would let it through
    const w = crowd(),
      froms: { x: number; z: number }[] = [];
    w.walls.collide = (_o, _r, from) => {
      if (from) froms.push({ ...from });
      return false;
    };
    w.c.update(w.player, 0.05);
    const x = w.n.x;
    w.n.x += 0.5;
    w.c.update(w.player, 0.05);
    expect(froms.at(-1)).toEqual({ x, z: w.n.z });
  });

  it("wading after the player, stop at a jetty's side rather than step up onto it (#2602)", () => {
    const w = crowd();
    // the player stands beyond a jetty 2 m wide across the way, its top 1.6 m over the lake bed they wade on
    const decks = new Decks([{ x: 15, z: 10, angle: Math.PI, planks: [{ u0: -1, u1: 1, v0: 0, v1: 20 }] }], () => 0);
    w.lake.isWet = (x, z) => !decks.onDeck(x, z);
    w.jetty.keepOff = (o, x0, z0) => decks.keepOff(o, x0, z0, -1.2);
    w.n.mad = MAD_S;
    for (let t = 0; t < 8; t += 0.05) {
      w.c.update(w.player, 0.05);
      expect(decks.onDeck(w.n.x, w.n.z)).toBe(false);
    }
    expect(w.n.x).toBeGreaterThan(15);
  });

  it('wait where they are while the player is in a car, rather than run into it', () => {
    const w = crowd();
    w.n.mad = MAD_S;
    w.drive.riding = true;
    w.run(2);
    expect(w.n.x).toBe(30);
    expect(w.shoves).toHaveLength(0);
    w.drive.riding = false; // out of the car: the chase goes on
    w.run(1);
    expect(w.n.x).toBeLessThan(30);
  });

  it('stop at the water’s edge after a player who swims out, and give up there (#1107)', () => {
    const w = crowd();
    w.lake.isWet = x => x < 10; // the shore 10 m east of the player, who is out in the lake
    w.n.mad = MAD_S;
    w.run(4);
    expect(w.n.x).toBeGreaterThanOrEqual(10); // on the last dry ground
    expect(w.n.x).toBeLessThan(10.5);
    expect(w.shoves).toHaveLength(0);
    w.run(MAD_S);
    expect(w.n.mad).toBeLessThanOrEqual(0); // calmed down
  });

  it('wade no deeper after a swimmer, when something put them in the shallows (#1107)', () => {
    const w = crowd();
    w.lake.isWet = x => x < 30;
    w.lake.depthAt = x => (x < 10 ? 1.5 : x < 30 ? 0.3 : 0); // the player swims; the chaser stands knee-deep further out
    w.n.x = 20;
    w.n.mad = MAD_S;
    w.run(4);
    expect(w.n.x).toBeGreaterThanOrEqual(10); // still in the shallows, short of the deep water
    expect(w.shoves).toHaveLength(0);
  });

  it('walk out of the water after the player, when something put them in it', () => {
    const w = crowd();
    w.lake.isWet = x => x > 20; // they stand in the lake, the player ashore
    w.n.mad = MAD_S;
    w.run(8);
    expect(w.shoves.length).toBeGreaterThan(0);
  });

  it("don't shout at a player they can't push: on a car's roof or in the air", () => {
    const w = crowd();
    w.n.mad = MAD_S;
    w.drive.airborne = true;
    w.run(8);
    expect(w.shoves).toHaveLength(0);
    expect(w.toasts).toHaveLength(0);
  });

  it('give up when the player is out of reach (a safehouse, the Gripen! card), and shove nobody', () => {
    const w = crowd();
    w.n.mad = MAD_S;
    w.drive.outOfReach = true;
    w.run(8);
    expect(w.n.mad).toBe(0);
    expect(w.shoves).toHaveLength(0);
  });

  it('give up when the player gets far away, then run back to their path', () => {
    const w = crowd();
    w.n.mad = MAD_S;
    w.n.x = MAD_GIVE_UP_M + 10;
    w.n.z = 20;
    w.run(0.05);
    expect(w.n.mad).toBe(0);
    expect(w.n.lost).toBeGreaterThan(0);
    w.run(25); // about 45 m back at twice their walking speed
    expect(Math.abs(w.n.z)).toBeLessThan(0.5);
    expect(w.hurts).toHaveLength(0);
  });

  it('run all the way back to their path after a long chase, rather than jump onto it', () => {
    const w = crowd();
    w.n.mad = 0.05;
    w.n.z = 40; // 40 m off the path when they calm down
    w.player.x = 30;
    w.player.z = 40;
    w.run(0.05);
    const s = w.n.speed * 2; // LOST_RUN
    expect(w.n.lost).toBeGreaterThan(40 / s);
    let jump = 0;
    for (let t = 0; t < 30; t += 0.05) {
      const z = w.n.z;
      w.c.update(w.player, 0.05);
      jump = Math.max(jump, Math.abs(w.n.z - z));
    }
    expect(Math.abs(w.n.z)).toBeLessThan(0.5);
    expect(jump).toBeLessThan(1); // never more than a step's run at a time
  });

  it('are left out of a stare while angry: they are already after you', () => {
    const w = crowd();
    w.n.mad = MAD_S;
    w.n.idle = 0;
    w.c.stare(w.n, 5, 10);
    expect(w.n.idle).toBe(0);
  });
});

describe('people standing together', () => {
  // w.n stands 30 m east of the player (out of the 8 m glance); m walks up behind them on the same path and stops
  const standBeside = (gapM: number) => {
    const w = crowd();
    const m: Npc = { ...w.n, id: 2, t: w.n.t + gapM, x: w.n.x + gapM, idle: 0, walk: 0.01 };
    w.c.npcs.push(m);
    return { ...w, m };
  };
  const toward = (from: Npc, to: Npc) => Math.atan2(to.x - from.x, -(to.z - from.z));

  it('turn to face each other when one stops close to another', () => {
    const w = standBeside(1.5);
    w.run(3);
    expect(w.n.chatId).toBe(w.m.id);
    expect(w.m.chatId).toBe(w.n.id);
    expect(w.n.h).toBeCloseTo(toward(w.n, w.m), 2); // east, at the other
    expect(w.m.h).toBeCloseTo(toward(w.m, w.n), 2); // west, back at them
  });

  it('face where the other ends up standing, not where they trail behind it as they stop', () => {
    // a street with a walker 1 m each side of the middle: n stands on the south side, settled; m walks east on the north
    // side, 0.4 m short of the spot across from n where they stop, and still eases there afterwards
    const w = crowd(1);
    w.n.z = 1;
    const m: Npc = { ...w.n, id: 2, side: -1, t: w.n.t - 0.06, x: w.n.x - 0.4, z: -1, idle: 0, walk: 0.01 }; // one 0.05 s step to its stop
    w.c.npcs.push(m);
    w.run(3);
    expect(w.n.chatId).toBe(m.id);
    expect(m.x).toBeCloseTo(w.n.x, 2); // settled straight across
    expect(w.n.h).toBeCloseTo(toward(w.n, m), 2); // north, not north-west at where m was
    expect(Math.cos(m.h - toward(m, w.n))).toBeCloseTo(1, 4); // south, back at n: π or -π
  });

  it('face where a partner who stopped a moment ago ends up standing, not where they still trail it', () => {
    // m stops first on the north side, 0.4 m short of their spot across from where n stops; n walks on for a few
    // more steps and stops on the south side while m is still easing into place
    const w = crowd(1);
    Object.assign(w.n, { t: w.n.t - 0.3, x: w.n.x - 0.3, z: 1, idle: 0, walk: 0.201 }); // five 0.05 s steps to its stop
    const m: Npc = { ...w.n, id: 2, side: -1, t: w.n.t + 0.24, x: w.n.x - 0.1, z: -1, idle: 0, walk: 0.01 }; // one step
    w.c.npcs.push(m);
    w.run(0.25);
    expect(w.n.chatId).toBe(m.id);
    expect(30 - m.x).toBeGreaterThan(0.1); // m still trails their spot at x = 30 when n pairs with them
    w.run(3);
    expect(m.x).toBeCloseTo(30, 2); // both settle at x = 30, straight across
    expect(w.n.h).toBeCloseTo(0, 2); // north, at m's spot, not north-west at where m was
  });

  it("don't pair with someone standing farther off", () => {
    const w = standBeside(4);
    w.run(3);
    expect(w.n.chatId).toBeUndefined();
    expect(w.m.chatId).toBeUndefined();
    expect(w.n.h).toBe(0); // as they stood
  });

  it('stare at the player instead while told to, then back at each other', () => {
    const w = standBeside(1.5);
    w.run(1);
    w.c.stare(w.n, 5, 2);
    w.run(1.5);
    expect(w.n.h).toBeCloseTo(toward(w.n, { ...w.n, x: w.player.x, z: w.player.z }), 2);
    w.run(3);
    expect(w.n.chatId).toBe(w.m.id);
    expect(w.n.h).toBeCloseTo(toward(w.n, w.m), 2);
  });

  it('part when one walks on, and the other keeps facing where they were', () => {
    const w = standBeside(1.5);
    w.run(3);
    w.n.idle = 0.01; // n's stop runs out: they walk on
    w.run(0.2);
    expect(w.n.chatId).toBeUndefined();
    expect(w.m.chatId).toBeUndefined();
    const h = w.m.h;
    w.run(1);
    expect(w.m.h).toBeCloseTo(h, 5); // no one to face: they hold their heading
  });

  it("roll the game's stream exactly as when nobody stands near", () => {
    // the deps are private to the crowd; the test counts the rolls through them
    const rolls = (gapM: number) => {
      const w = standBeside(gapM),
        g = (w.c as unknown as { g: CrowdDeps }).g,
        roll = g.rnd;
      let count = 0;
      g.rnd = () => {
        count++;
        return roll();
      };
      w.run(3);
      return { count, paired: w.m.chatId !== undefined };
    };
    const near = rolls(1.5),
      far = rolls(4);
    expect(near.paired).toBe(true);
    expect(far.paired).toBe(false);
    expect(near.count).toBe(far.count);
  });

  it("don't pair with someone about to walk on", () => {
    const w = standBeside(1.5);
    w.n.idle = 0.5; // under a second left
    w.run(0.2);
    expect(w.m.chatId).toBeUndefined();
  });

  it("don't pair when their stop falls in the dark: they walk on past", () => {
    const w = standBeside(1.5);
    w.sky.dark = 1;
    w.sky.light = STAND_MIN_LIGHT / 2;
    w.run(0.2);
    expect(w.m.idle).toBe(0);
    expect(w.m.walk).toBeGreaterThan(DARK_WALK_ON_S - 0.3);
    expect(w.m.chatId).toBeUndefined();
    expect(w.n.chatId).toBeUndefined();
  });

  it("don't pair while running back to their path", () => {
    const w = standBeside(1.5);
    w.m.lost = 5;
    w.m.x += 0.5; // off their place on the path
    w.run(0.2);
    expect(w.m.chatId).toBeUndefined();
  });

  it('part when one is thinned out of the crowd, the other keeping their heading', () => {
    // the fixture's grid has no roads, so the crowd thins one calm person farther than 150 m from the player every 0.4 s
    const w = standBeside(1.5);
    w.run(3); // paired near the player, who is too near for anyone to be thinned
    expect(w.n.chatId).toBe(w.m.id);
    w.player.x = -200; // now both are far: the next check thins one of them
    for (let i = 0; i < 20 && w.c.npcs.length === 2; i++) w.c.update(w.player, 0.05);
    const left = w.c.npcs.filter(p => p === w.n || p === w.m);
    expect(left).toHaveLength(1);
    expect(left[0].chatId).toBeUndefined();
  });

  it('part when one is knocked over, the other keeping their heading', () => {
    const w = standBeside(1.5);
    w.run(3);
    const h = w.m.h;
    w.cars.push(car(w.n.x, 1));
    w.drive.riding = true;
    w.drive.knocks = true;
    w.run(0.1);
    expect(w.n.down).toBe(true);
    expect(w.n.chatId).toBeUndefined();
    expect(w.m.chatId).toBeUndefined();
    w.cars.length = 0;
    w.run(1);
    expect(w.m.h).toBeCloseTo(h, 5);
  });

  it('copy as plain data while paired', () => {
    const w = standBeside(1.5);
    w.run(3);
    expect(w.n.chatId).toBe(w.m.id);
    const copy = JSON.parse(JSON.stringify(w.c.npcs)) as Npc[];
    expect(copy.find(p => p.id === w.n.id)?.chatId).toBe(w.m.id);
  });
});

describe('pedestrians and a car coming at them', () => {
  const EAST = Math.PI / 2; // a line of travel heading east, along the path
  // drives the car on east at its speed while the crowd steps, as the game's step would
  const drive = (w: ReturnType<typeof crowd>, c: CrowdCar, secs: number) => {
    for (let t = 0; t < secs; t += 0.05) {
      c.x += Math.sin(c.vh) * c.v * 0.05;
      c.z -= Math.cos(c.vh) * c.v * 0.05;
      w.c.update(w.player, 0.05);
    }
  };
  const aimed = (w: ReturnType<typeof crowd>, v: number, z = 0, mode: CarMode = CarMode.PLAYER) => {
    const c = car(w.n.x - 20, z, v, EAST, mode);
    w.cars.push(c);
    w.drive.riding = true;
    w.drive.knocks = true; // a hit knocks them over: the dodge has to keep them out of reach
    return c;
  };

  it('jump clear of a car at 8 m/s, freezing a moment first, and are not knocked over', () => {
    const w = crowd(),
      c = aimed(w, 8);
    drive(w, c, 1.3); // seen 10 m off, 1.25 s in: they freeze
    expect(w.n.dodge?.s).toBeGreaterThan(0);
    expect(Math.abs(w.n.z)).toBeLessThan(0.01);
    drive(w, c, 0.7); // then dash, before it reaches them at about 2.3 s
    expect(w.n.dodge).toBeDefined();
    expect(w.n.down).toBeFalsy();
    expect(Math.abs(w.n.z)).toBeGreaterThan(1.3); // off its path: 0.9 m of car and 0.4 m of person
    drive(w, c, 1);
    expect(w.n.down).toBeFalsy(); // it has gone by
  });

  it('still get hit by a car at 20 m/s', () => {
    const w = crowd(),
      c = aimed(w, 20);
    drive(w, c, 1.2);
    expect(w.n.down).toBe(true);
  });

  it('leave a car alone that passes wide of them, or that is parked', () => {
    const wide = crowd();
    drive(wide, aimed(wide, 8, 3), 3);
    expect(wide.n.dodge).toBeUndefined();
    const parked = crowd();
    parked.cars.push(car(parked.n.x - 3, 0));
    drive(parked, parked.cars[0], 1);
    expect(parked.n.dodge).toBeUndefined();
  });

  it('run back to their path after a car pushes them aside, rather than glide there', () => {
    const w = crowd();
    w.cars.push(car(w.n.x - 1, 0, 1, Math.PI / 2)); // moving, 1 m off: inside the 1.3 m of body and person
    w.run(0.05);
    expect(w.n.lost).toBeGreaterThan(0);
    expect(w.n.phase).toBeGreaterThan(0); // legs going as they're shoved
    w.cars.length = 0;
    w.run(3);
    expect(w.n.lost).toBe(0);
    expect(w.n.x).toBeCloseTo(30, 5); // back on their place on the path
  });

  it('settle beside a car parked over their spot, rather than run into it again and again', () => {
    const w = crowd();
    w.cars.push(car(w.n.x, 0.2));
    w.run(1);
    const { phase } = w.n;
    w.run(10); // past the 8 s after which someone lost is put on their spot
    expect(w.n.lost ?? 0).toBe(0);
    expect(w.n.phase).toBe(phase); // standing, not marching against it
  });

  it('step round an RC toy steered at them, where a car on the same line makes them jump', () => {
    const w = crowd(),
      c = aimed(w, 8);
    const toy = { ...c, T: { ...c.T, toy: true } };
    w.cars[w.cars.indexOf(c)] = toy;
    drive(w, toy, 1.3);
    expect(w.n.dodge).toBeUndefined();
    const real = crowd();
    drive(real, aimed(real, 8), 1.3);
    expect(real.n.dodge).toBeDefined();
  });

  it("don't jump from traffic, which keeps to its lane", () => {
    const w = crowd(),
      c = aimed(w, 8, 0, CarMode.AI);
    drive(w, c, 0.9);
    expect(w.n.dodge).toBeUndefined();
  });

  it("don't jump while angry", () => {
    const angry = crowd();
    angry.n.mad = MAD_S;
    angry.drive.riding = true; // you in your car nearby: they wait, glaring, rather than run at you
    const c = car(angry.n.x - 20, 0, 8, EAST, CarMode.PLAYER);
    angry.cars.push(c);
    drive(angry, c, 0.5);
    expect(angry.n.dodge).toBeUndefined();
  });

  it("roll the game's stream the same with a jump: it only puts their next stop off", () => {
    // walking east, due a new stop (two rolls) 1.5 s in: the jump, from 1.25 s, falls across it
    const walker = (w: ReturnType<typeof crowd>) => {
      w.n.idle = 0;
      w.n.walk = 1.5;
      return w;
    };
    const quiet = walker(crowd()),
      jumping = walker(crowd()),
      c = aimed(jumping, 8);
    drive(quiet, car(-1000, 0), 4);
    drive(jumping, c, 4);
    expect(jumping.n.dodge).toBeDefined();
    expect(jumping.n.down).toBeFalsy();
    expect(quiet.rolls.n).toBe(2);
    expect(jumping.rolls.n).toBe(quiet.rolls.n);
  });

  it('jump from a car reversing at them, and from a police car', () => {
    const reversing = crowd(),
      back = car(reversing.n.x + 20, 0, -8, EAST, CarMode.PLAYER); // east of them, nose east, backing west
    reversing.cars.push(back);
    reversing.drive.riding = true;
    drive(reversing, back, 1.4);
    expect(reversing.n.dodge).toBeDefined();
    const police = crowd(),
      p = aimed(police, 8, 0, CarMode.POLICE);
    drive(police, p, 1.4);
    expect(police.n.dodge).toBeDefined();
  });

  it('jump away from a house wall, to the other side of the car', () => {
    const w = crowd();
    // a wall 1 m north of the path's other side: everything south of z = 1 is open, beyond it is a house
    w.walls.collide = (o, r) => {
      if (o.z + r <= 1) return false;
      o.z = 1 - r;
      return true;
    };
    const c = aimed(w, 8);
    drive(w, c, 2);
    expect(w.n.down).toBeFalsy();
    expect(w.n.z).toBeLessThan(-1.3); // dashed south, away from the wall, out of the car's reach
  });

  it('jump away from the lake, to the other side of the car', () => {
    const w = crowd();
    w.lake.isWet = (_x, z) => z > 1; // the shore 1 m south of the path, on the side they'd jump to
    const c = aimed(w, 8);
    drive(w, c, 2);
    expect(w.n.down).toBeFalsy();
    expect(w.n.z).toBeLessThan(-1.3); // dashed north, onto dry land, out of the car's reach
  });

  it("don't jump with water on both sides", () => {
    const w = crowd();
    w.lake.isWet = (_x, z) => Math.abs(z) > 1; // on a jetty
    drive(w, aimed(w, 8), 0.8);
    expect(w.n.dodge).toBeUndefined();
  });

  it('give up a jump they were hit in, and never finish it later', () => {
    const w = crowd(),
      c = aimed(w, 20);
    drive(w, c, 1.2);
    expect(w.n.down).toBe(true);
    expect(w.n.dodge?.s ?? 0).toBe(0);
    // back on their feet, angry, then calm again: nothing sends them sideways along the old car's line
    w.cars.length = 0;
    w.n.down = false;
    w.n.mad = 0.1;
    const z = w.n.z;
    drive(w, c, 0.5);
    expect(w.n.dodge?.s ?? 0).toBe(0);
    expect(w.n.lost === undefined || Math.abs(w.n.z - z) < 1.5).toBe(true);
  });

  it('give up a jump when a shot knocks them over, and keep their way back once up', () => {
    const w = crowd(),
      c = aimed(w, 8);
    drive(w, c, 1.3);
    expect(w.n.dodge?.s).toBeGreaterThan(0);
    // a weapon hit, as the ragdolls do it: down, with no anger and nothing done to the jump
    w.n.down = true;
    w.cars.length = 0;
    w.c.update(w.player, 0.05);
    // up again, as the ragdolls' standUp leaves them: off their path, running back to it
    w.n.down = false;
    w.n.z = -5;
    w.n.lost = 5;
    for (let i = 0; i < 20; i++) w.c.update(w.player, 0.05); // a second up: an old jump would have run out and reset lost
    expect(w.n.dodge?.s ?? 0).toBe(0);
    expect(w.n.lost).toBeLessThan(5); // counting down, not started again at LOST_MAX_S or more
    expect(Math.abs(w.n.z)).toBeLessThan(5); // closing in on their path
  });

  it('clear a Volvo-size car at 13 m/s dead centre, and are hit at 17 m/s', () => {
    const volvo = (w: ReturnType<typeof crowd>, v: number) => {
      const c = { ...car(w.n.x - 25, 0, v, EAST, CarMode.PLAYER), T: { lengthM: 4.8, widthM: 1.8 } };
      w.cars.push(c);
      w.drive.riding = true;
      w.drive.knocks = true;
      return c;
    };
    const slow = crowd();
    drive(slow, volvo(slow, 13), 3);
    expect(slow.n.down).toBeFalsy();
    const fast = crowd();
    drive(fast, volvo(fast, 17), 3);
    expect(fast.n.down).toBe(true);
  });

  it('run back to their path once the car has gone', () => {
    const w = crowd(),
      c = aimed(w, 8);
    drive(w, c, 2);
    expect(w.n.lost).toBeGreaterThan(0);
    drive(w, c, 4);
    expect(Math.abs(w.n.z)).toBeLessThan(0.05);
  });

  it('stop facing the one they stood with when they jump, and so does the other', () => {
    const w = crowd(),
      m: Npc = { ...w.n, id: 2, t: w.n.t + 1.5, x: w.n.x + 1.5, idle: 0, walk: 0.01 };
    w.c.npcs.push(m);
    w.run(1);
    expect(w.n.chatId).toBe(m.id);
    const c = aimed(w, 8);
    drive(w, c, 1.3); // seen and frozen: the pair is over for both
    expect(w.n.dodge?.s).toBeGreaterThan(0);
    expect(w.n.chatId).toBeUndefined();
    expect(m.dodge?.s ?? 0).toBe(0); // the other hasn't jumped yet, so the pair was ended for them
    expect(m.chatId).toBeUndefined();
  });
});

describe('pedestrians after dark', () => {
  // walking on and on, with no stop due: how far they get in 2 s
  const walked = (dark: number) => {
    const w = crowd();
    Object.assign(w.n, { idle: 0, walk: 1e9 });
    w.sky.dark = dark;
    const t0 = w.n.t;
    w.run(2);
    return w.n.t - t0;
  };
  // one step at the end of a walk: the stop they take and the walk after it, and how often the game's stream rolled
  const stopAt = (dark: number, light = 1) => {
    const w = crowd();
    Object.assign(w.n, { idle: 0, walk: 0.01 });
    w.sky.dark = dark;
    w.sky.light = light;
    w.c.update(w.player, 0.05);
    return { idle: w.n.idle, walk: w.n.walk, rolls: w.rolls.n, w };
  };

  it('walk faster in the dark, eased in with it', () => {
    const day = walked(0);
    expect(walked(1)).toBeCloseTo(day * (1 + NIGHT_PACE_UP), 6);
    expect(walked(0.5)).toBeCloseTo(day * (1 + NIGHT_PACE_UP / 2), 6); // halfway through dusk: halfway there
  });

  it('stop less long and less often in the dark, eased in with it', () => {
    const day = stopAt(0),
      night = stopAt(1),
      dusk = stopAt(0.5);
    expect(day.idle).toBe(3 + 0.5 * 12); // the stop the rolls give by day, as before
    expect(night.idle).toBeCloseTo(day.idle * (1 - NIGHT_STOP_CUT), 6);
    expect(night.walk).toBeCloseTo(day.walk * (1 + NIGHT_WALK_LONGER), 6);
    expect(dusk.idle).toBeCloseTo(day.idle * (1 - NIGHT_STOP_CUT / 2), 6);
  });

  it("don't stand about where it's dark: they walk on and stop under the next light", () => {
    const dark = stopAt(1, STAND_MIN_LIGHT / 2);
    expect(dark.idle).toBe(0);
    expect(dark.walk).toBe(DARK_WALK_ON_S);
    dark.w.sky.light = 1; // walked on into a lamp's pool
    dark.w.run(DARK_WALK_ON_S + 0.1);
    expect(dark.w.n.idle).toBeGreaterThan(0);
  });

  it('by day the light at their feet makes no difference', () => {
    expect(stopAt(0, 0).idle).toBe(stopAt(0, 1).idle);
  });

  it("roll the game's stream the same for a stop by day and by night, and not at all while looking for light", () => {
    const day = stopAt(0).rolls,
      none = stopAt(0, 1),
      walkOn = stopAt(1, 0);
    expect(day).toBeGreaterThan(0);
    expect(stopAt(1).rolls).toBe(day); // a stop at night, in the light: the same two rolls
    // walking on from a dark spot rolls nothing: one roll fewer per number a stop takes
    Object.assign(none.w.n, { walk: 1e9 }); // a step with no stop due, to count what the rest of the step rolls
    const before = none.w.rolls.n;
    none.w.c.update(none.w.player, 0.05);
    const rest = none.w.rolls.n - before;
    expect(walkOn.rolls).toBe(rest);
    expect(day - rest).toBe(2);
  });

  it('never cut a stare short: someone stared at in the dark stands the stare out', () => {
    const w = crowd();
    Object.assign(w.n, { idle: 0, walk: 1e9 });
    w.sky.dark = 1;
    w.c.stare(w.n, 5, 3);
    w.run(2.5);
    expect(w.n.idle).toBeGreaterThan(0); // still standing, not hurried on by the night
    expect(w.n.idle).toBeCloseTo(3 - 2.5, 1);
  });
});

describe('a fighter in the crowd', () => {
  it('stands where it is put, and steps its own fighter: up whole after its time utslagen', () => {
    const { c, run } = crowd(),
      f = c.addFighter(10, 5, 1, { shirt: '', pants: '', hair: '' }, newFighter(Team.TARGETS, 100));
    damageFighter(f.fighter!, 100);
    run(FIGHTER.UTSLAGEN_S + 0.5);
    expect(f).toMatchObject({ x: 10, z: 5, h: 1 });
    expect(f.fighter).toMatchObject({ hp: 100, outS: 0 });
    c.removeFighter(f);
    expect(c.npcs).not.toContain(f);
  });

  it('is all that is left of an emptied crowd, however far off it is', () => {
    const { c, n, drive, run } = crowd(),
      f = c.addFighter(400, 0, 0, { shirt: '', pants: '', hair: '' }, newFighter(Team.TARGETS, 100));
    drive.emptied = true;
    run(1);
    expect(c.npcs).toEqual([f]);
    expect(c.npcs).not.toContain(n);
  });
});

// A footpath through each of the crowd's cells (ROAD_CELL_M) in a square round (atM, atZ), far from Torget's
// extra crowd. A built-up town has 16 houses in every cell, which makes it as busy as houses alone can; else none.
function townAt(atM: number, builtUp: boolean, labels: Label[] = [], atZ = atM) {
  const lines: RoadLine[] = [],
    cells: [number, number][] = [],
    footprints: { x0: number; x1: number; z0: number; z1: number }[] = [],
    mid = Math.round(atM / ROAD_CELL_M),
    midZ = Math.round(atZ / ROAD_CELL_M);
  for (let i = mid - 8; i <= mid + 8; i++)
    for (let j = midZ - 8; j <= midZ + 8; j++) {
      const x = i * ROAD_CELL_M,
        z = (j + 0.5) * ROAD_CELL_M;
      lines.push({
        p: [
          [x, z],
          [x + ROAD_CELL_M, z],
        ],
        c: 9,
        n: '',
      } as unknown as RoadLine);
      cells.push([i, j]);
      if (builtUp)
        for (let k = 0; k < 16; k++)
          footprints.push({ x0: x + ROAD_CELL_M / 2, x1: x + ROAD_CELL_M / 2, z0: z, z1: z });
    }
  const roads = {
    lines,
    forEachCell: (f: (x: number, z: number) => void) => {
      for (const [i, j] of cells) f(i, j);
    },
  };
  return { roads, footprints, labels, rnd: makeRnd(1) };
}

describe('the crowd filling and emptying round the player', () => {
  const AT_M = 1000,
    FAR_M = 250; // the despawn radius
  // the player in a town of their own, with nobody in it yet
  const inTown = (builtUp: boolean) => {
    const w = crowd(0, townAt(AT_M, builtUp));
    w.c.npcs.length = 0;
    w.player.x = w.player.z = AT_M;
    return w;
  };
  const distM = (w: ReturnType<typeof crowd>, p: Npc) => Math.hypot(p.x - w.player.x, p.z - w.player.z);

  it('fills a built-up area to the most people at once, and a bare one with only a few', () => {
    const town = inTown(true),
      country = inTown(false);
    town.c.update(town.player, 0.05);
    country.c.update(country.player, 0.05);
    expect(town.c.npcs).toHaveLength(NPC_MAX);
    expect(country.c.npcs).toHaveLength(4); // density 0.04: 42 * 0.04 * 2.2, rounded
  });

  it("gathers more people round a place's name, but not round one the crowd keeps away from, as Slättsjöbadet's", () => {
    const filled = (labels: Label[]) => {
      const w = crowd(0, townAt(AT_M, false, labels));
      w.c.npcs.length = 0;
      w.player.x = w.player.z = AT_M;
      w.c.update(w.player, 0.05);
      return w.c.npcs.length;
    };
    const bare = filled([]);
    expect(filled([{ t: 'Torget', x: AT_M, z: AT_M, k: LabelKind.PLACE }])).toBeGreaterThan(bare);
    expect(filled([{ ...BEACH_LABEL, x: AT_M, z: AT_M }])).toBe(bare);
  });

  it('refills a few at a time and away from the player, once the first fill after a jump is done', () => {
    const w = inTown(true);
    w.c.update(w.player, 0.05);
    w.c.npcs.length = 0;
    w.c.update(w.player, 0.3); // the next check is 0.4 s after the last
    expect(w.c.npcs).toHaveLength(0);
    w.c.update(w.player, 0.15);
    expect(w.c.npcs).toHaveLength(3);
    // over many refills: a spot at least 90 m off is picked, then they're put anywhere along its cell's path, which runs
    // through the middle of the cell, so at most a cell along and half a cell across from it
    for (let k = 0; k < 20; k++) {
      for (const p of w.c.npcs) expect(distM(w, p)).toBeGreaterThan(90 - Math.hypot(ROAD_CELL_M, ROAD_CELL_M / 2));
      w.c.npcs.length = 0;
      w.c.update(w.player, 0.45);
    }
  });

  it('despawns whoever is further than 250 m from the player, and keeps whoever is nearer', () => {
    const w = inTown(true),
      // t: within the town's paths, one cell long
      near: Npc = { ...w.n, t: 10, x: AT_M + FAR_M - 1, z: AT_M },
      far: Npc = { ...w.n, t: 10, x: AT_M + FAR_M + 1, z: AT_M };
    w.c.npcs.push(near, far);
    w.c.update(w.player, 0.05);
    expect(w.c.npcs).toContain(near);
    expect(w.c.npcs).not.toContain(far);
  });
});

describe('talking to pedestrians (#718)', () => {
  // the fixture's person, standing on the path, with you on foot a step and a half to their west
  const beside = () => {
    const w = crowd();
    w.player.x = w.n.x - 1.5;
    return w;
  };

  it('finds the nearest calm person in reach, and nobody farther', () => {
    const w = beside();
    expect(w.c.nearestToTalk(w.player.x, w.player.z)).toBe(w.n);
    expect(w.c.nearestToTalk(w.n.x - TALK_REACH_M - 0.1, 0)).toBeNull();
  });

  it('gets a line of small talk back, said over their head, and they stop and face you', () => {
    const w = beside();
    w.n.idle = 0; // walking on
    const line = w.c.talkTo(w.n);
    expect(CHAT_LINES).toContain(line);
    expect(w.speech.saying(SpeakerKind.PEDESTRIAN, w.n.id)?.line).toBe(line);
    expect(w.speech.saying(SpeakerKind.PEDESTRIAN, w.n.id)?.asked).toBe(true); // an answer, read out as one
    w.player.x = w.n.x - 10; // past the glance range: only being talked to turns them
    w.run(1);
    expect(w.n.idle).toBeGreaterThan(TALK_STAND_S - 1.5); // still standing
    expect(w.n.h).toBeCloseTo(-Math.PI / 2, 1); // facing west, at you
  });

  it('stands less long after dark, on the way home', () => {
    const w = beside();
    w.sky.dark = 1;
    w.n.idle = 0;
    w.c.talkTo(w.n);
    expect(w.n.idle).toBeCloseTo(TALK_STAND_S * (1 - NIGHT_STOP_CUT));
  });

  it('gets the night small talk after dark', () => {
    const w = beside();
    w.sky.dark = 1;
    expect(NIGHT_CHAT_LINES).toContain(w.c.talkTo(w.n));
  });

  it(`tires of you after ${TIRED_AFTER} lines in a row, and chats again once left alone`, () => {
    const w = beside();
    const said = Array.from({ length: TIRED_AFTER + 1 }, () => w.c.talkTo(w.n));
    for (const l of said.slice(0, TIRED_AFTER)) expect(CHAT_LINES).toContain(l);
    expect(said[TIRED_AFTER]).toBe(TIRED_LINES[0]); // polite first
    for (let i = 0; i < TIRED_LINES.length; i++) w.c.talkTo(w.n);
    expect(w.c.talkTo(w.n)).toBe(TIRED_LINES.at(-1)); // and the curtest from then on
    w.run(TIRED_LOOK_S + 0.5);
    expect(w.n.idle).toBeLessThanOrEqual(0); // tired of you, they walk on however often you ask
    w.run(TALK_FORGET_S + 1);
    w.player.x = w.n.x - 1.5;
    w.player.z = w.n.z;
    expect(CHAT_LINES).toContain(w.c.talkTo(w.n));
  });

  it('is not for someone knocked over, angry, running back to their path, dodging a car or witnessing', () => {
    const dodging: Dodge = { s: 0.5, dashS: 0.3, vx: 4, vz: 0 },
      onThePhone: Witness = { ...newWitness(), mode: WitnessMode.CALLING };
    for (const busy of [{ down: true }, { mad: MAD_S }, { lost: 2 }, { dodge: dodging }, { witness: onThePhone }]) {
      const w = beside();
      Object.assign(w.n, busy);
      expect(w.c.nearestToTalk(w.player.x, w.player.z)).toBeNull();
      expect(w.c.talkTo(w.n)).toBeNull();
      expect(w.speech.now).toHaveLength(0);
    }
  });

  it('takes `go person` to someone standing before a nearer walker, and to nobody angry', () => {
    const w = crowd(),
      walker: Npc = { ...w.n, id: 2, x: 5, idle: 0 },
      angry: Npc = { ...w.n, id: 3, x: 2, mad: MAD_S };
    w.c.npcs.push(walker, angry);
    expect(w.c.nearestToVisit(0, 0)).toBe(w.n); // standing, 30 m off
    w.n.idle = 0;
    expect(w.c.nearestToVisit(0, 0)).toBe(walker); // nobody stands: the nearest who'd talk
  });

  it('is cut off mid-line when they are knocked over', () => {
    const w = beside();
    w.c.talkTo(w.n);
    w.n.down = true;
    w.c.update(w.player, 0.05);
    expect(w.speech.now).toHaveLength(0);
  });
});

describe('pedestrians you walk past', () => {
  // twenty people standing around you, all close enough for a remark
  const among = () => {
    const w = crowd();
    w.c.npcs.length = 0;
    for (let i = 0; i < 20; i++) {
      const x = (PASS_M - 1) * Math.cos(i),
        z = (PASS_M - 1) * Math.sin(i);
      w.c.npcs.push({ ...w.n, id: i + 1, x, z, t: x + 200 });
    }
    return w;
  };

  it('now and then say something unasked, never twice each, and the next remark waits a while', () => {
    const w = among(),
      speakers: number[] = [],
      say = w.speech.say.bind(w.speech);
    w.speech.say = (sp, line, how) => {
      speakers.push(sp.id);
      return say(sp, line, how);
    };
    w.run(PASS_GAP_S - 1);
    expect(speakers).toHaveLength(1); // one, and the rest wait out the gap
    w.run(PASS_GAP_S * 4);
    expect(speakers.length).toBeGreaterThan(1);
    expect(speakers.length).toBeLessThanOrEqual(5); // at most one a gap
    expect(new Set(speakers).size).toBe(speakers.length);
  });

  it('stop to look at you as they say it, walkers too', () => {
    const w = among();
    for (const n of w.c.npcs) n.idle = 0;
    const standing: number[] = [],
      say = w.speech.say.bind(w.speech);
    w.speech.say = (sp, line, how) => {
      standing.push(w.c.byId(sp.id)?.idle ?? 0);
      return say(sp, line, how);
    };
    w.run(PASS_GAP_S * 3);
    expect(standing.length).toBeGreaterThan(0);
    for (const idle of standing) expect(idle).toBeGreaterThan(0);
  });

  it('say nothing to you in a car', () => {
    const w = among();
    w.drive.riding = true;
    w.run(5);
    expect(w.speech.now).toHaveLength(0);
    expect(w.c.npcs.some(n => n.remarked)).toBe(false);
  });
});

describe('bathers at Slättsjöbadet (#2602)', () => {
  // you on the sand at `hour`, just arrived from far off: the first check fills the beach at once, as after a jump
  const atBeach = (hour: number, town?: ReturnType<typeof townAt>) => {
    const w = crowd(0, town);
    w.c.npcs.length = 0;
    w.clock.hour = hour;
    w.player.x = BEACH_SPOT.x;
    w.player.z = BEACH_SPOT.z;
    w.c.update(w.player, 0.05);
    return w;
  };
  const bathers = (w: ReturnType<typeof crowd>) => w.c.npcs.filter(n => n.bathe);
  const spotOf = (n: Npc) => BATHER_SPOTS[n.bathe!.spot];
  const kinds = (w: ReturnType<typeof crowd>) => bathers(w).map(n => spotOf(n).kind);
  const EAST = Math.PI / 2;
  const driveOn = (w: ReturnType<typeof crowd>, c: CrowdCar, secs: number) => {
    for (let t = 0; t < secs; t += 0.05) {
      c.x += Math.sin(c.vh) * c.v * 0.05;
      c.z -= Math.cos(c.vh) * c.v * 0.05;
      w.c.update(w.player, 0.05);
    }
  };

  it('come twelve strong around midday and in the afternoon, most of them into the pool, and none at night', () => {
    for (const hour of [13, 15]) {
      const w = atBeach(hour);
      expect(bathers(w)).toHaveLength(BATHERS_MAX);
      expect(BATHERS_MAX).toBe(12);
      const k = kinds(w);
      expect(k.filter(s => s === BatherKind.WADING).length).toBeGreaterThan(BATHERS_MAX / 2);
      for (const kind of Object.values(BatherKind)) expect(k).toContain(kind);
    }
    expect(bathers(atBeach(3))).toHaveLength(0);
    expect(bathers(atBeach(23.5))).toHaveLength(0);
    for (const hour of [21, 22, 6, 7]) expect(bathers(atBeach(hour)).length).toBeLessThanOrEqual(1);
  });

  it('each stand at a spot of their own, in trunks or a swimsuit', () => {
    const w = atBeach(13);
    expect(new Set(bathers(w).map(n => n.bathe!.spot)).size).toBe(BATHERS_MAX);
    for (const n of bathers(w)) {
      expect(n.x).toBeCloseTo(spotOf(n).x);
      expect(n.z).toBeCloseTo(spotOf(n).z);
      expect(n.swimwear).toBe(true);
      expect(n.look.shirt === SKIN || n.look.shirt === n.look.pants).toBe(true); // bare-chested, or all one colour
      expect(n.scale).toBeGreaterThan(0.9); // grown-ups, as anyone in the crowd
      expect(n.scale).toBeLessThan(1.1);
    }
    expect(bathers(w).filter(n => n.towel)).toHaveLength(kinds(w).filter(k => k === BatherKind.TOWEL).length);
  });

  it("roll their looks in a stream of their own, so the game's rolls stay where they were", () => {
    const w = atBeach(13);
    expect(w.rolls.n).toBe(0); // the fixture has no walk paths near the beach: nobody else spawns
    const again = atBeach(13);
    expect(bathers(again).map(n => n.look)).toEqual(bathers(w).map(n => n.look));
  });

  it("keep the village's crowd within the cap, and bring no walkers of their own", () => {
    const busy = atBeach(13, townAt(BEACH_SPOT.x, true, [], BEACH_SPOT.z));
    expect(busy.c.npcs).toHaveLength(NPC_MAX);
    expect(bathers(busy)).toHaveLength(BATHERS_MAX);
    const bare = atBeach(10, townAt(BEACH_SPOT.x, false, [], BEACH_SPOT.z));
    expect(bare.c.npcs.filter(n => !n.bathe)).toHaveLength(4); // as many as anywhere this bare: 42 * 0.04 * 2.2, rounded
  });

  it('stay away from an emptied village and from a player far off', () => {
    const w = atBeach(13);
    w.drive.emptied = true;
    w.c.update(w.player, 0.4);
    expect(bathers(w)).toHaveLength(0);
    const far = crowd();
    far.clock.hour = 13;
    far.player.x = BEACH_SPOT.x + 260;
    far.player.z = BEACH_SPOT.z;
    far.c.update(far.player, 0.05);
    expect(bathers(far)).toHaveLength(0);
  });

  it('jump clear of a car coming at them, towel and all, then go back to their spot', () => {
    const w = atBeach(13),
      n = bathers(w).find(b => spotOf(b).kind === BatherKind.TOWEL)!,
      s = spotOf(n);
    w.player.x = s.x - 40; // out of the way, in the car
    const c = car(s.x - 20, s.z, 8, EAST, CarMode.PLAYER);
    w.cars.push(c);
    w.drive.riding = true;
    w.drive.knocks = true;
    driveOn(w, c, 2.5);
    expect(n.dodge).toBeDefined();
    expect(n.down).toBeFalsy();
    expect(n.towel).toBeDefined(); // they take it with them
    c.v = 0;
    c.x = 1e4; // gone
    w.run(15);
    expect(Math.hypot(n.x - s.x, n.z - s.z)).toBeLessThan(0.1);
    expect(n.lost).toBeFalsy();
  });

  it('wade after you when angry, but never deeper than where they stand (#2799)', () => {
    const w = atBeach(13),
      n = bathers(w).find(b => spotOf(b).kind === BatherKind.WADING)!,
      s = spotOf(n);
    w.lake.isWet = () => true;
    w.lake.depthAt = x => 0.6 + (s.x - x) * 0.1; // deeper to the west, out in the lake
    n.mad = MAD_S;
    w.player.x = s.x - 5; // out where it's deeper: they wait
    w.player.z = s.z;
    w.run(1);
    expect(Math.hypot(n.x - s.x, n.z - s.z)).toBeLessThan(0.01);
    w.player.x = s.x + 5; // in towards the sand: they come after you
    w.run(1);
    expect(n.x).toBeGreaterThan(s.x + 1);
  });

  it('jump into the shallows if they must: they are dressed for it', () => {
    const w = atBeach(13),
      n = bathers(w).find(b => spotOf(b).kind === BatherKind.TOWEL)!,
      s = spotOf(n);
    w.lake.isWet = () => true; // water on every side, as round a bather wading
    const c = car(s.x - 20, s.z, 8, EAST, CarMode.PLAYER);
    w.cars.push(c);
    w.drive.riding = true;
    driveOn(w, c, 1.4);
    expect(n.dodge?.s).toBeGreaterThan(0);
  });

  it('get knocked over and angry like anyone, and come back to their spot once calm', () => {
    const w = atBeach(13),
      n = bathers(w)[0],
      s = spotOf(n);
    w.cars.push(car(n.x, n.z + 1));
    w.drive.riding = true;
    w.drive.knocks = true;
    w.c.update(w.player, 0.05);
    expect(n.down).toBe(true);
    expect(n.mad).toBe(MAD_S);
    expect(w.later).toHaveLength(1);
    n.down = false; // the ragdolls have them up again, a few metres off
    n.x += 6;
    w.cars.length = 0;
    w.drive.riding = false;
    w.player.x = s.x + MAD_GIVE_UP_M + 20; // gone far off: they give up
    w.run(0.1);
    expect(n.mad).toBe(0);
    expect(n.lost).toBeGreaterThan(0);
    w.player.x = s.x + 5; // back, out of their way
    w.run(15);
    expect(Math.hypot(n.x - s.x, n.z - s.z)).toBeLessThan(0.1);
    expect(n.bathe).toBeDefined();
  });

  it('leave one at a time as the evening comes, up the road in their swimwear', () => {
    const w = atBeach(13);
    w.clock.hour = 21;
    w.c.update(w.player, 0.4);
    expect(bathers(w)).toHaveLength(BATHERS_MAX - 1);
    const left = w.c.npcs.find(n => !n.bathe)!;
    expect(left.swimwear).toBe(true);
    expect(left.lost).toBeGreaterThan(0); // on their way to the road
    w.run(10);
    expect(bathers(w)).toHaveLength(1);
  });

  it('find their place on the road waiting for them when they get there, not walked off without them', () => {
    const w = atBeach(13);
    w.clock.hour = 23;
    w.c.update(w.player, 0.4);
    const n = w.c.npcs.find(m => m.swimwear && !m.bathe)!;
    const place = { ri: n.ri, a: n.a, t: n.t };
    w.run(5);
    expect(n.lost).toBeGreaterThan(0); // still on their way
    expect({ ri: n.ri, a: n.a, t: n.t }).toEqual(place);
  });

  it('turn back for home at nightfall even while still on their way down to the water', () => {
    const w = atBeach(7);
    w.clock.hour = 13;
    w.run(6); // all twelve on their way in from the road, one a check
    expect(bathers(w)).toHaveLength(BATHERS_MAX);
    expect(bathers(w).every(n => n.lost)).toBe(true);
    w.clock.hour = 23;
    w.run(6); // one a check
    expect(bathers(w)).toHaveLength(0);
    // and on to the gap, without standing stuck: how near they got to their spot counts for nothing on the way out
    w.run(40);
    expect(w.c.npcs.filter(n => n.swimwear && n.leaving)).toHaveLength(0);
  });

  it('stay away once it is dark, and pack up and go home as dusk falls', () => {
    const w = atBeach(15);
    expect(bathers(w)).toHaveLength(BATHERS_MAX);
    w.sky.dark = 0.5; // a winter's afternoon gone dark, at an hour that wants a crowd
    w.run(6); // one a check
    expect(bathers(w)).toHaveLength(0);
    w.run(6);
    expect(bathers(w)).toHaveLength(0); // and nobody new comes
  });

  it('are met by a car where their body lies on the towel, not only at their feet', () => {
    const w = atBeach(13),
      n = bathers(w).find(b => spotOf(b).kind === BatherKind.TOWEL)!,
      s = spotOf(n),
      k = s.front ? 1 : -1,
      hx = Math.sin(s.h) * k, // towards their head
      hz = -Math.cos(s.h) * k;
    // a car at their head end, 1.7 m from their feet: out of reach of the feet, but on the body
    w.cars.push(car(s.x + hx * 1.7, s.z + hz * 1.7, 0.5, s.h + Math.PI / 2)); // creeping: a standing car knocks nobody over
    w.drive.riding = true;
    w.drive.knocks = true;
    w.c.update(w.player, 0.05);
    expect(n.down).toBe(true);
  });

  it('stand up, and stay up, while a car stands over where their head would lie', () => {
    const w = atBeach(13),
      n = bathers(w).find(b => spotOf(b).kind === BatherKind.TOWEL)!,
      s = spotOf(n),
      k = s.front ? 1 : -1;
    w.cars.push(car(s.x + Math.sin(s.h) * k * 1.3, s.z - Math.cos(s.h) * k * 1.3, 0, s.h + Math.PI / 2));
    let flips = 0,
      was = false;
    for (let t = 0; t < 30; t += 0.05) {
      w.c.update(w.player, 0.05);
      if (!!n.lost !== was) flips++;
      was = !!n.lost;
    }
    expect(flips).toBeLessThanOrEqual(2);
    expect(n.covered).toBe(true);
    w.cars.length = 0; // driven off: back down on the towel
    w.run(15);
    expect(n.covered).toBeFalsy();
    expect(Math.hypot(n.x - s.x, n.z - s.z)).toBeLessThan(0.1);
  });

  it('say a line that fits what they do: in the water, on a towel or at the net', () => {
    const w = atBeach(13),
      pools = {
        [BatherKind.WADING]: BATHER_WATER_LINES,
        [BatherKind.JETTY]: BATHER_WATER_LINES,
        [BatherKind.TOWEL]: BATHER_TOWEL_LINES,
        [BatherKind.COURT]: BATHER_COURT_LINES,
      };
    for (const n of bathers(w))
      for (let i = 0; i < 4; i++) {
        n.talk = undefined; // asked for the first time, each time: not tired of you yet
        expect(pools[spotOf(n).kind], `spot ${n.bathe!.spot}`).toContain(w.c.talkTo(n));
      }
  });
});

// Slättsjöbadet as the game has it: the lake's real bed and level, and the jetties' real planks, which nobody wading
// beside them can step up onto (Decks.keepOff, from the ground they came from, as main.ts's offJetties)
describe('bathers at Slättsjöbadet, on the real lake and jetties (#2602)', () => {
  const mapped = data as unknown as WorldData,
    D = withSlattsjon(mapped),
    bodies = new WaterBodies(D, new Heightfield(D), { levelsFrom: mapped, shallows }),
    ground = new Heightfield(D, { cut: bodies }),
    decks = new Decks([BATHING_JETTY, DIVING_JETTY], (x, z) => bodies.levelAt(x, z)),
    groundAt = (x: number, z: number) => decks.deckAt(x, z) ?? ground.heightAt(x, z),
    // how deep someone at (x, z) stands: 0 up on the planks
    depthAt = (x: number, z: number) => Math.max(0, bodies.levelAt(x, z) - groundAt(x, z)) || 0, // 0 off the water too
    STEP_S = 0.05;
  const atBeach = (hour: number) => {
    const w = crowd();
    w.c.npcs.length = 0;
    w.lake.isWet = (x, z) => depthAt(x, z) > 0;
    w.lake.depthAt = depthAt;
    w.jetty.keepOff = (o, x0, z0) => decks.onDeck(o.x, o.z) && decks.keepOff(o, x0, z0, groundAt(x0, z0));
    w.jetty.wayOver = (from, to, out) => decks.wayOver(from, to, out);
    w.clock.hour = hour;
    w.player.x = BEACH_SPOT.x;
    w.player.z = BEACH_SPOT.z;
    w.c.update(w.player, STEP_S);
    return w;
  };
  const jettyBather = (w: ReturnType<typeof crowd>) =>
    w.c.npcs.find(n => n.bathe && BATHER_SPOTS[n.bathe.spot].kind === BatherKind.JETTY)!;
  // runs w for `secs`, and returns the longest step anyone took in one update (m), and how deep the deepest stood
  const watch = (w: ReturnType<typeof crowd>, secs: number, who?: () => Npc | undefined) => {
    let step = 0,
      deep = 0;
    const was = new Map<Npc, { x: number; z: number }>();
    for (let t = 0; t < secs; t += STEP_S) {
      w.c.update(w.player, STEP_S);
      for (const n of w.c.npcs) {
        const p = was.get(n);
        if (p) step = Math.max(step, Math.hypot(n.x - p.x, n.z - p.z));
        was.set(n, { x: n.x, z: n.z });
      }
      const n = who?.();
      if (n) deep = Math.max(deep, depthAt(n.x, n.z));
    }
    return { step, deep };
  };
  // twice the most anyone runs in one update, for a nudge from a neighbour: nobody is put anywhere while you watch
  const RUN_STEP_M = 0.3;

  it('come in from the road and reach every spot on foot, the jetty one by its planks, with no jump', () => {
    const w = atBeach(7);
    w.clock.hour = 13;
    const { step } = watch(w, 90);
    expect(step).toBeLessThan(RUN_STEP_M);
    const all = w.c.npcs.filter(n => n.bathe);
    expect(all).toHaveLength(BATHERS_MAX);
    for (const n of all) {
      const s = BATHER_SPOTS[n.bathe!.spot];
      expect(Math.hypot(n.x - s.x, n.z - s.z), `spot ${n.bathe!.spot}`).toBeLessThan(0.1);
    }
    expect(decks.onDeck(jettyBather(w).x, jettyBather(w).z)).toBe(true);
  });

  it('climb back up by the shore end when knocked off the planks into the pool', () => {
    const w = atBeach(13),
      n = jettyBather(w),
      s = BATHER_SPOTS[n.bathe!.spot],
      { u, v } = inFrame(BATHING_JETTY, s.x, s.z),
      off = landmarkPoint(BATHING_JETTY, u, v - 2); // off the arm's pool side, waist-deep
    n.x = off.x;
    n.z = off.z;
    expect(decks.onDeck(n.x, n.z)).toBe(false);
    const { step } = watch(w, 60);
    expect(step).toBeLessThan(RUN_STEP_M);
    expect(Math.hypot(n.x - s.x, n.z - s.z)).toBeLessThan(0.1);
  });

  it('leave for home out through the gap in the fence, whichever spot they leave from', () => {
    const w = atBeach(13);
    w.clock.hour = 23;
    const nearest = new Map<Npc, number>();
    for (let t = 0; t < 60; t += STEP_S) {
      w.c.update(w.player, STEP_S);
      for (const n of w.c.npcs)
        if (n.swimwear && !n.bathe)
          nearest.set(n, Math.min(nearest.get(n) ?? Infinity, Math.hypot(n.x - WAY_IN.x, n.z - WAY_IN.z)));
    }
    expect(nearest.size).toBeGreaterThan(3); // those you can see go on foot; the rest are gone when you look
    for (const d of nearest.values()) expect(d).toBeLessThan(1.5); // through once this near it
  });

  // points in the water all round both jetties, off their planks: either side, past their ends and between their arms
  const roundJetties = [BATHING_JETTY, DIVING_JETTY].flatMap(J => {
    const at: { x: number; z: number }[] = [];
    for (let u = -23; u <= 8; u += J === DIVING_JETTY ? 4 : 2.5)
      for (let v = -3; v <= (J === DIVING_JETTY ? 45 : 16); v += J === DIVING_JETTY ? 6 : 2) {
        const p = landmarkPoint(J, u, v);
        if (depthAt(p.x, p.z) > 0 && !decks.onDeck(p.x, p.z)) at.push(p);
      }
    return at;
  });
  // runs w until `done`, for `secs` at most, and returns how long that took (s): Infinity if it never was. Nobody within
  // sight of you (90 m, BATHE_UNSEEN_M) may be put anywhere on the way
  const until = (w: ReturnType<typeof crowd>, secs: number, done: () => boolean) => {
    const was = new Map<Npc, { x: number; z: number }>();
    for (let t = 0; t < secs; t += STEP_S) {
      if (done()) return t;
      for (const n of w.c.npcs) was.set(n, { x: n.x, z: n.z });
      w.c.update(w.player, STEP_S);
      for (const n of w.c.npcs) {
        const p = was.get(n);
        if (!p || Math.hypot(p.x - w.player.x, p.z - w.player.z) >= 90) continue;
        const moved = Math.hypot(n.x - p.x, n.z - p.z);
        // asserted only when it fails: an expect() each step made the test below take most of its timeout
        if (!(moved < RUN_STEP_M)) expect(moved, `a step at ${t.toFixed(2)} s`).toBeLessThan(RUN_STEP_M);
      }
    }
    return done() ? secs : Infinity;
  };
  const spotOf = (n: Npc) => BATHER_SPOTS[n.bathe!.spot],
    atSpot = (n: Npc) => !n.lost && Math.hypot(n.x - spotOf(n).x, n.z - spotOf(n).z) < 0.1;
  // the longest way back, from the diving jetty's far end round to the bathing jetty's arm, at the slowest run, with time to spare
  const BACK_S = 80;

  it('get back to their spot on foot from anywhere in the water round either jetty, in a bounded time', () => {
    expect(roundJetties.length).toBeGreaterThan(80);
    for (let i = 0; i < roundJetties.length; i++) {
      const w = atBeach(13),
        all = w.c.npcs.filter(n => n.bathe),
        j = jettyBather(w);
      // the jetty bather from each point in turn, and the others from points round the rest of the grid
      all.forEach((n, k) => {
        const p = roundJetties[n === j ? i : (i + 7 * (k + 1)) % roundJetties.length];
        n.x = p.x;
        n.z = p.z;
      });
      const t = until(w, BACK_S, () => all.every(atSpot));
      expect(t, `from point ${i}`).toBeLessThan(BACK_S);
    }
  }, 120_000); // about 23 s alone, so the whole suite's load takes it past the default 30 s

  it('get out through the gap going home from anywhere in the water round either jetty, in a bounded time', () => {
    for (let i = 0; i < roundJetties.length; i += 12) {
      const w = atBeach(13);
      w.clock.hour = 23;
      until(w, 30, () => w.c.npcs.every(n => !n.bathe));
      const going = w.c.npcs.filter(n => n.swimwear && !n.bathe);
      expect(going).toHaveLength(BATHERS_MAX); // you're near: all of them go on foot
      going.forEach((n, k) => {
        const p = roundJetties[(i + k) % roundJetties.length];
        n.x = p.x;
        n.z = p.z;
        n.way = undefined; // put there halfway home, as nothing in the game does: their way so far counts for nothing
      });
      const t = until(w, BACK_S, () => going.every(n => !w.c.npcs.includes(n) || !n.leaving));
      expect(t, `from point ${i}`).toBeLessThan(BACK_S);
    }
  });

  it('come in from the road one at a time as the day warms up, while you are there', () => {
    const w = atBeach(7);
    expect(w.c.npcs.filter(m => m.bathe)).toHaveLength(0);
    w.clock.hour = 13;
    w.c.update(w.player, 0.4);
    expect(w.c.npcs.filter(m => m.bathe)).toHaveLength(1);
    const n = w.c.npcs.filter(m => m.bathe)[0],
      s = BATHER_SPOTS[n.bathe!.spot];
    // out of sight on the road, not at the gap in the fence in plain view
    expect(Math.hypot(n.x - w.player.x, n.z - w.player.z)).toBeGreaterThan(90);
    expect(n.lost).toBeGreaterThan(0);
    let gap = Infinity; // and they come in through the gap
    const t = until(w, 120, () => {
      gap = Math.min(gap, Math.hypot(n.x - WAY_IN.x, n.z - WAY_IN.z));
      return Math.hypot(n.x - s.x, n.z - s.z) < 0.1;
    });
    expect(t).toBeLessThan(120);
    expect(gap).toBeLessThan(2);
    w.run(60);
    expect(w.c.npcs.filter(m => m.bathe)).toHaveLength(BATHERS_MAX);
  });

  it('walk off from where they are when sent home still out on the road, not in to the gap first', () => {
    const w = atBeach(7);
    w.clock.hour = 13;
    w.c.update(w.player, 0.4);
    const n = w.c.npcs.find(m => m.bathe)!;
    w.clock.hour = 23;
    w.c.update(w.player, 0.4);
    expect(n.bathe).toBeUndefined();
    expect(n.comingIn).toBeUndefined();
    expect(n.leaving).toBeFalsy();
  });

  it('are not put on a spot in sight when held up on the way in out of sight', () => {
    const w = atBeach(7);
    w.clock.hour = 13;
    w.c.update(w.player, 0.4);
    w.jetty.keepOff = (o, x0, z0) => {
      o.x = x0; // a wall all round them
      o.z = z0;
      return true;
    };
    expect(until(w, 15, () => false)).toBe(Infinity); // until() fails on a step taken within sight
    for (const n of w.c.npcs.filter(m => m.bathe))
      expect(Math.hypot(n.x - w.player.x, n.z - w.player.z)).toBeGreaterThan(90);
  });

  it('get past you out through the gap in the fence while you stand in it', () => {
    const w = atBeach(13);
    w.player.x = WAY_IN.x;
    w.player.z = WAY_IN.z;
    w.clock.hour = 22;
    const seen = new Set<Npc>();
    const t = until(w, 90, () => {
      for (const n of w.c.npcs) if (n.swimwear && !n.bathe) seen.add(n);
      return seen.size > 0 && w.c.npcs.every(n => !n.bathe) && [...seen].every(n => !n.leaving);
    });
    expect(seen.size).toBeGreaterThan(0);
    expect(t).toBeLessThan(90);
  });

  it('wait, not go round and round, while a car stands on the arm in their way, and get back once it has gone', () => {
    const w = atBeach(13),
      n = jettyBather(w),
      pool = landmarkPoint(BATHING_JETTY, -10, 8),
      on = landmarkPoint(BATHING_JETTY, -4, 11); // between the stem and their spot
    n.x = pool.x;
    n.z = pool.z;
    w.cars.push({ ...car(on.x, on.z, 0, 2.208), T: { lengthM: 4.4, widthM: 1.8 } }); // along the arm
    let falls = 0, // off the planks into the water
      moving = 0,
      steps = 0,
      was = false;
    for (let t = 0; t < 120; t += STEP_S) {
      const x = n.x,
        z = n.z;
      w.c.update(w.player, STEP_S);
      const deck = decks.onDeck(n.x, n.z);
      if (was && !deck) falls++;
      was = deck;
      if (Math.hypot(n.x - x, n.z - z) > 0.01) moving++;
      steps++;
    }
    expect(falls).toBeLessThanOrEqual(5); // twice, then once more after each rest
    expect(moving / steps).toBeLessThan(0.7); // standing a good part of it, not running round and round
    w.cars.length = 0; // driven off
    expect(until(w, BACK_S, () => atSpot(n))).toBeLessThan(BACK_S);
  });

  it('get back round the jetty when your body pushes them along the planks and then off into the lake', () => {
    const w = atBeach(13),
      n = jettyBather(w),
      s = spotOf(n);
    const along = landmarkPoint(BATHING_JETTY, -9.3, 11.2); // nudged along the arm first: on their way back already
    n.x = along.x;
    n.z = along.z;
    w.run(0.2);
    expect(n.lost).toBeGreaterThan(0);
    const lake = landmarkPoint(BATHING_JETTY, -8.3, 12.75); // and on over its lake edge
    n.x = lake.x;
    n.z = lake.z;
    let tries = 0;
    const t = until(w, BACK_S, () => {
      tries = Math.max(tries, n.way?.tries ?? 0);
      return atSpot(n);
    });
    expect(tries).toBe(0);
    expect(t).toBeLessThan(40);
    expect(Math.hypot(n.x - s.x, n.z - s.z)).toBeLessThan(0.1);
  });

  it('start their way back afresh after jumping from a car, not taken as held up for how much longer it got', () => {
    const w = atBeach(13),
      n = jettyBather(w),
      pool = landmarkPoint(BATHING_JETTY, -10, 8);
    n.x = pool.x;
    n.z = pool.z;
    w.run(4); // most of the way round to the shore end
    const far = landmarkPoint(BATHING_JETTY, -14, 14); // a car's jump put them out past the arm, far behind where they got
    n.x = far.x;
    n.z = far.z;
    n.dodge = { s: 0.5, dashS: 0, vx: 0, vz: 0 };
    let tries = 0;
    for (let t = 0; t < 10; t += STEP_S) {
      w.c.update(w.player, STEP_S);
      tries = Math.max(tries, n.way?.tries ?? 0);
    }
    expect(tries).toBe(0);
    expect(until(w, BACK_S, () => atSpot(n))).toBeLessThan(BACK_S);
  });

  it("don't run on the spot for ever when something they can't pass is in the way: they stand, and are put right unseen", () => {
    const w = atBeach(13),
      n = jettyBather(w),
      s = spotOf(n);
    w.jetty.keepOff = (o, x0, z0) => {
      o.x = x0; // a wall all round them
      o.z = z0;
      return true;
    };
    const off = landmarkPoint(BATHING_JETTY, -10, 13);
    n.x = off.x;
    n.z = off.z;
    let moving = 0,
      steps = 0;
    for (let t = 0; t < 60; t += STEP_S) {
      const phase = n.phase;
      w.c.update(w.player, STEP_S);
      if (n.phase - phase > 0.01) moving++;
      steps++;
    }
    expect(moving / steps).toBeLessThan(0.5); // standing, trying again now and then, more than running on the spot
    expect(Math.hypot(n.x - off.x, n.z - off.z)).toBeLessThan(0.5); // and not put on their spot while you watch
    // you walk off along the shore, out of sight, still near the beach
    w.player.x = BEACH_LABEL.x - 95;
    w.player.z = BEACH_LABEL.z;
    w.run(3);
    expect(n.bathe).toBeDefined();
    expect(Math.hypot(n.x - s.x, n.z - s.z)).toBeLessThan(0.1);
  });

  it('are not put on their spot in front of your car, however far off you got into it', () => {
    const w = atBeach(13),
      n = jettyBather(w);
    w.jetty.keepOff = (o, x0, z0) => {
      o.x = x0; // a wall all round them
      o.z = z0;
      return true;
    };
    const off = landmarkPoint(BATHING_JETTY, -10, 13);
    n.x = off.x;
    n.z = off.z;
    w.player.x = BEACH_SPOT.x - 500; // where you got in, back in the village
    w.drive.riding = true;
    const carAt = { x: BEACH_SPOT.x, z: BEACH_SPOT.z };
    for (let t = 0; t < 10; t += STEP_S) w.c.update(carAt, STEP_S);
    expect(Math.hypot(n.x - off.x, n.z - off.z)).toBeLessThan(0.5);
  });

  it('walk home off the jetty by its planks, not through the water', () => {
    const w = atBeach(13),
      n = jettyBather(w);
    w.clock.hour = 23;
    const { step, deep } = watch(w, 30, () => w.c.npcs.find(m => m === n));
    expect(step).toBeLessThan(RUN_STEP_M);
    expect(deep).toBeLessThan(0.2); // ankle-deep at most, by the shore end
  });
});
