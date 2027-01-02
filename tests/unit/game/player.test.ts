import { describe, expect, it } from 'vitest';
import { CarMode } from '#game/cars';
import {
  type CarHold,
  type CarToStandOn,
  carInReach,
  carry,
  carTopAt,
  holdCar,
  hop,
  type PlayerState,
  type RoofsToStandOn,
  roofFloor,
  standAt,
  standOn,
  stepOut,
  swimmingNow,
  tooFastToGetOut,
  tooFastToTake,
  WALL_R_M,
  wadingFeetY,
  walk,
} from '#game/player';
import { vehicleDefinition } from '#game/render/vehicle-registry';
import { ROOF_BOX_HEIGHT_M, ROOF_PARTS } from '#game/sim/parts/roof';
import { SUSPENSION_OPTIONS } from '#game/sim/parts/suspension';
import { specFor } from '#game/sim/vehicle-spec';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind, type WorldBounds } from '#world/data';
import { type Deck, Decks } from '#world/decks';
import { Heightfield } from '#world/heightfield';
import { landmarkPoint } from '#world/landmarks';
import { Roofs } from '#world/roofs';
import { BATHING_JETTY, DIVING_JETTY } from '#world/slattsjon';
import { makeWorld, square } from '../world/fixture';

const you = (x = 0, z = 0): PlayerState => ({ x, z, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0 });
const car = (x: number, z: number, mode: CarMode = CarMode.PARKED, h = 0, v = 0) => ({ x, z, h, v, mode });
const onFoot = { run: false, wet: false, still: false };
// walks `secs` in 10 ms frames
const WORLD: WorldBounds = [-1100, -1100, 1500, 1100];
function walkFor(
  p: PlayerState,
  secs: number,
  mx: number,
  my: number,
  yaw: number,
  o: Parameters<typeof walk>[5] = onFoot,
  bounds = WORLD,
) {
  for (let t = 0; t < secs - 1e-9; t += 0.01) walk(p, 0.01, mx, my, yaw, o, bounds);
}

