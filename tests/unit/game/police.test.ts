import { describe, expect, it, vi } from 'vitest';
import { type Car, CarMode, DRIVING, Fleet, newCar } from '#game/cars';
import { Commands } from '#game/commands';
import { DMG_MAX, RUN_OVER_MIN_MS } from '#game/health';
import {
  FOOT_REACH_M,
  MAX_STARS,
  type PoliceCar,
  ROAD_FOLLOW_M,
  starEvent,
  Wanted,
  type WantedDeps,
  type WantedSight,
} from '#game/police';
import { RadioEvent } from '#game/sim/police-radio';
import { specFor } from '#game/sim/vehicle-spec';
import { reactToWanted } from '#game/wanted-reactions';
import { BuildingIndex } from '#world/buildings';
import { RoadClass } from '#world/data';
import { makeRnd } from '#world/random';
import { type RoadLine, RoadNetwork } from '#world/roads';
import { Water } from '#world/water';
import { centred, makeWorld } from '../world/fixture';
import { eventsAtOnce } from './sim/events-at-once';

// counts planRoute calls without changing routing, to show re-plans are throttled
const planCalls = vi.hoisted(() => ({ n: 0 }));
vi.mock('#world/route', async importOriginal => {
  const actual = await importOriginal<typeof import('#world/route')>();
  return {
    ...actual,
    planRoute: (...args: Parameters<typeof actual.planRoute>) => {
      planCalls.n++;
      return actual.planRoute(...args);
    },
  };
});

const street = (p: [number, number][]): RoadLine => ({ p, c: RoadClass.STREET, n: '' });

// A road that is a single point 300 m east of the target at the origin, inside the 200–480 m spawn ring, so every police car spawns there.
// The police don't move unless a test moves them: `drive` only records what it was asked.
// `rnd`: two players in one world pass the same stream, as the game's police rolls all come from one.
function wanted(
  moving = false,
  top = 14,
  sight?: WantedSight,
  lines?: RoadLine[],
  openLine?: WantedDeps['openLine'],
  rnd = makeRnd(1),
  inWater?: WantedDeps['inWater'],
) {
  const roads = {
    lines: lines ?? [
      {
        p: [
          [300, 0],
          [300, 0],
        ],
        c: 0,
      },
    ],
    driveable: lines ? lines.map((_, i) => i) : [0],
  } as unknown as Pick<RoadNetwork, 'lines' | 'driveable'>;
  const toasts: string[] = [],
    driven: { thr: number; steer: number; brake: boolean }[] = [];
  const { bus, events } = eventsAtOnce();
  const world = {
    lyingLow: false,
    god: false,
    caught: 0,
    removed: 0,
    evading: false,
    taken: [] as [number, number][],
    solid: false,
  };
  const deps: WantedDeps = {
    roads,
    rnd,
    pick: a => a[Math.floor(rnd() * a.length)],
    isClear: (x, z) => !world.taken.some(([tx, tz]) => tx === x && tz === z),
    spawnCar: (x, z, h): PoliceCar => {
      if (world.solid) world.taken.push([x, z]);
      return { x, z, h, vh: h, v: 0, rev: 0, stuck: 0, revSteer: 1, dmg: 0 };
    },
    removeCar: () => {
      world.removed++;
    },
    drive: (c, thr, steer, brake, dt) => {
      driven.push({ thr, steer, brake });
      if (!moving) return;
      // a straight-line stand-in for the driving model: `top` m/s, 8 m/s² on the throttle, the game's own braking
      c.v = brake ? Math.max(0, c.v - DRIVING.BRAKE_MS2 * dt) : Math.min(top, Math.max(0, c.v + thr * 8 * dt));
      c.x += Math.sin(c.h) * c.v * dt;
      c.z -= Math.cos(c.h) * c.v * dt;
    },
    toast: msg => {
      toasts.push(msg);
    },
    events,
    drawStars: () => {},
    showEvading: on => {
      world.evading = on;
    },
    caught: () => {
      world.caught++;
    },
    get lyingLow() {
      return world.lyingLow;
    },
    get god() {
      return world.god;
    },
    sight,
    openLine,
    inWater,
  };
  // the star's toast and its radio line, as the game shows them (wanted-reactions.ts), reading the radio a test sets later
  reactToWanted(bus, {
    drawStars: () => deps.drawStars(),
    toast: deps.toast,
    toastsShownAtOnce: () => 0, // stars raised straight on the bus: nothing for the star's toast to give way to
    titleCard: () => {},
    radio: e => deps.radio?.(e) ?? '',
  });
  return { w: new Wanted(deps), deps, toasts, driven, world };
}
const target = { x: 0, z: 0 };
// runs `secs` of frames at 10 ms, or until `stop`
function run(w: Wanted, secs: number, speed = 0, stop = () => false) {
  for (let t = 0; t < secs && !stop(); t += 0.01) w.update(0.01, target, speed);
}

