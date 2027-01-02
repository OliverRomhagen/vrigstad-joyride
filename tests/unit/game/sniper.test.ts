// Prickskytt as it runs: painting Målgubben wins, a funktionär painted on the way costs nothing, a guest costs the
// verdict, and any hit paints a gubbe down. On an empty village, with nobody able to see or hear (the rules' own tests,
// sniper-mission.test.ts, pin the senses).
import { describe, expect, it } from 'vitest';
import { type Car, CarMode } from '#game/cars';
import { Commands } from '#game/commands';
import type { Npc } from '#game/pedestrians';
import { damageFighter, type Fighter } from '#game/sim/fighter';
import type { ModeSetup } from '#game/sim/mode-setup';
import { NOISE_RADIUS_M, NoiseKind, NoiseSource, Noises, SightPose } from '#game/sim/senses';
import { ALARM_FREEZE_S, MissionRating, MissionState, PartyRole, VARDSHUSET } from '#game/sim/sniper-mission';
import { Sniper } from '#game/sniper';

/** `seen`: the funktionärer's sight is clear to you, or only to the spots it says yes to; `heard()`: whether a shot from the perch is heard now */
function setup({
  seen = false,
  heard = (): boolean => false,
  panelOpen = (): boolean => false,
  hasArrived = true,
  wasFirstPerson = false,
  noises,
}: {
  seen?: boolean | ((x: number, z: number) => boolean);
  heard?: () => boolean;
  panelOpen?: () => boolean;
  /** run until Målgubben's car has parked and he is out */
  hasArrived?: boolean;
  /** first person already chosen before the exercise */
  wasFirstPerson?: boolean;
  /** a real noise buffer, in place of `heard` */
  noises?: Noises;
} = {}) {
  const commands = new Commands(),
    people: Npc[] = [],
    cars: Car[] = [],
    placed: Car[] = [],
    screens: ModeSetup[] = [],
    perch = VARDSHUSET.perch,
    arena = { on: false },
    you = { x: perch.x, z: perch.z, inCar: false }, // where you are: moved alone, as a car you drive moves while you on foot stay where you got in
    firstPerson = {
      chosen: wasFirstPerson,
      choose(on: boolean) {
        this.chosen = on;
      },
    };
  const sniper = new Sniper({
    commands,
    crowd: {
      addFighter: (x: number, z: number, h: number, look: unknown, fighter: Fighter) => {
        const n = { x, z, h, look, fighter, down: false, phase: 0 } as unknown as Npc;
        people.push(n);
        return n;
      },
      removeFighter: () => {},
    },
    you: out => {
      out.x = you.x;
      out.z = you.z;
      out.baseY = 0;
      out.pose = you.inCar ? SightPose.IN_CAR : SightPose.STANDING;
      return out;
    },
    groundAt: () => 0,
    get onPerch() {
      return !you.inCar; // up the tower's scaffold until you climb down into a car
    },
    standOnPerch: () => {},
    noises: noises ?? {
      clearestHeard: (_x: number, _z: number, _k: number, _i: number, out: { x: number; z: number }) => {
        if (!heard()) return false;
        out.x = perch.x;
        out.z = perch.z;
        return true;
      },
      raise: () => {},
      newestSerial: 0,
    },
    clearLineFrom: () =>
      typeof seen === 'function' ? (_ax, _ay, _az, bx, _by, bz) => seen(bx, bz) : seen ? () => true : () => false, // unseen: walls everywhere
    lightAt: () => 1,
    game: { started: true, titleCardT: 0 },
    cars: [],
    removeCar: c => cars.splice(cars.indexOf(c), 1),
    addCar: (x, z, h, colour) => {
      const c = { x, z, h, vh: h, v: 0, colour, engineOff: false, mode: CarMode.CREW, dmg: 0 } as unknown as Car;
      cars.push(c);
      return c;
    },
    placeCar: c => placed.push(c),
    spawnTraffic: () => {},
    wanted: { stars: 0, clear: () => {} },
    weapons: { lendKit: () => {}, returnKit: () => {}, canLend: () => true },
    toast: () => {},
    inRoom: false,
    get arenaOn() {
      return arena.on;
    },
    firstPerson,
    ended: () => {},
    openSetup: (screen: ModeSetup) => {
      screens.push(screen);
      return true;
    },
    anyPanelOpen: panelOpen,
  });
  expect(commands.execute('prickskytt').ok).toBe(true);
  // the party in the order they were added: everyone at the start, then Målgubben once out of his car
  const order = [
    ...VARDSHUSET.party.filter(p => p.role !== PartyRole.TARGET),
    ...VARDSHUSET.party.filter(p => p.role === PartyRole.TARGET),
  ];
  const byRole = (role: string) => people.filter((_, i) => order[i]!.role === role).map(n => n.fighter!) as Fighter[];
  const npcOf = (role: string) => people.find((_, i) => order[i]!.role === role)!;
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) sniper.step(1 / 60);
  };
  const arrive = () => {
    for (let steps = 0; people.length < order.length && steps < 60 * 120; steps++) sniper.step(1 / 60);
    expect(people).toHaveLength(order.length);
  };
  if (hasArrived) arrive();
  return { sniper, byRole, npcOf, run, screens, commands, cars, placed, people, arrive, firstPerson, arena, you };
}

