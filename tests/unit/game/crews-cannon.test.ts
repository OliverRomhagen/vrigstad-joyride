import { describe, expect, it } from 'vitest';
import { type Car, CarMode, newCar } from '#game/cars';
import { type CrewCannonDeps, CrewsLab } from '#game/crews-lab';
import { DMG_MAX } from '#game/health';
import { BASS_CANNON, type Blast, type KickTrack } from '#game/sim/bass-cannon';
import { mountAt, mountHeading } from '#game/sim/car-mount';
import { BOARD_S, CrewMode } from '#game/sim/crews';
import { BASS_BOX_MOUNT } from '#game/sim/parts/bass-box';
import { specFor } from '#game/sim/vehicle-spec';

const DT = 1 / 60;
// a kick every second, the loop's first of four a drop; no music playing, so the crew keeps this beat itself
const KICKS: KickTrack = { beats: [0, 1, 2, 3], loopBeats: 4, bpm: 60, beatsPerBar: 4 };

function setUp() {
  const cars: Car[] = [],
    you = { x: 0, z: 0 },
    blasts: { x: number; z: number; heading: number; b: Blast }[] = [],
    sent: { x: number; z: number; tx: number; tz: number }[] = [],
    toasts: string[] = [];
  const cannon: CrewCannonDeps & { driving: Car | null; hidden: boolean } = {
    hidden: false,
    kicks: KICKS,
    driving: null,
    beatOf: () => null,
    blast: (x, z, heading, b) => blasts.push({ x, z, heading, b }),
    sendWave: (x, z, tx, tz) => sent.push({ x, z, tx, tz }),
    toast: msg => toasts.push(msg),
  };
  const lab = new CrewsLab({
    addCar: (type, x, z, h, mode, colour) => {
      const c = newCar(type, x, z, h, mode, specFor(type), colour);
      cars.push(c);
      return c;
    },
    removeCar: c => cars.splice(cars.indexOf(c), 1),
    placeCar: () => {},
    cars,
    started: true,
    you,
    cannon,
  });
  lab.step(DT); // their car comes
  const car = cars[0];
  // you stand `m` behind the box, straight out from its speakers
  const behind = (m: number) => {
    const at = mountAt(car, BASS_BOX_MOUNT, { x: 0, z: 0 }),
      h = mountHeading(car.h, 0);
    you.x = at.x + Math.sin(h) * m;
    you.z = at.z - Math.cos(h) * m;
  };
  const run = (s: number) => {
    for (let t = 0; t < s; t += DT) lab.step(DT);
  };
  return { lab, cars, car, you, cannon, blasts, sent, toasts, behind, run };
}

