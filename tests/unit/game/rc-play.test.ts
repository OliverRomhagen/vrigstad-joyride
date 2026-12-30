import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { RcActivity, RcPlay } from '#game/rc-play';
import {
  type ChoiceField,
  choiceOf,
  type ModeSetup,
  type SetupValues,
  setupLine,
  shownOptions,
} from '#game/sim/mode-setup';
import { TORGET_RINGS } from '#game/sim/ring-course';
import { ToyKind } from '#game/sim/toy-kinds';
import { DEFAULT_BUILDS, type ToyBuild, ToyMotion, ToySlot, VARIANT_BUILDS } from '#game/sim/toy-parts';
import { specFor } from '#game/sim/vehicle-spec';
import type { OwnBuild } from '#game/toy-builds-store';
import { toyStatRows } from '#game/toy-workshop';

// the toys as rc play uses them, recording what it asks; one build of yours, a glider, and any `more`
function setUp(started = true, more: readonly OwnBuild[] = []) {
  const did: string[] = [],
    applied: { kind: ToyKind; build: ToyBuild }[] = [],
    stood: number[][] = [],
    opened: { setup: ModeSetup; values: SetupValues }[] = [],
    own: OwnBuild[] = [{ id: 'own-1', name: 'Mitt bygge 1', build: VARIANT_BUILDS.GLIDER.build }, ...more];
  const carBase = specFor('rc');
  let baseReads = 0;
  const rc = {
    get carBase() {
      baseReads++;
      return carBase;
    },
    steering: null as ToyKind | null,
    building: null as ToyKind | null,
    lent: true,
    readyAt: (kind: ToyKind) => {
      did.push('ready ' + kind);
      return { x: 1, z: 2, h: 3 };
    },
    take: (kind: ToyKind) => {
      rc.steering = kind;
      did.push('take ' + kind);
      return true;
    },
    applyBuild: (kind: ToyKind, build: ToyBuild) => {
      applied.push({ kind, build });
      return true;
    },
    putDown: () => {
      rc.steering = null;
    },
    giveBack: () => {
      rc.steering = null;
      rc.lent = false;
      did.push('give back');
    },
  };
  const commands = new Commands(),
    play = new RcPlay({
      commands,
      rc: rc as never, // the stand-in has only what rc play uses
      builds: { list: () => own, byId: id => own.find(b => b.id === id) },
      records: { best: id => (id === 'rings.torget-trial' ? 48.5 : null) },
      game: { started, inCar: false },
      standAt: (x, z, h) => {
        stood.push([x, z, h]);
      },
      openSetup: (setup, values) => {
        opened.push({ setup, values });
        return true;
      },
    });
  const run = (line: string) => commands.execute(line, 'panel');
  return { play, rc, did, applied, stood, opened, run, carBase, baseReads: () => baseReads };
}

