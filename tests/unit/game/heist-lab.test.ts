import { describe, expect, it } from 'vitest';
import type { Car } from '#game/cars';
import { DMG_MAX } from '#game/health';
import { HeistLab, type HeistLabDeps } from '#game/heist-lab';
import { BANK_HEIST, PATROLS } from '#game/sim/bank-heist';
import { HeistPhase } from '#game/sim/heist';
import { PATROL_MS, WARY_SHARE } from '#game/sim/patrol';
import { SurfaceKind } from '#game/sim/physics-world';
import { NIGHT_DARK, PoliceMode } from '#game/sim/police-sight';
import { NoiseKind, NoiseSource, newHeardNoise } from '#game/sim/senses';

const DT = 1 / 60;

/** A heist with stand-ins for the world: `light` everywhere, one lamp at (10, 10), and you at its start: on foot, or in a car rated `raggar`. */
function lab(opts: { dark?: number; light?: number; raggar?: number } = {}) {
  const world = {
    dark: opts.dark ?? 1,
    light: opts.light ?? 0,
    you: { x: BANK_HEIST.start.x, z: BANK_HEIST.start.z }, // at the start: the patrols start far from it
    speed: 0,
    cars: [] as Car[],
    removed: [] as Car[],
    stars: 0,
    police: [] as Car[],
    broken: [] as number[],
    /** the chase is full: a patrol can't join */
    full: false,
    toasts: [] as string[],
    waypoint: null as { x: number; z: number } | null,
  };
  const deps: HeistLabDeps = {
    spawnPolice: (x, z, h) => {
      const c = { x, z, h, vh: h, v: 0, rev: 0, stuck: 0, revSteer: 1, dmg: 0 } as Car;
      world.cars.push(c);
      return c;
    },
    removeCar: c => {
      world.removed.push(c);
      world.cars.splice(world.cars.indexOf(c), 1);
    },
    placeCar: () => {},
    wanted: {
      addStar: () => {
        world.stars++;
      },
      join: c => {
        if (world.full) return false;
        world.police.push(c as Car);
        return true;
      },
      police: world.police,
    },
    lamps: {
      lampLightAt: () => world.light,
      lampNear: (x, z, maxM) => (Math.hypot(x - 10, z - 10) <= maxM ? 0 : -1),
      breakLamp: i => {
        world.broken.push(i);
      },
      get dark() {
        return world.dark;
      },
    },
    get cars() {
      return world.cars;
    },
    started: true,
    get you() {
      return world.you;
    },
    get speed() {
      return world.speed;
    },
    onFoot: opts.raggar === undefined,
    youLift: 0,
    raggar: opts.raggar ?? 0,
    hidden: false,
    clearLine: () => true,
    groundAt: () => 0,
    toast: msg => {
      world.toasts.push(msg);
    },
    waypoint: {
      set: (x, z) => {
        world.waypoint = { x, z };
      },
      clear: () => {
        world.waypoint = null;
      },
      get current() {
        return world.waypoint;
      },
    },
  };
  return { heist: new HeistLab(deps), world };
}

function run(heist: HeistLab, secs: number) {
  for (let t = 0; t < secs; t += DT) heist.step(DT);
}

/** starts the heist and takes Ängeln from the vault */
function takeLoot(heist: HeistLab, world: { you: { x: number; z: number } }) {
  run(heist, DT);
  world.you = { x: BANK_HEIST.loot.x, z: BANK_HEIST.loot.z };
  run(heist, DT);
  expect(heist.hookState.carrying).toBe(true);
}

