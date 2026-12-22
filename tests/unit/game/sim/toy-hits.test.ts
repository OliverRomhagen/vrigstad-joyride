import { describe, expect, it } from 'vitest';
import { AMMOS, AmmoId } from '#game/sim/ammo';
import { newPlane, PlaneEvent, RC_PLANE, type RcPlane, stepPlane, throwPlane } from '#game/sim/rc-plane';
import {
  downedStick,
  HIT_RADIUS_M,
  hitToy,
  isImmune,
  isSputtering,
  shotPassesPlane,
  stepHits,
  WOBBLE_KICKS_PER_S,
  wornDragK,
  wornSpec,
} from '#game/sim/toy-hits';
import { buildToy, DEFAULT_BUILDS, type GunPart, planeSpecOf, TOY_PARTS } from '#game/sim/toy-parts';

const ammo = (id: AmmoId) => AMMOS.find(a => a.id === id)!;
const GUN = TOY_PARTS.find(p => p.id === 'gegga-gun') as GunPart;

/** A plane in the air, long enough after its throw that hits land on it. */
function flying(): RcPlane {
  const p = newPlane(0, 0, 0, 0);
  throwPlane(p, 0, 0, 0, 0);
  p.y = 30;
  stepHits(p, 2);
  return p;
}

describe('rc plane hits: what each ammo does to a plane', () => {
  it('paints and wobbles with gegga, but never wears the plane', () => {
    const p = flying(),
      roll = p.roll,
      pitch = p.pitch;
    hitToy(p, ammo(AmmoId.GEGGA), GUN, 3, 0.4);
    expect(p.paint).toBeGreaterThan(0);
    expect(p.paintAmmo).toBe(AmmoId.GEGGA);
    expect(p.roll).not.toBe(roll);
    expect(p.pitch).toBeLessThan(pitch); // the nose knocked down
    expect(p.wear).toBe(0);
  });

  it('wears the plane by the gun’s damage with pang, and paints and wobbles it too', () => {
    const p = flying(),
      roll = p.roll;
    hitToy(p, ammo(AmmoId.PANG), GUN, 2, 0.4);
    expect(p.wear).toBeCloseTo(2 * GUN.damage);
    expect(p.paintAmmo).toBe(AmmoId.PANG);
    expect(p.roll).not.toBe(roll);
  });

  it('only paints with dans', () => {
    const p = flying(),
      { roll, pitch } = p;
    hitToy(p, ammo(AmmoId.DANS), GUN, 3, 0.4);
    expect(p.paint).toBeGreaterThan(0);
    expect(p.paintAmmo).toBe(AmmoId.DANS);
    expect([p.roll, p.pitch, p.wear]).toEqual([roll, pitch, 0]);
  });

  it('leaves the wear be when the room’s rule says hits only paint', () => {
    const p = flying();
    hitToy(p, ammo(AmmoId.PANG), GUN, 10, 0.4, false);
    expect(p.wear).toBe(0);
    expect(p.paint).toBeGreaterThan(0);
  });

  it('shoots a trainer down with 46 hits of pang, and not 45', () => {
    const p = flying();
    for (let i = 0; i < 45; i++) expect(hitToy(p, ammo(AmmoId.PANG), GUN, 1, i / 46)).toBe(false);
    expect(p.downed).toBe(false);
    expect(hitToy(p, ammo(AmmoId.PANG), GUN, 1, 0.9)).toBe(true);
    expect(p.downed).toBe(true);
    expect(p.wear).toBe(1);
  });

  it('lands nothing on a plane on its wheels, just thrown, shot down or broken', () => {
    const resting = newPlane(0, 0, 0, 0);
    expect(isImmune(resting)).toBe(true);
    const thrown = newPlane(0, 0, 0, 0);
    throwPlane(thrown, 0, 0, 0, 0);
    expect(isImmune(thrown)).toBe(true);
    stepHits(thrown, 1.4);
    expect(isImmune(thrown)).toBe(true);
    stepHits(thrown, 0.2);
    expect(isImmune(thrown)).toBe(false);
    const down = flying();
    down.downed = true;
    const broken = flying();
    broken.broken = true;
    for (const p of [resting, down, broken]) {
      expect(hitToy(p, ammo(AmmoId.PANG), GUN, 5, 0.5)).toBe(false);
      expect([p.wear, p.paint]).toEqual([0, 0]);
    }
  });
});