describe('Wanted', () => {
  // one road per spot, each a single point
  const spots = (...at: [number, number][]) => at.map(p => street([p, p]));

  // `world.solid` makes a police car take its spot, as Fleet.isClear sees it; other tests leave it off to stack cars on one road
  it('sends cars from the farthest free roads it tried when none is in the spawn ring (#2646)', () => {
    const { w, world } = wanted(false, 14, undefined, spots([20, 0], [150, 0], [60, 0]));
    world.solid = true;
    w.setStars(MAX_STARS);
    run(w, 0.01);
    expect(w.police.map(p => p.x)).toEqual([150, 60, 20]);
  });

  it('prefers free roads just past the spawn ring to ones far past it or inside it (#2646)', () => {
    const { w, world } = wanted(false, 14, undefined, spots([150, 0], [900, 0], [600, 0]));
    world.solid = true;
    w.setStars(MAX_STARS);
    run(w, 0.01);
    expect(w.police.map(p => p.x)).toEqual([600, 900, 150]);
  });

  it('spawns no car inside another one (#2646)', () => {
    const { w, world } = wanted(
      false,
      14,
      undefined,
      spots([300, 0], [310, 0], [320, 0], [0, 300], [0, 310], [0, 320]),
    );
    world.solid = true;
    world.taken.push([300, 0], [310, 0], [320, 0]);
    w.setStars(MAX_STARS);
    run(w, 0.01);
    expect(w.police.map(p => p.z).sort()).toEqual([300, 310, 320]);
  });

  it('waits for a spot to come free rather than spawn inside a car (#2646)', () => {
    const { w, world } = wanted();
    world.taken.push([300, 0]);
    w.addStar();
    run(w, 0.05);
    expect(w.police).toHaveLength(0);
    world.taken.length = 0;
    run(w, 0.01);
    expect(w.police).toHaveLength(1);
  });

  it('chases a decoy instead of you while fooled, then you again (#1542)', () => {
    // the stand-in driving never turns a car, so this reads the steering the police ask for
    const { w, driven } = wanted();
    w.addStar();
    run(w, 0.01); // the car spawns 300 m east of you, facing you
    const steer = () => driven[driven.length - 1].steer;
    expect(Math.abs(steer())).toBeLessThan(0.1); // straight at you
    w.fool({ x: 300, z: -200 }, 2); // an afterimage 200 m north of it: a right angle off
    run(w, 1);
    expect(Math.abs(steer())).toBeGreaterThan(0.5); // turning hard for it
    run(w, 1.5);
    expect(Math.abs(steer())).toBeLessThan(0.1); // over: straight at you again
  });

  it('goes straight for you again once the fooling ends early', () => {
    const { w, driven } = wanted();
    w.addStar();
    run(w, 0.01);
    w.fool({ x: 300, z: -200 }, 5);
    run(w, 0.5);
    w.unfool(); // you vanished, then got into a car: seen again
    run(w, 0.5);
    expect(Math.abs(driven[driven.length - 1].steer)).toBeLessThan(0.1); // straight at you
  });

  it('leaves no decoy for the next star when you burst while not wanted', () => {
    const { w, driven } = wanted();
    w.fool({ x: 300, z: -200 }, 2); // no stars: nobody to fool
    w.addStar();
    run(w, 0.5);
    expect(Math.abs(driven[driven.length - 1].steer)).toBeLessThan(0.1); // straight at you
  });

  it('brakes for you while fooled, so a car going for the decoy behind you doesn’t run you over', () => {
    const { w, driven } = wanted();
    w.addStar();
    run(w, 0.01);
    Object.assign(w.police[0], { x: 9, z: 0, v: 20 }); // coming at you fast, 9 m off
    w.fool({ x: -30, z: 0 }, 2); // the afterimage beyond you
    w.update(0.01, target, 0, true);
    expect(driven[driven.length - 1]).toMatchObject({ brake: true, thr: 0 });
  });

  it('doesn’t creep on past you while fooled, facing the decoy (#2645)', () => {
    const { w, driven } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    Object.assign(w.police[0]!, { x: 8, z: 0, h: 0 }); // 8 m east of you, facing north
    w.fool({ x: 8, z: -30 }, 2); // the decoy is dead ahead of it
    w.update(0.01, target, 0);
    expect(driven.at(-1)).toMatchObject({ thr: 0, brake: false });
  });

  it('still catches you while fooled, if a police car happens to be on you', () => {
    const { w, world } = wanted();
    w.addStar();
    run(w, 0.01);
    Object.assign(w.police[0], { x: 3, z: 0 }); // beside you
    w.fool({ x: 300, z: -200 }, 5);
    run(w, 2);
    expect(world.caught).toBe(1);
  });

  it('raises star-added with the stars reached and the radio’s moment, and no why for a star without a word', () => {
    const { bus, events } = eventsAtOnce(),
      got: unknown[] = [];
    bus.on('star-added', e => got.push(e));
    const w = new Wanted({ ...wanted().deps, events });
    w.addStar();
    w.addStar('Seen.', RadioEvent.RAMMED);
    expect(got).toStrictEqual([
      { stars: 1, radio: RadioEvent.STAR_1 },
      { stars: 2, why: 'Seen.', radio: RadioEvent.RAMMED },
    ]);
  });

  it('raises no star-added at three stars, where no star is added, and still toasts the reason', () => {
    const { bus, events } = eventsAtOnce(),
      got: unknown[] = [],
      toasts: string[] = [];
    bus.on('star-added', e => got.push(e));
    const w = new Wanted({ ...wanted().deps, events, toast: (m: string) => toasts.push(m) });
    for (let i = 0; i < MAX_STARS; i++) w.addStar();
    w.addStar('Seen again.');
    expect(got).toHaveLength(MAX_STARS);
    expect(w.stars).toBe(MAX_STARS);
    expect(toasts).toEqual(['Seen again.']);
  });

  it('adds a star at a time, up to three, and toasts the reason', () => {
    const { w, toasts } = wanted();
    for (let i = 0; i < 5; i++) w.addStar(i === 0 ? 'Seen.' : undefined);
    expect(w.stars).toBe(MAX_STARS);
    expect(toasts).toEqual(['Seen.']);
  });

  it('sends one police car per star, out on the roads', () => {
    const { w } = wanted();
    expect(w.update(0.01, target, 0)).toBe(false);
    w.addStar();
    w.addStar();
    expect(w.update(0.01, target, 0)).toBe(true);
    expect(w.police).toHaveLength(2);
    expect(w.police[0]).toMatchObject({ x: 300, z: 0 });
  });

  it('loses the police after 18 s further than 170 m from all of them', () => {
    const { w, toasts, world } = wanted();
    w.addStar();
    run(w, 3);
    expect(world.evading).toBe(true);
    run(w, 14.9);
    expect(w.stars).toBe(1); // still wanted just before 18 s
    run(w, 1.2, 0, () => w.stars === 0);
    expect(w.stars).toBe(0);
    expect(w.police).toHaveLength(0);
    expect(world.removed).toBe(1);
    expect(world.evading).toBe(false);
    expect(toasts).toContain('You lost them.');
  });

  it('starts evading over when a police car comes within 170 m', () => {
    const { w } = wanted();
    w.addStar();
    run(w, 10);
    expect(w.evade).toBeGreaterThan(9);
    w.police[0].x = 100;
    w.update(0.01, target, 0);
    expect(w.evade).toBe(0);
  });

  it('gets you caught after 1.6 s with a police car on you while you are slow, not while you drive off', () => {
    const { w, world } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    w.police[0].x = 5;
    run(w, 1, 10);
    expect(w.bust).toBe(0);
    run(w, 1.5);
    expect(world.caught).toBe(0);
    run(w, 0.2, 0, () => world.caught > 0);
    expect(world.caught).toBe(1);
    expect(w.stars).toBe(0);
  });

  it('keeps a car on foot at full throttle until it needs the brakes, then brakes a fast one', () => {
    const { w, driven } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    w.police[0].x = 2;
    w.police[0].v = 12;
    w.update(0.01, target, 6, true);
    expect(driven.at(-1)).toMatchObject({ thr: 0, brake: true });
    w.police[0].x = 30;
    w.update(0.01, target, 6, true);
    expect(driven.at(-1)).toMatchObject({ thr: 1, brake: false });
  });

  it('backs a stuck car out far away on foot', () => {
    const { w, driven } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    w.police[0].x = 100;
    w.police[0].v = 0;
    for (let t = 0; t < 5; t += 0.01) w.update(0.01, target, 0, true);
    expect(driven.some(d => d.thr < 0)).toBe(true);
  });

  it('waits under you while you are up on a roof, and catches you once you come down', () => {
    const { w, world } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    w.police[0].x = 5;
    for (let t = 0; t < 5; t += 0.01) w.update(0.01, target, 0, true, true);
    expect(world.caught).toBe(0);
    expect(w.bust).toBe(0);
    for (let t = 0; t < 2 && world.caught === 0; t += 0.01) w.update(0.01, target, 0, true);
    expect(world.caught).toBe(1);
  });

  // the car starts 40 m behind a target that moves straight away from it at `speed` (m/s)
  for (const [name, speed] of [
    ['walks', 4.6],
    ['runs', 8],
  ] as const) {
    it(`catches you on foot while you ${name} straight away from a moving car`, () => {
      const { w, world } = wanted(true);
      w.addStar();
      w.update(0.01, target, 0);
      const car = w.police[0],
        me = { x: 0, z: 0 };
      car.x = -40;
      car.z = 0;
      car.h = Math.PI / 2; // heading east, towards the target
      car.v = 0;
      for (let t = 0; t < 60 && world.caught === 0; t += 0.01) {
        me.x += speed * 0.01;
        w.update(0.01, me, speed, true);
      }
      expect(world.caught).toBe(1);
    });
  }

  // the car is under the run-over speed whenever it is within reach of you (head-on contact is FOOT_REACH_M from its origin)
  for (const [name, speed] of [
    ['stands', 0],
    ['walks', 4.6],
    ['runs', 8],
  ] as const) {
    it(`never reaches a player who ${name} at the run-over speed, even from a 35 m/s police car`, () => {
      const { w, world } = wanted(true, 35);
      w.addStar();
      w.update(0.01, target, 0);
      const car = w.police[0],
        me = { x: 0, z: 0 };
      car.x = -150;
      car.z = 0;
      car.h = Math.PI / 2;
      car.v = 35;
      for (let t = 0; t < 60 && world.caught === 0; t += 0.01) {
        me.x += speed * 0.01;
        w.update(0.01, me, speed, true);
        if (me.x - car.x < FOOT_REACH_M) expect(car.v).toBeLessThan(RUN_OVER_MIN_MS);
      }
      expect(world.caught).toBe(1);
    });
  }

  it('never reaches a player who runs straight at a 35 m/s police car at the run-over speed', () => {
    const { w, world } = wanted(true, 35);
    w.addStar();
    w.update(0.01, target, 0);
    const car = w.police[0],
      me = { x: 0, z: 0 };
    car.x = -150;
    car.z = 0;
    car.h = Math.PI / 2;
    car.v = 35;
    for (let t = 0; t < 60 && world.caught === 0; t += 0.01) {
      if (me.x - car.x > FOOT_REACH_M) me.x -= 8 * 0.01; // runs at the car until it touches them
      w.update(0.01, me, 8, true);
      if (me.x - car.x < FOOT_REACH_M) expect(car.v).toBeLessThan(RUN_OVER_MIN_MS);
    }
    expect(world.caught).toBe(1);
  });

  it('gives up while you lie low in a safehouse, even with a police car next to it', () => {
    const { w, toasts, world } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    w.police[0].x = 5;
    world.lyingLow = true;
    w.lieLow(2);
    run(w, 2.1, 0, () => w.stars === 0);
    expect(w.stars).toBe(0);
    expect(world.caught).toBe(0);
    expect(toasts).toContain('The police gave up. The coast is clear.');
  });

  it('drives the police off when the safehouse timer ends, and removes them once far away', () => {
    const { w, world, driven } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    const car = w.police[0];
    car.x = 100;
    world.lyingLow = true;
    w.lieLow(0.005);
    w.update(0.01, target, 0);
    expect(w.stars).toBe(0);
    expect(world.removed).toBe(0);
    driven.length = 0;
    w.update(0.01, target, 0); // not wanted any more: it still drives, and steers off the line to you
    expect(driven).toHaveLength(1);
    expect(driven[0].thr).toBeGreaterThan(0); // it faces you, so it eases off while it turns round
    expect(driven[0].thr).toBeLessThan(1);
    expect(Math.abs(driven[0].steer)).toBeGreaterThan(0.5);
    car.x = 400;
    w.update(0.01, target, 0);
    expect(world.removed).toBe(1);
  });

  it('backs a stuck leaving police car out instead of driving into the wall', () => {
    const { w, world, driven } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    w.police[0].x = 100;
    world.lyingLow = true;
    w.lieLow(0.005);
    w.update(0.01, target, 0); // gives up; the car is stopped at 100 m
    run(w, 1.2);
    expect(driven.at(-1)?.thr).toBe(-1);
  });

  it('chases again with the car that is driving off when a star comes back, without spawning another', () => {
    const { w, world } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    const car = w.police[0];
    car.x = 100;
    world.lyingLow = true;
    w.lieLow(0.005);
    w.update(0.01, target, 0);
    expect(w.police).toHaveLength(0);
    world.lyingLow = false;
    w.addStar('Ramming a police car.');
    w.update(0.01, target, 0);
    expect(w.police).toEqual([car]);
    expect(car.x).toBeLessThan(300); // not a fresh car from the spawn road
  });

  it('leaves a wrecked police car where it is until you are far away', () => {
    const { w, world } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    const wreck = w.police[0];
    wreck.dmg = DMG_MAX;
    wreck.x = 100;
    w.update(0.01, target, 0); // a replacement car comes for the wreck, 300 m away
    world.lyingLow = true;
    w.lieLow(0.005);
    w.update(0.01, target, 0);
    w.update(0.01, target, 0); // the replacement, 300 m away, is already out of sight
    const goneBefore = world.removed;
    run(w, 60);
    expect(world.removed).toBe(goneBefore);
    wreck.x = 300;
    w.update(0.01, target, 0);
    expect(world.removed).toBe(goneBefore + 1);
  });

  it('says only that you lost them when the safehouse timer runs out in the same frame', () => {
    const { w, toasts, world } = wanted();
    w.addStar();
    w.update(0.01, target, 0); // the police car is 300 m away
    world.lyingLow = true;
    w.lieLow(0.005);
    w.evade = 18;
    w.update(0.01, target, 0);
    expect(w.stars).toBe(0);
    expect(toasts).toEqual(['You lost them.']);
  });

  it('backs a stuck police car out, then drives at you again', () => {
    const { w, driven } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    run(w, 1.2);
    expect(w.police[0].rev).toBeGreaterThan(0);
    expect(driven.at(-1)?.thr).toBe(-1);
    run(w, 1.3);
    expect(driven.at(-1)?.thr).toBeGreaterThan(0);
  });

  it('sends a new police car for a wrecked one, and the wreck neither chases nor keeps you from losing them', () => {
    const { w, driven } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    const wreck = w.police[0];
    wreck.dmg = DMG_MAX;
    wreck.x = 5; // wrecked right next to you
    w.update(0.01, target, 0);
    expect(w.police).toHaveLength(2);
    expect(driven.at(-2)).toEqual({ thr: 0, steer: 0, brake: false });
    run(w, 1, 0);
    expect(w.bust).toBe(0);
    expect(w.evade).toBeGreaterThan(0.9);
  });
  it('sends a new police car for one on a burst tyre, which pulls over and stops chasing', () => {
    const { w, driven } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    const limping = w.police[0];
    limping.flat = 0; // fotanglar burst a tyre
    w.update(0.01, target, 0);
    expect(w.police).toHaveLength(2);
    expect(driven.at(-2)).toEqual({ thr: 0, steer: 0, brake: false });
  });
});