describe('the night heist (#1722)', () => {
  it('waits for the dark, then starts with its patrols on their rounds', () => {
    const { heist, world } = lab({ dark: NIGHT_DARK - 0.1 });
    run(heist, 1);
    expect(heist.state.phase).toBe(HeistPhase.IDLE);
    expect(world.cars).toHaveLength(0);
    world.dark = 1;
    run(heist, 1);
    expect(heist.state.phase).toBe(HeistPhase.ON);
    expect(world.cars).toHaveLength(PATROLS.length);
    expect(heist.hookState.patrols).toEqual(PATROLS.map(() => PoliceMode.PATROL));
  });

  it('a patrol that sees you in the light joins the chase with a star, once you have Ängeln', () => {
    const { heist, world } = lab({ light: 1 });
    takeLoot(heist, world);
    const car = world.cars[0];
    // right in front of the first patrol, in full light
    world.you = { x: car.x + Math.sin(car.h) * 8, z: car.z - Math.cos(car.h) * 8 };
    run(heist, 3);
    expect(world.stars).toBe(1);
    expect(world.police).toEqual([car]);
    expect(heist.state.seenCount).toBe(1);
    expect(heist.markers[0]).toMatchObject({ mode: PoliceMode.ALERT, suspicion: 1 });
  });

  it('a patrol that starts to wonder slows down and mutters, once', () => {
    const { heist, world } = lab({ light: 1 });
    run(heist, 10);
    const car = world.cars[0];
    world.you = { x: car.x + Math.sin(car.h) * 30, z: car.z - Math.cos(car.h) * 30 };
    for (let t = 0; t < 5 && heist.markers[0].mode !== PoliceMode.SUSPICIOUS; t += DT) heist.step(DT);
    expect(heist.markers[0].mode).toBe(PoliceMode.SUSPICIOUS);
    world.you = { x: 500, z: 500 }; // gone: it searches, still wary
    run(heist, 3);
    expect(heist.markers[0].mode).toBe(PoliceMode.SEARCH);
    expect(car.v).toBeCloseTo(PATROL_MS * WARY_SHARE);
    expect(world.toasts.filter(t => t.includes('Va va'))).toHaveLength(1);
  });

  it('a patrol grows sure of you quicker in a car with Raggarpoäng 10 than in one with 0', () => {
    const suspicionAfterHalfSecond = (raggar: number) => {
      const { heist, world } = lab({ light: 1, raggar });
      run(heist, DT);
      const car = world.cars[0];
      for (let t = 0; t < 0.5; t += DT) {
        world.you = { x: car.x + Math.sin(car.h) * 30, z: car.z - Math.cos(car.h) * 30 };
        heist.step(DT);
      }
      return heist.markers[0].suspicion;
    };
    const plain = suspicionAfterHalfSecond(0),
      loud = suspicionAfterHalfSecond(10);
    expect(plain).toBeGreaterThan(0);
    expect(loud).toBeLessThan(1); // not yet sure, so the two still differ
    expect(loud).toBeGreaterThan(plain);
  });

  it('a wrecked patrol stops, and sees nothing', () => {
    const { heist, world } = lab({ light: 1 });
    run(heist, 3);
    const car = world.cars[0];
    car.dmg = DMG_MAX;
    world.you = { x: car.x + Math.sin(car.h) * 8, z: car.z - Math.cos(car.h) * 8 };
    const at = { x: car.x, z: car.z };
    run(heist, 3);
    expect(car.v).toBe(0);
    expect({ x: car.x, z: car.z }).toEqual(at);
    expect(world.police).not.toContain(car);
    expect(heist.markers[0]).toMatchObject({ mode: PoliceMode.PATROL, suspicion: 0 });
  });

  it('a patrol on a burst tyre stops on its round, and sees nothing', () => {
    const { heist, world } = lab({ light: 1 });
    run(heist, 3);
    const car = world.cars[0];
    car.flat = 0; // fotanglar on its round
    world.you = { x: car.x + Math.sin(car.h) * 8, z: car.z - Math.cos(car.h) * 8 };
    const at = { x: car.x, z: car.z };
    run(heist, 3);
    expect(car.v).toBe(0);
    expect({ x: car.x, z: car.z }).toEqual(at);
    expect(world.police).not.toContain(car);
  });

  it('with the chase full, a patrol that sees you radios you in and keeps to its round', () => {
    const { heist, world } = lab({ light: 1 });
    world.full = true;
    takeLoot(heist, world);
    const car = world.cars[0];
    world.you = { x: car.x + Math.sin(car.h) * 8, z: car.z - Math.cos(car.h) * 8 };
    for (let t = 0; t < 3 && world.stars === 0; t += DT) heist.step(DT);
    expect(world.stars).toBe(1);
    expect(world.police).toEqual([]);
    expect(heist.markers[0].mode).not.toBe(PoliceMode.ALERT);
    expect(world.cars).toContain(car);
  });

  it('with the chase full, a patrol that keeps seeing you radios you in once, not every time it is sure', () => {
    const { heist, world } = lab({ light: 1 });
    world.full = true;
    takeLoot(heist, world);
    const car = world.cars[0];
    const inFront = () => {
      world.you = { x: car.x + Math.sin(car.h) * 8, z: car.z - Math.cos(car.h) * 8 };
    };
    // standing in its light for 10 s, long enough to be sure of you several times over
    for (let t = 0; t < 10; t += DT) {
      inFront();
      heist.step(DT);
    }
    expect(world.stars).toBe(1);
    expect(heist.state.seenCount).toBe(1);
  });

  it('with the chase full, a patrol sure of you again during its wait calls you in only once it sees you again', () => {
    const { heist, world } = lab({ light: 1 });
    world.full = true;
    takeLoot(heist, world);
    const car = world.cars[0];
    const inFront = () => {
      world.you = { x: car.x + Math.sin(car.h) * 8, z: car.z - Math.cos(car.h) * 8 };
    };
    for (let t = 0; t < 3 && world.stars === 0; t += DT) {
      inFront();
      heist.step(DT);
    }
    expect(world.stars).toBe(1);
    // seen again until it is sure, well inside its 15 s wait
    for (let t = 0; t < 5; t += DT) {
      inFront();
      heist.step(DT);
    }
    expect(heist.markers[0].mode).toBe(PoliceMode.ALERT);
    world.you = { x: 500, z: 500 }; // gone, and out of sight
    run(heist, 15);
    expect(world.stars).toBe(1);
    expect(heist.state.seenCount).toBe(1);
    for (let t = 0; t < 1 && world.stars === 1; t += DT) {
      inFront();
      heist.step(DT);
    }
    expect(world.stars).toBe(2);
  });

  it('a patrol sure of you before you have taken anything sends you home, with no star', () => {
    const { heist, world } = lab({ light: 1 });
    run(heist, DT);
    const car = world.cars[0];
    world.you = { x: car.x + Math.sin(car.h) * 8, z: car.z - Math.cos(car.h) * 8 };
    const sentHome = () => world.toasts.some(t => t.includes('Gå hem'));
    for (let t = 0; t < 3 && !sentHome(); t += DT) heist.step(DT);
    expect(sentHome()).toBe(true);
    expect(heist.markers[0].mode).not.toBe(PoliceMode.ALERT);
    expect(heist.state.seenCount).toBe(1); // it still saw you, for the "not seen" rating
    run(heist, 3);
    expect(world.stars).toBe(0);
    expect(world.police).toEqual([]);
    expect(world.cars).toContain(car);
  });

  it('points the waypoint at the vault, then at the bike, and clears it at the end', () => {
    const { heist, world } = lab();
    run(heist, DT);
    expect(world.waypoint).toEqual({ x: BANK_HEIST.loot.x, z: BANK_HEIST.loot.z });
    world.you = { x: BANK_HEIST.loot.x, z: BANK_HEIST.loot.z };
    run(heist, DT);
    expect(world.waypoint).toEqual({ x: BANK_HEIST.exit.x, z: BANK_HEIST.exit.z });
    heist.caught();
    expect(world.waypoint).toBeNull();
  });

  it('in the dark, behind a patrol, you go unseen', () => {
    const { heist, world } = lab();
    run(heist, DT);
    const car = world.cars[0];
    world.you = { x: car.x - Math.sin(car.h) * 30, z: car.z + Math.cos(car.h) * 30 };
    run(heist, 3);
    expect(world.stars).toBe(0);
  });

  it('caught, Ängeln goes back and the patrols leave; then it is set up again', () => {
    const { heist, world } = lab();
    run(heist, DT);
    world.you = { x: BANK_HEIST.loot.x, z: BANK_HEIST.loot.z };
    run(heist, DT);
    expect(heist.hookState.carrying).toBe(true);
    heist.caught();
    expect(heist.state.phase).toBe(HeistPhase.CAUGHT);
    expect(world.cars).toHaveLength(0);
    world.you = { x: 500, z: 500 }; // dropped off elsewhere: it waits at its start
    run(heist, 11);
    expect(heist.state.phase).toBe(HeistPhase.IDLE);
    expect(world.cars).toHaveLength(0);
    world.you = { x: BANK_HEIST.start.x, z: BANK_HEIST.start.z };
    run(heist, DT);
    expect(heist.state.phase).toBe(HeistPhase.ON);
  });

  it('gone to Torget with Ängeln, it goes back and the patrols leave', () => {
    const { heist, world } = lab();
    run(heist, DT);
    world.you = { x: BANK_HEIST.loot.x, z: BANK_HEIST.loot.z };
    run(heist, DT);
    heist.abandoned();
    expect(heist.state.phase).toBe(HeistPhase.ABANDONED);
    expect(heist.hookState.carrying).toBe(false);
    expect(world.cars).toHaveLength(0);
    expect(heist.abandonedWhy).toBe('You left.');
  });

  it('ends at dawn with Ängeln back in the vault, and waits for the next night', () => {
    const { heist, world } = lab();
    run(heist, DT);
    world.you = { x: BANK_HEIST.loot.x, z: BANK_HEIST.loot.z };
    run(heist, DT);
    world.dark = NIGHT_DARK - 0.1;
    run(heist, DT);
    expect(heist.state.phase).toBe(HeistPhase.ABANDONED);
    expect(heist.hookState.carrying).toBe(false);
    expect(world.cars).toHaveLength(0);
    expect(world.toasts).toContain(`Dawn. ${BANK_HEIST.loot.name} goes back in the vault.`);
    expect(heist.abandonedWhy).toBe('Dawn.'); // the objective says the same

    run(heist, 11);
    expect(heist.state.phase).toBe(HeistPhase.IDLE);
  });

  it('runs on while the night is held', () => {
    const { heist, world } = lab();
    run(heist, DT);
    run(heist, 60);
    expect(heist.state.phase).toBe(HeistPhase.ON);
    expect(world.cars).toHaveLength(PATROLS.length);
  });

  it('escapes at the bike with Ängeln', () => {
    const { heist, world } = lab();
    run(heist, DT);
    world.you = { x: BANK_HEIST.loot.x, z: BANK_HEIST.loot.z };
    run(heist, DT);
    world.you = { x: BANK_HEIST.exit.x, z: BANK_HEIST.exit.z };
    run(heist, DT);
    expect(heist.state.phase).toBe(HeistPhase.ESCAPED);
    expect(world.cars).toHaveLength(0);
  });

  it('a shot at a lamp head breaks it, and the glass is heard; one into the pavement under it is not', () => {
    const { heist, world } = lab();
    heist.shotLanded(10.5, 0.1, 10, SurfaceKind.GROUND);
    expect(world.broken).toEqual([]);
    heist.shotLanded(10.5, 5, 10, SurfaceKind.WALL);
    expect(world.broken).toEqual([0]);
    const heard = newHeardNoise();
    expect(heist.noises.clearestHeard(20, 10, 1, NoiseSource.NONE, heard)).toBe(true);
    expect(heard.kind).toBe(NoiseKind.GLASS);
    heist.shotLanded(30, 5, 30, SurfaceKind.PROP); // no lamp there
    expect(world.broken).toEqual([0]);
  });

  it('sprinting is heard, once every half second, while the heist runs', () => {
    const { heist, world } = lab();
    run(heist, DT);
    world.speed = 8; // running
    heist.step(DT);
    expect(heist.noises.count).toBe(1);
    heist.step(DT);
    expect(heist.noises.count).toBe(0); // cleared once heard, and not raised again so soon
  });
});
