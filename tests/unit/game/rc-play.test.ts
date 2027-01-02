import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { RcActivity, RcPlay } from '#game/rc-play';
import {
  type ChoiceField,
  choiceOf,
  type ModeSetup,
  type SetupValues,
  SketchMarkKind,
  SketchRoute,
  setupLine,
  shownOptions,
} from '#game/sim/mode-setup';
import { TORGET_RINGS } from '#game/sim/ring-course';
import { RANGE_M, ToyKind } from '#game/sim/toy-kinds';
import { DEFAULT_BUILDS, type ToyBuild, ToyMotion, ToySlot, VARIANT_BUILDS } from '#game/sim/toy-parts';
import { specFor } from '#game/sim/vehicle-spec';
import type { OwnBuild } from '#game/toy-builds-store';
import { toyStatRows } from '#game/toy-workshop';

// the toys as rc play uses them, recording what it asks; one build of yours, a glider, and any `more`; `peers` other
// players in your room, null outside the multiplayer lab
function setUp(started = true, more: readonly OwnBuild[] = [], peers: number | null = null) {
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
    lend: () => {
      if (!rc.lent) did.push('lend');
      rc.lent = true;
    },
    preview: (kind: ToyKind, build: ToyBuild) => {
      did.push('preview ' + kind);
      applied.push({ kind, build });
    },
    endPreview: () => {
      did.push('end preview');
    },
    spinWorkshop: (dx: number, dy: number) => {
      did.push(`spin ${dx} ${dy}`);
    },
    // the build mode as `rc build` opens it: what it opened on, and its `back`, for a test to close it with
    workshopOn: null as { kind: ToyKind; build: ToyBuild; back(tried: ToyBuild | null): void } | null,
    openWorkshop: (on: { kind: ToyKind; build: ToyBuild; back(tried: ToyBuild | null): void }) => {
      did.push('workshop ' + on.kind);
      rc.workshopOn = on;
      return true;
    },
  };
  let redraws = 0;
  const screen = { isBusy: false }; // another screen open: openSetup refuses
  const commands = new Commands(),
    play = new RcPlay({
      commands,
      rc: rc as never, // the stand-in has only what rc play uses
      builds: { list: () => own, byId: id => own.find(b => b.id === id) },
      records: { standings: id => (id === 'rings.torget-trial' ? [{ value: 48.5, who: null, at: null }] : []) },
      game: { started, ride: null },
      offFirst: () => 'Get out of the car first.',
      standAt: (x, z, h) => {
        stood.push([x, z, h]);
      },
      openSetup: (setup, values) => {
        if (screen.isBusy) return false;
        opened.push({ setup, values });
        setup.stage?.show(values); // as the real screen does, once it opens
        return true;
      },
      // one street through Torget, west to east, and one far off, outside every card's sketch
      world: {
        b: [],
        r: [
          { c: 0, n: '', p: [-200, 50, 200, 50] },
          { c: 0, n: '', p: [5000, 5000, 5100, 5000] },
        ],
        w: [],
      },
      peers: () => peers,
      redraw: () => {
        redraws++;
      },
    });
  const run = (line: string) => commands.execute(line, 'panel');
  return {
    play,
    rc,
    did,
    applied,
    stood,
    opened,
    screen,
    run,
    carBase,
    baseReads: () => baseReads,
    redraws: () => redraws,
  };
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
    const steering = setUp();
    steering.rc.take(ToyKind.CAR); // the screen frames a toy at its stand: not one in your hands
    expect(steering.run('rc setup')).toMatchObject({ ok: false, code: 'steering' });
    expect(steering.opened).toEqual([]);
  });

  it("opens Lillebror's screen, whose Start line plays what it shows", () => {
    const t = setUp();
    expect(t.run('rc setup').ok).toBe(true);
    const { setup, values } = t.opened[0]!;
    // the first time: the car to roam with, the easiest start
    expect(setupLine(setup, values)).toBe('rc play car standard free');
    // the car picked: its own builds and its challenge, with your best time
    const car = { ...values, toy: ToyKind.CAR, activity: 'torget-trial' },
      [, build, activity] = setup.fields as ChoiceField[];
    expect(shownOptions(build!, car).map(o => o.id)).toEqual(['standard', 'fan-buggy']);
    expect(shownOptions(activity!, car).map(o => o.id)).toEqual(['free', 'torget-trial']);
    expect(shownOptions(activity!, car)[1]!.detail).toBe('Best 48.5 s · par 60.0 s');
    // the plane picked: the car's trial, hidden now, falls back to free roam
    expect(setupLine(setup, { ...car, toy: ToyKind.PLANE })).toBe('rc play plane standard free');
    expect(shownOptions(activity!, { toy: ToyKind.PLANE })[1]!.detail).toBe('No time yet · par 45.0 s');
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
    expect(plane.rows.map(r => r.label)).toEqual(['Climb', 'Slowest glide', 'Ceiling', 'Weight']);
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

  it('borrows the toys from Lillebror for rc setup on its own, so his screen frames them at their stand', () => {
    const t = setUp();
    t.rc.lent = false;
    expect(t.run('rc setup').ok).toBe(true);
    expect(t.rc.lent).toBe(true);
    expect(t.did).toEqual(['lend', 'preview car']);
  });

  it('lends nothing for rc setup when another screen is open, leaving his car on its laps', () => {
    const t = setUp();
    t.rc.lent = false;
    t.screen.isBusy = true;
    expect(t.run('rc setup')).toMatchObject({ ok: false, code: 'screen-busy' });
    expect(t.rc.lent).toBe(false);
    expect(t.did).toEqual([]);
  });

  it('keeps the toys lent when rc setup is refused after they were lent already', () => {
    const t = setUp();
    t.screen.isBusy = true;
    expect(t.run('rc setup')).toMatchObject({ ok: false, code: 'screen-busy' });
    expect(t.rc.lent).toBe(true);
    expect(t.did).toEqual([]);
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
  it('offers the dogfight only to the plane in the multiplayer lab: greyed and refused alone, played with others', () => {
    const activityOf = (setup: ModeSetup) => setup.fields[2] as ChoiceField,
      ids = (t: ReturnType<typeof setUp>, toy: ToyKind) =>
        shownOptions(activityOf(t.play.setup()), { toy }).map(o => o.id);
    const off = setUp(); // no multiplayer: no dogfight to offer
    expect(ids(off, ToyKind.PLANE)).toEqual(['free', 'torget-rings']);
    expect(off.run('rc play plane standard dogfight')).toMatchObject({ ok: false, code: 'no-such-activity' });
    const alone = setUp(true, [], 0);
    expect(ids(alone, ToyKind.PLANE)).toEqual(['free', 'torget-rings', RcActivity.DOGFIGHT]);
    expect(ids(alone, ToyKind.CAR)).toEqual(['free', 'torget-trial']);
    const card = shownOptions(activityOf(alone.play.setup()), { toy: ToyKind.PLANE })[2]!;
    expect(card.unavailable).toMatch(/friends/i);
    expect(alone.run('rc play plane standard dogfight')).toMatchObject({ ok: false, code: 'alone' });
    expect(alone.did).toEqual([]);
    const withFriends = setUp(true, [], 2);
    expect(shownOptions(activityOf(withFriends.play.setup()), { toy: ToyKind.PLANE })[2]!.unavailable).toBeUndefined();
    const out = withFriends.run('rc play plane standard dogfight');
    expect(out.ok).toBe(true);
    expect(withFriends.did).toEqual(['ready plane', 'take plane']);
    expect(withFriends.play.challengeOn(ToyKind.PLANE)).toBe(false); // a dogfight runs no course
  });

  it("frames the toy picked with its build on the screen's stage, and lets the view go as it closes", () => {
    const t = setUp(),
      stage = t.play.setup().stage!;
    stage.show({ toy: ToyKind.PLANE, build: 'own-1' });
    stage.show({ toy: ToyKind.HELI, build: 'own-1' }); // a glider doesn't fit the helicopter: its own
    stage.spin(10, -4);
    stage.stop();
    expect(t.did).toEqual(['preview plane', 'preview heli', 'spin 10 -4', 'end preview']);
    expect(t.applied).toEqual([
      { kind: ToyKind.PLANE, build: VARIANT_BUILDS.GLIDER.build },
      { kind: ToyKind.HELI, build: DEFAULT_BUILDS.RC_HELI },
    ]);
    expect(t.redraws()).toBe(4); // the game is paused under the screen: each change drawn once
  });

  it("sketches each card's course over the streets round it: the rings in a loop, the signal's reach for free roam", () => {
    const setup = setUp().play.setup(),
      options = (toy: ToyKind) => shownOptions(setup.fields[2] as ChoiceField, { toy });
    const rings = options(ToyKind.PLANE)[1]!.sketch!;
    expect(rings.marks.filter(m => m.kind === SketchMarkKind.RING)).toHaveLength(TORGET_RINGS.rings.length);
    expect(rings.marks.filter(m => m.kind === SketchMarkKind.START)).toHaveLength(1);
    expect(rings.route).toBe(SketchRoute.LOOP);
    expect(rings.streets).toEqual([[-200, 50, 200, 50]]); // the street through Torget, not the one far off
    const roam = options(ToyKind.CAR)[0]!.sketch!;
    expect(roam.reach?.r).toBe(RANGE_M[ToyKind.CAR]);
    const round = options(ToyKind.HELI)[1]!.sketch!;
    expect(round.marks.map(m => m.kind)).toContain(SketchMarkKind.PICKUP);
    expect(round.marks.filter(m => m.kind === SketchMarkKind.DROP)).toHaveLength(3);
    expect(round.route).toBe(SketchRoute.NONE);
    // asked again, the same sketch: cut from the world once
    expect(options(ToyKind.PLANE)[1]!.sketch).toBe(rings);
  });
});

describe('the RC toys: rc build, Bygg om on the screen', () => {
  it('puts Bygg om beside the builds, running the picks under rc build', () => {
    const t = setUp(),
      setup = t.play.setup(),
      field = setup.fields.find(f => f.id === 'build') as ChoiceField;
    expect(field.action?.label).toBe('Bygg om');
    const values = { toy: ToyKind.PLANE, build: 'glider', activity: 'free' };
    expect(setupLine(setup, values, field.action!.command)).toBe('rc build plane glider free');
  });

  it('opens the build mode on the toy at its stand, from the build named', () => {
    const t = setUp(),
      out = t.run('rc build plane glider free');
    expect(out.ok).toBe(true);
    expect(t.did).toEqual(['ready plane', 'workshop plane']);
    expect(t.rc.workshopOn?.build).toEqual(VARIANT_BUILDS.GLIDER.build);
  });

  it('opens the screen again as it closes, with what Prova put on picked, or the build it started from', () => {
    const t = setUp();
    t.run('rc build plane glider rings');
    t.rc.workshopOn!.back(DEFAULT_BUILDS.RC_PLANE);
    expect(t.opened.at(-1)?.values).toEqual({ toy: ToyKind.PLANE, build: 'standard', activity: 'rings' });
    t.run('rc build plane standard rings');
    t.rc.workshopOn!.back(null);
    expect(t.opened.at(-1)?.values).toEqual({ toy: ToyKind.PLANE, build: 'standard', activity: 'rings' });
    t.run('rc build plane standard free');
    t.rc.workshopOn!.back(VARIANT_BUILDS.GLIDER.build); // the glider is also yours, own-1: the ready-made id comes first
    expect(t.opened.at(-1)?.values.build).toBe('glider');
  });

  it('refuses an unknown toy, a build for another toy, and while the build mode is open', () => {
    const t = setUp();
    expect(t.run('rc build boat standard').ok).toBe(false);
    expect(t.run('rc build car glider').ok).toBe(false);
    t.rc.building = ToyKind.CAR;
    expect(t.run('rc build car standard').ok).toBe(false);
    expect(t.did).toEqual([]);
  });
});
