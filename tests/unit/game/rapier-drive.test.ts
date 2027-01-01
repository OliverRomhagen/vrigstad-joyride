import { describe, expect, it } from 'vitest';
import { type Car, DRIVING, NO_FLAT, RAM_MS, REVERSE_TOP_MS, TURBO_AT, TURBO_S, WATER_TOP_MS, WHEEL } from '#game/cars';
import { DMG_MAX } from '#game/health';
import {
  type DriveHost,
  donutShare,
  makeRapierDrive,
  type RapierDeps,
  SLIDE_LEAST_WALL_RAD,
  slideChargeBand,
  tightPullShare,
} from '#game/rapier-drive';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { registerCarTunables } from '#game/sim/car-tunables';
import { STEP_S } from '#game/sim/fixed-step';
import { drawnSlideShare, frontAxleAngle, limitYawRate, yawRate } from '#game/sim/handling';
import { newSegmentHit, PhysicsWorld, type PhysicsWorldOptions, type Rapier } from '#game/sim/physics-world';
import { RAPIER_DRIVE, registerRapierDriveTunables } from '#game/sim/rapier-drive-tunables';
import { burnout } from '#game/sim/sounds/tyres';
import { Tunables } from '#game/sim/tunables';
import { noMods } from '#game/sim/upgrades';
import { Surface } from '#world/data';
import { Decks } from '#world/decks';
import { BoundaryKind } from '#world/plot-boundaries';
import { TreeTrunks } from '#world/tree-trunks';
import { makeWorld } from '../world/fixture';

// the engine as main.ts gets it: loaded once, initialised, then handed to the drive
const R = (await import('@dimforge/rapier3d-compat')).default as unknown as Rapier;
await R.init();

// A bare Rapier world in place of the shared PhysicsWorld: gravity and a large flat ground at y = 0, and the shared
// world's externally-driven-car flag as a no-op (there are no kinematic cars here).
function makeHost(halfM = 200): DriveHost {
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = STEP_S;
  const ground = world.createRigidBody(R.RigidBodyDesc.fixed());
  world.createCollider(R.ColliderDesc.cuboid(halfM, 1, halfM).setTranslation(0, -1, 0), ground);
  return { world, setDynamicDriven: () => {} };
}

// A car with the numbers the Rapier model reads, and no more: the test world has no game behind it.
const car = () =>
  ({
    x: 0,
    z: 0,
    h: 0,
    vh: 0,
    v: 0,
    st: 0,
    thr: 0,
    slip: 0,
    mods: noMods(),
    parts: {},
    dmg: 0,
    flat: NO_FLAT,
    limiterOff: false,
    T: {
      lengthM: 4.6,
      widthM: 1.7,
      acc: 7,
      max: 38,
      off: 0.5,
      handling: { wheelbaseM: 2.8, rearAxleM: 1.35 },
    },
  }) as unknown as Car; // test-only: the fields the Rapier model doesn't read are left out

const flat: RapierDeps = { heightAt: () => 0, bounds: [-50, -50, 50, 50], surfaceAt: () => Surface.ASPHALT };
// a wider world for the long driving scenarios, which would otherwise reach the edge
const wide: RapierDeps = { ...flat, bounds: [-300, -300, 300, 300] };
const onSurface = (sf: Surface): RapierDeps => ({ ...wide, surfaceAt: () => sf });
const makeRig = (deps: RapierDeps = flat) => {
  const host = makeHost();
  return { drive: makeRapierDrive(R, host, deps), host };
};
type Rig = ReturnType<typeof makeRig>;

// One fixed step as the game runs it: the drive updates the vehicle controller, then the shared world steps once.
const tick = (rig: Rig, c: Car, thr: number, steer: number, brake: boolean) => {
  rig.drive.step(c, thr, steer, brake, STEP_S);
  rig.host.world.step();
};

// Runs the model for `seconds` at 60 frames a second, the way the loop does.
function run(rig: Rig, c: Car, thr: number, steer: number, seconds: number) {
  for (let i = 0; i < seconds * 60; i++) tick(rig, c, thr, steer, false);
}

// How upright the body is: 1 level, 0 on its side, -1 on its roof (the y part of the pose's up vector).
function upright(rig: Rig, c: Car) {
  const pose = rig.drive.poseOf(c);
  if (!pose) return NaN;
  const q = pose.rotation;
  return 1 - 2 * (q.x * q.x + q.z * q.z);
}

// The radius of the turn the car is driving: speed over yaw rate (m).
function turnRadius(rig: Rig, c: Car) {
  const h0 = c.h,
    v = c.v;
  run(rig, c, 0.15, 0.6, 0.5);
  return v / ((c.h - h0) / 0.5);
}

// Drives the car at full throttle into a long wall that crosses its path `angleRad` off square, so it glances off with a
// spin, with physics.drive.assist-after-crash at `holdS`; then coasts for `coastS`, steering straight. The car's turn
// over the coast (rad), and the rig and car to carry on with.
function glanceOffWall(angleRad: number, holdS: number, coastS: number) {
  RAPIER_DRIVE.ASSIST_AFTER_CRASH_S = holdS;
  const host = makeHost(),
    wall = host.world.createRigidBody(
      R.RigidBodyDesc.fixed()
        .setTranslation(0, 1, -30)
        .setRotation({ x: 0, y: Math.sin(angleRad / 2), z: 0, w: Math.cos(angleRad / 2) }),
    );
  host.world.createCollider(R.ColliderDesc.cuboid(20, 1, 0.5), wall);
  let hits = 0;
  const drive = makeRapierDrive(R, host, { ...wide, crash: () => hits++ }),
    rig = { drive, host },
    c = car();
  for (let i = 0; i < 6 * 60 && hits === 0; i++) tick(rig, c, 1, 0, false);
  drive.readBack();
  const h0 = c.h;
  for (let i = 0; i < coastS * 60; i++) {
    tick(rig, c, 0, 0, false);
    drive.readBack();
  }
  return { turned: c.h - h0, hits, rig, c };
}