describe('player', () => {
  it('reaches the closest car within 4.4 m, never a police car', () => {
    const near = car(3, 0),
      cars = [car(0, 1, CarMode.POLICE), car(4, 0), near, car(0, 5)];
    expect(carInReach(you(), cars)).toBe(near);
    expect(carInReach(you(), [car(4.4, 0), car(0, 1, CarMode.POLICE)])).toBeNull(); // just out of reach
  });

  it('never reaches a car another player drives', () => {
    const near = car(3, 0);
    expect(carInReach(you(), [car(0, 1, CarMode.REMOTE), near])).toBe(near);
    expect(carInReach(you(), [car(0, 1, CarMode.REMOTE)])).toBeNull();
  });

  it('reaches the closest of the cars that pass `only`, when given', () => {
    const near = car(0.9, 0),
      far = car(-2, 0),
      notNear = (c: object) => c !== near;
    expect(carInReach(you(), [near, car(0, -3), far], notNear)).toBe(far);
    expect(carInReach(you(), [near], notNear)).toBeNull();
    expect(carInReach(you(), [near, car(-4.5, 0)], notNear)).toBeNull(); // the one that passes is out of reach
  });

  it('gets out at up to 3 m/s, either way', () => {
    expect(tooFastToGetOut({ v: 3 })).toBe(false);
    expect(tooFastToGetOut({ v: 3.1 })).toBe(true);
    expect(tooFastToGetOut({ v: -3.1 })).toBe(true);
  });

  it("can't take a car traffic or a crew drives faster than that, but can take any other", () => {
    expect(tooFastToTake({ mode: CarMode.AI, v: 3.1 })).toBe(true);
    expect(tooFastToTake({ mode: CarMode.CREW, v: 3.1 })).toBe(true);
    expect(tooFastToTake({ mode: CarMode.CREW, v: 3 })).toBe(false);
    expect(tooFastToTake({ mode: CarMode.IDLE, v: 5 })).toBe(false); // a car you left rolling
  });

  const open = () => false,
    dry = () => false;
  // a thin wall along x = at, that pushes you back to the side of it you are on
  const wall = (at: number) => (o: { x: number }, r: number) => {
    if (Math.abs(o.x - at) >= r) return false;
    o.x = o.x < at ? at - r : at + r;
    return true;
  };

  it('steps out 2 m to the car’s left, facing its way', () => {
    const p = you();
    stepOut(p, car(10, 10, CarMode.PLAYER, 0), open, dry); // facing north: left is west
    expect(p.x).toBeCloseTo(8);
    expect(p.z).toBeCloseTo(10);
    expect(p.h).toBe(0);
    stepOut(p, car(10, 10, CarMode.PLAYER, Math.PI / 2), open, dry); // facing east: left is north
    expect(p.x).toBeCloseTo(10);
    expect(p.z).toBeCloseTo(8);
    expect(p.h).toBeCloseTo(Math.PI / 2);
  });

  it('steps out on the right when a wall is close on the left, and never through it', () => {
    const p = you();
    for (const at of [8.2, 8.5, 9]) {
      stepOut(p, car(10, 10, CarMode.PLAYER, 0), wall(at), dry);
      expect(p.x).toBeCloseTo(12);
    }
  });

  it('stays between two walls, on the side with the more room', () => {
    const p = you(),
      left = wall(8.5),
      right = wall(11);
    stepOut(
      p,
      car(10, 10, CarMode.PLAYER, 0),
      (o, r) => {
        left(o, r);
        right(o, r);
      },
      dry,
    );
    expect(p.x).toBeCloseTo(9);
  });

  it('keeps to the left between two walls that leave the same room', () => {
    const p = you(),
      left = wall(8.5),
      right = wall(11.51);
    stepOut(
      p,
      car(10, 10, CarMode.PLAYER, 0),
      (o, r) => {
        left(o, r);
        right(o, r);
      },
      dry,
    );
    expect(p.x).toBeCloseTo(9);
  });

  it('steps out on the right when the left is water, and on the left when both are', () => {
    const p = you();
    stepOut(p, car(10, 10, CarMode.PLAYER, 0), open, x => x < 9); // a lake west of x = 9
    expect(p.x).toBeCloseTo(12);
    stepOut(p, car(10, 10, CarMode.PLAYER, 0), open, () => true);
    expect(p.x).toBeCloseTo(8);
  });

  it('takes a short step out on dry ground over a long one into water', () => {
    const p = you();
    stepOut(p, car(10, 10, CarMode.PLAYER, 0), wall(8.9), x => x > 11); // a wall close on the left, a lake on the right
    expect(p.x).toBeCloseTo(8.9 + 0.5);
  });

  it('stays in the water on the left rather than squeeze out against a wall close on the right', () => {
    const p = you();
    stepOut(p, car(10, 10, CarMode.PLAYER, 0), wall(10.6), x => x < 9);
    expect(p.x).toBeCloseTo(8);
  });

  describe('by Slättsjön’s jetties', () => {
    const decks = new Decks([BATHING_JETTY, DIVING_JETTY], () => 0);
    const inWater = (x: number, z: number) => !decks.onDeck(x, z);
    const jetties = {
      onDeck: (x: number, z: number) => decks.onDeck(x, z),
      offDeck: (o: { x: number; z: number }, x0: number, z0: number, above: number) =>
        decks.keepOff(o, x0, z0, (decks.deckAt(x0, z0) ?? -1.2) + above),
    };
    // a car at (u, v) in the jetty's frame, facing out along it or back towards the shore
    const carAt = (jetty: Deck, u: number, v: number, out: boolean) => {
      const at = landmarkPoint(jetty, u, v),
        on = landmarkPoint(jetty, u, v + (out ? 1 : -1));
      const h = Math.atan2(on.x - at.x, at.z - on.z);
      return { ...car(at.x, at.z, CarMode.PLAYER, h), T: { lengthM: 4.8, widthM: 1.7 } };
    };

    it('steps out along the deck from a car on either stem, clear of its body', () => {
      for (const [jetty, u, v] of [
        [BATHING_JETTY, 0.175, 6],
        [DIVING_JETTY, 0, 25],
      ] as const)
        for (const out of [true, false]) {
          const p = you(),
            c = carAt(jetty, u, v, out);
          stepOut(p, c, open, inWater, jetties);
          expect(decks.onDeck(p.x, p.z)).toBe(true);
          expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeCloseTo(2.8);
        }
    });

    it('never steps up onto the planks from a car in the lake beside them', () => {
      for (const out of [true, false]) {
        const p = you();
        stepOut(p, carAt(DIVING_JETTY, -2.1, 25, out), open, inWater, jetties);
        expect(decks.onDeck(p.x, p.z)).toBe(false);
      }
    });
  });

  it('walks at 4.6 m/s the way the camera faces, runs at 8, wades at 1.6 and sprints through water at 2.8', () => {
    const p = you();
    walkFor(p, 1, 0, 1, 0); // forward with the camera facing north: z goes down
    expect(p.x).toBeCloseTo(0);
    expect(p.z).toBeCloseTo(-4.6);
    expect(p.speed).toBeCloseTo(4.6);
    const r = you();
    walkFor(r, 1, 1, 0, 0, { ...onFoot, run: true }); // right, running: east
    expect(r.x).toBeCloseTo(8);
    expect(r.h).toBeCloseTo(Math.PI / 2);
    const w = you();
    walkFor(w, 1, 0, 1, 0, { ...onFoot, wet: true });
    expect(w.z).toBeCloseTo(-1.6);
    const sprint = you();
    walkFor(sprint, 1, 0, 1, 0, { ...onFoot, wet: true, run: true }); // water slows a sprint too
    expect(sprint.z).toBeCloseTo(-2.8);
  });

  it('swims at 1.5 m/s in deep water, 2.4 sprinting, whatever a character’s pace (#92, #2831)', () => {
    const s = you();
    walkFor(s, 1, 0, 1, 0, { ...onFoot, wet: true, swimming: true, pace: 3 });
    expect(s.z).toBeCloseTo(-1.5);
    expect(s.speed).toBeCloseTo(1.5);
    const sprint = you();
    walkFor(sprint, 1, 0, 1, 0, { ...onFoot, wet: true, swimming: true, run: true, pace: 3 });
    expect(sprint.z).toBeCloseTo(-2.4);
  });

  it('turns a third as fast swimming as walking, and strokes once every 2 m', () => {
    const w = you(),
      s = you();
    walk(w, 1 / 60, 1, 0, 0, onFoot, WORLD); // east, a quarter turn from facing north
    walk(s, 1 / 60, 1, 0, 0, { ...onFoot, wet: true, swimming: true }, WORLD);
    expect(s.h / w.h).toBeCloseTo(4 / 12);
    const p = you();
    walkFor(p, 4 / 3, 0, 1, 0, { ...onFoot, wet: true, swimming: true }); // 2 m
    expect(p.phase).toBeCloseTo(2 * Math.PI, 1);
    walkFor(p, 0.3, 0, 0, 0, { ...onFoot, wet: true, swimming: true });
    expect(p.phase).toBeLessThan(0.1); // still, it settles as standing does
  });

  it('creeps at under half a walk crouched, running or not', () => {
    const c = you();
    walkFor(c, 1, 0, 1, 0, { ...onFoot, crouched: true, run: true });
    expect(c.z).toBeCloseTo(-4.6 * 0.45);
  });

  it('stands still below the dead zone, while held still, and at the map’s edge', () => {
    const p = you();
    walkFor(p, 1, 0.05, 0.05, 0);
    expect(p).toMatchObject({ x: 0, z: 0, speed: 0 });
    walkFor(p, 1, 0, 1, 0, { ...onFoot, still: true });
    expect(p).toMatchObject({ x: 0, z: 0, speed: 0 });
    const e = you(0, -95);
    walkFor(e, 2, 0, 1, 0, onFoot, [-100, -100, 100, 100]);
    expect(e.z).toBe(-98);
  });

  it('keeps you inside a world that is wider to the east than the west', () => {
    const east = you(1495, 0);
    walkFor(east, 2, 1, 0, 0); // facing north, so right is east
    expect(east.x).toBe(1498);
    const west = you(-1095, 0);
    walkFor(west, 2, -1, 0, 0);
    expect(west.x).toBe(-1098);
  });

  it('hops about 0.85 m and lands after 0.65 s, the same at any frame rate', () => {
    for (const dt of [1 / 30, 1 / 144]) {
      const p = you();
      let top = 0,
        t = 0;
      hop(p, dt, true);
      t += dt;
      top = p.y;
      while (p.y > 0) {
        hop(p, dt, true);
        t += dt;
        top = Math.max(top, p.y);
      } // holding jump in the air doesn't jump again
      expect(top).toBeCloseTo(5.2 ** 2 / (2 * 16), 1);
      expect(t).toBeCloseTo((2 * 5.2) / 16, 1);
    }
  });

  it('records the speed you land at, exactly, whatever the frame rate: a hop comes down as fast as it went up', () => {
    for (const dt of [1 / 30, 1 / 144, 1 / 15]) {
      const p = you();
      hop(p, dt, true);
      while (p.y > 0) hop(p, dt, false);
      expect(p.landedMs).toBeCloseTo(-5.2, 6);
    }
  });

  it('stands you on the ground, out of a jump', () => {
    const p = you();
    hop(p, 0.1, true);
    while (p.y > 0) hop(p, 0.1, false);
    hop(p, 0.1, true);
    standAt(p, 5, 6);
    expect(p).toMatchObject({ x: 5, z: 6, y: 0, vy: 0, landedMs: 0 });
  });
});