describe('two players, each with their own wanted level (#723)', () => {
  it('lets one lose the police while the other is caught, neither touching the other’s stars or cars', () => {
    // one world: the same road and the same seeded stream. Ann stands at the origin, Bo 600 m east; the road's one
    // point is 300 m from each, so each gets a police car there.
    const rnd = makeRnd(1);
    const ann = wanted(false, 14, undefined, undefined, undefined, rnd),
      bo = wanted(false, 14, undefined, undefined, undefined, rnd);
    const annAt = { x: 0, z: 0 },
      boAt = { x: 600, z: 0 };
    const step = (secs: number) => {
      for (let t = 0; t < secs; t += 0.01) {
        ann.w.update(0.01, annAt, 0);
        bo.w.update(0.01, boAt, 0);
      }
    };
    ann.w.addStar();
    step(0.01);
    expect(bo.w.police).toHaveLength(0); // Ann's star sends no police after Bo
    expect(bo.w.stars).toBe(0);
    bo.w.addStar();
    step(0.01);
    expect(ann.w.police).toHaveLength(1);
    expect(bo.w.police).toHaveLength(1);
    expect(bo.w.police[0]).not.toBe(ann.w.police[0]); // each police car chases one player
    bo.w.police[0].x = boAt.x - 5; // Bo's is on him; Ann's stays 300 m from her
    step(2);
    expect(bo.world.caught).toBe(1);
    expect(bo.w.stars).toBe(0);
    expect(ann.world.caught).toBe(0); // Bo's catch is his alone
    expect(ann.w.stars).toBe(1);
    expect(ann.w.police).toHaveLength(1);
    expect(ann.world.removed).toBe(0);
    step(17);
    expect(ann.w.stars).toBe(0);
    expect(ann.toasts).toContain('You lost them.');
    expect(bo.toasts).not.toContain('You lost them.');
    expect(bo.world.caught).toBe(1);
  });
});

