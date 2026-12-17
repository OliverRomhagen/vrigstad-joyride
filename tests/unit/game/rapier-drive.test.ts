import { describe, expect, it } from 'vitest';
import { type Car, CarMode } from '#game/cars';
import { makeRapierDrive, type RapierDeps } from '#game/rapier-drive';
import { yawRate } from '#game/sim/handling';
import type { Rapier } from '#game/sim/physics-world';
import { RAPIER_DRIVE } from '#game/sim/rapier-drive-tunables';
import { noMods } from '#game/sim/upgrades';

// the engine as main.ts gets it: loaded once, initialised, then handed to the drive
const R = (await import('@dimforge/rapier3d-compat')).default as unknown as Rapier;
await R.init();
const createRapierDrive = (deps: RapierDeps) => makeRapierDrive(R, deps);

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

const flat: RapierDeps = { heightAt: () => 0, bounds: [-50, -50, 50, 50], nx: 11, nz: 11, buildings: [] };

// Runs the model for `seconds` at 60 frames a second, the way the loop does.
function run(
  drive: Awaited<ReturnType<typeof createRapierDrive>>,
  c: Car,
  thr: number,
  steer: number,
  seconds: number,
) {
  for (let i = 0; i < seconds * 60; i++) drive.step(c, thr, steer, false, 1 / 60);
}