// A parked Volvo at the origin, nose north (towards -z): its right side is +x, its roof runs from 1.95 m behind its middle to
// 0.35 m ahead of it (z from 1.95 to -0.35), at 1.54 m; its bonnet and load deck are at 0.98 m.
const volvo = (): CarToStandOn => ({ x: 0, z: 0, h: 0, T: specFor('volvo') });
const DT = 1 / 60;
// a Volvo whose model's roof is measured (render/vehicle-registry.ts kit): flat at 1.5 m
const KIT_MODEL = { kit: { roof: { y: 1.5, zFront: 0.2, zBack: 1.4, halfWidth: 0.7 } } };
// one frame on foot, as loop.ts runs it: you move, find what you stand on, then hop; `step` is how far you move this frame
function frame(
  p: PlayerState,
  cars: CarToStandOn[],
  jump: boolean,
  step = { x: 0, z: 0 },
  left: CarToStandOn | null = null,
  stood: CarToStandOn | null = null,
) {
  p.x += step.x;
  p.z += step.z;
  const on = standOn(p, cars, DT, left, stood);
  hop(p, DT, jump);
  return on;
}

describe('standing on cars (#451)', () => {
  it("knows a car's top: the roof over its cabin, the bonnet and load deck at its ends", () => {
    const c = volvo();
    expect(carTopAt(c, 0, 1)).toBe(1.54); // under the roof
    expect(carTopAt(c, 0, -1.5)).toBe(0.98); // the bonnet, ahead of the windscreen
    expect(carTopAt(c, 0, 2.2)).toBe(0.98); // the load deck behind the roof
  });

  // its flat roof runs from 0.2 m to 1.4 m behind the middle, so its box is 0.96 m long about 0.8 m back, and 1 m wide
  const boxed = (parts: CarToStandOn['parts'] = { roof: ROOF_PARTS.BOX }): CarToStandOn => ({
    ...volvo(),
    parts,
    T: specFor('volvo', KIT_MODEL),
  });

  it('puts you higher only over a roof box, and not with the other roof parts (#456, #1966)', () => {
    const c = boxed();
    expect(carTopAt(c, 0, 0.8)).toBeCloseTo(1.5 + ROOF_BOX_HEIGHT_M);
    expect(carTopAt(c, 0.45, 1.2)).toBeCloseTo(1.5 + ROOF_BOX_HEIGHT_M); // a corner of it
    expect(carTopAt(c, 0.55, 0.8)).toBe(1.5); // the roof beside it
    expect(carTopAt(c, 0, 0.2)).toBe(1.5); // and ahead of it
    expect(carTopAt(boxed({ roof: ROOF_PARTS.LIGHT_BAR }), 0, 0.8)).toBe(1.5);
    expect(carTopAt(c, 0, 2.2)).toBe(0.98); // the boot has no box
    const east = { ...c, h: Math.PI / 2 }; // turned to face east, its box lies to the west
    expect(carTopAt(east, -0.8, 0)).toBeCloseTo(1.5 + ROOF_BOX_HEIGHT_M);
    expect(carTopAt(east, -0.8, 0.55)).toBe(1.5);
  });

  it('lets you step up onto a roof box from the roof beside it, and down again (#1966)', () => {
    const c = boxed(),
      p = you(0.62, 0.8);
    p.y = p.floor = 1.5;
    let on: CarToStandOn | null = c;
    for (let i = 0; i < 10; i++) on = frame(p, [c], false, { x: i < 5 ? -0.05 : 0, z: 0 }, null, on);
    expect(on).toBe(c);
    expect(p.x).toBeCloseTo(0.37);
    expect(p.y).toBeCloseTo(1.5 + ROOF_BOX_HEIGHT_M);
    for (let i = 0; i < 20; i++) on = frame(p, [c], false, { x: i < 5 ? 0.05 : 0, z: 0 }, null, on);
    expect(on).toBe(c);
    expect(p.y).toBe(1.5);
  });

  it('puts you 9 cm lower on a lowered car, its bonnet and its windscreen too (#1860)', () => {
    const stock = boxed({}),
      low = boxed({ suspension: SUSPENSION_OPTIONS.LOWERED });
    expect(carTopAt(stock, 0, 1) - carTopAt(low, 0, 1)).toBeCloseTo(0.09);
    expect(carTopAt(stock, 0, -1.5) - carTopAt(low, 0, -1.5)).toBeCloseTo(0.09);
    const p = you(0, -0.6); // on its bonnet, walking back into the windscreen
    p.y = p.floor = carTopAt(low, 0, -0.6);
    let on: CarToStandOn | null = low;
    for (let i = 0; i < 20; i++) on = frame(p, [low], false, { x: 0, z: 0.05 }, null, on);
    expect(on).toBe(low);
    expect(p.y).toBeCloseTo(0.89);
    expect(p.z).toBeLessThan(-0.35);
  });

  it("puts you on the Duett EPA's roof as high as it is drawn, reached from its bed and not from the ground (#1966)", () => {
    const c: CarToStandOn = { ...volvo(), T: specFor('epa', vehicleDefinition('duett-epa')) },
      jumpAt = (z: number, y: number) => {
        const p = you(0.5, z);
        p.y = p.floor = y;
        let on: CarToStandOn | null = y ? c : null;
        for (let i = 0; i < 60; i++) on = frame(p, [c], i === 0, { x: 0, z: i < 30 && y ? -0.03 : 0 }, null, on);
        return p.floor;
      };
    expect(carTopAt(c, 0, 0.4)).toBe(1.75);
    expect(jumpAt(1.1, carTopAt(c, 0, 1.1))).toBe(1.75);
    const beside = you(0.8 + 0.35, 0.4);
    for (let i = 0; i < 60; i++) frame(beside, [c], i === 0);
    expect(beside.floor).toBe(0);
  });

  it('pulls you up onto the roof when you jump at the side of a car', () => {
    const c = volvo(),
      p = you(0.87 + 0.35, 1); // beside the right side, touching it (body radius 0.87, a person 0.4)
    let on = frame(p, [c], true);
    for (let i = 0; i < 60; i++) on = frame(p, [c], false);
    expect(on).toBe(c);
    expect(p.floor).toBe(1.54);
    expect(p.y).toBe(1.54);
    expect(Math.abs(p.x)).toBeLessThan(0.87); // in over the car, not floating beside it
  });

  it('pulls you in over its side a little at a time, not in one jump', () => {
    const c = volvo(),
      p = you(0.87 + 0.35, 1);
    let most = 0;
    for (let i = 0; i < 60; i++) {
      const x = p.x,
        z = p.z;
      frame(p, [c], i === 0);
      most = Math.max(most, Math.hypot(p.x - x, p.z - z));
    }
    expect(p.floor).toBe(1.54);
    expect(most).toBeLessThan(0.15); // a walking frame is 0.077 m; it was 0.65 m at once
  });

  it("doesn't climb straight back onto the car you stepped off", () => {
    const c = volvo(),
      p = you(0.87 + 0.3, 1); // just off its side, still touching it, a little under its roof
    p.y = 1.5;
    for (let i = 0; i < 60; i++) frame(p, [c], false, { x: 0, z: 0 }, c);
    expect(p.y).toBe(0); // fell to the ground
    const again = you(0.87 + 0.35, 1);
    frame(again, [c], true); // a fresh jump at it, having landed, climbs it again
    for (let i = 0; i < 60; i++) frame(again, [c], false);
    expect(again.floor).toBe(1.54);
  });

  it("falls past a car's top without pulling you up onto it when you may not climb, as in a slam", () => {
    const c = volvo(),
      p = you(0.87 + 0.3, 1); // touching its side, a little under its roof, on the way down
    p.y = 1.5;
    for (let i = 0; i < 60; i++) {
      standOn(p, [c], DT, null, null, false);
      hop(p, DT, false);
    }
    expect(p.y).toBe(0); // fell to the ground
    expect(p.floor).toBe(0);
  });

  it('climbs from standing against its side, where the push out of cars leaves you, with a jump alone', () => {
    const c = volvo(),
      p = you(0.87 + 0.4, 1); // exactly at its side: the body's radius and a person's
    frame(p, [c], true);
    for (let i = 0; i < 60; i++) frame(p, [c], false);
    expect(p.floor).toBe(1.54);
  });

  it("doesn't climb a car you only walk into", () => {
    const c = volvo(),
      p = you(0.87 + 0.35, 1);
    for (let i = 0; i < 30; i++) expect(frame(p, [c], false)).toBeNull();
    expect(p.y).toBe(0);
    expect(p.floor).toBe(0);
  });

  it("can't reach a roof higher than the jump and the pull-up together", () => {
    const tractor: CarToStandOn = { x: 0, z: 0, h: 0, T: specFor('traktor') },
      p = you(0.95 + 0.35, 0.7); // beside the cab, whose roof is 2.72 m up
    frame(p, [tractor], true);
    for (let i = 0; i < 60; i++) frame(p, [tractor], false);
    expect(p.floor).toBe(0);
    expect(p.y).toBe(0);
  });

  it('keeps you on the roof, lets you jump on it, and drops you when you walk off its edge', () => {
    const c = volvo(),
      p = you(0, 1);
    p.y = p.floor = 1.54;
    expect(frame(p, [c], false)).toBe(c);
    expect(p.y).toBe(1.54);
    frame(p, [c], true); // a hop on the roof
    expect(p.y).toBeGreaterThan(1.54);
    for (let i = 0; i < 60; i++) frame(p, [c], false);
    expect(p.y).toBe(1.54); // back on the roof
    frame(p, [c], false, { x: 1.4, z: 0 }); // off its right side, clear of it, as loop.ts's push out of cars leaves you
    expect(p.floor).toBe(0);
    for (let i = 0; i < 60; i++) frame(p, [c], false);
    expect(p.y).toBe(0);
  });

  it('steps down from the roof onto the bonnet', () => {
    const c = volvo(),
      p = you(0, 0);
    p.y = p.floor = 1.54;
    frame(p, [c], false, { x: 0, z: -1 }); // ahead of the windscreen
    for (let i = 0; i < 60; i++) frame(p, [c], false);
    expect(p.y).toBe(0.98);
  });

  it('stops you at the windscreen when you walk from the bonnet into the roof', () => {
    const c = volvo(),
      p = you(0, -1.2);
    p.y = p.floor = 0.98;
    frame(p, [c], false, { x: 0, z: 1 }, null, c); // into the cabin, under the roof
    expect(p.z).toBeCloseTo(-0.36, 2); // back at the windscreen
    expect(p.y).toBe(0.98);
  });

  it("doesn't slide you along a car beside the one you stand on when you walk into its cab", () => {
    const c = volvo(),
      next = { ...volvo(), x: 2, z: -1.5 }, // parked alongside, 2 m east and 1.5 m ahead: its cab is level with c's bonnet
      p = you(0.6, -1.2); // on c's bonnet
    p.y = p.floor = 0.98;
    frame(p, [c, next], false, { x: 0.6, z: 0 }, null, c); // sideways into next's cab, under its roof
    expect(p.z).toBe(-1.2); // not moved along next to its windscreen
  });

  it('takes the roof height from the model a car wears, and keeps its roof in place on a longer one', () => {
    const impala = specFor('volvo', { length: 5.49, width: 2.03, height: 1.39 });
    expect(impala.roofM).toBe(1.39);
    expect(impala.deckM).toBe(0.98);
    expect(impala.roofRearM).toBeCloseTo((-1.95 * 5.49) / 4.8, 6);
  });

  it("takes a model's own roof span over its type's, so an estate on a hatchback's type stands on its whole roof", () => {
    const xc70 = specFor('saab', { length: 4.74, height: 1.56, roofRear: -2.2, roofFront: 0.2 });
    expect([xc70.roofRearM, xc70.roofFrontM]).toEqual([-2.2, 0.2]);
    expect(specFor('saab').roofRearM).toBe(-0.75); // the type keeps its own
  });
});

