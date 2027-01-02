import { describe, expect, it } from 'vitest';
import { Arena } from '#game/arena';
import { registerBuilderCommands } from '#game/builder';
import { BUILT_IN_MACROS, linesNeedToys, MODES } from '#game/built-in-macros';
import { type Car, SOMEONES_CAR } from '#game/cars';
import type { Cat } from '#game/cats';
import { choice, command, optional } from '#game/command-args';
import { type Call, Commands, REFUSAL, refuse, reloading, splitLines } from '#game/commands';
import { makeClock, makePace, registerDayCommands } from '#game/day-cycle';
import { TalkMemories } from '#game/dialogue/memories';
import { Talks, type TalksDeps } from '#game/dialogue/talks';
import { Drops } from '#game/drops';
import { registerWalletCommands } from '#game/economy';
import { newHealth, registerHealthCommands } from '#game/health';
import { HotPotato } from '#game/hot-potato';
import { MACRO_REFUSAL, type MacroStorage, Macros } from '#game/macros';
import { PANT_MACHINE_AT } from '#game/pant';
import { Pets, type PetsDeps } from '#game/pets';
import { Places } from '#game/places';
import { type PoliceCar, Wanted } from '#game/police';
import { CIVILIAN_CAR_TYPES } from '#game/render/vehicle-registry';
import { registerCanCommands, rollCans } from '#game/sim/cans';
import { Items, newInventory, registerInventoryCommands } from '#game/sim/inventory';
import { weaponItem } from '#game/sim/loadout';
import { WEAPONS } from '#game/sim/shots';
import { WeaponId } from '#game/sim/weapon-id';
import { TABLE_WEAPONS } from '#game/sim/weapon-table';
import { Sniper } from '#game/sniper';
import { registerUrlCommand } from '#game/url-commands';
import { registerWaypointCommand, Waypoint } from '#game/waypoint';
import { makeWorld } from '../world/fixture';

/** A storage that keeps what is written, as localStorage does. */
function memory(initial: Record<string, string> = {}): MacroStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: k => data[k] ?? null,
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

/** A registry with `macro`, an `echo` that says its words, and a `no` that always refuses. */
function setup(storage: MacroStorage = memory()) {
  const commands = new Commands();
  const calls: Call[] = [];
  commands.use((call, next) => {
    calls.push(call);
    return next();
  });
  commands.register('echo', { help: 'say the words back', run: a => a.join(' ') });
  const macros = new Macros(() => storage);
  macros.registerCommands(commands);
  return { commands, calls, macros };
}

describe('splitLines', () => {
  it('splits on ; and leaves out empty lines and the spaces around each', () => {
    expect(splitLines(' go torget ;; time dusk;  ')).toEqual(['go torget', 'time dusk']);
  });
});

describe('Commands.executeLines', () => {
  it('runs each line in order and stops after the first that is not done', () => {
    const { commands } = setup();
    const runs = commands.executeLines('echo a; fly; echo b', 'script');
    expect(runs.map(r => [r.line, r.outcome.ok])).toEqual([
      ['echo a', true],
      ['fly', false],
    ]);
  });
});

