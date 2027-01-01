import { describe, expect, it } from 'vitest';
import { ARENA_RACK, ARENA_TUNE, Arena, ROOM_RACK, registerArenaTunables, SectionState } from '#game/arena';
import { type Car, CarMode } from '#game/cars';
import { Commands } from '#game/commands';
import type { Npc } from '#game/pedestrians';
import {
  ARENA,
  ARENA_STAGES,
  type ArenaStage,
  BotRole,
  onTrainingFloor,
  TRAINING_ROOM,
  trainingFloorAt,
} from '#game/sim/arena-stages';
import { damageFighter, FIGHTER, isUtslagen } from '#game/sim/fighter';
import { spotBeside, trainingSite } from '#game/sim/gateways';
import { isDown, newKnockdown } from '#game/sim/knockdown';
import { MELEE_MOVES, MeleeMove } from '#game/sim/melee';
import { type ModeSetup, type SetupValues, setupLine, splitFields } from '#game/sim/mode-setup';
import { OBSTACLE_SIZE } from '#game/sim/obstacles';
import { WEAPONS, type Weapon } from '#game/sim/shots';
import { SHOVEL } from '#game/sim/shovel';
import type { GunShot } from '#game/sim/toy-guns';
import { Tunables } from '#game/sim/tunables';

