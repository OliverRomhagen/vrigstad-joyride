import { describe, expect, it } from 'vitest';
import { GUN_BUILDS, GunSight, gunTraits } from '#game/sim/gun-builds';
import { type HomingSpec, lockHome, steerHome } from '#game/sim/homing';
import { HitKind, newHit, type Shot, ShotStep, type ShotWorld, stepShot, WEAPONS, WeaponId } from '#game/sim/shots';

const flat = { groundAt: () => 0 };
const GULD = WEAPONS.findIndex(w => w.id === WeaponId.GULDARTPUFFRA);
const SPEC: HomingSpec = { turnRadS: 3, coneRad: 0.5, reachM: 110, rangeReachM: 165, armedM: 2 };

// a pea at the origin, 1 m up, flying north (−z) at `speedMs`
const pea = (speedMs = 30): Shot => ({
  x: 0,
  y: 1,
  z: 0,
  vx: 0,
  vy: 0,
  vz: -speedMs,
  ageS: 0,
  weapon: GULD,
  bounced: 0,
  lifeS: 0,
  lying: false,
});
const world = (
  people: { x: number; z: number; scale: number; down?: boolean }[],
  cars: { x: number; z: number }[] = [],
) => ({
  ...flat,
  collide: () => false,
  people,
  cars: cars as never,
  passCar: null as unknown,
});

