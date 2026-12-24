import { describe, expect, it } from 'vitest';
import { Commands, refuse } from '#game/commands';
import { INTERACTION_RANK, type Interaction, Interactions, type Offer } from '#game/interactions';

// a list with a cat and a car in reach, which overlap, and the commands they run, recording what E ran
function setUp(reach = { on: true }) {
  const list = new Interactions({ canReach: () => reach.on }),
    commands = new Commands(),
    ran: string[] = [],
    shown: string[] = [];
  for (const name of ['pet-cat', 'enter'])
    commands.register(name, {
      help: 'a stand-in',
      run: () => {
        ran.push(name);
        return 'done';
      },
    });
  const at = (rank: number, offer: Offer | null, reaches = true): Interaction => ({
    rank,
    reaches,
    offer: () => offer,
  });
  const press = () =>
    list.press(
      line => commands.execute(line, 'input'),
      o => void shown.push(o.text),
    );
  return { list, commands, ran, shown, at, press };
}

describe('Interactions', () => {
  it('offers the first in rank order, whatever order they were added in, and E runs that same one', () => {
    const t = setUp();
    t.list.add(t.at(INTERACTION_RANK.CAR, { label: 'Steal the Volvo', run: 'enter' }));
    t.list.add(t.at(INTERACTION_RANK.CAT, { label: 'Pet the cat', run: 'pet-cat' }));
    expect(t.list.top?.label).toBe('Pet the cat');
    t.press();
    expect(t.ran).toEqual(['pet-cat']);
  });

  it('passes over one with nothing to offer, and one that reaches while nothing is in reach', () => {
    const reach = { on: false },
      t = setUp(reach);
    t.list.add(t.at(INTERACTION_RANK.CAT, null), t.at(INTERACTION_RANK.CAR, { label: 'Steal it', run: 'enter' }));
    t.list.add(t.at(INTERACTION_RANK.INSIDE, { label: 'Go outside', run: 'pet-cat' }, false));
    expect(t.list.top?.label).toBe('Go outside');
    t.list.add(t.at(INTERACTION_RANK.WAND, null));
    reach.on = true;
    expect([...t.list.offers()].map(o => o.label)).toEqual(['Go outside', 'Steal it']);
  });

  it('shows a refusal as E’s reason, and runs nothing for an offer without a command', () => {
    const t = setUp();
    t.commands.register('knock', { help: 'a stand-in', run: () => refuse('no-door', 'No door.') });
    t.list.add(t.at(INTERACTION_RANK.KIOSK_BACK, { label: 'Knock', run: 'knock' }));
    t.list.add(t.at(INTERACTION_RANK.CAR, { label: 'Steal it', run: 'enter' }));
    t.press();
    expect(t.shown).toEqual(['No door.']);
    expect(t.ran).toEqual([]);
    const waiting = setUp();
    waiting.list.add(waiting.at(INTERACTION_RANK.KIOSK_BACK, { label: 'Someone’s coming…', noKey: true }));
    waiting.list.add(waiting.at(INTERACTION_RANK.CAR, { label: 'Steal it', run: 'enter' }));
    waiting.press();
    expect(waiting.ran).toEqual([]); // she's coming: E waits, rather than take the car behind
  });

  it('tries one that falls through first, and on its refusal goes on quietly to the next, which the prompt shows', () => {
    const t = setUp();
    let buys = false;
    t.commands.register('skroten', {
      help: 'a stand-in',
      run: () => (buys ? 'offer' : refuse('wont-buy', 'He says why himself.')),
    });
    t.list.add(t.at(INTERACTION_RANK.SKROTEN, { label: '', run: 'skroten', fallThrough: true }, false));
    t.list.add(t.at(INTERACTION_RANK.EXIT, { label: 'Get out', run: 'enter' }, false));
    expect(t.list.top?.label).toBe('Get out');
    t.press();
    expect(t.ran).toEqual(['enter']);
    expect(t.shown).toEqual([]);
    buys = true;
    t.press();
    expect(t.ran).toEqual(['enter']); // he made his offer: E stops there
  });

  it('gives E to the nearer of two spots whose reaches overlap, whatever their ranks (#2219)', () => {
    const t = setUp(),
      at = { gate: 1.2, toy: 0.8 };
    t.list.add({
      rank: INTERACTION_RANK.GATEWAY,
      offer: () => ({ label: 'Borrow the toys', run: 'pet-cat', mark: 'gateway:rc', distM: at.gate }),
    });
    t.list.add({
      rank: INTERACTION_RANK.REMOTE_TOY,
      offer: () => ({ label: 'Drive the RC car', run: 'enter', distM: at.toy }),
    });
    t.list.add(t.at(INTERACTION_RANK.DOG, { label: 'Pet Bulten', run: 'enter' }));
    expect([...t.list.offers()].map(o => o.label)).toEqual(['Drive the RC car', 'Borrow the toys', 'Pet Bulten']);
    t.press();
    expect(t.ran).toEqual(['enter']);
    at.toy = 1.6; // well past the gateway: it takes E back
    expect(t.list.top?.label).toBe('Borrow the toys');
  });

  it('keeps E on the spot that has it until another is clearly nearer, so the edge between them does not flicker', () => {
    const t = setUp(),
      at = { a: 1, b: 1.2 };
    t.list.add({ rank: INTERACTION_RANK.GATEWAY, offer: () => ({ label: 'A', mark: 'a', distM: at.a }) });
    t.list.add({ rank: INTERACTION_RANK.PLACE, offer: () => ({ label: 'B', mark: 'b', distM: at.b }) });
    expect(t.list.top?.label).toBe('A');
    at.b = 0.9; // a step nearer B, not enough
    expect(t.list.top?.label).toBe('A');
    at.b = 0.6;
    expect(t.list.top?.label).toBe('B');
    at.b = 0.8; // and back a little: B keeps it
    expect(t.list.top?.label).toBe('B');
  });
});