describe('carry', () => {
  const held = (c: CarToStandOn) => {
    const hold: CarHold<CarToStandOn> = { car: null, x: 0, z: 0, h: 0 };
    holdCar(hold, c);
    return hold;
  };

  it('moves you with the car you were on, and round as it turned', () => {
    const c = volvo(),
      hold = held(c),
      p = you(1, 0); // 1 m east of its middle
    c.z = -1; // it drove 1 m north
    c.h = Math.PI / 2; // and turned a quarter
    carry(p, hold);
    expect(p.x).toBeCloseTo(0, 6);
    expect(p.z).toBeCloseTo(0, 6); // a quarter turn round its new middle puts you 1 m south of it
    expect(p.h).toBeCloseTo(Math.PI / 2, 6);
  });

  it('leaves you be when you were on no car, or something put you far from it since (a respawn, the console)', () => {
    const c = volvo(),
      hold = held(c),
      far = you(500, 0);
    c.x = 3;
    carry(far, hold);
    expect([far.x, far.z]).toEqual([500, 0]);
    holdCar(hold, null);
    const p = you(1, 0);
    carry(p, hold);
    expect([p.x, p.z]).toEqual([1, 0]);
  });
});

describe('standing on roofs (#1526)', () => {
  // a flat-roofed house 5 m high over x and z 0..10, on flat ground at 0 m, so a roof's height above the ground is its height
  const world = makeWorld({ b: [{ p: square(0, 0, 10), h: 5, k: BuildingKind.OTHER }] }),
    roofs = new Roofs(world, new Heightfield(world), new BuildingIndex(world)),
    onFoot: RoofsToStandOn = {
      aboveGround: (x, z) => roofs.topAt(x, z),
      edgeNear: (x, z, reach, out) => roofs.edgeNear(x, z, reach, out),
    },
    DT = 1 / 60;
  const at = (x: number, y: number, vy = 0): PlayerState => ({ ...you(x, 5), y, vy, floor: y });

  it('stands you on the roof you are on, and lets you walk off its edge', () => {
    expect(roofFloor(at(5, 5), onFoot, DT, true, true)).toBe(5);
    expect(roofFloor(at(10.6, 5), onFoot, DT, true, true)).toBe(0); // stepped off: you fall
  });

  it('walks you up and down a roof a little above or below your feet', () => {
    const p = at(5, 4.8);
    expect(roofFloor(p, onFoot, DT, true, true)).toBe(5);
    expect(p.y).toBe(5);
  });

  it('lands you on the roof as you come down onto it', () => {
    const p = { ...at(5, 5.02, -3), floor: 0 };
    expect(roofFloor(p, onFoot, DT, false, true)).toBe(5);
  });

  it('pulls you up by the edge when your feet are in reach of it, and in over it as they get there', () => {
    const hanging = at(10.5, 4.5, 1);
    expect(roofFloor(hanging, onFoot, DT, false, true)).toBe(5);
    expect(hanging.x).toBe(10.5); // on the wall while hop() pulls you up
    const up = at(10.5, 4.95);
    up.floor = 5;
    expect(roofFloor(up, onFoot, DT, false, true)).toBe(5);
    expect(up.x).toBeCloseTo(9.6); // in over the edge
    hop(up, DT, false);
    expect(up.y).toBe(5);
    expect(roofFloor(up, onFoot, DT, true, true)).toBe(5); // and standing on it
  });

  it('pulls you up by no edge out of reach, nor the one you just stepped off', () => {
    expect(roofFloor(at(10.5, 4, 1), onFoot, DT, false, true)).toBe(0); // a metre below it
    expect(roofFloor(at(10.5, 4.5, -1), onFoot, DT, false, false)).toBe(0); // just off it
    expect(roofFloor(at(10.5, 0), onFoot, DT, true, true)).toBe(0); // standing on the ground beside it
  });
});

