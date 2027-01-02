import { describe, expect, it } from 'vitest';
import { type Car, CarMode, newCar } from '#game/cars';
import { RcLab, signalAt, TOY_PITCH_RAD } from '#game/rc-lab';
import { AMMOS, AmmoId } from '#game/sim/ammo';
import { HeliEvent } from '#game/sim/rc-heli';
import { LapBlock } from '#game/sim/rc-laps';
import { type PlaneWorld, RC_PLANE } from '#game/sim/rc-plane';
import type { Rideable } from '#game/sim/riding';
import { TORGET_TRIAL } from '#game/sim/ring-course';
import type { GunShot, MissileFlight } from '#game/sim/toy-guns';
import { RANGE_M, ToyKind } from '#game/sim/toy-kinds';
import { DEFAULT_BUILDS, type ToyBuild, ToySlot, VARIANT_BUILDS } from '#game/sim/toy-parts';
import { specFor } from '#game/sim/vehicle-spec';
import { wrap } from '#world/math';
import { ridden } from './ridden';

const DT = 1 / 60;

// the toys' stand at (0, 0), facing east: the car there, the plane 1.6 m south of it and the helicopter 3.2 m, on flat
// ground with no houses, unless `world` has some
const FLAT: PlaneWorld = { groundAt: () => 0, roofAbove: () => Number.NEGATIVE_INFINITY, inWater: () => false };
function setup(
  mouseFlies = false,
  invertClimb = false,
  world = FLAT,
  isLent = true,
  stand = { x: 0, z: 0 },
  lapBlocked?: () => LapBlock,
) {
  const game = { started: true, ride: null as Rideable | null, onRoof: false, titleCardT: 0 },
    view = { camYaw: Math.PI / 2, camPitch: 0.3, lookOff: 0 },
    player = { x: -1, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: Math.PI / 2, speed: 0, phase: 0 },
    toasts: string[] = [],
    trigger = { held: false, missile: false }, // the left button or X, and the right button or C
    shots: { shot: GunShot; sizeK: number; flight: MissileFlight | null }[] = [],
    held = { down: false, turn: 0 }, // Shift, or the touch Down button; and Q/E, -1 to 1
    broke: { impactMs: number; isSplash: boolean }[] = [], // the toys' crashes and splashes, as they sound
    hitsHeard: AmmoId[] = []; // hits on the plane, as they sound
  const lab = new RcLab(
    {
      coarse: false,
      mouseFlies,
      invertClimb,
      get descending() {
        return held.down;
      },
      get turn() {
        return held.turn;
      },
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
      world,
      toast: msg => {
        toasts.push(msg);
      },
      get fireHeld() {
        return trigger.held;
      },
      get missileHeld() {
        return trigger.missile;
      },
      rnd: () => 0.5, // no spread
      soundBreak: (_x, _y, _z, impactMs, isSplash) => void broke.push({ impactMs, isSplash }),
      soundHit: ammo => void hitsHeard.push(ammo),
      fireShot: (shot, sizeK, _seed, _ammo, _flare, flight) =>
        void shots.push({ shot: { ...shot }, sizeK, flight: flight ? { ...flight } : null }),
      lapBlocked,
    },
    stand,
    Math.PI / 2,
  );
  if (isLent) lab.lend(); // lent, as Lillebror's screen or go rc does: the toys at their stand, to take
  return { game, view, player, lab, toasts, trigger, shots, held, broke, hitsHeard };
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

  it("tells the minimap the remote's reach round you and where the toy is, only while you steer it", () => {
    const { lab, player } = setup();
    expect(lab.reach).toBeNull();
    lab.press(); // the car
    lab.step(DT, 1, 0, false);
    const r = lab.reach!;
    expect([r.x, r.z, r.rangeM]).toEqual([player.x, player.z, RANGE_M[ToyKind.CAR]]);
    expect(r.fadeM).toBeLessThan(r.rangeM);
    expect([r.toyX, r.toyZ]).toEqual([lab.car.x, lab.car.z]);
    expect(r.toyH).toBe(lab.car.h); // what turns the minimap's arrow
    lab.press();
    expect(lab.reach).toBeNull();
  });
});

describe('rc lab: hits on the plane', () => {
  it('sounds a batch of hits once as it lands, and none on a plane they can’t land on', () => {
    const { lab, hitsHeard } = setup();
    const gegga = AMMOS.find(a => a.id === AmmoId.GEGGA) ?? AMMOS[0],
      gun = { sizeK: 0.5, damage: 0.05 };
    lab.struck(gegga, gun, 3, 0.3, true); // resting on its wheels at the stand
    expect(hitsHeard).toEqual([]);
    Object.assign(lab.plane, { onGround: false, thrownS: 10, y: 20 }); // flying, long since thrown
    lab.struck(gegga, gun, 3, 0.3, true);
    expect(hitsHeard).toEqual([AmmoId.GEGGA]);
  });
});

describe('rc lab: the car into the water', () => {
  it('splashes once as it goes in, steered or parked, and goes back to its stand', () => {
    const { lab, broke } = setup();
    lab.press();
    expect(lab.steering).toBe(ToyKind.CAR);
    lab.car.wet = true; // driven into the lake (the fleet's drive sets it)
    lab.step(DT, 1, 0, false);
    expect(lab.steering).toBeNull();
    for (let i = 0; i < 30; i++) lab.step(DT, 0, 0, false);
    expect(broke).toEqual([{ impactMs: expect.any(Number), isSplash: true }]);
  });
});

