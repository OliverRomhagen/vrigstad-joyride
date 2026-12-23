import { describe, expect, it } from 'vitest';
import { EPA_CREW } from '#game/sim/crew-epa-gang';
import {
  ALONG_MAX_M,
  BOARD_S,
  type CrewDef,
  CrewMode,
  clearParkAlongM,
  homeCrew,
  homingIn,
  memberAt,
  membersOut,
  newCrew,
  parkCrewCar,
  parkPoseAt,
  stepCrew,
  strandCrew,
  toSpotM,
} from '#game/sim/crews';
import { inPatrolWay } from '#game/sim/patrol';
import { makeRnd } from '#world/random';

// a 100 m square, driven clockwise as seen from above, parked halfway down its east side
const SQUARE: CrewDef = {
  ...EPA_CREW,
  lap: [
    [0, 0],
    [100, 0],
    [100, 50],
    [100, 100],
    [0, 100],
  ],
  spotLeg: 2,
  cruiseMs: 8,
  hangS: [10, 10],
  laps: 2,
  parkAlongMaxM: undefined, // the default ALONG_MAX_M, not the gang's own
};
const DT = 1 / 60;
const newCar = () => ({ x: 0, z: 0, h: 0, vh: 0, v: 0 });

function setUp() {
  const rnd = makeRnd(1),
    s = newCrew(SQUARE, rnd),
    car = newCar();
  parkCrewCar(s, SQUARE, car);
  return { s, car, rnd };
}

