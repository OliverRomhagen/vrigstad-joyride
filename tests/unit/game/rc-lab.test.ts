import { describe, expect, it } from 'vitest';
import { type Car, CarMode, newCar } from '#game/cars';
import { RANGE_M, RcLab, signalAt, TOY_PITCH_RAD, ToyKind } from '#game/rc-lab';
import { RC_PLANE } from '#game/sim/rc-plane';
import type { GunShot } from '#game/sim/toy-guns';
import { DEFAULT_BUILDS, ToySlot, VARIANT_BUILDS } from '#game/sim/toy-parts';
import { specFor } from '#game/sim/vehicle-spec';

const DT = 1 / 60;

// the toys' stand at (0, 0), facing east: the car there, the plane 1.6 m south of it, on flat ground with no houses
function setup(mouseFlies = false, invertClimb = false) {
  const game = { started: true, inCar: false, onRoof: false, titleCardT: 0 },
    view = { camYaw: Math.PI / 2, camPitch: 0.3, lookOff: 0 },
    player = { x: -1, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: Math.PI / 2, speed: 0, phase: 0 },
    toasts: string[] = [],
    trigger = { held: false },
    shots: { shot: GunShot; sizeK: number }[] = [];
  const lab = new RcLab(
    {
      coarse: false,
      mouseFlies,
      invertClimb,
      game,
      view,
      player,
      inside: false,
      // the car rolls along its heading at the throttle's share of 10 m/s: enough to carry it out of range
      drive: (c: Car, thr: number, _steer: number, _brake: boolean, dt: number) => {
        c.v = thr * 10;
        c.x += Math.sin(c.h) * c.v * dt;
        c.z -= Math.cos(c.h) * c.v * dt;
      },
      addCar: (type, x, z, h, mode, _model, colour) => newCar(type, x, z, h, mode, specFor(type), colour),
      placeCar: () => {},
      collide: () => false,
      world: { groundAt: () => 0, roofAbove: () => Number.NEGATIVE_INFINITY, inWater: () => false },
      toast: msg => {
        toasts.push(msg);
      },
      get fireHeld() {
        return trigger.held;
      },
      rnd: () => 0.5, // no spread
      fireShot: (shot, sizeK) => void shots.push({ shot: { ...shot }, sizeK }),
    },
    { x: 0, z: 0 },
    Math.PI / 2,
  );
  return { game, view, player, lab, toasts, trigger, shots };
}

describe('rc lab: the remote’s range', () => {
  it('has a full signal close by, fading over the last fifth of the range, and none past it', () => {
    expect(signalAt(0, 100)).toBe(1);
    expect(signalAt(80, 100)).toBe(1);
    expect(signalAt(90, 100)).toBeCloseTo(0.5);
    expect(signalAt(100, 100)).toBe(0);
    expect(signalAt(250, 100)).toBe(0);
  });

  it('drops the remote when the car drives out of range: control goes back to you and the car stops', () => {
    const { lab, player } = setup();
    expect(lab.press()).toBe(true);
    expect(lab.steering).toBe(ToyKind.CAR);
    let steps = 0;
    while (lab.steering && steps++ < 60 * 30) lab.step(DT, 1, 0, false);
    expect(lab.steering).toBeNull();
    expect(Math.hypot(lab.car.x - player.x, lab.car.z - player.z)).toBeGreaterThanOrEqual(RANGE_M[ToyKind.CAR]);
    expect(lab.car.v).toBe(0);
    expect(lab.car.mode).toBe(CarMode.PARKED);
  });
});