describe('rc plane hits: the wobble', () => {
  it('kicks the plane at most WOBBLE_KICKS_PER_S times a second, however many hits land', () => {
    const p = flying();
    let kicks = 0;
    for (let frame = 0; frame < 60; frame++) {
      const pitch = p.pitch;
      hitToy(p, ammo(AmmoId.GEGGA), GUN, 5, frame / 60);
      if (p.pitch < pitch) kicks++;
      stepHits(p, 1 / 60);
    }
    expect(kicks).toBe(WOBBLE_KICKS_PER_S);
  });

  it('never noses a keyboard flyer into the ground under a pair’s steady fire, low over it', () => {
    const world = { groundAt: () => 0, roofAbove: () => Number.NEGATIVE_INFINITY, inWater: () => false },
      p = flying(),
      stick = { bank: 0, climb: 0, throttle: 1 }; // keys let go: the trainer levels itself
    p.y = 6;
    p.pitch = 0;
    p.v = 15;
    let lowest = 0;
    for (let t = 0; t < 8; t += 1 / 60) {
      // a pair's stream: about 13 hits a second, here every frame they come in, at 15 a second
      if (Math.round(t * 60) % 4 === 0) hitToy(p, ammo(AmmoId.PANG), GUN, 1, t, false);
      stepHits(p, 1 / 60);
      expect(stepPlane(p, stick, world, 1 / 60)).not.toBe(PlaneEvent.CRASHED);
      lowest = Math.min(lowest, p.pitch);
    }
    expect(lowest).toBeGreaterThan(-RC_PLANE.CRASH_NOSE_RAD);
    expect(p.broken).toBe(false);
  });
});

describe('rc plane hits: the paint wears off', () => {
  it('holds for 4 s without a hit, then wears off at 0.04 a second', () => {
    const p = flying();
    hitToy(p, ammo(AmmoId.GEGGA), GUN, 4, 0.4);
    const paint = p.paint;
    stepHits(p, 3.9);
    expect(p.paint).toBe(paint);
    stepHits(p, 0.1);
    stepHits(p, 5);
    expect(p.paint).toBeCloseTo(paint - 0.2);
    stepHits(p, 60);
    expect([p.paint, p.paintAmmo]).toEqual([0, null]);
  });
});

describe('rc plane hits: worn, it flies worse', () => {
  const P = planeSpecOf(buildToy(DEFAULT_BUILDS.RC_PLANE).numbers!),
    out = { ...P };

  it('adds no drag up to half worn, then up to half again at full wear', () => {
    expect(wornDragK(0)).toBe(1);
    expect(wornDragK(0.5)).toBe(1);
    expect(wornDragK(0.75)).toBeCloseTo(1.25);
    expect(wornDragK(1)).toBeCloseTo(1.5);
    const p = flying();
    p.wear = 0.4;
    expect(wornSpec(P, p, out)).toBe(P);
  });

  it('never drags its top speed under 1.3 × its stall', () => {
    const p = flying();
    p.wear = 1;
    p.sputterS = 0.5; // between two sputters
    const worn = wornSpec(P, p, out),
      top = Math.sqrt(worn.THRUST_MS2 / worn.DRAG_PER_M);
    expect(top).toBeLessThan(Math.sqrt(P.THRUST_MS2 / P.DRAG_PER_M));
    expect(top).toBeGreaterThanOrEqual(1.3 * P.STALL_MS - 1e-9);
    // a heavy build whose top speed is near its stall already: the clamp holds it there
    const weak = { ...P, THRUST_MS2: P.DRAG_PER_M * (1.35 * P.STALL_MS) ** 2 },
      clamped = wornSpec(weak, p, { ...weak });
    expect(Math.sqrt(clamped.THRUST_MS2 / clamped.DRAG_PER_M)).toBeCloseTo(1.3 * P.STALL_MS);
  });

  it('sputters, at 70% of its thrust for 0.2 s once a second, past half worn', () => {
    const p = flying();
    p.wear = 0.8;
    let sputtering = 0;
    const dt = 1 / 60;
    for (let t = 0; t < 3; t += dt) {
      stepHits(p, dt);
      if (isSputtering(p)) {
        sputtering += dt;
        expect(wornSpec(P, p, out).THRUST_MS2).toBeCloseTo(P.THRUST_MS2 * 0.7);
      } else expect(wornSpec(P, p, out).THRUST_MS2).toBe(P.THRUST_MS2);
    }
    expect(sputtering).toBeCloseTo(0.6, 1);
    p.wear = 0.5;
    stepHits(p, dt);
    expect(isSputtering(p)).toBe(false);
  });
});

