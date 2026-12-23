import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { registerPlayAs } from '#game/play-as';
import { Playable } from '#game/sim/playable';

/** The console over a page that plays `playingAs`; `reloads` holds whom it was loaded again as. */
function console_(playingAs: Playable) {
  const reloads: Playable[] = [];
  const c = new Commands();
  registerPlayAs(c, { playingAs, reloadAs: who => reloads.push(who) });
  return { c, reloads };
}

describe('play-as', () => {
  it('loads the page again as another character, telling the console it is going away', () => {
    const { c, reloads } = console_(Playable.YOU);
    expect(c.execute('play-as Conny')).toMatchObject({
      ok: true,
      reloads: true,
      text: 'Playing as Conny. Loading the page again…',
    });
    expect(reloads).toEqual(['conny']);
  });

  it('stays when you already play them', () => {
    const { c, reloads } = console_(Playable.KAPAREN);
    expect(c.execute('play-as kaparen')).not.toHaveProperty('reloads');
    expect(c.run('play-as kaparen')).toBe('You already play as Kaparen.');
    expect(reloads).toEqual([]);
  });

  it('refuses one that is no character', () => {
    const { c, reloads } = console_(Playable.YOU);
    expect(c.execute('play-as plat-pelle')).toMatchObject({ ok: false });
    expect(reloads).toEqual([]);
  });
});
