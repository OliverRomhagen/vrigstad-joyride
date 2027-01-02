import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CarMode, newCar } from '#game/cars';
import { EmoteId } from '#game/emotes';
import { GameLoop, type GameLoopDeps } from '#game/loop';
import { HOP, OUT_OF_REACH_M, type PlayerState } from '#game/player';
import { TREAD_FEET_M } from '#game/render/player-pose';
import { bodyRadius, nearestOnSpine, PERSON_RADIUS_M } from '#game/sim/car-body';
import { MAX_STEPS_PER_FRAME, STEP_S } from '#game/sim/fixed-step';
import {
  bumpHorse,
  HORSE_R_M,
  newRein,
  PACE_TROT,
  RIDE_GALLOP_MS,
  type RideWorld,
  rideHorse,
} from '#game/sim/horse-ride';
import { downShare, knockDown, newKnockdown } from '#game/sim/knockdown';
import { MELEE_MOVES, MeleeMove } from '#game/sim/melee';
import { Perf } from '#game/sim/perf';
import { Keeper, type RideControl, type RideIntent } from '#game/sim/riding';
import { type CarType, specFor } from '#game/sim/vehicle-spec';
import {
  newStamina,
  REFILL_DRY_S,
  REFILL_WADING_S,
  SPENT_SHARE,
  STAMINA_S,
  type Stamina,
  TIRED_SHARE,
  TREAD_SHARE,
} from '#game/stamina';
import { Decks } from '#world/decks';

// GameLoop is page code, but what it promises Rapier (#49) is plain counting: one step update per fixed step, with the
// step's length, and one frame update per frame. That is what keeps a knocked mailbox flying as far at 20 fps as at 60.
// Every dep the loop doesn't need for that is a function that does nothing.

const noop = () => {};

/**
 * A loop whose player sits in a parked car, so a step runs no walking or traffic, with the clock starting at 0 ms.
 * `extra` replaces deps, such as a spy.
 */
function makeLoop(extra: Partial<GameLoopDeps> = {}) {
  const car = { x: 0, z: 0, h: 0, vh: 0, v: 0, mode: CarMode.PLAYER };
  const known: Partial<GameLoopDeps> = {
    game: {
      paused: false,
      started: false,
      inCar: true,
      pcar: car,
      ride: car,
      clockS: 0,
      titleCardT: 0,
      titleCardShowT: 0,
      ramCool: 0,
      jumpQ: false,
    },
    player: { x: 0, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0, emote: null },
    health: { hp: 3 },
    stamina: newStamina(),
    places: { inside: null },
    input: { keys: {}, joy: { x: 0, y: 0, on: false } },
    wanted: { update: () => false },
    events: { flush: () => {} },
    cars: [car],
    roofs: { aboveGround: () => -Infinity, edgeNear: () => null },
    tower: { near: () => false, keepOff: () => false, ladders: [] },
    dives: {
      tower: { topAt: () => -Infinity, level: 0, ladders: [] },
      finished: () => {},
      landedDry: () => {},
      onBoard: () => {},
      fellIn: () => {},
    },
    footMoves: null,
    thrown: { down: false, step: noop, shown: () => null, cancel: noop }, // on the bike or your feet, never thrown off
    remote: null,
    petting: null,
    pose: { rest: noop }, // in the car, the loop only straightens the elbows as you get in
    rideControl: null,
    cats: [],
    npcs: [],
    toasting: false,
    cameraRig: { update: noop },
    renderer: { render: noop },
    perf: new Perf(() => 0, false),
    sizeCanvas: () => {},
    drawWithoutOwn: (draw: () => void) => draw(),
    ...extra,
  } as unknown as Partial<GameLoopDeps>;
  const deps = new Proxy(known, {
    get: (target, key: string) => (key in target ? target[key as keyof GameLoopDeps] : noop),
  }) as GameLoopDeps;
  vi.spyOn(performance, 'now').mockReturnValue(0); // where the loop's clock starts
  const loop = new GameLoop(deps);
  const frame = (loop as unknown as { frame(now: number): void }).frame;
  return { loop, frame, game: known.game as GameLoopDeps['game'], deps: known as Record<string, unknown> }; // deps: to change one later
}

