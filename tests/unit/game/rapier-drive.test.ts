import { describe, expect, it } from 'vitest';
import type { Car } from '#game/cars';
import { type DriveHost, makeRapierDrive, type RapierDeps } from '#game/rapier-drive';
import { STEP_S } from '#game/sim/fixed-step';
import { yawRate } from '#game/sim/handling';
import { PhysicsWorld, type PhysicsWorldOptions, type Rapier } from '#game/sim/physics-world';
import { RAPIER_DRIVE } from '#game/sim/rapier-drive-tunables';
import { noMods } from '#game/sim/upgrades';
import { makeWorld } from '../world/fixture';

// the engine as main.ts gets it: loaded once, initialised, then handed to the drive
const R = (await import('@dimforge/rapier3d-compat')).default as unknown as Rapier;
await R.init();

// A bare Rapier world in place of the shared PhysicsWorld: gravity and a large flat ground at y = 0, and the shared
// world's externally-driven-car flag as a no-op (there are no kinematic cars here).
function makeHost(): DriveHost {
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = STEP_S;
  const ground = world.createRigidBody(R.RigidBodyDesc.fixed());
  world.createCollider(R.ColliderDesc.cuboid(200, 1, 200).setTranslation(0, -1, 0), ground);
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
    limiterOff: false,
    T: {
      lengthM: 4.6,
      widthM: 1.7,
      acc: 7,
      max: 38,
      handling: { wheelbaseM: 2.8, rearAxleM: 1.35 },
    },
  }) as unknown as Car; // test-only: the fields the Rapier model doesn't read are left out

const flat: RapierDeps = { heightAt: () => 0, bounds: [-50, -50, 50, 50] };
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

describe('rapier drive', () => {
  it('drives forward under throttle (the car faces −z at heading 0)', () => {
    const rig = makeRig(),
      c = car();
    run(rig, c, 1, 0, 3);
    expect(c.v).toBeGreaterThan(2);
    expect(c.z).toBeLessThan(-2);
    expect(Math.abs(c.x)).toBeLessThan(0.5);
  });

  it('turns at about the rate the existing model does at 15 m/s', () => {
    const rig = makeRig(),
      c = car();
    for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false); // up to speed on a straight
    const v = c.v,
      h0 = c.h;
    for (let i = 0; i < 30; i++) tick(rig, c, 0.3, 0.5, false); // half a second at a steady right steer
    const rate = (c.h - h0) / 0.5;
    expect(rate).toBeGreaterThan(0.8 * yawRate(v, 0.5, 2.8));
    expect(rate).toBeLessThan(1.2 * yawRate(v, 0.5, 2.8));
  });

  it('braking straight from 15 m/s stops the car without rolling it back', () => {
    const rig = makeRig(),
      c = car();
    for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
    let lowest = Infinity;
    for (let i = 0; i < 120; i++) {
      tick(rig, c, 0, 0, true); // two seconds with Space held, straight
      lowest = Math.min(lowest, c.v);
    }
    expect(c.v).toBeLessThan(0.5); // stopped
    expect(lowest).toBeGreaterThan(-0.2); // and never rolling back
  });

  it('Space and a steer above speed start a slide, and letting go of Space ends it', () => {
    const rig = makeRig(),
      c = car();
    for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
    for (let i = 0; i < 30; i++) tick(rig, c, 0.3, 0.5, true);
    expect(c.drift).not.toBe(0);
    for (let i = 0; i < 10; i++) tick(rig, c, 0.3, 0.5, false);
    expect(c.drift).toBe(0);
  });

  it('after a hard slide runs out of speed, the throttle still works while Space is held', () => {
    const rig = makeRig(),
      c = car();
    for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
    for (let i = 0; i < 240; i++) tick(rig, c, 0.3, 1, true); // four seconds of full-lock slide with Space
    const slow = c.v;
    expect(slow).toBeLessThan(6);
    for (let i = 0; i < 60; i++) tick(rig, c, 1, 0, true); // Space still held, full throttle
    expect(c.v).toBeGreaterThan(slow + 1);
  });

  it('with Space held the rear slides under steer, turning faster but not spinning out', () => {
    const rig = makeRig();
    const grip = car();
    for (let i = 0; i < 3000 && grip.v < 15; i++) tick(rig, grip, 1, 0, false);
    const hGrip0 = grip.h;
    for (let i = 0; i < 60; i++) tick(rig, grip, 0.3, 0.5, false);
    const plain = grip.h - hGrip0; // one second, steer right, no Space
    const slide = car();
    for (let i = 0; i < 3000 && slide.v < 15; i++) tick(rig, slide, 1, 0, false);
    const hSlide0 = slide.h;
    for (let i = 0; i < 60; i++) tick(rig, slide, 0.3, 0.5, true);
    const turned = slide.h - hSlide0;
    expect(turned).toBeGreaterThan(1.3 * plain);
    for (let i = 0; i < 60; i++) tick(rig, slide, 0.3, 0.5, true);
    expect(Math.abs(slide.h - hSlide0)).toBeLessThan(Math.PI);
  });

  it('keeps the car inside the world edge when it is driven at it', () => {
    const rig = makeRig(),
      c = car();
    run(rig, c, 1, 0, 15); // −z from the middle runs into the edge at z = −50 within seconds
    expect(c.z).toBeGreaterThanOrEqual(-46 - 1e-6);
    expect(c.z).toBeLessThan(-40);
  });

  it('an engine tune makes the car quicker, as it does in drive()', () => {
    const plain = car(),
      tuned = { ...car(), mods: { ...noMods(), engine: true } } as Car;
    run(makeRig(), plain, 1, 0, 2);
    run(makeRig(), tuned, 1, 0, 2);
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

  it('a car made again every step drives as one that never is: its pose, speed and slide carry over', () => {
    // a slide at speed, stepped the same way twice: once as it is, once made again every step, as a slider dragged
    // across the mass does (the numbers unchanged, so only the rebuild differs)
    const slide = (rebuild: boolean) => {
      const rig = makeRig(),
        c = car();
      for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
      for (let i = 0; i < 50; i++) {
        if (rebuild) RAPIER_DRIVE.generation++;
        tick(rig, c, 0.3, 0.5, true);
      }
      return c;
    };
    const kept = slide(false),
      remade = slide(true);
    expect(kept.drift).not.toBe(0); // it is a slide
    expect(remade.x).toBeCloseTo(kept.x, 3);
    expect(remade.z).toBeCloseTo(kept.z, 3);
    expect(remade.h).toBeCloseTo(kept.h, 3);
    expect(remade.v).toBeCloseTo(kept.v, 3);
    expect(remade.drift).toBe(kept.drift);
  });

  it('brakes as hard at any mass', () => {
    const stopsIn = () => {
      const rig = makeRig(),
        c = car();
      for (let i = 0; i < 3000 && c.v < 15; i++) tick(rig, c, 1, 0, false);
      let steps = 0;
      for (; steps < 600 && c.v > 0.5; steps++) tick(rig, c, 0, 0, true);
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

  it('removing the driven car drops its body', () => {
    const rig = makeRig(),
      c = car();
    run(rig, c, 1, 0, 1);
    expect(rig.drive.poseOf(c)).not.toBeNull();
    rig.drive.remove(c);
    expect(rig.drive.poseOf(c)).toBeNull();
  });
});