describe('from a high roof onto a lower one beside it (#1526)', () => {
  // two flat-roofed houses sharing the wall at x = 10 on flat ground at 0 m: 5 m high over x 0..10, 3 m over x 10..20
  const world = makeWorld({
      b: [
        { p: square(0, 0, 10), h: 5, k: BuildingKind.OTHER },
        { p: square(10, 0, 10), h: 3, k: BuildingKind.OTHER },
      ],
    }),
    roofs = new Roofs(world, new Heightfield(world), new BuildingIndex(world)),
    onFoot: RoofsToStandOn = {
      aboveGround: (x, z) => roofs.topAt(x, z),
      edgeNear: (x, z, reach, out) => roofs.edgeNear(x, z, reach, out),
    },
    DT = 1 / 60;

  it('drops you onto it as a fall, with a landing, not in one step', () => {
    const p: PlayerState = { ...you(10.2, 5), y: 5, vy: 0, floor: 5 }; // just walked over the shared wall
    p.floor = roofFloor(p, onFoot, DT, true, false);
    expect(p.floor).toBe(3);
    expect(p.y).toBe(5); // still up in the air
    let steps = 0;
    for (; steps < 120 && p.y > p.floor; steps++) {
      hop(p, DT, false);
      if (p.y > p.floor) p.floor = roofFloor(p, onFoot, DT, false, false);
    }
    expect(steps).toBeGreaterThan(5);
    expect(p.y).toBe(3);
    expect(p.landedMs).toBeLessThan(0); // a landing, for its thump
  });

  it('still walks you down a step of the pitch within reach', () => {
    const p: PlayerState = { ...you(10.2, 5), y: 3.2, vy: 0, floor: 3.2 };
    expect(roofFloor(p, onFoot, DT, true, false)).toBe(3);
    expect(p.y).toBe(3);
  });
});