describe('god mode', () => {
  it('lets the police chase you but never catch you', () => {
    const { w, world } = wanted();
    world.god = true;
    w.addStar();
    w.update(0.01, target, 0);
    w.police[0].x = 5;
    run(w, 3);
    expect(world.caught).toBe(0);
    expect(w.stars).toBe(1);
    world.god = false;
    run(w, 2, 0, () => world.caught > 0);
    expect(world.caught).toBe(1);
  });
});

describe('stars, from the console', () => {
  it('sets the stars, sends the extra police away when they fall, and clears at 0', () => {
    const { w, world } = wanted(),
      c = new Commands();
    w.registerCommands(c);
    expect(c.run('stars 3')).toBe('Wanted: 3 stars.');
    w.update(0.01, target, 0);
    expect(w.police).toHaveLength(3);
    w.police[2].dmg = DMG_MAX; // a wreck is out of the chase: it stays where it is
    expect(c.run('stars 1')).toBe('Wanted: 1 star.');
    expect(w.police).toHaveLength(2);
    expect(w.police[1].dmg).toBe(DMG_MAX);
    expect(world.removed).toBe(1);
    expect(c.run('stars 4')).toBe('stars is from 0 to 3. Usage: stars <stars>');
    expect(c.run('stars 0')).toBe('Not wanted.');
    expect(w.stars).toBe(0);
    expect(w.police).toHaveLength(0);
  });
});

describe('a police car that joins the chase (lab heist)', () => {
  it('is sent for the star it brings, so no other car is spawned', () => {
    const { w } = wanted();
    const patrol: PoliceCar = {
      x: 20,
      z: 0,
      h: -Math.PI / 2,
      vh: -Math.PI / 2,
      v: 5,
      rev: 0,
      stuck: 0,
      revSteer: 1,
      dmg: 0,
    };
    expect(w.join(patrol)).toBe(true);
    w.join(patrol); // once only
    w.addStar();
    w.update(0.01, target, 0);
    expect(w.police).toEqual([patrol]);
  });

  it('never joins as a wreck, nor past one working car per star', () => {
    const { w } = wanted();
    const wreck: PoliceCar = { x: 20, z: 0, h: 0, vh: 0, v: 0, rev: 0, stuck: 0, revSteer: 1, dmg: DMG_MAX };
    expect(w.join(wreck)).toBe(false);
    w.setStars(MAX_STARS);
    w.update(0.01, target, 0);
    expect(w.police).toHaveLength(MAX_STARS);
    const patrol: PoliceCar = { x: 20, z: 0, h: 0, vh: 0, v: 5, rev: 0, stuck: 0, revSteer: 1, dmg: 0 };
    expect(w.join(patrol)).toBe(false);
    expect(w.police).toHaveLength(MAX_STARS);
  });
});