describe("EPA-gänget's bass cannon (#2136)", () => {
  it('leaves you alone until you shoot their car', () => {
    const { lab, behind, run, blasts } = setUp();
    behind(5);
    run(3);
    expect(lab.report[0].angry).toBe(false);
    expect(blasts).toHaveLength(0);
  });

  it('turns on you when you shoot their car: their DJ shouts, mans the box and fires on the kicks, a wave on the drop', () => {
    const { lab, car, you, behind, run, blasts, sent, toasts } = setUp();
    behind(5);
    lab.provoke(car);
    expect(lab.report[0].angry).toBe(true);
    expect(toasts).toHaveLength(1);
    run(4.1);
    expect(blasts.length).toBeGreaterThanOrEqual(3);
    expect(blasts.every(b => b.b === BASS_CANNON.KICK)).toBe(true);
    expect(sent).toHaveLength(1); // one drop in four kicks
    expect(sent[0].tx).toBeCloseTo(you.x);
    expect(sent[0].tz).toBeCloseTo(you.z);
    expect(lab.report[0].fired).toBe(blasts.length);
    lab.provoke(car); // again, already angry: no second shout
    expect(toasts).toHaveLength(1);
  });

  it('turns its turret round to you, and fires only once it faces you', () => {
    const { lab, car, you, run, blasts } = setUp();
    const at = mountAt(car, BASS_BOX_MOUNT, { x: 0, z: 0 }),
      right = mountHeading(car.h, Math.PI / 2); // out to the car's right
    you.x = at.x + Math.sin(right) * 6;
    you.z = at.z - Math.cos(right) * 6;
    lab.provoke(car);
    run(0.3);
    expect(car.turretYaw).toBeGreaterThan(0.3);
    expect(car.turretYaw).toBeLessThan(Math.PI / 2 - BASS_CANNON.AIM_RAD); // not round yet
    run(3);
    expect(car.turretYaw).toBeCloseTo(Math.PI / 2, 1);
    expect(blasts.length).toBeGreaterThan(0);
    for (const b of blasts) expect(Math.abs(b.heading - right)).toBeLessThan(BASS_CANNON.AIM_RAD);
  });

  it('holds its fire with you far off, and stays at its spot while turned on you', () => {
    const { lab, car, behind, run, blasts } = setUp();
    behind(40);
    lab.provoke(car);
    run(20);
    expect(blasts).toHaveLength(0);
    expect(lab.report[0].mode).toBe('HANG');
  });

  it('turns on you when the car you drive rams theirs, not when you roll up beside it or drive past', () => {
    const { lab, car, cannon, run } = setUp();
    // beside it, to its right, facing as it does
    const right = car.h + Math.PI / 2,
      yours = newCar(
        'volvo',
        car.x + Math.sin(right) * 2.2,
        car.z - Math.cos(right) * 2.2,
        car.h,
        CarMode.PLAYER,
        specFor('volvo'),
        '#ffffff',
      );
    cannon.driving = yours;
    yours.v = 0.5;
    run(0.1);
    expect(lab.report[0].angry).toBe(false);
    yours.v = 6; // driving past it, along its side
    run(0.05);
    expect(lab.report[0].angry).toBe(false);
    yours.h = yours.vh = right + Math.PI; // turned in, into its side
    run(0.05);
    expect(lab.report[0].angry).toBe(true);
  });

  it('gives up at once when you shoot their car to a wreck: no shout', () => {
    const { lab, car, toasts } = setUp();
    car.dmg = DMG_MAX;
    lab.provoke(car);
    expect(lab.report[0].angry).toBe(false);
    expect(toasts).toHaveLength(0);
  });

  it('holds its fire while the box is switched off', () => {
    const { lab, car, behind, run, blasts } = setUp();
    behind(5);
    car.bassBoxOff = true;
    lab.provoke(car);
    run(3);
    expect(blasts).toHaveLength(0);
  });

  it('cools off after a while, its turret back to facing behind', () => {
    const { lab, car, behind, run } = setUp();
    behind(5);
    car.turretYaw = 1;
    lab.provoke(car);
    run(26);
    expect(lab.report[0].angry).toBe(false);
    run(1);
    expect(car.turretYaw).toBe(0);
  });

  it('forgets you once its car is taken: no car, no cannon', () => {
    const { lab, car, behind, run } = setUp();
    behind(5);
    lab.provoke(car);
    car.mode = CarMode.PLAYER;
    run(0.1);
    expect(lab.report[0].mode).toBe('STRANDED');
    expect(lab.report[0].angry).toBe(false);
  });

  it('loses you when you respawn or hide in a safehouse', () => {
    const { lab, car, cannon, behind, run } = setUp();
    behind(5);
    lab.provoke(car);
    lab.calm(); // Gripen!, R or knocked out
    expect(lab.report[0].angry).toBe(false);
    lab.provoke(car);
    cannon.hidden = true; // ducked into a door under their fire: still after you
    run(0.1);
    expect(lab.report[0].angry).toBe(true);
    behind(61); // in a house further than the police must be to lose you
    run(0.1);
    expect(lab.report[0].angry).toBe(false);
  });

  it('keeps its gunner on the load bed to the end of a lap, down only at the spot', () => {
    const { lab, car, behind, run } = setUp();
    const crew = lab.crews[0];
    behind(5);
    lab.provoke(car);
    run(0.1);
    expect(lab.rides(crew)).toBe(true);
    crew.state.mode = CrewMode.CRUISE; // off on a lap
    lab.calm();
    run(0.1);
    expect(lab.mans(crew)).toBe(false);
    expect(lab.rides(crew)).toBe(true); // not off a moving car
    crew.state.mode = CrewMode.HANG; // back at the spot, the others walking out of its doors
    crew.state.fromCar = true;
    crew.state.modeS = 0;
    run(0.1);
    expect(lab.rides(crew)).toBe(true);
    run(BOARD_S);
    expect(lab.rides(crew)).toBe(false);
  });
});