describe('macros', () => {
  it('saves lines under a name and runs them in order, showing each answer', () => {
    const { commands } = setup();
    expect(commands.run('macro add hej echo hej; echo då')).toBe('Saved hej: 2 lines.');
    expect(commands.execute('macro hej')).toEqual({ ok: true, text: '> echo hej\nhej\n> echo då\ndå' });
  });

  it('runs its lines with source script, inside the call of the macro itself', () => {
    const { commands, calls } = setup();
    commands.run('macro add hej echo hej');
    calls.length = 0;
    commands.run('macro hej');
    expect(calls.map(c => [c.name, c.source])).toEqual([
      ['macro', 'console'],
      ['echo', 'script'],
    ]);
  });

  it('stops at a line that is not done, and names it', () => {
    const { commands, calls } = setup();
    commands.run('macro add broken echo a; fly; echo b');
    calls.length = 0;
    const out = commands.execute('macro broken');
    expect(out).toMatchObject({ ok: false, code: MACRO_REFUSAL.STOPPED });
    expect(out.text).toMatch(/Stopped broken at line 2: fly$/);
    expect(calls.map(c => c.args.join(' '))).toEqual(['broken', 'a']); // echo b never ran
  });

  it('runs another macro, but refuses one that would run itself, naming the circle', () => {
    const { commands } = setup();
    commands.run('macro add inner echo in');
    commands.run('macro add outer echo out; macro inner');
    expect(commands.run('macro outer')).toBe('> echo out\nout\n> macro inner\n> echo in\nin');
    commands.run('macro add a macro b');
    commands.run('macro add b macro a');
    const out = commands.execute('macro a');
    expect(out).toMatchObject({ ok: false, code: MACRO_REFUSAL.LOOP });
    expect(out.text).toContain('a would run itself: a → b → a.');
    commands.run('macro add self macro self');
    expect(commands.execute('macro self').text).toContain('self would run itself: self → self.');
  });

  it('keeps saved macros in the storage, for the next visit', () => {
    const storage = memory();
    setup(storage).commands.run('macro add hej echo hej');
    expect(setup(storage).commands.run('macro hej')).toBe('> echo hej\nhej');
    setup(storage).commands.run('macro remove hej');
    expect(setup(storage).commands.execute('macro hej')).toMatchObject({ ok: false, code: MACRO_REFUSAL.UNKNOWN });
  });

  it('works for the visit when storage is blocked, and says it is not kept', () => {
    const blocked: MacroStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    const { commands } = setup(blocked);
    expect(commands.run('macro add hej echo hej')).toBe(
      'Saved hej: 1 line. Not kept after a reload: this browser keeps no storage here.',
    );
    expect(commands.run('macro hej')).toBe('> echo hej\nhej');
  });

  it('ignores saved data that is not macros', () => {
    const storage = memory({
      'joyride.macros': JSON.stringify({ ok: ['echo ok'], Bad_Name: ['echo'], list: ['echo'], empty: [], nums: [1] }),
    });
    expect(
      setup(storage)
        .macros.names()
        .filter(n => !BUILT_IN_MACROS.some(b => b.name === n)),
    ).toEqual(['ok']);
    const broken = setup(memory({ 'joyride.macros': '{not json' })).macros;
    expect(broken.names()).toEqual(BUILT_IN_MACROS.map(m => m.name).sort());
  });

  it("refuses a name that isn't kebab-case, is one of its own words, or is a built-in's, and a macro with no lines", () => {
    const { commands } = setup();
    expect(commands.execute('macro add Dusk_Torget echo')).toMatchObject({ ok: false, code: MACRO_REFUSAL.BAD_NAME });
    expect(commands.execute('macro add list echo')).toMatchObject({ ok: false, code: MACRO_REFUSAL.BAD_NAME });
    expect(commands.execute('macro add dusk-torget echo')).toMatchObject({ ok: false, code: MACRO_REFUSAL.BUILT_IN });
    expect(commands.execute('macro add nothing ; ;')).toMatchObject({ ok: false, code: MACRO_REFUSAL.EMPTY });
  });

  it('replaces a saved macro of the same name, and removes only saved ones', () => {
    const { commands } = setup();
    commands.run('macro add hej echo hej');
    expect(commands.run('macro add hej echo då')).toBe('Replaced hej: 1 line.');
    expect(commands.run('macro hej')).toBe('> echo då\ndå');
    expect(commands.execute('macro remove noon')).toMatchObject({ ok: false, code: MACRO_REFUSAL.BUILT_IN });
    expect(commands.execute('macro remove nope')).toMatchObject({ ok: false, code: MACRO_REFUSAL.UNKNOWN });
    expect(commands.execute('macro nope')).toMatchObject({
      ok: false,
      code: MACRO_REFUSAL.UNKNOWN,
      text: 'No macro called nope. macro list shows them.',
    });
    // a misspelt subcommand with its words still names the subcommands
    expect(commands.execute('macro ad sunset go torget').text).toContain('Or a subcommand: add, list, remove.');
    expect(commands.run('macro remove hej')).toBe('Removed hej.');
  });

  it('keeps a saved macro whose name a built-in has taken, under a free name, and tells it once', () => {
    const storage = memory({
      'joyride.macros': JSON.stringify({ 'dusk-torget': ['echo mine'], 'dusk-torget-2': ['echo other'] }),
    });
    const { commands, macros } = setup(storage);
    expect(commands.run('macro dusk-torget-3')).toContain('> echo mine');
    expect(commands.run('macro dusk-torget-2')).toContain('> echo other');
    expect(macros.tellRenamed()).toContain('dusk-torget → dusk-torget-3.');
    const next = setup(storage);
    expect(next.macros.linesOf('dusk-torget-3')).toEqual(['echo mine']);
    expect(next.macros.tellRenamed()).toBeUndefined();
    expect(next.commands.run('macro list')).toContain('dusk-torget-3: echo mine (yours; dusk-torget is built in)');
  });

  it('keeps saved entries it cannot read when it saves, until you save over one', () => {
    const newer = { lines: ['echo a'], help: 'a newer format' };
    const storage = memory({ 'joyride.macros': JSON.stringify({ 'dusk-torget': ['echo mine'], newer, Bad: [] }) });
    const stored = () => JSON.parse(storage.data['joyride.macros']);
    const { commands, macros } = setup(storage);
    macros.tellRenamed();
    expect(stored()).toEqual({ 'dusk-torget-2': ['echo mine'], newer, Bad: [] });
    commands.run('macro add newer echo b');
    commands.run('macro remove newer');
    expect(stored()).toEqual({ 'dusk-torget-2': ['echo mine'], Bad: [] });
  });

  it('lists every macro with its lines, built-in ones marked, with or without list', () => {
    const { commands } = setup();
    commands.run('macro add hej echo hej; echo då');
    const listed = commands.run('macro list');
    expect(listed).toContain('hej: echo hej; echo då');
    expect(listed).toContain('dusk-torget: go torget; time dusk; time hold (built in: Torget at dusk, the clock held)');
    expect(commands.run('macro')).toBe(listed);
  });

  it('completes macro names after macro and saved ones after macro remove', () => {
    const { commands } = setup();
    commands.run('macro add hej echo hej');
    expect(commands.complete('macro ')).toEqual(expect.arrayContaining(['add', 'list', 'remove', 'hej', 'noon']));
    expect(commands.complete('macro remove ')).toEqual(['hej']);
  });
});