describe('by a sharp corner of a roof (#1526)', () => {
  // a flat-roofed house 5 m high on flat ground at 0 m, a triangle with a 30° corner at (20, 0): by its south wall
  // z = 0, it is only 0.29 m deep at x = 19.5
  const world = makeWorld({ b: [{ p: [0, 0, 20, 0, 0, 20 * Math.tan(Math.PI / 6)], h: 5, k: BuildingKind.OTHER }] }),
    roofs = new Roofs(world, new Heightfield(world), new BuildingIndex(world)),
    onFoot: RoofsToStandOn = {
      aboveGround: (x, z) => roofs.topAt(x, z),
      edgeNear: (x, z, reach, out) => roofs.edgeNear(x, z, reach, out),
    };

  it('pulls you up only as far in as the roof reaches, so you land on it', () => {
    const p: PlayerState = { ...you(19.5, -0.5), y: 4.95, vy: 0, floor: 5 };
    expect(roofFloor(p, onFoot, 1 / 60, false, true)).toBe(5);
    expect(p.z).toBeGreaterThan(0); // in over the edge
    expect(roofs.topAt(p.x, p.z)).toBe(5); // and over the roof, not past it
  });
});

describe('on a gabled roof (#1526)', () => {
  // a house 5 m to the eaves over x and z 0..10, on flat ground at 0 m, its ridge along x at z = 5 rising to 8.5 m
  const world = makeWorld({ b: [{ p: square(0, 0, 10), h: 5, k: BuildingKind.OTHER, g: [0, 5, 10, 5, 5] }] }),
    index = new BuildingIndex(world),
    roofs = new Roofs(world, new Heightfield(world), index),
    onFoot: RoofsToStandOn = {
      aboveGround: (x, z) => roofs.topAt(x, z),
      edgeNear: (x, z, reach, out) => roofs.edgeNear(x, z, reach, out),
    },
    DT = 1 / 60;
  // one step on foot in loop.ts's order: walk, the walls, the floor, the hop; my is forward, facing south (+z) at yaw π
  const step = (p: PlayerState, my: number, run = false, jump = false) => {
    const standing = p.y === p.floor && p.vy <= 0;
    walk(p, DT, 0, my, Math.PI, { ...onFoot0, run }, WORLD);
    index.collide(p, WALL_R_M, roofs.under(p.y)); // the ground is at 0, so your feet are at p.y
    p.floor = Math.max(0, roofFloor(p, onFoot, DT, standing, true));
    hop(p, DT, jump);
  };
  const onFoot0 = { run: false, wet: false, still: false };

  it('walks and runs you up the pitch to the ridge, on the roof all the way', () => {
    for (const run of [false, true]) {
      const p: PlayerState = { ...you(5, 9.5), y: 5.35, floor: 5.35 };
      for (let i = 0; i < 60 && p.z > 5.2; i++) {
        step(p, -1, run); // north, up towards the ridge
        expect(p.y).toBeCloseTo(roofs.topAt(p.x, p.z), 5);
      }
      expect(p.z).toBeLessThan(5.3);
    }
  });

  it('puts you on a pitch that rises into you in the air, keeping a rise and landing a fall', () => {
    const top = roofs.topAt(5, 8), // on the pitch, between the ridge and the eaves
      rising: PlayerState = { ...you(5, 8), y: top - 0.05, vy: 3, floor: 0, landedMs: 0 },
      falling: PlayerState = { ...you(5, 8), y: top - 0.05, vy: -2, floor: 0, landedMs: 0 };
    expect(roofFloor(rising, onFoot, DT, false, true)).toBe(top);
    expect([rising.y, rising.vy, rising.landedMs]).toEqual([top, 3, 0]); // an upward jump goes on up
    expect(roofFloor(falling, onFoot, DT, false, true)).toBe(top);
    expect([falling.y, falling.vy, falling.landedMs]).toEqual([top, 0, -2]); // a landing, which the footsteps weigh
  });

  it('jumps you forward up the pitch and lands you on it', () => {
    const p: PlayerState = { ...you(5, 9.5), y: 5.35, floor: 5.35 };
    step(p, -1, true, true);
    for (let i = 0; i < 60; i++) step(p, -1, true);
    expect(p.y).toBeCloseTo(roofs.topAt(p.x, p.z), 5);
    expect(p.x).toBe(5); // not pushed out of the house
  });
});