describe('the RC toys: rc play', () => {
  it('stands you behind the toy with its build on, takes its remote, and runs its challenge while you steer it', () => {
    const t = setUp(),
      out = t.run('rc play car standard torget-trial');
    expect(out.ok).toBe(true);
    expect(t.did).toEqual(['ready car', 'take car']);
    expect(t.applied).toEqual([{ kind: ToyKind.CAR, build: DEFAULT_BUILDS.RC_CAR }]);
    expect(t.stood).toEqual([[1, 2, 3]]);
    expect(t.play.challengeOn(ToyKind.CAR)).toBe(true);
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(false);
  });

  it('throws the plane towards the first ring, free roam or not, not along its stand', () => {
    const t = setUp(),
      ring = TORGET_RINGS.rings[0]!,
      towards = Math.atan2(ring.x - 1, 2 - ring.z);
    t.run('rc play plane standard free');
    t.run('rc play plane standard torget-rings');
    expect(t.stood).toEqual([
      [1, 2, towards],
      [1, 2, towards],
    ]);
  });

  it('runs no challenge for free roam, nor once the remote is put down, even when another toy is taken by hand', () => {
    const t = setUp();
    t.run('rc play plane glider free');
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(false);
    t.run('rc play plane own-1 torget-rings');
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(true);
    t.rc.putDown();
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(false);
    t.rc.take(ToyKind.PLANE); // taken at the stand by hand: roaming, as it always was
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(false);
  });

  it('runs a challenge a mode set up once its remote is taken by hand, and forgets it for another toy', () => {
    const t = setUp();
    t.play.ready(ToyKind.PLANE); // go ringbanan: beside the plane, its remote not taken yet
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(false);
    t.rc.take(ToyKind.PLANE);
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(true);
    t.rc.putDown();
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(false);
    t.play.ready(ToyKind.PLANE);
    t.rc.take(ToyKind.CAR);
    expect(t.play.challengeOn(ToyKind.CAR)).toBe(false);
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(false);
  });

  it('leaves a challenge a mode set up with rc off, or go rc, before its remote is taken', () => {
    const t = setUp();
    t.play.ready(ToyKind.PLANE); // go ringbanan
    expect(t.run('rc off')).toMatchObject({ ok: true });
    t.rc.take(ToyKind.PLANE);
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(false);
    t.rc.putDown();
    expect(t.run('rc off')).toMatchObject({ ok: false, code: 'not-on' }); // nothing left to leave
    t.play.ready(ToyKind.PLANE);
    t.play.forget(); // go rc
    t.rc.take(ToyKind.PLANE);
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(false);
  });

  it("refuses a build for another toy, an unknown toy, another toy's challenge, and before Start", () => {
    const t = setUp();
    expect(t.run('rc play car glider free')).toMatchObject({ ok: false, code: 'no-such-build' });
    expect(t.run('rc play heli own-1 free')).toMatchObject({ ok: false, code: 'no-such-build' });
    expect(t.run('rc play boat standard free')).toMatchObject({ ok: false, code: 'no-such-toy' });
    expect(t.run('rc play car standard torget-rings')).toMatchObject({ ok: false, code: 'no-such-activity' });
    expect(t.did).toEqual([]);
    expect(setUp(false).run('rc setup')).toMatchObject({ ok: false, code: 'not-started' });
  });

  it("opens Lillebror's screen, whose Start line plays what it shows", () => {
    const t = setUp();
    expect(t.run('rc setup').ok).toBe(true);
    const { setup, values } = t.opened[0]!;
    expect(setupLine(setup, values)).toBe('rc play plane standard torget-rings');
    // the car picked: its own builds and its challenge, with your best time
    const car = { ...values, toy: ToyKind.CAR },
      [, build, activity] = setup.fields as ChoiceField[];
    expect(shownOptions(build!, car).map(o => o.id)).toEqual(['standard', 'fan-buggy']);
    expect(shownOptions(activity!, car).map(o => o.id)).toEqual(['free', 'torget-trial']);
    expect(shownOptions(activity!, car)[1]!.hint).toMatch(/Best 48\.5 s/);
    expect(setupLine(setup, car)).toBe('rc play car standard free'); // the plane's rings, hidden now, fall back to free roam
    expect(t.run(setupLine(setup, car)).ok).toBe(true);
    // the Swedish names marked so for a screen reader: the toys, the challenges and your builds, not the English ones
    const [toy] = setup.fields as ChoiceField[],
      langOf = (f: ChoiceField, id: string) => f.options.find(o => o.id === id)?.lang;
    expect(toy!.options.every(o => o.lang === 'sv')).toBe(true);
    expect(langOf(activity!, 'torget-trial')).toBe('sv');
    expect(langOf(activity!, 'free')).toBeUndefined();
    expect(langOf(build!, 'own-1')).toBe('sv');
    expect(langOf(build!, 'standard')).toBeUndefined();
  });

  it("shows a card for the toy picked, with its build's numbers against the standard one", () => {
    const setup = setUp().play.setup(),
      card = (values: SetupValues) => setup.preview!(values).card!;
    const plane = card({ toy: ToyKind.PLANE, build: 'standard', activity: RcActivity.FREE });
    expect(plane.label).toBe('RC-plan');
    expect(plane.traits?.[0]).toBe('Flies');
    expect(plane.rows.map(r => r.label)).toEqual(['Climb', 'Slowest glide', 'Weight']);
    expect(plane.rows.every(r => r.from === r.to)).toBe(true); // its own build: nothing to compare
    expect(plane.against).toBeUndefined();
    const glider = card({ toy: ToyKind.PLANE, build: 'own-1', activity: RcActivity.FREE });
    expect(glider.against).toBe('Against the standard build');
    expect(glider.rows.some(r => r.from !== r.to)).toBe(true);
    const car = card({ toy: ToyKind.CAR, build: 'own-1', activity: RcActivity.FREE }); // a glider doesn't fit the car: its own
    expect(car.label).toBe('RC-bil');
    expect(car.rows.map(r => r.label)).toEqual(['Top speed', 'Pull', 'Weight']);
    expect(car.against).toBeUndefined();
  });

  it('gives the toys back to Lillebror with rc back, the challenge left too', () => {
    const t = setUp();
    t.run('rc play plane standard ' + TORGET_RINGS.id);
    expect(t.run('rc back')).toMatchObject({ ok: true });
    expect(t.did.at(-1)).toBe('give back');
    expect(t.play.challengeOn(ToyKind.PLANE)).toBe(false);
  });

  it('refuses rc back while Lillebror has the toys, leaving his car on its laps', () => {
    const t = setUp();
    t.rc.lent = false;
    expect(t.run('rc back')).toMatchObject({ ok: false, code: 'not-lent' });
    expect(t.did).toEqual([]);
  });

  it('tags the card with what the toy does and what its build carries: its guns, one or more, and missiles', () => {
    const { [ToySlot.RIGHT_MOUNT]: _right, ...oneGun } = DEFAULT_BUILDS.RC_PLANE,
      setup = setUp(true, [{ id: 'own-2', name: 'Mitt bygge 2', build: oneGun }]).play.setup(),
      traits = (toy: ToyKind, build: string) => setup.preview!({ toy, build, activity: RcActivity.FREE }).card!.traits;
    expect(traits(ToyKind.CAR, 'standard')).toEqual(['Drives']); // no guns, no missiles
    expect(traits(ToyKind.PLANE, 'standard')).toEqual(['Flies', '2 guns']);
    expect(traits(ToyKind.PLANE, 'own-2')).toEqual(['Flies', '1 gun']);
    expect(traits(ToyKind.HELI, 'standard')).toEqual(['Hovers', '2 guns', 'Missiles']);
    expect(traits(ToyKind.HELI, 'bare-heli')).toEqual(['Hovers']);
  });

  it("puts the car's rows on the parked car's own spec, as the build mode does", () => {
    const t = setUp(),
      setup = t.play.setup(),
      car = setup.preview!({ toy: ToyKind.CAR, build: 'standard', activity: RcActivity.FREE }).card!;
    expect(t.baseReads()).toBe(1); // the lab's carBase, not a spec of its own
    expect(car.rows).toEqual(toyStatRows(ToyMotion.ROLLS, t.carBase, DEFAULT_BUILDS.RC_CAR, DEFAULT_BUILDS.RC_CAR));
    setup.preview!({ toy: ToyKind.PLANE, build: 'standard', activity: RcActivity.FREE });
    expect(t.baseReads()).toBe(1); // a flying toy's rows have no car spec under them
  });

  it('lists your builds with the ready-made ones of the toy they fit', () => {
    const t = setUp();
    t.run('rc setup');
    const build = t.opened[0]!.setup.fields[1] as ChoiceField,
      plane = shownOptions(build, { toy: ToyKind.PLANE }).map(o => o.id);
    expect(plane).toContain('own-1');
    expect(shownOptions(build, { toy: ToyKind.HELI }).map(o => o.id)).not.toContain('own-1');
    expect(choiceOf(build, { toy: ToyKind.HELI, build: 'own-1' })).toBe('standard');
  });
});