describe('police that see you (lab heist)', () => {
  /** Broad day everywhere; the line is clear while `view.clear`. */
  function seeing() {
    const view = { clear: true };
    const sight: WantedSight = {
      lightAt: () => 1,
      dark: 0,
      clearLine: () => view.clear,
      groundAt: () => 0,
      targetLift: 0,
    };
    return { ...wanted(false, 14, sight), view };
  }
  // the police car spawns at (300, 0) facing you at the origin, due west; this spot is 0.67 rad to its right, 64 m off
  const aside = { x: 250, z: -40 };

  it('drives to where it last knew you were while a wall hides you, and at you once it sees you', () => {
    const { w, driven, view } = seeing();
    w.addStar();
    w.update(0.01, target, 0); // sent after you: it knows you're at the origin
    view.clear = false;
    w.update(0.01, aside, 0);
    expect(driven.at(-1)?.steer).toBeCloseTo(0); // still straight at the origin
    view.clear = true;
    w.update(0.01, aside, 0);
    expect(Math.abs(driven.at(-1)?.steer ?? 0)).toBe(1); // turns hard towards you
  });

  it("can't catch you while it doesn't see you, however close it parks", () => {
    const { w, world, view } = seeing();
    w.addStar();
    w.update(0.01, target, 0);
    w.police[0].x = 5; // right by you, slow: without sight this catches you in 1.6 s
    view.clear = false; // behind a hedge
    run(w, 3, 0, () => world.caught > 0);
    expect(world.caught).toBe(0);
    view.clear = true;
    run(w, 3, 0, () => world.caught > 0);
    expect(world.caught).toBe(1);
  });

  it('without sight, always knows where you are', () => {
    const { w, driven } = wanted();
    w.addStar();
    w.update(0.01, target, 0);
    w.update(0.01, aside, 0);
    expect(Math.abs(driven.at(-1)?.steer ?? 0)).toBe(1);
  });

  it('is told where you are again when a star is added', () => {
    const { w, driven, view } = seeing();
    w.addStar();
    w.update(0.01, target, 0);
    view.clear = false;
    w.update(0.01, aside, 0);
    expect(driven.at(-1)?.steer).toBeCloseTo(0);
    w.addStar(); // the radio says where you are: the first car turns to you, unseen
    w.update(0.01, aside, 0);
    expect(Math.abs(driven[driven.length - 2].steer)).toBe(1);
  });

  it('still loses them after 18 s further than 170 m, unseen or not', () => {
    const { w, toasts, view } = seeing();
    view.clear = false;
    w.addStar();
    run(w, 17.9);
    expect(w.stars).toBe(1);
    run(w, 0.3, 0, () => w.stars === 0);
    expect(w.stars).toBe(0);
    expect(toasts).toContain('You lost them.');
  });
});

describe('the police radio on the chase', () => {
  // a radio that says which moment it was asked for, so the toasts show it
  function radioed() {
    const t = wanted();
    t.deps.radio = e => `”${e}”`;
    return t;
  }

  it('answers each star with the line for the stars reached, the third for every star past it', () => {
    expect([1, 2, 3, 4].map(starEvent)).toEqual([
      RadioEvent.STAR_1,
      RadioEvent.STAR_2,
      RadioEvent.STAR_3,
      RadioEvent.STAR_3,
    ]);
    const { w, toasts } = radioed();
    for (let i = 0; i < 4; i++) w.addStar('A neighbour called the police.');
    expect(toasts).toEqual([
      'A neighbour called the police.\nPolice radio: ”star-1”',
      'A neighbour called the police.\nPolice radio: ”star-2”',
      'A neighbour called the police.\nPolice radio: ”star-3”',
      'A neighbour called the police.\nPolice radio: ”star-3”',
    ]);
  });

  it('says the moment it is given in place of the star line, as for ramming a police car', () => {
    const { w, toasts } = radioed();
    w.addStar('Ramming a police car. That will not help.', RadioEvent.RAMMED);
    expect(toasts).toEqual(['Ramming a police car. That will not help.\nPolice radio: ”rammed”']);
  });

  it('says nothing on a star with no message', () => {
    const { w, toasts } = radioed();
    w.addStar();
    expect(toasts).toEqual([]);
  });

  it('rides on the message when you lose them', () => {
    const { w, toasts } = radioed();
    w.addStar();
    run(w, 18.5, 0, () => w.stars === 0);
    expect(toasts).toEqual(['You lost them.\nPolice radio: ”lost”']);
  });

  it('rides on the message when they give up outside a safehouse', () => {
    const { w, toasts, world } = radioed();
    w.addStar();
    w.update(0.01, target, 0);
    w.police[0].x = 5;
    world.lyingLow = true;
    w.lieLow(2);
    run(w, 2.1, 0, () => w.stars === 0);
    expect(toasts).toEqual(['The police gave up. The coast is clear.\nPolice radio: ”safehouse-gave-up”']);
  });

  it('leaves the messages as they were without a radio', () => {
    const { w, toasts } = wanted();
    w.addStar('A neighbour called the police.');
    expect(toasts).toEqual(['A neighbour called the police.']);
  });
});