describe('rc lab: taking and putting down the remote', () => {
  it('takes the remote of the toy in reach, and gives it back on a second press', () => {
    const { lab, view, player } = setup();
    expect(lab.near()).toBe(ToyKind.CAR);
    expect(lab.nearM).toBeCloseTo(Math.hypot(lab.car.x - player.x, lab.car.z - player.z));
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
    game.ride = ridden();
    expect(lab.near()).toBeNull();
    game.ride = null;
    player.x = 10;
    expect(lab.near()).toBeNull();
    expect(lab.nearM).toBeNull();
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
    const { lab, player, broke } = setup();
    player.x = 0;
    player.z = 1.6;
    lab.press();
    for (let t = 0; t < 10 && !lab.planeBroken; t += DT) lab.step(DT, -1, 0, false); // S: dive into the ground
    expect(lab.planeBroken).toBe(true);
    // heard once, as hard as it flew in: its speed from before the hit, which stops it
    expect(broke).toEqual([{ impactMs: expect.any(Number), isSplash: false }]);
    expect(broke[0].impactMs).toBeGreaterThan(3);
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

  it('marks where the mouse aims at once, and the guns’ cross comes into the mark as the plane turns after it', () => {
    const { lab } = flying(),
      target = { x: 0, y: 0, z: 0 },
      cross = { x: 0, y: 0, z: 0 },
      turn = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
    lab.aimBy(-Math.PI / 2, 0); // from east to north
    expect(lab.aimTarget(1, target, turn)).toBe(true);
    expect(lab.plane.z - target.z).toBeGreaterThan(20); // north of the plane, still facing east
    expect(turn.h).toBeCloseTo(0);
    for (let i = 0; i < 60 * 4; i++) lab.step(DT, 0, 0, false);
    lab.aimTarget(1, target, turn);
    expect(lab.aimMark(1, cross, turn)).toBe(true); // the plane's guns, as it starts
    expect(Math.hypot(cross.x - target.x, cross.y - target.y, cross.z - target.z)).toBeLessThan(2);
    lab.press(); // the remote down
    expect(lab.aimTarget(1, target, turn)).toBe(false);
  });

  // how far the guns' cross is from the mouse's mark, drawn now (m)
  const crossOffMark = (lab: RcLab) => {
    const target = { x: 0, y: 0, z: 0 },
      cross = { x: 0, y: 0, z: 0 },
      turn = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
    expect(lab.aimTarget(1, target, turn)).toBe(true);
    expect(lab.aimMark(1, cross, turn)).toBe(true);
    return Math.hypot(cross.x - target.x, cross.y - target.y, cross.z - target.z);
  };
  // the plane flown with the mouse up to about `heightM` over the ground, then level
  const climbedTo = (heightM: number) => {
    const s = flying();
    s.lab.aimBy(0, -0.3); // nose up
    for (let i = 0; i < 60 * 20 && s.lab.plane.y < heightM; i++) s.lab.step(DT, 0, 0, false);
    s.lab.aimBy(0, 0.3);
    for (let i = 0; i < 60 * 2; i++) s.lab.step(DT, 0, 0, false);
    return s;
  };

  it('marks the glide’s climb with the motor off, so the cross comes into the mark gliding too', () => {
    const { lab } = climbedTo(40);
    expect(lab.plane.y).toBeGreaterThan(30);
    for (let i = 0; i < 60 * 3; i++) lab.step(DT, 0, 0, true); // Space: the motor off, the aim level
    expect(lab.plane.pitch).toBeLessThan(RC_PLANE.GLIDE_PITCH_RAD / 2); // gliding down, not level
    expect(crossOffMark(lab)).toBeLessThan(2);
  });

  it('marks the flare near the ground, so the cross comes into the mark in a low dive too', () => {
    const { lab } = climbedTo(12);
    lab.aimBy(0, 0.6); // steeply down
    let off = Infinity;
    for (let i = 0; i < 60 * 5 && !lab.plane.onGround && !lab.planeBroken; i++) {
      lab.step(DT, 0, 0, false);
      if (lab.plane.y < 4) off = Math.min(off, crossOffMark(lab));
    }
    expect(lab.planeBroken).toBe(false); // the aim flared it
    expect(off).toBeLessThan(2);
  });

  it('marks no aim once the plane is shot down, as it no longer flies where you point', () => {
    const { lab } = climbedTo(20),
      pang = AMMOS.find(a => a.id === AmmoId.PANG) ?? AMMOS[0];
    expect(crossOffMark(lab)).toBeLessThan(50); // marked while it flies
    expect(lab.struck(pang, { sizeK: 1, damage: 1 }, 1, 0.3, true)).toBe(true); // shot down
    expect(lab.plane.downed).toBe(true);
    expect(lab.aimTarget(1, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 })).toBe(false);
  });

  it('marks where the mouse aims a plane with no guns, ahead of it', () => {
    const s = setup(true);
    s.player.x = 0;
    s.player.z = 1.6;
    expect(s.lab.applyBuild(ToyKind.PLANE, VARIANT_BUILDS.GLIDER.build)).toBe(true);
    s.lab.press();
    const target = { x: 0, y: 0, z: 0 },
      turn = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
    expect(s.lab.aimMark(1, target, turn)).toBe(false); // no guns, no cross
    expect(s.lab.aimTarget(1, target, turn)).toBe(true);
    expect(target.x - s.lab.plane.x).toBeGreaterThan(20); // ahead, to the east
  });

  it('marks no aim without the setting', () => {
    const off = setup(false);
    off.player.x = 0;
    off.player.z = 1.6;
    off.lab.press();
    expect(off.lab.aimTarget(1, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 })).toBe(false);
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

  it('yaws round clockwise on the rudder with E alone, the aim turning with it, and flies to the mouse after', () => {
    const { lab, held } = flying();
    for (let i = 0; i < 60; i++) lab.step(DT, 0, 0, false); // up and away first
    const h0 = lab.plane.h;
    held.turn = 1; // E: rudder right
    for (let t = 0; t < 2; t += DT) lab.step(DT, 0, 0, false);
    held.turn = 0;
    expect(wrap(lab.plane.h - h0)).toBeGreaterThan(0.8); // the rudder's 0.6 rad/s, with the aim not pulling it back
    expect(lab.camera?.h).toBeCloseTo(wrap(h0 + 1.2), 1); // the aim, which the camera follows, went round with it
    lab.aimBy(-Math.PI / 2, 0); // and the mouse still flies it: a quarter left
    const aim = lab.camera?.h ?? 0;
    for (let i = 0; i < 60 * 4; i++) lab.step(DT, 0, 0, false);
    expect(Math.abs(wrap(lab.plane.h - aim))).toBeLessThan(0.2);
  });

  it('counts a mouse move made while the rudder is held', () => {
    const fly = (flick: boolean) => {
      const { lab, held } = flying();
      for (let i = 0; i < 60; i++) lab.step(DT, 0, 0, false);
      held.turn = 1;
      for (let t = 0; t < 1; t += DT) {
        if (flick && Math.abs(t - 0.5) < DT / 2) lab.aimBy(-0.5, 0);
        lab.step(DT, 0, 0, false);
      }
      held.turn = 0;
      for (let i = 0; i < 60 * 3; i++) lab.step(DT, 0, 0, false);
      return lab.plane.h;
    };
    expect(wrap(fly(true) - fly(false))).toBeCloseTo(-0.5, 1);
  });

  it('leaves the aim on the nose with the rudder held once the plane has landed', () => {
    const { lab, held } = flying();
    held.turn = 1;
    let steps = 0;
    while (!lab.plane.onGround && steps++ < 60 * 30) lab.step(DT, 0, 0, true); // motor off: it glides down
    expect(lab.plane.onGround).toBe(true);
    for (let i = 0; i < 60 * 5; i++) lab.step(DT, 0, 0, true); // rolled to a stop, E still held
    expect(Math.abs(wrap((lab.camera?.h ?? 0) - lab.plane.h))).toBeLessThan(0.2);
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

describe("rc lab: rebuilding a toy from Lillebror's screen", () => {
  it('opens on the toy named, out of reach, from the build given, and says what Prova put on as it closes', () => {
    const { lab, player } = setup();
    player.x += 40; // nowhere near the stand
    const told: (ToyBuild | null)[] = [];
    expect(lab.openWorkshop({ kind: ToyKind.PLANE, build: VARIANT_BUILDS.GLIDER.build, back: b => told.push(b) })).toBe(
      true,
    );
    expect(lab.building).toBe(ToyKind.PLANE);
    expect(lab.shownBuildOf(ToyKind.PLANE)).toEqual(VARIANT_BUILDS.GLIDER.build);
    lab.workshop.close();
    expect(lab.workshop.tryOn()).not.toBeNull();
    lab.step(DT, 0, 0, false);
    expect(told).toEqual([VARIANT_BUILDS.GLIDER.build]);
    expect(lab.buildOf(ToyKind.PLANE)).toEqual(VARIANT_BUILDS.GLIDER.build);
  });

  it('goes back to nothing when it is closed under you: moved away, as by Gripen!', () => {
    const { lab, player } = setup();
    const told: (ToyBuild | null)[] = [];
    lab.openWorkshop({ kind: ToyKind.CAR, build: DEFAULT_BUILDS.RC_CAR, back: b => told.push(b) });
    player.x += 30;
    lab.step(DT, 0, 0, false);
    expect(lab.workshop.isOpen).toBe(false);
    expect(told).toEqual([]);
  });

  it('says nothing was put on after Avbryt, once', () => {
    const { lab } = setup();
    const told: (ToyBuild | null)[] = [];
    lab.openWorkshop({ kind: ToyKind.CAR, build: DEFAULT_BUILDS.RC_CAR, back: b => told.push(b) });
    lab.workshop.close();
    lab.step(DT, 0, 0, false);
    lab.step(DT, 0, 0, false);
    expect(told).toEqual([null]);
  });
});

describe('rc lab: rebuilding the helicopter', () => {
  it('opens the build mode at the helicopter on its skids, with its own builds, and puts one on it', () => {
    const { lab, player } = setup();
    player.x = 0;
    player.z = 3.6; // beside the helicopter
    expect(lab.near()).toBe(ToyKind.HELI);
    expect(lab.buildPrompt).toBe('Bygg om');
    expect(lab.openWorkshop()).toBe(true);
    expect(lab.building).toBe(ToyKind.HELI);
    expect(lab.camera?.h).toBeDefined();
    lab.workshop.pick(lab.workshop.choices().findIndex(c => c.name === VARIANT_BUILDS.ROCKET_HELI.name));
    lab.workshop.close();
    expect(lab.workshop.tryOn()).toContain('Rocket pods');
    expect(lab.buildOf(ToyKind.HELI)).toEqual(VARIANT_BUILDS.ROCKET_HELI.build);
  });

  it('puts a hovering build on it, armed or not, and refuses one that moves another way', () => {
    const { lab } = setup();
    const lighter = { [ToySlot.CHASSIS]: 'heli', [ToySlot.MOTOR]: 'can-motor' };
    expect(lab.applyBuild(ToyKind.HELI, lighter)).toBe(true);
    expect(lab.buildOf(ToyKind.HELI)).toBe(lighter);
    expect(lab.applyBuild(ToyKind.HELI, DEFAULT_BUILDS.RC_PLANE)).toBe(false);
    expect(lab.report.builds[ToyKind.HELI]).toEqual(lighter);
    expect(lab.applyBuild(ToyKind.HELI, DEFAULT_BUILDS.RC_HELI)).toBe(true); // its own, with its pair of guns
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
      at = { x: 0, y: 0, z: 0 },
      turn = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
    expect(lab.aimMark(1, at, turn)).toBe(true);
    expect(at.x - lab.plane.x).toBeGreaterThan(20); // ahead, to the east
    expect(turn.h).toBeCloseTo(lab.plane.h);
    lab.press();
    expect(lab.aimMark(1, at, turn)).toBe(false);
  });
});

describe('rc lab: the helicopter’s guns', () => {
  // hovering a few metres up beside its stand, facing east, its remote in your hand and the trigger let go
  const hovering = () => {
    const s = setup();
    s.player.x = 0;
    s.player.z = 3.6;
    s.lab.press();
    for (let i = 0; i < 60; i++) s.lab.step(DT, 0, 0, true); // Space: up
    for (let i = 0; i < 30; i++) s.lab.step(DT, 0, 0, false);
    return s;
  };

  it('fire only while you fly it and hold the trigger, level along its heading even as it dips its nose', () => {
    const { lab, trigger, shots } = hovering();
    expect(lab.steering).toBe(ToyKind.HELI);
    expect(lab.gunsInHand).toBe(true);
    expect(shots).toHaveLength(0);
    trigger.held = true;
    for (let i = 0; i < 60; i++) lab.step(DT, 1, 0, false); // forward: the nose goes down
    expect(lab.heli.pitch).toBeLessThan(-0.2);
    expect(shots.length).toBeGreaterThanOrEqual(13);
    expect(lab.report.heliShots).toBe(shots.length);
    expect(lab.toys.plane.shots).toBe(0); // the plane's count, which the others in a room fire as many of, stays
    const s = shots[shots.length - 1].shot;
    expect(s.vx).toBeGreaterThan(40); // east, at the gun's 45 m/s and the helicopter's own
    expect(Math.abs(s.vy - lab.heli.vy)).toBeLessThan(1); // level: not thrown down by the dipped nose
    lab.press(); // the remote down: no more
    const n = shots.length;
    for (let i = 0; i < 60; i++) lab.step(DT, 0, 0, false);
    expect(shots).toHaveLength(n);
  });

  it('mark where the mouse turns it at once, flying with the mouse, and the cross comes into the mark as it turns', () => {
    const s = setup(true);
    s.player.x = 0;
    s.player.z = 3.6;
    s.lab.press();
    for (let i = 0; i < 60; i++) s.lab.step(DT, 0, 0, true); // Space: up
    for (let i = 0; i < 30; i++) s.lab.step(DT, 0, 0, false);
    const { lab } = s,
      target = { x: 0, y: 0, z: 0 },
      cross = { x: 0, y: 0, z: 0 },
      turn = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
    lab.aimBy(-Math.PI / 2, 0); // from east to north
    expect(lab.aimTarget(1, target, turn)).toBe(true);
    expect(lab.heli.z - target.z).toBeGreaterThan(10); // north of it, still facing east
    expect(Math.abs(target.x - lab.heli.x)).toBeLessThan(2);
    let off = Infinity;
    for (let i = 0; i < 60 * 4 && off >= 2; i++) {
      lab.step(DT, 0, 0, false);
      lab.aimTarget(1, target, turn);
      expect(lab.aimMark(1, cross, turn)).toBe(true);
      off = Math.hypot(cross.x - target.x, cross.y - target.y, cross.z - target.z);
    }
    expect(off).toBeLessThan(2);
    expect(Math.abs(wrap(lab.heli.h))).toBeLessThan(0.2); // turned north
  });

  it('tilt their shots and the cross down and up as you tilt the camera, within the guns’ reach', () => {
    const { lab, trigger, shots, view } = hovering(),
      at = { x: 0, y: 0, z: 0 },
      turn = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
    view.camPitch = 0.3 + 0.4; // looking 0.4 rad further down than the camera starts
    trigger.held = true;
    lab.step(DT, 0, 0, false);
    const down = shots[0].shot;
    expect(Math.atan2(down.vy - lab.heli.vy, down.vx)).toBeCloseTo(-0.4, 1);
    expect(lab.aimMark(1, at, turn)).toBe(true);
    expect(turn.pitch).toBeCloseTo(-0.4);
    expect(at.y).toBeLessThan(lab.heli.y - 5); // the cross on the ground ahead, below it
    view.camPitch = -0.25; // as far up as the camera goes: the guns stop short of their rotor
    lab.aimMark(1, at, turn);
    expect(turn.pitch).toBe(0.5);
    view.camPitch = 1.25; // and as far down
    lab.aimMark(1, at, turn);
    expect(turn.pitch).toBe(-0.8);
  });

  it('give the camera the cross to frame with the helicopter, and none for a toy without guns', () => {
    const { lab } = hovering(),
      at = { x: 0, y: 0, z: 0 },
      turn = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
    lab.aimMark(1, at, turn);
    expect(lab.camera?.aim).toEqual(at);
    lab.press();
    expect(lab.applyBuild(ToyKind.HELI, VARIANT_BUILDS.BARE_HELI.build)).toBe(true);
    lab.take(ToyKind.HELI);
    expect(lab.camera?.aim).toBeNull();
  });

  it('draws the aim’s cross ahead of it while you fly it, and none unarmed', () => {
    const { lab } = hovering(),
      at = { x: 0, y: 0, z: 0 },
      turn = { x: 0, y: 0, z: 0, h: 0, pitch: 1, roll: 1 };
    expect(lab.aimMark(1, at, turn)).toBe(true);
    expect(at.x - lab.heli.x).toBeGreaterThan(20);
    expect(turn.pitch).toBe(0); // turned level, as its guns fire with the camera where it starts
    lab.press();
    expect(lab.applyBuild(ToyKind.HELI, { [ToySlot.CHASSIS]: 'heli', [ToySlot.MOTOR]: 'rotor' })).toBe(true);
    lab.take(ToyKind.HELI);
    expect(lab.steering).toBe(ToyKind.HELI);
    expect(lab.gunsInHand).toBe(false);
    expect(lab.aimMark(1, at, turn)).toBe(false);
  });
});

describe('rc lab: the helicopter', () => {
  // beside the helicopter at its stand, 3.2 m south of the car, with its remote taken
  const flying = (mouseFlies = false, world = FLAT) => {
    const s = setup(mouseFlies, false, world);
    s.player.x = 0;
    s.player.z = 3.6;
    expect(s.lab.near()).toBe(ToyKind.HELI);
    expect(s.lab.prompt).toBe('Fly the RC helicopter');
    s.lab.press();
    return s;
  };
  // Space, the collective up, held for `secs` s
  const climb = (lab: RcLab, secs: number) => {
    for (let t = 0; t < secs; t += DT) lab.step(DT, 0, 0, true);
  };

  it('takes the helicopter’s remote, and it waits on its skids until the collective goes up', () => {
    const { lab } = flying();
    expect(lab.steering).toBe(ToyKind.HELI);
    for (let i = 0; i < 60; i++) lab.step(DT, 1, 1, false); // the stick alone doesn't lift it
    expect(lab.heli.onGround).toBe(true);
    expect(lab.heli.z).toBeCloseTo(3.2);
    expect(lab.plate?.brake).toBe('Up');
    expect(lab.plate?.down).toBe('Down');
  });

  it('takes off with the collective up, and holds its height with it centred', () => {
    const { lab } = flying();
    climb(lab, 1.5);
    expect(lab.heli.onGround).toBe(false);
    expect(lab.report.heliEvent).toBe(HeliEvent.TOOK_OFF);
    const y = lab.heli.y;
    expect(y).toBeGreaterThan(2);
    for (let i = 0; i < 60; i++) lab.step(DT, 0, 0, false);
    expect(Math.abs(lab.heli.y - y)).toBeLessThan(1.5); // the climb fading, then held
    expect(lab.heliRotor).toBeGreaterThan(0.5);
  });

  it('flies forward on W, slides sideways on D and turns on E, as an RC transmitter has them', () => {
    const { lab, held } = flying();
    climb(lab, 1.5);
    for (let i = 0; i < 120; i++) lab.step(DT, 1, 0, false);
    expect(lab.heli.x).toBeGreaterThan(5); // east, where its nose points
    expect(Math.abs(lab.heli.z - 3.2)).toBeLessThan(0.5);
    const h = lab.heli.h,
      z = lab.heli.z;
    for (let i = 0; i < 60; i++) lab.step(DT, 0, 1, false);
    expect(lab.heli.h).toBeCloseTo(h, 5); // D doesn't turn it
    expect(lab.heli.z).toBeGreaterThan(z + 0.5); // it slides right, south
    held.turn = 1;
    for (let i = 0; i < 30; i++) lab.step(DT, 0, 0, false);
    expect(lab.heli.h).toBeGreaterThan(h + 0.5); // E turns it right, towards the south
    expect(lab.camera?.h).toBeCloseTo(lab.heli.h);
  });

  it('claims Q and E while a flying toy is steered, so F puts its remote down, and not while you drive the car', () => {
    const { lab, player } = flying();
    expect(lab.claimsKeys).toBe(true);
    expect(lab.putDownKey).toBe('F');
    lab.press();
    expect(lab.claimsKeys).toBe(false);
    player.x = -1;
    player.z = 0;
    lab.press(); // the car
    expect(lab.steering).toBe(ToyKind.CAR);
    expect(lab.claimsKeys).toBe(false);
    expect(lab.putDownKey).toBe('E');
  });

  it('lands softly on the collective down, and keeps its remote in your hand', () => {
    const { lab, held } = flying();
    climb(lab, 1.5);
    held.down = true;
    let steps = 0;
    while (!lab.heli.onGround && steps++ < 60 * 20) lab.step(DT, 0, 0, false);
    expect(lab.heli.onGround).toBe(true);
    expect(lab.heli.broken).toBe(false);
    expect(lab.report.heliEvent).toBe(HeliEvent.LANDED);
    expect(lab.steering).toBe(ToyKind.HELI);
  });

  it('crashes flying into the ground at speed, and is back at its stand a moment later', () => {
    const { lab, held, broke } = flying();
    climb(lab, 1.5);
    for (let i = 0; i < 120; i++) lab.step(DT, 1, 0, false); // up to speed
    held.down = true;
    for (let t = 0; t < 10 && !lab.heliBroken; t += DT) lab.step(DT, 1, 0, false); // down, still tilted forward
    expect(lab.heliBroken).toBe(true);
    expect(broke).toHaveLength(1);
    expect(broke[0].isSplash).toBe(false);
    expect(broke[0].impactMs).toBeGreaterThan(2);
    expect(lab.report.heli.broken).toBe(true);
    expect(lab.report.breaks).toBe(1);
    held.down = false;
    for (let t = 0; t < 3; t += DT) lab.step(DT, 0, 0, false);
    expect(lab.heliBroken).toBe(false);
    expect(lab.steering).toBeNull();
    expect(lab.heli.onGround).toBe(true);
    expect(lab.heli.broken).toBe(false);
    expect(lab.heli.x).toBeCloseTo(0);
    expect(lab.heli.z).toBeCloseTo(3.2);
  });

  it('out of range drops the remote, and the helicopter sinks down to land on its own', () => {
    const { lab, player } = flying();
    climb(lab, 1.5);
    let steps = 0;
    while (lab.steering && steps++ < 60 * 60) lab.step(DT, 1, 0, false);
    expect(lab.steering).toBeNull();
    expect(Math.hypot(lab.heli.x - player.x, lab.heli.z - player.z)).toBeGreaterThanOrEqual(RANGE_M[ToyKind.HELI]);
    steps = 0;
    while (!lab.heli.onGround && steps++ < 60 * 60) lab.step(DT, 0, 0, false);
    expect(lab.heli.onGround).toBe(true);
    expect(lab.heli.broken).toBe(false);
  });

  it('put down in the air, sinks to land as Down held does, and E takes its remote back from where you stand', () => {
    const { lab, player } = flying();
    climb(lab, 2);
    for (let i = 0; i < 150; i++) lab.step(DT, 1, 0, false); // away east, out of your hands' reach
    lab.press(); // the remote down
    expect(lab.steering).toBeNull();
    const y = lab.heli.y;
    for (let i = 0; i < 120; i++) lab.step(DT, 0, 0, false);
    expect(Math.abs(lab.heli.y - y)).toBeLessThan(0.5); // braking to a spot first, holding its height
    let steps = 0;
    while (lab.heli.vy > -2.3 && steps++ < 60 * 10) lab.step(DT, 0, 0, false);
    expect(lab.heli.onGround).toBe(false);
    expect(lab.heli.vy).toBeCloseTo(-2.35, 1); // then the failsafe's sink
    expect(Math.hypot(lab.heli.x - player.x, lab.heli.z - player.z)).toBeGreaterThan(10);
    expect(lab.near()).toBe(ToyKind.PLANE); // a toy in your hands' reach comes first, before the cars
    expect(lab.heliFromRange).toBe(true); // the helicopter only after them: E beside a car takes the car
    expect(lab.rangePrompt).toBe('Fly the RC helicopter');
    expect(lab.pressFromRange()).toBe(true);
    expect(lab.steering).toBe(ToyKind.HELI);
    climb(lab, 1);
    expect(lab.heli.vy).toBeGreaterThan(0); // flown again
  });

  it('put down at full speed low over the ground, levels out before it sinks, and lands whole', () => {
    const { lab } = flying();
    climb(lab, 0.45);
    for (let i = 0; i < 240; i++) lab.step(DT, 1, 0, false); // full speed ahead, holding its height
    expect(Math.hypot(lab.heli.vx, lab.heli.vz)).toBeGreaterThan(9);
    expect(lab.heli.y).toBeGreaterThan(1);
    expect(lab.heli.y).toBeLessThan(2);
    lab.press(); // the remote down, still tilted forward
    let steps = 0;
    while (!lab.heli.onGround && !lab.heliBroken && steps++ < 60 * 30) lab.step(DT, 0, 0, false);
    expect(lab.heliBroken).toBe(false);
    expect(lab.heli.onGround).toBe(true);
    expect(lab.report.heliEvent).toBe(HeliEvent.LANDED);
  });

  it('lands on a roof and waits there, its remote taken from the ground below', () => {
    // a house from 6 m to 40 m east, its roof 4 m up
    const house = { ...FLAT, roofAbove: (x: number) => (x > 6 && x < 40 ? 4 : Number.NEGATIVE_INFINITY) },
      { lab, held, player } = flying(false, house);
    climb(lab, 2.5);
    expect(lab.heli.y).toBeGreaterThan(6);
    for (let i = 0; i < 90; i++) lab.step(DT, 1, 0, false); // east, over the roof
    for (let i = 0; i < 300; i++) lab.step(DT, 0, 0, false); // let go, it brakes to a spot
    expect(lab.heli.x).toBeGreaterThan(8);
    expect(lab.heli.x).toBeLessThan(38);
    held.down = true;
    let steps = 0;
    while (!lab.heli.onGround && steps++ < 60 * 20) lab.step(DT, 0, 0, false);
    expect(lab.report.heliEvent).toBe(HeliEvent.LANDED);
    expect(lab.heli.y).toBe(4);
    expect(lab.reach?.heightM).toBeCloseTo(0); // its height over the roof it stands on
    held.down = false;
    lab.press();
    for (let i = 0; i < 60; i++) lab.step(DT, 0, 0, false);
    expect(lab.heli.y).toBe(4); // still on the roof
    expect(lab.heliFromRange).toBe(true);
    player.x = -6; // a few steps west, away from the stand
    expect(lab.near()).toBeNull();
    expect(lab.rangePrompt).toBe('Fly the RC helicopter');
    expect(lab.pressFromRange()).toBe(true);
    climb(lab, 1);
    expect(lab.heli.y).toBeGreaterThan(5);
  });

  it('spins clockwise on the spot while E is held, flying with the mouse, and the mouse still turns it after', () => {
    const { lab, held } = flying(true);
    climb(lab, 1.5);
    let spun = 0;
    held.turn = 1; // E alone
    for (let t = 0; t < 2; t += DT) {
      const h = lab.heli.h;
      lab.step(DT, 0, 0, false);
      spun += wrap(lab.heli.h - h);
    }
    expect(spun).toBeGreaterThan(Math.PI); // round past half a turn, clockwise (right), not held back by the aim
    expect(lab.camera?.h).toBeCloseTo(lab.heli.h, 1); // the aim turned with it
    held.turn = 0;
    const h = lab.heli.h;
    for (let i = 0; i < 60; i++) lab.step(DT, 0, 0, false); // let go: it stays where E left it, no swing back
    expect(lab.heli.h).toBeCloseTo(h, 1);
    lab.aimBy(-Math.PI / 2, 0); // and the mouse turns it a quarter left
    for (let i = 0; i < 120; i++) lab.step(DT, 0, 0, false);
    expect(lab.heli.h).toBeCloseTo(wrap(h - Math.PI / 2), 1);
  });

  it('never spins backwards while E is held and the mouse moves the same way', () => {
    const { lab, held } = flying(true);
    climb(lab, 1.5);
    held.turn = 1;
    for (let t = 0; t < 3; t += DT) {
      lab.aimBy(2 * DT, 0); // rad: the mouse moving right at 2 rad/s
      const h = lab.heli.h;
      lab.step(DT, 0, 0, false);
      expect(wrap(lab.heli.h - h)).toBeGreaterThanOrEqual(0);
    }
  });

  it('keeps the mouse turning it while E is held: a flick left slows the spin, and it still spins clockwise', () => {
    // the same flight twice, the second with the mouse flicked 0.5 rad left a second into E
    const fly = (flick: boolean) => {
      const { lab, held } = flying(true);
      climb(lab, 1.5);
      held.turn = 1;
      let spunAfter = 0;
      for (let t = 0; t < 2; t += DT) {
        if (flick && Math.abs(t - 1) < DT / 2) lab.aimBy(-0.5, 0);
        const h = lab.heli.h;
        lab.step(DT, 0, 0, false);
        if (t >= 1) spunAfter += wrap(lab.heli.h - h);
      }
      held.turn = 0;
      for (let i = 0; i < 120; i++) lab.step(DT, 0, 0, false);
      return { h: lab.heli.h, spunAfter };
    };
    const plain = fly(false),
      flicked = fly(true);
    expect(flicked.spunAfter).toBeGreaterThan(0.5); // clockwise all the same, only slower for a moment
    expect(wrap(flicked.h - plain.h)).toBeCloseTo(-0.5, 1); // the flick counted, on top of E's spin
  });

  it('turns where the mouse points, flying with the mouse, and slides sideways on A/D', () => {
    const { lab, view } = flying(true);
    expect(lab.aiming).toBe(true);
    climb(lab, 1.5);
    lab.aimBy(-Math.PI / 2, 0.1); // from east to north, and the camera tilts down a little
    expect(view.camPitch).toBeCloseTo(TOY_PITCH_RAD[ToyKind.HELI] + 0.1);
    expect(lab.camera?.h).toBeCloseTo(0);
    for (let i = 0; i < 120; i++) lab.step(DT, 0, 0, false);
    expect(Math.abs(lab.heli.h)).toBeLessThan(0.1);
    const x = lab.heli.x;
    for (let i = 0; i < 90; i++) lab.step(DT, 0, 1, false); // D: to the right, east, with the nose still north
    expect(lab.heli.x).toBeGreaterThan(x + 1);
    expect(Math.abs(lab.heli.h)).toBeLessThan(0.1);
  });
});

describe('rc lab: the toys at home with Lillebror', () => {
  it('offers none of them to take until he lends them, and takes them back as they are given back', () => {
    const { lab, player } = setup(false, false, FLAT, false);
    Object.assign(player, { x: 0.2, z: 0.3 }); // right by the car and the plane
    expect(lab.lent).toBe(false);
    expect(lab.near()).toBeNull(); // E goes to Lillebror
    expect(lab.prompt).toBeNull();
    expect(lab.press()).toBe(false);
    lab.readyAtStand(); // his screen, go rc and go ringbanan all come this way
    expect(lab.lent).toBe(true);
    Object.assign(player, { x: 0.2, z: 0.3 });
    expect(lab.near()).not.toBeNull();
    lab.giveBack();
    expect(lab.lent).toBe(false);
    expect(lab.steering).toBeNull();
    expect(lab.near()).toBeNull();
  });

  it('laps while you drive by in a car, measuring from the car and not from where you got in', () => {
    const g0 = TORGET_TRIAL.rings[0]!,
      { lab, game, player } = setup(false, false, FLAT, false, { x: g0.x, z: g0.z }); // his stand on the loop
    Object.assign(player, { x: g0.x + 500, z: g0.z }); // where you got in, far off
    lab.step(0.1, 0, 0, false);
    expect(lab.lapping).toBe(false); // nobody there to see it: parked
    game.ride = newCar('volvo', g0.x + 10, g0.z + 10, 0, CarMode.PLAYER, specFor('volvo'), '#fff'); // driving by
    lab.step(0.1, 0, 0, false);
    expect(lab.lapping).toBe(true);
  });

  it('waits at home for a car that held it up past backing out, and sets off once that car has moved', () => {
    const g0 = TORGET_TRIAL.rings[0]!;
    let blocked: LapBlock = LapBlock.CAR; // a car parked across the loop, ahead and behind
    const { lab, player } = setup(false, false, FLAT, false, { x: g0.x, z: g0.z }, () => blocked);
    Object.assign(player, { x: g0.x + 3, z: g0.z + 3 }); // there to see it
    let t = 0;
    for (; t < 60 && !lab.lapping; t += 0.1) lab.step(0.1, 0, 0, false); // set off: lapping from its first step
    for (; t < 60 && lab.lapping; t += 0.1) lab.step(0.1, 0, 0, false); // held up past backing out: home, parked
    expect(t).toBeLessThan(60);
    for (let i = 0; i < 300; i++) lab.step(0.1, 0, 0, false); // half a minute with the car still there
    expect(lab.lapping).toBe(false); // waits at home, rather than drive into it again every lap
    blocked = LapBlock.SOMEONE; // someone walks by it: the car may still be there behind them
    for (let i = 0; i < 30; i++) lab.step(0.1, 0, 0, false);
    expect(lab.lapping).toBe(false);
    blocked = LapBlock.CLEAR; // the car drove off
    for (let i = 0; i < 30; i++) lab.step(0.1, 0, 0, false);
    expect(lab.lapping).toBe(true);
  });

  it('gives the toys back to the first stand, which he laps from, whichever a room seated them at', () => {
    const { lab } = setup();
    lab.stand = 2;
    lab.giveBack();
    expect(lab.stand).toBe(0);
    expect(lab.lent).toBe(false);
  });

  it('brings his car home from its laps as he lends it, and puts the remote down and every toy home as it comes back', () => {
    const { lab } = setup(false, false, FLAT, false);
    lab.car.x += 5;
    lab.car.v = 3; // out on a lap
    lab.lend();
    expect(lab.car.x).toBeCloseTo(0);
    expect(lab.car.v).toBe(0);
    lab.take(ToyKind.CAR);
    lab.car.x += 4;
    lab.giveBack();
    expect(lab.steering).toBeNull();
    expect(lab.car.x).toBeCloseTo(0);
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

  it('puts you beside the car, on the side away from the plane, the car brought back first', () => {
    const { lab } = setup();
    lab.car.x += 5;
    lab.car.v = 3; // away and rolling
    const at = lab.readyAt(ToyKind.CAR);
    expect(lab.car.x).toBeCloseTo(0);
    expect(lab.car.z).toBeCloseTo(0);
    expect(lab.car.v).toBe(0);
    // the plane is 1.6 m south of the car, so the spot is 1.1 m (ASIDE_TOY_M) north of it, facing the stand's way
    expect(at.x).toBeCloseTo(0);
    expect(at.z).toBeCloseTo(-1.1);
    expect(at.h).toBeCloseTo(Math.PI / 2);
  });

  it('puts you beside the helicopter, beyond it from the plane, the helicopter brought back first', () => {
    const { lab } = setup();
    const home = { x: lab.heli.x, z: lab.heli.z };
    lab.heli.x += 5;
    const at = lab.readyAt(ToyKind.HELI);
    expect(lab.heli.x).toBeCloseTo(home.x);
    expect(lab.heli.z).toBeCloseTo(home.z);
    // beyond the plane (at z 1.6): 1.1 m further along from the plane through the helicopter
    const outZ = home.z - 1.6,
      out = Math.hypot(home.x, outZ);
    expect(out).toBeGreaterThan(0.1);
    expect(at.x).toBeCloseTo(home.x + (home.x / out) * 1.1);
    expect(at.z).toBeCloseTo(home.z + (outZ / out) * 1.1);
    expect(at.h).toBeCloseTo(Math.PI / 2);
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

  it('puts the helicopter’s remote down too, and from the spot E takes the plane, not the helicopter or the car', () => {
    const { lab, player } = setup();
    player.x = 0;
    player.z = 3.6; // beside the helicopter
    lab.press();
    expect(lab.steering).toBe(ToyKind.HELI);
    const at = lab.readyAtStand();
    expect(lab.steering).toBeNull();
    Object.assign(player, { x: at.x, z: at.z, h: at.h });
    expect(lab.near()).toBe(ToyKind.PLANE);
    expect(lab.prompt).toBe('Throw the RC plane');
    expect(lab.press()).toBe(true);
    expect(lab.steering).toBe(ToyKind.PLANE);
  });
});

describe('rc lab: the helicopter’s missiles', () => {
  // hovering a few metres up beside its stand, facing east, its remote in your hand
  const hovering = () => {
    const s = setup();
    s.player.x = 0;
    s.player.z = 3.6;
    s.lab.press();
    for (let i = 0; i < 60; i++) s.lab.step(DT, 0, 0, true);
    return s;
  };

  it('fire straight rockets on the right button, one per pod’s wait, flat along its heading on their motor', () => {
    const { lab, trigger, shots } = hovering();
    expect(lab.launchersInHand).toBe(true);
    expect(lab.missilesHome).toBe(false);
    trigger.missile = true;
    for (let i = 0; i < 60; i++) lab.step(DT, 0, 0, false);
    expect(lab.report.missiles).toBe(2); // the rocket pod's 0.5 s: at once, and half a second on
    const m = shots[0];
    expect(m.flight?.homing).toBeUndefined();
    expect(m.flight?.burnS).toBeGreaterThan(1);
    expect(m.shot.vx).toBeGreaterThan(25); // east
    expect(m.sizeK).toBeGreaterThan(1); // bigger than the pickadoll's pea
    expect(m.shot.z).toBeLessThan(lab.heli.z); // the rocket pod is on the left pylon: north, flying east
  });

  it('swap to the homing pod on G, which homes, and say so when the build has only one kind', () => {
    const { lab, trigger, shots, toasts } = hovering();
    lab.swapMissile();
    expect(lab.missilesHome).toBe(true);
    trigger.missile = true;
    lab.step(DT, 0, 0, false);
    expect(shots[0].flight?.homing).toBeDefined();
    expect(shots[0].shot.z).toBeGreaterThan(lab.heli.z); // the right pylon: south
    lab.press();
    expect(lab.applyBuild(ToyKind.HELI, VARIANT_BUILDS.ROCKET_HELI.build)).toBe(true);
    expect(lab.missilesHome).toBe(false); // it has only straight ones now
    lab.take(ToyKind.HELI);
    lab.swapMissile();
    expect(lab.missilesHome).toBe(false);
    expect(toasts.at(-1)).toContain('Only straight rockets');
  });

  it('has no homing missile for the lock with straight rockets picked, or with the helicopter broken', () => {
    const { lab } = hovering();
    const out: GunShot = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
    expect(lab.missilesHome).toBe(false);
    expect(lab.homingMissileNow(out)).toBeNull();
    lab.swapMissile();
    expect(lab.homingMissileNow(out)).not.toBeNull();
    lab.heli.broken = true; // as a crash leaves it, the remote still in your hand
    expect(lab.homingMissileNow(out)).toBeNull();
  });

  it('gives the lock the homing missile the trigger then fires, as it leaves its pod', () => {
    // on its skids, where a step doesn't move it, so the missile it fires leaves from where the lock asked
    const { lab, player, trigger, shots } = setup();
    player.x = 0;
    player.z = 3.6;
    lab.press();
    lab.swapMissile();
    const out: GunShot = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
      spec = lab.homingMissileNow(out);
    expect(spec).not.toBeNull();
    expect(out.z).toBeGreaterThan(lab.heli.z); // written: from the homing pod, on the right pylon, south
    trigger.missile = true;
    lab.step(DT, 0, 0, false);
    expect(shots).toHaveLength(1);
    expect(shots[0].flight?.homing).toBe(spec);
    for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz'] as const) expect(shots[0].shot[k]).toBeCloseTo(out[k], 6);
  });

  it('claims nothing for missiles on a helicopter without pods', () => {
    const { lab } = setup();
    expect(lab.applyBuild(ToyKind.HELI, VARIANT_BUILDS.BARE_HELI.build)).toBe(true);
    lab.take(ToyKind.HELI);
    expect(lab.launchersInHand).toBe(false);
  });
});
