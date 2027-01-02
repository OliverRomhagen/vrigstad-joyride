import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { SETTINGS } from '#game/settings.svelte';
import { hourValue, refuseSavesFromLinks, registerUrlCommand, urlParams } from '#game/url-commands';

/** A registry with `url` over a query string; `loaded` is what the page was loaded again with, if it was. */
function setup(search: string) {
  const commands = new Commands();
  const page = { loaded: undefined as string | undefined };
  registerUrlCommand(commands, {
    search: () => search,
    at: () => '10,-20,1.57,0',
    reload: s => {
      page.loaded = s;
    },
    vehicleIds: ['volvo240', 'saab900'],
  });
  return { commands, page };
}

describe('url command', () => {
  it('lists the parameters alone, with what is set now, and loads nothing', () => {
    const { commands, page } = setup('?lab=toon,rc');
    const list = commands.run('url').split('\n');
    expect(list[0]).toBe('Now: ?lab=toon,rc');
    expect(list).toContain('cycle=off: hold the clock');
    expect(list).toContain('vehicle=volvo240|saab900: the car parked at Torget');
    expect(page.loaded).toBeUndefined();
  });

  it('sets, replaces and removes parameters, keeps the rest as written, and adds where you stand', () => {
    const { commands, page } = setup('?dev&clouds=mostly&time=9');
    expect(commands.run('url clouds=clear time= wind=250,7')).toBe(
      'Loading the page again with ?dev&clouds=clear&wind=250,7&at=10,-20,1.57,0…',
    );
    expect(page.loaded).toBe('?dev&clouds=clear&wind=250,7&at=10,-20,1.57,0');
  });

  it('keeps an at= you give, and encodes what a value must not hold as typed', () => {
    const { commands, page } = setup('');
    commands.run('url at=1,2 tune=driving.grip:8&x');
    expect(page.loaded).toBe('?at=1,2&tune=driving.grip:8%26x');
  });

  it('tells the console the page is going away when it loads, so a macro runs no line after it', () => {
    const { commands } = setup('');
    expect(commands.execute('url clouds=clear')).toMatchObject({ ok: true, reloads: true });
    expect(commands.execute('url')).not.toHaveProperty('reloads');
  });

  it('lists the parameters when the address holds a % that is not an escape', () => {
    expect(setup('?dev&x=%').commands.run('url').split('\n')[0]).toBe('Now: ?dev&x=%');
  });

  it('refuses a word that is not key=value, and a parameter the game does not read, without loading', () => {
    const { commands, page } = setup('?dev');
    expect(commands.execute('url toon')).toMatchObject({ ok: false, code: 'usage' });
    expect(commands.execute('url =on')).toMatchObject({ ok: false, code: 'usage' });
    expect(commands.run('url cloud=clear')).toContain('No URL parameter called cloud.');
    expect(page.loaded).toBeUndefined();
  });

  it('completes parameters with their values, and free ones up to the =', () => {
    const { commands } = setup('');
    expect(commands.complete('url deb')).toEqual([
      'debug=coords',
      'debug=fps',
      'debug=furniture',
      'debug=plots',
      'debug=senses',
      'debug=streetscape',
      'debug=vegetation',
    ]);
    expect(commands.complete('url cycle=off cloudSo')).toEqual(['cloudSoft=']);
  });

  it('refuses a value a parameter with set values does not take, naming the ones it does', () => {
    const { commands, page } = setup('?dev');
    expect(commands.run('url clouds=cleer')).toContain('clouds takes clear, scattered');
    expect(commands.run('url vehicle=volvo')).toContain('vehicle takes volvo240, saab900, not volvo.');
    expect(commands.execute('url lights=dim')).toMatchObject({ ok: false, code: 'usage' });
    expect(page.loaded).toBeUndefined();
    commands.run('url veg=low lod=near lights=on debug=vegetation');
    expect(page.loaded).toBe('?dev&veg=low&lod=near&lights=on&debug=vegetation&at=10,-20,1.57,0');
  });

  it('takes several debug views at once, and refuses the lot when one is misspelt', () => {
    const { commands, page } = setup('');
    expect(commands.run('url debug=fps,cords')).toContain('debug takes streetscape');
    expect(commands.execute('url clouds=clear,mostly')).toMatchObject({ ok: false, code: 'usage' });
    expect(page.loaded).toBeUndefined();
    commands.run('url debug=fps,coords at=0,0');
    expect(page.loaded).toBe('?debug=fps,coords&at=0,0');
  });

  it('takes the hour as the console does, 16:30 as 16.5, at night too, and refuses one outside the clock', () => {
    const { commands, page } = setup('');
    commands.run('url time=16:30 at=0,0');
    expect(page.loaded).toBe('?time=16.5&at=0,0');
    commands.run('url time=7,25 at=0,0');
    expect(page.loaded).toBe('?time=7.25&at=0,0');
    commands.run('url time=22 at=0,0'); // the clock keeps Swedish time through the night (#1677)
    expect(page.loaded).toBe('?time=22&at=0,0');
    page.loaded = undefined;
    for (const hour of ['16:75', '24.5', 'dusk'])
      expect(commands.execute(`url time=${hour}`), hour).toMatchObject({ ok: false, code: 'usage' });
    expect(page.loaded).toBeUndefined();
  });

  it('refuses a lab id no experiment has, and takes the known ones in any case', () => {
    const { commands, page } = setup('');
    expect(commands.run('url lab=grian')).toContain('No lab experiment called grian.');
    expect(commands.execute('url lab=donuts,nope')).toMatchObject({ ok: false, code: 'usage' });
    expect(page.loaded).toBeUndefined();
    commands.run('url lab=Donuts,hello at=0,0');
    expect(page.loaded).toBe('?lab=Donuts,hello&at=0,0');
  });

  it('writes a clock time as a short hour, and says key= removes a parameter it refuses a value for', () => {
    const { commands, page } = setup('');
    commands.run('url time=16:20 at=0,0');
    expect(page.loaded).toBe('?time=16.3334&at=0,0');
    // every minute of the day reads back as itself, as the day clock floors it
    for (let m = 0; m < 24 * 60; m++) {
      const h = Number(hourValue(m / 60));
      expect(Math.floor(h * 60 + 1e-6)).toBe(m);
    }
    expect(commands.run('url cycle=on')).toContain('cycle takes off, not on. cycle= removes it.');
  });

  it('takes a key in any case, and writes it as the game reads it', () => {
    const { commands, page } = setup('');
    commands.run('url cloudquality=low at=0,0');
    expect(page.loaded).toBe('?cloudQuality=low&at=0,0');
  });

  it('does not offer a parameter already on the line', () => {
    const { commands } = setup('');
    expect(commands.complete('url clouds=clear cl')).toEqual([
      'clock-runs=off',
      'clock-runs=on',
      'cloudQuality=high',
      'cloudQuality=low',
      'cloudSeed=',
      'cloudSoft=',
    ]);
  });

  it('takes a value from a set in any case, and any value for a parameter the game only looks for', () => {
    const { commands, page } = setup('');
    commands.run('url clouds=CLEAR dev=true at=0,0');
    expect(page.loaded).toBe('?clouds=clear&dev=true&at=0,0');
  });

  it('names every parameter and its values in help, and what loading the page again costs', () => {
    const help = setup('').commands.run('help url');
    expect(help).toContain('  - veg (optional): low|medium|high (');
    expect(help).toContain('  - lod (optional): near|medium|far (');
    expect(help).toContain('  - lights (optional): auto|on|off (');
    expect(help).toMatch(/\n {2}- at \(optional\): [^|\n]+\n/); // a free one: what it does, no words
    expect(help).toContain('on foot: the car, your money and the stars are as at a new start');
  });
});

