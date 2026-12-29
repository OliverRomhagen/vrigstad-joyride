import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Car, CarMode } from '#game/cars';
import { BikeRider, type BikeRiderDeps, RideMode } from '#game/render/bike-rider';
import { BodyMotion } from '#game/render/body-motion';
import type { Person } from '#game/render/models';
import { VEHICLE_SPECS } from '#game/sim/vehicle-spec';
import { Surface } from '#world/data';

// the box person's limbs at their pivots (person-body.ts), without its look
function person(): Person {
  const g = new THREE.Group() as Person,
    limb = (x: number, y: number) => {
      const m = new THREE.Mesh();
      m.position.set(x, y, 0);
      g.add(m);
      return m;
    };
  g.legs = [limb(-0.13, 0.8), limb(0.13, 0.8)];
  g.arms = [limb(-0.33, 1.42), limb(0.33, 1.42)];
  g.blob = new THREE.Mesh();
  g.add(g.blob);
  return g;
}

type Bike = Car & { mesh: THREE.Group };
// `T` and `springs` stand in for another vehicle's spec and its sprung body (body-motion.ts); by default the motocross bike, with no springs
function world(
  ground: (x: number) => number = () => 0,
  h = 0,
  { T, springs }: { T?: object; springs?: BikeRiderDeps['springs'] } = {},
) {
  const bike = {
      x: 0,
      z: 0,
      h,
      v: 0,
      thr: 0,
      drift: 0,
      slip: 0,
      T: T ?? { twoWheel: true, handling: { wheelbaseM: 1.48, rearAxleM: 0.74 } },
      mesh: new THREE.Group(),
    } as unknown as Bike,
    me = person(),
    at = { x: 0, z: 0, h };
  let space = false,
    shift = false,
    riding = false,
    bars: THREE.Object3D | null = null;
  const rider: BikeRider = new BikeRider({
    person: () => me,
    ridden: () => (riding ? bike : null),
    groundY: (_c, p) => ground(p.x),
    // as CarMeshes.placeCar: on the ground, facing h, then the bike's own lean and pitch, about a tyre in a wheelie
    place: (c, p) => {
      const m = (c as Bike).mesh;
      m.position.set(p.x, ground(p.x) + rider.lift(c), p.z);
      m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -p.h);
      const tilt = rider.tilt(c);
      if (tilt) {
        const shift = rider.shift(c);
        if (shift) m.position.add(shift.clone().applyQuaternion(m.quaternion));
        m.quaternion.multiply(tilt);
      }
    },
    springs: springs ?? (() => null),
    bars: () => bars,
    hidden: () => false,
    spaceHeld: () => space,
    wheelieHeld: () => shift,
  });
  // stand 2 m to the bike's left, as stepping out leaves you
  me.position.set(-2, 0, 0);
  const run = (s: number, move = 0) => {
    for (let t = 0; t < s; t += 1 / 60) {
      at.x = bike.x += move / 60;
      rider.frame(1 / 60, at);
    }
  };
  return {
    bike,
    me,
    rider,
    run,
    getOn: () => {
      riding = true;
    },
    getOff: () => {
      riding = false;
    },
    press: (down: boolean) => {
      space = down;
    },
    wheelieKey: (down: boolean) => {
      shift = down;
    },
    // the model's steering node, on its axis 29° back from the vertical, as tools/vehicles/husqvarna_250cr.py places it
    giveBars: () => {
      bars = new THREE.Object3D();
      bars.position.set(0, 0.35, -0.695);
      bike.mesh.add(bars);
      return bars;
    },
  };
}

// where the end of a limb `length` m long is, in the world
const end = (limb: THREE.Object3D, length: number) => limb.localToWorld(new THREE.Vector3(0, -length, 0));
const onBike = (bike: Bike, x: number, y: number, z: number) => bike.mesh.localToWorld(new THREE.Vector3(x, y, z));