describe('a line that loads the page again', () => {
  it('ends what runs: the line after it is refused, not run, and stops the macro', () => {
    const { commands, calls } = setup();
    commands.register('reload', { help: 'load the page again', run: () => reloading('Loading…') });
    const runs = commands.executeLines('echo a; reload; echo b; echo c', 'script');
    expect(runs.map(r => [r.line, r.outcome.ok])).toEqual([
      ['echo a', true],
      ['reload', true],
      ['echo b', false],
    ]);
    expect(runs[2].outcome).toMatchObject({ code: REFUSAL.AFTER_RELOAD });
    expect(runs[2].outcome.text).toContain('after reload');
    expect(calls.map(c => c.name)).toEqual(['echo', 'reload']); // echo b never ran

    commands.execute('macro add go-and-reload echo a; reload; echo b');
    const out = commands.execute('macro go-and-reload');
    expect(out).toMatchObject({ ok: false, code: MACRO_REFUSAL.STOPPED });
    expect(out.text).toContain('echo b');
  });

  it('ends a macro that ran a macro ending in one, at the line after', () => {
    const { commands } = setup();
    commands.register('reload', { help: 'load the page again', run: () => reloading('Loading…') });
    commands.execute('macro add inner echo a; reload');
    commands.execute('macro add outer macro inner; echo b');
    expect(commands.execute('macro inner')).toMatchObject({ ok: true, reloads: true });
    const out = commands.execute('macro outer');
    expect(out).toMatchObject({ ok: false, code: MACRO_REFUSAL.STOPPED });
    expect(out.text).toContain('Stopped outer at line 2: echo b');
  });

  it('is done as the last line, and a hook that rewords it keeps it a reload', () => {
    const { commands } = setup();
    commands.register('reload', { help: 'load the page again', run: () => reloading('Loading…') });
    commands.use((_call, next) => ({ ...next(), text: 'reworded' }));
    expect(commands.execute('reload')).toEqual({ ok: true, text: 'reworded', reloads: true });
    expect(commands.executeLines('echo a; reload', 'script').map(r => r.outcome.ok)).toEqual([true, true]);
  });
});