// Where you swim (#92): by the water's depth at your feet, starting at 0.95 m and standing up again under 0.8 m, so a
// slope between the two doesn't flicker you in and out of it. A smaller body (Lillebror's 0.66) swims in shallower water.
describe('swimmingNow', () => {
  it('starts swimming at 0.95 m deep, and wades shallower than that', () => {
    expect(swimmingNow(false, 0.94, 1)).toBe(false);
    expect(swimmingNow(false, 0.95, 1)).toBe(true);
    expect(swimmingNow(false, 1.2, 1)).toBe(true);
  });
  it('keeps swimming up a slope down to 0.8 m, and stands up under it', () => {
    expect(swimmingNow(true, 0.9, 1)).toBe(true);
    expect(swimmingNow(true, 0.8, 1)).toBe(true);
    expect(swimmingNow(true, 0.79, 1)).toBe(false);
  });
  it('scales both depths to a smaller body', () => {
    expect(swimmingNow(false, 0.62, 0.66)).toBe(false);
    expect(swimmingNow(false, 0.63, 0.66)).toBe(true); // 0.95 × 0.66 = 0.627
    expect(swimmingNow(true, 0.53, 0.66)).toBe(true); // 0.8 × 0.66 = 0.528
    expect(swimmingNow(true, 0.52, 0.66)).toBe(false);
  });
  it('never swims on dry ground', () => {
    expect(swimmingNow(true, -Infinity, 1)).toBe(false);
    expect(swimmingNow(true, Number.NaN, 1)).toBe(false);
  });
});