describe('you on the motocross bike (#299)', () => {
  it('hops on from beside it, and then sits with your hands on the grips and your feet on the pegs', () => {
    const { bike, me, rider, run, getOn } = world();
    getOn();
    run(0.25);
    expect(rider.state.mode).toBe(RideMode.MOUNT);
    expect(me.position.y).toBeGreaterThan(0.45); // halfway over, well above the line from the ground to the seat (0.16 m there)
    run(0.4);
    expect(rider.state.mode).toBe(RideMode.RIDE);
    expect(me.visible).toBe(true);
    expect(me.blob.visible).toBe(false);
    me.updateMatrixWorld(true);
    bike.mesh.updateMatrixWorld(true);
    expect(end(me.arms![0]!, 0.6).distanceTo(onBike(bike, -0.34, 1.222, -0.19))).toBeLessThan(0.02);
    expect(end(me.arms![1]!, 0.6).distanceTo(onBike(bike, 0.34, 1.222, -0.19))).toBeLessThan(0.02);
    expect(end(me.legs[0]!, 0.8).distanceTo(onBike(bike, -0.2, 0.42, 0.08))).toBeLessThan(0.02);
    expect(end(me.legs[1]!, 0.8).distanceTo(onBike(bike, 0.2, 0.42, 0.08))).toBeLessThan(0.02);
  });

  it('keeps your hands on the grips as the bars turn', () => {
    const { me, run, getOn, giveBars } = world(),
      bars = giveBars();
    getOn();
    run(1);
    const rake = (29 * Math.PI) / 180;
    bars.quaternion.setFromAxisAngle(new THREE.Vector3(0, Math.cos(rake), Math.sin(rake)), 0.4);
    run(1 / 60);
    me.updateMatrixWorld(true);
    for (const side of [0, 1]) {
      const grip = bars.localToWorld(new THREE.Vector3(side ? 0.34 : -0.34, 0.872, 0.505));
      expect(end(me.arms![side]!, 0.6).distanceTo(grip)).toBeLessThan(0.02);
    }
  });

  it('leans a parked bike onto its stand, and stands it up as you get on', () => {
    const { bike, rider, run, getOn } = world();
    expect(new THREE.Euler().setFromQuaternion(rider.tilt(bike)!).z).toBeGreaterThan(0.1); // left
    getOn();
    run(1);
    expect(Math.abs(rider.state.lean)).toBeLessThan(0.01);
  });

  it('hops the bike with Space while you ride it, and only then', () => {
    const { rider, run, getOn, press } = world();
    expect(rider.takeSpace()).toBe(false);
    getOn();
    run(1);
    expect(rider.takeSpace()).toBe(true);
    press(true);
    run(0.3);
    press(false); // it pops as you let go
    run(0.2);
    expect(rider.state.air).toBe(true);
    expect(rider.state.clearance).toBeGreaterThan(0.3);
    run(1);
    expect(rider.state.clearance).toBe(0);
  });

  it('hops on a tap let go before the next frame', () => {
    const { rider, run, getOn } = world();
    getOn();
    run(1);
    rider.takeSpace(); // down and up between two frames: never seen held
    run(0.2);
    expect(rider.state.air).toBe(true);
  });

  it('pops a tap lower than a held press, and slides rather than hops when the bike slid', () => {
    const top = (hold: number, slide = false) => {
      const { bike, rider, run, getOn, press } = world();
      getOn();
      run(1);
      press(true);
      if (slide) bike.drift = 1;
      run(hold);
      bike.drift = 0;
      press(false);
      let high = 0;
      for (let i = 0; i < 60; i++) {
        run(1 / 60);
        high = Math.max(high, rider.state.clearance);
      }
      return high;
    };
    const tap = top(0.05),
      held = top(0.4);
    expect(tap).toBeGreaterThan(0.1);
    expect(held).toBeGreaterThan(tap * 2); // the height goes with the square of the pop
    expect(top(0.4, true)).toBe(0);
  });

  it('wheelies on Shift and the throttle with the rear tyre on the ground, and comes down when let go', () => {
    const { bike, rider, run, getOn, wheelieKey } = world();
    getOn();
    run(1);
    bike.v = 10;
    bike.thr = 0.7;
    wheelieKey(true);
    run(1.5);
    expect(rider.state.wheelie).toBeGreaterThan(0.45);
    bike.mesh.updateMatrixWorld(true);
    const rear = bike.mesh.localToWorld(new THREE.Vector3(0, 0, 0.74)),
      front = bike.mesh.localToWorld(new THREE.Vector3(0, 0, -0.74));
    expect(Math.abs(rear.y)).toBeLessThan(0.01); // turning about the rear contact
    expect(front.y).toBeGreaterThan(0.6);
    wheelieKey(false);
    run(1.5);
    expect(Math.abs(rider.state.wheelie)).toBeLessThan(0.02);
  });

  it('drops a wheelie that goes too far at low speed, and lifts the rear when braking hard', () => {
    const { bike, rider, run, getOn, wheelieKey } = world();
    getOn();
    run(1);
    bike.v = 3;
    bike.thr = 1;
    wheelieKey(true);
    let most = 0;
    for (let i = 0; i < 120; i++) {
      run(1 / 60);
      most = Math.max(most, rider.state.wheelie);
    }
    expect(most).toBeGreaterThan(0.85); // it went over the point...
    expect(most).toBeLessThan(1.2); // ...and came down rather than flipping
    wheelieKey(false);
    bike.v = 15;
    bike.thr = -1;
    run(1);
    expect(rider.state.wheelie).toBeLessThan(-0.2);
  });

  it('puts the inside foot down in a slide', () => {
    const { bike, me, rider, run, getOn } = world();
    getOn();
    run(1);
    bike.drift = 1;
    bike.slip = 0.4;
    run(0.5);
    expect(rider.state.footDown).toBe(true);
    me.updateMatrixWorld(true);
    const foot = end(me.legs[1]!, 0.8);
    expect(foot.x).toBeGreaterThan(0.3); // out to the right, the inside of a right-hand slide
    bike.drift = 0;
    bike.slip = 0;
    run(0.5);
    expect(rider.state.footDown).toBe(false);
  });

  it('throws a trick off a big drop, and is back on the pegs by the time it lands', () => {
    const { bike, rider, run, getOn } = world(x => (x < 3 ? 0 : -6), Math.PI / 2); // facing east, along x
    getOn();
    run(0.6);
    bike.v = 15;
    const tricks = new Set<string>();
    for (let i = 0; i < 90; i++) {
      run(1 / 60, 15);
      if (rider.state.trick) tricks.add(rider.state.trick);
    }
    expect(tricks.size).toBe(1);
    expect(rider.state.air).toBe(false);
    run(0.5, 15);
    expect(rider.state.trick).toBeNull();
  });

  it("leaves a lip on the game's airtime alone: the arc follows it, and doesn't pop the bike up after it lands (#117 part 3)", () => {
    const { bike, rider, run, getOn } = world(x => (x < 3 ? 0 : -6), Math.PI / 2); // a drop the arc would fly off
    getOn();
    run(0.6);
    const c = bike as Bike & { air: number; vy: number };
    bike.v = 15;
    c.air = 0.3; // the game launches it at the lip
    c.vy = 3;
    run(1 / 60, 15);
    expect(rider.state.air).toBe(true);
    expect(rider.state.clearance).toBeCloseTo(0.3, 5);
    for (let i = 0; i < 30; i++) run(1 / 60, 15); // over the drop, still on the game's air
    expect(rider.state.clearance).toBeCloseTo(0.3, 5);
    c.air = c.vy = 0; // the game lands it
    run(1 / 60, 15);
    expect(rider.state.air).toBe(false);
    expect(rider.state.clearance).toBe(0);
    for (let i = 0; i < 30; i++) {
      run(1 / 60, 15);
      expect(rider.lift(bike)).toBe(0); // no pop back up onto an arc of its own
    }
  });

  it('hops off to where the game stood you, and hands your body back to the walk', () => {
    const { me, rider, run, getOn, getOff } = world();
    getOn();
    run(1);
    getOff();
    me.position.set(-2, 0, 0); // stepped out to the left, as the loop draws you
    rider.frame(1 / 60, { x: 0, z: 0, h: 0 });
    expect(rider.state.mode).toBe(RideMode.DISMOUNT);
    expect(me.position.y).toBeGreaterThan(0.2); // still coming down from the seat
    for (let t = 0; t < 0.5; t += 1 / 60) {
      me.position.set(-2, 0, 0);
      rider.frame(1 / 60, { x: 0, z: 0, h: 0 });
    }
    expect(rider.state.mode).toBe(RideMode.OFF);
    expect(me.blob.visible).toBe(true);
    for (const limb of [...me.legs, ...me.arms!]) expect(limb.scale.y).toBe(1);
  });
});