describe('modes', () => {
  function modes(enter = 'ok') {
    const commands = new Commands(),
      seen: string[] = [];
    commands.register('car', { help: 'a stand-in', run: () => String(seen.push('car')) });
    commands.register('enter', { help: 'a stand-in', run: () => (enter === 'ok' ? 'ok' : refuse('no', enter)) });
    commands.register('time', { help: 'a stand-in', run: () => 'ok' });
    new Macros(() => memory(), {
      entering: name => void seen.push('entering ' + name),
      entered: name => void seen.push('entered ' + name),
      refused: name => void seen.push('refused ' + name),
    }).registerCommands(commands);
    return { commands, seen };
  }

  it('says a showcase macro is being set up, before its lines, and set up, after them', () => {
    const { commands, seen } = modes();
    commands.execute('macro horn');
    expect(seen).toEqual(['entering horn', 'car', 'entered horn']);
  });

  it('is not set up when a line is refused, but taken down again, and a macro that is no mode says nothing', () => {
    const { commands, seen } = modes('No car here.');
    commands.execute('macro horn');
    commands.execute('macro noon');
    expect(seen).toEqual(['entering horn', 'car', 'refused horn']);
  });

  it('has nothing to take down when its first line is refused', () => {
    const commands = new Commands(),
      seen: string[] = [];
    commands.register('car', { help: 'a stand-in', run: () => refuse('no', 'No car here.') });
    new Macros(() => memory(), {
      entering: () => {},
      entered: () => {},
      refused: name => void seen.push('refused ' + name),
    }).registerCommands(commands);
    commands.execute('macro horn');
    expect(seen).toEqual([]);
  });
});

