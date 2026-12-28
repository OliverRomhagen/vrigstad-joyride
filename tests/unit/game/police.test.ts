import { describe, expect, it } from 'vitest';
import { DRIVING } from '#game/cars';
import { Commands } from '#game/commands';
import { DMG_MAX, RUN_OVER_MIN_MS } from '#game/health';
import {
  FOOT_REACH_M,
  MAX_STARS,
  type PoliceCar,
  starEvent,
  Wanted,
  type WantedDeps,
  type WantedSight,
} from '#game/police';
import { RadioEvent } from '#game/sim/police-radio';
import { makeRnd } from '#world/random';
import type { RoadNetwork } from '#world/roads';

// A road that is a single point 300 m east of the target at the origin, inside the 200–480 m spawn ring, so every police car spawns there.
// The police don't move unless a test moves them: `drive` only records what it was asked.
// `rnd`: two players in one world pass the same stream, as the game's police rolls all come from one.
function wanted(moving = false, top = 14, sight?: WantedSight, rnd = makeRnd(1)) {
  const roads = {
    lines: [
      {
        p: [
          [300, 0],
          [300, 0],
        ],
        c: 0,
      },
    ],
    driveable: [0],
  } as unknown as Pick<RoadNetwork, 'lines' | 'driveable'>;
  const toasts: string[] = [],
    driven: { thr: number; steer: number; brake: boolean }[] = [];
  const world = { lyingLow: false, god: false, caught: 0, removed: 0, evading: false };
  const deps: WantedDeps = {
    roads,
    rnd,
    pick: a => a[Math.floor(rnd() * a.length)],
    spawnCar: (x, z, h): PoliceCar => ({ x, z, h, vh: h, v: 0, rev: 0, stuck: 0, revSteer: 1, dmg: 0 }),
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
  };
  return { w: new Wanted(deps), deps, toasts, driven, world };
}
const target = { x: 0, z: 0 };
// runs `secs` of frames at 10 ms, or until `stop`
function run(w: Wanted, secs: number, speed = 0, stop = () => false) {
  for (let t = 0; t < secs && !stop(); t += 0.01) w.update(0.01, target, speed);
}

describe('Wanted', () => {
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

  it('still catches you while fooled, if a police car happens to be on you', () => {
    const { w, world } = wanted();
    w.addStar();
    run(w, 0.01);
    Object.assign(w.police[0], { x: 3, z: 0 }); // beside you
    w.fool({ x: 300, z: -200 }, 5);
    run(w, 2);
    expect(world.caught).toBe(1);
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
    const ann = wanted(false, 14, undefined, rnd),
      bo = wanted(false, 14, undefined, rnd);
    const annAt = { x: 0, z: 0 },
      boAt = { x: 600, z: 0 };
    const step = (secs: number) => {
      for (let t = 0; t < secs; t += 0.01) {
        ann.w.update(0.01, annAt, 0);
        bo.w.update(0.01, boAt, 0);
      }
    };
    ann.w.addStar();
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

  it('keeps a star one player gets from sending police after the other', () => {
    const rnd = makeRnd(1);
    const ann = wanted(false, 14, undefined, rnd),
      bo = wanted(false, 14, undefined, rnd);
    ann.w.addStar();
    ann.w.update(0.01, { x: 0, z: 0 }, 0);
    expect(bo.w.update(0.01, { x: 600, z: 0 }, 0)).toBe(false); // not wanted
    expect(bo.w.police).toHaveLength(0);
    expect(bo.w.stars).toBe(0);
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
    const sight: WantedSight = { lightAt: () => 1, dark: 0, clearLine: () => view.clear };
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