describe('homing', () => {
  it('comes with the super scope: the Guldärtpuffran’s, and any build with it', () => {
    expect(gunTraits(GUN_BUILDS[WeaponId.GULDARTPUFFRA]).homing).toEqual(SPEC);
    expect(WEAPONS.filter(w => gunTraits(GUN_BUILDS[w.id]).homing).map(w => w.id)).toEqual([WeaponId.GULDARTPUFFRA]);
    const pistol = GUN_BUILDS[WeaponId.ARTPUFFRA]!;
    expect(gunTraits({ ...pistol, sight: GunSight.SUPER }).homing).toEqual(SPEC);
    expect(gunTraits(pistol).homing).toBeUndefined();
  });

  it('locks onto the target nearest its line of flight, inside the cone and reach', () => {
    const ahead = { x: 3, z: -20, scale: 1 },
      wider = { x: 8, z: -20, scale: 1 },
      outside = { x: 20, z: -5, scale: 1 },
      far = { x: 0, z: -SPEC.reachM - 5, scale: 1 };
    const s = pea();
    lockHome(s, world([wider, outside, far, ahead]), SPEC);
    expect(s.home).toBe(ahead);
    lockHome(s, world([outside, far]), SPEC);
    expect(s.home).toBeNull();
  });

  it('skips people lying down and the car it left', () => {
    const car = { x: 0, z: -10 },
      w = world([{ x: 0, z: -15, scale: 1, down: true }], [car]);
    const s = pea();
    lockHome(s, w, SPEC, car);
    expect(s.home).toBeNull();
  });

  it('does not turn back to the car it left after a bounce, which a ricochet may still hit', () => {
    const car = { x: 0, z: -15, T: { lengthM: 4 } },
      w = world([], [car]);
    w.passCar = car;
    // it has bounced once already and dives at the ground just ahead: the next bounce locks on again
    const s = { ...pea(), y: 0.05, vy: -5, bounced: 1, lifeS: 0.5 }, // in flight, so only the bounce's lock runs
      out = newHit();
    for (let i = 0; i < 10 && s.bounced < 2; i++) stepShot(s, 1 / 60, w as unknown as ShotWorld, out);
    expect(s.bounced).toBe(2);
    expect(s.home).not.toBe(car);
    expect(w.passCar).toBe(car);
  });

  it('passes over a target too near and off its line to turn into, which it would loop round', () => {
    const near = { x: 2.3, z: -5.5, scale: 1 },
      s = pea();
    lockHome(s, world([near]), SPEC);
    expect(s.home).toBeNull();
  });

  it('keeps to the far board down its lane, past a near one just beside it', async () => {
    const { DOWN, rangeAt, rangeTargets } = await import('#game/sim/shooting-range');
    const boards = rangeTargets(),
      far = boards.find(b => b.distanceM === 95)!, // within SPEC's reach, with the 70 m board in the lane beside it
      from = rangeAt(far.acrossM, 0),
      s = pea();
    // standing in the 95 m lane, on the firing line, aiming down it
    s.x = from.x;
    s.z = from.z;
    s.vx = DOWN.x * 30;
    s.vz = DOWN.z * 30;
    lockHome(s, { ...world([]), boards: boards.map(({ x, z }) => ({ x, z, down: false })) }, SPEC);
    expect(s.home).toMatchObject({ x: far.x, z: far.z });
  });

  it("locks the board down your lane from the firing line, the far ones too, and aims at each one's own middle (#2690)", async () => {
    const { DOWN, rangeAt, rangeTargets } = await import('#game/sim/shooting-range');
    const boards = rangeTargets(),
      home = boards.map(({ x, z }) => ({ x, z, down: false }));
    for (const b of boards) {
      // on the firing line in its lane, aiming down it
      const from = rangeAt(b.acrossM, 0),
        s = pea();
      s.x = from.x;
      s.z = from.z;
      s.vx = DOWN.x * 30;
      s.vz = DOWN.z * 30;
      lockHome(s, { ...world([]), boards: home }, SPEC);
      expect(s.home).toMatchObject({ x: b.x, z: b.z });
      expect(s.homeUpM).toBeCloseTo(b.heightM - b.boardM / 2, 6);
    }
    const last = boards.find(b => b.distanceM === 150)!;
    expect(last.heightM - last.boardM / 2).toBeCloseTo(1.71, 2); // a 1 m board's middle is 1.6 m
    // a homing spec with no reach of its own for the range keeps to its reach there too: with the 150 m board past it,
    // it takes the 45 m one beside its line
    const from = rangeAt(last.acrossM, 0),
      s = pea();
    s.x = from.x;
    s.z = from.z;
    s.vx = DOWN.x * 30;
    s.vz = DOWN.z * 30;
    lockHome(s, { ...world([]), boards: home }, { ...SPEC, rangeReachM: undefined });
    const near = boards.find(b => b.distanceM === 45)!;
    expect(s.home).toMatchObject({ x: near.x, z: near.z });
  });

  it('skips a board knocked over, and lets go of one that falls while a pea flies at it', async () => {
    const { RANGE_X, RANGE_Z } = await import('#game/sim/shooting-range');
    // two boards down the range from a pea on its middle, flying south (+z): one on its line, one a little beside it
    const onLine = { x: RANGE_X, z: RANGE_Z + 40, down: true },
      beside = { x: RANGE_X + 4, z: RANGE_Z + 40, down: false },
      w = { ...world([]), boards: [onLine, beside] },
      s = pea();
    s.x = RANGE_X;
    s.z = RANGE_Z;
    s.vz = 30;
    lockHome(s, w, SPEC);
    expect(s.home).toBe(beside); // the one on its line is down
    onLine.down = false;
    lockHome(s, w, SPEC);
    expect(s.home).toBe(onLine);
    // it falls under the pea's next step: the pea flies on as it was, as past a target it missed
    onLine.down = true;
    s.lifeS = 1;
    stepShot(s, 1 / 60, w as unknown as ShotWorld, newHit());
    expect(s.home).toBeNull();
    expect(s.vx).toBe(0);
  });

  it('has no boards to lock onto without a physics world, which holds them', async () => {
    const { RANGE_X, RANGE_Z } = await import('#game/sim/shooting-range');
    const s = pea();
    s.x = RANGE_X;
    s.z = RANGE_Z;
    s.vz = 30;
    lockHome(s, world([]), SPEC);
    expect(s.home).toBeNull();
  });

  it('flies straight until armed, then turns no faster than its rate, keeping its speed', () => {
    const s = pea();
    s.home = { x: 4, z: -10 }; // 0.38 rad off: inside the cone
    s.homeUpM = 0;
    steerHome(s, flat, SPEC, 1 / 60);
    expect(s.vx).toBe(0); // not yet armed: it has flown nothing
    s.lifeS = 1;
    steerHome(s, flat, SPEC, 1 / 60);
    const turned = Math.atan2(s.vx, -s.vz);
    expect(turned).toBeGreaterThan(0);
    expect(turned).toBeLessThanOrEqual(SPEC.turnRadS / 60 + 1e-9);
    expect(Math.hypot(s.vx, s.vy, s.vz)).toBeCloseTo(30, 9);
  });

  it('lets go of a target that goes down', () => {
    const t = { x: 5, z: -10, down: false },
      s = pea();
    s.home = t;
    s.lifeS = 1;
    t.down = true;
    steerHome(s, flat, SPEC, 1 / 60);
    expect(s.home).toBeNull();
    expect(s.vx).toBe(0);
  });

  it('lets go of a target it has passed, rather than circle back to it', () => {
    const s = pea();
    s.home = { x: 1, z: 5 }; // behind it: it flies north (−z)
    s.lifeS = 1;
    steerHome(s, flat, SPEC, 1 / 60);
    expect(s.home).toBeNull();
    expect(s.vx).toBe(0);
  });

  it('locks onto a moving target on its line over one standing beside it', () => {
    const s = pea(),
      moose = { x: 0, z: -40, down: false },
      w = { ...world([{ x: 2, z: -20, scale: 1 }]), movers: [moose] };
    lockHome(s, w, SPEC);
    expect(s.home).toBe(moose);
  });

  it('flies a pea locked on a far board all the way to it, from the firing line and from 12 m behind it (#2690)', async () => {
    const { DOWN, rangeAt, rangeLocal, rangeTargets } = await import('#game/sim/shooting-range');
    const boards = rangeTargets(),
      far = boards.find(b => b.distanceM === 150)!,
      upM = far.heightM - far.boardM / 2;
    for (const backM of [0, 12]) {
      const from = rangeAt(far.acrossM, -backM),
        s = pea(WEAPONS[GULD].speedMs),
        w = { ...world([]), boards: boards.map(({ x, z }) => ({ x, z, down: false })) },
        out = newHit();
      s.x = from.x;
      s.z = from.z;
      s.y = 1.35; // a grown-up's muzzle
      s.vz = DOWN.z * WEAPONS[GULD].speedMs;
      s.vx = DOWN.x * WEAPONS[GULD].speedMs;
      // the boards meet a shot only through a physics world's cast, so without one it flies through: step it until it
      // is level with the board, and see where it is then
      let step: ShotStep = ShotStep.FLYING;
      for (let i = 0; i < 8 * 60 && step === ShotStep.FLYING && rangeLocal(s.x, s.z).downM < far.distanceM; i++)
        step = stepShot(s, 1 / 60, w as unknown as ShotWorld, out);
      expect(step).toBe(ShotStep.FLYING);
      expect(s.home).toMatchObject({ x: far.x, z: far.z });
      expect(rangeLocal(s.x, s.z).acrossM).toBeCloseTo(far.acrossM, 0);
      expect(Math.abs(s.y - upM)).toBeLessThan(0.08);
    }
  });

  it('lets a pea with no lock on the range go after its usual flight, as one in the village does', () => {
    const s = pea(WEAPONS[GULD].speedMs),
      out = newHit();
    s.y = 200; // high over flat ground with nothing in reach, so it meets nothing before it is gone
    s.vy = 0;
    let step: ShotStep = ShotStep.FLYING,
      t = 0;
    for (let i = 0; i < 8 * 60 && step === ShotStep.FLYING; i++, t += 1 / 60)
      step = stepShot(s, 1 / 60, world([]) as unknown as ShotWorld, out);
    expect(step).toBe(ShotStep.GONE);
    expect(t).toBeGreaterThan(3.9);
    expect(t).toBeLessThan(4.1);
  });

  it('sizes the turning circle from its own speed, a moving car’s included', () => {
    const near = { x: 5, z: -10, scale: 1 }, // 0.46 rad off and 11 m away: inside a 50 m/s shot's circle, not a 30 m/s one's
      slow = pea(),
      fast = pea();
    fast.vz = -50;
    lockHome(slow, world([near]), SPEC);
    lockHome(fast, world([near]), SPEC);
    expect(slow.home).toBe(near);
    expect(fast.home).toBeNull();
  });

  it('lands in the same place at 30 and 60 frames a second', () => {
    // a pea at its own muzzle speed homes on a moose well off its line, turning at its full rate most of the way, flies
    // through it (a shot meets a mover only through a physics world's cast), lets go once past and falls to the ground.
    // It turns every sub-step by the time stepped, so a 30 Hz frame's twice as many sub-steps land it where 60 Hz's do
    const land = (fps: number) => {
      const s = pea(WEAPONS[GULD].speedMs),
        w = { ...world([]), movers: [{ x: 12, z: -30, down: false }] },
        out = newHit();
      let step: string = ShotStep.FLYING;
      for (let i = 0; i < 4 * fps && step === ShotStep.FLYING; i++)
        step = stepShot(s, 1 / fps, w as unknown as ShotWorld, out);
      expect(step).toBe(ShotStep.HIT);
      expect(out.kind).toBe(HitKind.GROUND);
      return out;
    };
    const at60 = land(60),
      at30 = land(30);
    expect(at60.x).toBeGreaterThan(15); // it turned: a straight pea lands on x = 0
    // 10 cm, under half a sub-step (STEP_M): turning by the frame's time on each sub-step, or once a frame, puts it 1–5 m off
    expect(Math.hypot(at30.x - at60.x, at30.z - at60.z)).toBeLessThan(0.1);
  });

  describe('re-lock after a bounce', () => {
    // a pea in flight (so only the bounce's lock runs), tracking `home`, diving at the ground just ahead; steps until it
    // bounces and returns the hit of that step, with what it tracks after
    const bounceOnce = (w: ReturnType<typeof world>, home: { x: number; z: number } | null, weapon = GULD) => {
      const s: Shot = { ...pea(), y: 0.05, vy: -5, lifeS: 0.5, home, homeUpM: 0, weapon },
        out = newHit();
      for (let i = 0; i < 10 && !s.bounced; i++) stepShot(s, 1 / 60, w as unknown as ShotWorld, out);
      expect(s.bounced).toBe(1);
      return { out, s };
    };
    const far = { x: 1, z: -60, scale: 1 }; // what it tracked before, out of the world's lists: no bounce finds it again

    it('flags a bounce that locks onto a new target', () => {
      const next = { x: 0, z: -20, scale: 1 },
        { out, s } = bounceOnce(world([next]), far);
      expect(s.home).toBe(next);
      expect(out.reLocked).toBe(true);
    });

    it('flags a bounce that locks on where it tracked nothing', () => {
      const next = { x: 0, z: -20, scale: 1 };
      expect(bounceOnce(world([next]), null).out.reLocked).toBe(true);
    });

    it('does not flag a bounce that keeps the same target, or loses it', () => {
      const same = { x: 0, z: -20, scale: 1 },
        kept = bounceOnce(world([same]), same);
      expect(kept.s.home).toBe(same);
      expect(kept.out.reLocked).toBe(false);
      const lost = bounceOnce(world([]), far);
      expect(lost.s.home).toBeNull();
      expect(lost.out.reLocked).toBe(false);
    });

    it('does not flag the lock as it leaves, nor a step after a re-lock', () => {
      const next = { x: 0, z: -20, scale: 1 },
        s = pea(),
        out = newHit();
      out.reLocked = true; // left over from an earlier step
      stepShot(s, 1 / 60, world([next]) as unknown as ShotWorld, out);
      expect(s.home).toBe(next);
      expect(out.reLocked).toBe(false);
    });

    it('does not flag a bounce of a shot that does not home', () => {
      const granat = WEAPONS.findIndex(w => w.id === WeaponId.GRANAT),
        { out } = bounceOnce(world([{ x: 0, z: -20, scale: 1 }]), null, granat);
      expect(out.reLocked).toBe(false);
    });
  });

  it('hits a person standing well off its line, which a straight shot misses', () => {
    const person = { x: 6, z: -18, scale: 1 },
      w = world([person]),
      out = newHit(),
      s = pea();
    let step: string = ShotStep.FLYING;
    for (let i = 0; i < 120 && step === ShotStep.FLYING; i++) step = stepShot(s, 1 / 60, w as ShotWorld, out);
    expect(step).toBe(ShotStep.HIT);
    expect(out.kind).toBe('person');
  });
});