describe('following the roads (#2453)', () => {
  const DT = 0.01;
  // faces the car straight at (tx, tz) at (x, z); moving fast enough not to count as stuck (the stub never moves it)
  const place = (car: PoliceCar, x: number, z: number, tx: number, tz: number) => {
    Object.assign(car, { x, z, h: Math.atan2(tx - x, -(tz - z)), v: 5, rev: 0, stuck: 0 });
  };
  const step = (w: Wanted, T: { x: number; z: number }, secs: number) => {
    for (let t = 0; t < secs; t += DT) w.update(DT, T, 0);
  };
  // a star, with the first car already spawned; `lines` is the road network
  const spawn = (lines: RoadLine[], T: { x: number; z: number }, sight?: WantedSight) => {
    const r = wanted(false, 14, sight, lines);
    r.w.addStar();
    r.w.update(DT, T, 0);
    return { ...r, car: r.w.police[0] };
  };

  it('takes the road round the corner when far, not the straight line through the house', () => {
    // an L: north from the target along x = 0, then east to the car at (100, -100)
    const lines = [
      street([
        [0, 0],
        [0, -100],
      ]),
      street([
        [0, -100],
        [100, -100],
      ]),
    ];
    const T = { x: 0, z: 0 },
      { w, driven, car } = spawn(lines, T);
    expect(Math.hypot(car.x - T.x, car.z - T.z)).toBeGreaterThan(ROAD_FOLLOW_M);
    place(car, 100, -100, T.x, T.z);
    planCalls.n = 0;
    step(w, T, 2);
    // west along the road, away from the bee-line south-west at the target
    expect(driven.at(-1)!.steer).toBeGreaterThan(0.5);
    expect(planCalls.n).toBeGreaterThan(0);
  });

  it('leaves the road and steers straight at you once within ROAD_FOLLOW_M and seeing you', () => {
    // target on the north road, car on the east road 51 m away: a road route bends, the straight line doesn't
    const lines = [
      street([
        [0, 0],
        [0, -100],
      ]),
      street([
        [0, 0],
        [100, 0],
      ]),
    ];
    const T = { x: 0, z: -50 },
      { w, driven, car } = spawn(lines, T);
    place(car, 10, 0, T.x, T.z);
    step(w, T, 2);
    expect(Math.hypot(car.x - T.x, car.z - T.z)).toBeLessThan(ROAD_FOLLOW_M);
    expect(Math.abs(driven.at(-1)!.steer)).toBeLessThan(0.05); // straight at you
  });

  it('keeps cutting across to where it last saw you inside ROAD_FOLLOW_M, not back to the road', () => {
    // two roads 40 m apart, joined 200 m north: 440 m by road against 40 m straight, across open ground
    const lines = [
      street([
        [0, 0],
        [0, -200],
      ]),
      street([
        [0, -200],
        [40, -200],
      ]),
      street([
        [40, -200],
        [40, 0],
      ]),
    ];
    const view = { clear: true },
      sight: WantedSight = { lightAt: () => 1, dark: 0, clearLine: () => view.clear, groundAt: () => 0, targetLift: 0 };
    const T = { x: 0, z: 0 },
      r = wanted(false, 14, sight, lines, () => true);
    r.w.addStar();
    r.w.update(DT, T, 0);
    view.clear = false; // it remembers (0, 0) from the first look
    place(r.w.police[0], 40, 0, T.x, T.z);
    step(r.w, T, 2);
    expect(Math.abs(r.driven.at(-1)!.steer)).toBeLessThan(0.05); // straight across at the spot, not north up the road
  });

  it('still follows the road to where it last saw you while close but unseen', () => {
    const lines = [
      street([
        [0, 0],
        [0, -100],
      ]),
      street([
        [0, 0],
        [100, 0],
      ]),
    ];
    const view = { clear: true },
      sight: WantedSight = { lightAt: () => 1, dark: 0, clearLine: () => view.clear, groundAt: () => 0, targetLift: 0 };
    const T = { x: 0, z: -50 },
      { w, driven, car } = spawn(lines, T, sight);
    view.clear = false; // behind a hedge: it remembers (0, -50) from the first look
    place(car, 10, 0, T.x, T.z);
    step(w, T, 2);
    expect(Math.abs(driven.at(-1)!.steer)).toBeGreaterThan(0.5); // round by the road, not straight
  });

  it('follows a road to its end and takes the last stretch straight when no road reaches you', () => {
    // an L of roads; you stand 50 m south of its east end, off the roads
    const lines = [
      street([
        [0, 0],
        [0, -100],
      ]),
      street([
        [0, -100],
        [100, -100],
      ]),
    ];
    const T = { x: 100, z: -150 },
      { w, driven, car } = spawn(lines, T);
    place(car, 0, 0, T.x, T.z); // facing south-east at you, 180 m off
    step(w, T, 2);
    expect(driven.at(-1)!.steer).toBeLessThan(-0.5); // north up the road towards the L's corner
  });

  it('steers straight when off-road with no road near', () => {
    const lines = [
      street([
        [0, 0],
        [0, -100],
      ]),
    ];
    const T = { x: 0, z: 0 },
      { w, driven, car } = spawn(lines, T);
    place(car, 400, 400, T.x, T.z);
    step(w, T, 2);
    expect(Math.abs(driven.at(-1)!.steer)).toBeLessThan(0.05);
  });

  it('re-plans at most once per REPLAN_S, not every frame', () => {
    // the car on an east-west road, you on the far north-south one, jumping 30 m north every 0.5 s
    const lines = [
      street([
        [0, 0],
        [0, -500],
        [0, -1000],
      ]),
      street([
        [0, -500],
        [500, -500],
      ]),
    ];
    const T = { x: 0, z: -300 },
      { w, car } = spawn(lines, T);
    place(car, 500, -500, T.x, T.z);
    planCalls.n = 0;
    for (let t = 0; t < 6; t += DT) {
      T.z = -300 - 30 * Math.floor(t / 0.5);
      w.update(DT, T, 0);
    }
    expect(planCalls.n).toBeGreaterThanOrEqual(3);
    expect(planCalls.n).toBeLessThanOrEqual(Math.ceil(6 / 1.5) + 1);
  });

  it('re-plans when you jump REPLAN_MOVE_M, and when the car is nudged OFF_ROUTE_M off its line', () => {
    const lines = [
      street([
        [0, 0],
        [0, -500],
        [0, -1000],
      ]),
      street([
        [0, -500],
        [500, -500],
      ]),
    ];
    const T = { x: 0, z: -400 },
      { w, car } = spawn(lines, T);
    place(car, 500, -500, T.x, T.z);
    planCalls.n = 0;
    step(w, T, 2);
    expect(planCalls.n).toBe(1); // planned once
    step(w, T, 1);
    expect(planCalls.n).toBe(1); // nothing moved: not planned again every frame
    T.z = -300; // you move 100 m
    step(w, T, 0.05);
    expect(planCalls.n).toBe(2); // the line updates
    place(car, 500, -480, T.x, T.z); // nudged 20 m off the planned line (still within ROAD_NEAR_M of the road)
    step(w, T, 1.6);
    expect(planCalls.n).toBe(3); // re-planned once the throttle allows
  });

  it('cuts across open ground when the road way is much longer and the straight line is open', () => {
    // a long dog-leg: 200 m north, 150 west, 200 south; the target is 150 m west of the car
    const lines = [
      street([
        [0, 0],
        [0, -200],
      ]),
      street([
        [0, -200],
        [150, -200],
      ]),
      street([
        [150, -200],
        [150, 0],
      ]),
    ];
    const T = { x: 0, z: 0 };
    const retry = (
      openLine: (ax: number, az: number, bx: number, bz: number) => boolean,
      inWater?: (x: number, z: number) => boolean,
    ) => {
      planCalls.n = 0;
      const r = wanted(false, 14, undefined, lines, openLine, makeRnd(1), inWater);
      r.w.addStar();
      r.w.update(DT, T, 0);
      place(r.w.police[0], 150, 0, T.x, T.z);
      step(r.w, T, 2);
      return r;
    };
    // with the way across open: straight west at you (not the 550 m way round)
    expect(Math.abs(retry(() => true).driven.at(-1)!.steer)).toBeLessThan(0.05);
    // with something solid across: north up the road, round the dog-leg
    expect(retry(() => false).driven.at(-1)!.steer).toBeGreaterThan(0.5);
    // with a stream 2 m wide across it, though nothing solid: round by the road too, not into the water (#2735)
    const stream = (x: number) => x > 74 && x < 76;
    expect(retry(() => true, stream).driven.at(-1)!.steer).toBeGreaterThan(0.5);
  });

  it('judges the shortcut once per plan, so a car partway along its route stays on the road', () => {
    // you 100 m south of a corner, the car 400 m east of it: 500 m by road against 412 m straight (1.21)
    const lines = [
      street([
        [0, 0],
        [0, -100],
      ]),
      street([
        [0, -100],
        [400, -100],
      ]),
    ];
    const T = { x: 0, z: 0 },
      { w, driven } = wanted(false, 14, undefined, lines, () => true);
    w.addStar();
    w.update(DT, T, 0);
    const car = w.police[0];
    place(car, 400, -100, T.x, T.z);
    step(w, T, 2);
    planCalls.n = 0;
    // 250 m along the same plan: the whole 500 m is 2.8 times the 180 m straight line, what's left of it only 1.39
    place(car, 150, -100, T.x, T.z);
    step(w, T, 0.05);
    expect(planCalls.n).toBe(0);
    expect(Math.abs(driven.at(-1)!.steer)).toBeGreaterThan(0.5); // west along the road, not straight at you
  });

  it('follows the road to a far decoy even with you close and in sight', () => {
    // the decoy round the corner of an L, you 40 m behind the car
    const lines = [
      street([
        [0, 0],
        [0, -100],
      ]),
      street([
        [0, -100],
        [140, -100],
      ]),
    ];
    const T = { x: 140, z: -100 },
      { w, driven, car } = spawn(lines, T);
    w.fool({ x: 0, z: 0 }, 10);
    place(car, 100, -100, 0, 0);
    step(w, T, 2);
    expect(driven.at(-1)!.steer).toBeGreaterThan(0.5); // west along the road, not the bee-line at the decoy
  });

  it('holds its route through a small hysteresis band at ROAD_FOLLOW_M instead of flipping each step', () => {
    // cross roads at the origin; target 20 m north of the junction
    const lines = [
      street([
        [0, 0],
        [0, -200],
      ]),
      street([
        [-200, 0],
        [0, 0],
        [200, 0],
      ]),
    ];
    const T = { x: 0, z: -20 },
      { w, driven, car } = spawn(lines, T);
    place(car, 100, 0, T.x, T.z);
    step(w, T, 2);
    expect(driven.at(-1)!.steer).toBeLessThan(-0.2); // on the route now
    place(car, 52, 0, T.x, T.z); // 55.7 m from you: inside the band (50..60), still on the route
    step(w, T, 0.05);
    expect(driven.at(-1)!.steer).toBeLessThan(-0.5);
    place(car, 44, 0, T.x, T.z); // 48.3 m: inside ROAD_FOLLOW_M less the band, so it leaves the road
    step(w, T, 0.05);
    expect(Math.abs(driven.at(-1)!.steer)).toBeLessThan(0.05); // straight at you
  });
});