describe('rc lab: taking and putting down the remote', () => {
  it('takes the remote of the toy in reach, and gives it back on a second press', () => {
    const { lab, view } = setup();
    expect(lab.near()).toBe(ToyKind.CAR);
    expect(lab.prompt).toBe('Drive the RC car');
    lab.press();
    expect(lab.prompt).toBe('Put the remote down');
    expect(view.camPitch).not.toBe(0.3); // the camera looks down at the toy
    lab.press();
    expect(lab.steering).toBeNull();
    expect(view.camPitch).toBe(0.3); // and back at you as it was
  });

  it('offers nothing while you drive a car, or out of reach of both toys', () => {
    const { lab, game, player } = setup();
    game.inCar = true;
    expect(lab.near()).toBeNull();
    game.inCar = false;
    player.x = 10;
    expect(lab.near()).toBeNull();
    expect(lab.press()).toBe(false);
  });

  it('drops the remote when you are moved from where you stood', () => {
    const { lab, player } = setup();
    lab.press();
    player.x += 5; // Gripen!, a respawn, a car into you
    lab.step(DT, 0, 0, false);
    expect(lab.steering).toBeNull();
  });

  it('throws the plane where the camera looks, and it flies on alone when you put the remote down', () => {
    const { lab, player } = setup();
    player.x = 0;
    player.z = 1.6;
    expect(lab.near()).toBe(ToyKind.PLANE);
    lab.press();
    expect(lab.plane.onGround).toBe(false);
    lab.step(DT, 0, 0, false);
    expect(lab.plane.x).toBeGreaterThan(0); // east, where the camera looks
    lab.press();
    const x = lab.plane.x;
    lab.step(DT, 0, 0, false);
    expect(lab.plane.x).toBeGreaterThan(x);
  });

  it('takes off again from where it rolled to a stop, while you still hold the remote', () => {
    const { lab, player } = setup();
    player.x = 0;
    player.z = 1.6;
    lab.press();
    Object.assign(lab.plane, { y: RC_PLANE.GEAR_M, v: 0, pitch: 0, roll: 0, thr: 0, onGround: true }); // landed and stopped
    for (let t = 0; t < 5 && lab.plane.onGround; t += DT) lab.step(DT, 1, 0, false); // motor on, W
    expect(lab.plane.onGround).toBe(false);
    expect(lab.steering).toBe(ToyKind.PLANE);
  });

  it('puts a broken plane back at its stand, whole, a moment after it hits', () => {
    const { lab, player } = setup();
    player.x = 0;
    player.z = 1.6;
    lab.press();
    for (let t = 0; t < 10 && !lab.planeBroken; t += DT) lab.step(DT, -1, 0, false); // S: dive into the ground
    expect(lab.planeBroken).toBe(true);
    expect(lab.steering).toBe(ToyKind.PLANE); // the camera stays on the wreck a moment
    for (let t = 0; t < 3; t += DT) lab.step(DT, 0, 0, false);
    expect(lab.planeBroken).toBe(false);
    expect(lab.steering).toBeNull();
    expect(lab.plane.onGround).toBe(true);
    expect(lab.plane.z).toBeCloseTo(1.6);
  });
});