describe('a crew (#704)', () => {
  it('parks at its spot, kept right of the line and facing along it', () => {
    const { s, car } = setUp();
    expect(car.x).toBeCloseTo(98.6); // driving south from (100, 0), the right is west
    expect(car.z).toBeCloseTo(50);
    expect(car.h).toBeCloseTo(Math.PI);
    expect(s.spot).toEqual({ x: car.x, z: car.z, h: car.h });
  });

  it('hangs, boards, cruises its laps, and rolls to a stop at its spot', () => {
    const { s, car, rnd } = setUp();
    let t = 0;
    const until = (mode: CrewMode) => {
      while (s.mode !== mode && t < 300) {
        stepCrew(s, SQUARE, car, false, false, DT, rnd);
        t += DT;
      }
      return t;
    };
    expect(until(CrewMode.BOARD)).toBeCloseTo(10, 1);
    expect(until(CrewMode.CRUISE)).toBeCloseTo(10 + BOARD_S, 1);
    expect(s.lapsLeft).toBe(2);
    const cruiseFrom = t;
    expect(membersOut(s)).toBe(false);
    until(CrewMode.HANG);
    // two laps of 400 m at up to 8 m/s, with the getting up to speed and the rolling in
    expect(t - cruiseFrom).toBeGreaterThan(100);
    expect(t - cruiseFrom).toBeLessThan(130);
    expect(car.v).toBe(0);
    expect(Math.hypot(car.x - 98.6, car.z - 50)).toBeLessThan(0.5);
    expect(s.fromCar).toBe(true);
  });

  it('keeps its line of travel along where it drives, for run-overs, crashes and dodging, which read vh', () => {
    const { s, car, rnd } = setUp();
    let checked = 0;
    for (let t = 0; t < 60; t += DT) {
      const x = car.x,
        z = car.z;
      stepCrew(s, SQUARE, car, false, false, DT, rnd);
      expect(car.vh).toBe(car.h);
      const moved = Math.hypot(car.x - x, car.z - z);
      const nearCorner = SQUARE.lap.some(([cx, cz]) => Math.hypot(car.x - cx, car.z - cz) < 8);
      if (s.mode !== CrewMode.CRUISE || moved < 0.05 || nearCorner) continue;
      // along a leg, the way it moved this step is the way vh points (a corner pulls it onto the next leg's line, #2150)
      const d = Math.atan2(car.x - x, -(car.z - z)) - car.vh;
      expect(Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))).toBeLessThan(0.05);
      checked++;
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('waits for someone on foot in its way as long as they stand there', () => {
    const { s, car, rnd } = setUp();
    for (let t = 0; t < 20; t += DT) stepCrew(s, SQUARE, car, false, false, DT, rnd);
    expect(s.mode).toBe(CrewMode.CRUISE);
    for (let t = 0; t < 20; t += DT) stepCrew(s, SQUARE, car, false, true, DT, rnd);
    expect(car.v).toBe(0); // a car in its way it drives through after a while; a person, never
  });

  it('counts the way left to its spot along the lap', () => {
    const { s } = setUp();
    expect(toSpotM(SQUARE, s.drive)).toBeCloseTo(400); // parked there: a whole lap to come back round
    s.drive.leg = 0;
    s.drive.t = 30;
    expect(toSpotM(SQUARE, s.drive)).toBeCloseTo(120);
  });

  it('stands behind the boot facing it while hanging, and walks to the doors while boarding', () => {
    const { s, car } = setUp(),
      at = { x: 0, z: 0, h: 0 };
    // facing south, the boot is to the north (−z)
    for (let i = 0; i < SQUARE.members.length; i++) {
      memberAt(s, SQUARE, car, i, at);
      expect(at.z).toBeLessThan(car.z - 2.4); // behind the back bumper
      expect(Math.cos(at.h)).toBeLessThan(0); // facing south, towards it
    }
    // at the end of boarding, each is beside the car on the side of the arc they stood on; the middle one on the driver's
    // side, the left of a car facing south, east
    const hangX = [0, 1, 2].map(i => memberAt(s, SQUARE, car, i, at).x);
    s.mode = CrewMode.BOARD;
    s.waitS = 0;
    for (let i = 0; i < 3; i++) {
      memberAt(s, SQUARE, car, i, at);
      expect(Math.abs(at.z - car.z)).toBeLessThan(1);
      const side = Math.abs(hangX[i] - car.x) > 0.3 ? Math.sign(hangX[i] - car.x) : 1;
      expect(Math.sign(at.x - car.x)).toBe(side);
    }
  });

  it('walks each member round the back corner to a door on their own side, never through the car', () => {
    const { s, car } = setUp(),
      at = { x: 0, z: 0, h: 0 },
      spec = { halfL: 2.4, halfW: 0.87 }; // the EPA-traktor's (vehicle-spec.ts)
    s.mode = CrewMode.BOARD;
    for (let i = 0; i < SQUARE.members.length; i++)
      for (let w = BOARD_S; w >= 0; w -= BOARD_S / 50) {
        s.waitS = w;
        memberAt(s, SQUARE, car, i, at);
        // facing south from (98.6, 50): along the car is z, across it x
        const inside = Math.abs(at.z - car.z) < spec.halfL && Math.abs(at.x - car.x) < spec.halfW;
        expect(inside, `member ${i} at ${w.toFixed(2)} s`).toBe(false);
      }
  });

  it('stands at its spot without a car once stranded, and hangs again with a new one', () => {
    const { s, car, rnd } = setUp();
    car.x = 20; // lost out on the lap
    car.z = 100;
    car.h = -Math.PI / 2;
    strandCrew(s, car);
    expect(membersOut(s)).toBe(true);
    expect(s.spot).toEqual({ x: 20, z: 100, h: -Math.PI / 2 }); // they stand where it was lost, not back at their spot
    for (let t = 0; t < 30; t += DT) stepCrew(s, SQUARE, car, false, false, DT, rnd);
    expect(s.mode).toBe(CrewMode.STRANDED);
    const fresh = newCar();
    homeCrew(s, SQUARE, fresh, rnd);
    expect(s.mode).toBe(CrewMode.HANG);
    expect(fresh.x).toBeCloseTo(98.6);
    expect(s.fromCar).toBe(false);
  });

  it('parks behind a car left on its spot, never in it, and still drives its laps next time', () => {
    const { s, car, rnd } = setUp();
    const spot = { ...s.spot },
      onSpot = { x: 1e6, z: 1e6 }; // yours, left on the spot once they are out
    let t = 0,
      laps = 0;
    const step = () => {
      const before = s.lapsLeft;
      stepCrew(s, SQUARE, car, s.mode === CrewMode.CRUISE && inPatrolWay(car, onSpot.x, onSpot.z), false, DT, rnd);
      if (s.lapsLeft < before && s.lapsLeft > 0) laps++;
      t += DT;
    };
    while (s.mode !== CrewMode.CRUISE && t < 300) step();
    while (s.mode === CrewMode.CRUISE && t < 400) {
      step();
      // on its last lap: before, it passes the spot with laps to go, and drives through it after a wait, as a patrol does
      if (onSpot.x > 1e5 && s.lapsLeft === 1 && Math.hypot(car.x - spot.x, car.z - spot.z) > 30)
        Object.assign(onSpot, spot);
      if (onSpot.x > 1e5) continue;
      expect(Math.hypot(car.x - onSpot.x, car.z - onSpot.z)).toBeGreaterThan(4); // never into it
    }
    expect(s.mode).toBe(CrewMode.HANG);
    const short = Math.hypot(car.x - onSpot.x, car.z - onSpot.z);
    expect(short).toBeGreaterThan(4);
    expect(short).toBeLessThan(12); // stopped behind it, as it came in
    expect(s.spot).toEqual({ x: car.x, z: car.z, h: car.h });
    expect(s.drive.blockedS).toBe(0);
    // the car is taken away; the next outing, from short of the spot, drives its two laps all the same
    laps = 0;
    onSpot.x = onSpot.z = 1e6;
    while (s.mode !== CrewMode.CRUISE && t < 600) step();
    expect(s.lapsLeft).toBe(3);
    while (s.mode === CrewMode.CRUISE && t < 900) step();
    expect(laps).toBe(2); // counted as the spot is passed with laps still to go: the short stretch, then one whole lap
    expect(Math.hypot(car.x - 98.6, car.z - 50)).toBeLessThan(0.5); // and home on its spot again
  });

  it('waits for a car that only stops it near its spot, then drives on and parks on the spot', () => {
    const { s, car, rnd } = setUp();
    // a car crossing its way 8 m short of the spot: it stops the crew inside HOME_BLOCKED_M, then goes after half a second
    const crossing = { x: 98.6, z: 50 - 8 },
      inWay = { x: 1e6, z: 1e6 };
    let t = 0,
      stoodS = 0,
      gone = false;
    while (s.mode !== CrewMode.CRUISE && t < 300) {
      stepCrew(s, SQUARE, car, false, false, DT, rnd);
      t += DT;
    }
    while (s.mode === CrewMode.CRUISE && t < 600) {
      if (!gone && inWay.x > 1e5 && s.lapsLeft === 1 && car.z > 90) Object.assign(inWay, crossing);
      const blocked = inPatrolWay(car, inWay.x, inWay.z);
      if (blocked && homingIn(s, SQUARE) && s.drive.v < 0.1) stoodS += DT;
      if (stoodS >= 0.5 && !gone) {
        inWay.x = inWay.z = 1e6;
        gone = true;
      }
      stepCrew(s, SQUARE, car, blocked, false, DT, rnd);
      t += DT;
    }
    expect(gone).toBe(true); // it did stop for the car near the spot
    expect(s.mode).toBe(CrewMode.HANG);
    expect(Math.hypot(car.x - 98.6, car.z - 50)).toBeLessThan(0.5); // home on its spot, not where it stopped
  });

  it('drives through a car standing short of its spot, and parks on the spot, not in it', () => {
    const { s, car, rnd } = setUp();
    // a car 18 m short of the spot: the crew stops just outside HOME_BLOCKED_M, waits, and drives through and past it
    const blocker = { x: 98.6, z: 50 - 18 },
      inWay = { x: 1e6, z: 1e6 };
    let t = 0;
    const step = () => {
      stepCrew(s, SQUARE, car, s.mode === CrewMode.CRUISE && inPatrolWay(car, inWay.x, inWay.z), false, DT, rnd);
      t += DT;
    };
    while (s.mode !== CrewMode.CRUISE && t < 300) step();
    while (s.mode === CrewMode.CRUISE && t < 600) {
      if (inWay.x > 1e5 && s.lapsLeft === 1 && car.z > 90) Object.assign(inWay, blocker);
      step();
    }
    expect(s.mode).toBe(CrewMode.HANG);
    expect(Math.hypot(car.x - blocker.x, car.z - blocker.z)).toBeGreaterThan(4);
    expect(Math.hypot(car.x - 98.6, car.z - 50)).toBeLessThan(0.5); // home on its spot
  });

  it('parks with no wait or drive-through left over for the next outing', () => {
    const { s, car, rnd } = setUp();
    for (let t = 0; t < 300 && s.mode !== CrewMode.CRUISE; t += DT) stepCrew(s, SQUARE, car, false, false, DT, rnd);
    for (let t = 0; t < 300 && s.mode === CrewMode.CRUISE; t += DT) {
      s.drive.ghostS = 9; // driving through something the whole way, right up to the spot
      stepCrew(s, SQUARE, car, true, false, DT, rnd);
    }
    expect(s.mode).toBe(CrewMode.HANG);
    expect(s.drive.ghostS).toBe(0);
    expect(s.drive.blockedS).toBe(0);
  });

  it("finds a clear place along the lap, into the next leg when the spot's own is taken, where parkCrewCar puts it", () => {
    const { s, car } = setUp();
    // the spot's leg runs south down x = 100 for 50 m; past (95, ·) is the next, west along z = 100
    const along = clearParkAlongM(SQUARE, 7, x => x < 95);
    expect(along).toBe(57);
    parkCrewCar(s, SQUARE, car, along);
    expect(car.x).toBeCloseTo(93);
    expect(car.z).toBeCloseTo(98.6); // kept right of the line, as parked
    expect(parkPoseAt(SQUARE, along, { x: 0, z: 0, h: 0 })).toEqual(s.spot);
    expect(clearParkAlongM(SQUARE, 7, () => false)).toBe(-1); // nowhere within ALONG_MAX_M
    expect(clearParkAlongM(SQUARE, 7, (x, z) => z > 99 && x < 100 - ALONG_MAX_M)).toBe(-1);
    expect(clearParkAlongM({ ...SQUARE, parkAlongMaxM: 40 }, 7, x => x < 95)).toBe(-1); // its own limit, short of the next leg
  });
});