describe('rapier drive', () => {
  it('drives forward under throttle (the car faces −z at heading 0)', () => {
    const rig = makeRig(),
      c = car();
    run(rig, c, 1, 0, 3);
    expect(c.v).toBeGreaterThan(2);
    expect(c.z).toBeLessThan(-2);
    expect(Math.abs(c.x)).toBeLessThan(0.5);
  });

  it('reports its lean as the drawn sway does: nose up as it pulls away, roof out to the left in a right-hand turn', () => {
    const rig = makeRig(wide),
      c = car();
    let pitch = 0;
    for (let i = 0; i < 60; i++) {
      tick(rig, c, 1, 0, false);
      if (i === 0) expect(rig.drive.tiltOf(car())).toBeNull(); // not the car its body was made for, once the body exists
      pitch = Math.max(pitch, rig.drive.tiltOf(c)?.pitch ?? 0);
    }
    expect(pitch).toBeGreaterThan(0.003);
    for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
    let roll = 0;
    for (let i = 0; i < 60; i++) {
      tick(rig, c, 0.3, 0.6, false);
      roll = Math.max(roll, rig.drive.tiltOf(c)?.roll ?? 0);
    }
    expect(roll).toBeGreaterThan(0.01);
  });

  it('cornering grips: the body slip stays small and it follows a finite turn', () => {
    const rig = makeRig(wide),
      c = car();
    for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false); // up to speed on a straight
    const h0 = c.h;
    let maxSlip = 0;
    for (let i = 0; i < 60; i++) {
      tick(rig, c, 0.3, 0.5, false); // one second at a steady right steer
      maxSlip = Math.max(maxSlip, Math.abs(c.slip));
    }
    const yaw = c.h - h0,
      radius = c.v / yaw;
    expect(yaw).toBeGreaterThan(0.1); // it turns
    expect(maxSlip).toBeLessThan(0.2); // without sliding sideways: the wheels roll and grip
    expect(radius).toBeGreaterThan(5);
    expect(radius).toBeLessThan(100);
    expect(upright(rig, c)).toBeGreaterThan(0.9);
  });

  it('skidpad: throttle in a steady turn changes the line but the slip stays bounded', () => {
    const rig = makeRig(wide),
      c = car();
    for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
    run(rig, c, 0.15, 0.35, 4); // settle onto a steady turn at 15 m/s
    const v0 = c.v,
      h0 = c.h;
    let maxSlip = 0;
    for (let i = 0; i < 90; i++) {
      tick(rig, c, 0.35, 0.35, false); // 1.5 s of power-on
      maxSlip = Math.max(maxSlip, Math.abs(c.slip));
    }
    expect(maxSlip).toBeLessThan(0.2); // grip, not a wild slide
    expect(c.v).toBeGreaterThan(v0); // power changes the line
    expect(Math.atan2(Math.sin(c.h - h0), Math.cos(c.h - h0))).toBeGreaterThan(0.2); // and it is still turning
    expect(upright(rig, c)).toBeGreaterThan(0.9);
  });

  it('grips less on gravel than on asphalt, and less on grass than on gravel', () => {
    const radius = (sf: Surface) => {
      const rig = makeRig(onSurface(sf)),
        c = car();
      for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
      run(rig, c, 0.3, 1, 2); // full lock at speed, past what any surface grips: settle on the surface's own turn
      return turnRadius(rig, c);
    };
    const asphalt = radius(Surface.ASPHALT),
      gravel = radius(Surface.GRAVEL),
      grass = radius(Surface.GRASS);
    expect(gravel).toBeGreaterThan(asphalt * 1.05);
    expect(grass).toBeGreaterThan(gravel * 1.05);
  });

  it('coasting on grass slows a little more than on asphalt, not to a crawl', () => {
    const coast = (sf: Surface) => {
      const rig = makeRig(onSurface(sf)),
        c = car();
      for (let i = 0; i < 3000 && c.v < 25; i++) tick(rig, c, 1, 0, false);
      const v0 = c.v;
      run(rig, c, 0, 0, 2);
      return { decel: (v0 - c.v) / 2, v: c.v };
    };
    const asphalt = coast(Surface.ASPHALT),
      grass = coast(Surface.GRASS);
    expect(grass.decel).toBeGreaterThan(asphalt.decel); // rolling resistance, not the same as asphalt
    expect(grass.decel - asphalt.decel).toBeLessThan(0.8); // not an invisible brake
    expect(grass.v).toBeGreaterThan(15); // and not to a crawl
  });

  it('full-lock from standstill and a swerve stay finite and upright at varied input cadence', () => {
    // full lock from rest, with and without throttle
    for (const thr of [0, 1]) {
      const rig = makeRig(wide),
        c = car();
      let minUp = 1;
      for (let i = 0; i < 180; i++) {
        tick(rig, c, thr, 1, false);
        minUp = Math.min(minUp, upright(rig, c));
      }
      expect(Number.isFinite(c.x + c.z + c.h + c.v + c.slip)).toBe(true);
      expect(minUp).toBeGreaterThan(0.9);
    }
    // a hard swerve at 20 m/s, the steer changing every `cadence` ticks (60, 30 and 20 Hz inputs)
    for (const cadence of [1, 2, 3]) {
      const rig = makeRig(wide),
        c = car();
      for (let i = 0; i < 3000 && c.v < 20; i++) tick(rig, c, 1, 0, false);
      let minUp = 1,
        maxSlip = 0,
        steer = 0;
      for (let i = 0; i < 120; i++) {
        if (i % cadence === 0) steer = i < 24 ? 1 : i < 72 ? -1 : 1; // right, left, right: a hard swerve
        tick(rig, c, 0.3, steer, false);
        minUp = Math.min(minUp, upright(rig, c));
        maxSlip = Math.max(maxSlip, Math.abs(c.slip));
      }
      expect(Number.isFinite(c.x + c.z + c.h + c.v + c.slip)).toBe(true);
      expect(minUp).toBeGreaterThan(0.9);
      expect(maxSlip).toBeLessThan(1);
    }
  });

  it('a hard swerve at 35 m/s leans it a few degrees, nowhere near tipping it', () => {
    const rig = makeRig(wide),
      c = car();
    c.T.max = 50; // past the test car's 38, as the fastest car types and the turbo go
    c.v = 35;
    run(rig, c, 0.5, 0, 0.5);
    let minUp = 1;
    for (let i = 0; i < 120; i++) {
      tick(rig, c, 0.3, i < 24 ? 1 : i < 72 ? -1 : 1, false);
      minUp = Math.min(minUp, upright(rig, c));
    }
    expect(minUp).toBeGreaterThan(Math.cos((8 * Math.PI) / 180)); // about 3° at roll influence 0.6
  });

  it('braking hard from 28 m/s dips its nose a little, not as if it would go over it', () => {
    const rig = makeRig(wide),
      c = car();
    c.v = 28;
    run(rig, c, 0.5, 0, 0.5);
    let most = 0;
    for (let i = 0; i < 120; i++) {
      tick(rig, c, -1, 0, false); // S
      most = Math.max(most, Math.abs(rig.drive.tiltOf(c)?.pitch ?? 0));
    }
    expect(most).toBeGreaterThan(0.01); // a dip to see: about 1.2° at roll influence 0.6, 0.6° at 0.35
    expect(most).toBeLessThan(0.035); // and under 2°
  });

  it('S held from 10 m/s stops the car, holds it for physics.drive.reverse-delay, then reverses (#2866)', () => {
    const rig = makeRig(),
      c = car();
    for (let i = 0; i < 3000 && c.v < 10; i++) tick(rig, c, 1, 0, false);
    let steps = 0;
    for (; steps < 120 && c.v > 0.5; steps++) tick(rig, c, -1, 0, false);
    expect(steps * STEP_S).toBeLessThan(0.6); // stopped: measured 0.48 s
    expect(c.brk).toBe(true); // the brake lights, for S
    let held = 0;
    for (; held < 120 && c.v > -0.2; held++) {
      tick(rig, c, -1, 0, false);
      // held on the brake, not rolling back (the drive's own speed can pass 0.5 m/s a step before the read-back's does)
      if ((held + 2) * STEP_S < RAPIER_DRIVE.REVERSE_DELAY_S) expect(c.brk).toBe(true);
    }
    // it rolls back only once the delay is over: measured 0.28 s from the stop, at the 0.25 s delay
    expect(held * STEP_S).toBeGreaterThanOrEqual(RAPIER_DRIVE.REVERSE_DELAY_S);
    expect(held * STEP_S).toBeLessThan(RAPIER_DRIVE.REVERSE_DELAY_S + 0.15);
    let fastest = 0;
    for (let i = 0; i < 180; i++) {
      tick(rig, c, -1, 0, false);
      fastest = Math.min(fastest, c.v);
    }
    expect(c.brk).toBe(false); // backing up, the brake is off
    expect(c.v).toBeLessThan(-5); // reversing
    expect(fastest).toBeGreaterThan(-REVERSE_TOP_MS - 0.2); // at no more than drive()'s top speed backing up
  });

  it('W with Space held at a stop is a burnout: the car stays put on the brake, and the tyres and revs hear it (#1182)', () => {
    const rig = makeRig(),
      c = car();
    // Space alone at a stop: no throttle, no burnout, and no brake lights
    for (let i = 0; i < 30; i++) tick(rig, c, 0, 0, true);
    expect(c.brk).toBe(false);
    // W and Space, as the loop also hands on W and S held together at a stop (carPedalsOf in input.ts)
    for (let i = 0; i < 120; i++) tick(rig, c, 1, 0, true);
    expect(Math.abs(c.v)).toBeLessThan(0.5); // held by Space's brake
    expect(c.thr).toBe(1);
    expect(c.brk).toBe(true);
    const sliding = { speedMs: c.v, throttle: c.thr, braking: c.brk, slipRad: 0, wet: false, chargeS: 0 };
    expect(burnout(sliding)).toBeGreaterThan(0.9); // floored, standing still: its hardest
    // letting go of Space launches it, and the brake is off
    for (let i = 0; i < 60; i++) tick(rig, c, 1, 0, false);
    expect(c.brk).toBe(false);
    expect(c.v).toBeGreaterThan(2);
  });

  it('a tap of S at a stop does not creep the car backwards', () => {
    const rig = makeRig(),
      c = car();
    run(rig, c, 0, 0, 1); // standing
    for (let i = 0; i < 6; i++) tick(rig, c, -1, 0, false); // a tenth of a second
    let lowest = Infinity;
    for (let i = 0; i < 60; i++) {
      tick(rig, c, 0, 0, false);
      lowest = Math.min(lowest, c.v);
    }
    expect(lowest).toBeGreaterThan(-0.2);
  });

  it('keeps the car inside the world edge when it is driven at it', () => {
    const rig = makeRig(),
      c = car();
    run(rig, c, 1, 0, 15); // −z from the middle runs into the edge at z = −50 within seconds
    expect(c.z).toBeGreaterThanOrEqual(-46 - 1e-6);
    expect(c.z).toBeLessThan(-40);
  });

  it('an engine tune makes the car quicker, as it does in drive()', () => {
    // half throttle: full throttle from rest already spins the rear tyres past their peak grip, where more demand
    // slides more and grips less, so the tune shows in the range the tyres can use
    const plain = car(),
      tuned = { ...car(), mods: { ...noMods(), engine: true } } as Car;
    run(makeRig(wide), plain, 0.5, 0, 2);
    run(makeRig(wide), tuned, 0.5, 0, 2);
    expect(tuned.v).toBeGreaterThan(plain.v);
  });

  it('turns right for a positive steer (heading grows toward +x, east)', () => {
    const rig = makeRig(),
      c = car();
    run(rig, c, 1, 1, 1); // one second: a full-lock turn from rest spins past π after about 2.7 s
    expect(c.h).toBeGreaterThan(0.1);
    expect(c.x).toBeGreaterThan(0.5);
  });

  it('a change of mass makes the driven body again, with the new mass and no old body left', () => {
    const rig = makeRig(),
      inner = rig.drive as unknown as { body: { mass(): number } | null },
      c = car(),
      mass = RAPIER_DRIVE.MASS_KG;
    try {
      run(rig, c, 1, 0, 1);
      const bodies = rig.host.world.bodies.len();
      expect(inner.body?.mass()).toBeCloseTo(mass, 0);
      RAPIER_DRIVE.MASS_KG = 2 * mass;
      RAPIER_DRIVE.generation++;
      run(rig, c, 1, 0, 1);
      expect(rig.host.world.bodies.len()).toBe(bodies);
      expect(inner.body?.mass()).toBeCloseTo(2 * mass, 0);
    } finally {
      RAPIER_DRIVE.MASS_KG = mass;
      RAPIER_DRIVE.generation++;
    }
  });

  it('a car made again every step drives as one that never is: its pose, heading and speed carry over', () => {
    // a turn at speed, stepped the same way twice: once as it is, once made again every step, as a slider dragged
    // across the mass does (the numbers unchanged, so only the rebuild differs)
    const turn = (rebuild: boolean) => {
      const rig = makeRig(wide),
        c = car();
      for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
      for (let i = 0; i < 50; i++) {
        if (rebuild) RAPIER_DRIVE.generation++;
        tick(rig, c, 0.3, 0.5, false);
      }
      return c;
    };
    const kept = turn(false),
      remade = turn(true);
    expect(kept.h).toBeGreaterThan(0.2); // it is turning
    expect(remade.x).toBeCloseTo(kept.x, 3);
    expect(remade.z).toBeCloseTo(kept.z, 3);
    expect(remade.h).toBeCloseTo(kept.h, 3);
    expect(remade.v).toBeCloseTo(kept.v, 3);
    expect(remade.slip).toBeCloseTo(kept.slip, 3);
  });

  it("brakes on S about as hard as drive()'s brake, as its tyres grip harder along the wheel", () => {
    const rig = makeRig(wide),
      c = car();
    for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
    const from = c.v;
    expect(from).toBeGreaterThanOrEqual(15);
    let steps = 0;
    for (; steps < 600 && c.v > 1; steps++) tick(rig, c, -1, 0, false);
    const decel = (from - c.v) / (steps * STEP_S);
    // the tyres hold it at their peak along the wheel, BRAKE_GRIP_ALONG past what they grip across: about drive()'s 21
    expect(decel).toBeGreaterThan(0.85 * DRIVING.BRAKE_MS2);
    expect(decel).toBeLessThan(1.15 * DRIVING.BRAKE_MS2);
  });

  it('brakes as hard at any mass', () => {
    const stopsIn = () => {
      const rig = makeRig(wide),
        c = car();
      for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
      let steps = 0;
      for (; steps < 600 && c.v > 0.5; steps++) tick(rig, c, -1, 0, false);
      return steps;
    };
    const mass = RAPIER_DRIVE.MASS_KG;
    try {
      RAPIER_DRIVE.MASS_KG = 750;
      RAPIER_DRIVE.generation++;
      const light = stopsIn();
      RAPIER_DRIVE.MASS_KG = 3000;
      RAPIER_DRIVE.generation++;
      const heavy = stopsIn();
      // a brake fixed at one mass stops the 3000 kg car in about four times the 750 kg one's distance
      expect(heavy).toBeLessThan(1.05 * light);
      expect(heavy).toBeGreaterThan(0.95 * light);
    } finally {
      RAPIER_DRIVE.MASS_KG = mass;
      RAPIER_DRIVE.generation++;
    }
  });

  describe('S is the foot brake, and Space only slides (#2866)', () => {
    // up to `ms` from the test ground's south end, northward, so a long stop stays on the ground
    const upTo = (ms: number, parts: Car['parts'] = {}) => {
      const rig = makeRig(wide),
        c = { ...car(), parts } as Car;
      c.z = 190;
      for (let i = 0; i < 3000 && c.v < ms; i++) tick(rig, c, 1, 0, false);
      return { rig, c };
    };
    // how far S stops the car from `ms` (m)
    const stopsIn = (ms: number, parts: Car['parts'] = {}) => {
      const { rig, c } = upTo(ms, parts),
        z0 = c.z;
      for (let i = 0; i < 900 && c.v > 0.2; i++) tick(rig, c, -1, 0, false);
      return z0 - c.z;
    };

    it('S stops the car from 90 km/h in about 15 m, and shorter on upgraded brakes', () => {
      const stock = stopsIn(25);
      expect(stock).toBeLessThan(16); // measured 15.1 m: 21 m/s², as drive()'s brake
      expect(stock).toBeGreaterThan(13);
      expect(stopsIn(25, { [PART_SLOTS.BRAKES]: 'sport' })).toBeLessThan(0.9 * stock); // measured 12.5 m
      expect(stopsIn(50 / 3.6)).toBeLessThan(5.5); // measured 4.8 m from 50 km/h
      expect(stopsIn(30 / 3.6)).toBeLessThan(2.2); // measured 1.8 m from 30 km/h
    });

    it('S with the wheel turned never starts a slide: lightly turned it brakes at about 21 m/s², at full lock it keeps the turn', () => {
      for (const steer of [0.3, 1]) {
        const { rig, c } = upTo(15),
          v0 = c.v,
          h0 = c.h;
        for (let i = 0; i < 30; i++) {
          tick(rig, c, -1, steer, false);
          rig.drive.readBack();
          expect(c.drift).toBe(0);
          expect(Math.abs(c.slip)).toBeLessThan(0.35); // gripping, not spinning: measured at most 0.21 at full lock
        }
        const decel = (v0 - c.v) / 0.5;
        if (steer < 1) {
          expect(decel).toBeGreaterThan(0.85 * DRIVING.BRAKE_MS2); // measured 18.6
          expect(decel).toBeLessThan(1.15 * DRIVING.BRAKE_MS2);
        } else {
          // the tyres give the turn first and the brake what is left (sim/tyre.ts): measured 7.4 m/s², turning 0.76 rad
          // in half a second, as far as coasting through it does
          expect(decel).toBeGreaterThan(6);
          expect(c.h - h0).toBeGreaterThan(0.6);
          expect(c.h - h0).toBeLessThan(1.1); // no spin
        }
        expect(upright(rig, c)).toBeGreaterThan(0.95);
      }
    });

    it('a phone stick pulled less than half back brakes gently, and past half as S does', () => {
      const decelAt = (back: number) => {
        const { rig, c } = upTo(15),
          v0 = c.v;
        for (let i = 0; i < 30; i++) tick(rig, c, -back, 0, false);
        return (v0 - c.v) / 0.5;
      };
      const light = decelAt(0.25),
        half = decelAt(0.5);
      expect(light).toBeLessThan(DRIVING.COUNTER_MS2 * 0.25 + 1.5); // about the stick's old counter-brake: measured 5.1
      expect(light).toBeGreaterThan(3);
      expect(half).toBeGreaterThan(0.85 * DRIVING.BRAKE_MS2); // measured 20.2
    });

    it('Space with the wheel straight is a soft brake on the rear wheels: no slide, no brake lights, the car stays straight', () => {
      const coasting = upTo(20),
        c0 = coasting.c.v;
      for (let i = 0; i < 60; i++) tick(coasting.rig, coasting.c, 0, 0, false);
      const coast = c0 - coasting.c.v; // over one second: measured 2.0 m/s²
      const { rig, c } = upTo(20),
        v0 = c.v,
        h0 = c.h;
      for (let i = 0; i < 60; i++) {
        tick(rig, c, 0, 0, true);
        rig.drive.readBack();
        expect(c.drift).toBe(0);
        expect(c.brk).toBe(false);
      }
      const decel = v0 - c.v; // over one second
      // on top of what lifting off takes: measured 4.9 m/s² in all, 2.9 more than coasting, at handbrake-share 0.22
      expect(decel).toBeGreaterThan(4.5);
      expect(decel).toBeLessThan(5.5);
      expect(decel - coast).toBeGreaterThan(2.5);
      expect(Math.abs(c.h - h0)).toBeLessThan(0.05);
    });

    it('Space still brakes softly with a phone stick resting a hair back of centre', () => {
      const { rig, c } = upTo(20),
        v0 = c.v;
      for (let i = 0; i < 60; i++) {
        tick(rig, c, -0.04, 0, true); // a thumb resting 2 px below the knob's centre
        rig.drive.readBack();
        expect(c.brk).toBe(false);
      }
      // as Space alone, about 4.9 m/s²; before, the pull turned the soft brake off and its gentle brake took 1.0
      expect(v0 - c.v).toBeGreaterThan(4.5);
    });

    it('Space and a light pull back brake with the harder of the two: never less than Space alone', () => {
      // how much the car slows from 20 m/s over one second, with Space held and the stick pulled `back` of the way
      const slowsBy = (back: number) => {
        const { rig, c } = upTo(20),
          v0 = c.v;
        for (let i = 0; i < 60; i++) tick(rig, c, -back, 0, true);
        return v0 - c.v;
      };
      const space = slowsBy(0);
      // before, a pull just past the dead zone swapped Space's 4.9 m/s² for the gentle foot brake's 2.5
      for (const back of [0.1, 0.12, 0.15, 0.2, 0.25, 0.3]) expect(slowsBy(back)).toBeGreaterThan(space - 0.05);
      expect(slowsBy(0.4)).toBeGreaterThan(space + 2); // and past it, the foot brake takes over
    });

    it('a pull back from the dead zone’s edge on is the foot brake, and short of it is nothing', () => {
      const lightsAt = (back: number) => {
        const { rig, c } = upTo(15);
        tick(rig, c, -back, 0, false);
        return c.brk;
      };
      expect(lightsAt(0.09)).toBe(false);
      expect(lightsAt(0.1)).toBe(true);
      expect(lightsAt(0.11)).toBe(true);
    });

    it('S during a slide ends it with no turbo, and brakes', () => {
      const { rig, c } = upTo(12);
      for (let i = 0; i < 60; i++) tick(rig, c, 1, i < 30 ? 1 : -0.28, true); // a slide held off its wall
      rig.drive.readBack();
      expect(c.drift).toBe(1);
      expect(c.charge).toBeGreaterThan(0.3); // charging: a turbo would fire on letting go of Space
      const v0 = c.v;
      for (let i = 0; i < 30; i++) {
        tick(rig, c, -1, 0, true); // S, with Space still held
        rig.drive.readBack();
        expect(c.boost).toBe(0);
      }
      expect(c.drift).toBe(0);
      expect(c.v).toBeLessThan(v0 - 3); // braked
      expect(upright(rig, c)).toBeGreaterThan(0.95);
      // S let go with Space still held and the wheel straight: Space brakes softly again, and starts no slide
      const v1 = c.v;
      for (let i = 0; i < 30; i++) tick(rig, c, 0, 0, true);
      rig.drive.readBack();
      expect(c.drift).toBe(0);
      expect(v1 - c.v).toBeGreaterThan(1.5); // half a second at about 4.9 m/s²
    });

    it('S on a car skating sideways brakes it, and counts none of it as stopped toward reversing', () => {
      const rig = makeRig(wide),
        c = car();
      c.vh = Math.PI / 2; // nose north, going east at 8 m/s: nothing along the nose
      c.v = 8;
      let reversedWhileMoving = false;
      for (let i = 0; i < 60; i++) {
        tick(rig, c, -1, 0, false);
        rig.drive.readBack();
        // c.v is the speed along the ground: the brake let go, for the reverse, with the car still sliding
        if (Math.abs(c.v) > 1 && !c.brk) reversedWhileMoving = true;
      }
      expect(reversedWhileMoving).toBe(false);
      expect(Math.abs(c.v)).toBeLessThan(1); // braked nearly to a stop within the second
    });

    it('Space and S together with a steer at speed: S brakes, and no slide starts', () => {
      const { rig, c } = upTo(15),
        v0 = c.v;
      for (let i = 0; i < 30; i++) {
        tick(rig, c, -1, 1, true);
        rig.drive.readBack();
        expect(c.drift).toBe(0);
      }
      expect(c.brk).toBe(true);
      expect(v0 - c.v).toBeGreaterThan(3); // measured 7.6 m/s² over half a second, as S alone at full lock
    });

    it('Space and a steer above the slide’s start speed still start a slide that charges', () => {
      const { rig, c } = upTo(DRIVING.DRIFT_MIN_V + 2);
      for (let i = 0; i < 60; i++) tick(rig, c, 1, i < 30 ? 1 : -0.28, true);
      rig.drive.readBack();
      expect(c.drift).toBe(1);
      expect(c.charge).toBeGreaterThan(0);
    });
  });

  it('drives on the ground as drawn in the shared world, where it stands above the terrain, as a bridge deck (#2166)', () => {
    // flat terrain sampled every 5 m, and the ground as drawn 2 m over it, as on a deck the terrain doesn't have
    const heightfield: PhysicsWorldOptions['heightfield'] = {
      nx: 41,
      nz: 41,
      sampleCoordX: i => -100 + i * 5,
      sampleCoordZ: j => -100 + j * 5,
      sampleHeight: () => 0,
      heightAt: () => 0,
    };
    const w = new PhysicsWorld(R, { data: makeWorld({}), heightfield, groundAt: () => 2, props: [] }),
      drive = makeRapierDrive(R, w, { ...flat, heightAt: () => 2 }),
      c = car();
    let lowest = Infinity;
    for (let i = 0; i < 3 * 60; i++) {
      drive.step(c, 1, 0, false, STEP_S);
      w.follow([c], null, c, c);
      w.step();
      drive.readBack();
      if (i > 30) lowest = Math.min(lowest, drive.poseOf(c)?.position.y ?? -Infinity);
    }
    expect(c.z).toBeLessThan(-20); // driven past the patch it started on, which moves with it
    expect(lowest).toBeGreaterThan(1.8); // on the deck, its wheels at most a sag below it, not down on the terrain
    w.dispose();
  });

  it.each([1.5, 3, 5])(
    'a car rolled off the end of a jetty at %d m/s gets going again, rather than hanging on it (#2602)',
    speed => {
      // a jetty out along -z from the shore at z 0, its top 0.4 m over a lake whose bed is 1.2 m under the level
      const jetty = new Decks(
          [{ x: 0, z: 0, angle: Math.PI, planks: [{ u0: -1.05, u1: 1.05, v0: 0, v1: 30 }] }],
          () => 0,
        ),
        bed = -1.2,
        heightfield: PhysicsWorldOptions['heightfield'] = {
          nx: 41,
          nz: 41,
          sampleCoordX: i => -100 + i * 5,
          sampleCoordZ: j => -100 + j * 5,
          sampleHeight: () => bed,
          heightAt: () => bed,
        },
        groundAt = (x: number, z: number) => jetty.deckAt(x, z) ?? bed, // the ground as drawn, the planks in it
        w = new PhysicsWorld(R, {
          data: makeWorld({}),
          heightfield,
          groundAt,
          waterBed: { inWater: () => true, sinkM: 0.55 },
          jetties: jetty,
          props: [],
        }),
        drive = makeRapierDrive(R, w, { ...wide, heightAt: groundAt, inWater: () => true }),
        c = { ...car(), z: -20 };
      const tick = (thr: number, brake = false) => {
        drive.step(c, thr, 0, brake, STEP_S);
        w.follow([c], null, c, c);
        w.step();
        drive.readBack();
      };
      // held at about `speed` down the last 10 m and off the end (z -30), then let roll for 3 s
      for (let i = 0; i < 20 * 60 && c.z > -31; i++) tick(c.v < speed ? 1 : 0, c.v > speed + 0.5);
      expect(c.z).toBeLessThan(-30);
      for (let i = 0; i < 3 * 60; i++) tick(0);
      // stuck for good is neither going on nor backing up: 3 s of one of them must move it, unless it lies on its side
      const moves = (thr: number) => {
        const z0 = c.z;
        for (let i = 0; i < 3 * 60; i++) tick(thr);
        return Math.abs(c.z - z0);
      };
      const on = moves(1),
        back = moves(-1),
        lying = Math.abs(upright({ drive, host: w }, c)) < 0.5;
      expect(lying || on > 1 || back > 1).toBe(true);
      w.dispose();
    },
  );

  it.each([
    ['from the shore out along a jetty', 0, 8],
    ['along a side of a jetty, half over it', 0.95, -12],
  ])('a car driven slowly %s drives on or drops off, rather than hanging on its belly (#2602)', (_, u, z) => {
    // a shore at z > 0, 0.4 m over the lake as the jetty's top is, falling into it at 1 in 3 to a bed 1.2 m under the
    // level; off it along -z, a jetty 2.1 m wide
    const jetty = new Decks(
        [
          {
            x: 0,
            z: 0,
            angle: Math.PI,
            planks: [{ u0: -1.05, u1: 1.05, v0: 0, v1: 40 }],
          },
        ],
        () => 0,
      ),
      terrain = (z: number) => Math.max(-1.2, Math.min(0.4, 0.4 + z / 3)),
      heightfield: PhysicsWorldOptions['heightfield'] = {
        nx: 201,
        nz: 201,
        sampleCoordX: i => -100 + i,
        sampleCoordZ: j => -100 + j,
        sampleHeight: (_, j) => terrain(-100 + j),
        heightAt: (_, z) => terrain(z),
      },
      inWater = (_: number, z: number) => terrain(z) < 0,
      groundAt = (x: number, z: number) => jetty.deckAt(x, z) ?? terrain(z),
      w = new PhysicsWorld(R, {
        data: makeWorld({}),
        heightfield,
        groundAt,
        waterBed: { inWater, sinkM: 0.55 },
        jetties: jetty,
        props: [],
      }),
      drive = makeRapierDrive(R, w, { ...wide, heightAt: groundAt, inWater }),
      // on the shore facing the gangway, or on the stem with its centre 0.95 m to the side (x is -u here)
      c = { ...car(), x: -u, z };
    const tick = (thr: number) => {
      drive.step(c, thr, 0, false, STEP_S);
      w.follow([c], null, c, c);
      w.step();
      drive.readBack();
    };
    for (let i = 0; i < 10 * 60; i++) tick(c.v < 3 ? 1 : 0);
    if (!u) expect(c.z).toBeLessThan(-15); // from the shore: up onto it and well out along it
    for (let i = 0; i < 3 * 60; i++) tick(0);
    // stuck for good is neither going on nor backing up: 3 s of one of them must move it, unless it lies on its side
    const moves = (thr: number) => {
      const x0 = c.x,
        z0 = c.z;
      for (let i = 0; i < 3 * 60; i++) tick(thr);
      return Math.hypot(c.x - x0, c.z - z0);
    };
    const on = moves(1),
      back = moves(-1),
      lying = Math.abs(upright({ drive, host: w }, c)) < 0.5;
    expect(lying || on > 1 || back > 1).toBe(true);
    w.dispose();
  });

  it('knocks over a mailbox in the shared world, rather than bouncing off it', () => {
    // flat ground sampled every 5 m over a 200 m square, as the shared world's tests build it
    const heightfield: PhysicsWorldOptions['heightfield'] = {
      nx: 41,
      nz: 41,
      sampleCoordX: i => -100 + i * 5,
      sampleCoordZ: j => -100 + j * 5,
      sampleHeight: () => 0,
      heightAt: () => 0,
    };
    // a mailbox 15 m ahead of a car facing −z, anchored until something knocks it
    const mailbox = { x: 0, z: -15, baseY: 0, rotationY: 0, widthM: 0.34, depthM: 0.2, heightM: 1.3, massKg: 12 };
    const w = new PhysicsWorld(R, { data: makeWorld({}), heightfield, props: [mailbox] }),
      drive = makeRapierDrive(R, w, flat),
      c = car();
    // one fixed step as rapier-run.ts runs it, with the drive before it: the cars followed, then the world stepped
    for (let i = 0; i < 4 * 60 && c.z > -25; i++) {
      drive.step(c, 1, 0, false, STEP_S);
      w.follow([c], null, c, c);
      w.step();
    }
    expect(w.isLoose(0)).toBe(true);
    expect(c.z).toBeLessThan(-20); // through where it stood, not stopped against it
    expect(c.v).toBeGreaterThan(5);
    w.dispose();
  });

  it('a rule that slows the car by its c.v slows its body, as a moose hit does, and counts no second crash', () => {
    let hits = 0;
    const rig = { host: makeHost(), drive: null as unknown as ReturnType<typeof makeRapierDrive> },
      c = car();
    rig.drive = makeRapierDrive(R, rig.host, { ...wide, crash: () => hits++ });
    for (let i = 0; i < 3000 && c.v < 20; i++) tick(rig, c, 1, 0, false);
    rig.drive.step(c, 1, 0, false, STEP_S);
    const before = c.v;
    // MOOSE_HIT_KEEP's share, as main.ts's moose hit writes it: between the car's step and the world's, as the game's
    // step updates run, so the crash check reads across it
    c.v *= 0.35;
    rig.host.world.step();
    rig.drive.readBack();
    expect(c.v).toBeLessThan(0.4 * before);
    expect(hits).toBe(0);
  });

  it('through a stone wall, as drive() has it, the car is slowed, not stopped', () => {
    // a garden wall across the road 40 m ahead, as BoundaryIndex.touching reports one
    const wall = (_x: number, z: number, r: number) => (Math.abs(z + 40) < r + 0.3 ? 1 << BoundaryKind.WALL : 0),
      speedAt = (deps: RapierDeps) => {
        const rig = makeRig(deps),
          c = car();
        for (let i = 0; i < 6 * 60 && c.z > -38; i++) tick(rig, c, 0.6, 0, false);
        for (let i = 0; i < 30; i++) tick(rig, c, 0.6, 0, false); // half a second in it
        rig.drive.readBack();
        return c.v;
      },
      open = speedAt(wide),
      through = speedAt({ ...wide, boundariesTouching: wall });
    expect(through).toBeLessThan(0.8 * open);
    expect(through).toBeGreaterThan(1);
  });

  it('a trunk that can’t snap stops the car, as drive() has it stop at one, and one snapped lets it through', () => {
    // a big spruce 40 m ahead on the car's line, 0.45 m across at its foot
    const driveAt = (snap: boolean) => {
      let hits = 0;
      const trunks = new TreeTrunks([{ x: 0, z: -40, r: 0.45, canSnap: false }]),
        host = makeHost(),
        drive = makeRapierDrive(R, host, { ...wide, trunks, crash: () => hits++ }),
        rig = { drive, host },
        c = car();
      for (let i = 0; i < 6 * 60 && c.v < 15; i++) tick(rig, c, 1, 0, false);
      for (let i = 0; i < 4 * 60; i++) {
        if (snap && c.z < -36.5 && trunks.isStanding(0)) {
          trunks.snap(0); // as snapTreesAhead snaps it, a step or two ahead of the car, between its step and the world’s
          drive.trunkSnapped(0);
        }
        tick(rig, c, 1, 0, false);
      }
      drive.readBack();
      return { z: c.z, hits };
    };
    const stood = driveAt(false);
    expect(stood.z).toBeGreaterThan(-40); // short of the trunk, against it
    expect(stood.hits).toBeGreaterThan(0); // a crash, as a wall is
    const snapped = driveAt(true);
    expect(snapped.z).toBeLessThan(-60);
    expect(snapped.hits).toBe(0);
  });

  it('takes the trunks round the car out of the world once its body goes', () => {
    const trunks = new TreeTrunks([{ x: 0, z: -5, r: 0.3, canSnap: true }]),
      host = makeHost(),
      drive = makeRapierDrive(R, host, { ...wide, trunks }),
      c = car(),
      colliders = () => {
        let n = 0;
        host.world.forEachCollider(() => n++);
        return n;
      },
      ground = colliders();
    drive.step(c, 0, 0, false, STEP_S);
    host.world.step();
    const driven = colliders();
    expect(driven).toBeGreaterThan(ground + 1); // the chassis and the trunk
    drive.remove(c);
    expect(colliders()).toBe(ground);
  });

  it('a shut gate stops the car where its leaf is, and an open one lets it through', () => {
    // a leaf across the car's line 30 m ahead, as SkrotenGate.leafBox gives it: 6 m along x, thin along z
    const driveAt = (shut: boolean) => {
      const gate = {
          leafBox: (out: { x: number; z: number; hx: number; hz: number; rotationY: number }) => {
            Object.assign(out, { x: 0, z: -30, hx: 6, hz: 0.15, rotationY: 0 });
            return shut;
          },
        },
        rig = makeRig({ ...wide, gate }),
        c = car();
      for (let i = 0; i < 6 * 60; i++) tick(rig, c, 1, 0, false);
      rig.drive.readBack();
      return c.z;
    };
    expect(driveAt(true)).toBeGreaterThan(-30);
    expect(driveAt(false)).toBeLessThan(-60);
  });

  it('a car got out of at speed stops, as getting out stops it in drive(), rather than rolling on driverless', () => {
    const rig = makeRig(wide),
      c = car();
    for (let i = 0; i < 3000 && c.v < 25; i++) tick(rig, c, 1, 0, false);
    rig.drive.readBack();
    const fromZ = c.z;
    c.v = 0; // actions.ts's leaveCar
    for (let i = 0; i < 3 * 60; i++) {
      rig.drive.hold();
      rig.host.world.step();
      rig.drive.readBack();
    }
    expect(Math.abs(c.z - fromZ)).toBeLessThan(1); // it rolled 33 m from 30 m/s before
  });

  it('a car left standing stays on its wheels while it is held, rather than sinking onto its box', () => {
    const rig = makeRig(),
      c = car();
    run(rig, c, 0, 0, 1); // settled on its springs
    const parkedY = rig.drive.poseOf(c)?.position.y ?? Number.NaN;
    // on foot: the drive isn't stepped, only held, and the shared world steps on
    for (let i = 0; i < 3 * 60; i++) {
      rig.drive.hold();
      rig.host.world.step();
    }
    expect(rig.drive.poseOf(c)?.position.y).toBeCloseTo(parkedY, 1); // without the hold, it drops about 0.43 m
  });

  it('a car left parked on a slope stays where it stopped, rather than creeping down it', () => {
    // a 10% slope rising toward +z: the ground's body is turned about x, so its top face is y = 0.1 z
    const angle = Math.atan(0.1),
      world = new R.World({ x: 0, y: -9.81, z: 0 });
    world.timestep = STEP_S;
    const ground = world.createRigidBody(
      R.RigidBodyDesc.fixed().setRotation({ x: Math.sin(angle / 2), y: 0, z: 0, w: Math.cos(angle / 2) }),
    );
    world.createCollider(R.ColliderDesc.cuboid(200, 1, 200).setTranslation(0, -1, 0), ground);
    const drive = makeRapierDrive(R, { world, setDynamicDriven: () => {} }, { ...flat, heightAt: (_x, z) => 0.1 * z }),
      c = car();
    drive.step(c, 0, 0, true, STEP_S); // made where the car stands, braked
    world.step();
    for (let i = 0; i < 2 * 60; i++) {
      drive.hold();
      world.step();
    }
    const at = drive.poseOf(c)?.position.z ?? Number.NaN;
    for (let i = 0; i < 10 * 60; i++) {
      drive.hold();
      world.step();
    }
    expect(Math.abs((drive.poseOf(c)?.position.z ?? Number.NaN) - at)).toBeLessThan(0.02);
    // got back into, it wakes and drives off
    const fromZ = c.z;
    for (let i = 0; i < 60; i++) {
      drive.step(c, 1, 0, false, STEP_S);
      world.step();
    }
    expect(fromZ - c.z).toBeGreaterThan(1);
  });

  // a rig on a slope falling `grade` toward +z (the ground's body turned about x), with a car facing +z, down it (or `h`,
  // 0 to face up it), set down on Space at the middle and left to stand
  function downSlope(grade: number, T: Partial<Car['T']> = {}, h = Math.PI) {
    const angle = Math.atan(grade),
      world = new R.World({ x: 0, y: -9.81, z: 0 });
    world.timestep = STEP_S;
    const ground = world.createRigidBody(
      R.RigidBodyDesc.fixed().setRotation({ x: Math.sin(angle / 2), y: 0, z: 0, w: Math.cos(angle / 2) }),
    );
    world.createCollider(R.ColliderDesc.cuboid(200, 1, 200).setTranslation(0, -1, 0), ground);
    const rig = {
        drive: makeRapierDrive(R, { world, setDynamicDriven: () => {} }, { ...wide, heightAt: (_x, z) => -grade * z }),
        host: { world, setDynamicDriven: () => {} },
      } as unknown as Rig,
      base = car(),
      c = { ...base, h, T: { ...base.T, ...T } } as Car;
    for (let i = 0; i < 60; i++) tick(rig, c, 0, 0, true);
    return { rig, c };
  }

  it('S held nose down a slope too steep to back up holds the car on the brake, rather than creeping down it by turns', () => {
    const { rig, c } = downSlope(0.5),
      z0 = c.z;
    let fastest = 0,
      darkAfter = 0;
    for (let i = 0; i < 8 * 60; i++) {
      tick(rig, c, -1, 0, false);
      fastest = Math.max(fastest, c.v);
      if (i > 60 && !c.brk) darkAfter++;
    }
    // before, reverse couldn't climb it, the car rolled forward past 0.5 m/s, braked and let go every quarter second.
    // Now it rolls forward for REVERSE_LOST_S once, then is held: measured 0.67 m/s at most
    expect(fastest).toBeLessThan(0.9);
    expect(darkAfter).toBe(0); // the brake lights stay on: held, not let go by turns
    expect(c.z - z0).toBeLessThan(0.8);
    expect(Math.abs(c.v)).toBeLessThan(0.1);
  });

  it('S held in a wrecked car, nose up a slope, holds it on the brake: a dead engine has no reverse to let it go for', () => {
    const { rig, c } = downSlope(0.15, {}, 0),
      z0 = c.z;
    c.dmg = DMG_MAX;
    for (let i = 0; i < 3 * 60; i++) tick(rig, c, -1, 0, false);
    // before, S reversed after REVERSE_DELAY_S with nothing to push: the brake let go and it rolled back down, measured
    // −3.6 m/s and 5 m in 3 s
    expect(Math.abs(c.v)).toBeLessThan(0.1);
    expect(c.brk).toBe(true);
    expect(Math.abs(c.z - z0)).toBeLessThan(0.5);
  });

  it('the tractor, the weakest car, still backs up a 15% slope on S, and is held from 25%', () => {
    const tractor = { acc: 3.5, max: 11 }, // VEHICLE_SPECS.traktor's
      climbs = downSlope(0.15, tractor);
    for (let i = 0; i < 8 * 60; i++) tick(climbs.rig, climbs.c, -1, 0, false);
    expect(climbs.c.v).toBeLessThan(-2); // measured −3.9 m/s after 8 s; at 20% it barely backs up, −0.6
    const held = downSlope(0.25, tractor);
    for (let i = 0; i < 8 * 60; i++) tick(held.rig, held.c, -1, 0, false);
    expect(held.c.brk).toBe(true);
    expect(Math.abs(held.c.v)).toBeLessThan(0.1);
  });

  it('a burnout on a 25% slope, nose down or up, holds the car on the rear brake as Space alone does (#1182)', () => {
    for (const h of [Math.PI, 0]) {
      const { rig, c } = downSlope(0.25, {}, h),
        z0 = c.z;
      let fastest = 0;
      for (let i = 0; i < 3 * 60; i++) {
        tick(rig, c, 1, 0, true); // W and Space, as the loop hands on W and S held together at a stop
        if (i > 30) fastest = Math.max(fastest, Math.abs(c.v));
      }
      // measured 0.05 m/s at most and 0.14 m in 3 s either way, the same slow creep as Space held with no throttle
      expect(fastest).toBeLessThan(0.15);
      expect(Math.abs(c.z - z0)).toBeLessThan(0.4);
      expect(c.thr).toBe(1);
      expect(c.brk).toBe(true);
    }
  });

  it('a jolt forward while S reverses, or backing into a wall, leaves the reverse on', () => {
    const rig = makeRig(),
      c = car();
    run(rig, c, 0, 0, 1);
    for (let i = 0; i < 60 && c.v > -1; i++) tick(rig, c, -1, 0, false); // reversing
    expect(c.v).toBeLessThan(-0.9);
    rig.drive.shoveBy(0, -2); // a knock forward (the car faces −z): about 1 m/s forward for a moment
    for (let i = 0; i < 120; i++) tick(rig, c, -1, 0, false);
    expect(c.v).toBeLessThan(-3); // backing up again
    // into a wall 6 m behind it, S still held: the bounce off it doesn't put S on the brake
    const host = makeHost(),
      wall = host.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, 1, 6));
    host.world.createCollider(R.ColliderDesc.cuboid(5, 1, 0.5), wall);
    const walled = { drive: makeRapierDrive(R, host, flat), host },
      d = car();
    run(walled, d, 0, 0, 1);
    for (let i = 0; i < 4 * 60; i++) tick(walled, d, -1, 0, false);
    expect(d.z).toBeGreaterThan(2); // backed up to it
    expect(d.brk).toBe(false); // still pushing back, not held on the brake
  });

  it('drives through a pedestrian in the shared world, rather than meeting them as a wall', () => {
    const heightfield: PhysicsWorldOptions['heightfield'] = {
      nx: 41,
      nz: 41,
      sampleCoordX: i => -100 + i * 5,
      sampleCoordZ: j => -100 + j * 5,
      sampleHeight: () => 0,
      heightAt: () => 0,
    };
    const w = new PhysicsWorld(R, { data: makeWorld({}), heightfield, props: [] }),
      drive = makeRapierDrive(R, w, flat),
      c = car(),
      person = { x: 0, z: -15, scale: 1 }; // standing in the car's way; the game's run-over check, not Rapier, knocks them down
    for (let i = 0; i < 4 * 60 && c.z > -25; i++) {
      drive.step(c, 1, 0, false, STEP_S);
      w.follow([c], null, c, c);
      w.followPeople([person], c);
      w.step();
    }
    expect(c.z).toBeLessThan(-20);
    expect(c.v).toBeGreaterThan(5);
    w.dispose();
  });

  it('driven into another car, the crash names that car', () => {
    const heightfield: PhysicsWorldOptions['heightfield'] = {
      nx: 41,
      nz: 41,
      sampleCoordX: i => -100 + i * 5,
      sampleCoordZ: j => -100 + j * 5,
      sampleHeight: () => 0,
      heightAt: () => 0,
    };
    const hits: (object | null)[] = [],
      speeds: number[] = [],
      rammed: object[] = [],
      w = new PhysicsWorld(R, { data: makeWorld({}), heightfield, props: [] }),
      drive = makeRapierDrive(R, w, {
        ...flat,
        crash: (_c, hit, _impact, _at, speed) => {
          hits.push(hit);
          speeds.push(speed);
        },
        rammed: (_c, other) => rammed.push(other),
      }),
      c = car(),
      other = { ...car(), z: -20 } as Car; // parked in the way
    for (let i = 0; i < 4 * 60 && hits.length === 0; i++) {
      drive.step(c, 1, 0, false, STEP_S);
      w.follow([c, other], null, c, c);
      w.step();
      drive.readBack();
    }
    expect(hits[0]).toBe(other);
    // the speed it hit at, not what the hit left it: fast enough to ram, as drive()'s rule for a police car reads it
    expect(speeds[0]).toBeGreaterThan(RAM_MS);
    expect(rammed[0]).toBe(other);
    w.dispose();
  });

  it('a glancing touch on another car going faster than RAM_MS is a ram, though too light to be a crash', () => {
    const heightfield: PhysicsWorldOptions['heightfield'] = {
      nx: 41,
      nz: 41,
      sampleCoordX: i => -100 + i * 5,
      sampleCoordZ: j => -100 + j * 5,
      sampleHeight: () => 0,
      heightAt: () => 0,
    };
    const crashes: number[] = [],
      rams: { other: object; v: number }[] = [],
      w = new PhysicsWorld(R, { data: makeWorld({}), heightfield, props: [] }),
      drive = makeRapierDrive(R, w, {
        ...flat,
        crash: (_c, _hit, impact) => crashes.push(impact),
        rammed: (c, other) => rams.push({ other, v: Math.abs(c.v) }),
      }),
      c = { ...car(), v: RAM_MS + 4 } as Car,
      // parked alongside the way, its side against the car's (both 1.7 m wide): the car's flank brushes it going by
      other = { ...car(), x: 1.7, z: -12 } as Car;
    for (let i = 0; i < 3 * 60 && rams.length === 0; i++) {
      drive.step(c, 0.3, 0, false, STEP_S);
      w.follow([c, other], null, c, c);
      w.step();
      drive.readBack();
    }
    expect(rams[0]?.other).toBe(other);
    expect(crashes).toEqual([]);
    w.dispose();
  });

  it('a shot meets the car as that car, and one fired from inside it looks past it', () => {
    const heightfield: PhysicsWorldOptions['heightfield'] = {
      nx: 41,
      nz: 41,
      sampleCoordX: i => -100 + i * 5,
      sampleCoordZ: j => -100 + j * 5,
      sampleHeight: () => 0,
      heightAt: () => 0,
    };
    const w = new PhysicsWorld(R, { data: makeWorld({}), heightfield, props: [] }),
      drive = makeRapierDrive(R, w, flat),
      c = car(),
      hit = newSegmentHit();
    drive.step(c, 0, 0, false, STEP_S);
    w.follow([c], null, c, c);
    w.step();
    drive.readBack();
    // across the car at a door's height, from outside it: the car itself, not a wall
    expect(w.castSegment(-10, 1, c.z, 10, 1, c.z, null, hit)).toBe(true);
    expect(hit.car).toBe(c);
    // from inside the car, out of its side, at a height the box surely holds: the same cast meets the car unless it is
    // the one fired from, and then nothing is in the way
    expect(w.castSegment(c.x, 1, c.z, c.x + 20, 1, c.z, null, hit)).toBe(true);
    expect(hit.car).toBe(c);
    expect(w.castSegment(c.x, 1, c.z, c.x + 20, 1, c.z, c, hit)).toBe(false);
    w.dispose();
  });

  it('read back after the world steps, the car is where the body is, not a step behind', () => {
    const rig = makeRig(),
      c = car();
    for (let i = 0; i < 60; i++) {
      rig.drive.step(c, 1, 0, false, STEP_S);
      rig.host.world.step();
      rig.drive.readBack();
    }
    const body = rig.drive.poseOf(c)?.position;
    expect(c.z).toBeCloseTo(body?.z ?? Number.NaN, 1); // the model's origin sits under the body's centre
    expect(c.v).toBeGreaterThan(1);
  });

  it('is drawn between its last two steps: from the earlier at 0 to the latest at 1', () => {
    const rig = makeRig(),
      c = car();
    let before = Number.NaN;
    for (let i = 0; i < 60; i++) {
      before = rig.drive.poseOf(c)?.position.z ?? Number.NaN;
      rig.drive.step(c, 1, 0, false, STEP_S);
      rig.host.world.step();
      rig.drive.readBack();
      rig.drive.remember();
    }
    const now = rig.drive.poseOf(c)?.position.z ?? Number.NaN;
    expect(now).toBeLessThan(before); // moving toward −z
    expect(rig.drive.drawnPose(c, 0)?.position.z).toBeCloseTo(before, 4);
    expect(rig.drive.drawnPose(c, 1)?.position.z).toBeCloseTo(now, 4);
    const half = rig.drive.drawnPose(c, 0.5)?.position.z ?? Number.NaN;
    expect(half).toBeLessThan(before);
    expect(half).toBeGreaterThan(now);
  });

  it('stands on the road, not into it: its model rests on the ground at whatever its springs carry', () => {
    const stiffness = RAPIER_DRIVE.SUSPENSION_STIFFNESS;
    try {
      for (const k of [24, 40]) {
        RAPIER_DRIVE.SUSPENSION_STIFFNESS = k;
        const rig = makeRig(),
          c = car();
        // while it settles onto its springs, just placed (a slow follow of them drew it 6 cm into the road here) ...
        for (const s of [0.1, 0.2]) {
          run(rig, c, 0, 0, s);
          expect(Math.abs(rig.drive.poseOf(c)?.position.y ?? Number.NaN)).toBeLessThan(0.015);
        }
        // ... and once settled: drawn with its springs at full length, it stood 7.7 cm into the road
        run(rig, c, 0, 0, 3);
        expect(Math.abs(rig.drive.poseOf(c)?.position.y ?? Number.NaN)).toBeLessThan(0.01);
        expect(rig.drive.wheelLifts(c)?.every(l => Math.abs(l) < 0.005)).toBe(true);
      }
    } finally {
      RAPIER_DRIVE.SUSPENSION_STIFFNESS = stiffness;
    }
  });

  it('its wheels are drawn where its springs put them: the outside ones up and the inside ones down in a turn', () => {
    const rig = makeRig(wide),
      c = car();
    c.v = 15;
    run(rig, c, 0.4, 0, 2); // settled on its springs first
    run(rig, c, 0.4, 1, 1.5); // a right turn: the left side is the outside
    const [fl, fr, rl, rr] = rig.drive.wheelLifts(c) ?? [];
    expect(Math.min(fl ?? 0, rl ?? 0)).toBeGreaterThan(0.002);
    expect(Math.max(fr ?? 0, rr ?? 0)).toBeLessThan(-0.002);
    expect(rig.drive.wheelLifts(car())).toBeNull(); // not this body's car
  });

  it('its anti-roll bar leans it less in a turn, it leans as set enough to see, and its lean is gone soon after', () => {
    const bar = RAPIER_DRIVE.ANTI_ROLL,
      leans = (k: number) => {
        RAPIER_DRIVE.ANTI_ROLL = k;
        const rig = makeRig(wide),
          c = car(),
          roll = () => {
            const q = rig.drive.poseOf(c)?.rotation ?? { x: 0, y: 0, z: 0, w: 1 };
            return Math.abs(Math.asin(Math.max(-1, Math.min(1, 2 * (q.x * q.y + q.w * q.z)))));
          };
        c.v = 20;
        run(rig, c, 0.4, 0, 1);
        run(rig, c, 0.4, 1, 1);
        const lean = roll();
        run(rig, c, 0.4, 0, 0.5);
        return { lean, after: roll() };
      };
    try {
      const without = leans(0),
        withBar = leans(5),
        asSet = leans(bar);
      expect(withBar.lean).toBeLessThan(0.85 * without.lean);
      expect(withBar.lean).toBeGreaterThan(0.015); // a lean to see
      // as set, a lean a player sees in a bend: at 5, with the old roll influence of 0.35, it leaned 1.3° and felt stiff
      expect(asSet.lean).toBeGreaterThan(0.04);
      // and settling soon after, under 45% of it half a second after the turn, not floating behind it: at the old damping
      // of 10, half was; at the grip cap's 26 some of what is left is the car still turning as the steering centres
      expect(asSet.after).toBeLessThan(0.45 * asSet.lean);
    } finally {
      RAPIER_DRIVE.ANTI_ROLL = bar;
    }
  });

  it('off a 40 cm drop at 50 km/h, its body stays off the road rather than sinking to its springs’ cap', () => {
    const host = makeHost(),
      slab = host.world.createRigidBody(R.RigidBodyDesc.fixed());
    host.world.createCollider(R.ColliderDesc.cuboid(50, 0.2, 50).setTranslation(0, 0.2, 30), slab); // z > −20 stands 0.4 m up
    const ground = (z: number) => (z > -20 ? 0.4 : 0),
      drive = makeRapierDrive(R, host, { ...wide, heightAt: (_x, z) => ground(z) }),
      rig = { drive, host },
      c = car();
    c.v = 14;
    let deepest = 0;
    for (let i = 0; i < 4 * 60; i++) {
      tick(rig, c, 0.4, 0, false);
      drive.readBack();
      const y = drive.poseOf(c)?.position.y ?? Number.NaN;
      // past the drop's edge, with every wheel down on the low ground
      if (c.z < -24) deepest = Math.max(deepest, ground(c.z) - y);
    }
    expect(c.z).toBeLessThan(-40); // it went off the edge and on
    // capped at about twice a wheel's standing load, the springs let it sink 16 cm into the road
    expect(deepest).toBeLessThan(0.08);
  });

  it('a long slide charges a turbo that fires when Space is let go, as in drive()', () => {
    const rig = makeRig(wide),
      c = car();
    for (let i = 0; i < 600 && c.v < 10; i++) tick(rig, c, 1, 0, false); // to about 10 m/s, as the smoke test slides
    // Space with full steer swings it out, and a steady countersteer holds it off its wall, where it would wash out
    for (let i = 0; i < 2 * 60; i++) tick(rig, c, 1, i < 30 ? 1 : -0.28, true);
    expect(c.drift).toBe(1);
    expect(c.charge).toBeGreaterThan(1);
    expect(c.v).toBeGreaterThan(8); // at full throttle a slide all but holds its speed, as in drive()
    tick(rig, c, 1, 1, false); // Space let go
    tick(rig, c, 1, 1, false);
    expect(c.drift).toBe(0);
    expect(c.boost).toBeGreaterThan(0);
    expect(c.loose).toBeGreaterThan(0);
    run(rig, c, 1, 1, 1); // the turbo fires with the steer still held: the rear keeps its hold, and the car doesn't spin
    expect(Math.abs(c.slip)).toBeLessThan(0.7);
  });

  // Drives into a slide at `speed` (m/s), then holds Space, `lock` and full throttle for `seconds`, logging each step's
  // turn (rad/s, as the heading grows), slip (rad, between the nose and the way it went over the step, not c.slip,
  // which is capped), speed along the way (m/s) and place.
  function slide(speed: number, seconds: number, lock: (i: number) => number, thr = 1) {
    const rig = makeRig(wide),
      c = car();
    for (let i = 0; i < 3000 && c.v < speed; i++) tick(rig, c, 1, 0, false);
    const steps: {
      yaw: number;
      slip: number;
      speed: number;
      way: number;
      x: number;
      z: number;
      up: number;
      drift: number;
      boost: number;
    }[] = [];
    for (let i = 0; i < seconds * 60; i++) {
      const { x, z, h } = c;
      tick(rig, c, thr, lock(i), true);
      rig.drive.readBack();
      const dx = c.x - x,
        dz = c.z - z;
      steps.push({
        yaw: Math.atan2(Math.sin(c.h - h), Math.cos(c.h - h)) / STEP_S,
        slip: Math.atan2(Math.sin(c.h - Math.atan2(dx, -dz)), Math.cos(c.h - Math.atan2(dx, -dz))),
        speed: Math.hypot(dx, dz) / STEP_S,
        way: Math.atan2(dx, -dz),
        x: c.x,
        z: c.z,
        up: upright(rig, c),
        drift: c.drift ?? 0,
        boost: c.boost ?? 0,
      });
    }
    return { rig, c, steps };
  }
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

  // The wall a held slide may open to at `speed` (m/s) on asphalt: as wide as pulls tightPullShare times as hard as
  // gripping may, opened toward a donut's at donut speeds
  const wallAt = (speed: number) => {
    const corner = Math.min(
      RAPIER_DRIVE.DRIFT_SLIP_RAD,
      (RAPIER_DRIVE.LAT_MAX_MS2 * tightPullShare(speed) - RAPIER_DRIVE.DRIFT_SLIDING_TYRES_MS2) /
        (speed * RAPIER_DRIVE.DRIFT_LINE_GRIP),
    );
    return corner + (Math.max(corner, RAPIER_DRIVE.DRIFT_DONUT_SLIP_RAD) - corner) * donutShare(speed);
  };
  // A tap of full lock to start a slide, then the wheel left alone
  const tapThenLetGo = (i: number) => (i < 6 ? 1 : 0);

  it('left alone, a held slide comes round to its wall and washes out there, with no turbo', () => {
    const { rig, c, steps } = slide(10, 6, tapThenLetGo);
    const reach = steps.findIndex(s => Math.abs(Math.abs(s.slip) - wallAt(s.speed)) < 0.05),
      end = steps.findIndex(s => s.speed < DRIVING.DRIFT_KEEP_V);
    // the rear opens slowly, to be caught rather than swung round: within 0.05 rad of its wall at 2.8 s (nine tenths of
    // it at 2.3 s; 0.8 s at drift-oversteer 1.2), and it dies there, under DRIVING.DRIFT_KEEP_V at 4.4 s, though at 10 m/s
    // its wall is a donut's: only a donut steered into at full throttle keeps its speed there
    expect(reach * STEP_S).toBeGreaterThan(2);
    expect(reach * STEP_S).toBeLessThan(3.5);
    expect(steps.every(s => Math.abs(s.slip) < DRIVING.DRIFT_MAX_SLIP)).toBe(true); // never past the line's cap
    // its turn never past the pull a slide may add, over the speed
    expect(steps.every(s => Math.abs(s.yaw) < RAPIER_DRIVE.DRIFT_ASSIST_MS2 / Math.max(1, s.speed) + 0.05)).toBe(true);
    // washed out: under DRIVING.DRIFT_KEEP_V the slide ends, and no turbo fires
    expect(end).toBeGreaterThan(0);
    expect(end * STEP_S).toBeLessThan(5);
    expect(c.drift).toBe(0);
    expect(c.boost).toBe(0);
    expect(Math.min(...steps.map(s => s.up))).toBeGreaterThan(0.9);
    rig.drive.readBack();
  });

  it('a slide at its wall is washed out only on the ground: in the air it keeps its speed', () => {
    const { rig, c } = slide(10, 2.8, tapThenLetGo); // at its wall from about 2.3 s
    expect(c.drift).toBe(1);
    // the ground taken away: the car falls, with nothing under its tyres to slow it
    const fixed: Parameters<typeof rig.host.world.removeRigidBody>[0][] = [];
    rig.host.world.forEachRigidBody(b => {
      if (b.isFixed()) fixed.push(b);
    });
    for (const b of fixed) rig.host.world.removeRigidBody(b);
    const v0 = c.v;
    for (let i = 0; i < 15; i++) {
      tick(rig, c, 1, 0, true);
      rig.drive.readBack();
    }
    expect(c.drift).toBe(1);
    // its speed, not c.v, whose sign turns over as the nose spins past sideways in the air. At its wall on the ground it
    // would lose DRIFT_WALL_DRAG, 0.75 m/s in 0.25 s
    expect(v0 - Math.abs(c.v)).toBeLessThan(0.2);
  });

  it('steered fully into, a slide meets its wall within 0.45 s: a donut’s at 10 m/s, narrower at 20, narrowest at 25', () => {
    for (const speed of [10, 20, 25]) {
      const { steps } = slide(speed, 1, () => 1),
        reach = steps.findIndex(s => Math.abs(s.slip) > wallAt(s.speed) - 0.05);
      expect(reach).toBeGreaterThan(0);
      // measured 0.42 s at 10 m/s, out to a donut's 1 rad, and 0.38 at 20; 0.30 s at both to the old, narrower wall
      expect(reach * STEP_S).toBeLessThan(0.45);
      // no wider than its wall a metre a second slower: at 20 m/s about 0.5 rad, a share past gripping's pull, and at
      // 25 about 0.3, so a fast slide corners no tighter than gripping (#2861)
      if (speed > 10)
        expect(Math.max(...steps.filter(s => s.speed > speed - 1).map(s => Math.abs(s.slip)))).toBeLessThan(
          wallAt(speed - 1) + 0.02,
        );
    }
    expect(wallAt(25)).toBeLessThan(0.32);
  });

  it('a held slide pulls the car round no harder than its share of gripping, from 8 to 25 m/s: past it from 22', () => {
    for (const speed of [8, 10, 14, 20, 25])
      for (const lock of [tapThenLetGo, () => 1]) {
        const { steps } = slide(speed, 3, lock);
        // each step's pull as a share of the most it may pull at its speed: tightPullShare times gripping's, on asphalt
        // (groundGrip 1), all of it gripping's from 22 m/s, so Space takes no fast bend tighter than gripping
        const pulls: number[] = [];
        for (let i = 2; i < steps.length; i++) {
          const s = steps[i],
            p = steps[i - 1];
          if (!s.drift) continue;
          // the sideways pull: how fast the way it goes turns, times the speed
          const turn = Math.atan2(Math.sin(s.way - p.way), Math.cos(s.way - p.way)) / STEP_S;
          pulls.push((Math.abs(turn) * s.speed) / (RAPIER_DRIVE.LAT_MAX_MS2 * tightPullShare(s.speed)));
        }
        // held: measured at most 1.00 of it on average and 1.05 at its peak, at 25 m/s left alone. 1 m/s² of room, as the cap counts the sliding tyres' own pull as one number, measured at 6.7 to 7.6
        expect(mean(pulls.slice(30))).toBeLessThan(1 + 1 / RAPIER_DRIVE.LAT_MAX_MS2);
        // and at its peak, as the slide meets its wall, a little more
        expect(Math.max(...pulls)).toBeLessThan(1.1);
      }
  });

  it('a held slide stays within driving.drift-max-slip set low, at a donut’s speed and above, rather than chasing a wider angle and spinning', () => {
    const most = DRIVING.DRIFT_MAX_SLIP;
    DRIVING.DRIFT_MAX_SLIP = 0.6; // under physics.drive.drift-slip 0.9 and drift-donut-slip 1
    try {
      for (const speed of [10, 14]) {
        const { c, steps } = slide(speed, 2, () => 1);
        const turned = mean(steps.slice(60).map(s => Math.abs(s.yaw)));
        expect(c.drift).toBe(1); // still the slide it started as
        expect(Math.max(...steps.map(s => Math.abs(s.slip)))).toBeLessThan(0.6 + 0.02); // never past the cap
        // aiming past the cap, the nose dragged the line round at 235°/s, and a donut at 258°/s, a spin on the spot
        expect(turned).toBeLessThan((150 * Math.PI) / 180);
        expect(Math.min(...steps.map(s => s.up))).toBeGreaterThan(0.9);
      }
    } finally {
      DRIVING.DRIFT_MAX_SLIP = most;
    }
  });

  it('anywhere, at a donut’s speed, full lock, full throttle and Space spin a donut round the same circle, charging', () => {
    // measured: at 8 m/s it keeps 8.6 m/s round a circle 6.2 m across, and at 10 m/s 10.2 m/s round 7.4 m; a turn on,
    // it passes within 0.05 m of where it was. Before #2864's playtest only the donut challenge's car could
    for (const [speed, across] of [
      [8, 7.5],
      [10, 8.5],
    ]) {
      const { c, steps } = slide(speed, 8, () => 1),
        held = steps.slice(60);
      expect(steps.slice(30).every(s => s.drift === 1)).toBe(true); // never washed out
      expect(Math.min(...held.map(s => Math.abs(s.slip)))).toBeGreaterThan(RAPIER_DRIVE.DRIFT_DONUT_SLIP_RAD - 0.05);
      expect(Math.abs(c.v - speed)).toBeLessThan(1); // neither speeding up and widening, nor dying
      expect(mean(held.map(s => s.yaw))).toBeGreaterThan((140 * Math.PI) / 180);
      const last = steps.slice(-180),
        xs = last.map(s => s.x),
        zs = last.map(s => s.z);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(across);
      expect(Math.max(...zs) - Math.min(...zs)).toBeLessThan(across);
      // from where it is at 4 s, the nearest it passes once it has turned round again (300° to 420° on)
      let turned = 0,
        nearest = Number.POSITIVE_INFINITY;
      const from = steps[240];
      for (let i = 241; i < steps.length; i++) {
        turned += Math.abs(
          Math.atan2(Math.sin(steps[i].way - steps[i - 1].way), Math.cos(steps[i].way - steps[i - 1].way)),
        );
        if (turned > (300 * Math.PI) / 180 && turned < (420 * Math.PI) / 180)
          nearest = Math.min(nearest, Math.hypot(steps[i].x - from.x, steps[i].z - from.z));
      }
      expect(nearest).toBeLessThan(1.5);
      // held, at its wall, it still charges: the donut challenge counts on the turbo that carries a run past letting go
      expect(c.charge).toBeGreaterThan(TURBO_AT[1]);
    }
  });

  it('left alone at a donut’s speed, at full throttle, a slide still washes out by itself, and off the throttle too', () => {
    for (const thr of [1, 0]) {
      const { c, steps } = slide(8, 6, tapThenLetGo, thr),
        end = steps.findIndex(s => !s.drift);
      expect(end).toBeGreaterThan(0);
      expect(end * STEP_S).toBeLessThan(5);
      // with Space still held as it dies, no turbo fires, though it charged on its way out through the band off its wall
      expect(c.boost).toBe(0);
    }
  });

  // The way (m) a car goes from `speed` (m/s) at full lock until the way it goes has turned 90°: gripping, at a third of
  // the throttle, as through a corner, or in a slide, at full throttle with Space
  function cornerWay(speed: number, sliding: boolean) {
    const rig = makeRig(wide),
      c = car();
    for (let i = 0; i < 3000 && c.v < speed; i++) tick(rig, c, 1, 0, false);
    rig.drive.readBack();
    let way = 0,
      turned = 0,
      last = Number.NaN;
    for (let i = 0; i < 6 * 60 && turned < Math.PI / 2; i++) {
      const { x, z } = c;
      tick(rig, c, sliding ? 1 : 0.35, 1, sliding);
      rig.drive.readBack();
      const dx = c.x - x,
        dz = c.z - z,
        dir = Math.atan2(dx, -dz);
      way += Math.hypot(dx, dz);
      if (!Number.isNaN(last)) turned += Math.atan2(Math.sin(dir - last), Math.cos(dir - last));
      last = dir;
    }
    return way;
  }

  it('a slide takes a tight corner in clearly less way than gripping at town speeds', () => {
    // measured, sliding against gripping: 6.3 against 8.7 m at 30 km/h, 8.7 against 10.9 at 40, 11.6 against 13.1 at
    // 50 and 15.4 against 17.5 at 60. Before #2864's playtest a slide pulled no harder than gripping, and gained nothing
    // from about 45 km/h. From 79 km/h it pulls no harder than gripping again (above), and gains only the speed it scrubs
    for (const [kmh, share] of [
      [30, 0.8],
      [40, 0.85],
      [50, 0.92],
      [60, 0.92],
    ]) {
      const v = kmh / 3.6;
      expect(cornerWay(v, true)).toBeLessThan(share * cornerWay(v, false));
    }
  });

  it('swings out quickly at town speeds: half a radian of slide within a third of a second at 8 to 12 m/s', () => {
    for (const speed of [8, 12]) {
      const at = slide(speed, 1, () => 1).steps.findIndex(s => Math.abs(s.slip) > 0.5);
      expect(at).toBeGreaterThan(0);
      expect(at * STEP_S).toBeLessThan(0.33); // about 0.15 and 0.25 s; 0.33 and 0.43 s at the old DRIFT_ASSIST_MS2 35
    }
  });

  it('a steady countersteer holds half a radian, charging an orange spark, and letting go fires the long turbo', () => {
    // swung out toward its wall in half a second, then countersteered: the angle eases down over two or three seconds to
    // where the car's own countersteer meets the oversteer the steering leaves, (drift-oversteer + drift-steer-rate ×
    // steer) / drift-self-catch, as holdSlide holds the two: about 0.43 to 0.49 rad at −0.18 as tuned, as the slide
    // powers on from a donut's speed, where its wall is wider and the car's own countersteer weaker
    const steer = -0.18,
      { rig, c, steps } = slide(10, 6, i => (i < 30 ? 1 : steer)),
      { DRIFT_OVERSTEER: oversteer, DRIFT_STEER_RATE: steerRate, DRIFT_SELF_CATCH: selfCatch } = RAPIER_DRIVE,
      expectedAt = (speed: number) =>
        (oversteer + Math.max(steerRate, oversteer + 0.5) * steer) /
        Math.min(selfCatch, (0.9 * oversteer) / wallAt(speed));
    for (const s of steps.slice(180)) {
      const expected = expectedAt(s.speed);
      expect(expected).toBeGreaterThan(0.3); // a slide to hold, well off its wall and off straight
      expect(expected).toBeLessThan(0.8 * wallAt(s.speed));
      // measured at most 0.076 off, as the angle lags the wall narrowing past a donut's speed
      expect(Math.abs(s.slip - expected)).toBeLessThan(0.085);
    }
    expect(c.drift).toBe(1);
    expect(c.charge).toBeGreaterThan(TURBO_AT[1]);
    tick(rig, c, 1, steer, false); // Space let go
    tick(rig, c, 1, steer, false);
    expect(c.drift).toBe(0);
    expect(c.boost).toBeGreaterThan(TURBO_S[1] - 0.1);
  });

  it('a slide held off its wall at full throttle powers on, where the share drive() gives only held it', () => {
    // countersteered as above: at physics.drive.drift-throttle 0.55 it gained from 9.8 to 16.4 m/s over five seconds; at
    // drive()'s 0.35 it only held about 8.8, too weak to power round a roundabout
    const { steps, c } = slide(10, 6, i => (i < 30 ? 1 : -0.18)),
      speed = (from: number, to: number) => mean(steps.slice(from, to).map(s => s.speed));
    expect(c.drift).toBe(1); // still a slide, held off its wall
    expect(speed(340, 360)).toBeGreaterThan(speed(50, 70) + 3);
  });

  it('on a keyboard, a countersteer tapped 50 ms in every 200 holds a slide, and it keeps charging', () => {
    const rig = makeRig(wide),
      c = car();
    c.T.handling.steerResponseS = 0.13; // the Volvo's: a key is eased in, not snapped to full
    for (let i = 0; i < 3000 && c.v < 10; i++) tick(rig, c, 1, 0, false);
    rig.drive.readBack();
    const opens: number[] = [];
    for (let i = 0; i < 5 * 60; i++) {
      // half a second of the key into the slide, then the countersteer key tapped: 3 steps down, 9 up
      tick(rig, c, 1, i < 30 ? 1 : (i - 30) % 12 < 3 ? -1 : 0, true);
      rig.drive.readBack();
      expect(c.drift).toBe(1); // a slide throughout
      if (i >= 90) opens.push(c.slip * c.drift);
    }
    // measured 0.22 to 0.68 rad, about 0.37 on average: held off its wall (a donut's 1 rad at 10 m/s) and off straight
    expect(Math.min(...opens)).toBeGreaterThan(0.1);
    expect(Math.max(...opens)).toBeLessThan(0.75);
    expect(c.charge).toBeGreaterThan(TURBO_AT[1]); // charged past an orange spark
  });

  it('a full countersteer closes a slide within half a second, never past straight, and keeps it a slide with no turbo', () => {
    const { rig, c, steps } = slide(10, 2, i => (i < 40 ? 1 : -1)),
      after = steps.slice(40),
      closed = after.findIndex(s => Math.abs(s.slip) < 0.05);
    expect(steps[39].slip).toBeGreaterThan(0.7); // it was wide open
    expect(closed).toBeGreaterThan(0);
    expect(closed * STEP_S).toBeLessThan(0.55); // measured 0.50 s at 10 m/s, 0.35 at 15
    expect(Math.min(...after.map(s => s.slip))).toBeGreaterThan(-0.02); // never over into a slide the other way
    expect(after.every(s => s.drift === 1 && s.boost === 0)).toBe(true); // still sliding, and no turbo yet
    tick(rig, c, 1, -1, false); // Space let go: the slide ends
    tick(rig, c, 1, -1, false);
    rig.drive.readBack();
    expect(c.drift).toBe(0);
    for (let i = 0; i < 5; i++) tick(rig, c, 1, -1, true); // pressed again with the steer held the other way
    rig.drive.readBack();
    expect(c.drift).toBe(-1);
  });

  it('a limping car slid at its wall over the speed it is held to is braked down to it, not stopped short in a step', () => {
    const rig = makeRig(wide),
      c = car();
    for (let i = 0; i < 3000 && c.v < 20; i++) tick(rig, c, 1, 0, false);
    rig.drive.readBack();
    c.dmg = DMG_MAX - 1; // held to just under half its top of 38 m/s, about 18
    let last = Number.NaN,
      most = 0;
    for (let i = 0; i < 90; i++) {
      const { x, z } = c;
      tick(rig, c, 1, 1, true);
      rig.drive.readBack();
      const speed = Math.hypot(c.x - x, c.z - z) / STEP_S;
      if (!Number.isNaN(last)) most = Math.max(most, (last - speed) / STEP_S);
      last = speed;
    }
    // the overspeed brake, and what the sliding tyres scrub: measured 19 m/s², where it lost 1.7 m/s in one step, 103
    // m/s², as it met its wall
    expect(most).toBeLessThan(RAPIER_DRIVE.OVERSPEED_BRAKE_MS2 + 12);
  });

  it('a full countersteer still closes a slide with drift-oversteer at its most and drift-steer-rate at its least', () => {
    const oversteer = RAPIER_DRIVE.DRIFT_OVERSTEER,
      steerRate = RAPIER_DRIVE.DRIFT_STEER_RATE;
    RAPIER_DRIVE.DRIFT_OVERSTEER = 3;
    RAPIER_DRIVE.DRIFT_STEER_RATE = 0.5; // held at drift-oversteer + 0.5
    try {
      const { steps } = slide(10, 2.5, i => (i < 20 ? 1 : -1)),
        closed = steps.slice(20).findIndex(s => Math.abs(s.slip) < 0.05);
      expect(closed).toBeGreaterThan(0); // it opened the slide wider before
      expect(closed * STEP_S).toBeLessThan(1.5);
    } finally {
      RAPIER_DRIVE.DRIFT_OVERSTEER = oversteer;
      RAPIER_DRIVE.DRIFT_STEER_RATE = steerRate;
    }
  });

  it('on grass and gravel at speed, a slide held off its narrower wall still charges a turbo', () => {
    for (const [sf, mu] of [
      [Surface.GRASS, 0.57],
      [Surface.GRAVEL, 0.67],
    ] as const) {
      const rig = makeRig(onSurface(sf)),
        c = car();
      for (let i = 0; i < 3000 && c.v < 12; i++) tick(rig, c, 1, 0, false);
      rig.drive.readBack();
      // its wall at this speed, on this ground (sim/tyre.ts's SURFACE_MU), as slideWidest has it: about 0.36 rad on grass
      // at 12 m/s, 0.42 on gravel. A band measured in radians, 0.15 to 0.05 short of the wall, left little room to charge
      const wall = () =>
        Math.min(
          RAPIER_DRIVE.DRIFT_SLIP_RAD,
          ((RAPIER_DRIVE.LAT_MAX_MS2 - RAPIER_DRIVE.DRIFT_SLIDING_TYRES_MS2) * mu) /
            (c.v * RAPIER_DRIVE.DRIFT_LINE_GRIP),
        );
      // held between three fifths and four fifths of it by a countersteer pressed and let go, as a key would be
      let countering = false;
      for (let i = 0; i < 2 * 60; i++) {
        const open = c.slip * c.drift;
        if (open > 0.8 * wall()) countering = true;
        else if (open < 0.6 * wall()) countering = false;
        tick(rig, c, 1, i < 6 ? 1 : countering ? -1 : 0, true);
        rig.drive.readBack();
      }
      expect(c.drift).toBe(1);
      expect(c.charge).toBeGreaterThan(TURBO_AT[0]); // past the first spark: measured 1.55 s on grass, 1.9 on gravel
    }
  });

  it('with physics.drive.drift-self-catch at its most, a slide left alone still meets its wall', () => {
    const selfCatch = RAPIER_DRIVE.DRIFT_SELF_CATCH;
    RAPIER_DRIVE.DRIFT_SELF_CATCH = 3;
    try {
      const { steps } = slide(10, 4, tapThenLetGo),
        reach = steps.findIndex(s => Math.abs(Math.abs(s.slip) - wallAt(s.speed)) < 0.05);
      expect(reach).toBeGreaterThan(0); // measured 3.1 s
    } finally {
      RAPIER_DRIVE.DRIFT_SELF_CATCH = selfCatch;
    }
  });

  it('with physics.drive.drift-oversteer at its least, a slide left alone still meets its wall and washes out', () => {
    const t = new Tunables();
    registerRapierDriveTunables(t);
    const oversteer = RAPIER_DRIVE.DRIFT_OVERSTEER;
    RAPIER_DRIVE.DRIFT_OVERSTEER = t.entry('physics.drive.drift-oversteer')?.min ?? 0;
    try {
      const { c, steps } = slide(10, 12, tapThenLetGo),
        reach = steps.findIndex(s => Math.abs(Math.abs(s.slip) - wallAt(s.speed)) < 0.05),
        end = steps.findIndex(s => s.speed < DRIVING.DRIFT_KEEP_V);
      // measured: at its wall at 6.1 s, washed out by 6.8 (2.8 and 4.4 at the default 0.8)
      expect(reach).toBeGreaterThan(0);
      expect(end).toBeGreaterThan(reach);
      expect(end * STEP_S).toBeLessThan(8);
      expect(c.drift).toBe(0);
      expect(c.boost).toBe(0);
    } finally {
      RAPIER_DRIVE.DRIFT_OVERSTEER = oversteer;
    }
  });

  it('with physics.drive.drift-wall-drag at its least, a slide left alone still washes out at its wall', () => {
    const t = new Tunables();
    registerRapierDriveTunables(t);
    const wallDrag = RAPIER_DRIVE.DRIFT_WALL_DRAG;
    RAPIER_DRIVE.DRIFT_WALL_DRAG = t.entry('physics.drive.drift-wall-drag')?.min ?? 0;
    try {
      const { c, steps } = slide(10, 12, tapThenLetGo),
        reach = steps.findIndex(s => Math.abs(Math.abs(s.slip) - wallAt(s.speed)) < 0.05),
        end = steps.findIndex(s => s.speed < DRIVING.DRIFT_KEEP_V);
      // measured: at its wall at 2.8 s, washed out by 7.1 (4.4 at the default 3; 18.2 at a floor of 0.5, too long to
      // read as washing out)
      expect(reach).toBeGreaterThan(0);
      expect(end).toBeGreaterThan(reach);
      expect(end * STEP_S).toBeLessThan(8);
      expect(c.drift).toBe(0);
      expect(c.boost).toBe(0);
    } finally {
      RAPIER_DRIVE.DRIFT_WALL_DRAG = wallDrag;
    }
  });

  it('a slide that runs out of speed with Space held starts again once the car is back up to speed, as in drive()', () => {
    const { rig, c } = slide(10, 1, () => 1);
    expect(c.drift).toBe(1);
    for (let i = 0; i < 600 && c.drift !== 0; i++) tick(rig, c, 0, 1, true); // off the throttle, Space and the steer held
    rig.drive.readBack();
    expect(c.drift).toBe(0);
    expect(c.v).toBeLessThan(DRIVING.DRIFT_KEEP_V + 0.5); // it bogged down, not caught
    let again = false;
    for (let i = 0; i < 600 && !again; i++) {
      tick(rig, c, 1, 1, true); // throttle back past DRIFT_MIN_V, Space never let go
      rig.drive.readBack();
      again = c.drift !== 0;
    }
    expect(again).toBe(true);
  });

  it('a slide swung into the other way as it starts stays the slide it started as', () => {
    // Space and right for a sixth of a second, then left: it narrows, and stays a slide to the right
    const { c } = slide(15, 1, i => (i < 10 ? 1 : -1));
    expect(c.drift).toBe(1);
  });

  it('let go, a slide straightens sooner countersteered than with the wheel centred', () => {
    const settle = (lock: number) => {
      const { rig, c } = slide(15, 1, () => 1);
      for (let i = 0; i < 120; i++) {
        const { x, z } = c;
        tick(rig, c, 0.5, lock, false);
        rig.drive.readBack();
        const slip = Math.atan2(
          Math.sin(c.h - Math.atan2(c.x - x, -(c.z - z))),
          Math.cos(c.h - Math.atan2(c.x - x, -(c.z - z))),
        );
        if (Math.abs(slip) < 0.15) return i * STEP_S;
      }
      return Infinity;
    };
    const centred = settle(0),
      countered = settle(-1);
    expect(centred).toBeLessThan(1); // measured 0.63 s, RAPIER_DRIVE.RECOVER_S 0.55
    expect(countered).toBeLessThan(0.8 * centred); // measured 0.40 s; before, the countersteer was the slower of the two
  });

  it('a wide slide let go straightens out over a second and a half, not at once, still going forward', () => {
    const { rig, c } = slide(10, 4, () => 1);
    let slip = 1,
      turned = 0,
      early = 0;
    for (let i = 0; i < 90; i++) {
      if (i === 15) early = slip; // a quarter of a second in: the rear's grip comes back over RECOVER_S, as drive()'s
      const { x, z, h } = c;
      tick(rig, c, 0, 0, false);
      rig.drive.readBack();
      turned += Math.abs(Math.atan2(Math.sin(c.h - h), Math.cos(c.h - h)));
      slip = Math.abs(
        Math.atan2(Math.sin(c.h - Math.atan2(c.x - x, -(c.z - z))), Math.cos(c.h - Math.atan2(c.x - x, -(c.z - z)))),
      );
    }
    expect(early).toBeGreaterThan(0.3);
    expect(slip).toBeLessThan(0.15);
    expect(turned).toBeLessThan((120 * Math.PI) / 180);
    expect(c.v).toBeGreaterThan(0);
  });

  it("turns in about as quickly as drive(), and as far: a full lock at 30 km/h reaches 90% of drive()'s turn within 0.45 s", () => {
    const rig = makeRig(wide),
      c = car();
    c.T.handling.steerResponseS = 0.13; // the Volvo's
    for (let i = 0; i < 3000 && c.v < 30 / 3.6; i++) tick(rig, c, 1, 0, false);
    const yaws: number[] = [];
    for (let i = 0; i < 120; i++) {
      const h = c.h;
      tick(rig, c, 0.35, 1, false);
      rig.drive.readBack();
      yaws.push(Math.atan2(Math.sin(c.h - h), Math.cos(c.h - h)) / STEP_S);
    }
    const asked = yawRate(c.v, 1, c.T.handling.wheelbaseM, RAPIER_DRIVE.LOCK_FADE_MS), // the turn the steering asks at full lock
      steady = yaws.slice(90).reduce((a, b) => a + b, 0) / 30,
      t90 = yaws.findIndex(y => y > 0.9 * asked) * STEP_S;
    expect(t90).toBeGreaterThan(0); // it gets there
    expect(t90).toBeLessThan(0.45); // measured 0.43 s; the tyres alone (physics.drive.steer-assist 0) take 0.82 s
    expect(steady).toBeGreaterThan(0.95 * asked); // measured 2% less; the tyres alone turn 8% less
  });

  it('a slide begun by a tap of Space mid-corner settles once it is let go, with the steering and throttle held', () => {
    const rig = makeRig(wide),
      c = car();
    for (let i = 0; i < 3000 && c.v < 50 / 3.6; i++) tick(rig, c, 1, 0, false);
    for (let i = 0; i < 15; i++) tick(rig, c, 0.5, 1, false);
    for (let i = 0; i < 18; i++) tick(rig, c, 0.5, 1, true); // Space into the bend starts a slide
    let most = 0;
    for (let i = 0; i < 120; i++) {
      tick(rig, c, 1, 1, false);
      most = Math.max(most, Math.abs(c.slip));
      if (i >= 60) expect(Math.abs(c.slip)).toBeLessThan(0.3); // settled within a second: it spun round before
    }
    expect(most).toBeLessThan(DRIVING.DRIFT_MAX_SLIP);
    expect(upright(rig, c)).toBeGreaterThan(0.9);
  });

  it('a turbo fired out of a donut pushes the car on while it straightens, rather than being spent in the slide', () => {
    const { rig, c } = slide(10, 4, i => (i < 30 ? 1 : -0.28)); // held off its wall, charged past an orange spark
    tick(rig, c, 1, 0, false); // Space let go: the turbo fires
    rig.drive.readBack();
    expect(c.boost).toBeGreaterThan(0);
    const from = c.v;
    for (let i = 0; i < 60; i++) tick(rig, c, 1, 0, false);
    rig.drive.readBack();
    expect(c.v).toBeGreaterThan(from + 8); // it fell to a crawl before
  });

  // 22 m/s tips it most, 11° at roll influence 0.6; faster, it hops the curb
  it.each([16, 22, 42])(
    'slid sideways into a curb at %d m/s, it stays on its wheels, its push at the tyres raised toward its centre of mass',
    speed => {
      const heightfield: PhysicsWorldOptions['heightfield'] = {
        nx: 41,
        nz: 41,
        sampleCoordX: i => -100 + i * 5,
        sampleCoordZ: j => -100 + j * 5,
        sampleHeight: () => 0,
        heightAt: () => 0,
      };
      const curb = (x: number) => (x > 3 ? 0.15 : 0), // a 15 cm curb along x = 3, as the ground as drawn has one
        w = new PhysicsWorld(R, { data: makeWorld({}), heightfield, groundAt: curb, props: [] }),
        drive = makeRapierDrive(R, w, { ...wide, heightAt: curb }),
        c = car();
      c.x = 1.6;
      c.vh = Math.PI / 2; // nose north, going east at 16 m/s
      c.v = speed;
      let least = 1;
      for (let i = 0; i < 180; i++) {
        drive.step(c, 0, 0, false, STEP_S);
        w.follow([c], null, c, c);
        w.step();
        drive.readBack();
        const q = drive.poseOf(c)?.rotation;
        if (q) least = Math.min(least, 1 - 2 * (q.x * q.x + q.z * q.z));
      }
      expect(least).toBeGreaterThan(Math.cos((15 * Math.PI) / 180)); // it tipped 27° with the push at the ground
      w.dispose();
    },
  );

  it('full throttle on a road settles at its top speed, as the throttle adds nothing past it', () => {
    const rig = makeRig(wide),
      c = car();
    c.T.max = 20; // reached well inside the test's ground, from its south side
    c.z = 180;
    run(rig, c, 1, 0, 12);
    rig.drive.readBack();
    expect(c.v).toBeGreaterThan(0.97 * c.T.max);
    expect(c.v).toBeLessThan(1.02 * c.T.max); // the engine alone settled 11% over it
  });

  it('a turbo fired rolling backwards pushes the car forward, as drive() adds it to the speed forward', () => {
    const { rig, c } = slide(10, 4, () => 1);
    const drive = rig.drive as unknown as { boost: number };
    run(rig, c, -1, 0, 3); // braked and backing up
    rig.drive.readBack();
    expect(c.v).toBeLessThan(-1);
    const from = c.v;
    drive.boost = 1;
    for (let i = 0; i < 20; i++) tick(rig, c, 0, 0, false);
    rig.drive.readBack();
    expect(c.v).toBeGreaterThan(from + 2);
  });

  it('a slide at 20 m/s runs wider but never past its slip cap', () => {
    const { steps } = slide(20, 1.5, () => 1); // before it washes out at its wall
    expect(steps.every(s => Math.abs(s.slip) < DRIVING.DRIFT_MAX_SLIP + 0.1)).toBe(true);
    expect(steps.slice(30).every(s => s.yaw > 0)).toBe(true);
    // wider: its angle held to what a slide may pull as it slows from 20 m/s, about 0.5 to 0.7 rad, which turns it
    // about 2.1 rad/s
    expect(mean(steps.slice(-60).map(s => s.yaw))).toBeLessThan(2.2);
  });

  it('its drawn front wheels point into a fast gripping turn, and against a held slide', () => {
    // the angle vehicle-visuals.ts draws, from each step's move, for a right-hand turn at about 20 m/s: + into the bend
    const drawn = (steer: number, space: boolean) => {
      const rig = makeRig(wide),
        c = car(),
        L = c.T.handling.wheelbaseM,
        r = c.T.handling.rearAxleM;
      for (let i = 0; i < 3000 && c.v < 20; i++) {
        tick(rig, c, 1, 0, false);
        rig.drive.readBack();
      }
      const angles: number[] = [];
      for (let i = 0; i < 90; i++) {
        const x0 = c.x,
          z0 = c.z,
          h0 = c.h;
        tick(rig, c, space ? 1 : 0.6, steer, space);
        rig.drive.readBack();
        const share = drawnSlideShare(c.v, c.slip, c.drift);
        if (i > 20) angles.push(frontAxleAngle(c.x - x0, c.z - z0, c.h, c.h - h0, L, r, share));
      }
      return angles;
    };
    for (const steer of [0.5, 1]) {
      expect(drawn(steer, false).every(a => a > 0)).toBe(true);
      expect(mean(drawn(steer, true))).toBeLessThan(0);
    }
  });

  describe("with Plåt-Pelle's parts and the car's damage, as in drive()", () => {
    // the sideways pull it holds at full lock from 15 m/s, its tyres at their limit (m/s²)
    const cornering = (parts: Car['parts'], deps: RapierDeps = wide, fromMs = 15) => {
      const rig = makeRig(deps),
        c = { ...car(), parts } as Car;
      for (let i = 0; i < 3000 && c.v < fromMs; i++) tick(rig, c, 1, 0, false);
      let h = c.h,
        pull = 0;
      for (let i = 0; i < 60; i++) {
        tick(rig, c, 0.4, 1, false);
        pull += c.v * (Math.atan2(Math.sin(c.h - h), Math.cos(c.h - h)) / STEP_S);
        h = c.h;
      }
      return pull / 60;
    };
    // how far it stops from 15 m/s on the brake (m)
    const stopping = (parts: Car['parts']) => {
      const rig = makeRig(wide),
        c = { ...car(), parts } as Car;
      for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
      const z0 = c.z;
      for (let i = 0; i < 600 && c.v > 0.2; i++) tick(rig, c, -1, 0, false); // S
      return z0 - c.z;
    };
    // the fastest it goes in `seconds` of full throttle from rest (m/s), from the test ground's south end northward
    const speedAfter = (c: Car, seconds: number) => {
      const rig = makeRig(wide);
      c.z = 180;
      let most = 0;
      for (let i = 0; i < seconds * 60; i++) {
        tick(rig, c, 1, 0, false);
        most = Math.max(most, c.v);
      }
      return most;
    };

    it('stops shorter on sport brakes, and shorter still on racing ones', () => {
      const stock = stopping({}),
        sport = stopping({ [PART_SLOTS.BRAKES]: 'sport' }),
        racing = stopping({ [PART_SLOTS.BRAKES]: 'racing' });
      expect(sport).toBeLessThan(stock * 0.9); // drive(): a quarter harder
      expect(racing).toBeLessThan(sport * 0.92);
    });

    it('corners harder on sport tyres at speed', () => {
      // at 20 m/s, where the grip cap holds the turn: at 15 the wheels' lock holds it first, on either tyre
      expect(cornering({ [PART_SLOTS.TYRES]: 'sport' }, wide, 20)).toBeGreaterThan(cornering({}, wide, 20) * 1.1);
    });

    it("keeps more grip on Hagabanan's dirt on studded tyres", () => {
      const dirt: RapierDeps = { ...wide, surfaceAt: () => Surface.UNPAVED, onTrack: () => true };
      const stock = cornering({}, dirt),
        studded = cornering({ [PART_SLOTS.TYRES]: 'studded' }, dirt);
      // studded: 1.1 everywhere and 1.25 more on the dirt, against stock's 1
      expect(studded).toBeGreaterThan(stock * 1.2);
      // on the track's paving the dirt's share doesn't count: only the 1.1
      const paved: RapierDeps = { ...wide, onTrack: () => true };
      expect(cornering({ [PART_SLOTS.TYRES]: 'studded' }, paved)).toBeLessThan(cornering({}, paved) * 1.18);
    });

    it('is held to a lower top speed when damaged, or on a flat tyre', () => {
      const whole = speedAfter(car(), 8),
        limping = speedAfter({ ...car(), dmg: DMG_MAX - 1 } as Car, 8),
        flat = speedAfter({ ...car(), flat: WHEEL.REAR_LEFT } as Car, 8),
        top = car().T.max;
      expect(whole).toBeGreaterThan(0.6 * top + 2); // whole, it is past both limits by then
      expect(limping).toBeLessThan(0.47 * top + 0.5); // drive(): just under half, just before it's wrecked
      expect(flat).toBeLessThan(DRIVING.FLAT_TOP * top + 0.5);
    });

    it('a slide at full throttle never takes a limping car past the speed it is held to', () => {
      const rig = makeRig(wide),
        c = { ...car(), dmg: DMG_MAX - 1 } as Car;
      c.T = { ...c.T, acc: 12 }; // quick enough that a slide at full throttle gains speed (12 × 0.35 > 2.5)
      for (let i = 0; i < 3000 && c.v < 14; i++) tick(rig, c, 1, 0, false);
      let most = 0;
      for (let i = 0; i < 6 * 60; i++) {
        tick(rig, c, 1, i < 30 ? 1 : -0.45, true); // held off its wall, where it would wash out
        most = Math.max(most, c.v);
      }
      expect(most).toBeLessThan(0.47 * c.T.max + 0.5); // drive(): just under half its top, just before it's wrecked
      expect(most).toBeGreaterThan(0.44 * c.T.max); // and it got there, still sliding: the cap held it, not an early end
    });

    it('wrecked, it goes nowhere on the throttle, and one wrecked at speed rolls to a stop without a kick back', () => {
      const rig = makeRig(wide),
        still = { ...car(), dmg: DMG_MAX } as Car;
      run(rig, still, 1, 0, 2);
      expect(Math.hypot(still.x, still.z)).toBeLessThan(0.2);
      const moving = makeRig(wide),
        c = car();
      c.z = 150;
      for (let i = 0; i < 3000 && c.v < 10; i++) tick(moving, c, 1, 0, false);
      c.dmg = DMG_MAX;
      let lowest = Infinity;
      for (let i = 0; i < 4 * 60; i++) {
        tick(moving, c, 1, 0, false);
        lowest = Math.min(lowest, c.v);
      }
      expect(Math.abs(c.v)).toBeLessThan(0.2); // stopped
      expect(lowest).toBeGreaterThan(-0.2); // and never pushed back past it
    });

    it('a flat tyre pulls it toward its side', () => {
      const pulled = (flat: number) => {
        const rig = makeRig(wide),
          c = { ...car(), flat } as Car;
        run(rig, c, 0.6, 0, 3);
        return c.h;
      };
      expect(pulled(WHEEL.FRONT_RIGHT)).toBeGreaterThan(0.05); // right: the heading grows toward east
      expect(pulled(WHEEL.FRONT_LEFT)).toBeLessThan(-0.05);
    });
  });

  it('left mid-slide by a respawn, it keeps no slide or turbo to fire when driven again', () => {
    const rig = makeRig(wide),
      c = car();
    for (let i = 0; i < 600 && c.v < 10; i++) tick(rig, c, 1, 0, false);
    for (let i = 0; i < 2 * 60; i++) tick(rig, c, 1, 1, true); // a slide long enough to charge a turbo
    expect(c.drift).toBe(1);
    for (let i = 0; i < 10; i++) {
      // the player is gone with no stop: the car is only held, as the game holds a car left standing
      rig.drive.hold();
      rig.host.world.step();
      rig.drive.readBack();
    }
    expect(c.drift).toBe(0);
    expect(c.boost).toBe(0);
    tick(rig, c, 1, 0, false); // back in, Space up: what would end a slide and fire its turbo
    rig.drive.readBack();
    expect(c.boost).toBe(0);
  });

  it('a flick at speed breaks the rear loose, as in drive()', () => {
    const rig = makeRig(wide),
      c = car();
    run(rig, c, 1, 0, 3);
    run(rig, c, 1, -1, 0.4); // held left long enough to load the car
    expect(c.flickHeld).toBeGreaterThanOrEqual(0.3);
    expect(c.loose).toBe(0);
    tick(rig, c, 1, 1, false); // thrown right
    tick(rig, c, 1, 1, false);
    expect(c.loose).toBeGreaterThan(0);
  });

  it('driven into a wall, it crashes, hard enough to dent it', () => {
    const host = makeHost(),
      wall = host.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, 1, -30));
    host.world.createCollider(R.ColliderDesc.cuboid(20, 1, 0.5), wall);
    const hits: number[] = [],
      drive = makeRapierDrive(R, host, { ...wide, crash: (_c, _hit, impact) => hits.push(impact) }),
      c = car();
    for (let i = 0; i < 6 * 60 && hits.length === 0; i++) {
      drive.step(c, 1, 0, false, STEP_S);
      host.world.step();
    }
    expect(hits.length).toBeGreaterThan(0);
    expect(Math.max(...hits)).toBeGreaterThan(7); // past CRASH_MIN_MS, where damage starts
  });

  it('driven into a wall with one corner, the hit still counts as a crash', () => {
    const host = makeHost(),
      wall = host.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(-20, 1, -30));
    host.world.createCollider(R.ColliderDesc.cuboid(20, 1, 0.5), wall); // its end at x = 0: the car's right half misses it
    const hits: number[] = [],
      drive = makeRapierDrive(R, host, { ...wide, crash: (_c, _hit, impact) => hits.push(impact) }),
      c = car();
    for (let i = 0; i < 6 * 60 && hits.length === 0; i++) {
      drive.step(c, 1, 0, false, STEP_S);
      host.world.step();
    }
    expect(Math.max(0, ...hits)).toBeGreaterThan(7);
  });

  it('counts a hit near the speed it came in at, as drive() does, whole front or one corner', () => {
    // drive() counts the speed into the wall; the turn a corner hit adds may lift it a little, not by half again
    for (const x of [0, -20]) {
      const host = makeHost(),
        wall = host.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, 1, -30));
      host.world.createCollider(R.ColliderDesc.cuboid(20, 1, 0.5), wall);
      const hits: { impact: number; before: number }[] = [],
        drive = makeRapierDrive(R, host, {
          ...wide,
          crash: (_c, _hit, impact, _t, before) => hits.push({ impact, before }),
        }),
        c = car();
      for (let i = 0; i < 6 * 60 && hits.length === 0; i++) {
        drive.step(c, 1, 0, false, STEP_S);
        host.world.step();
      }
      const [first] = hits;
      expect(first.impact).toBeGreaterThan(first.before * 0.9);
      expect(first.impact).toBeLessThan(first.before * 1.2); // measured: 1.06 whole, 1.14 one corner
    }
  });

  it("glanced off a wall, it keeps the hit's spin: the steering assist holds off, then comes back", () => {
    const holdS = RAPIER_DRIVE.ASSIST_AFTER_CRASH_S;
    try {
      // 0.3 s after the hit: about the turn it makes with the assist held off for good, where the assist at once took a
      // third of it (measured: 0.39 rad held off, 0.42 never back, 0.25 at once)
      const held = glanceOffWall(1, holdS, 0.3),
        never = glanceOffWall(1, 100, 0.3),
        atOnce = glanceOffWall(1, 0, 0.3);
      expect(held.hits).toBeGreaterThan(0);
      expect(held.turned).toBeGreaterThan(0.85 * never.turned);
      expect(atOnce.turned).toBeLessThan(0.75 * held.turned);
      // past the hold the assist is back: a full lock turns in as quickly as a car never hit (0.45 s, above), where with
      // it still held off the tyres alone take twice as long (measured: 0.25 s, against 0.55 s)
      const turnIn = (holdFor: number) => {
        const { rig, c } = glanceOffWall(1.2, holdFor, holdS + 0.2),
          yaws: number[] = [];
        for (let i = 0; i < 60; i++) {
          const h = c.h;
          tick(rig, c, 0.35, 1, false);
          rig.drive.readBack();
          yaws.push((c.h - h) / STEP_S);
        }
        const asked = limitYawRate(
          yawRate(c.v, 1, c.T.handling.wheelbaseM, RAPIER_DRIVE.LOCK_FADE_MS),
          c.v,
          RAPIER_DRIVE.LAT_MAX_MS2,
        );
        const at = yaws.findIndex(y => y > 0.9 * asked);
        return at < 0 ? Infinity : at * STEP_S; // the tyres alone may never reach the turn the steering asks
      };
      const back = turnIn(holdS),
        stillHeld = turnIn(100);
      expect(back).toBeGreaterThan(0);
      expect(back).toBeLessThan(0.45);
      expect(stillHeld).toBeGreaterThan(back + 0.15);
    } finally {
      RAPIER_DRIVE.ASSIST_AFTER_CRASH_S = holdS;
    }
  });

  it('landing from a drop is no crash', () => {
    const host = makeHost(),
      hits: number[] = [],
      drive = makeRapierDrive(R, host, { ...wide, crash: (_c, _hit, impact) => hits.push(impact) }),
      c = car();
    for (let i = 0; i < 60; i++) {
      drive.step(c, 0, 0, false, STEP_S);
      host.world.step();
    }
    const body = (drive as unknown as { body: InstanceType<Rapier['RigidBody']> }).body; // lifted 3 m and dropped
    const t = body.translation();
    body.setTranslation({ x: t.x, y: t.y + 3, z: t.z }, true);
    for (let i = 0; i < 2 * 60; i++) {
      drive.step(c, 0, 0, false, STEP_S);
      host.world.step();
    }
    expect(hits).toEqual([]);
  });

  it("backs up no faster than drive()'s top speed in reverse", () => {
    const rig = makeRig(wide),
      c = car();
    run(rig, c, -1, 0, 8);
    expect(c.v).toBeLessThan(-REVERSE_TOP_MS + 1); // it got there
    expect(c.v).toBeGreaterThan(-REVERSE_TOP_MS - 0.3); // and no further: without the cap it passes 20 m/s
  });

  it("is held to its off-road share off the road, a better one on Hagabanan's dirt, and to a wade in water", () => {
    // 12 s at full throttle reaches each limit, and about 400 m: a ground and a world wide enough for it
    const topOn = (deps: RapierDeps) => {
      const host = makeHost(700),
        rig = { host, drive: makeRapierDrive(R, host, { ...deps, bounds: [-600, -600, 600, 600] }) },
        c = car();
      run(rig, c, 1, 0, 12);
      return c.v;
    };
    const road = topOn(wide),
      grass = topOn({ ...wide, onRoad: () => false }),
      dirt = topOn({ ...wide, onRoad: () => false, onTrack: () => true }),
      wet = topOn({ ...wide, inWater: () => true });
    expect(grass).toBeLessThan(38 * 0.5 + 0.5); // T.off: half its top speed
    expect(grass).toBeGreaterThan(38 * 0.5 - 2);
    expect(dirt).toBeGreaterThan(grass + 2); // the dirt share: three quarters
    expect(dirt).toBeLessThan(38 * 0.75 + 0.5);
    expect(road).toBeGreaterThan(dirt + 2);
    expect(wet).toBeLessThan(WATER_TOP_MS + 0.3);
  });

  it('a car left standing that something else moves is let go, and is met where it is, not where it stood', () => {
    const heightfield: PhysicsWorldOptions['heightfield'] = {
      nx: 41,
      nz: 41,
      sampleCoordX: i => -100 + i * 5,
      sampleCoordZ: j => -100 + j * 5,
      sampleHeight: () => 0,
      heightAt: () => 0,
    };
    const w = new PhysicsWorld(R, { data: makeWorld({}), heightfield, props: [] }),
      drive = makeRapierDrive(R, w, flat),
      c = car(),
      hit = newSegmentHit();
    for (let i = 0; i < 30; i++) {
      drive.step(c, 0, 0, false, STEP_S);
      w.follow([c], null, c, c);
      w.step();
      drive.readBack();
    }
    // on foot beside it: held, not driven
    for (let i = 0; i < 30; i++) {
      drive.hold();
      w.follow([c], null, c, null);
      w.step();
      drive.readBack();
    }
    expect(drive.poseOf(c)).not.toBeNull(); // still its body while nothing else moves it
    const stoodZ = c.z;
    // a friend drives off in it, a little each step: the body neither pulls it back nor stays behind as the car
    for (let i = 0; i < 30; i++) {
      c.z -= 0.2;
      drive.hold();
      w.follow([c], null, c, null);
      w.step();
      drive.readBack();
    }
    expect(c.z).toBeCloseTo(stoodZ - 6, 5);
    expect(drive.poseOf(c)).toBeNull();
    expect(w.castSegment(-10, 1, stoodZ, 10, 1, stoodZ, null, hit)).toBe(false); // nothing left where it stood
    expect(w.castSegment(-10, 1, c.z, 10, 1, c.z, null, hit)).toBe(true); // and it is met where it is
    expect(hit.car).toBe(c);
    // driven again, it gets a body of its own once more
    drive.step(c, 0, 0, false, STEP_S);
    expect(drive.poseOf(c)).not.toBeNull();
    w.dispose();
  });

  it('a car the game holds in place, as on the garage lift, keeps its body though the game moves it', () => {
    const rig = makeRig(),
      c = car();
    run(rig, c, 0, 0, 0.5);
    for (let i = 0; i < 30; i++) {
      c.z -= 0.001; // drive() standing it on the lift, from the little speed the body left it
      rig.drive.holdInPlace(c);
      rig.drive.hold();
      rig.host.world.step();
      rig.drive.readBack();
    }
    expect(rig.drive.poseOf(c)).not.toBeNull();
  });

  it('removing the driven car drops its body', () => {
    const rig = makeRig(),
      c = car();
    run(rig, c, 1, 0, 1);
    expect(rig.drive.poseOf(c)).not.toBeNull();
    rig.drive.remove(c);
    expect(rig.drive.poseOf(c)).toBeNull();
  });
});