describe('rc lab: flying with the mouse', () => {
  // beside the plane, the camera looking east, with the setting on
  const flying = () => {
    const s = setup(true);
    s.player.x = 0;
    s.player.z = 1.6;
    s.lab.press();
    return s;
  };

  it('aims only while you fly the plane with the setting on', () => {
    expect(flying().lab.aiming).toBe(true);
    const { lab } = setup(true);
    lab.press(); // the car
    expect(lab.aiming).toBe(false);
    const off = setup(false);
    off.player.x = 0;
    off.player.z = 1.6;
    off.lab.press();
    expect(off.lab.aiming).toBe(false);
  });

  it('turns the plane towards where the mouse points, and the camera with the aim', () => {
    const { lab } = flying();
    lab.aimBy(-Math.PI / 2, 0); // from east to north
    expect(lab.camera?.h).toBeCloseTo(0);
    for (let i = 0; i < 60 * 4; i++) lab.step(DT, 0, 0, false);
    expect(Math.abs(lab.plane.h)).toBeLessThan(0.2);
  });

  it('climbs where the mouse points up, and the camera comes down behind it to look up', () => {
    const { lab } = flying();
    const level = lab.camera?.pitch ?? 0;
    lab.aimBy(0, -0.4); // the mouse up
    expect(lab.camera?.pitch).toBeLessThan(level);
    const y = lab.plane.y;
    for (let i = 0; i < 60; i++) lab.step(DT, 0, 0, false);
    expect(lab.plane.pitch).toBeGreaterThan(0.2);
    expect(lab.plane.y).toBeGreaterThan(y);
  });

  it('eases the camera back up when the setting is off and the aim left it low, then lets the mouse have it', () => {
    const s = setup(false);
    s.player.x = 0;
    s.player.z = 1.6;
    s.lab.press();
    s.view.camPitch = 0.02; // where the aim left it, below where the mouse can move it
    expect(s.lab.camera?.pitch).toBe(TOY_PITCH_RAD[ToyKind.PLANE]);
    s.view.camPitch = 0.06; // back up
    expect(s.lab.camera?.pitch).toBeNull();
  });

  it('dives on the stick forward with the climb inverted', () => {
    const s = setup(false, true);
    s.player.x = 0;
    s.player.z = 1.6;
    s.lab.press();
    for (let i = 0; i < 30; i++) s.lab.step(DT, 1, 0, false);
    expect(s.lab.plane.pitch).toBeLessThan(0);
  });

  it('flies by the keys while one is held, and holds the heading they left it on', () => {
    const { lab } = flying();
    lab.aimBy(-Math.PI / 2, 0); // north
    for (let i = 0; i < 30; i++) lab.step(DT, 0, 1, false); // right: a bank to the south
    expect(lab.plane.roll).toBeGreaterThan(0);
    const h = lab.plane.h;
    for (let i = 0; i < 60; i++) lab.step(DT, 0, 0, false); // let go: no swing back north
    expect(Math.abs(lab.plane.h - h)).toBeLessThan(0.3);
    expect(lab.camera?.h).toBeCloseTo(lab.plane.h, 1);
  });

  it('glides down and lands with the motor off and the aim level', () => {
    const { lab } = flying();
    let steps = 0;
    while (!lab.plane.onGround && !lab.plane.broken && steps++ < 60 * 30) lab.step(DT, 0, 0, true);
    expect(lab.plane.broken).toBe(false);
    expect(lab.plane.onGround).toBe(true);
  });
});

describe('rc lab: rebuilding a toy at its stand', () => {
  it('opens the build mode on the toy in reach, framing it, and gives the camera back as it closes', () => {
    const { lab, view } = setup();
    expect(lab.buildPrompt).toBe('Bygg om');
    expect(lab.openWorkshop()).toBe(true);
    expect(lab.building).toBe(ToyKind.CAR);
    expect(lab.near()).toBeNull(); // E doesn't take the remote meanwhile
    expect(lab.camera?.distM).toBeLessThan(2);
    lab.workshop.close();
    lab.step(DT, 0, 0, false);
    expect(lab.building).toBeNull();
    expect(view.camYaw).toBeCloseTo(Math.PI / 2);
    expect(view.camPitch).toBe(0.3);
  });

  it('closes when you are moved from where you stood', () => {
    const { lab, player } = setup();
    lab.openWorkshop();
    player.x += 5;
    lab.step(DT, 0, 0, false);
    expect(lab.workshop.isOpen).toBe(false);
  });

  it('puts a build on the car: the fan buggy is slower', () => {
    const { lab } = setup();
    const top = lab.report.car.topMs;
    expect(lab.applyBuild(ToyKind.CAR, VARIANT_BUILDS.FAN_BUGGY.build)).toBe(true);
    expect(lab.report.car.topMs).toBeLessThan(top);
    expect(lab.buildOf(ToyKind.CAR)).toBe(VARIANT_BUILDS.FAN_BUGGY.build);
  });

  it("reports the toys' builds as copies, which the test hook can't change", () => {
    const { lab } = setup();
    (lab.report.builds[ToyKind.CAR] as Record<string, string>)[ToySlot.CHASSIS] = 'nothing';
    expect(lab.buildOf(ToyKind.CAR)).toEqual(DEFAULT_BUILDS.RC_CAR);
  });

  it('puts a build on the plane: the glider stalls slower', () => {
    const { lab } = setup();
    expect(lab.report.plane.stallMs).toBeCloseTo(RC_PLANE.STALL_MS, 0);
    expect(lab.applyBuild(ToyKind.PLANE, VARIANT_BUILDS.GLIDER.build)).toBe(true);
    expect(lab.report.plane.stallMs).toBeLessThan(RC_PLANE.STALL_MS - 1);
  });

  it('refuses a build while you steer that toy, and one that moves another way', () => {
    const { lab } = setup();
    lab.press(); // the car
    expect(lab.applyBuild(ToyKind.CAR, VARIANT_BUILDS.FAN_BUGGY.build)).toBe(false);
    expect(lab.applyBuild(ToyKind.PLANE, DEFAULT_BUILDS.RC_CAR)).toBe(false);
    expect(lab.buildOf(ToyKind.PLANE)).toBe(DEFAULT_BUILDS.RC_PLANE);
  });

  it('applies what was tried on Prova, so the next E drives it', () => {
    const { lab } = setup();
    lab.openWorkshop();
    lab.workshop.pick(1); // the fan buggy
    lab.workshop.close();
    expect(lab.workshop.tryOn()).toContain('Fan buggy');
    expect(lab.buildOf(ToyKind.CAR)).toEqual(VARIANT_BUILDS.FAN_BUGGY.build);
  });
});

