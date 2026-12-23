import { describe, expect, it } from 'vitest';
import { KioskSide } from '#game/cast/kiosk-keeper';
import type { Cat } from '#game/cats';
import { ActionPrompt, type ActionPromptDeps } from '#game/prompt';
import { newInventory } from '#game/sim/inventory';

// Node has no DOM: each element the prompt writes to is a stub holding what it sets
function setup({ catNear = false } = {}) {
  const els = new Map<string, { hidden: boolean; innerHTML: string; textContent: string; addEventListener(): void }>();
  const $ = (id: string) => {
    if (!els.has(id)) els.set(id, { hidden: false, innerHTML: '', textContent: '', addEventListener() {} });
    return els.get(id) as unknown as HTMLElement;
  };
  const remote = {
    steering: null,
    prompt: 'Drive the RC car',
    plate: null,
    rangePrompt: null,
    buildPrompt: 'Bygg om',
    openWorkshop: () => true,
  };
  const deps: ActionPromptDeps = {
    $,
    game: { started: true, inCar: false, onRoof: false, pcar: null, inventory: newInventory() },
    places: { inside: null },
    wanted: { stars: 0, hideLeft: 0 },
    menuOpen: false,
    coarse: false,
    inDriverSeat: false,
    hasDriverSeat: false,
    nearPlace: () => null,
    kioskSide: KioskSide.DAY,
    kioskBack: null,
    skrotenBuys: () => false,
    skrotenLiftRepairKr: () => null,
    skrotenDeals: () => false,
    nearOwner: () => false,
    nearDog: () => false,
    nearRange: () => false,
    wandOut: false,
    remote,
    nearCat: () => (catNear ? ({ owned: false, name: 'Misse' } as Cat) : null),
    nearestCar: () => null,
    catFirst: () => true,
    carName: () => 'car',
    esc: t => t,
    showWho() {},
  };
  const prompt = new ActionPrompt(deps);
  prompt.update();
  return { prompt, html: () => els.get('prompt')!.innerHTML };
}

describe('ActionPrompt beside an RC toy (lab rc)', () => {
  it('offers the build mode on B when it shows the toy', () => {
    const { prompt, html } = setup();
    expect(html()).toContain('Bygg om');
    expect(prompt.offersBuild).toBe(true);
  });

  it("doesn't offer it when the prompt offers something else, such as a cat beside the toy", () => {
    const { prompt, html } = setup({ catNear: true });
    expect(html()).toContain('Pet the cat');
    expect(prompt.offersBuild).toBe(false);
  });
});