describe('GameLoop', () => {
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', noop);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('runs the step updates once a step and the frame updates once a frame, at 20, 60 and 144 frames a second', () => {
    for (const fps of [20, 60, 144]) {
      const { loop, frame } = makeLoop(),
        stepDts: number[] = [];
      let frames = 0;
      loop.addStepUpdate(dt => stepDts.push(dt));
      loop.addFrameUpdate(() => frames++);
      for (let i = 1; i <= fps * 2; i++) frame((i * 1000) / fps);
      expect(stepDts).toHaveLength(120); // two seconds of steps, whatever the frame rate
      expect(stepDts.every(dt => dt === STEP_S)).toBe(true);
      expect(frames).toBe(fps * 2);
    }
  });

  it('delivers the events after each step that raised them, and at each frame’s start, paused or not', () => {
    const order: string[] = [],
      { loop, frame, game } = makeLoop({ events: { flush: () => void order.push('flush') } });
    loop.addStepUpdate(() => order.push('step'));
    frame(STEP_S * 2500); // two steps and a half (ms)
    expect(order).toEqual(['flush', 'step', 'flush', 'step', 'flush']);
    order.length = 0;
    game.paused = true;
    frame(STEP_S * 5000);
    expect(order).toEqual(['flush']); // what a console command raised while paused still shows
  });

  it('runs no step update in a frame shorter than a step, and at most a few after a stall', () => {
    const { loop, frame } = makeLoop();
    let steps = 0;
    loop.addStepUpdate(() => steps++);
    frame(STEP_S * 400); // 0.4 of a step (ms)
    expect(steps).toBe(0);
    frame(STEP_S * 400 + 1000); // a second's stall
    expect(steps).toBe(MAX_STEPS_PER_FRAME);
  });

  it('gives the frame updates how far the frame is towards the next step', () => {
    const { loop, frame } = makeLoop(),
      alphas: number[] = [];
    loop.addFrameUpdate(alpha => alphas.push(alpha));
    frame(STEP_S * 1500); // a step and a half (ms)
    expect(alphas[0]).toBeCloseTo(0.5);
  });

  it("frees you after a title card's hold, and keeps a long card's text up until it has been read", () => {
    const releaseTitleCard = vi.fn(),
      hideTitleCard = vi.fn(),
      { frame, game } = makeLoop({ releaseTitleCard, hideTitleCard }),
      second = (s: number) => {
        for (let i = 1; i <= 60; i++) frame((s - 1) * 1000 + (i * 1000) / 60);
      };
    game.titleCardT = 2.9; // under the 3 s checked below: steps of 1/60 s leave a crumb of float
    game.titleCardShowT = 5.9; // a radio line to read
    for (let s = 1; s <= 3; s++) second(s);
    expect(game.titleCardT).toBeLessThanOrEqual(0); // you move again
    expect(releaseTitleCard).toHaveBeenCalledTimes(1);
    expect(hideTitleCard).not.toHaveBeenCalled(); // and the text stays
    for (let s = 4; s <= 6; s++) second(s);
    expect(hideTitleCard).toHaveBeenCalledTimes(1);

    const plainRelease = vi.fn(),
      plainHide = vi.fn(),
      plain = makeLoop({ releaseTitleCard: plainRelease, hideTitleCard: plainHide });
    plain.game.titleCardT = plain.game.titleCardShowT = 2.9; // a card with nothing more to read
    for (let i = 1; i <= 240; i++) plain.frame((i * 1000) / 60);
    expect(plainHide).toHaveBeenCalledTimes(1); // it goes as you move again
    expect(plainRelease).not.toHaveBeenCalled();
  });

  it('moves the time of day once a step, by the step, and not while paused', () => {
    const stepDay = vi.fn(),
      { frame, game } = makeLoop({ stepDay });
    for (let i = 1; i <= 144; i++) frame((i * 1000) / 144); // a second at 144 frames a second
    expect(stepDay).toHaveBeenCalledTimes(60);
    expect(stepDay.mock.calls.every(([dt]) => dt === STEP_S)).toBe(true);
    game.paused = true;
    for (let i = 145; i <= 288; i++) frame((i * 1000) / 144);
    expect(stepDay).toHaveBeenCalledTimes(60);
  });

  it('while paused, moves the time of day by each frame’s real time, and draws again only when it says the sky changed', () => {
    const passPausedTime = vi.fn((_frameS: number) => false),
      stepDay = vi.fn(),
      showPaused = vi.fn(), // after each frame drawn while paused
      { frame, game } = makeLoop({ passPausedTime, stepDay, showPaused });
    game.paused = true;
    frame(1000 / 60); // the menu opens: drawn once
    expect(showPaused).toHaveBeenCalledTimes(1);
    frame(1000 / 60 + 2000); // a frame after two seconds,
    expect(2).toBeGreaterThan(STEP_S * MAX_STEPS_PER_FRAME); // past the clamp on what is drawn
    expect(passPausedTime.mock.calls[0][0]).toBeCloseTo(1 / 60);
    expect(passPausedTime.mock.calls[1][0]).toBeCloseTo(2); // the real time, unclamped
    expect(showPaused).toHaveBeenCalledTimes(1); // nothing changed: not drawn again
    passPausedTime.mockReturnValueOnce(true);
    frame(1000 / 60 + 2100);
    expect(passPausedTime.mock.calls[2][0]).toBeCloseTo(0.1);
    expect(showPaused).toHaveBeenCalledTimes(2); // the sky changed: drawn again
    frame(1000 / 60 + 2200);
    expect(showPaused).toHaveBeenCalledTimes(2);
    expect(stepDay).not.toHaveBeenCalled(); // no step runs while paused
  });

  it('chases you by the on-foot rules on foot, and by the car rules inside a safehouse', () => {
    const update = vi.fn((_dt: number, _target: unknown, _speed: number, _onFoot: boolean) => false),
      places: { inside: object | null } = { inside: {} },
      { loop, game } = makeLoop({ wanted: { update }, places, cars: [] } as unknown as Partial<GameLoopDeps>),
      step = (loop as unknown as { step(dt: number, mx: number, my: number): void }).step.bind(loop); // a step, without drawing you on foot
    game.inCar = false;
    game.ride = null;
    game.pcar = null;
    step(STEP_S, 0, 0);
    expect(update.mock.lastCall?.[3]).toBe(false);
    places.inside = null;
    step(STEP_S, 0, 0);
    expect(update.mock.lastCall?.[3]).toBe(true);
  });

  it('tells the police only the door of the room you are in, standing still there and out of their catch (#2946)', () => {
    const update = vi.fn(
        (_dt: number, _target: unknown, _speed: number, _onFoot: boolean, _onRoof: boolean, _atDoor: boolean) => false,
      ),
      door = { x: 7, z: 8 },
      player = { x: 0, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 3, phase: 0, emote: null },
      { loop, game, deps } = makeLoop({
        wanted: { update },
        doorstep: () => door,
        cars: [],
        player,
      } as unknown as Partial<GameLoopDeps>),
      step = (loop as unknown as { step(dt: number, mx: number, my: number): void }).step.bind(loop);
    game.inCar = false;
    game.ride = null;
    game.pcar = null;
    step(STEP_S, 0, 0);
    expect(update.mock.lastCall?.slice(1)).toEqual([door, 0, false, true, true]);
    deps.doorstep = () => null; // out through it
    step(STEP_S, 0, 0);
    expect(update.mock.lastCall?.[1]).toBe(player);
    expect(update.mock.lastCall?.slice(3)).toEqual([true, false, false]);
  });

  it('knows when you are up on a high roof, so the police wait under you, until you land off it', () => {
    const update = vi.fn((_dt: number, _target: unknown, _speed: number, _onFoot: boolean, _onRoof: boolean) => false),
      roof = { m: 5 },
      player = { x: 0, z: 0, y: 5, vy: 0, floor: 5, landedMs: 0, h: 0, speed: 0, phase: 0, emote: null },
      roofs = { aboveGround: () => (roof.m > 0 ? roof.m : -Infinity), edgeNear: () => null },
      { loop, game } = makeLoop({
        wanted: { update },
        places: { inside: null },
        cars: [],
        player,
        roofs,
      } as unknown as Partial<GameLoopDeps>),
      step = (loop as unknown as { step(dt: number, mx: number, my: number): void }).step.bind(loop);
    game.inCar = false;
    game.ride = null;
    game.pcar = null;
    step(STEP_S, 0, 0);
    expect(game.onRoof).toBe(true);
    expect(update.mock.lastCall?.[4]).toBe(true);
    roof.m = 0; // off its edge: in the air, still out of reach
    step(STEP_S, 0, 0);
    expect(player.y).toBeGreaterThan(player.floor);
    expect(game.onRoof).toBe(true);
    for (let i = 0; i < 120 && player.y > 0; i++) step(STEP_S, 0, 0);
    expect(player.y).toBe(0);
    expect(game.onRoof).toBe(false);
    expect(update.mock.lastCall?.[4]).toBe(false);
  });

  it("stops you wading at a jetty's side, and lets you step up from the shore end and jump back onto it (#2602)", () => {
    // as in cars.test.ts: the lake north of z = 0, the shore south of it, a deck 3 m wide out north from the shore
    const decks = new Decks([{ x: 0, z: 0, angle: Math.PI, planks: [{ u0: -1.5, u1: 1.5, v0: -1, v1: 20 }] }], () => 0),
      // beside its end the shore is low, more than a step under the planks
      groundAt = (x: number, z: number) => decks.deckAt(x, z) ?? (z < 0 ? -1.2 : x > 1.5 ? -0.3 : 0.2),
      player = { x: 4, z: -10, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0, emote: null },
      { loop, game } = makeLoop({
        player,
        places: { inside: null },
        cars: [],
        view: { camYaw: 0 },
        posing: false,
        bounds: [-100, -100, 100, 100],
        offDeck: (o: { x: number; z: number }, x0: number, z0: number, above: number) =>
          decks.keepOff(o, x0, z0, groundAt(x0, z0) + above),
      } as unknown as Partial<GameLoopDeps>),
      step = (loop as unknown as { step(dt: number, mx: number, my: number): void }).step.bind(loop),
      walkFor = (s: number, mx: number, my: number) => {
        for (let i = 0; i < s / STEP_S; i++) step(STEP_S, mx, my);
      };
    game.inCar = false;
    game.pcar = null;
    walkFor(4, -1, 0); // west, into its side
    expect(decks.onDeck(player.x, player.z)).toBe(false);
    expect(player.x).toBeGreaterThan(1.5);
    expect(player.x).toBeLessThan(1.6);

    Object.assign(player, { x: 0, z: 3 }); // on the shore off its end
    walkFor(2, 0, 1); // north
    expect(decks.onDeck(player.x, player.z)).toBe(true);

    Object.assign(player, { x: 2.5, z: 0.5 }); // on the low shore beside its end
    walkFor(0.65, -1, 0);
    expect(decks.onDeck(player.x, player.z)).toBe(false); // too high to walk up

    Object.assign(player, { x: 2.5, z: 0.5 });
    game.jumpQ = true;
    walkFor(0.65, -1, 0);
    expect(decks.onDeck(player.x, player.z)).toBe(true);
    expect(player.y).toBeCloseTo(0); // landed
  });

  it("doesn't count a roof lower than OUT_OF_REACH_M: a shed is a hop and a pull up", () => {
    const low = OUT_OF_REACH_M - 1,
      player = { x: 0, z: 0, y: low, vy: 0, floor: low, landedMs: 0, h: 0, speed: 0, phase: 0, emote: null },
      roofs = { aboveGround: () => low, edgeNear: () => null },
      { loop, game } = makeLoop({
        places: { inside: null },
        cars: [],
        player,
        roofs,
      } as unknown as Partial<GameLoopDeps>),
      step = (loop as unknown as { step(dt: number, mx: number, my: number): void }).step.bind(loop);
    game.inCar = false;
    game.ride = null;
    game.pcar = null;
    step(STEP_S, 0, 0);
    expect(player.floor).toBe(low);
    expect(game.onRoof).toBe(false);
  });

  describe('on a ladder (#2603)', () => {
    // a ladder facing east, its foot on the ground at x 0, its top 2.6 m up, landing you on a platform from x 0.8 to 2
    const ladder = {
      x: 0,
      y: 0,
      z: 0,
      rise: 2.6,
      run: 0.6,
      fx: 1,
      fz: 0,
      halfW: 0.3,
      landings: [
        { x: -0.45, z: 0, t: 0, wx: -1, wz: 0 },
        { x: 1.05, z: 0, t: 2.6, wx: 1, wz: 0 },
      ],
    };
    const climbing = () => {
      const player = { x: -0.45, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0, emote: null },
        knockdown = newKnockdown(),
        made = makeLoop({
          places: { inside: null },
          cars: [],
          player,
          knockdown,
          posing: false,
          bounds: [-1000, -1000, 1000, 1000],
          view: { camYaw: Math.PI / 2 }, // looking east, into the ladder: forward climbs
          groundAt: () => 0,
          inWater: () => false,
          roofs: { aboveGround: (x: number) => (x >= 0.8 && x <= 2 ? 2.6 : -Infinity), edgeNear: () => null },
          tower: { near: () => true, keepOff: () => false, ladders: [ladder] },
        } as unknown as Partial<GameLoopDeps>),
        step = (made.loop as unknown as { step(dt: number, mx: number, my: number): void }).step.bind(made.loop);
      made.game.inCar = false;
      made.game.pcar = null;
      return { ...made, player, knockdown, step };
    };

    it('climbs as you push into it, holds you where you stop, and stands you on its top, out of reach', () => {
      const { loop, game, player, step } = climbing();
      step(STEP_S, 0, 1);
      expect(loop.climbing).toMatchObject({ ladder: 0 });
      for (let i = 0; i < 60; i++) step(STEP_S, 0, 1);
      const y = player.y;
      expect(y).toBeGreaterThan(1);
      expect(player.floor).toBe(y); // on it, not falling
      step(STEP_S, 0, 0);
      expect(player.y).toBe(y);
      for (let i = 0; i < 120 && loop.climbing; i++) step(STEP_S, 0, 1);
      expect(loop.climbing).toBeNull();
      expect(player.x).toBeCloseTo(1.05, 9);
      for (let i = 0; i < 5; i++) step(STEP_S, 0, 0);
      expect(player.y).toBeCloseTo(2.6, 9);
      expect(player.floor).toBeCloseTo(2.6, 9);
      expect(game.onRoof).toBe(true);
    });

    it('lets go with Jump, and you fall to the ground from where you were', () => {
      const { loop, game, player, step } = climbing();
      for (let i = 0; i < 50; i++) step(STEP_S, 0, 1);
      game.jumpQ = true;
      step(STEP_S, 0, 1);
      expect(loop.climbing).toBeNull();
      expect(player.floor).toBe(0);
      expect(player.y).toBeGreaterThan(1);
      for (let i = 0; i < 120 && player.y > 0; i++) step(STEP_S, 0, 0);
      expect(player.y).toBe(0);
      expect(loop.climbing).toBeNull();
    });

    it('keeps you out of reach after letting go high up, until you land', () => {
      const { loop, game, player, step } = climbing();
      for (let i = 0; i < 120 && loop.climbing?.t !== 2.6 && player.y < 2.55; i++) step(STEP_S, 0, 1);
      expect(player.y).toBeGreaterThan(2.5); // OUT_OF_REACH_M
      game.jumpQ = true;
      step(STEP_S, 0, 0);
      expect(loop.climbing).toBeNull();
      expect(player.y).toBeGreaterThan(player.floor); // in the air
      expect(game.onRoof).toBe(true);
      for (let i = 0; i < 120 && player.y > 0; i++) step(STEP_S, 0, 0);
      expect(game.onRoof).toBe(false);
    });

    it('lets go when you are knocked down, moved off it, or get into a car', () => {
      const knocked = climbing();
      for (let i = 0; i < 30; i++) knocked.step(STEP_S, 0, 1);
      knockDown(knocked.knockdown, knocked.player, 0, 0);
      knocked.step(STEP_S, 0, 1);
      expect(knocked.loop.climbing).toBeNull();
      expect(knocked.player.floor).toBe(0);

      const moved = climbing();
      for (let i = 0; i < 30; i++) moved.step(STEP_S, 0, 1);
      moved.player.x = 50; // a respawn or `go`
      moved.player.y = moved.player.floor = 0;
      moved.step(STEP_S, 0, 0);
      expect(moved.loop.climbing).toBeNull();
      expect(moved.player.x).toBe(50);

      const driven = climbing();
      for (let i = 0; i < 30; i++) driven.step(STEP_S, 0, 1);
      driven.game.inCar = true;
      driven.game.pcar = { x: 0, z: 0, h: 0, vh: 0, v: 0, mode: CarMode.PLAYER } as never;
      driven.step(STEP_S, 0, 0);
      expect(driven.loop.climbing).toBeNull();
    });

    it("doesn't take the ladder in the air, or while you're knocked down", () => {
      const air = climbing();
      air.player.y = 0.5;
      air.player.vy = 2;
      air.step(STEP_S, 0, 1);
      expect(air.loop.climbing).toBeNull();
      const down = climbing();
      knockDown(down.knockdown, down.player, 0, 0);
      down.step(STEP_S, 0, 1);
      expect(down.loop.climbing).toBeNull();
      const thrown = climbing();
      thrown.deps.thrown = { down: true, step: noop, shown: () => null, cancel: noop };
      thrown.step(STEP_S, 0, 1);
      expect(thrown.loop.climbing).toBeNull();
    });

    // the top 3.6 m up in the world from x 0.8 to 3, over planks 1 m up west of x 1.5 and the water at 0 east of it
    const overTwoGrounds = (offDeck?: (o: { x: number; z: number }) => void) => {
      const groundAt = (x: number) => (x < 1.5 ? 1 : 0),
        player = { x: 2.6, z: 0, y: 3.6, vy: 0, floor: 3.6, landedMs: 0, h: 0, speed: 0, phase: 0, emote: null },
        made = makeLoop({
          places: { inside: null },
          cars: [],
          player,
          posing: false,
          bounds: [-1000, -1000, 1000, 1000],
          view: { camYaw: Math.PI / 2 }, // looking east: back walks you west
          groundAt,
          inWater: () => false,
          roofs: {
            aboveGround: (x: number) => (x >= 0.8 && x <= 3 ? 3.6 - groundAt(x) : -Infinity),
            edgeNear: () => null,
          },
          tower: { near: () => true, keepOff: () => false, ladders: [] },
          offDeck,
        } as unknown as Partial<GameLoopDeps>),
        step = (made.loop as unknown as { step(dt: number, mx: number, my: number): void }).step.bind(made.loop);
      made.game.inCar = false;
      made.game.pcar = null;
      return { player, groundAt, step };
    };

    it('keeps you at the same height in the world as the ground under the top changes from water to planks', () => {
      const { player, groundAt, step } = overTwoGrounds();
      while (player.x > 1.2) {
        step(STEP_S, 0, -1); // west across x 1.5, staying on the top
        expect(player.y + groundAt(player.x)).toBeCloseTo(3.6);
        expect(player.y).toBe(player.floor); // standing all the way: not a step in the air
      }
      expect(player.x).toBeLessThan(1.5);
    });

    it("keeps it so when a jetty's side moves you across the change after your step", () => {
      const { player, groundAt, step } = overTwoGrounds(o => {
        o.x = 1.4; // over the planks
      });
      for (let i = 0; i < 3; i++) {
        step(STEP_S, 0, 0);
        expect(player.y + groundAt(player.x)).toBeCloseTo(3.6);
      }
      expect(player.y).toBe(player.floor);
    });
  });

  describe('off the diving tower (#2603)', () => {
    // a lake at level 0 east of x 0, its bed 1.2 m down, and planks 0.4 m up west of it; a platform 3 m over the water
    // from x 0.8 to 3, its ladder's foot on the planks at x -0.45, facing east
    const groundAt = (x: number) => (x < 0 ? 0.4 : -1.2),
      topAt = (x: number) => (x >= 0.8 && x <= 3 ? 3 : -Infinity),
      ladder = {
        x: -0.3,
        y: 0.4,
        z: 0,
        rise: 2.6,
        run: 0.6,
        fx: 1,
        fz: 0,
        halfW: 0.3,
        landings: [
          { x: -0.75, z: 0, t: 0, wx: -1, wz: 0 },
          { x: 1.05, z: 0, t: 2.6, wx: 1, wz: 0 },
        ],
      };
    const onTop = (x: number, h = Math.PI / 2, footMoves: unknown = null) => {
      const player = { x, z: 0, y: 4.2, vy: 0, floor: 4.2, landedMs: 0, h, speed: 0, phase: 0, emote: null },
        dives = {
          tower: { topAt, level: 0, ladders: [ladder] },
          finished: vi.fn(),
          landedDry: vi.fn(),
          onBoard: vi.fn(),
          fellIn: vi.fn(),
        },
        made = makeLoop({
          places: { inside: null },
          cars: [],
          player,
          posing: false,
          bounds: [-1000, -1000, 1000, 1000],
          view: { camYaw: Math.PI / 2 }, // looking east: forward is east
          groundAt,
          inWater: (x: number) => x >= 0,
          waterLevelAt: (x: number) => (x >= 0 ? 0 : -Infinity),
          bodySizeK: 1,
          stamina: newStamina(),
          crouching: () => false,
          roofs: { aboveGround: (x: number) => topAt(x) - groundAt(x), edgeNear: () => null },
          tower: { near: () => true, keepOff: () => false, ladders: [ladder] },
          dives,
          footMoves,
        } as unknown as Partial<GameLoopDeps>),
        step = (made.loop as unknown as { step(dt: number, mx: number, my: number): void }).step.bind(made.loop);
      made.game.inCar = false;
      made.game.pcar = null;
      made.game.started = true;
      return { ...made, player, dives, step };
    };
    // a jump from the platform, then the stick as `steer` gives it each step until you're in the water or stood
    const jumpOff = (o: ReturnType<typeof onTop>, steer: (i: number) => [number, number], jump = true) => {
      if (jump) {
        o.step(STEP_S, 0, 0);
        o.game.jumpQ = true;
      }
      let i = 0;
      do o.step(STEP_S, ...steer(i++));
      while (o.player.y !== o.player.floor && i < 300);
      return i;
    };

    it('scores a jump off the platform as it hits the water, and puts you back on the ladder within 2 s', () => {
      const o = onTop(2.6);
      expect(o.dives.onBoard).not.toHaveBeenCalled();
      o.step(STEP_S, 0, 0);
      expect(o.dives.onBoard).toHaveBeenCalledTimes(1);
      o.step(STEP_S, 0, 0);
      o.game.jumpQ = true;
      o.step(STEP_S, 0, 1);
      expect(o.loop.isDiving).toBe(true); // your hands are taken in the air: no weapon (pickadoll.ts handsBusy)
      const steps = 1 + jumpOff(o, i => [0, i + 1 < 48 ? 1 : 0], false); // W for 0.8 s: about a somersault
      expect(steps * STEP_S).toBeGreaterThan(1); // about a second in the air
      expect(o.dives.finished).toHaveBeenCalledTimes(1);
      expect(o.loop.isDiving).toBe(false);
      const [r, fromM] = o.dives.finished.mock.calls[0];
      expect(r.halfSomersaults).toBe(2);
      expect(fromM).toBe(3);
      expect(o.loop.diving.last).toBe(r);
      expect(o.dives.fellIn).not.toHaveBeenCalled(); // a dive is no step off
      let back = 0;
      while (!o.loop.climbing && back < 200) {
        o.step(STEP_S, 0, 0);
        back++;
      }
      expect(back * STEP_S).toBeLessThanOrEqual(2);
      expect(o.loop.climbing).toMatchObject({ ladder: 0, t: 0 });
      o.step(STEP_S, 0, 1); // and W climbs it
      expect(o.loop.climbing?.t).toBeGreaterThan(0);
    });

    it("draws a new dive's take-off from upright, not from the last dive's entry", () => {
      const o = onTop(2.6),
        before = o.loop as unknown as { divePitchBefore: number; diveTwistBefore: number };
      o.step(STEP_S, 0, 0);
      before.divePitchBefore = before.diveTwistBefore = 5; // as the frame left them after a dive before this one
      o.game.jumpQ = true;
      o.step(STEP_S, 0, 0);
      expect(o.loop.isDiving).toBe(true);
      expect(before.divePitchBefore).toBe(0);
      expect(before.diveTwistBefore).toBe(0);
    });

    it('takes a tap of Space as the take-off alone, and tucks only when it is held', () => {
      const dive = (holdSteps: number) => {
        const o = onTop(2.6),
          keys = (o.deps.input as { keys: { brake?: boolean } }).keys;
        keys.brake = true; // Space down as you jump, and up after `holdSteps`
        jumpOff(o, i => {
          if (i === holdSteps) keys.brake = false;
          return [0, 1];
        });
        return o.dives.finished.mock.calls[0][0];
      };
      const still = onTop(2.6);
      jumpOff(still, () => [0, 1]);
      expect(dive(6)).toEqual(still.dives.finished.mock.calls[0][0]); // a tap of 0.1 s
      expect(dive(1000).kind).toBe('bomben'); // held into the water
    });

    it("doesn't pull you back to the tower after `go` or a respawn has moved you into other water", () => {
      const o = onTop(2.6);
      jumpOff(o, () => [0, 0]);
      expect(o.dives.finished).toHaveBeenCalledTimes(1);
      o.player.x += 40; // still in the lake, far off
      for (let i = 0; i < 150; i++) o.step(STEP_S, 0, 0);
      expect(o.loop.climbing).toBeNull();
      expect(o.player.x).toBeGreaterThan(40);
    });

    it('keeps you swimming when you let go of the stick and push it again after the water', () => {
      const o = onTop(2.6);
      jumpOff(o, () => [0, 1]); // W held into the water: that alone doesn't swim off
      expect(o.dives.finished).toHaveBeenCalledTimes(1);
      o.step(STEP_S, 0, 1);
      expect(o.loop.diving.backS).toBeGreaterThan(0);
      o.step(STEP_S, 0, 0);
      o.step(STEP_S, 1, 0);
      expect(o.loop.diving.backS).toBe(0);
      for (let i = 0; i < 150; i++) o.step(STEP_S, 0, 0);
      expect(o.loop.climbing).toBeNull();
    });

    it("doesn't score a step off the edge, nor move you back, and says once how to dive", () => {
      const o = onTop(2.8);
      for (let i = 0; i < 200 && !(o.player.y === o.player.floor && o.player.x > 3.1); i++) o.step(STEP_S, 0, 1);
      for (let i = 0; i < 150; i++) o.step(STEP_S, 0, 0);
      expect(o.dives.finished).not.toHaveBeenCalled();
      expect(o.dives.fellIn).toHaveBeenCalledTimes(1);
      expect(o.loop.climbing).toBeNull();
      expect(o.player.x).toBeGreaterThan(3);
    });

    it('says nothing for a hop on the platform', () => {
      const o = onTop(2);
      jumpOff(o, () => [0, 0]);
      expect(o.player.x).toBeLessThan(3);
      expect(o.dives.landedDry).not.toHaveBeenCalled();
      expect(o.dives.finished).not.toHaveBeenCalled();
      expect(o.dives.fellIn).not.toHaveBeenCalled();
    });

    it("flies every character's dive on the box person's hop, so a higher jump doesn't change its time or score", () => {
      const plain = onTop(2.6),
        higher = onTop(2.6, Math.PI / 2, { pace: () => 1, hop: () => ({ ...HOP, jumpMs: HOP.jumpMs * 1.5 }) });
      expect(jumpOff(higher, () => [0, 1])).toBe(jumpOff(plain, () => [0, 1]));
      expect(higher.dives.finished.mock.calls[0][0]).toEqual(plain.dives.finished.mock.calls[0][0]);
    });

    it("doesn't tell you to press Space after a character's move took the press and ran you off the edge", () => {
      // Lillebror's burst: a press as he runs is his, and he doesn't hop (sim/lillebror.ts)
      const burst = {
        pace: (_p: unknown, _dt: number, input: { jump: boolean }) => {
          input.jump = false;
          return 2;
        },
        hop: () => HOP,
      };
      const o = onTop(2.6, Math.PI / 2, burst);
      o.step(STEP_S, 0, 0);
      o.game.jumpQ = true;
      for (let i = 0; i < 200 && !(o.player.y === o.player.floor && o.player.x > 3.1); i++) o.step(STEP_S, 0, 1);
      for (let i = 0; i < 30; i++) o.step(STEP_S, 0, 0);
      expect(o.player.x).toBeGreaterThan(3);
      expect(o.dives.finished).not.toHaveBeenCalled();
      expect(o.dives.fellIn).not.toHaveBeenCalled();
    });

    it('scores nothing for a dive that comes down on the planks', () => {
      const o = onTop(0.85, -Math.PI / 2); // at the west edge, facing the planks
      jumpOff(o, () => [0, 0]);
      expect(o.dives.landedDry).toHaveBeenCalledTimes(1);
      expect(o.dives.finished).not.toHaveBeenCalled();
      expect(o.loop.diving.active).toBe(false);
    });
  });

  it("draws every other frame on a 60 Hz screen under a 30 fps cap, and keeps the game's time whole", () => {
    const render = vi.fn(),
      stepDays: number[] = [],
      { loop, frame } = makeLoop({
        renderer: { render } as unknown as GameLoopDeps['renderer'],
        stepDay: (dt: number) => stepDays.push(dt),
      });
    loop.capFps = 30;
    for (let i = 1; i <= 60; i++) frame((i * 1000) / 60); // a second
    expect(render).toHaveBeenCalledTimes(30);
    expect(stepDays.length).toBeGreaterThanOrEqual(59); // (one can wait on rounding) as many fixed steps as at 60 fps: the cap skips drawing, not time
    loop.capFps = 0;
    for (let i = 61; i <= 120; i++) frame((i * 1000) / 60);
    expect(render).toHaveBeenCalledTimes(90);
  });

  it('averages 30 fps under the cap on a 75 Hz screen, which a whole number of frames can only do by alternating', () => {
    const render = vi.fn(),
      { loop, frame } = makeLoop({ renderer: { render } as unknown as GameLoopDeps['renderer'] });
    loop.capFps = 30;
    for (let i = 1; i <= 150; i++) frame((i * 1000) / 75); // two seconds
    expect(render.mock.calls.length).toBeGreaterThanOrEqual(58);
    expect(render.mock.calls.length).toBeLessThanOrEqual(61);
  });

  it('draws once as the pause menu opens, then only after a resize or a redraw, and every frame again on Resume', () => {
    const render = vi.fn(),
      showPaused = vi.fn(),
      { loop, frame, game } = makeLoop({
        renderer: { render, setSize: noop } as unknown as GameLoopDeps['renderer'],
        canvas: { clientWidth: 640, clientHeight: 360 } as GameLoopDeps['canvas'],
        camera: { updateProjectionMatrix: noop } as unknown as GameLoopDeps['camera'],
        showPaused,
      }),
      resize = (loop as unknown as { resize(): void }).resize;
    let t = 0;
    const frames = (n: number) => {
      for (let i = 0; i < n; i++) {
        t += 1000 / 60;
        frame(t);
      }
    };
    frames(3);
    expect(render).toHaveBeenCalledTimes(3);
    game.paused = true;
    frames(10);
    expect(render).toHaveBeenCalledTimes(4);
    expect(showPaused).toHaveBeenCalledOnce();
    loop.redraw();
    frames(10);
    expect(render).toHaveBeenCalledTimes(5);
    resize(); // which clears the canvas
    frames(10);
    expect(render).toHaveBeenCalledTimes(6);
    game.paused = false;
    frames(3);
    expect(render).toHaveBeenCalledTimes(9);
  });

  it('draws the whole frame while paused, with no time passing, so the lamps and a moved car show', () => {
    const updateVehicles = vi.fn(),
      stepDay = vi.fn(),
      { loop, frame, game } = makeLoop({ updateVehicles, stepDay });
    frame(1000 / 60);
    game.paused = true;
    updateVehicles.mockClear();
    stepDay.mockClear();
    frame(2000 / 60);
    loop.redraw(); // as a console command does
    frame(3000 / 60);
    expect(updateVehicles).toHaveBeenCalledTimes(2);
    expect(updateVehicles.mock.calls.every(([, dt]) => dt === 0)).toBe(true);
    expect(stepDay).not.toHaveBeenCalled();
  });

  it('tries the paused frame again when drawing it threw', () => {
    const render = vi.fn<() => void>(() => {
        throw new Error('lost context');
      }),
      showPaused = vi.fn(),
      { frame, game } = makeLoop({ renderer: { render } as unknown as GameLoopDeps['renderer'], showPaused });
    game.paused = true;
    expect(() => frame(1000 / 60)).toThrow();
    render.mockImplementation(() => {});
    frame(2000 / 60);
    expect(render).toHaveBeenCalledTimes(2);
    expect(showPaused).toHaveBeenCalledOnce();
  });

  it('pushes you aside when an RC toy drives into you, and hurts you only when a real car does', () => {
    /**
     * What driving `type` south at 20 m/s, its nose just into a player standing in its way, does to them. A toy has no
     * height to bump into today (its top is the ground, so you step over it): this one is given one, as a bigger toy may
     */
    function hitBy(type: CarType) {
      const player = { x: 0, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0, emote: null },
        spec = specFor(type),
        T = spec.toy ? { ...spec, deckM: 1 } : spec,
        car = newCar(type, 0, -100, Math.PI, CarMode.REMOTE, T, '#ffffff'),
        nose = { x: 0, z: 0 },
        hurtPlayer = vi.fn();
      nearestOnSpine(car, 0, 0, nose);
      car.z -= nose.z + 0.5 * (bodyRadius(car) + PERSON_RADIUS_M); // the nose's end of its spine that far from you
      const { loop, game } = makeLoop({
          places: { inside: null },
          cars: [car],
          player,
          hurtPlayer,
        } as unknown as Partial<GameLoopDeps>),
        step = (loop as unknown as { step(dt: number, mx: number, my: number): void }).step.bind(loop);
      car.v = 20;
      game.inCar = false;
      game.ride = null;
      game.pcar = null;
      game.clockS = 100; // long past the last knock
      step(STEP_S, 0, 0);
      return { pushed: player.z, hurt: hurtPlayer.mock.calls.length };
    }
    const toy = hitBy('rc');
    expect(toy.pushed).toBeGreaterThan(0.01); // south, out of its way
    expect(toy.hurt).toBe(0);
    expect(hitBy('volvo').hurt).toBe(1);
  });
  describe('riding a horse (lab horses)', () => {
    const OPEN: RideWorld = { collide: () => false, bounds: [-1000, -1000, 1000, 1000], others: [] };
    /** A loop with you on a horse at (0, 0) facing north, as the horses lab steers it, with `cars` about. */
    function onHorse(cars: unknown[] = [], extra: Record<string, unknown> = {}) {
      const horse = { x: 0, z: 0, h: 0, v: 0, keeper: Keeper.PLAYER, dmg: 0 },
        rein = newRein(),
        asked: RideIntent[] = [],
        control: RideControl = {
          ride: horse,
          noun: 'horse',
          name: 'Sir Kaffekask',
          tooFastToStepOff: false,
          radiusM: HORSE_R_M,
          view: { distM: 7, distPerMs: 0.1, lookM: 2 },
          step: (dt, intent) => {
            asked.push({ ...intent });
            rideHorse(horse, rein, intent, dt, OPEN);
          },
          bumped: (x, z) => bumpHorse(horse, x, z),
          letGo: noop,
          sendHome: noop,
        },
        player = { x: 0, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0, emote: null },
        { loop, game, deps } = makeLoop({
          places: { inside: null },
          cars,
          player,
          knockdown: newKnockdown(),
          rideControl: control,
          ...extra,
        } as unknown as Partial<GameLoopDeps>),
        step = (loop as unknown as { step(dt: number, mx: number, my: number): void }).step.bind(loop);
      game.inCar = false;
      game.pcar = null;
      game.ride = horse;
      game.clockS = 100; // long past the last knock
      return { horse, asked, player, game, deps, step };
    }

    it('stops dead galloping head on into a parked car, rather than gallop on the spot against it', () => {
      const car = newCar('volvo', 0, -30, 0, CarMode.PARKED, specFor('volvo'), '#ffffff'), // parked ahead, its tail towards you
        { horse, step } = onHorse([car], { input: { keys: { up: true, run: true }, joy: { x: 0, y: 0, on: false } } });
      horse.v = RIDE_GALLOP_MS;
      for (let i = 0; i < 4 * 60; i++) step(STEP_S, 0, 1);
      expect(horse.z).toBeGreaterThan(-30); // held off by the car
      expect(horse.v).toBeLessThan(RIDE_GALLOP_MS / 2); // not galloping against it: at most a step back up to a walk
    });

    it('asks the horse for a walk on W, for all it has with Shift, and on a stick as far as it is pushed', () => {
      const keys: Record<string, boolean> = { up: true },
        joy = { x: 0, y: 0, on: false },
        { asked, step } = onHorse([], { input: { keys, joy } });
      step(STEP_S, 0, 1);
      expect(asked.at(-1)).toMatchObject({ ahead: 1, steer: 0 });
      expect(asked.at(-1)!.pace).toBeGreaterThan(0);
      expect(asked.at(-1)!.pace).toBeLessThan(PACE_TROT); // a walk
      keys.run = true;
      step(STEP_S, 1, 1);
      expect(asked.at(-1)).toMatchObject({ ahead: 1, steer: 1, pace: 1 });
      joy.on = true; // a touch stick, pushed half way, forward and to the right: Shift means nothing to it
      step(STEP_S, 0.3, 0.4);
      expect(asked.at(-1)!.pace).toBeCloseTo(0.5);
    });

    /** What a car driving south at `ms`, its nose just into the horse you ride, does: pushes it, or throws you off it. */
    function hitAt(ms: number) {
      const car = newCar('volvo', 0, -100, Math.PI, CarMode.REMOTE, specFor('volvo'), '#ffffff'),
        nose = { x: 0, z: 0 },
        throwOffRide = vi.fn(),
        runOver = vi.fn();
      nearestOnSpine(car, 0, 0, nose);
      car.z -= nose.z + 0.5 * (bodyRadius(car) + HORSE_R_M); // its nose half way into the horse
      car.v = ms;
      const { horse, step } = onHorse([car], { throwOffRide, runOver });
      step(STEP_S, 0, 0);
      return { pushedM: horse.z, throwOffRide, runOver };
    }

    it('is pushed aside by a car that hits it softly, and throws you off it when one hits it hard', () => {
      const soft = hitAt(2); // under what hurts you on foot
      expect(soft.pushedM).toBeGreaterThan(0.1); // south, out of its way
      expect(soft.throwOffRide).not.toHaveBeenCalled();
      expect(soft.runOver).not.toHaveBeenCalled();
      const hard = hitAt(20);
      expect(hard.throwOffRide).toHaveBeenCalledOnce();
      const [dx, dz, hp] = hard.throwOffRide.mock.calls[0]!;
      expect(dx).toBeCloseTo(0);
      expect(dz).toBeGreaterThan(0); // thrown south, away from the car
      expect(hp).toBeGreaterThan(0);
      expect(hard.runOver).toHaveBeenCalledOnce();
    });
  });
  describe('swimming (#92)', () => {
    // a lake whose surface is at 0 north of z = 0, its bed falling 0.1 m a metre: 0.95 m deep at z = -9.5
    const depthAt = (z: number) => -z * 0.1;
    function onShore(extra: Record<string, unknown> = {}) {
      const player: PlayerState & { emote: null } = {
          ...{ x: 0, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0 },
          h: 0,
          speed: 0,
          phase: 0,
          emote: null,
        },
        { loop, game, deps } = makeLoop({
          places: { inside: null },
          cars: [],
          player,
          view: { camYaw: 0 }, // facing north, into the lake
          bounds: [-100, -100, 100, 100],
          knockdown: newKnockdown(),
          posing: false,
          bodySizeK: 1,
          groundAt: (_x: number, z: number) => -Math.max(0, depthAt(z)),
          inWater: (_x: number, z: number) => depthAt(z) > 0,
          waterLevelAt: (_x: number, z: number) => (depthAt(z) > 0 ? 0 : -Infinity),
          ...extra,
        } as unknown as Partial<GameLoopDeps>),
        step = (loop as unknown as { step(dt: number, mx: number, my: number): void }).step.bind(loop);
      game.inCar = false;
      game.pcar = null;
      return { player, game, deps, step };
    }

    it('swims from 0.95 m deep, slower than wading, and stands again under 0.8 m on the way back', () => {
      const { player, step } = onShore();
      for (let i = 0; i < 1200 && !player.swimming; i++) step(STEP_S, 0, 1);
      expect(depthAt(player.z)).toBeGreaterThanOrEqual(0.95);
      expect(depthAt(player.z)).toBeLessThan(0.96);
      step(STEP_S, 0, 1);
      expect(player.speed).toBeCloseTo(1.5);
      for (let i = 0; i < 1200 && player.swimming; i++) step(STEP_S, 0, -1);
      expect(depthAt(player.z)).toBeLessThan(0.8);
      expect(depthAt(player.z)).toBeGreaterThan(0.79);
    });

    it('swims in shallower water as a smaller body', () => {
      const { player, step } = onShore({ bodySizeK: 0.66 });
      for (let i = 0; i < 1200 && !player.swimming; i++) step(STEP_S, 0, 1);
      expect(depthAt(player.z)).toBeCloseTo(0.63, 1);
    });

    it("doesn't swim in the air over deep water, and does on the step you come down", () => {
      const { player, step } = onShore();
      player.z = -12; // 1.2 m deep
      player.y = 2;
      step(STEP_S, 0, 0);
      expect(player.swimming).toBe(false);
      for (let i = 0; i < 120 && player.y > 0; i++) step(STEP_S, 0, 0);
      expect(player.swimming).toBe(false); // on the bed as the step began: the next one floats you
      step(STEP_S, 0, 0);
      expect(player.swimming).toBe(true);
    });

    it('eases the body down to tread water at the surface, never in one jump, and into the stroke as you move', () => {
      const pose = { lift: 0, lean: 0, twist: 0, ahead: 0 },
        swim = vi.fn((_phase: number, _t: number, _moveK: number, _k: number) => pose),
        walkPose = vi.fn(() => pose),
        drawnY: number[] = [],
        mesh = {
          scale: { y: 1 },
          blob: { position: { y: 0, z: 0 }, rotation: { x: 0 } },
          position: { set: (_x: number, y: number) => drawnY.push(y) },
          rotation: { set: noop },
        },
        { player, deps } = onShore(),
        loop = new GameLoop(
          new Proxy(deps, { get: (t, k: string) => (k in t ? t[k] : noop) }) as unknown as GameLoopDeps,
        ),
        frame = (loop as unknown as { frame(now: number): void }).frame;
      Object.assign(player, { mesh, z: -12 }); // 1.2 m deep: its bed at -1.2
      Object.assign(deps, {
        pose: { walk: walkPose, swim, crouch: (p: typeof pose) => p },
        swing: null,
        carried: null,
        wandArmRad: null,
      });
      for (let i = 1; i <= 60; i++) frame((i * 1000) / 60);
      expect(player.swimming).toBe(true);
      expect(drawnY.at(-1)).toBeCloseTo(-TREAD_FEET_M, 2); // feet under the surface, at 0, and the shoulders at it
      let jump = 0;
      for (let i = 1; i < drawnY.length; i++) jump = Math.max(jump, Math.abs(drawnY[i] - drawnY[i - 1]));
      expect(jump).toBeLessThan(0.1); // from the bed (-1.2) down to -1.35 over several frames
      expect(swim.mock.lastCall?.[2]).toBeCloseTo(0); // still: treading
      (deps.input as { keys: { up?: boolean } }).keys.up = true;
      (deps.game as { started: boolean }).started = true;
      for (let i = 61; i <= 90; i++) frame((i * 1000) / 60);
      expect(swim.mock.lastCall?.[2]).toBeGreaterThan(0.95); // into the stroke
    });

    it('draws the climb from its first frame as you swim to a bathing ladder and push into it', () => {
      const pose = { lift: 0, lean: 0, twist: 0, ahead: 0 },
        swim = vi.fn(() => pose),
        climbPose = vi.fn(() => pose),
        mesh = {
          scale: { y: 1 },
          blob: { position: { y: 0, z: 0 }, rotation: { x: 0 } },
          position: { set: noop },
          rotation: { set: noop },
        },
        // a ladder facing north, on the bed 1.2 m down
        ladder = { x: 0, y: -1.2, z: -12.3, rise: 2, run: 0, fx: 0, fz: -1, halfW: 0.3 },
        landings = [{ x: 0, z: -12, t: 0, wx: 0, wz: 1 }],
        { player, deps } = onShore(),
        loop = new GameLoop(
          new Proxy(deps, { get: (t, k: string) => (k in t ? t[k] : noop) }) as unknown as GameLoopDeps,
        ),
        frame = (loop as unknown as { frame(now: number): void }).frame;
      Object.assign(player, { mesh, z: -11 }); // 1.1 m deep
      Object.assign(deps, {
        pose: { walk: () => pose, swim, climb: climbPose, crouch: (p: typeof pose) => p },
        tower: {
          near: () => true,
          keepOff: () => false,
          ladders: [{ ...ladder, landings }],
        },
        swing: null,
        carried: null,
        wandArmRad: null,
      });
      let i = 1;
      for (; i <= 60; i++) frame((i * 1000) / 60);
      expect(player.swimming).toBe(true);
      (deps.input as { keys: { up?: boolean } }).keys.up = true;
      (deps.game as { started: boolean }).started = true;
      for (; i <= 180 && !loop.climbing; i++) {
        swim.mockClear();
        frame((i * 1000) / 60);
      }
      expect(loop.climbing).not.toBeNull();
      expect(climbPose).toHaveBeenCalledTimes(1);
      expect(swim).not.toHaveBeenCalled();
    });

    describe('stamina (#92)', () => {
      function swimming(extra: Record<string, unknown> = {}) {
        const drowned = vi.fn(),
          toast = vi.fn(),
          t = onShore({ drowned, toast, ...extra });
        t.game.started = true;
        t.player.z = -12; // 1.2 m deep
        const stamina = t.deps.stamina as Stamina;
        return { ...t, drowned, toast, stamina };
      }

      it('runs down while you tread, faster as you stroke, and fills up again wading and in a car', () => {
        const { player, game, step, stamina } = swimming();
        for (let i = 0; i < 60; i++) step(STEP_S, 0, 0);
        expect(stamina.leftS).toBeCloseTo(STAMINA_S - TREAD_SHARE, 1); // a second treading, the first step on the bed
        const trod = stamina.leftS;
        for (let i = 0; i < 60; i++) step(STEP_S, 0, 1);
        expect(trod - stamina.leftS).toBeGreaterThan(0.95); // a second stroking
        player.z = -5; // 0.5 m deep: wading
        stamina.leftS = 10;
        step(STEP_S, 0, 0);
        step(STEP_S, 0, 0);
        expect(stamina.leftS).toBeCloseTo(10 + 2 * REFILL_WADING_S * STEP_S);
        game.inCar = true;
        game.pcar = newCar('volvo', 0, -12, 0, CarMode.PLAYER, specFor('volvo'), '#ffffff');
        const before = stamina.leftS;
        step(STEP_S, 0, 0);
        expect(stamina.leftS).toBeCloseTo(before + REFILL_DRY_S * STEP_S); // in a car in the lake, as on dry ground
      });

      it('warns at 60% and near the end, then drowns you once', () => {
        const { step, stamina, toast, drowned } = swimming();
        stamina.leftS = STAMINA_S * TIRED_SHARE + 0.01;
        for (let i = 0; i < 10; i++) step(STEP_S, 0, 0);
        expect(toast).toHaveBeenCalledTimes(1);
        stamina.leftS = STAMINA_S * SPENT_SHARE + 0.01;
        for (let i = 0; i < 10; i++) step(STEP_S, 0, 0);
        expect(toast).toHaveBeenCalledTimes(2);
        expect(toast.mock.calls[0][0]).not.toBe(toast.mock.calls[1][0]);
        stamina.leftS = 0.01;
        drowned.mockImplementation(() => {
          stamina.leftS = stamina.maxS; // as Actions.drowned fills it, at Torget
        });
        for (let i = 0; i < 10; i++) step(STEP_S, 0, 0);
        expect(drowned).toHaveBeenCalledTimes(1);
      });

      it.each<[string, (t: ReturnType<typeof swimming>) => void]>([
        [
          'god mode',
          t => {
            (t.deps.health as { god: boolean }).god = true;
          },
        ],
        [
          'a title card (Gripen!, Däckad!, Drunknad!)',
          t => {
            t.game.titleCardT = 3;
          },
        ],
        [
          'the character builder',
          t => {
            t.deps.posing = true;
          },
        ],
        [
          'before Start',
          t => {
            t.game.started = false;
          },
        ],
        [
          'steering a toy by remote',
          t => {
            t.deps.remote = { steering: true, step: noop, remember: noop };
          },
        ],
      ])("doesn't run down or drown you under %s", (_name, hold) => {
        const t = swimming();
        hold(t);
        t.stamina.leftS = 0.01;
        for (let i = 0; i < 60; i++) t.step(STEP_S, 0, 0);
        expect(t.drowned).not.toHaveBeenCalled();
        expect(t.stamina.leftS).toBe(0.01);
      });
    });

    it('stops swimming as you get into a car', () => {
      const { player, game, step } = onShore();
      player.z = -12;
      step(STEP_S, 0, 0);
      expect(player.swimming).toBe(true);
      game.inCar = true;
      game.pcar = newCar('volvo', 0, -12, 0, CarMode.PLAYER, specFor('volvo'), '#ffffff');
      step(STEP_S, 0, 0);
      expect(player.swimming).toBe(false);
    });
  });

  it('draws the walk cycle and an emote between the last two steps, as it draws where you stand', () => {
    const pose = { lift: 0, lean: 0, twist: 0 },
      walk = vi.fn((_phase: number, _air: boolean) => pose),
      emote = vi.fn((_id: string, _t: number) => pose),
      mesh = {
        scale: { y: 1 },
        blob: { position: { y: 0, z: 0 }, rotation: { x: 0 } },
        position: { set: noop },
        rotation: { set: noop },
      },
      player = { x: 0, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0, emote: null, mesh },
      { loop, frame, game } = makeLoop({
        places: { inside: null },
        cars: [],
        player,
        pose: { walk, emote, crouch: (p: typeof pose) => p },
        swing: null,
        carried: null,
        wandArmRad: null,
        groundAt: () => 0,
      } as unknown as Partial<GameLoopDeps>);
    game.inCar = false;
    game.ride = null;
    game.pcar = null;
    let steps = 0;
    loop.addStepUpdate(() => {
      player.phase = ++steps; // after the walking rules, which would only let it settle while you stand
    });
    frame(STEP_S * 1250); // a step and a quarter (ms): the phase went from 0 to 1, and the frame is a quarter towards the next
    expect(walk.mock.lastCall?.[0]).toBeCloseTo(0.25);
    frame(STEP_S * 2750); // two steps and three quarters: from 1 to 2
    expect(walk.mock.lastCall?.[0]).toBeCloseTo(1.75);

    const begun = { id: EmoteId.DANCE, t: 0 };
    (player as { emote: object | null }).emote = begun;
    frame(STEP_S * 2900); // 0.9 of the way to the next step, and none since it began: drawn at its start, not before it
    expect(emote.mock.lastCall?.[1]).toBe(0);
    begun.t = 3 * STEP_S; // as if three steps in
    frame(STEP_S * 2950); // 0.95 of the way: drawn 0.05 of a step behind where the last step left it
    expect(emote.mock.lastCall?.[1]).toBeCloseTo(2.95 * STEP_S);
  });
  it('draws the walk cycle, a melee swing and a knockdown between steps when a frame runs several of them', () => {
    const pose = { lift: 0, lean: 0, twist: 0 },
      walk = vi.fn((_phase: number, _air: boolean) => pose),
      swingPose = vi.fn((_move: MeleeMove, _k: number, _carried: string | null) => pose),
      down = vi.fn((_share: number) => pose),
      mesh = {
        scale: { y: 1 },
        blob: { position: { y: 0, z: 0 }, rotation: { x: 0 } },
        position: { set: noop },
        rotation: { set: noop },
      },
      player = { x: 0, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0, emote: null, mesh },
      swing = { move: MeleeMove.KICK, k: 0 },
      knockdown = newKnockdown();
    let swinging = false;
    const { loop, frame, game, deps } = makeLoop({
      places: { inside: null },
      cars: [],
      player,
      pose: { walk, swing: swingPose, down, crouch: (p: typeof pose) => p },
      knockdown,
      swing: null,
      carried: null,
      wandArmRad: null,
      groundAt: () => 0,
    } as unknown as Partial<GameLoopDeps>);
    game.inCar = false;
    game.ride = null;
    game.pcar = null;
    let steps = 0;
    loop.addStepUpdate(() => {
      player.phase = ++steps;
      if (swinging) swing.k += STEP_S / MELEE_MOVES[MeleeMove.KICK].swingS; // as Melee.step moves it on
    });
    frame(STEP_S * 1250); // one step, a quarter towards the next
    expect(walk.mock.lastCall?.[0]).toBeCloseTo(0.25);
    frame(STEP_S * 4500); // three steps in one frame, as below 20 fps: from 3 to 4, not from 1, where the frame began
    expect(walk.mock.lastCall?.[0]).toBeCloseTo(3.5);

    swinging = true;
    deps.swing = swing;
    frame(STEP_S * 6900); // two steps of the kick, 0.9 towards a third
    expect(swingPose.mock.lastCall?.[1]).toBeCloseTo((1.9 * STEP_S) / MELEE_MOVES[MeleeMove.KICK].swingS, 5); // a tenth of a step is under 0.004 of the swing

    swinging = false;
    deps.swing = null;
    knockDown(knockdown, player, 0, 0);
    frame(STEP_S * 9300); // three steps of the fall (the loop steps it), 0.3 towards a fourth
    expect(down.mock.lastCall?.[0]).toBeCloseTo(downShare(knockdown, 2.3 * STEP_S), 5);
    expect(down.mock.lastCall?.[0]).toBeLessThan(downShare(knockdown)); // behind where the last step left it
  });
});
