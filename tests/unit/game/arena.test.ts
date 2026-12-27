import { describe, expect, it } from 'vitest';
import { ARENA, Arena } from '#game/arena';
import { type Car, CarMode } from '#game/cars';
import { Commands } from '#game/commands';
import type { Npc } from '#game/pedestrians';
import { damageFighter, FIGHTER } from '#game/sim/fighter';

// an arena on a village of stand-ins: two cars in traffic and one parked, a crowd that holds what it is given, and a log of
// what the arena asked of the rest of the game
function setup({ stars = 0, inRoom = false } = {}) {
  const commands = new Commands(),
    cars: Car[] = [CarMode.AI, CarMode.PARKED, CarMode.AI].map(mode => ({ mode }) as Car),
    people: Npc[] = [],
    player = { x: 0, z: 0 },
    wanted = { stars, clear: () => (wanted.stars = 0) },
    log: string[] = [];
  const arena = new Arena({
    commands,
    crowd: {
      addFighter: (x, z, h, look, fighter) => {
        const n = { x, z, h, look, fighter, phase: 0 } as Npc;
        people.push(n);
        return n;
      },
      removeFighter: n => people.splice(people.indexOf(n), 1),
    },
    player,
    game: { started: true, titleCardT: 0 },
    cars,
    removeCar: c => cars.splice(cars.indexOf(c), 1),
    spawnTraffic: () => cars.push({ mode: CarMode.AI } as Car),
    wanted,
    standAt: (x, z) => {
      player.x = x;
      player.z = z;
    },
    weapons: {
      borrow: w => {
        log.push(`borrow ${w}`);
        return true;
      },
      putBack: () => log.push('put back'),
    },
    toast: () => {},
    inRoom,
    ended: () => log.push('ended'),
  });
  return { arena, commands, cars, people, player, wanted, log };
}

const traffic = (cars: Car[]) => cars.filter(c => c.mode === CarMode.AI).length;

describe('arena', () => {
  it('takes the traffic out, puts you on its grounds and lends the pickadoll, for spawn to fill', () => {
    const { arena, commands, cars, people, player, log } = setup();
    expect(commands.execute('spawn halmgubbe')).toMatchObject({ ok: false }); // not in the arena yet
    expect(commands.execute('arena')).toMatchObject({ ok: true });
    expect(arena.on).toBe(true);
    expect(people).toHaveLength(0);
    expect(commands.execute('spawn halmgubbe')).toMatchObject({ ok: true });
    expect(traffic(cars)).toBe(0);
    expect(cars).toHaveLength(1); // the parked car stays
    expect(people).toHaveLength(1);
    expect(arena.fighter).toMatchObject({ hp: FIGHTER.DUMMY_HP, outS: 0 });
    expect(Math.hypot(player.x - ARENA.x, player.z - ARENA.z)).toBeGreaterThan(5);
    expect(log).toEqual(['borrow pickadoll']);
  });

  it('brings the village back with arena off: the traffic it took, the pickadoll back, and its gateway told', () => {
    const { arena, commands, cars, people, log } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe');
    expect(commands.execute('arena off')).toMatchObject({ ok: true });
    expect(arena.on).toBe(false);
    expect(traffic(cars)).toBe(2);
    expect(people).toHaveLength(0);
    expect(log).toEqual(['borrow pickadoll', 'put back', 'ended']);
    expect(commands.execute('arena off')).toMatchObject({ ok: false });
  });

  it('a second arena only puts you in front of him again: one Halmgubben, one loan', () => {
    const { commands, people, log } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe');
    commands.execute('arena');
    expect(people).toHaveLength(1);
    expect(log).toEqual(['borrow pickadoll']);
  });

  it('ends once you walk off its grounds', () => {
    const { arena, commands, player } = setup();
    commands.execute('arena');
    arena.step(1 / 60);
    expect(arena.on).toBe(true);
    player.z = ARENA.z - 60;
    arena.step(1 / 60);
    expect(arena.on).toBe(false);
  });

  it('refuses with the police after you, and in a room', () => {
    expect(setup({ stars: 2 }).commands.execute('arena')).toMatchObject({ ok: false });
    expect(setup({ inRoom: true }).commands.execute('arena')).toMatchObject({ ok: false });
  });

  it('keeps the police off while it is on', () => {
    const { arena, commands, wanted } = setup();
    commands.execute('arena');
    wanted.stars = 1;
    arena.step(1 / 60);
    expect(wanted.stars).toBe(0);
  });

  it('walks Halmgubben back to his spot once he is up, and turns him to face you there', () => {
    const { arena, commands, people } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe');
    const n = people[0];
    n.x += 3; // knocked off his spot
    for (let i = 0; i < 60 * 5; i++) arena.step(1 / 60);
    expect(Math.hypot(n.x - ARENA.x, n.z - ARENA.z)).toBeLessThan(0.1);
    expect(Math.abs(n.h)).toBeLessThan(0.2); // you stand north of him: heading 0 faces you
  });

  it('stays down while utslagen: no walking back until he is up', () => {
    const { arena, commands, people } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe');
    const n = people[0];
    damageFighter(n.fighter!, FIGHTER.DUMMY_HP);
    n.x += 3;
    for (let i = 0; i < 60; i++) arena.step(1 / 60);
    expect(n.x).toBe(ARENA.x + 3);
  });

  it('spawns each with his own health, side by side in rows, and holds eight at most', () => {
    const { arena, commands, people } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe 0 250');
    commands.execute('spawn halmgubbe');
    expect(people[0].fighter).toMatchObject({ hp: 250, hpMax: 250 });
    expect(people[1].fighter).toMatchObject({ hp: FIGHTER.DUMMY_HP });
    for (let i = 0; i < 60 * 5; i++) arena.step(1 / 60);
    expect(people[1].x - people[0].x).toBeCloseTo(4, 1); // the first walked aside for the second
    expect(people[0].x + people[1].x).toBeCloseTo(2 * ARENA.x, 1);
    for (let i = 2; i < 8; i++) commands.execute('spawn halmgubbe');
    expect(arena.botCount).toBe(8);
    expect(commands.execute('spawn halmgubbe')).toMatchObject({ ok: false, code: 'full' });
    expect(commands.execute('spawn halmgubbe 2')).toMatchObject({ ok: false }); // mobility is 0 to 1
  });

  it('strafes a mobile one both ways across his lane, and leaves one of mobility 0 standing', () => {
    const { arena, commands, people } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe 1');
    commands.execute('spawn halmgubbe 0');
    const [quick, still] = people,
      startStill = still.x;
    for (let i = 0; i < 60 * 2; i++) arena.step(1 / 60); // over to his spot, moved aside for the second
    const home = still.x - 4;
    let east = 0,
      west = 0;
    for (let i = 0; i < 60 * 6; i++) {
      const was = quick.x;
      arena.step(1 / 60);
      if (quick.x > was) east++;
      if (quick.x < was) west++;
      expect(Math.abs(quick.x - home)).toBeLessThan(1.7);
    }
    expect(east).toBeGreaterThan(30);
    expect(west).toBeGreaterThan(30);
    expect(still.x).toBe(startStill);
  });
});