describe('a police car that arrives slowly, on the real driving model (#2645)', () => {
  const DT = 1 / 60;

  // whether a police car put `x` m east of your stopped car, heading `h` at `v` m/s, gets you within 15 s
  function arrests(x: number, v: number, h: number) {
    const data = makeWorld({ bounds: centred(2000), r: [{ c: RoadClass.STREET, n: '', p: [-600, 0, 600, 0] }] });
    const roads = new RoadNetwork(data, { heightAt: () => 0 }),
      buildings = new BuildingIndex(data),
      T = specFor('polis');
    const cars = new Fleet({
      roads,
      buildings,
      water: new Water(data, roads),
      bounds: data.bounds,
      rnd: makeRnd(1),
      pick: a => a[0]!,
      addCar: () => {
        throw new Error('no car is added');
      },
      placeCar: () => {},
      crash: () => {},
      rammed: () => {},
      canPark: () => true,
      boundariesTouching: () => 0,
      player: target,
      riding: true,
      inCar: true,
      offFirst: () => 'Get out of the car first.',
    });
    const police = Object.assign(newCar('polis', x, 0, h, CarMode.POLICE, T, T.cols[0]!), { stuck: 0 });
    const { deps, world } = wanted();
    const w = new Wanted({
      ...deps,
      spawnCar: () => police,
      drive: (c, thr, steer, brake, dt) => cars.drive(c as Car, thr, steer, brake, dt),
    });
    w.addStar();
    w.update(DT, target, 0); // the car is sent; then it is put where the case starts
    Object.assign(police, { x, z: 0, h, vh: h, v, thr: 0, st: 0 });
    for (let t = 0; t < 15 && !world.caught; t += DT) w.update(DT, target, 0);
    return world.caught === 1;
  }

  const WEST = -Math.PI / 2; // facing you

  it.each([
    [8, 0],
    [8.5, 3],
    [10, 0],
  ])('closes in from %d m at %d m/s, facing you', (x, v) => {
    expect(arrests(x, v, WEST)).toBe(true);
  });

  it('comes back when it stopped just out of reach facing away', () => {
    expect(arrests(8, 0, -WEST)).toBe(true);
  });
});

describe('police at the door of a room you are in (#2946)', () => {
  // the loop passes the door as where you are, standing still, and says you can't be caught
  it('drives up to the door, waits without catching you, and catches you as you step out', () => {
    const { w, world } = wanted(true),
      door = { x: 0, z: 0 };
    w.setStars(1);
    w.update(0.01, door, 0, false, true, true);
    const car = Object.assign(w.police[0]!, { x: 60, z: 0, h: -Math.PI / 2 }); // east of the door, facing it
    for (let t = 0; t < 10; t += 0.01) w.update(0.01, door, 0, false, true, true);
    expect(Math.hypot(car.x, car.z)).toBeLessThan(7.5);
    expect(car.v).toBeLessThanOrEqual(1); // the stand-in has no drag to roll it to a halt
    expect(w.stars).toBe(1);
    expect(world.caught).toBe(0);
    for (let t = 0; t < 2 && !world.caught; t += 0.01) w.update(0.01, door, 0, true);
    expect(world.caught).toBe(1);
  });

  it('brakes early for the door, so a fast car does not run into the wall behind it', () => {
    const { w } = wanted(true, 35),
      door = { x: 0, z: 0 };
    w.setStars(1);
    w.update(0.01, door, 0, false, true, true);
    const car = Object.assign(w.police[0]!, { x: 60, z: 0, h: -Math.PI / 2 });
    let fastest = 0; // m/s, as it passes 3 m from the door
    for (let t = 0; t < 10; t += 0.01) {
      w.update(0.01, door, 0, false, true, true);
      if (Math.abs(car.x) < 3) fastest = Math.max(fastest, car.v);
    }
    expect(fastest).toBeLessThan(RUN_OVER_MIN_MS);
  });
});