describe('rapier drive', () => {
  it('puts the terrain where heightAt says, with x and z not swapped', async () => {
    // slopes of different size along x and along z, so a swap of the two axes shows
    const drive = await createRapierDrive({ ...flat, heightAt: (x, z) => 0.1 * x + 0.3 * z });
    for (const [x, z] of [
      [0, 0],
      [13, -7],
      [-30, 20],
    ] as const) {
      expect(drive.groundY(x, z)).toBeCloseTo(0.1 * x + 0.3 * z, 1);
    }
  });

  it('drives forward under throttle (the car faces −z at heading 0)', async () => {
    const drive = await createRapierDrive(flat);
    const c = car();
    run(drive, c, 1, 0, 3);
    expect(c.v).toBeGreaterThan(2);
    expect(c.z).toBeLessThan(-2);
    expect(Math.abs(c.x)).toBeLessThan(0.5);
  });

  it('turns at about the rate the existing model does at 15 m/s', async () => {
    const drive = await createRapierDrive(flat);
    const c = car();
    for (let i = 0; i < 3000 && c.v < 15; i++) drive.step(c, 1, 0, false, 1 / 60); // up to speed on a straight
    const v = c.v,
      h0 = c.h;
    for (let i = 0; i < 30; i++) drive.step(c, 0.3, 0.5, false, 1 / 60); // half a second at a steady right steer
    const rate = (c.h - h0) / 0.5;
    expect(rate).toBeGreaterThan(0.8 * yawRate(v, 0.5, 2.8));
    expect(rate).toBeLessThan(1.2 * yawRate(v, 0.5, 2.8));
  });

  it('braking straight from 15 m/s stops the car without rolling it back', async () => {
    const drive = await createRapierDrive(flat);
    const c = car();
    for (let i = 0; i < 3000 && c.v < 15; i++) drive.step(c, 1, 0, false, 1 / 60);
    let lowest = Infinity;
    for (let i = 0; i < 120; i++) {
      drive.step(c, 0, 0, true, 1 / 60); // two seconds with Space held, straight
      lowest = Math.min(lowest, c.v);
    }
    expect(c.v).toBeLessThan(0.5); // stopped
    expect(lowest).toBeGreaterThan(-0.2); // and never rolling back
  });

  it('Space and a steer above speed start a slide, and letting go of Space ends it', async () => {
    const drive = await createRapierDrive(flat);
    const c = car();
    for (let i = 0; i < 3000 && c.v < 15; i++) drive.step(c, 1, 0, false, 1 / 60);
    for (let i = 0; i < 30; i++) drive.step(c, 0.3, 0.5, true, 1 / 60);
    expect(c.drift).not.toBe(0);
    for (let i = 0; i < 10; i++) drive.step(c, 0.3, 0.5, false, 1 / 60);
    expect(c.drift).toBe(0);
  });

  it('after a hard slide runs out of speed, the throttle still works while Space is held', async () => {
    const drive = await createRapierDrive(flat);
    const c = car();
    for (let i = 0; i < 3000 && c.v < 15; i++) drive.step(c, 1, 0, false, 1 / 60);
    for (let i = 0; i < 240; i++) drive.step(c, 0.3, 1, true, 1 / 60); // four seconds of full-lock slide with Space
    const slow = c.v;
    expect(slow).toBeLessThan(6);
    for (let i = 0; i < 60; i++) drive.step(c, 1, 0, true, 1 / 60); // Space still held, full throttle
    expect(c.v).toBeGreaterThan(slow + 1);
  });

  it('with Space held the rear slides under steer, turning faster but not spinning out', async () => {
    const drive = await createRapierDrive(flat);
    const grip = car();
    for (let i = 0; i < 3000 && grip.v < 15; i++) drive.step(grip, 1, 0, false, 1 / 60);
    const hGrip0 = grip.h;
    for (let i = 0; i < 60; i++) drive.step(grip, 0.3, 0.5, false, 1 / 60);
    const plain = grip.h - hGrip0; // one second, steer right, no Space
    const slide = car();
    for (let i = 0; i < 3000 && slide.v < 15; i++) drive.step(slide, 1, 0, false, 1 / 60);
    const hSlide0 = slide.h;
    for (let i = 0; i < 60; i++) drive.step(slide, 0.3, 0.5, true, 1 / 60);
    const turned = slide.h - hSlide0;
    expect(turned).toBeGreaterThan(1.3 * plain);
    for (let i = 0; i < 60; i++) drive.step(slide, 0.3, 0.5, true, 1 / 60);
    expect(Math.abs(slide.h - hSlide0)).toBeLessThan(Math.PI);
  });

  it('a parked car in the way is pushed, and one off the path stays put', async () => {
    const drive = await createRapierDrive(flat);
    const inWay = { ...car(), x: 0, z: -20, mode: CarMode.PARKED } as Car;
    const offPath = { ...car(), x: 30, z: -20, mode: CarMode.PARKED } as Car;
    const c = car();
    for (let i = 0; i < 300; i++) drive.step(c, 1, 0, false, 1 / 60, [inWay, offPath]);
    expect(Math.hypot(inWay.x, inWay.z + 20)).toBeGreaterThan(0.5);
    expect(Math.hypot(offPath.x - 30, offPath.z + 20)).toBeLessThan(0.1);
  });

  it('entering a parked car takes its body, and the car left keeps its own', async () => {
    const drive = await createRapierDrive(flat);
    const first = car();
    const parked = { ...car(), x: 0, z: -20, mode: CarMode.PARKED } as Car;
    drive.step(first, 0, 0, false, 1 / 60, [parked]); // the parked car is near: it becomes a body
    expect(drive.poseOf(parked)).not.toBeNull();
    drive.step(parked, 0, 0, false, 1 / 60, [first]); // the player gets in
    const inside = drive.poseOf(parked);
    expect(inside).not.toBeNull();
    expect(Math.hypot(inside!.position.x - parked.x, inside!.position.z - parked.z)).toBeLessThan(0.5);
    expect(drive.poseOf(first)).not.toBeNull(); // the car left still has its body, roll and all
  });

  it('a rebuild tuned on foot parks the car left instead of dropping its body', async () => {
    const drive = await createRapierDrive(flat);
    const first = car();
    const next = { ...car(), x: 0, z: -20, mode: CarMode.PARKED } as Car;
    try {
      drive.step(first, 0, 0, false, 1 / 60, [next]);
      RAPIER_DRIVE.generation++; // a mass or chassis change while the player is on foot
      drive.step(next, 0, 0, false, 1 / 60, [first]); // the player gets into another car
      expect(drive.poseOf(first)).not.toBeNull();
      expect(drive.poseOf(next)).not.toBeNull();
    } finally {
      RAPIER_DRIVE.generation++;
    }
  });

  it('a car left on foot keeps the mass it was made with when the mass is tuned', async () => {
    const drive = await createRapierDrive(flat);
    const first = car();
    const next = { ...car(), x: 0, z: -20, mode: CarMode.PARKED } as Car;
    const was = RAPIER_DRIVE.MASS_KG;
    try {
      drive.step(first, 0, 0, false, 1 / 60, [next]);
      RAPIER_DRIVE.MASS_KG = was * 2; // the slider moved while the player is on foot
      RAPIER_DRIVE.generation++;
      drive.step(next, 0, 0, false, 1 / 60, [first]);
      // the parked bodies are private; the test reads the one body it needs
      const parked = (drive as unknown as { parked: Map<Car, { body: { mass(): number } }> }).parked;
      expect(parked.get(first)?.body.mass()).toBeCloseTo(was, 3);
    } finally {
      RAPIER_DRIVE.MASS_KG = was;
      RAPIER_DRIVE.generation++;
    }
  });

  it('a removed parked car no longer pushes the player, and removing the driven car drops its body', async () => {
    const drive = await createRapierDrive(flat);
    const inWay = { ...car(), x: 0, z: -20, mode: CarMode.PARKED } as Car;
    const c = car();
    drive.step(c, 0, 0, false, 1 / 60, [inWay]); // the parked car is near: it becomes a body
    expect(drive.poseOf(inWay)).not.toBeNull();
    drive.remove(inWay);
    expect(drive.poseOf(inWay)).toBeNull();
    for (let i = 0; i < 300; i++) drive.step(c, 1, 0, false, 1 / 60, []); // through where it stood
    expect(inWay.z).toBe(-20);
    expect(c.z).toBeLessThan(-18);
    drive.remove(c);
    expect(drive.poseOf(c)).toBeNull();
  });

  it('keeps the car inside the world edge when it is driven at it', async () => {
    const drive = await createRapierDrive(flat);
    const c = car();
    run(drive, c, 1, 0, 15); // −z from the middle runs into the edge at z = −50 within seconds
    expect(c.z).toBeGreaterThanOrEqual(-46 - 1e-6);
    expect(c.z).toBeLessThan(-40);
  });

  it('an engine tune makes the car quicker, as it does in drive()', async () => {
    const plain = car();
    const tuned = { ...car(), mods: { ...noMods(), engine: true } } as Car;
    run(await createRapierDrive(flat), plain, 1, 0, 2);
    run(await createRapierDrive(flat), tuned, 1, 0, 2);
    expect(tuned.v).toBeGreaterThan(plain.v);
  });

  it('turns right for a positive steer (heading grows toward +x, east)', async () => {
    const drive = await createRapierDrive(flat);
    const c = car();
    run(drive, c, 1, 1, 1); // one second: a full-lock turn from rest spins past π after about 2.7 s
    expect(c.h).toBeGreaterThan(0.1);
    expect(c.x).toBeGreaterThan(0.5);
  });

  it('a change of mass makes the driven body again, with the new mass and no old body left', async () => {
    const drive = await createRapierDrive(flat);
    const inner = drive as unknown as { world: { bodies: { len(): number } }; body: { mass(): number } | null };
    const c = car();
    const mass = RAPIER_DRIVE.MASS_KG;
    try {
      run(drive, c, 1, 0, 1);
      const bodies = inner.world.bodies.len();
      expect(inner.body?.mass()).toBeCloseTo(mass, 0);
      RAPIER_DRIVE.MASS_KG = 2 * mass;
      RAPIER_DRIVE.generation++;
      run(drive, c, 1, 0, 1);
      expect(inner.world.bodies.len()).toBe(bodies);
      expect(inner.body?.mass()).toBeCloseTo(2 * mass, 0);
    } finally {
      RAPIER_DRIVE.MASS_KG = mass;
      RAPIER_DRIVE.generation++;
    }
  });

  it('a car made again every step drives as one that never is: its pose, speed and slide carry over', async () => {
    // a slide at speed, stepped the same way twice: once as it is, once made again every step, as a slider dragged
    // across the mass does (the numbers unchanged, so only the rebuild differs)
    const slide = async (rebuild: boolean) => {
      const drive = await createRapierDrive(flat);
      const c = car();
      for (let i = 0; i < 3000 && c.v < 15; i++) drive.step(c, 1, 0, false, 1 / 60);
      for (let i = 0; i < 50; i++) {
        if (rebuild) RAPIER_DRIVE.generation++;
        drive.step(c, 0.3, 0.5, true, 1 / 60);
      }
      return c;
    };
    const kept = await slide(false);
    const remade = await slide(true);
    expect(kept.drift).not.toBe(0); // it is a slide
    expect(remade.x).toBeCloseTo(kept.x, 3);
    expect(remade.z).toBeCloseTo(kept.z, 3);
    expect(remade.h).toBeCloseTo(kept.h, 3);
    expect(remade.v).toBeCloseTo(kept.v, 3);
    expect(remade.drift).toBe(kept.drift);
  });

  it('brakes as hard at any mass', async () => {
    const stopsIn = async () => {
      const drive = await createRapierDrive(flat);
      const c = car();
      for (let i = 0; i < 3000 && c.v < 15; i++) drive.step(c, 1, 0, false, 1 / 60);
      let steps = 0;
      for (; steps < 600 && c.v > 0.5; steps++) drive.step(c, 0, 0, true, 1 / 60);
      return steps;
    };
    const mass = RAPIER_DRIVE.MASS_KG;
    try {
      RAPIER_DRIVE.MASS_KG = 750;
      RAPIER_DRIVE.generation++;
      const light = await stopsIn();
      RAPIER_DRIVE.MASS_KG = 3000;
      RAPIER_DRIVE.generation++;
      const heavy = await stopsIn();
      // a brake fixed at one mass stops the 3000 kg car in about four times the 750 kg one's distance
      expect(heavy).toBeLessThan(1.05 * light);
      expect(heavy).toBeGreaterThan(0.95 * light);
    } finally {
      RAPIER_DRIVE.MASS_KG = mass;
      RAPIER_DRIVE.generation++;
    }
  });
});