describe('refuseSavesFromLinks', () => {
  // stand-ins that say what ran: the hook goes by the command's name and its first word
  const setup = () => {
    const commands = new Commands();
    refuseSavesFromLinks(commands);
    for (const name of ['settings', 'macro', 'go', 'talk-forget', 'talk-fresh'])
      commands.register(name, { help: name, run: a => `ran ${name} ${a.join(' ')}` });
    return commands;
  };

  it("refuses a link's settings and its macro add and remove, which would outlast the visit", () => {
    const commands = setup();
    for (const line of ['settings volume 0', 'macro add x go torget', 'macro REMOVE x'])
      expect(commands.execute(line, 'url'), line).toMatchObject({ ok: false });
  });

  it("refuses a link's talk-forget, which erases what is saved, but not talk-fresh", () => {
    const commands = setup();
    expect(commands.execute('talk-forget', 'url')).toMatchObject({ ok: false });
    expect(commands.execute('talk-fresh pastorn', 'url')).toMatchObject({ ok: true });
  });

  it('lets a link run a macro and any other command', () => {
    const commands = setup();
    expect(commands.execute('macro hagabanan', 'url')).toMatchObject({ ok: true });
    expect(commands.execute('go torget', 'url')).toMatchObject({ ok: true });
  });

  it('leaves the same lines alone when typed', () => {
    expect(setup().execute('settings volume 0')).toMatchObject({ ok: true, text: 'ran settings volume 0' });
  });
});