describe('roadblocks at three stars (#2764)', () => {
  const DT = 0.01;
  // a street east along z = 0 from x = 0, a vertex every 50 m
  const east = (toM = 1000) => street(Array.from({ length: toM / 50 + 1 }, (_, i): [number, number] => [i * 50, 0]));
  // three stars on `lines`, the chasers sent far off and parked, so only a roadblock is near you
  const chase = (lines = [east()], openLine?: WantedDeps['openLine'], seed = 1) => {
    const r = wanted(false, 14, undefined, lines, openLine, makeRnd(seed)),
      T = { x: 0, z: 0 };
    r.w.setStars(3);
    r.w.update(DT, T, 0);
    for (const p of r.w.police) Object.assign(p, { x: -5000, z: 0 });
    return { ...r, T };
  };
  // drives you east at `v` m/s for up to `secs`, or until a roadblock is set
  const driveEast = (w: Wanted, T: { x: number; z: number }, secs: number, v = 20) => {
    for (let t = 0; t < secs && !w.blocks.length; t += DT) {
      T.x += v * DT;
      w.update(DT, T, v);
    }
  };

  it('sets one on the road ahead, out of sight and well away from you, and says so', () => {
    const { w, T, toasts } = chase();
    driveEast(w, T, 6);
    expect(w.blocks).toHaveLength(1);
    const b = w.blocks[0]!;
    // ahead, on the road, both cars across it
    expect(b.x - T.x).toBeGreaterThan(120);
    expect(Math.abs(b.z)).toBeLessThan(0.01);
    for (const c of b.cars) {
      expect(Math.abs(c.x - b.x)).toBeLessThan(2);
      expect(Math.abs(c.z)).toBeCloseTo(2.6);
    }
    // with no line of sight to ask, out of sight means far off
    expect(Math.hypot(b.x - T.x, b.z - T.z)).toBeGreaterThan(250);
    expect(toasts.at(-1)).toContain('The police have blocked the road ahead.');
    // its cars are on duty, but not in the chase's one car per star
    expect(w.police).toHaveLength(3);
    expect(w.onDuty).toHaveLength(5);
  });

  it('stays where it was set while you drive up to it, and goes once you are well past it', () => {
    const { w, T, world } = chase([east(2000)]);
    driveEast(w, T, 6);
    const b = w.blocks[0]!,
      removed = world.removed;
    // up to 10 m short of it, a step at a time
    while (T.x < b.x - 10) {
      T.x += 20 * DT;
      w.update(DT, T, 20);
    }
    expect(w.blocks).toContain(b);
    expect(world.removed).toBe(removed);
    // round it and on: it stays until it is far behind, out of sight
    while (T.x < b.x + 250) {
      T.x += 20 * DT;
      w.update(DT, T, 20);
    }
    expect(w.blocks).toContain(b);
    while (T.x < b.x + 270) {
      T.x += 20 * DT;
      w.update(DT, T, 20);
    }
    expect(w.blocks).not.toContain(b);
  });

  it('waits a few seconds after the third star before the first', () => {
    const { w, T } = chase();
    driveEast(w, T, 3.9);
    expect(w.blocks).toHaveLength(0);
    driveEast(w, T, 2);
    expect(w.blocks).toHaveLength(1);
  });

  it('sets one nearer where a house hides it', () => {
    const { w, T } = chase([east()], () => false);
    driveEast(w, T, 6);
    const b = w.blocks[0]!;
    expect(b.x - T.x).toBeGreaterThanOrEqual(150);
    expect(b.x - T.x).toBeLessThanOrEqual(300);
  });

  it('sets none below three stars, on foot or while you hardly move', () => {
    const two = chase();
    two.w.setStars(2);
    driveEast(two.w, two.T, 5);
    expect(two.w.blocks).toHaveLength(0);
    const slow = chase();
    driveEast(slow.w, slow.T, 5, 5);
    expect(slow.w.blocks).toHaveLength(0);
    const foot = chase();
    for (let t = 0; t < 5; t += DT) {
      foot.T.x += 20 * DT;
      foot.w.update(DT, foot.T, 20, true);
    }
    expect(foot.w.blocks).toHaveLength(0);
  });

  it('never sets one where another car stands', () => {
    const { w, T, deps } = chase();
    deps.isClear = x => x < 360; // cars stand on the road's far half of the spots that fit
    driveEast(w, T, 6);
    expect(w.blocks).toHaveLength(1);
    for (const c of w.blocks[0]!.cars) expect(c.x).toBeLessThan(360);
  });

  it('needs open ground on one side of the road to go round it', () => {
    const shut = chase();
    shut.deps.openGround = (_x, z) => Math.abs(z) < 5; // the road and its edges, walls either side
    driveEast(shut.w, shut.T, 6);
    expect(shut.w.blocks).toHaveLength(0);
    const open = chase();
    open.deps.openGround = (_x, z) => z < 5; // a field to the north
    driveEast(open.w, open.T, 6);
    expect(open.w.blocks).toHaveLength(1);
  });

  it('catches you if you stop at it, and holds the evade timer only near it', () => {
    const { w, T, world } = chase();
    driveEast(w, T, 6);
    const b = w.blocks[0]!;
    // stopped 100 m short of it: out of reach, so you are getting away
    T.x = b.x - 100;
    for (let t = 0; t < 1; t += DT) w.update(DT, T, 0);
    expect(w.evade).toBeGreaterThan(0.9);
    // stopped at it: Gripen!
    T.x = b.x - 5;
    for (let t = 0; t < 2 && !world.caught; t += DT) w.update(DT, T, 0);
    expect(world.caught).toBe(1);
  });

  it('no longer counts once you are past it, and the next waits its turn', () => {
    const { w, T, world } = chase([east(2000)]);
    driveEast(w, T, 6);
    const first = w.blocks[0]!;
    // round it and 30 m on, then stopped
    T.x = first.x + 30;
    for (let t = 0; t < 2; t += DT) w.update(DT, T, 0);
    expect(first.passed).toBe(true);
    expect(world.caught).toBe(0);
    // driving on, no second block for 12 s
    for (let t = 0; t < 10; t += DT) {
      T.x += 20 * DT;
      w.update(DT, T, 20);
    }
    expect(w.blocks.filter(b => !b.passed)).toHaveLength(0);
  });

  it('is gone when the stars clear, and drives off when they drop below three', () => {
    const cleared = chase();
    driveEast(cleared.w, cleared.T, 6);
    const removedBefore = cleared.world.removed;
    cleared.w.setStars(0);
    expect(cleared.w.blocks).toHaveLength(0);
    expect(cleared.w.onDuty).toHaveLength(0);
    expect(cleared.world.removed - removedBefore).toBe(5);
    const dropped = chase();
    driveEast(dropped.w, dropped.T, 6);
    dropped.w.setStars(2);
    expect(dropped.w.blocks).toHaveLength(0);
    expect(dropped.w.onDuty).toHaveLength(2);
  });

  it('drives its cars off when you get away, instead of vanishing them in view', () => {
    const { w, T, toasts, world } = chase();
    driveEast(w, T, 6);
    const cars = w.blocks[0]!.cars,
      removedBefore = world.removed;
    // stopped short of it: in plain view, but further than it counts from, so you get away
    for (let t = 0; t < 30 && w.stars > 0; t += DT) w.update(DT, T, 0);
    expect(toasts.at(-1)).toContain('You lost them.');
    expect(w.blocks).toHaveLength(0);
    expect(world.removed - removedBefore).toBe(3); // only the chasers, far off
    // gone once far from you, as those that give up
    for (const c of cars) c.x = T.x + 400;
    w.update(DT, T, 0);
    expect(world.removed - removedBefore).toBe(5);
  });

  it('places the same block from the same seed', () => {
    const at = (seed: number) => {
      const { w, T } = chase([east()], () => false, seed);
      driveEast(w, T, 6);
      return w.blocks[0]!.x;
    };
    expect(at(7)).toBe(at(7));
  });
});
