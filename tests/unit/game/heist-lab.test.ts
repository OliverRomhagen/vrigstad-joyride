import { describe, expect, it } from 'vitest';
import type { Car } from '#game/cars';
import { HEIST_DARK, HeistLab, type HeistLabDeps } from '#game/heist-lab';
import { BANK_HEIST, PATROLS } from '#game/sim/bank-heist';
import { HeistPhase } from '#game/sim/heist';
import { SurfaceKind } from '#game/sim/physics-world';
import { PoliceMode } from '#game/sim/police-sight';
import { NoiseKind, newHeardNoise } from '#game/sim/senses';

const DT = 1 / 60;

/** A heist with stand-ins for the world: `light` everywhere, one lamp at (10, 10), and you at `you`. */
function lab(opts: { dark?: number; light?: number } = {}) {
  const world = {
    dark: opts.dark ?? 1,
    light: opts.light ?? 0,
    you: { x: 500, z: 500 }, // far from every patrol
    speed: 0,
    cars: [] as Car[],
    removed: [] as Car[],
    stars: 0,
    police: [] as Car[],
    broken: [] as number[],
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
        world.police.push(c as Car);
      },
      police: world.police,
    },
    lamps: {
      lampLightAt: () => world.light,
      lampNear: (x, z, maxM) => (Math.hypot(x - 10, z - 10) <= maxM ? 0 : -1),
      breakLamp: i => {
        world.broken.push(i);
      },
    },
    get cars() {
      return world.cars;
    },
    get dark() {
      return world.dark;
    },
    started: true,
    get you() {
      return world.you;
    },
    get speed() {
      return world.speed;
    },
    onFoot: true,
    hidden: false,
    clearLine: () => true,
    groundAt: () => 0,
    toast: () => {},
  };
  return { heist: new HeistLab(deps), world };
}

function run(heist: HeistLab, secs: number) {
  for (let t = 0; t < secs; t += DT) heist.step(DT);
}

describe('the night heist (#1722)', () => {
  it('waits for the dark, then starts with its patrols on their rounds', () => {
    const { heist, world } = lab({ dark: HEIST_DARK - 0.1 });
    run(heist, 1);
    expect(heist.state.phase).toBe(HeistPhase.IDLE);
    expect(world.cars).toHaveLength(0);
    world.dark = 1;
    run(heist, 1);
    expect(heist.state.phase).toBe(HeistPhase.ON);
    expect(world.cars).toHaveLength(PATROLS.length);
    expect(heist.hookState.patrols).toEqual(PATROLS.map(() => PoliceMode.PATROL));
  });

  it('a patrol that sees you in the light joins the chase with a star', () => {
    const { heist, world } = lab({ light: 1 });
    run(heist, DT);
    const car = world.cars[0];
    // right in front of the first patrol, in full light
    world.you = { x: car.x + Math.sin(car.h) * 8, z: car.z - Math.cos(car.h) * 8 };
    run(heist, 3);
    expect(world.stars).toBe(1);
    expect(world.police).toEqual([car]);
    expect(heist.state.seenCount).toBe(1);
    expect(heist.markers[0]).toMatchObject({ mode: PoliceMode.ALERT, suspicion: 1 });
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
    world.you = { x: 500, z: 500 };
    run(heist, 11);
    expect(heist.state.phase).toBe(HeistPhase.ON);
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
    expect(heist.noises.loudestHeard(20, 10, 1, heard)).toBe(true);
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
