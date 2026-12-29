import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { LAB_EXPERIMENTS, LabFlags } from '#lab/flags';
import { registerLabCommands } from '#lab/lab-commands';

/** The console over a page that was loaded with `search`; `reloads` holds each query string it was loaded again with. */
function console_(search = '') {
  const reloads: string[] = [];
  const c = new Commands();
  registerLabCommands(c, {
    lab: LabFlags.fromSearch(search),
    search: () => search,
    at: () => '12.5,-3.0,0.60,0.34',
    reload: s => reloads.push(s),
  });
  return { c, reloads };
}

describe('lab commands', () => {
  it('lists every experiment with its state, name and cost', () => {
    const { c, reloads } = console_('?lab=hello');
    const lines = c.run('lab').split('\n');
    expect(lines).toHaveLength(LAB_EXPERIMENTS.length);
    expect(lines[0]).toBe('hello [on]: Hello lab. Cost: Nothing: logs one line, as the smallest example of a gate');
    expect(lines.find(l => l.startsWith('powers '))).toMatch(/^powers \[off\]: Powers as items: .*\. Cost: /);
    expect(reloads).toEqual([]);
  });

  it('switches one on or off by loading the page again where you stand, with the other parameters kept', () => {
    const { c, reloads } = console_('?dev&lab=hello&at=1,2');
    expect(c.run('lab on powers')).toBe('powers is on. Loading the page again…');
    expect(c.run('lab OFF Hello')).toBe('hello is off. Loading the page again…');
    expect(reloads).toEqual(['?dev&lab=hello,powers&at=12.5,-3.0,0.60,0.34', '?dev&at=12.5,-3.0,0.60,0.34']);
  });

  it('adds where you stand to an address without it', () => {
    const { c, reloads } = console_('?dev');
    c.run('lab on powers');
    expect(reloads).toEqual(['?dev&lab=powers&at=12.5,-3.0,0.60,0.34']);
  });

  it('tells the console the page is going away when it switches one, and not when it was already there', () => {
    const { c } = console_('?lab=hello');
    expect(c.execute('lab on powers')).toMatchObject({ ok: true, reloads: true });
    expect(c.execute('lab off hello')).toMatchObject({ ok: true, reloads: true });
    // the flags are the page's own, read at load, so the switches above leave hello on and powers off
    expect(c.execute('lab on hello')).not.toHaveProperty('reloads');
    expect(c.execute('lab off powers')).not.toHaveProperty('reloads');
  });

  it('leaves the page alone when the experiment is already there', () => {
    const { c, reloads } = console_('?lab=hello');
    expect(c.run('lab on hello')).toBe('hello is already on.');
    expect(c.run('lab off powers')).toBe('powers is already off.');
    expect(reloads).toEqual([]);
  });

  it('names the known ids for one it does not know, and shows the usage for a missing id or another word', () => {
    const { c, reloads } = console_();
    // whether the ids are listed too depends on how many experiments there are (command-args.ts lists 8 at most)
    expect(c.run('lab on warp')).toMatch(
      /^No experiment called warp\. (Pick one of: [^.]+\. )?Usage: lab on <experiment>$/,
    );
    expect(c.run('lab on')).toBe('experiment is missing. Usage: lab on <experiment>');
    expect(c.run('lab rc')).toBe('No subcommand called rc. Usage: lab [on|off <experiment>]');
    expect(reloads).toEqual([]);
  });

  it('completes on, off and the ids with Tab', () => {
    const { c } = console_();
    expect(c.complete('lab ')).toEqual(['off', 'on']);
    expect(c.complete('lab on po')).toEqual(['powers']);
    expect(c.complete('lab off ')).toEqual(LAB_EXPERIMENTS.map(e => e.id).sort());
  });

  it('explains itself', () => {
    const { c } = console_();
    expect(c.run('help lab')).toContain('lab on <experiment>: switch an experiment on, and load the page again');
    expect(c.usageFor('lab on ')).toBe('lab on <experiment>');
  });
});