describe('rc plane hits: shot down', () => {
  it('flies on a dead motor, a share of the stick, banked the way it leans', () => {
    const p = flying();
    p.downed = true;
    p.roll = -0.05;
    const out = { bank: 0, climb: 0, throttle: 0 };
    downedStick(p, { bank: 0, climb: 0, throttle: 1 }, RC_PLANE.BANK_MAX_RAD, out);
    expect(out.throttle).toBe(0);
    expect(out.bank * RC_PLANE.BANK_MAX_RAD).toBeCloseTo(-0.6);
    downedStick(p, { bank: 1, climb: 1, throttle: 1 }, RC_PLANE.BANK_MAX_RAD, out);
    expect(out.bank).toBeLessThan(0); // the stick can't pull it out of the spiral
    expect(out.climb).toBeCloseTo(0.3);
  });

  it('breaks at the first touch, however gently it comes down', () => {
    const world = { groundAt: () => 0, roofAbove: () => Number.NEGATIVE_INFINITY, inWater: () => false },
      gentle = flying();
    gentle.y = RC_PLANE.GEAR_M + 0.005;
    gentle.pitch = -0.1; // gliding down, a hair above the ground
    gentle.roll = 0;
    gentle.v = 9;
    const whole = { ...gentle };
    expect(stepPlane(whole, { bank: 0, climb: 0, throttle: 0 }, world, 1 / 60)).toBe(PlaneEvent.LANDED);
    gentle.downed = true;
    expect(stepPlane(gentle, { bank: 0, climb: 0, throttle: 0 }, world, 1 / 60)).toBe(PlaneEvent.CRASHED);
  });

  it('breaks after 6 s in the air', () => {
    const p = flying();
    p.downed = true;
    for (let t = 0; t < 5.9; t += 0.1) expect(stepHits(p, 0.1)).toBe(false);
    expect(stepHits(p, 0.2)).toBe(true);
  });
});

describe('rc plane hits: a shot passing a plane', () => {
  const plane = { x: 0, y: 10, z: 0 },
    mid = plane.y + 0.08;

  it('hits within HIT_RADIUS_M of its middle, anywhere along the way it moved this frame', () => {
    expect(shotPassesPlane({ x: -5, y: mid, z: 0 }, { x: 5, y: mid, z: 0 }, plane)).toBe(true);
    expect(shotPassesPlane({ x: -5, y: mid + 0.6, z: 0.2 }, { x: 5, y: mid + 0.6, z: 0.2 }, plane)).toBe(true);
    expect(shotPassesPlane({ x: -5, y: mid + HIT_RADIUS_M + 0.05, z: 0 }, { x: 5, y: mid + 0.75, z: 0 }, plane)).toBe(
      false,
    );
  });

  it('misses one it stopped short of, or that was behind it', () => {
    expect(shotPassesPlane({ x: -5, y: mid, z: 0 }, { x: -1, y: mid, z: 0 }, plane)).toBe(false);
    expect(shotPassesPlane({ x: 1, y: mid, z: 0 }, { x: 5, y: mid, z: 0 }, plane)).toBe(false);
    expect(shotPassesPlane({ x: 0.3, y: mid, z: 0 }, { x: 0.3, y: mid, z: 0 }, plane)).toBe(true); // one that didn't move
  });
});