describe('urlParams', () => {
  // a `.get`, `.getAll` or `.has` with a quoted key in the game's, the world's and the lab's code reads the URL: one added
  // there and not to the list is refused by `url` until someone types it and finds out. A key built at runtime or
  // passed in a variable isn't seen
  const sources = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? sources(join(dir, e.name)) : /\.(ts|svelte)$/.test(e.name) ? [join(dir, e.name)] : [],
    );
  const NOT_URL = new Set(['src/game/url-commands.ts']); // its own `keysGiven.has('at')`, of the keys it was given

  it('lists every parameter the code reads', () => {
    const read = new Set<string>();
    for (const file of ['src/game', 'src/world', 'src/lab'].flatMap(sources)) {
      if (NOT_URL.has(file)) continue;
      for (const m of readFileSync(file, 'utf8').matchAll(/\.(?:get|getAll|has)\(['"]([\w-]+)['"]\)/g)) read.add(m[1]);
    }
    const listed = new Set(urlParams([]).map(p => p.key));
    expect([...read].filter(k => !listed.has(k))).toEqual([]);
    expect(read.size).toBeGreaterThan(10); // the scan found the reads at all
  });

  // the settings are read by `.get(setting.id)`, which the scan above can't see
  it('lists the pause menu settings under their ids, a switch with on and off', () => {
    const byKey = new Map(urlParams([]).map(p => [p.key, p]));
    for (const s of Object.values(SETTINGS)) expect(byKey.has(s.id)).toBe(true);
    expect(byKey.get(SETTINGS.OUTLINES.id)?.values).toEqual(['on', 'off']);
    expect(byKey.get(SETTINGS.LOOK_SPEED.id)?.values).toBeUndefined();
  });

  // the older ?grain=on, from when the grain was a lab experiment, now names the grain's switch, so old links still work
  it('lists ?grain= as the film grain setting, on or off', () => {
    expect(urlParams([]).find(p => p.key === 'grain')?.values).toEqual(['on', 'off']);
  });

  // a setting's id can't be another parameter's name (settings.svelte.ts), and now they share one list
  it('lists each key once', () => {
    const keys = urlParams([]).map(p => p.key.toLowerCase());
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });

  it('refuses a slider setting that is not a number or is out of its range, before loading the page again', () => {
    const { commands, page } = setup('');
    const { min, max } = SETTINGS.LOOK_SPEED;
    expect(commands.run('url look-speed=abc')).toContain('a number');
    expect(commands.run(`url look-speed=${max + 1}`)).not.toContain('Loading');
    expect(page.loaded).toBeUndefined();
    commands.run(`url look-speed=${String(min).replace('.', ',')}`);
    expect(page.loaded).toBe(`?look-speed=${min}&at=10,-20,1.57,0`);
  });

  it('loads the page again with a setting, and refuses a value a switch does not take', () => {
    const { commands, page } = setup('?dev');
    commands.run('url outlines=off');
    expect(page.loaded).toBe('?dev&outlines=off&at=10,-20,1.57,0');
    expect(setup('').commands.run('url outlines=maybe')).toContain('outlines takes on, off, not maybe.');
  });
});