describe('a held slide’s charge band', () => {
  // the narrowest band a player can hold a charge in (rad): a few steps' swing of a held slide
  const SLIDE_CHARGE_LEAST_BAND_RAD = 0.03;
  // at every end of the ranges of the keys that set it, and from the narrowest wall up, the band stays open and wide
  // enough to hold a slide in
  it('stays open, wide enough to hold, at the ends of the tunables and at the narrowest wall', () => {
    const t = new Tunables();
    registerRapierDriveTunables(t);
    const keys = ['drift-at-wall', 'drift-charge-share', 'drift-charge-slip'].map(k => `physics.drive.${k}`);
    const ends = (key: string) => {
      const e = t.entry(key);
      if (!e) throw new Error(`no ${key}`);
      return [e.min, e.max];
    };
    const [atWallKey, shareKey, slipKey] = keys;
    try {
      for (const atWall of ends(atWallKey))
        for (const share of ends(shareKey))
          for (const slip of ends(slipKey)) {
            t.set(atWallKey, atWall);
            t.set(shareKey, share);
            t.set(slipKey, slip);
            for (let wall = SLIDE_LEAST_WALL_RAD; wall <= 1.5; wall += 0.01) {
              const { from, to } = slideChargeBand(wall);
              const at = `at-wall ${atWall}, share ${share}, slip ${slip}, wall ${wall}`;
              expect(to, at).toBeGreaterThan(from);
              expect(to - from, at).toBeGreaterThanOrEqual(SLIDE_CHARGE_LEAST_BAND_RAD);
            }
          }
    } finally {
      t.reset();
    }
  });

  // the sweep above starts at SLIDE_LEAST_WALL_RAD, which is the narrowest wall only while no slide's cap can be tuned
  // under it: slideWidest gives way to a cap below the floor
  it('lets no slide cap be tuned narrower than the least wall', () => {
    const t = new Tunables();
    registerCarTunables(t);
    registerRapierDriveTunables(t);
    const caps = t.keys().filter(k => k === 'physics.drive.drift-slip' || k.endsWith('.drift-max-slip'));
    expect(caps).toContain('physics.drive.drift-slip');
    expect(caps).toContain('driving.drift-max-slip');
    // a car type's own cap (the bike's, vehicle-spec.ts), so the check doesn't drop them if the names change
    expect(caps.some(k => k.startsWith('vehicle.'))).toBe(true);
    for (const key of caps) expect(t.entry(key)?.min, key).toBeGreaterThanOrEqual(SLIDE_LEAST_WALL_RAD);
  });
});