// an arena on a village of stand-ins: two cars in traffic and one parked, a crowd that holds what it is given, and a log of
// what the arena asked of the rest of the game
// `built`: weapons the player rebuilt at the gun bench, which the loan hands out as built; `lendsShovel`: false for a rack
// without the shovel
function setup({
  stars = 0,
  inRoom = false,
  lendsShovel = true,
  screenBusy = false,
  built = {} as Record<string, Weapon>,
  bodySizeK = 1,
  sniperOn = false,
} = {}) {
  const commands = new Commands(),
    cars: Car[] = [CarMode.AI, CarMode.PARKED, CarMode.AI].map(mode => ({ mode }) as Car),
    people: Npc[] = [],
    player = { x: 0, z: 0, h: 0, y: 0 },
    health = { hp: 100 },
    knockdown = newKnockdown(),
    shots: { shot: GunShot; hurtHp: number }[] = [],
    aims: { x: number; y: number; z: number }[] = [],
    blocks = new Map<number, object>(),
    wanted = { stars, clear: () => (wanted.stars = 0) },
    log: string[] = [],
    lent = new Set<string>(),
    opened: { setup: ModeSetup; values: SetupValues }[] = [],
    panel = { isOpen: false }, // the console or another window, open over the game
    game = { started: true, titleCardT: 0, inCar: false },
    walkBounds: number[] = [], // empty: the world's own edge
    drops = { cleared: 0 }, // how often the arena took away what lies on the ground (Drops.clear)
    toasts: string[] = [],
    laidDown: { n: Npc; dx: number; dz: number }[] = [];
  let nextBlock = 100; // a handle never given twice, as the physics world's
  const arena = new Arena({
    clearDrops: () => drops.cleared++,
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
    bodySizeK,
    groundAt: () => 0,
    health,
    drawHealth: () => {},
    knockdown,
    fireAtYou: (shot, _seed, hurtHp) => shots.push({ shot: { ...shot }, hurtHp }),
    aimed: at => aims.push({ ...at }),
    physics: {
      addBlock: b => {
        const handle = nextBlock++;
        blocks.set(handle, b);
        return handle;
      },
      removeBlock: h => blocks.delete(h),
    },
    game,
    cars,
    removeCar: c => cars.splice(cars.indexOf(c), 1),
    spawnTraffic: () => cars.push({ mode: CarMode.AI } as Car),
    wanted,
    standAt: (x, z, h) => {
      player.x = x;
      player.z = z;
      player.h = h;
    },
    setWalkBounds: b => {
      walkBounds.length = 0;
      if (b) walkBounds.push(...b);
    },
    weapons: {
      lendKit: kit => {
        log.push(`lend ${kit.join(' ')}`);
        lent.clear();
        for (const item of kit) lent.add(item);
      },
      returnKit: () => {
        log.push('put back');
        lent.clear();
      },
      canLend: item => item !== 'shovel' || lendsShovel,
      rowOf: item => built[item] ?? WEAPONS.find(w => w.id === item),
      has: item => lent.has(item),
      lent: item => lent.has(item),
    },
    toast: msg => toasts.push(msg),
    layDown: (n, dx, dz) => laidDown.push({ n, dx, dz }),
    inRoom,
    sniperOn,
    ended: wasAsked => log.push(wasAsked ? 'ended, asked' : 'ended'),
    openSetup: (setup, values) => !screenBusy && opened.push({ setup, values }) > 0,
    anyPanelOpen: () => panel.isOpen,
  });
  return {
    arena,
    panel,
    commands,
    cars,
    people,
    player,
    wanted,
    log,
    blocks,
    health,
    knockdown,
    shots,
    aims,
    lent,
    opened,
    game,
    drops,
    walkBounds,
    toasts,
    laidDown,
  };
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
    expect(log).toEqual(['lend pickadoll']);
  });

  it('brings the village back with arena off: the traffic it took, the pickadoll back, and its gateway told', () => {
    const { arena, commands, cars, people, log } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe');
    expect(commands.execute('arena off')).toMatchObject({ ok: true });
    expect(arena.on).toBe(false);
    expect(traffic(cars)).toBe(2);
    expect(people).toHaveLength(0);
    expect(log).toEqual(['lend pickadoll', 'put back', 'ended, asked']); // so the gateway sees you out beside it
    expect(commands.execute('arena off')).toMatchObject({ ok: false });
  });

  it('gives you back the health you came in with: no free heal, and no fight’s hurt, follows you out', () => {
    const { arena, commands, health } = setup();
    health.hp = 10;
    commands.execute('arena');
    commands.execute('arena play open squad free pickadoll');
    expect(health.hp).toBe(100); // a stage lays you whole for its fights
    health.hp = 40; // and they hurt you
    commands.execute('arena off');
    expect(arena.on).toBe(false);
    expect(health.hp).toBe(10);
  });

  it('leaves the village’s full heal after Däckad! took you off the grounds', () => {
    const { arena, commands, health, player, game } = setup();
    health.hp = 10;
    commands.execute('arena');
    game.titleCardT = 2; // knocked out in a car: the village laid you at the health centre, whole
    health.hp = 100;
    player.x += 5000;
    arena.step(1 / 60);
    expect(arena.on).toBe(false);
    expect(health.hp).toBe(100);
  });

  it('a second arena only puts you in front of him again: one Halmgubben, one loan', () => {
    const { commands, people, log } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe');
    commands.execute('arena');
    expect(people).toHaveLength(1);
    expect(log).toEqual(['lend pickadoll']);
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
    // nor over the sniper exercise, whose village cars only it puts back
    expect(setup({ sniperOn: true }).commands.execute('arena')).toMatchObject({ ok: false, code: 'exercise-on' });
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
    expect(blocks.size).toBe(3); // the two, and the rack's
    expect([...blocks.values()][1]).toMatchObject({ hy: OBSTACLE_SIZE.bale.topM / 2 });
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
    expect(arena.challenge).toBe('ready'); // waiting at the rack
    commands.execute('spawn halmgubbe');
    commands.execute('spawn halmgubbe');
    damageFighter(people[0].fighter!, 100); // a hit sets it off
    arena.step(1 / 60);
    expect(arena.challenge).toBe('running');
    for (let i = 0; i < 60 * 6; i++) arena.step(1 / 60);
    expect(people[0].fighter!.outS).toBe(Infinity); // still down, long past the 4 s he would get up in
    expect(arena.challenge).toBe('running');
    damageFighter(people[1].fighter!, 100);
    arena.step(1 / 60);
    expect(arena.challenge).toBe('won');
  });

  it('lets those a round downed get up once you go back to the free arena, with arena or the setup screen', () => {
    for (const line of ['arena', 'arena setup']) {
      const { arena, commands, people } = setup();
      commands.execute('arena challenge');
      commands.execute('spawn halmgubbe');
      commands.execute('spawn halmgubbe');
      damageFighter(people[0]!.fighter!, 100);
      arena.step(1 / 60);
      expect(people[0]!.fighter!.outS).toBe(Infinity);
      commands.execute(line);
      expect(arena.challenge).toBe(null);
      // up as from any hit, and the one still up gets up again too once downed
      expect(people[0]!.fighter!.outS).toBe(FIGHTER.UTSLAGEN_S);
      damageFighter(people[1]!.fighter!, 100);
      expect(people[1]!.fighter!.outS).toBe(FIGHTER.UTSLAGEN_S);
      expect(commands.execute('arena again')).toMatchObject({ ok: true }); // the round's course is still there to play
      expect(arena.challenge).toBe('ready');
    }
  });

  it('loses the round when they down you, and keeps lost hearts lost while it runs', () => {
    const { arena, commands, health, player } = setup();
    commands.execute('arena challenge');
    commands.execute('spawn halmgubbe');
    player.z += 2; // a step forward sets it off
    arena.step(1 / 60);
    expect(arena.challenge).toBe('running');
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

  it('lets a bot be heard from where he stands as each aim starts, before the shot', () => {
    const { arena, commands, shots, aims, people } = setup();
    commands.execute('arena');
    commands.execute('spawn halmgubbe 1 100 1');
    const bot = people[0];
    let steps = 0;
    while (bot.fighter!.aimS === 0 && steps++ < 60 * 6) arena.step(1 / 60);
    expect(aims).toEqual([{ x: bot.x, y: expect.any(Number), z: bot.z }]);
    expect(aims[0].y).toBeGreaterThan(1); // at his gun, not his feet
    expect(shots).toHaveLength(0);
    for (let i = 0; i < 60 * 0.3; i++) arena.step(1 / 60);
    expect(aims).toHaveLength(1); // once an aim, not every step of it
  });

  it('plays a finished round again on the same course with the same squad, and offers E for it only once it is over', () => {
    const { arena, commands, health, people, player } = setup();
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
    expect(arena.challenge).toBe('ready');
    expect(arena.roundTime).toBe(0);
    expect(health.hp).toBe(100);
    expect(arena.obstacles.items).toHaveLength(1);
    expect(people).toHaveLength(2);
    expect(people[0].fighter).toMatchObject({ hp: 150, hpMax: 150, staysDown: true });
    expect(arena.botsUp).toBe(2);
    player.z += 2; // stepped forward
    arena.step(1 / 60);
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

  it('aims lower at a smaller body, at its own chest', () => {
    // the same seed, so the same spread: only where he aims differs
    const firstShot = (bodySizeK: number, crouched = false) => {
      const { arena, commands, shots, player } = setup({ bodySizeK });
      (player as { crouched?: boolean }).crouched = crouched;
      commands.execute('arena');
      commands.execute('spawn halmgubbe 0 100 1');
      for (let i = 0; i < 60 * 6 && !shots.length; i++) arena.step(1 / 60);
      const { shot } = shots[0];
      return { shot, flatM: Math.hypot(player.x - shot.x, player.z - shot.z) };
    };
    const slope = ({ vx, vy, vz }: { vx: number; vy: number; vz: number }) => vy / Math.hypot(vx, vz),
      lowerByM = (crouched: boolean) => {
        const grownUp = firstShot(1, crouched),
          small = firstShot(0.6, crouched);
        return (slope(grownUp.shot) - slope(small.shot)) * small.flatM;
      };
    // 1.2 m of chest against 0.72 m, over the distance to you; crouched, the 0.6 m drop shrinks with the body too
    expect(lowerByM(false)).toBeCloseTo(1.2 * 0.4, 1);
    expect(lowerByM(true)).toBeCloseTo((1.2 - 0.6) * 0.4, 1);
  });

  it('loses sight of a small body standing behind a bale, which a grown-up is seen over', () => {
    const { arena, commands, shots } = setup({ bodySizeK: 0.6 });
    commands.execute('arena');
    commands.execute('spawn bale 0 -6.8 0'); // 1.2 m before you, across the line
    commands.execute('spawn halmgubbe 0 100 1');
    for (let i = 0; i < 60 * 6; i++) arena.step(1 / 60);
    expect(shots).toHaveLength(0);
  });

  it('lays out a stage: its obstacles, its Halmgubbar at their places or in the rows, its arsenal, a challenge waiting at the rack', () => {
    const { arena, commands, people, player, log } = setup();
    expect(commands.execute('arena stage nowhere')).toMatchObject({ code: 'no-stage' });
    expect(commands.execute('arena stage challenge')).toMatchObject({ ok: true });
    expect(arena.obstacles.items).toHaveLength(ARENA_STAGES.challenge.obstacles.length);
    expect(people).toHaveLength(ARENA_STAGES.challenge.bots.length);
    expect(people[3].fighter).toMatchObject({ hpMax: 200, staysDown: true });
    expect(log.at(-1)).toBe(`lend ${ARENA_STAGES.challenge.arsenal.join(' ')}`);
    expect(arena.challenge).toBe('ready');
    expect(player.h).toBe(Math.PI); // facing them, the rack behind you
    for (let i = 0; i < 60 * 5; i++) arena.step(1 / 60);
    expect(arena.challenge).toBe('ready'); // waiting as long as you pick
    expect(arena.roundTime).toBe(0);
    player.z += 0.6; // a step forward, short of the wall right before the start
    arena.step(1 / 60);
    expect(arena.challenge).toBe('running');
  });

  it("leaves the shovel out of a stage's arsenal while it can't be lent", () => {
    const { commands, log } = setup({ lendsShovel: false });
    commands.execute('arena stage squad');
    expect(log.at(-1)).toBe('lend pickadoll granat');
  });

  it('spawns a Halmgubbe at a place of his own, the rest in the rows around him', () => {
    const { commands, people } = setup();
    commands.execute('arena');
    expect(commands.execute('spawn halmgubbe 0 100 0 0 pickadoll 5')).toMatchObject({ code: 'half-a-place' });
    expect(commands.execute('spawn halmgubbe 0 100 0 0 pickadoll 30 30')).toMatchObject({ code: 'off-grounds' });
    commands.execute('spawn halmgubbe 0 100 0 0 pickadoll -6 10');
    commands.execute('spawn halmgubbe');
    expect(people[0]).toMatchObject({ x: ARENA.x - 6, z: ARENA.z + 10 });
    expect(people[1]).toMatchObject({ x: ARENA.x, z: ARENA.z }); // alone in the rows: the first spot
  });

  it('copies the grounds as a stage, which lays out the same grounds again', () => {
    const { arena, commands, people } = setup();
    commands.execute('arena challenge');
    commands.execute('spawn wall -3 -5 90');
    commands.execute('spawn halmgubbe 0.5 150 0.4 0.6 kpisten 2 3');
    commands.execute('spawn halmgubbe');
    commands.execute('arena take granat');
    const copied = commands.execute('arena copy');
    expect(copied.ok).toBe(true);
    const stage = JSON.parse(copied.text) as ArenaStage;
    expect(stage).toEqual({
      challenge: true,
      arsenal: ['pickadoll', 'granat'],
      obstacles: [{ kind: 'wall', east: -3, south: -5, turn: 90 }],
      bots: [{ mobility: 0.5, health: 150, accuracy: 0.4, aggression: 0.6, weapon: 'kpisten', east: 2, south: 3 }, {}],
    });
    commands.execute('arena off');
    commands.execute('arena');
    expect(people).toHaveLength(0);
    (ARENA_STAGES as Record<string, ArenaStage>).copied = stage; // as if pasted into the stages
    try {
      commands.execute('arena stage copied');
      expect(arena.obstacles.items).toHaveLength(1);
      expect(people).toHaveLength(2);
      expect(people[0]).toMatchObject({ x: ARENA.x + 2, z: ARENA.z + 3 });
      expect(JSON.parse(commands.execute('arena copy').text)).toEqual(stage);
    } finally {
      delete (ARENA_STAGES as Record<string, ArenaStage>).copied;
    }
  });

  it('lends from the rack and takes back what it lent, offering E there only before a round runs', () => {
    const { arena, commands, player, lent } = setup();
    expect(commands.execute('arena take granat')).toMatchObject({ code: 'not-on' });
    commands.execute('arena challenge');
    commands.execute('spawn halmgubbe');
    const granat = ARENA_RACK.find(p => p.item === 'granat')!;
    player.x = granat.x;
    player.z = granat.z + 0.8;
    expect(arena.rackPlaceNear(player.x, player.z)).toEqual({ item: 'granat', isLent: false });
    expect(commands.execute('arena take granat')).toMatchObject({ ok: true });
    expect([...lent]).toEqual(['pickadoll', 'granat']);
    expect(arena.rackPlaceNear(player.x, player.z)).toEqual({ item: 'granat', isLent: true });
    expect(commands.execute('arena put pickadoll')).toMatchObject({ ok: true });
    expect([...lent]).toEqual(['granat']);
    expect(commands.execute('arena put pickadoll')).toMatchObject({ code: 'not-lent' });
    expect(commands.execute('arena take bazooka')).toMatchObject({ code: 'not-on-rack' });
    player.x = ARENA.x;
    player.z = ARENA.z - 5; // stepped forward: the round runs
    arena.step(1 / 60);
    expect(arena.rackPlaceNear(granat.x, granat.z + 0.8)).toBe(null);
    expect(commands.execute('arena take minigun')).toMatchObject({ code: 'round-running' });
  });

  it('gives a Halmgubbe whose spawn says no health the tunable arena.bot-health, from the next spawn', () => {
    const { commands, people } = setup();
    const tunables = new Tunables();
    registerArenaTunables(tunables);
    commands.execute('arena');
    try {
      tunables.set('arena.bot-health', 250);
      commands.execute('spawn halmgubbe');
      commands.execute('spawn halmgubbe 0 60');
      expect(people.map(n => n.fighter!.hpMax)).toEqual([250, 60]);
    } finally {
      tunables.reset('arena.bot-health');
    }
    expect(ARENA_TUNE.BOT_HP).toBe(FIGHTER.DUMMY_HP);
  });

  it('lays out every stage whole, and copies each back as written', () => {
    for (const [id, stage] of Object.entries(ARENA_STAGES)) {
      const { commands, people, arena } = setup();
      expect(commands.execute(`arena stage ${id}`)).toMatchObject({ ok: true });
      expect(people).toHaveLength(stage.bots.length);
      expect(arena.obstacles.items).toHaveLength(stage.obstacles.length);
      expect(JSON.parse(commands.execute('arena copy').text)).toEqual(stage);
    }
  });

  it('fires as his gun does: the Hagelbössa a cone of pellets, the Kpisten a burst of three, the Älgstudsare a quicker shot', () => {
    const firstPull = (weapon: string, afterS: number) => {
      const { arena, commands, shots, people } = setup();
      commands.execute('arena');
      expect(commands.execute(`spawn halmgubbe 0 100 1 0.5 ${weapon}`)).toMatchObject({ ok: true });
      let steps = 0;
      while (shots.length === 0 && steps++ < 60 * 12) arena.step(1 / 60);
      for (let i = 0; i < 60 * afterS; i++) arena.step(1 / 60);
      expect(arena.holdings[0]).toMatchObject({ n: people[0], weapon });
      return shots;
    };
    const speed = ({ shot }: { shot: GunShot }) => Math.hypot(shot.vx, shot.vy, shot.vz);
    const pellets = firstPull('hagelbossa', 0);
    expect(pellets).toHaveLength(8); // all at once
    expect(speed(pellets[0])).toBeCloseTo(40 * Math.sqrt(110 / 160), 5);
    expect(pellets.reduce((a, p) => a + p.hurtHp, 0)).toBeCloseTo(30, 5); // a heart and a half if all hit
    const yaws = pellets.map(({ shot }) => Math.atan2(shot.vx, -shot.vz));
    expect(Math.max(...yaws) - Math.min(...yaws)).toBeGreaterThan(0.03); // spread over the cone
    const burst = firstPull('kpisten', 0.3);
    expect(burst).toHaveLength(3);
    expect(burst[0].hurtHp).toBeCloseTo(30 / 3, 5); // a pull's heart and a half, shared
    const rifle = firstPull('algstudsare', 0);
    expect(speed(rifle[0])).toBeGreaterThan(90);
    expect(rifle[0].hurtHp).toBe(30); // never more than a heart and a half
    const pickadoll = firstPull('pickadoll', 0.3);
    expect(pickadoll).toHaveLength(1); // the pickadoll as it always was: one ball, a heart, at 40 m/s
    expect(pickadoll[0].hurtHp).toBe(20);
    expect(speed(pickadoll[0])).toBeCloseTo(40, 5);
    expect(firstPull('minigun', 1)[0].hurtHp).toBeCloseTo(20 / 6, 5); // a stream's pull is a heart at least
  });

  it("has one given a gun and no accuracy shoot, keeps the gun in a copy, and refuses a gun he can't hold", () => {
    const { arena, commands, shots } = setup();
    commands.execute('arena');
    expect(commands.execute('spawn halmgubbe 0 100 0.5 0.5 granat')).toMatchObject({ ok: false });
    commands.execute('spawn halmgubbe 0 100 0.5 0.5 minigun -2 4');
    for (let i = 0; i < 60 * 8; i++) arena.step(1 / 60);
    expect(shots.length).toBeGreaterThanOrEqual(6); // a stream of six a pull
    expect(JSON.parse(commands.execute('arena copy').text).bots).toEqual([
      { mobility: 0, health: 100, accuracy: 0.5, aggression: 0.5, weapon: 'minigun', east: -2, south: 4 },
    ]);
    const unarmed = setup();
    unarmed.commands.execute('arena');
    unarmed.commands.execute('spawn halmgubbe 0 100');
    expect(unarmed.arena.holdings[0].accuracy).toBeNull(); // a target: no gun in his hands
  });

  it('opens the setup screen in the free arena, holding the last picks, and its Start lays out what was picked', () => {
    const { arena, commands, opened, people, log } = setup({ lendsShovel: false });
    expect(commands.execute('arena setup')).toMatchObject({ ok: true });
    expect(arena.on).toBe(true); // the free arena under the screen
    const first = opened[0]!;
    expect(first.setup.fields.map(f => f.id)).toEqual(['course', 'squad', 'round', 'kit', 'level']);
    // the loadout is what the screen is most about: drawn first, big, and the rest under 'The fight'
    expect(splitFields(first.setup).hero?.id).toBe('kit');
    expect(first.setup.compactLabel).toBe('The fight');
    // one of each, in slots: a rack with no shovel here, so fists
    expect(first.values.kit).toEqual({ main: '-', sidearm: 'pickadoll', melee: '-', thrown: 'granat' });
    const kit = first.setup.fields.find(f => f.id === 'kit')!;
    expect('slots' in kit && kit.slots.map(s => s.options.map(o => o.id))).toEqual([
      ['hagelbossa', 'luftgevar', 'algstudsare', 'minigun'], // two-handed: the main gun
      ['artpuffra', 'pickadoll', 'kpisten'],
      [], // no shovel on this rack
      ['granat', 'fotanglar'],
    ]);
    const line = setupLine(first.setup, { ...first.values, squad: 'armed', level: { aim: 1, rate: 1, health: 2 } });
    expect(line).toBe('arena play cover armed challenge pickadoll,granat 1 1 2');
    expect(commands.execute(line)).toMatchObject({ ok: true });
    expect(people).toHaveLength(5);
    expect(people[0]!.fighter!.hpMax).toBe(200); // twice the health
    expect(arena.challenge).toBe('ready');
    expect(log.at(-1)).toBe('lend pickadoll granat');
    commands.execute('arena setup');
    expect(opened[1]!.values).toMatchObject({ squad: 'armed', level: { aim: 1, rate: 1, health: 2 } }); // as last started
    // and the loadout as changed at the rack before the round: the minigun taken there is in it
    commands.execute(line);
    expect(commands.execute('arena take minigun')).toMatchObject({ ok: true });
    commands.execute('arena setup');
    expect(opened[2]!.values.kit).toMatchObject({ main: 'minigun', sidearm: 'pickadoll', thrown: 'granat' });
    // every id is one word of Start's line: no spaces, and no commas, which join a pick's ids
    for (const f of first.setup.fields)
      for (const o of 'options' in f ? f.options : 'slots' in f ? f.slots.flatMap(s => s.options) : f.levels)
        expect(o.id).toMatch(/^[^\s,]+$/);
  });

  it("gives the loadout's items their numbers and traits, and bare hands the shove's", () => {
    const { commands, opened } = setup();
    commands.execute('arena setup');
    const kit = opened[0]!.setup.fields.find(f => f.id === 'kit')!;
    if (!('slots' in kit)) throw new Error('the kit is slots');
    const option = (id: string) => kit.slots.flatMap(s => s.options).find(o => o.id === id)!;
    const minigun = option('minigun');
    expect(minigun.traits).toEqual(expect.arrayContaining(['Auto', 'Two hands']));
    expect(minigun.stats!.map(s => s.label)).toEqual(['Shots a second', 'Pellets a pull', 'Shot speed', 'Spread']);
    expect(minigun.stats![0]!.text).toMatch(/^[\d.]+$/); // a number alone: its Auto tag says the rest
    expect(minigun.stats!.find(s => s.label === 'Spread')!.lowerIsBetter).toBe(true);
    // a grenade's blast and fuse; caltrops have neither, but their pellets
    expect(option('granat').stats!.map(s => s.label)).toEqual(['Throw speed', 'Blast', 'Fuse']);
    expect(option('fotanglar').stats!.map(s => s.label)).toEqual(['Throw speed', 'Pellets a pull']);
    const melee = kit.slots.find(s => s.id === 'melee')!;
    expect(option('shovel').stats!.map(s => s.label)).toEqual(['Reach', 'Swing', 'Arc']);
    expect(melee.emptyStats!.map(s => s.text)).toEqual(['1.3 m', '0.30 s', '110°']); // the shove's
    // a pea gun's pellets are the drops its one shot rains into, as the gun bench counts them
    const peas = WEAPONS.find(w => w.id === 'artpuffra')!;
    expect(peas.scatterInto).toBeGreaterThan(1);
    expect(option('artpuffra').stats!.find(s => s.label === 'Pellets a pull')!.value).toBe(
      peas.scatterInto * peas.burst,
    );
  });

  it('files and describes a gun as you rebuilt it at the gun bench: a pickadoll on a two-handed body is a main gun', () => {
    const stock = WEAPONS.find(w => w.id === 'pickadoll')!,
      { commands, opened } = setup({ built: { pickadoll: { ...stock, twoHanded: true } } });
    commands.execute('arena setup');
    const kit = opened[0]!.setup.fields.find(f => f.id === 'kit')!;
    if (!('slots' in kit)) throw new Error('the kit is slots');
    const main = kit.slots.find(s => s.id === 'main')!;
    expect(main.options.find(o => o.id === 'pickadoll')!.traits).toContain('Two hands');
    expect(kit.slots.find(s => s.id === 'sidearm')!.options.map(o => o.id)).not.toContain('pickadoll');
    // so it can't go in beside another two-handed gun
    expect(commands.execute('arena play open squad free hagelbossa,pickadoll')).toMatchObject({ code: 'one-per-slot' });
  });

  it("previews the picks: the course and squad on a map from your end, and each at the level's numbers", () => {
    const { commands, opened } = setup();
    commands.execute('arena setup');
    const { setup: arenaSetup } = opened[0]!;
    const armed = arenaSetup.preview!({ course: 'cover', squad: 'armed', level: { aim: 1, rate: 1, health: 1 } });
    const marks = armed.map!.marks;
    expect(marks.filter(m => m.kind === 'foe')).toHaveLength(5);
    expect(marks.filter(m => m.kind === 'full-cover' || m.kind === 'low-cover')).toHaveLength(6);
    // the sniper 14 m south of the middle stands 22 m ahead of you, and east is to your left as you face south
    expect(marks.find(m => m.n === 1)).toMatchObject({ across: -0, ahead: 22, lane: 0 });
    expect(marks.find(m => m.n === 2)).toMatchObject({ across: 3, ahead: 9 });
    expect(marks.find(m => m.kind === 'start')).toMatchObject({ across: 0, ahead: 0 });
    expect(armed.map!.ahead[1]).toBeGreaterThan(22);
    expect(armed.map!.label).toBe('5 Halmgubbar, 6 pieces of cover');
    expect(armed.roster!.map(r => r.label)).toEqual(['Älgstudsare', 'Kpisten', 'Hagelbössa', 'Luftgevär', 'Minigun']);
    expect(armed.roster![0]!.stats.map(s => s.text)).toEqual(['sharp', 'slow', '100 HP']);
    const hard = arenaSetup.preview!({
      course: 'open',
      squad: 'halmgubben',
      level: { aim: 1.3, rate: 1.3, health: 1.5 },
    });
    expect(hard.map!.label).toBe('1 Halmgubbe, no cover');
    expect(hard.roster![0]).toMatchObject({ label: 'Pickadoll', move: 'Stands still' });
    expect(hard.roster![0]!.stats.map(s => s.text)).toEqual(["doesn't shoot back", '150 HP']);
  });

  it('leaves the arena off when the setup screen cannot open', () => {
    const { arena, commands } = setup({ screenBusy: true });
    expect(commands.execute('arena setup')).toMatchObject({ ok: false });
    expect(arena.on).toBe(false);
  });

  it('plays a setup at a level: aim and rate kept to 1, Normal as the stage writes it, and refuses what it cannot lay out', () => {
    const { commands } = setup();
    commands.execute('arena play open squad free pickadoll 2 0.5 1');
    const bots = JSON.parse(commands.execute('arena copy').text).bots;
    expect(bots[0]).toEqual({ mobility: 0, accuracy: 1, aggression: 0.1, health: 100 });
    expect(bots[1]).toEqual({ mobility: 0.4, accuracy: 0.8, aggression: 0.2, health: 100 });
    commands.execute('arena play open squad free - 1 1 1');
    expect(JSON.parse(commands.execute('arena copy').text)).toMatchObject({
      arsenal: [],
      bots: ARENA_STAGES.squad.bots,
    });
    expect(commands.execute('arena play nowhere squad free -')).toMatchObject({ code: 'bad-setup' });
    expect(commands.execute('arena play open squad free minigun,nothing')).toMatchObject({ code: 'not-on-rack' });
    // one of each at most: two sidearms, or two things to throw, are refused
    expect(commands.execute('arena play open squad free pickadoll,kpisten')).toMatchObject({ code: 'one-per-slot' });
    expect(commands.execute('arena play open squad free minigun,pickadoll,granat')).toMatchObject({ ok: true });
    // in the slots' order whatever order was typed, so the gun, not the grenade, is in your hands
    commands.execute('arena play open squad free granat,pickadoll');
    expect(JSON.parse(commands.execute('arena copy').text).arsenal).toEqual(['pickadoll', 'granat']);
    expect(commands.execute('arena play open squad free - 9')).toMatchObject({ code: 'bad-setup' });
  });

  it('stands the rack on the grounds while it is on: a barrier with a box for the shots, never copied, counted or cleared by a stage', () => {
    const { arena, commands, blocks } = setup();
    commands.execute('arena');
    expect(arena.fixtures.items.map(o => o.kind)).toEqual(['rack']);
    expect(blocks.size).toBe(1);
    const rack = arena.fixtures.items[0];
    expect(rack.z).toBeCloseTo(ARENA_RACK[0].z);
    expect(ARENA_RACK[0].x - rack.x).toBeCloseTo(-(rack.hx - 0.7)); // the end items 0.7 m in from its ends
    const out = { x: rack.x, z: rack.z + 0.1 };
    expect(arena.fixtures.collide(out, 0.35)).toBe(true); // a body on it is pushed off it
    commands.execute('arena stage squad');
    expect(arena.fixtures.items).toHaveLength(1);
    expect(blocks.size).toBe(1 + ARENA_STAGES.squad.obstacles.length);
    expect(JSON.parse(commands.execute('arena copy').text).obstacles).toHaveLength(ARENA_STAGES.squad.obstacles.length);
    commands.execute('arena off');
    expect(arena.fixtures.items).toHaveLength(0);
    expect(blocks.size).toBe(0);
  });

  it('plays a round again with the arsenal you picked at the rack', () => {
    const { arena, commands, health, player, log } = setup();
    commands.execute('arena stage challenge');
    commands.execute('arena take minigun');
    player.z += 0.6;
    arena.step(1 / 60);
    health.hp = 0;
    arena.downYou();
    commands.execute('arena again');
    expect(log.at(-1)).toBe(`lend ${[...ARENA_STAGES.challenge.arsenal, 'minigun'].join(' ')}`);
  });

  describe('what the Halmgubbar drop', () => {
    it('gives back a lost heart for an ostkaka only while a round runs, never past five', () => {
      const { arena, commands, health, player } = setup();
      expect(arena.heartBack()).toBe(false); // no arena: it only heals
      commands.execute('arena challenge');
      commands.execute('spawn halmgubbe');
      expect(arena.heartBack()).toBe(false); // waiting at the rack, not running
      player.z += 2; // a step forward sets it off
      arena.step(1 / 60);
      expect(arena.challenge).toBe('running');
      expect(arena.heartBack()).toBe(false); // no heart lost yet
      health.hp = 45; // down to the third heart
      arena.step(1 / 60);
      expect(arena.heartBack()).toBe(true);
      expect(health.hp).toBe(65);
      health.hp = 90; // healing on its own stops at the top of the fourth heart, the one given back
      arena.step(1 / 60);
      expect(health.hp).toBe(80);
      expect(arena.heartBack()).toBe(true);
      expect(health.hp).toBe(100);
      expect(arena.heartBack()).toBe(false); // all five: no more
      expect(health.hp).toBe(100);
    });

    it('names the gun a Halmgubbe holds, and none for one who holds none or anyone else', () => {
      const { arena, commands, people } = setup();
      commands.execute('arena');
      commands.execute('spawn halmgubbe');
      commands.execute('spawn halmgubbe 0 100 0.5'); // an accuracy: he shoots, with the gun left out
      expect(arena.gunOf(people[0]!)).toBeNull(); // no accuracy: he doesn't shoot, so he holds no gun
      expect(arena.gunOf(people[1]!)).toBe('pickadoll');
      expect(arena.gunOf({ x: 0, z: 0, h: 0 } as Npc)).toBeNull();
    });

    it('takes away what lies on the ground when it lays the grounds anew, begins a round, or ends', () => {
      const { arena, commands, drops, health } = setup();
      commands.execute('arena challenge');
      expect(drops.cleared).toBe(2); // the grounds cleared, then the round begun
      health.hp = 0;
      arena.downYou();
      commands.execute('arena again');
      expect(drops.cleared).toBe(4); // the same again, for the round's course laid anew
      commands.execute('arena off');
      expect(drops.cleared).toBe(5); // and what they dropped goes with them
    });
  });
});

describe('the knocked-down stage (#2909)', () => {
  it('lays one Halmgubbe on his back in front of you, with all of one shovel blow of health, and the shovel lent', () => {
    const { arena, commands, people, player, lent, toasts, laidDown } = setup();
    expect(commands.execute('arena stage knocked-down')).toMatchObject({ ok: true });
    expect(people.length).toBe(1);
    const [n] = people;
    expect(n!.fighter!.hpMax).toBe(MELEE_MOVES[MeleeMove.SHOVEL].hp);
    expect(n!.fighter!.hp).toBe(n!.fighter!.hpMax); // lying with his health, to lose it there
    expect(isUtslagen(n!.fighter!)).toBe(false);
    expect(laidDown).toEqual([{ n, dx: 0, dz: 1 }]); // on his back, away from you
    expect(n!.z - player.z).toBeGreaterThan(1.5); // a few steps in front of you, who face south
    expect(n!.z - player.z).toBeLessThan(3.5);
    expect([...lent]).toEqual([SHOVEL.id]);
    step(arena, 0.5);
    expect(toasts).not.toContain('Halmgubben ä utslagen!'); // laid down, not knocked out
  });
});

const mixed = ARENA_STAGES.mixed;
/** steps the arena `s` seconds, a 60th at a time */
const step = (arena: Arena, s: number) => {
  for (let i = 0; i < Math.round(s * 60); i++) arena.step(1 / 60);
};

describe('arena tracks in the training room', () => {
  it('lays the mixed track out past the village: fenced, floored, the rack behind you, every section asleep', () => {
    const { arena, commands, player, walkBounds, blocks, people } = setup();
    expect(commands.execute('arena stage mixed')).toMatchObject({ ok: true });
    expect(arena.inTrainingRoom).toBe(true);
    expect(player.x).toBe(TRAINING_ROOM.x);
    expect(player.z).toBe(TRAINING_ROOM.z - 8);
    // the fence: as wide as the track, from behind the rack to past the finish (the walk keeps 2 m inside what it's given)
    const [x0, z0, x1, z1] = walkBounds;
    expect(x1 - x0 - 4).toBeCloseTo(mixed.track.halfWidth * 2 - 0.7);
    expect(z0).toBeLessThan(ROOM_RACK[0].z);
    expect(z1).toBeGreaterThan(TRAINING_ROOM.z + mixed.track.finish);
    // a floor for the shots, the rack, and a box for each obstacle
    expect([...blocks.values()].some(b => (b as { hx: number }).hx === 40)).toBe(true);
    expect(blocks.size).toBe(mixed.obstacles.length + 2);
    expect(arena.rackPlaceNear(ROOM_RACK[0].x, ROOM_RACK[0].z)).not.toBeNull();
    expect(people).toHaveLength(mixed.bots.length);
    expect(arena.roomView?.sections).toEqual(mixed.track.sections.map(() => SectionState.ASLEEP));
  });

  it('wakes a section as you cross its line, and leaves the next asleep: none of the asleep sees or shoots you', () => {
    const { arena, commands, player, shots } = setup();
    commands.execute('arena stage mixed');
    player.z = TRAINING_ROOM.z + mixed.track.sections[0].wake - 1; // past the start line, short of the first stripe
    step(arena, 8);
    expect(shots).toHaveLength(0);
    player.z += 2;
    arena.step(1 / 60);
    expect(arena.roomView?.sections.slice(0, 2)).toEqual([SectionState.LIVE, SectionState.ASLEEP]);
  });

  it('sends its rushers at you round the walls, to stop a few metres off and shoot', () => {
    const { arena, commands, player, people, shots } = setup();
    commands.execute('arena stage mixed');
    player.x = TRAINING_ROOM.x + 6; // in the first row's gap
    player.z = TRAINING_ROOM.z + 3; // over the first stripe
    const rushers = people.filter((_, i) => mixed.bots[i].role === BotRole.RUSHER && mixed.bots[i].section === 0);
    const near = () => Math.min(...rushers.map(n => Math.hypot(n.x - player.x, n.z - player.z)));
    const was = near();
    step(arena, 12);
    expect(was).toBeGreaterThan(14);
    expect(near()).toBeLessThan(8);
    expect(shots.length).toBeGreaterThan(0);
  });

  it('is won only once all are down and you cross the finish line', () => {
    const { arena, commands, player, people } = setup();
    commands.execute('arena stage mixed');
    player.z = TRAINING_ROOM.z;
    arena.step(1 / 60); // the round sets off past the start line
    for (const n of people) damageFighter(n.fighter!, 10_000);
    step(arena, 1);
    expect(arena.challenge).toBe('running');
    expect(arena.roomView?.isFinishOpen).toBe(true);
    player.z = TRAINING_ROOM.z + mixed.track.finish + 1;
    arena.step(1 / 60);
    expect(arena.challenge).toBe('won');
    expect(commands.execute('arena again')).toMatchObject({ ok: true });
    expect(arena.roomView?.sections[0]).toBe(SectionState.ASLEEP); // laid again, asleep again
  });

  it('puts you beside the room’s gateway, as after a mode link, with the world’s edge and no floor once it is off', () => {
    const { arena, commands, player, walkBounds, blocks } = setup();
    commands.execute('arena stage mixed');
    commands.execute('arena off');
    expect(arena.on).toBe(false);
    const at = spotBeside(trainingSite());
    expect(player.x).toBeCloseTo(at.x);
    expect(player.z).toBeCloseTo(at.z);
    expect(player.h).toBeCloseTo(at.h);
    expect(walkBounds).toHaveLength(0);
    expect(blocks.size).toBe(0);
  });

  it('ends when something puts you off the room’s floor', () => {
    const { arena, commands, player } = setup();
    commands.execute('arena stage mixed');
    player.x = 0; // R, or the console's go
    arena.step(1 / 60);
    expect(arena.on).toBe(false);
  });

  it('goes back to the arena’s own grounds for a stage there', () => {
    const { arena, commands, player, walkBounds } = setup();
    commands.execute('arena stage mixed');
    commands.execute('arena stage squad');
    expect(arena.inTrainingRoom).toBe(false);
    expect(walkBounds).toHaveLength(0);
    expect(Math.hypot(player.x - ARENA.x, player.z - ARENA.z)).toBeLessThan(10);
    expect(arena.rackPlaceNear(ARENA_RACK[0].x, ARENA_RACK[0].z)).not.toBeNull();
  });
});

describe('arena tracks: their setup and the end of a round', () => {
  it('opens the tracks’ setup over the track laid ready, and its Start lays it at the picked difficulty', () => {
    const { arena, commands, opened, people } = setup();
    expect(commands.execute('arena track')).toMatchObject({ ok: true });
    const { setup: trackSetup, values } = opened[0]!;
    expect(trackSetup.title).toBe('The training room');
    expect(arena.inTrainingRoom).toBe(true); // laid under the screen: closing it leaves you on it
    expect(arena.challenge).toBe('ready');
    expect(values.track).toBe('mixed');
    expect(setupLine(trackSetup, values)).toMatch(/^arena track mixed \S+ 1 1 1$/);
    expect(commands.execute(setupLine(trackSetup, { ...values, level: { aim: 1, rate: 1, health: 2 } }))).toMatchObject(
      {
        ok: true,
      },
    );
    expect(people[0].fighter!.hpMax).toBe((mixed.bots[0].health ?? ARENA_TUNE.BOT_HP) * 2);
    expect(commands.execute('arena track nowhere')).toMatchObject({ ok: false });
  });

  it('opens the tracks’ setup for arena setup in the training room, over the track as it shows it', () => {
    const { commands, opened, people } = setup();
    commands.execute('arena track mixed kpisten 1 1 2');
    commands.execute('arena setup');
    expect(opened[0]!.setup.title).toBe('The training room');
    expect(opened[0]!.values.level).toEqual({ aim: 1, rate: 1, health: 2 });
    expect(people[0].fighter!.hpMax).toBe((mixed.bots[0].health ?? ARENA_TUNE.BOT_HP) * 2); // laid as it shows
  });

  it('keeps what you take at the room’s rack for the track’s screen, not the arena’s', () => {
    const { commands, opened } = setup();
    commands.execute('arena track mixed kpisten 1 1 1');
    commands.execute('arena take granat');
    commands.execute('arena setup');
    expect(Object.values(opened[0]!.values.kit as object)).toContain('granat');
    commands.execute('arena stage squad');
    commands.execute('arena setup');
    expect(Object.values(opened[1]!.values.kit as object)).not.toContain('kpisten');
  });

  it('plays a round laid without a setup again as it was', () => {
    const { arena, commands, opened, player } = setup();
    commands.execute('arena stage mixed');
    player.z = TRAINING_ROOM.z;
    arena.step(1 / 60);
    arena.downYou();
    step(arena, 2.5);
    expect(opened[0]!.setup.fields).toHaveLength(0);
    expect(setupLine(opened[0]!.setup, opened[0]!.values)).toBe('arena again');
  });

  it('opens a screen to try again or leave a while after you are downed', () => {
    const { arena, commands, opened, player, panel } = setup();
    commands.execute('arena track mixed kpisten 1 1 1');
    player.z = TRAINING_ROOM.z;
    arena.step(1 / 60); // the round sets off
    arena.downYou();
    expect(arena.challenge).toBe('lost');
    panel.isOpen = true; // typing in the console
    step(arena, 1);
    expect(opened).toHaveLength(0); // a beat to see yourself fall first
    step(arena, 1.5);
    expect(opened).toHaveLength(0); // and it waits for the console
    panel.isOpen = false;
    step(arena, 0.6);
    expect(opened).toHaveLength(1);
    const { setup: over } = opened[0]!;
    expect(over.title).toMatch(/^Round lost/);
    expect(over.start).toBe('Try again');
    expect(over.leaveLine).toBe('arena off');
    expect(over.leave).toBe('Leave the training room');
    expect(over.command).toBe('arena track');
    step(arena, 3);
    expect(opened).toHaveLength(1); // once
  });

  it('clears the track away when the arena’s own grounds are asked for from the room', () => {
    const { arena, commands } = setup();
    commands.execute('arena stage mixed');
    commands.execute('arena');
    expect(arena.inTrainingRoom).toBe(false);
    expect(arena.botCount).toBe(0);
    expect(JSON.parse(commands.execute('arena copy').text).obstacles).toHaveLength(0);
  });

  it('keeps its rushers inside the rails', () => {
    const { arena, commands, player, people } = setup();
    commands.execute('arena stage mixed');
    player.x = TRAINING_ROOM.x + 6;
    player.z = TRAINING_ROOM.z + 3;
    for (let t = 0; t < 10; t += 0.5) {
      step(arena, 0.5);
      for (const n of people) expect(Math.abs(n.x - TRAINING_ROOM.x)).toBeLessThanOrEqual(mixed.track.halfWidth);
    }
  });

  it('has level ground far round the room, so no line of sight past its floor meets the village’s', () => {
    const past = TRAINING_ROOM.z + 400; // well past the drawn floor's south end
    expect(onTrainingFloor(TRAINING_ROOM.x, past)).toBe(false);
    expect(trainingFloorAt(TRAINING_ROOM.x, past)).toBe(0);
    expect(trainingFloorAt(TRAINING_ROOM.x + 300, TRAINING_ROOM.z)).toBe(0);
    expect(trainingFloorAt(0, 0)).toBeNull(); // the village keeps its own
  });
});

describe('arena tracks as data', () => {
  it('builds a track’s bots in the console and copies them out as the stage they make, role, section and sight kept', () => {
    const { commands } = setup();
    commands.execute('arena stage mixed');
    expect(commands.execute('spawn halmgubbe 0 100 0.5 0.5 hagelbossa 3 20 rusher 0 30')).toMatchObject({ ok: true });
    const copied = JSON.parse(commands.execute('arena copy').text) as ArenaStage;
    expect(copied.track).toEqual(ARENA_STAGES.mixed.track);
    expect(copied.bots.at(-1)).toMatchObject({ role: BotRole.RUSHER, section: 0, sight: 30, east: 3, south: 20 });
    expect(copied.obstacles).toHaveLength(ARENA_STAGES.mixed.obstacles.length);
  });
});