describe('you on the cargo moped', () => {
  // the moped stands still under you, its body buzzing as if driven at 8 m/s over gravel: your hips' height each frame
  const hipsOver = (buzzM: number) => {
    const motion = new BodyMotion(
        () => 0,
        () => false,
        () => false,
        () => Surface.GRAVEL,
      ),
      w = world(() => 0, 0, { T: VEHICLE_SPECS.flakmoped, springs: c => motion.state(c as Bike) });
    const bike = Object.assign(w.bike, { mode: CarMode.PLAYER, vh: 0 });
    motion.add(bike, VEHICLE_SPECS.flakmoped.suspension, new THREE.Group());
    motion.setBuzz(bike, buzzM);
    w.getOn();
    w.run(1); // on the saddle
    expect(w.rider.state.mode).toBe(RideMode.RIDE);
    bike.v = 8;
    const hips: number[] = [],
      heave: number[] = [];
    for (let i = 0; i < 60; i++) {
      motion.update(bike, 1 / 60);
      w.rider.frame(1 / 60, { x: 0, z: 0, h: 0 });
      hips.push(w.me.position.y);
      heave.push(motion.state(bike)!.heave);
    }
    return { hips, heave };
  };
  const spread = (ys: number[]) => Math.max(...ys) - Math.min(...ys);

  it('shakes your hips with the moped’s buzz on rough ground, as far as its body moves', () => {
    const { hips, heave } = hipsOver(VEHICLE_SPECS.flakmoped.buzzM!);
    expect(spread(hips)).toBeGreaterThan(0.005);
    // the hips ride the body: they move exactly as far as it does, frame by frame
    for (let i = 1; i < hips.length; i++) expect(hips[i]! - hips[0]!).toBeCloseTo(heave[i]! - heave[0]!, 4);
  });

  it('keeps your hips still on a moped that doesn’t buzz', () => {
    expect(spread(hipsOver(0).hips)).toBeLessThan(1e-4);
  });
});