describe('Sniper', () => {
  it('paints a gubbe down with any gun’s hit, the minigun’s 6 HP (FIGHTER_HP_BY_WEAPON) too', () => {
    const { byRole } = setup();
    expect(damageFighter(byRole(PartyRole.GUEST)[0]!, 6)).toBe(true);
  });

  it('wins tyst with Målgubben painted, a funktionär painted on the way and nobody seeing', () => {
    const { sniper, byRole } = setup();
    damageFighter(byRole(PartyRole.GUARD)[0]!, 75);
    sniper.step(1 / 60);
    damageFighter(byRole(PartyRole.TARGET)[0]!, 75);
    sniper.step(1 / 60);
    expect(sniper.report).toMatchObject({ state: MissionState.WON, rating: MissionRating.TYST, painted: 2 });
  });

  it('calls it slarvig with a guest painted', () => {
    const { sniper, byRole } = setup();
    damageFighter(byRole(PartyRole.GUEST)[0]!, 75);
    sniper.step(1 / 60);
    damageFighter(byRole(PartyRole.TARGET)[0]!, 75);
    sniper.step(1 / 60);
    expect(sniper.report?.rating).toBe(MissionRating.SLARVIG);
  });

  it('ends once you drive off, though you on foot stay where you got into the car', () => {
    const { sniper, you } = setup();
    you.x += 300;
    sniper.step(1 / 60);
    expect(sniper.on).toBe(false);
  });

  it('looks for you in the car you drive, not on the tower you climbed down from', () => {
    let shot = false;
    const { perch } = VARDSHUSET,
      { sniper, run, you } = setup({ seen: (x, z) => Math.hypot(x - perch.x, z - perch.z) < 1, heard: () => shot });
    run(6); // past the start's grace
    shot = true;
    run(0.1);
    shot = false;
    Object.assign(you, { x: perch.x + 60, z: perch.z, inCar: true }); // down the tower and off in a car, still near
    run(8);
    expect(sniper.on).toBe(true);
    expect(sniper.report?.state).not.toBe(MissionState.ALARM);
  });

  it('sees you in the car you drive once a funktionär has heard the shot', () => {
    let shot = false;
    const { perch } = VARDSHUSET,
      car = { x: perch.x + 60, z: perch.z },
      { sniper, run, you } = setup({ seen: (x, z) => Math.hypot(x - car.x, z - car.z) < 1, heard: () => shot });
    run(6); // past the start's grace
    shot = true;
    run(0.1);
    shot = false;
    Object.assign(you, { ...car, inCar: true }); // down the tower and off in a car, still near
    run(8);
    expect(sniper.on).toBe(true);
    expect(sniper.report?.state).toBe(MissionState.ALARM);
  });

  it('isn’t seen standing in plain view while nobody has heard anything: nobody watches the tower', () => {
    const { sniper, run } = setup({ seen: true });
    run(20);
    expect(sniper.report?.state).toBe(MissionState.CALM);
  });

  it('is seen standing once a funktionär has heard the shot, and he looks up at the tower', () => {
    let shot = false;
    const { sniper, run } = setup({ seen: true, heard: () => shot });
    run(6); // past the start's grace
    shot = true;
    run(0.1);
    shot = false;
    run(8);
    expect(sniper.report?.state).toBe(MissionState.ALARM);
  });

  it.each([
    [NoiseKind.QUIET_SHOT, MissionState.CALM],
    [NoiseKind.SHOT, MissionState.ALARM],
  ])('hears a %s from the perch as its reach says: %s', (kind, state) => {
    const noises = new Noises(),
      { sniper, run } = setup({ seen: true, noises });
    run(6); // past the start's grace
    noises.raise(VARDSHUSET.perch.x, VARDSHUSET.perch.z, NOISE_RADIUS_M[kind], kind, NoiseSource.PLAYER);
    run(8);
    expect(sniper.report?.state).toBe(state);
  });

  it('stands Målgubben frozen at the alarm for ALARM_FREEZE_S, then runs', () => {
    let shot = false;
    const { sniper, run, npcOf } = setup({ seen: true, heard: () => shot });
    run(6);
    shot = true;
    run(0.1);
    shot = false;
    let steps = 0;
    while (sniper.report?.state !== MissionState.ALARM && steps++ < 600) sniper.step(1 / 60);
    const target = npcOf(PartyRole.TARGET),
      at = { x: target.x, z: target.z };
    run(ALARM_FREEZE_S - 0.2);
    expect(Math.hypot(target.x - at.x, target.z - at.z)).toBeLessThan(0.01);
    run(1.5);
    expect(Math.hypot(target.x - at.x, target.z - at.z)).toBeGreaterThan(1);
  });

  it('stands Målgubben frozen at an alarm just as he gets out, before he runs round his car', () => {
    let shot = false;
    const { sniper, run, npcOf, arrive } = setup({ seen: true, heard: () => shot, hasArrived: false });
    run(6); // past the start's grace, his car still on its way
    arrive(); // he is just out
    shot = true;
    run(0.1);
    shot = false;
    let steps = 0;
    while (sniper.report?.state !== MissionState.ALARM && steps++ < 600) sniper.step(1 / 60);
    expect(sniper.report?.state).toBe(MissionState.ALARM);
    const target = npcOf(PartyRole.TARGET),
      at = { x: target.x, z: target.z };
    run(ALARM_FREEZE_S - 0.2);
    expect(Math.hypot(target.x - at.x, target.z - at.z)).toBeLessThan(0.01);
  });

  it('looks from your own eyes for the exercise, and puts back what you had as it ends', () => {
    const { commands, firstPerson } = setup();
    expect(firstPerson.chosen).toBe(true); // `prickskytt` alone, not only its mode's macro
    commands.execute('prickskytt off');
    expect(firstPerson.chosen).toBe(false);
    const already = setup({ wasFirstPerson: true });
    already.commands.execute('prickskytt off');
    expect(already.firstPerson.chosen).toBe(true);
  });

  it('refuses while the arena is on, so it never has to step aside from under one', () => {
    // the arena refuses over the exercise too (arena.test.ts): with both, step()'s arenaOn guard stays unreachable
    const { commands, arena, sniper } = setup({ hasArrived: false });
    commands.execute('prickskytt off');
    arena.on = true;
    expect(commands.execute('prickskytt')).toMatchObject({ ok: false, code: 'arena-on' });
    expect(sniper.on).toBe(false);
  });

  it('offers Try again or Leave a moment after the verdict, once nothing else is open', () => {
    let isOpen = true;
    const { sniper, byRole, run, screens } = setup({ panelOpen: () => isOpen });
    damageFighter(byRole(PartyRole.TARGET)[0]!, 75);
    run(3);
    expect(screens).toHaveLength(0); // the console is open: it waits
    isOpen = false;
    run(5);
    expect(screens).toHaveLength(1); // and once only
    expect(screens[0]).toMatchObject({
      start: 'Try again',
      command: 'prickskytt again',
      leaveLine: 'prickskytt off',
      fields: [],
    });
    expect(sniper.report?.state).toBe(MissionState.WON);
  });

  it('lays it out anew on prickskytt again, with no end screen left to open', () => {
    const { sniper, byRole, run, screens, commands } = setup();
    damageFighter(byRole(PartyRole.TARGET)[0]!, 75);
    run(1);
    expect(commands.execute('prickskytt again').ok).toBe(true);
    run(3);
    expect(screens).toHaveLength(0);
    expect(sniper.report).toMatchObject({ state: MissionState.CALM, rating: null, painted: 0 });
  });

  it('fails once Målgubben reaches cover, and offers Try again then too', () => {
    let shot = false;
    const { sniper, run, screens } = setup({ seen: true, heard: () => shot });
    run(6);
    shot = true;
    run(0.1);
    shot = false;
    let steps = 0;
    while (sniper.report?.state !== MissionState.FAILED && steps++ < 60 * 120) sniper.step(1 / 60);
    expect(sniper.report?.state).toBe(MissionState.FAILED);
    run(3);
    expect(screens).toHaveLength(1);
    expect(screens[0]).toMatchObject({ title: 'Målgubben got away', start: 'Try again' });
  });

  it('brings Målgubben by car: driven up to the inn, parked, and out at the driver’s door to his first stop', () => {
    const { sniper, cars, people, npcOf } = setup({ hasArrived: false }),
      route = VARDSHUSET.arrival,
      [ex, ez] = route[route.length - 1]!,
      car = cars[0]!;
    expect(cars).toHaveLength(1);
    expect(people).toHaveLength(VARDSHUSET.party.length - 1); // everyone but him
    const fromStart = Math.hypot(car.x - route[0]![0], car.z - route[0]![1]);
    expect(fromStart).toBeLessThan(0.01);
    let steps = 0;
    while (people.length < VARDSHUSET.party.length && steps++ < 60 * 120) sniper.step(1 / 60);
    const tookS = steps / 60;
    expect(tookS).toBeGreaterThan(15); // time to follow him in the scope
    expect(tookS).toBeLessThan(35);
    expect(car.v).toBe(0);
    expect(car.engineOff).toBe(true);
    expect(Math.hypot(car.x - ex, car.z - ez)).toBeLessThan(2.5); // at the road's end, kept right of its line
    const him = npcOf(PartyRole.TARGET),
      // the car's left, facing along it: the driver's side
      side = (him.x - car.x) * -Math.cos(car.h) + (him.z - car.z) * -Math.sin(car.h);
    expect(side).toBeGreaterThan(0.8);
    // round the car's nose and on to his first stop, where he stands a while: never through the car
    const fx = Math.sin(car.h),
      fz = -Math.cos(car.h);
    for (let k = 0; k < 60 * 14; k++) {
      sniper.step(1 / 60);
      const dx = him.x - car.x,
        dz = him.z - car.z;
      expect(Math.abs(dx * fx + dz * fz) < 2.4 && Math.abs(-dx * fz + dz * fx) < 0.9).toBe(false);
    }
    const first = VARDSHUSET.party.find(p => p.role === PartyRole.TARGET)!.stops[0]!;
    expect(Math.hypot(him.x - first.x, him.z - first.z)).toBeLessThan(0.5);
    expect(sniper.report?.state).toBe(MissionState.CALM);
  });

  it('takes his car away on a retry and at the end, and brings a new one', () => {
    const { cars, commands } = setup(),
      first = cars[0];
    expect(commands.execute('prickskytt again').ok).toBe(true);
    expect(cars).toHaveLength(1);
    expect(cars[0]).not.toBe(first);
    expect(commands.execute('prickskytt off').ok).toBe(true);
    expect(cars).toHaveLength(0);
  });

  it('leaves a car you took to you: he gets out of it, and neither a retry nor the end takes it away', () => {
    const { sniper, cars, people, commands, run } = setup({ hasArrived: false }),
      car = cars[0]!;
    run(5);
    car.mode = CarMode.PLAYER; // you got in while it slowed through the bend
    const at = { x: car.x, z: car.z };
    sniper.step(1 / 60);
    expect(people).toHaveLength(VARDSHUSET.party.length); // he is out
    run(3);
    expect(Math.hypot(car.x - at.x, car.z - at.z)).toBeLessThan(0.01); // and the exercise drives it no more
    expect(commands.execute('prickskytt again').ok).toBe(true);
    expect(cars).toContain(car);
    expect(cars).toHaveLength(2); // his new one, too
    expect(commands.execute('prickskytt off').ok).toBe(true);
    expect(cars).toEqual([car]);
  });

  it('stops his car where it is once it is shot to a wreck, and he gets out', () => {
    const { sniper, cars, people, run } = setup({ hasArrived: false }),
      car = cars[0]!;
    run(5);
    car.dmg = 1e9;
    sniper.step(1 / 60);
    expect(people).toHaveLength(VARDSHUSET.party.length);
    expect(car.v).toBe(0);
  });

  it('loses him when the alarm went while he drove, whether he drove off or ran', () => {
    let shot = false;
    const { sniper, run } = setup({ seen: true, heard: () => shot, hasArrived: false });
    run(6);
    shot = true;
    run(0.1);
    shot = false;
    let steps = 0;
    while (sniper.report?.state !== MissionState.FAILED && steps++ < 60 * 120) sniper.step(1 / 60);
    expect(sniper.report?.state).toBe(MissionState.FAILED);
  });

  it('takes one alarm when two watchers see the painted in the same step: out on the road, he stays in and drives off', () => {
    const { sniper, byRole, cars, people, run } = setup({ seen: true, hasArrived: false }),
      car = cars[0]!,
      [sx, sz] = VARDSHUSET.arrival[0]!;
    run(5);
    damageFighter(byRole(PartyRole.GUARD)[1]!, 75);
    damageFighter(byRole(PartyRole.GUEST)[1]!, 75);
    let steps = 0;
    while (sniper.report?.state === MissionState.CALM && steps++ < 60 * 10) sniper.step(1 / 60);
    expect(sniper.report?.state).toBe(MissionState.ALARM);
    const outM = Math.hypot(car.x - sx, car.z - sz);
    run(3);
    expect(people).toHaveLength(VARDSHUSET.party.length - 1); // still in his car
    expect(Math.hypot(car.x - sx, car.z - sz)).toBeLessThan(outM); // back the way he came
  });

  it('turns him round when your shot meets his car out on the road: he drives off the way he came, and got away', () => {
    const { sniper, cars, people, run, screens } = setup({ hasArrived: false }),
      car = cars[0]!,
      [sx, sz] = VARDSHUSET.arrival[0]!;
    run(5);
    const outM = Math.hypot(car.x - sx, car.z - sz);
    sniper.carShot(car);
    expect(sniper.report?.state).toBe(MissionState.ALARM);
    run(3);
    expect(Math.hypot(car.x - sx, car.z - sz)).toBeLessThan(outM); // back the way he came
    let steps = 0;
    while (sniper.report?.state !== MissionState.FAILED && steps++ < 60 * 60) sniper.step(1 / 60);
    expect(sniper.report?.state).toBe(MissionState.FAILED);
    expect(Math.hypot(car.x - sx, car.z - sz)).toBeLessThan(4); // at his way in's start, kept right of it
    expect(people).toHaveLength(VARDSHUSET.party.length - 1); // he never got out
    sniper.carShot(car);
    run(1);
    expect(people).toHaveLength(VARDSHUSET.party.length - 1); // his car gone with him: no one left in it to get out
    run(3);
    expect(screens[0]).toMatchObject({ title: 'Målgubben got away', start: 'Try again' });
  });

  it('has him stop and run for it at once when your shot meets his car near the inn, round it, not through', () => {
    const { sniper, cars, people, npcOf, run } = setup({ hasArrived: false }),
      car = cars[0]!,
      [ex, ez] = VARDSHUSET.arrival[VARDSHUSET.arrival.length - 1]!;
    let steps = 0;
    while (Math.hypot(car.x - ex, car.z - ez) > 20 && steps++ < 60 * 60) sniper.step(1 / 60);
    sniper.carShot(car);
    expect(people).toHaveLength(VARDSHUSET.party.length); // out at once
    expect(car.v).toBe(0);
    const him = npcOf(PartyRole.TARGET),
      at = { x: him.x, z: him.z },
      fx = Math.sin(car.h),
      fz = -Math.cos(car.h);
    run(0.5);
    expect(Math.hypot(him.x - at.x, him.z - at.z)).toBeGreaterThan(1); // no stare: off at a run
    for (let k = 0; k < 60 * 6; k++) {
      sniper.step(1 / 60);
      const dx = him.x - car.x,
        dz = him.z - car.z;
      expect(Math.abs(dx * fx + dz * fz) < 2.4 && Math.abs(-dx * fz + dz * fx) < 0.9).toBe(false);
    }
  });

  it('takes no alarm from his car shot once he is out of it', () => {
    const { sniper, cars } = setup();
    sniper.carShot(cars[0]!);
    expect(sniper.report?.state).toBe(MissionState.CALM);
  });
});
