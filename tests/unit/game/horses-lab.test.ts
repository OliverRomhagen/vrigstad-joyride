import { describe, expect, it } from 'vitest';
import { Commands, type Outcome, refuse } from '#game/commands';
import { HorsesLab } from '#game/horses-lab';
import { Interactions } from '#game/interactions';
import { HorseState } from '#game/sim/horses';
import type { RideControl } from '#game/sim/riding';

const DT = 1 / 60;
const BY_FENCE = { x: -443.6, z: 410 }; // a step outside the paddock's east fence (horses.test.ts)
const IN_PADDOCK = { x: -462, z: 420 }; // inside it, east of its middle

function setUp(at: { x: number; z: number } | null) {
  let you = at,
    no: Outcome | undefined;
  const commands = new Commands(),
    interactions = new Interactions({ canReach: () => true }),
    toasts: string[] = [],
    on: RideControl[] = [],
    lab = new HorsesLab({
      you: () => you,
      where: () => you ?? { x: 0, z: 0 },
      world: { collide: () => false, bounds: [-1100, -1100, 1500, 1250] },
      getOn: c => {
        on.push(c);
        you = null; // on its back you are no longer on foot
      },
      commands,
      interactions,
      toast: m => toasts.push(m),
      refusal: () => no,
    });
  return {
    lab,
    on,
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

  it('inside the paddock, offers to ride the horse in reach, and E gets you on it by name', () => {
    const { lab, commands, interactions, on, toasts } = setUp(IN_PADDOCK);
    for (let t = 0; t < 25; t += DT) lab.step(DT);
    const k = lab.herd.curious!;
    expect(interactions.top).toMatchObject({ label: 'Ride ' + k.name, run: 'ride-horse' });
    expect(commands.execute('ride-horse', 'input')).toMatchObject({ ok: true });
    expect(on).toHaveLength(1);
    expect(on[0]!.ride).toBe(k);
    expect(lab.herd.ridden).toBe(k);
    expect(lab.riding).toBe(on[0]);
    expect(toasts.at(-1)).toContain(k.barnName);
  });

  it('gets you on none from outside the fence, where E pets', () => {
    const { lab, commands, on } = setUp(BY_FENCE);
    for (let t = 0; t < 25; t += DT) lab.step(DT);
    expect(commands.execute('ride-horse', 'input')).toMatchObject({ ok: false, code: 'not-in-reach' });
    expect(on).toEqual([]);
  });

  it('on its back, offers to get off at a walk, and to jump off at a trot', () => {
    const { lab, commands, interactions } = setUp(IN_PADDOCK);
    for (let t = 0; t < 25; t += DT) lab.step(DT);
    commands.execute('ride-horse', 'input');
    const c = lab.riding!;
    expect(interactions.top).toMatchObject({ label: 'Get off', run: 'exit' });
    c.step(DT * 120, { ahead: 1, steer: 0, pace: 1 });
    expect(c.tooFastToStepOff).toBe(true);
    expect(interactions.top).toMatchObject({ label: 'Jump off', run: 'exit' });
    c.letGo();
    expect(lab.riding).toBeNull();
    expect(c.ride.v).toBe(0);
  });

  it('outside the paddock, gets you on a horse that is out there with you', () => {
    const { lab, commands, interactions, on, moveTo } = setUp(IN_PADDOCK);
    for (let t = 0; t < 25; t += DT) lab.step(DT);
    const k = lab.herd.curious!;
    lab.herd.takeUp(k);
    k.x = -470;
    k.z = 380; // out on the track, north of the gate
    lab.herd.letGo(k);
    moveTo({ x: -471, z: 381 });
    expect(interactions.top).toMatchObject({ label: 'Ride ' + k.name, run: 'ride-horse' });
    expect(commands.execute('ride-horse', 'input')).toMatchObject({ ok: true });
    expect(on.at(-1)!.ride).toBe(k);
    expect(commands.execute('ride-horse', 'input')).toMatchObject({ ok: false, code: 'already-driving' });
  });
});