describe('rc lab: the plane’s guns', () => {
  // flying the plane east from the stand, the trigger let go
  const airborne = () => {
    const s = setup();
    s.player.x = 0;
    s.player.z = 1.6;
    s.lab.press();
    for (let i = 0; i < 30; i++) s.lab.step(DT, 0, 0, false);
    return s;
  };

  it('fire only while you fly the plane and hold the trigger, both guns in turn', () => {
    const { lab, trigger, shots } = airborne();
    expect(shots).toHaveLength(0);
    trigger.held = true;
    for (let i = 0; i < 60; i++) lab.step(DT, 0, 0, false);
    // a pair at 0.15 s a gun: about 13 a second
    expect(shots.length).toBeGreaterThanOrEqual(13);
    expect(shots.length).toBeLessThanOrEqual(14);
    expect(lab.toys.plane.shots).toBe(shots.length); // what the others in a room fire as many of
    // left and right in turn: the first two leave either side of the plane's line, which runs east
    expect(shots[0].shot.z).toBeLessThan(lab.plane.z);
    expect(shots[1].shot.z).toBeGreaterThan(lab.plane.z);
    // ahead, faster than the plane, and small
    expect(shots[0].shot.vx).toBeGreaterThan(lab.plane.v + 40); // the gun's 45 m/s on top
    expect(shots[0].sizeK).toBeLessThan(1);
    lab.press(); // the remote down: no more
    const n = shots.length;
    for (let i = 0; i < 60; i++) lab.step(DT, 0, 0, false);
    expect(shots).toHaveLength(n);
  });

  it('draws the aim’s cross ahead of the plane only while you fly it', () => {
    const { lab } = airborne(),
      at = { x: 0, y: 0, z: 0 };
    expect(lab.aimMark(1, at)).toBe(true);
    expect(at.x - lab.plane.x).toBeGreaterThan(20); // ahead, to the east
    lab.press();
    expect(lab.aimMark(1, at)).toBe(false);
  });
});

describe('rc lab: go rc', () => {
  it('puts you behind the plane at its stand, facing the way it flies, where E takes the plane and not the car', () => {
    const { lab, player } = setup();
    const at = lab.readyAtStand();
    // the stand faces east, the plane 1.6 m south of the car: 1.5 m west of the plane, facing east
    expect(at.x).toBeCloseTo(-1.5);
    expect(at.z).toBeCloseTo(1.6);
    expect(at.h).toBeCloseTo(Math.PI / 2);
    Object.assign(player, { x: at.x, z: at.z, h: at.h });
    expect(lab.press()).toBe(true);
    expect(lab.steering).toBe(ToyKind.PLANE);
  });

  it('brings back a plane that is away, and puts the remote down, so E takes the plane again', () => {
    const { lab, player } = setup();
    Object.assign(player, lab.readyAtStand());
    lab.press();
    for (let i = 0; i < 60 * 3; i++) lab.step(DT, 0, 0, false);
    expect(Math.hypot(lab.plane.x, lab.plane.z - 1.6)).toBeGreaterThan(5);
    const at = lab.readyAtStand();
    expect(lab.steering).toBeNull();
    expect(lab.plane.x).toBeCloseTo(0);
    expect(lab.plane.z).toBeCloseTo(1.6);
    Object.assign(player, { x: at.x, z: at.z, h: at.h });
    expect(lab.press()).toBe(true);
    expect(lab.steering).toBe(ToyKind.PLANE);
  });
});