describe('built-in macros', () => {
  it('have free kebab-case names, lines and one line of help each', () => {
    expect(() => new Macros(() => memory())).not.toThrow();
    for (const m of BUILT_IN_MACROS) {
      expect(splitLines(m.lines).length).toBeGreaterThan(0);
      expect(m.help).not.toContain('\n');
    }
  });

  it('keep every mode a link may name: release notes link to them, so a name never goes away', () => {
    // add a mode here when one is added; never take one out
    expect(MODES).toEqual(
      expect.arrayContaining([
        'arena',
        'arena-challenge',
        'build',
        'hagabanan',
        'horn',
        'hot-potato',
        'pastorn',
        'range',
        'roadblock',
        'police-chase',
        'prickskytt',
        'slattsjon',
        'simma',
        'tallasen',
        'hopptornet',
        'waypoint',
        'frisor',
        'pizzeria',
        'vattenskoter',
      ]),
    );
  });

  it("wait for the RC toys' download only when a link's lines need the toys", () => {
    expect(linesNeedToys('macro rc-stand')).toBe(true); // ?mode=rc-stand: its own lines go to the stand
    expect(linesNeedToys('time noon; go rc')).toBe(true);
    expect(linesNeedToys('go ringbanan')).toBe(true);
    expect(linesNeedToys('tp rc')).toBe(true); // go's other name
    expect(linesNeedToys('tp ringbanan')).toBe(true);
    expect(linesNeedToys('RC setup')).toBe(true);
    expect(linesNeedToys('macro my-own')).toBe(true); // a macro of the player's own may need them
    expect(linesNeedToys('macro hagabanan')).toBe(false);
    expect(linesNeedToys('go torget; time night')).toBe(false);
    expect(linesNeedToys('go rcx; car volvo240')).toBe(false);
    expect(linesNeedToys('')).toBe(false);
  });

  it('leave a mode on the page it starts, and the browser as it was: no line of one reloads or saves', () => {
    // a mode's lines run as a script, past the hook that refuses these from a link, for anyone who opens its link
    for (const m of BUILT_IN_MACROS.filter(b => b.showcase))
      for (const line of splitLines(m.lines))
        expect(line, m.name).not.toMatch(/^(url|lab|settings|macro\s+(add|remove))\b/i);
  });

  it("point the pant mode's waypoint at the pantmaskin, wherever the machine stands", () => {
    const line = splitLines(BUILT_IN_MACROS.find(m => m.name === 'pant')?.lines ?? '').find(l =>
      l.startsWith('waypoint'),
    );
    const [, x, z] = (line ?? '').split(/\s+/).map(Number);
    expect(x).toBeCloseTo(PANT_MACHINE_AT.x, 1);
    expect(z).toBeCloseTo(PANT_MACHINE_AT.z, 1);
  });

  it('run to the end against the real commands, so renaming a command or one of its words fails here', () => {
    // the commands the built-ins use, each registered by its own module on an empty world: a built-in that uses
    // another command needs it registered here too
    const { commands } = setup();
    const health = newHealth();
    new Places({ footprints: [], roads: [], police: [], stars: 0, lieLow: () => {}, toast: () => {} }).registerCommands(
      commands,
      (_x, _z, name) => `You are at ${name}.`,
      {
        hagabanan: { x: 0, z: 0, h: 0, name: "Hagabanan's start gate" }, // main.ts adds it from the track data
        tallasen: { x: 0, z: 0, h: 0, name: 'the centre spot at Tallåsen' }, // and this one from the A-plan
        slattsjon: { x: 0, z: 0, h: 0, name: "Slättsjön's south shore" }, // and Slättsjön's shore, for swimming
        busstation: { x: 0, z: 0, h: 0, name: 'Vrigstad busstation' }, // and the spot beside the bus's front door
        vattenskoter: { x: 0, z: 0, h: 0, name: "the camping's jetski" }, // and the hire jetski's bank, from JETSKI_MOORING
        vaxjovagen: { x: 0, z: 0, h: 0, name: 'Växjövägen, heading out of the village' }, // and the road out, for roadblocks
        pastorn: { x: 0, z: 0, h: 0, name: 'Pastorn, by the church tower' }, // and wherever Pastorn strolls
        verkstan: { x: 0, z: 0, h: 0, name: "Plåt-Pelle's lift" }, // and this one from the yard's workshop
        range: { x: 0, z: 0, h: 0, name: "the shooting range's firing line" }, // and the range, from GALLERY_SPOT
        rc: { x: 0, z: 0, h: 0, name: "the RC toys' stand" }, // and the toys' stand
        shovel: { x: 0, z: 0, h: 0, name: 'the shovel by Torget' }, // and in front of the shovel, from SHOVEL_PICKUP
        table: { x: 0, z: 0, h: 0, name: "the range's weapon table" }, // and in front of its middle gun, from WEAPON_TABLE
        bench: { x: 0, z: 0, h: 0, name: "the range's gun bench" }, // and in front of the gun bench's vise, from GUN_BENCH
        frisor: { x: 0, z: 0, h: 0, name: 'the barber chair in the salon on Torget' }, // and behind the salon's chair (#2924)
        pizzeria: { x: 0, z: 0, h: 0, name: 'Nya Gondola, the pizzeria by the main road' }, // and inside the pizzeria's door (#133)
        macken: { x: 0, z: 0, h: 0, name: 'Olja & Luft' }, // and the petrol station, from planPetrolStations
        slattsjobadet: { x: 0, z: 0, h: 0, name: 'Slättsjöbadet' }, // and the bathing place's sand, from BEACH_SPOT
        hopptornet: { x: 0, z: 0, h: 0, name: "the diving tower's ladder" }, // and the diving tower's ladder, from DivingTower
        bakgarden: { x: 0, z: 0, h: 0, name: 'the yard behind Torget' }, // and the witness mode's yard, from WITNESS_YARD
      },
    );
    // the day's cans on an empty village, for the pant mode's `cans here`
    registerCanCommands(commands, rollCans(0), { x: 0, z: 0 });
    // Pastorn's memory of you, for the pastorn mode's `talk-fresh`
    new Talks({ memories: new TalkMemories(() => memory()) } as unknown as TalksDeps).registerCommands(commands, [
      'pastorn',
    ]);
    // car and enter stand in for Fleet's and Actions', which need a whole world; their names are pinned by their own tests
    // (cars.test.ts, actions.test.ts), and the model a built-in parks has to be one of the game's vehicles
    commands.register(
      'car',
      command({
        help: 'park a car',
        args: [choice('model', [...CIVILIAN_CAR_TYPES.keys()]), optional(choice('owner', [SOMEONES_CAR]))],
        run: () => 'Parked.',
      }),
    );
    commands.register('enter', command({ help: 'get in', args: [], run: () => 'You are in.' }));
    // and rc for Lillebror's screen, which RcPlay registers once the toys' code is in; its own tests pin it (rc-play.test.ts)
    commands.register(
      'rc',
      command({ help: 'the RC toys', args: [choice('what', ['setup'])], run: () => "Lillebror's screen is open." }),
    );
    // and practice for the range's, which refuses off the range this test's places don't stand you on; its own tests pin it
    // (shooting-gallery.test.ts)
    commands.register(
      'practice',
      command({
        help: 'borrow the rack',
        args: [optional(choice('weapon', [...TABLE_WEAPONS]))],
        run: () => 'The rack is yours.',
      }),
    );
    // the arena on an empty village: no traffic to take out, and a crowd that takes its fighter (arena.test.ts pins the rest)
    new Arena({
      clearDrops: () => {},
      commands,
      crowd: { addFighter: (x, z, h, look, fighter) => ({ x, z, h, look, fighter }) as never, removeFighter: () => {} },
      player: { x: 0, z: 0, h: 0, y: 0 },
      bodySizeK: 1,
      groundAt: () => 0,
      physics: null,
      health: { hp: 100 },
      drawHealth: () => {},
      knockdown: { t: Infinity, slideX: 0, slideZ: 0 },
      fireAtYou: () => {},
      aimed: () => {},
      game: { started: true, titleCardT: 0, ride: null },
      cars: [],
      removeCar: () => {},
      spawnTraffic: () => {},
      wanted: { stars: 0, clear: () => {} },
      standAt: () => {},
      setWalkBounds: () => {},
      weapons: {
        lendKit: () => {},
        returnKit: () => {},
        canLend: () => true,
        has: () => false,
        lent: () => false,
        rowOf: () => undefined,
      },
      toast: () => {},
      inRoom: false,
      sniperOn: false,
      ended: () => {},
      openSetup: () => true,
    });
    // the marksman exercise on an empty village, its party a crowd that takes its fighters (sniper-mission.test.ts pins the rules)
    new Sniper({
      commands,
      crowd: { addFighter: (x, z, h, look, fighter) => ({ x, z, h, look, fighter }) as never, removeFighter: () => {} },
      you: out => Object.assign(out, { x: 0, z: 0, baseY: 0 }),
      groundAt: () => 0,
      onPerch: false,
      standOnPerch: () => {},
      noises: { clearestHeard: () => false, raise: () => {}, newestSerial: 0 },
      clearLineFrom: () => () => true,
      lightAt: () => 1,
      game: { started: true, titleCardT: 0 },
      cars: [],
      removeCar: () => {},
      addCar: (x, z, h) => ({ x, z, h, vh: h, v: 0, engineOff: false }) as unknown as Car,
      placeCar: () => {},
      spawnTraffic: () => {},
      wanted: { stars: 0, clear: () => {} },
      weapons: { lendKit: () => {}, returnKit: () => {}, canLend: () => true },
      toast: () => {},
      inRoom: false,
      arenaOn: false,
      firstPerson: { chosen: false, choose: () => {} },
      ended: () => {},
      openSetup: () => true,
      anyPanelOpen: () => false,
    });
    // and bench for the gun bench's, which needs the weapons and the screen (gun-bench-stand.ts); the bench's rules are
    // pinned in gun-bench.test.ts
    commands.register('bench', command({ help: 'open the gun bench', args: [], run: () => 'In the vise.' }));
    // the item store's own commands, with every weapon an item, as the weapons register them (pickadoll.ts); and
    // `weapon`, which needs the weapons whole, as a stand-in that knows their ids
    const items = new Items();
    for (const w of WEAPONS) items.register(weaponItem(w));
    registerInventoryCommands(commands, items, { ride: null, inCar: false, inventory: newInventory() }, () => {});
    commands.register(
      'weapon',
      command({
        help: 'take out a weapon',
        args: [choice('weapon', () => WEAPONS.map(w => w.id))],
        run: ({ weapon }) => `Weapon: ${weapon}.`,
      }),
    );
    registerWalletCommands(commands, { kr: 0 });
    registerDayCommands(commands, makeClock(), makePace(), () => {});
    registerHealthCommands(commands, health, () => {});
    new Drops({
      health,
      drawHealth: () => {},
      wallet: { kr: 0 },
      toast: () => {},
      groundAt: () => 0,
      player: { x: 0, z: 0, h: 0 },
      feetY: 0,
      canTake: true,
      heartBack: () => false,
      yourGunKey: () => null,
      gunOf: () => null,
      giveWeapon: () => {},
      yourBuild: () => undefined,
      fitGun: () => false,
      isOnLoan: () => false,
      keepLoaned: () => {},
      roomForOstkaka: () => true,
      bagOstkaka: () => {},
      takeOstkaka: () => false,
      owns: () => false,
      bagLost: () => {},
      nameOf: id => id,
      weaponIds: Object.values(WeaponId),
    }).registerCommands(commands);
    new HotPotato({
      random: () => 0,
      toast: () => {},
      holdsIt: () => {},
      atKiosk: () => true,
      toKiosk: () => true,
      wallet: { kr: 200 },
      celebrate: () => {},
      draw: () => {},
    }).registerCommands(commands);
    new Wanted({
      roads: { lines: [], driveable: [] },
      rnd: () => 0,
      pick: a => a[0],
      isClear: () => true,
      spawnCar: (x, z, h): PoliceCar => ({ x, z, h, vh: h, v: 0, rev: 0, stuck: 0, revSteer: 1, dmg: 0 }),
      removeCar: () => {},
      drive: () => {},
      toast: () => {},
      drawStars: () => {},
      showEvading: () => {},
      caught: () => {},
      lyingLow: false,
      god: false,
    }).registerCommands(commands);
    // the cats mode adopts one: a colony that hands over a cat, as a new one by you would be
    new Pets({
      colony: { owned: null, spawnNear: () => ({}) as Cat, adopt: () => {} } as unknown as PetsDeps['colony'],
      button: { hidden: true },
      openMenu: () => {},
      openRename: () => {},
      esc: t => t,
      caller: { x: 0, z: 0 },
      riding: false,
      offFirst: () => 'Get out of the car first.',
      showHeart: () => {},
    }).registerCommands(commands);
    registerBuilderCommands(commands, {
      base: makeWorld(),
      caller: () => ({ x: 0, z: 0 }),
      save: async () => {},
      toggleMode: on => (on ? 'Build mode on.' : 'Build mode off.'),
    });
    let loaded: string | undefined;
    registerUrlCommand(commands, {
      search: () => '?dev',
      at: () => '0,0',
      reload: search => {
        loaded = search;
      },
      vehicleIds: [],
    });
    registerWaypointCommand(commands, new Waypoint([-1100, -1100, 1500, 1250]));
    for (const m of BUILT_IN_MACROS) {
      loaded = undefined;
      const out = commands.execute(`macro ${m.name}`);
      expect(out, `${m.name}: ${out.text}`).toMatchObject({ ok: true });
      // one that loads the page again does it on its last line, the only one that would run
      if (/^\s*url\b/m.test(m.lines.replaceAll(';', '\n').trim())) expect(loaded, m.name).toMatch(/^\?dev&/);
    }
  });
});
