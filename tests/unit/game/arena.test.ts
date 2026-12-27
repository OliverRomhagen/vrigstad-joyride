import { describe, expect, it } from 'vitest';
import { ARENA, Arena } from '#game/arena';
import { type Car, CarMode } from '#game/cars';
import { Commands } from '#game/commands';
import type { Npc } from '#game/pedestrians';
import { damageFighter, FIGHTER } from '#game/sim/fighter';
import { OBSTACLE_SIZE } from '#game/sim/obstacles';

// an arena on a village of stand-ins: two cars in traffic and one parked, a crowd that holds what it is given, and a log of
// what the arena asked of the rest of the game
function setup({ stars = 0, inRoom = false } = {}) {
  const commands = new Commands(),
    cars: Car[] = [CarMode.AI, CarMode.PARKED, CarMode.AI].map(mode => ({ mode }) as Car),
    people: Npc[] = [],
    player = { x: 0, z: 0, h: 0 },
    blocks = new Map<number, object>(),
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
    groundAt: () => 0,
    physics: {
      addBlock: b => {
        const handle = blocks.size + 100;
        blocks.set(handle, b);
        return handle;
      },
      removeBlock: h => blocks.delete(h),
    },
    game: { started: true, titleCardT: 0 },
    cars,
    removeCar: c => cars.splice(cars.indexOf(c), 1),
    spawnTraffic: () => cars.push({ mode: CarMode.AI } as Car),
    wanted,
    standAt: (x, z, h) => {
      player.x = x;
      player.z = z;
      player.h = h;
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
  return { arena, commands, cars, people, player, wanted, log, blocks };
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

  it('spawns obstacles ahead of you or where a macro says, with a box each in the physics world, gone with arena off', () => {
    const { arena, commands, player, blocks } = setup();
    expect(commands.execute('spawn bale')).toMatchObject({ ok: false }); // not in the arena yet
    commands.execute('arena'); // facing south, 8 m north of the middle
    expect(commands.execute('spawn bale')).toMatchObject({ ok: true });
    const [bale] = arena.obstacles.items;
    expect(bale.x).toBeCloseTo(player.x, 5);
    expect(bale.z).toBeCloseTo(player.z + 4, 5); // 4 m ahead
    expect(commands.execute('spawn wall -6 4 90')).toMatchObject({ ok: true });
    expect(arena.obstacles.items[1]).toMatchObject({ kind: 'wall', x: ARENA.x - 6, z: ARENA.z + 4 });
    expect(arena.obstacles.items[1].yaw).toBeCloseTo(Math.PI / 2, 5);
    expect(blocks.size).toBe(2);
    expect([...blocks.values()][0]).toMatchObject({ hy: OBSTACLE_SIZE.bale.topM / 2 });
    expect(commands.execute('spawn wall 3')).toMatchObject({ ok: false, code: 'half-a-place' });
    expect(commands.execute('spawn wall 0 -42')).toMatchObject({ ok: false }); // off the grounds
    commands.execute('arena off');
    expect(arena.obstacles.items).toHaveLength(0);
    expect(blocks.size).toBe(0);
  });

  it('pushes a body out of an obstacle as out of a wall', () => {
    const { arena, commands } = setup();
    commands.execute('arena');
    commands.execute('spawn wall 0 0 0'); // 3 m along x, 0.12 m thick
    const o = { x: ARENA.x + 1, z: ARENA.z + 0.05 };
    expect(arena.obstacles.collide(o, 0.35)).toBe(true);
    expect(o.z).toBeCloseTo(ARENA.z + 0.06 + 0.35, 5);
    expect(o.x).toBeCloseTo(ARENA.x + 1, 5);
    expect(arena.obstacles.collide({ x: ARENA.x + 1, z: ARENA.z + 2 }, 0.35)).toBe(false);
  });

  it('moves a spot off an obstacle, and walks him round a wall back to it', () => {
    const { arena, commands, people } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe');
    commands.execute('spawn wall 0 0 0'); // right where he stands
    arena.step(1 / 60);
    const n = people[0];
    // pushed out by the crowd (not in this test), his spot is off the wall now: he walks there
    for (let i = 0; i < 60 * 5; i++) arena.step(1 / 60);
    expect(arena.obstacles.collide({ x: n.x, z: n.z }, 0.34)).toBe(false);
    const spot = { x: n.x, z: n.z };
    // knocked to the far side of the wall: back round its end, never through it
    n.x = spot.x;
    n.z = spot.z > ARENA.z ? ARENA.z - 1 : ARENA.z + 1;
    for (let i = 0; i < 60 * 10; i++) {
      arena.step(1 / 60);
      expect(Math.abs(n.z - ARENA.z) > 0.06 || Math.abs(n.x - ARENA.x) > 1.5).toBe(true);
    }
    expect(Math.hypot(n.x - spot.x, n.z - spot.z)).toBeLessThan(0.1);
  });

  it('stops a strafing lane short of an obstacle beside him', () => {
    const { arena, commands, people } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe 1');
    commands.execute('spawn wall 1.2 0 90'); // a wall across his lane, 1.2 m east of him
    let east = -Infinity;
    for (let i = 0; i < 60 * 8; i++) {
      arena.step(1 / 60);
      east = Math.max(east, people[0].x);
    }
    expect(east).toBeLessThan(ARENA.x + 1.2 - 0.06 - 0.3);
    expect(east).toBeGreaterThan(ARENA.x + 0.2); // still strafes the free part
  });

  it('walks a strafer pushed past his lane end back onto it, and turns back from you in his way', () => {
    const { arena, commands, people } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe 1');
    arena.step(1 / 60);
    const n = people[0];
    n.x = ARENA.x + 1.6 + 0.3; // past the end of his lane by less than he would walk back from
    let wasBack = false;
    for (let i = 0; i < 60 * 3; i++) {
      arena.step(1 / 60);
      if (n.x < ARENA.x + 1.6) wasBack = true;
    }
    expect(wasBack).toBe(true);
  });

  it('waits on you standing on his spot, and walks back to it once you step off', () => {
    const { arena, commands, people, player } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe');
    const n = people[0];
    player.x = ARENA.x;
    player.z = ARENA.z;
    n.x = ARENA.x + 0.75; // as the crowd pushes him off you
    for (let i = 0; i < 60 * 3; i++) arena.step(1 / 60);
    expect(n.x).toBe(ARENA.x + 0.75);
    player.z = ARENA.z - 8;
    for (let i = 0; i < 60 * 3; i++) arena.step(1 / 60);
    expect(Math.hypot(n.x - ARENA.x, n.z - ARENA.z)).toBeLessThan(0.1);
  });
});
