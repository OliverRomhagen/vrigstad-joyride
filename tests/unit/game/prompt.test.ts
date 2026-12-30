import { describe, expect, it } from 'vitest';
import { NamedCharacter } from '#game/characters';
import { type Offer, PromptNoteKind } from '#game/interactions';
import { ActionPrompt, type ActionPromptDeps } from '#game/prompt';

// Node has no DOM: each element the prompt writes to is a stub holding what it sets
function setup(top: Offer | null, { coarse = false } = {}) {
  const ran: string[] = [],
    offers = { top }; // what E would do, which a test can change between draws
  const els = new Map<string, { hidden: boolean; innerHTML: string; textContent: string; addEventListener(): void }>();
  const $ = (id: string) => {
    if (!els.has(id)) els.set(id, { hidden: false, innerHTML: '', textContent: '', addEventListener() {} });
    return els.get(id) as unknown as HTMLElement;
  };
  const deps: ActionPromptDeps = {
    $,
    game: { inCar: false, pcar: null },
    places: { inside: null },
    wanted: { stars: 0, hideLeft: 0 },
    interactions: offers,
    coarse,
    remote: null,
    carName: () => 'car',
    esc: t => t.replace(/</g, '&lt;'),
    showWho() {},
    runSecond: line => void ran.push(line),
  };
  const prompt = new ActionPrompt(deps);
  prompt.update();
  const pr = els.get('prompt')!;
  return { prompt, html: () => pr.innerHTML, hidden: () => pr.hidden, ran, offers };
}

describe('ActionPrompt draws the first offer', () => {
  it('shows E and the label, escaped', () => {
    const t = setup({ label: 'Pet <b>', run: 'pet-cat' });
    expect(t.html()).toBe('<kbd>E</kbd>Pet &lt;b>');
    expect(t.hidden()).toBe(false);
  });

  it('hides for no offer and for a quiet one, and shows no E where E does nothing', () => {
    expect(setup(null).hidden()).toBe(true);
    expect(setup({ label: 'Get out', quiet: true, run: 'exit' }).hidden()).toBe(true);
    expect(setup({ label: 'Closed · opens 07:00', noKey: true }).html()).toBe('Closed · opens 07:00');
  });

  it('shows key notes on a keyboard only, and the bass box chip on touch only', () => {
    const o: Offer = {
      label: 'Get down',
      run: 'get-down',
      notes: [
        { kind: PromptNoteKind.KEYS, keys: ['Q'], text: 'Switch' },
        { kind: PromptNoteKind.BOX_MODE, text: 'Switch' },
      ],
    };
    expect(setup(o).html()).toBe('<kbd>E</kbd>Get down<span class="also"><kbd>Q</kbd>Switch</span>');
    expect(setup(o, { coarse: true }).html()).toBe(
      '<kbd>E</kbd>Get down<button type="button" class="build" data-box-mode>Switch</button>',
    );
  });

  it('offers B for who a character is beside their offer, before it on touch', () => {
    const o: Offer = {
      label: 'Talk to Plåt-Pelle',
      run: 'talk-pelle',
      notes: [{ kind: PromptNoteKind.WHO, who: NamedCharacter.PLAT_PELLE }],
    };
    const keys = setup(o);
    expect(keys.prompt.who).toBe(NamedCharacter.PLAT_PELLE);
    expect(keys.html().startsWith('<kbd>E</kbd>Talk to Plåt-Pelle<span class="also">')).toBe(true);
    expect(setup(o, { coarse: true }).html().startsWith('<button type="button" class="who"')).toBe(true);
    expect(setup({ label: 'Pet the cat', run: 'pet-cat' }).prompt.who).toBeNull();
  });

  it("offers an RC toy's build mode on B only when the offer has it (lab rc)", () => {
    const toy = setup({
      label: 'Drive the RC car',
      run: 'remote',
      notes: [{ kind: PromptNoteKind.BUILD, label: 'Bygg om' }],
    });
    expect(toy.prompt.offersBuild).toBe(true);
    expect(toy.html()).toContain('<span lang="sv">Bygg om</span>');
    expect(setup({ label: 'Pet the cat', run: 'pet-cat' }).prompt.offersBuild).toBe(false);
  });

  it('offers a second thing to do on B, or as a chip on touch, and B runs its line (#2217)', () => {
    const o: Offer = {
      label: 'Go outside',
      run: 'go-outside',
      notes: [{ kind: PromptNoteKind.SECOND, label: 'Look in the mirror', run: 'mirror' }],
    };
    const keys = setup(o);
    expect(keys.html()).toBe('<kbd>E</kbd>Go outside<span class="also"><kbd>B</kbd>Look in the mirror</span>');
    expect(keys.prompt.pressSecond()).toBe(true);
    expect(keys.ran).toEqual(['mirror']);
    expect(setup(o, { coarse: true }).html()).toBe(
      '<kbd>E</kbd>Go outside<button type="button" class="build" data-second>Look in the mirror</button>',
    );
    // gone from the offers since the last draw (you went outside): B runs nothing, before the prompt draws again
    const left = setup(o);
    left.offers.top = { label: 'Go inside the safehouse', run: 'hide' };
    expect(left.prompt.pressSecond()).toBe(false);
    expect(left.ran).toEqual([]);
    const none = setup({ label: 'Pet the cat', run: 'pet-cat' });
    expect(none.prompt.pressSecond()).toBe(false);
    expect(none.ran).toEqual([]);
  });
});
