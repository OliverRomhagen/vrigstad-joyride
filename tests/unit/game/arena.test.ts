import { describe, expect, it } from 'vitest';
import { ARENA, Arena } from '#game/arena';
import { type Car, CarMode } from '#game/cars';
import { Commands } from '#game/commands';
import type { Npc } from '#game/pedestrians';
import { damageFighter, FIGHTER } from '#game/sim/fighter';
import { isDown, newKnockdown } from '#game/sim/knockdown';
import { OBSTACLE_SIZE } from '#game/sim/obstacles';
import type { GunShot } from '#game/sim/toy-guns';

// an arena on a village of stand-ins: two cars in traffic and one parked, a crowd that holds what it is given, and a log of
// what the arena asked of the rest of the game
function setup({ stars = 0, inRoom = false } = {}) {
  const commands = new Commands(),
    cars: Car[] = [CarMode.AI, CarMode.PARKED, CarMode.AI].map(mode => ({ mode }) as Car),
    people: Npc[] = [],
    player = { x: 0, z: 0, h: 0, y: 0 },
    health = { hp: 100 },
    knockdown = newKnockdown(),
    shots: { shot: GunShot; hurtHp: number }[] = [],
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
    health,
    drawHealth: () => {},
    knockdown,
    fireAtYou: (shot, _seed, hurtHp) => shots.push({ shot: { ...shot }, hurtHp }),
    physics: {
      addBlock: b => {
        const handle = blocks.size + 100;
        blocks.set(handle, b);
        return handle;
      },
      removeBlock: h => blocks.delete(h),
    },
    game: { started: true, titleCardT: 0, inCar: false },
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
  return { arena, commands, cars, people, player, wanted, log, blocks, health, knockdown, shots };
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

  it('has a Halmgubbe with an accuracy shoot back at you once he has seen you a moment, and one without none', () => {
    const { arena, commands, shots } = setup();
    commands.execute('arena'); // you 8 m north of the middle
    commands.execute('spawn halmgubbe 0 100 1');
    commands.execute('spawn halmgubbe'); // no accuracy: a target only
    for (let i = 0; i < 60 * 3; i++) arena.step(1 / 60);
    expect(shots).toHaveLength(0); // holding fire while you find your feet
    for (let i = 0; i < 60 * 3; i++) arena.step(1 / 60);
    expect(shots.length).toBeGreaterThanOrEqual(2);
    const { shot, hurtHp } = shots[0];
    expect(hurtHp).toBe(20); // a heart
    expect(shot.vz).toBeLessThan(0); // north, at you
    expect(Math.hypot(shot.vx, shot.vy, shot.vz)).toBeCloseTo(40, 5);
    expect(Math.hypot(shot.x - (ARENA.x - 2), shot.z - ARENA.z)).toBeGreaterThan(0.5); // out of his own body
  });

  it('holds his fire with a wall between you, and lets a squad fire one shot each 0.8 s', () => {
    const hidden = setup();
    hidden.commands.execute('arena');
    hidden.commands.execute('spawn wall 0 -4 0'); // across, between you and him
    hidden.commands.execute('spawn halmgubbe 0 100 1');
    for (let i = 0; i < 60 * 4; i++) hidden.arena.step(1 / 60);
    expect(hidden.shots).toHaveLength(0);
    const squad = setup();
    squad.commands.execute('arena');
    for (let i = 0; i < 6; i++) squad.commands.execute('spawn halmgubbe 0 100 1');
    for (let i = 0; i < 60 * (3 + 1.6 * 5); i++) squad.arena.step(1 / 60);
    expect(squad.shots.length).toBeLessThanOrEqual(10 + 1); // one each 0.8 s
    expect(squad.shots.length).toBeGreaterThanOrEqual(8);
  });

  it('puts you down where you stand when your health is gone, and up whole again, and leaves Däckad! to the village', () => {
    const { arena, commands, health, knockdown, shots } = setup();
    expect(arena.downYou()).toBe(false); // no arena: the village's knockout
    commands.execute('arena');
    commands.execute('spawn halmgubbe 0 100 1');
    health.hp = 0;
    expect(arena.downYou()).toBe(true);
    expect(arena.downYou()).toBe(true); // asked every step while it lasts
    for (let i = 0; i < 60 * 3; i++) arena.step(1 / 60);
    expect(isDown(knockdown)).toBe(true); // lying, past the knockdown's own short lie
    expect(health.hp).toBe(0);
    const firedDown = shots.length;
    for (let i = 0; i < 60 * 0.9; i++) arena.step(1 / 60);
    expect(shots.length).toBe(firedDown); // nobody shoots you lying
    for (let i = 0; i < 60 * 0.3; i++) arena.step(1 / 60);
    expect(health.hp).toBe(100);
    for (let i = 0; i < 60 * 1.8; i++) arena.step(1 / 60);
    expect(shots.length).toBe(firedDown); // nor while you get up off the ground
  });

  it('runs a challenge round: cleared grounds, those downed stay down, won when all are', () => {
    const { arena, commands, people } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe');
    commands.execute('spawn bale');
    commands.execute('arena challenge');
    expect(people).toHaveLength(0);
    expect(arena.obstacles.items).toHaveLength(0);
    expect(arena.challenge).toBe('running');
    commands.execute('spawn halmgubbe');
    commands.execute('spawn halmgubbe');
    damageFighter(people[0].fighter!, 100);
    for (let i = 0; i < 60 * 6; i++) arena.step(1 / 60);
    expect(people[0].fighter!.outS).toBe(Infinity); // still down, long past the 4 s he would get up in
    expect(arena.challenge).toBe('running');
    damageFighter(people[1].fighter!, 100);
    arena.step(1 / 60);
    expect(arena.challenge).toBe('won');
  });

  it('loses the round when they down you, and keeps lost hearts lost while it runs', () => {
    const { arena, commands, health } = setup();
    commands.execute('arena challenge');
    commands.execute('spawn halmgubbe');
    health.hp = 65; // three hearts and a bit
    arena.step(1 / 60);
    health.hp = 90; // healing on its own
    arena.step(1 / 60);
    expect(health.hp).toBe(80); // back to the top of the heart it was on, not past it
    health.hp = 0;
    arena.downYou();
    expect(arena.challenge).toBe('lost');
    commands.execute('arena off');
    expect(arena.challenge).toBe(null);
  });

  it('ends a finished round with a plain arena, so its Halmgubbar shoot again', () => {
    const { arena, commands, health, knockdown, shots } = setup();
    commands.execute('arena challenge');
    health.hp = 0;
    arena.downYou();
    for (let i = 0; i < 60 * 5; i++) arena.step(1 / 60); // up again
    knockdown.t = Infinity; // on your feet: the game's loop runs the knockdown's clock, which this setup leaves out
    commands.execute('arena');
    expect(arena.challenge).toBe(null);
    commands.execute('spawn halmgubbe 0 100 1');
    for (let i = 0; i < 60 * 5; i++) arena.step(1 / 60);
    expect(shots.length).toBeGreaterThan(0);
  });

  it('fires only facing you', () => {
    const { arena, commands, shots, player } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe 0 100 1');
    for (let i = 0; i < 60 * 2.9; i++) arena.step(1 / 60);
    player.x = ARENA.x - 2; // straight behind him, just as fire opens: he has to turn round first
    player.z = ARENA.z + 6;
    for (let i = 0; i < 6; i++) arena.step(1 / 60);
    expect(shots).toHaveLength(0);
  });

  it('has accuracy set his aim and aggression how often he fires, apart', () => {
    const fired = (line: string) => {
      const { arena, commands, shots } = setup();
      commands.execute('arena');
      commands.execute(line);
      for (let i = 0; i < 60 * 20; i++) arena.step(1 / 60);
      const miss = shots.map(({ shot }) => Math.abs(Math.atan2(shot.vx, -shot.vz))); // you stand straight north of him
      return { n: shots.length, miss: miss.reduce((a, b) => a + b, 0) / miss.length };
    };
    const sharp = fired('spawn halmgubbe 0 100 1 0'),
      wild = fired('spawn halmgubbe 0 100 0 1');
    expect(wild.n).toBeGreaterThan(sharp.n * 1.8); // quicker to fire
    expect(sharp.miss).toBeLessThan(wild.miss / 2); // truer
  });

  it('aims a moment before each shot, standing, with the warning up, and a hit then spoils it', () => {
    const { arena, commands, shots, people } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe 1 100 1');
    const f = people[0].fighter!;
    let steps = 0;
    while (f.aimS === 0 && steps++ < 60 * 6) arena.step(1 / 60);
    expect(f.aimS).toBeGreaterThan(0);
    expect(shots).toHaveLength(0); // the warning comes first
    const x = people[0].x;
    for (let i = 0; i < 6; i++) arena.step(1 / 60);
    expect(people[0].x).toBe(x); // planted while he aims
    for (let i = 0; i < 60 * 0.3; i++) arena.step(1 / 60);
    expect(shots).toHaveLength(1);
    while (f.aimS === 0 && steps++ < 60 * 12) arena.step(1 / 60);
    damageFighter(f, 1); // hit while aiming
    for (let i = 0; i < 60 * 0.5; i++) arena.step(1 / 60);
    expect(shots).toHaveLength(1); // no second shot from that aim
  });

  it('plays a finished round again on the same course with the same squad, and offers E for it only once it is over', () => {
    const { arena, commands, health, people } = setup();
    expect(commands.execute('arena again')).toMatchObject({ code: 'no-round' });
    commands.execute('arena challenge');
    commands.execute('spawn wall 0 -5 0');
    commands.execute('spawn halmgubbe 0.5 150 0.4');
    commands.execute('spawn halmgubbe');
    expect(arena.canPlayAgain).toBe(false);
    damageFighter(people[0].fighter!, 150);
    arena.step(1 / 60);
    expect(arena.botsUp).toBe(1);
    health.hp = 0;
    arena.downYou();
    expect(arena.canPlayAgain).toBe(true);
    commands.execute('arena again');
    expect(arena.challenge).toBe('running');
    expect(arena.roundTime).toBe(0);
    expect(health.hp).toBe(100);
    expect(arena.obstacles.items).toHaveLength(1);
    expect(people).toHaveLength(2);
    expect(people[0].fighter).toMatchObject({ hp: 150, hpMax: 150, staysDown: true });
    expect(arena.botsUp).toBe(2);
    health.hp = 0;
    arena.downYou(); // lost again
    commands.execute('spawn halmgubbe'); // after the round: not part of its course
    commands.execute('arena again'); // and again, without the course growing
    expect(people).toHaveLength(2);
    expect(arena.obstacles.items).toHaveLength(1);
  });

  it('loses sight of you crouched behind a bale, and sees you standing up again', () => {
    const { arena, commands, shots, player } = setup();
    commands.execute('arena'); // you 8 m north of the middle, facing him
    commands.execute('spawn bale 0 -6.8 0'); // 1.2 m before you, across the line
    commands.execute('spawn halmgubbe 0 100 1');
    const crouched = player as { crouched?: boolean };
    crouched.crouched = true;
    for (let i = 0; i < 60 * 6; i++) arena.step(1 / 60);
    expect(shots).toHaveLength(0);
    crouched.crouched = false;
    for (let i = 0; i < 60 * 2; i++) arena.step(1 / 60);
    expect(shots.length).toBeGreaterThan(0);
  });
});
