import { describe, expect, it } from 'vitest';
import { Commands } from '../../../src/game/commands';
import { registerUrlCommand } from '../../../src/game/url-commands';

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
    const { commands, page } = setup('?lab=toon,cockpit');
    const list = commands.run('url').split('\n');
    expect(list[0]).toBe('Now: ?lab=toon,cockpit');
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
    expect(commands.complete('url deb')).toEqual(['debug=coords', 'debug=furniture', 'debug=streetscape']);
    expect(commands.complete('url cycle=off cloudSo')).toEqual(['cloudSoft=']);
  });
});
