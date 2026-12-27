import { describe, expect, it } from 'vitest';
import { type Car, CarMode, newCar } from '#game/cars';
import { type CrewCannonDeps, CrewsLab } from '#game/crews-lab';
import { DMG_MAX } from '#game/health';
import { BASS_CANNON, type Blast, type KickTrack } from '#game/sim/bass-cannon';
import { mountAt, mountHeading } from '#game/sim/car-mount';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { BOARD_S, CrewMode } from '#game/sim/crews';
import { BASS_BOX_CONE_APART_M, BASS_BOX_MOUNT, BASS_BOX_OPTIONS, BassBoxMode } from '#game/sim/parts/bass-box';
import type { GunShot, ShotFlare } from '#game/sim/toy-guns';
import { specFor } from '#game/sim/vehicle-spec';

const DT = 1 / 60;
// a kick every second, the loop's first of four a drop; no music playing, so the crew keeps this beat itself
const KICKS: KickTrack = { beats: [0, 1, 2, 3], loopBeats: 4, bpm: 60, beatsPerBar: 4 };

function setUp() {
  const cars: Car[] = [],
    you = { x: 0, z: 0 },
    blasts: { x: number; z: number; heading: number; b: Blast; spares: boolean }[] = [],
    sent: { x: number; z: number; tx: number; tz: number; yours: boolean }[] = [],
    toasts: string[] = [];
  const cannon: CrewCannonDeps & { driving: Car | null; hidden: boolean } = {
    hidden: false,
    kicks: KICKS,
    driving: null,
    beatOf: () => null,
    blast: (x, z, heading, b, spares = false) => blasts.push({ x, z, heading, b, spares }),
    sendWave: (x, z, tx, tz, yours = false) => sent.push({ x, z, tx, tz, yours }),
    toast: msg => toasts.push(msg),
  };
  // you on foot, for manning a box yourself (#2140)
  const painted: { shot: GunShot; sizeK: number; seed: number; from: Car; flare: ShotFlare }[] = [];
  const seat = {
    player: { x: 0, z: 0, h: 0, y: 0, vy: 0, floor: 0 },
    onFoot: true,
    aimYaw: 0,
    firing: false,
    heightOf: () => 0,
    // on nothing: the far end of a level look, 160 m out
    lookingAt(out: { x: number; y: number; z: number }) {
      out.x = Math.sin(this.aimYaw) * 160;
      out.y = 1;
      out.z = -Math.cos(this.aimYaw) * 160;
      return false;
    },
    shoot: (shot: GunShot, sizeK: number, seed: number, from: Car, flare: ShotFlare) => {
      painted.push({ shot: { ...shot }, sizeK, seed, from, flare });
    },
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
    seat,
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
  return { lab, cars, car, you, cannon, seat, blasts, sent, toasts, behind, run, painted };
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

describe('manning a bass box yourself (#2140)', () => {
  // the gang's EPA, taken and parked: it's no longer theirs; you at its tail
  function parkedBox() {
    const t = setUp();
    t.car.mode = CarMode.PARKED;
    const tail = t.car.T.lengthM / 2;
    t.seat.player.x = t.car.x - Math.sin(t.car.h) * tail;
    t.seat.player.z = t.car.z + Math.cos(t.car.h) * tail;
    t.you.x = t.seat.player.x;
    t.you.z = t.seat.player.z;
    return t;
  }

  it("lets you climb onto a parked car's box at its tail, not onto the crew's own", () => {
    const own = setUp();
    own.seat.player.x = own.car.x;
    own.seat.player.z = own.car.z;
    expect(own.lab.boxNear()).toBeNull(); // still theirs
    const t = parkedBox();
    expect(t.lab.boxNear()).toBe(t.car);
    expect(t.lab.climbOn()).toBe(true);
    expect(t.lab.onBox).toBe(true);
    expect(t.lab.armed(t.car)).toBe(false); // your own box is armed only while you fire it
    t.seat.firing = true;
    expect(t.lab.armed(t.car)).toBe(true);
    t.seat.firing = false;
    t.seat.player.x += 5; // put somewhere else: the step puts you back behind the box
    t.run(0.05);
    const at = mountAt(t.car, BASS_BOX_MOUNT, { x: 0, z: 0 });
    expect(Math.hypot(t.seat.player.x - at.x, t.seat.player.z - at.z)).toBeCloseTo(0.6, 1);
    expect(t.seat.player.floor).toBeCloseTo(t.car.T.deckM); // on its load bed
    expect(t.seat.player.y).toBe(t.seat.player.floor);
  });

  it('turns the turret to where you look, all the way round, and fires on the kicks only while you hold fire', () => {
    const t = parkedBox();
    t.lab.climbOn();
    t.seat.aimYaw = t.car.h + Math.PI + 0.5; // a little off straight behind
    t.run(1.1);
    expect(t.car.turretYaw).toBeCloseTo(-0.5, 1);
    expect(t.blasts).toHaveLength(0);
    t.seat.firing = true;
    t.run(4.1);
    const yours = t.blasts.filter(b => b.spares);
    expect(yours.length).toBeGreaterThanOrEqual(3);
    expect(t.lab.yourFired).toBe(yours.length);
    expect(t.sent.filter(w => w.yours)).toHaveLength(1); // one drop in four kicks
    t.seat.aimYaw = t.car.h; // straight ahead, over the cab: a crew's stops it short, yours turns all the way
    t.run(3);
    expect(Math.abs(t.car.turretYaw)).toBeCloseTo(Math.PI, 1);
    expect(t.seat.player.floor).toBeCloseTo(t.car.T.deckM); // behind it, still on the bed
  });

  it('gets you down on E, when the car moves, or on a respawn', () => {
    const t = parkedBox();
    t.lab.climbOn();
    t.lab.climbDown();
    expect(t.lab.onBox).toBe(false);
    expect(Math.hypot(t.seat.player.x - t.car.x, t.seat.player.z - t.car.z)).toBeGreaterThan(t.car.T.lengthM / 2);
    t.lab.climbOn();
    t.car.v = 3;
    t.run(0.05);
    expect(t.lab.onBox).toBe(false);
    t.car.v = 0;
    t.lab.climbOn();
    t.lab.calm();
    expect(t.lab.onBox).toBe(false);
  });

  it("won't let you climb a car for sale on Skroten's lot", () => {
    const t = parkedBox();
    t.car.saleKr = 5000;
    expect(t.lab.boxNear()).toBeNull();
  });

  it('turns the turret back to straight behind once you are down', () => {
    const t = parkedBox();
    t.lab.climbOn();
    t.seat.aimYaw = t.car.h + Math.PI + 1;
    t.run(1);
    expect(Math.abs(t.car.turretYaw)).toBeGreaterThan(0.5);
    t.lab.climbDown();
    t.run(1);
    expect(t.car.turretYaw).toBe(0);
  });

  it('turns a crew on you when you blast their car', () => {
    const t = parkedBox();
    const gang = newCar('volvo', 0, 0, 0, CarMode.CREW, specFor('volvo'), '#000');
    gang.parts = { [PART_SLOTS.BASS_BOX]: BASS_BOX_OPTIONS.GANG };
    t.cars.push(gang);
    t.lab.crews[0].car = gang; // the crew, with a box car of its own again, behind yours
    t.lab.climbOn();
    const at = mountAt(t.car, BASS_BOX_MOUNT, { x: 0, z: 0 }),
      h = mountHeading(t.car.h, 0);
    gang.x = at.x + Math.sin(h) * 4;
    gang.z = at.z - Math.cos(h) * 4;
    t.seat.aimYaw = h;
    t.seat.firing = true;
    t.run(2.1);
    expect(t.lab.crews[0].angryS).toBeGreaterThan(0);
  });

  it('switches to paint shots: held fire streams them from the cones in turn, pink and lime, past its own car', () => {
    const t = parkedBox();
    expect(t.lab.switchMode()).toBeNull(); // on no box, nothing to switch
    t.lab.climbOn();
    expect(t.lab.switchMode()).not.toBeNull();
    expect(t.lab.yourMode).toBe(BassBoxMode.FIRE);
    t.seat.aimYaw = mountHeading(t.car.h, 0);
    t.seat.firing = true;
    t.run(2.1); // two kicks of the test's track
    expect(t.lab.yourFired).toBe(0); // no blasts in this mode
    expect(t.painted.length).toBeGreaterThan(12); // a 32nd of the test's 60 bpm apart
    expect(t.lab.yourShots).toBe(t.painted.length);
    expect(new Set(t.painted.map(p => p.seed)).size).toBe(2);
    const [a, b] = t.painted;
    expect(a.from).toBe(t.car);
    expect(Math.hypot(a.shot.x - b.shot.x, a.shot.z - b.shot.z)).toBeCloseTo(2 * BASS_BOX_CONE_APART_M, 5);
    const h = mountHeading(t.car.h, t.car.turretYaw);
    expect(a.shot.vx * Math.sin(h) - a.shot.vz * Math.cos(h)).toBeGreaterThan(150); // out the way it faces, fast
    expect(a.shot.vy).toBeGreaterThan(0);
    // streaks of their own, and on the music's kicks bigger ones in longer streaks: the stream throbs with the bass
    expect(t.painted.every(p => p.flare.streakM > 0)).toBe(true);
    const big = t.painted.filter(p => p.flare.shatterInto > 0); // one on each kick, which shatters where it lands
    expect(big).toHaveLength(2);
    const small = t.painted.find(p => !p.flare.shatterInto);
    expect(big[0].sizeK).toBeGreaterThan(small?.sizeK ?? Infinity);
    expect(big[0].flare.streakM).toBeGreaterThan(small?.flare.streakM ?? Infinity);
    // on the music's grid: the kick's shot pomps, then every other one ticks, the offbeat's open, the rest silent
    const k = t.painted.indexOf(big[0]),
      sounds = t.painted.slice(k, k + 8).map(p => p.flare.sound);
    expect(sounds).toEqual(['paint-pomp', null, 'paint-tick', null, 'paint-tick-open', null, 'paint-tick', null]);
    const n = t.painted.length;
    t.seat.firing = false;
    t.run(0.5);
    expect(t.painted.length).toBe(n);
    t.lab.switchMode();
    expect(t.lab.yourMode).toBe(BassBoxMode.MUSIC);
  });

  it('sends its paint shots to what you look at: down to the ground, up onto a wall, and within its tilt', () => {
    const t = parkedBox();
    t.lab.climbOn();
    t.lab.switchMode();
    t.seat.aimYaw = mountHeading(t.car.h, 0);
    // the crosshair on a point 15 m out along your look, this high (m), or on nothing
    const lookAt = (y: number, seen = true) => {
      t.seat.lookingAt = out => {
        const at = mountAt(t.car, BASS_BOX_MOUNT, { x: 0, z: 0 });
        out.x = at.x + Math.sin(t.seat.aimYaw) * 15;
        out.y = y;
        out.z = at.z - Math.cos(t.seat.aimYaw) * 15;
        return seen;
      };
    };
    const tilt = () => {
      const s = t.painted.at(-1)?.shot;
      return s ? Math.atan2(s.vy, Math.hypot(s.vx, s.vz)) : NaN;
    };
    lookAt(0);
    t.seat.firing = true;
    t.run(0.2);
    const down = t.painted.at(-1);
    expect(down?.shot.vy).toBeLessThan(0);
    // it reaches the ground about where you look: 15 m out, from the cones' height
    const flat = Math.hypot(down?.shot.vx ?? 0, down?.shot.vz ?? 0);
    expect(((down?.shot.y ?? 0) / -(down?.shot.vy ?? 1)) * flat).toBeGreaterThan(12);
    lookAt(6); // a wall's upper floor across the street
    t.run(0.2);
    const s = t.painted.at(-1)?.shot;
    expect(tilt()).toBeCloseTo(Math.atan2(6 - (s?.y ?? 0), 15), 1);
    lookAt(40); // straight up past the roofs: as steeply as the box tilts
    t.run(0.2);
    expect(tilt()).toBeCloseTo(0.6, 5);
    lookAt(5, false); // the sky: the line's far end, which still tilts it
    t.run(0.2);
    expect(t.painted.at(-1)?.shot.vy).toBeGreaterThan(0);
  });
});
