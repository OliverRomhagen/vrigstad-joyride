import { describe, expect, it } from 'vitest';
import { Commands, type Outcome, refuse } from '#game/commands';
import { HorsesLab } from '#game/horses-lab';
import { Interactions } from '#game/interactions';
import { HorseState } from '#game/sim/horses';

const DT = 1 / 60;
const BY_FENCE = { x: -443.6, z: 410 }; // a step outside the paddock's east fence (horses.test.ts)

function setUp(at: { x: number; z: number } | null) {
  let you = at,
    no: Outcome | undefined;
  const commands = new Commands(),
    interactions = new Interactions({ canReach: () => true }),
    toasts: string[] = [],
    lab = new HorsesLab({ you: () => you, commands, interactions, toast: m => toasts.push(m), refusal: () => no });
  return {
    lab,
    commands,
    interactions,
    toasts,
    moveTo: (p: { x: number; z: number } | null) => {
      you = p;
    },
    refuseAll: (o: Outcome) => {
      no = o;
    },
  };
}

describe('the horses lab', () => {
  it('offers nothing, and refuses to pet, with no horse in reach', () => {
    const { commands, interactions } = setUp({ x: -400, z: 380 });
    expect(interactions.top).toBeNull();
    const out = commands.execute('pet-horse', 'input');
    expect(out).toMatchObject({ ok: false, code: 'not-in-reach' });
  });

  it('refuses to pet as E’s own commands do, knocked flat or with a menu open, with a horse in reach', () => {
    const { lab, commands, toasts, refuseAll } = setUp(BY_FENCE);
    for (let t = 0; t < 25; t += DT) lab.step(DT);
    refuseAll(refuse('menu-open', 'Close the menu first.'));
    expect(commands.execute('pet-horse', 'input')).toMatchObject({ ok: false, code: 'menu-open' });
    expect(toasts).toEqual([]);
  });

  it('once a horse has come to the fence, E pets it by name: it nods, and you hear what you say to it', () => {
    const { lab, commands, interactions, toasts } = setUp(BY_FENCE);
    for (let t = 0; t < 25; t += DT) lab.step(DT);
    const k = lab.herd.curious!;
    expect(interactions.top).toMatchObject({ label: 'Pet ' + k.name, run: 'pet-horse' });
    const out = commands.execute('pet-horse', 'input');
    expect(out).toMatchObject({ ok: true, text: 'You pet ' + k.name + '.' });
    expect(k.petS).toBeGreaterThan(0);
    expect(k.state).toBe(HorseState.WATCH);
    expect(toasts).toHaveLength(1);
    expect(toasts[0]).toContain(k.barnName);
    expect(toasts[0]).not.toContain('{name}');
  });

  it('offers no pet while you ride', () => {
    const { lab, interactions, moveTo } = setUp(BY_FENCE);
    for (let t = 0; t < 25; t += DT) lab.step(DT);
    moveTo(null);
    expect(interactions.top).toBeNull();
  });
});