// Where a wading body's feet are drawn (#1226): on the lake's or river's cut bed, never so deep that a smaller body's head
// goes under. Slättsjön's shelf is 1.2 m under its level; the box person's shoulders are 1.42 m up, Lillebror's 0.66 of that.
describe('wadingFeetY', () => {
  it('stands you on the ground where it is dry', () => {
    expect(wadingFeetY(3, -Infinity, 1)).toBe(3);
  });
  it('stands you on the bed, so the water meets you at the edge with no step', () => {
    expect(wadingFeetY(0.3, 0.3, 1)).toBe(0.3); // at the waterline
    expect(wadingFeetY(0.32, 0.64, 1)).toBe(0.32); // a third of a metre in
    expect(wadingFeetY(-0.56, 0.64, 1)).toBeCloseTo(-0.56); // Slättsjön's deepest: the box person's shoulders 0.22 m above it
  });
  it("keeps a smaller body's head and shoulders above the deepest water", () => {
    expect(wadingFeetY(-0.56, 0.64, 0.66)).toBeCloseTo(-0.152); // 0.79 m under the surface, not 1.2
    expect(wadingFeetY(0.2, 0.64, 0.66)).toBe(0.2); // shallower than that: on the bed
  });
  it('leaves you where you are in the air over the water, and holds a smaller body up only as it comes down into it', () => {
    expect(wadingFeetY(-0.56 + 4, 0.64, 1)).toBeCloseTo(3.44); // stepped off the diving tower, 4 m over the bed
    expect(wadingFeetY(-0.56 + 4, 0.64, 0.66)).toBeCloseTo(3.44);
    expect(wadingFeetY(-0.56 + 0.2, 0.64, 0.66)).toBeCloseTo(-0.152); // falling past 0.79 m under the surface: held there
  });
});
